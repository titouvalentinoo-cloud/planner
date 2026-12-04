import { Capacitor } from '@capacitor/core';
import {
  LocalNotifications,
  type LocalNotificationSchema,
} from '@capacitor/local-notifications';
import type { ReminderMode, StudyPlan } from '../types/plan';
import { addDaysISO, combineDateAndTime } from './dates';

const SCHEDULED_IDS_KEY = 'deutsch-plan-scheduled-ids-v1';
const CHANNEL_STANDARD = 'study-reminders';
const CHANNEL_ALARM = 'study-alarms';

function hashStringToPositiveInt(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  // Keep within positive 31-bit signed int range for Android NotificationManager
  return (hash >>> 1) || 1;
}

function loadScheduledMap(): Record<string, number[]> {
  try {
    const raw = localStorage.getItem(SCHEDULED_IDS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number[]>) : {};
  } catch {
    return {};
  }
}

function saveScheduledMap(map: Record<string, number[]>): void {
  try {
    localStorage.setItem(SCHEDULED_IDS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

async function ensureAndroidChannels(): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') return;

  await LocalNotifications.createChannel({
    id: CHANNEL_STANDARD,
    name: 'Study Reminders',
    description: 'Daily study schedule notifications',
    importance: 4,
    vibration: true,
    visibility: 1,
  });

  await LocalNotifications.createChannel({
    id: CHANNEL_ALARM,
    name: 'Study Alarms (High Priority)',
    description: 'High-priority study alarms with sound and vibration',
    importance: 5,
    vibration: true,
    visibility: 1,
  });
}

export async function requestReminderPermissions(
  mode: ReminderMode = 'notification'
): Promise<{ granted: boolean; exactAlarmGranted: boolean; message?: string }> {
  if (!Capacitor.isNativePlatform()) {
    if (typeof Notification === 'undefined') {
      return {
        granted: false,
        exactAlarmGranted: false,
        message: 'Browser notifications are not supported in this environment.',
      };
    }
    const perm =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();
    return {
      granted: perm === 'granted',
      exactAlarmGranted: perm === 'granted',
      message:
        perm === 'granted'
          ? undefined
          : 'Browser notification permission was denied.',
    };
  }

  await ensureAndroidChannels();

  const current = await LocalNotifications.checkPermissions();
  const displayStatus =
    current.display === 'granted'
      ? 'granted'
      : (await LocalNotifications.requestPermissions()).display;

  if (displayStatus !== 'granted') {
    return {
      granted: false,
      exactAlarmGranted: false,
      message: 'Notification permission is required to schedule reminders.',
    };
  }

  let exactAlarmGranted = true;
  if (Capacitor.getPlatform() === 'android' && mode === 'alarm') {
    try {
      const exactStatus = await LocalNotifications.checkExactNotificationSetting();
      if (exactStatus.exact_alarm !== 'granted') {
        const updated = await LocalNotifications.changeExactNotificationSetting();
        exactAlarmGranted = updated.exact_alarm === 'granted';
      }
    } catch {
      exactAlarmGranted = false;
    }
  }

  return { granted: true, exactAlarmGranted };
}

export async function cancelPlanNotifications(planId: string): Promise<void> {
  const map = loadScheduledMap();
  const existingIds = map[planId] ?? [];
  if (Capacitor.isNativePlatform() && existingIds.length > 0) {
    try {
      await LocalNotifications.cancel({
        notifications: existingIds.map((id) => ({ id })),
      });
    } catch {
      // ignore if already fired/cancelled
    }
  }
  delete map[planId];
  saveScheduledMap(map);
}

export async function syncPlanNotifications(plan: StudyPlan): Promise<{
  scheduledCount: number;
  message?: string;
}> {
  await cancelPlanNotifications(plan.id);

  if (!plan.remindersEnabled) {
    return { scheduledCount: 0 };
  }

  const perm = await requestReminderPermissions(plan.reminderMode);
  if (!perm.granted) {
    return { scheduledCount: 0, message: perm.message };
  }

  if (!Capacitor.isNativePlatform()) {
    // Web fallback: browser Notification API cannot reliably schedule weeks ahead when closed,
    // so we return the count of upcoming days that would fire while the app is open.
    const now = Date.now();
    const upcomingCount = plan.days.filter((day) => {
      const iso = addDaysISO(plan.startDate, day.dayNumber - 1);
      const time = day.reminderTime || plan.defaultReminderTime || '09:00';
      return combineDateAndTime(iso, time).getTime() > now;
    }).length;
    return { scheduledCount: upcomingCount };
  }

  await ensureAndroidChannels();

  const now = Date.now();
  const notifications: LocalNotificationSchema[] = [];

  for (const day of plan.days) {
    const isoDate = addDaysISO(plan.startDate, day.dayNumber - 1);
    const dayTime = day.reminderTime || plan.defaultReminderTime || '09:00';
    const dayMode = day.reminderMode || plan.reminderMode || 'notification';
    const dayAt = combineDateAndTime(isoDate, dayTime);

    if (dayAt.getTime() > now) {
      const id = hashStringToPositiveInt(`${plan.id}:day:${day.dayNumber}`);
      const taskSummary = day.isRestDay
        ? 'Rest / Free Review Day'
        : day.tasks.length > 0
          ? day.tasks.map((t) => t.title).slice(0, 3).join(' · ')
          : 'Study session scheduled';

      notifications.push({
        id,
        title: `${plan.name} — Day ${day.dayNumber}${dayMode === 'alarm' ? ' (Alarm)' : ''}`,
        body: taskSummary,
        channelId: dayMode === 'alarm' ? CHANNEL_ALARM : CHANNEL_STANDARD,
        schedule: {
          at: dayAt,
          allowWhileIdle: true,
        },
        extra: { planId: plan.id, dayNumber: day.dayNumber },
      });
    }

    // Per-task custom reminder overrides
    for (const task of day.tasks) {
      if (!task.reminderTime) continue;
      const taskMode = task.reminderMode || dayMode;
      const taskAt = combineDateAndTime(isoDate, task.reminderTime);
      if (taskAt.getTime() > now) {
        const id = hashStringToPositiveInt(`${plan.id}:task:${day.dayNumber}:${task.id}`);
        notifications.push({
          id,
          title: `${plan.name} · ${task.category}`,
          body: `Day ${day.dayNumber}: ${task.title}`,
          channelId: taskMode === 'alarm' ? CHANNEL_ALARM : CHANNEL_STANDARD,
          schedule: {
            at: taskAt,
            allowWhileIdle: true,
          },
          extra: { planId: plan.id, dayNumber: day.dayNumber, taskId: task.id },
        });
      }
    }
  }

  if (notifications.length > 0) {
    await LocalNotifications.schedule({ notifications });
    const map = loadScheduledMap();
    map[plan.id] = notifications.map((n) => n.id);
    saveScheduledMap(map);
  }

  return { scheduledCount: notifications.length };
}

function playWebAlarmTone(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [0, 0.22, 0.44].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now + offset);
      gain.gain.setValueAtTime(0.18, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.17);
    });
  } catch {
    // ignore Web Audio restrictions
  }
}

export async function sendTestNotification(
  mode: ReminderMode,
  planName = 'Study Plan'
): Promise<{ ok: boolean; message: string }> {
  const perm = await requestReminderPermissions(mode);
  if (!perm.granted) {
    return {
      ok: false,
      message: perm.message || 'Notification permission not granted.',
    };
  }

  if (!Capacitor.isNativePlatform()) {
    if (mode === 'alarm') {
      playWebAlarmTone();
    }
    new Notification(
      `${planName} — Test ${mode === 'alarm' ? 'Alarm' : 'Notification'}`,
      {
        body:
          mode === 'alarm'
            ? 'High-priority alarm test fired! Sound & alert verified.'
            : 'Standard study reminder test fired!',
      }
    );
    return {
      ok: true,
      message: `Web ${mode} test triggered!`,
    };
  }

  await ensureAndroidChannels();
  const fireAt = new Date(Date.now() + 3000);
  const id = hashStringToPositiveInt(`test:${Date.now()}`);

  await LocalNotifications.schedule({
    notifications: [
      {
        id,
        title: `${planName} — Test ${mode === 'alarm' ? 'Alarm' : 'Notification'}`,
        body:
          mode === 'alarm'
            ? 'High-priority alarm channel (importance 5, sound & vibration) works!'
            : 'Standard notification channel works!',
        channelId: mode === 'alarm' ? CHANNEL_ALARM : CHANNEL_STANDARD,
        schedule: {
          at: fireAt,
          allowWhileIdle: true,
        },
      },
    ],
  });

  return {
    ok: true,
    message: `Test ${mode} scheduled — it will fire in 3 seconds!`,
  };
}
