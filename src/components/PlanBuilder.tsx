import { useState } from 'react';
import {
  AlarmClock,
  Bell,
  ChevronDown,
  ChevronUp,
  Coffee,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  ReminderMode,
  StudyDayPlan,
  StudyPlan,
  StudyTask,
  TaskAttachmentType,
} from '../types/plan';
import { formatDateRange, formatDayDate, getTodayISO } from '../utils/dates';
import { saveUploadedFile } from '../utils/idbFiles';

interface PlanBuilderProps {
  initialPlan?: StudyPlan | null;
  onSavePlan: (plan: StudyPlan) => void;
  onCancel: () => void;
  onTestReminder: (mode: ReminderMode, planName: string) => void;
}

function makeTaskId(): string {
  return `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyTask(): StudyTask {
  return {
    id: makeTaskId(),
    title: '',
    category: 'Study',
    locationBadge: 'Home',
    attachmentType: 'none',
  };
}

function buildDaysArray(
  count: number,
  existing: StudyDayPlan[] = []
): StudyDayPlan[] {
  const safeCount = Math.min(365, Math.max(1, count));
  const result: StudyDayPlan[] = [];
  for (let i = 1; i <= safeCount; i += 1) {
    const prev = existing[i - 1];
    if (prev) {
      result.push({ ...prev, dayNumber: i });
    } else {
      result.push({
        dayNumber: i,
        isRestDay: false,
        tasks: [],
      });
    }
  }
  return result;
}

export function PlanBuilder({
  initialPlan,
  onSavePlan,
  onCancel,
  onTestReminder,
}: PlanBuilderProps) {
  const isEditing = Boolean(initialPlan);

  const [name, setName] = useState(initialPlan?.name ?? '');
  const [description, setDescription] = useState(initialPlan?.description ?? '');
  const [startDate, setStartDate] = useState(
    initialPlan?.startDate ?? getTodayISO()
  );
  const [numDays, setNumDays] = useState(initialPlan?.days.length ?? 14);
  const [days, setDays] = useState<StudyDayPlan[]>(() =>
    initialPlan ? initialPlan.days : buildDaysArray(14)
  );

  const [remindersEnabled, setRemindersEnabled] = useState(
    initialPlan?.remindersEnabled ?? false
  );
  const [defaultReminderTime, setDefaultReminderTime] = useState(
    initialPlan?.defaultReminderTime ?? '09:00'
  );
  const [reminderMode, setReminderMode] = useState<ReminderMode>(
    initialPlan?.reminderMode ?? 'notification'
  );

  // Expanded day accordion state (expand first 3 days by default for new plans)
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>(
    (): Record<number, boolean> =>
      isEditing ? { 1: true } : { 1: true, 2: true, 3: true }
  );

  // Quick Fill / Bulk Generator state
  const [showBulkHelper, setShowBulkHelper] = useState(!isEditing);
  const [bulkRestInterval, setBulkRestInterval] = useState(7);
  const [bulkTasks, setBulkTasks] = useState<StudyTask[]>([
    {
      id: makeTaskId(),
      title: 'Vocabulary & Grammar Practice',
      category: 'Study',
      locationBadge: 'Home',
      attachmentType: 'none',
    },
  ]);

  const [uploadingTaskId, setUploadingTaskId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleNumDaysChange = (nextCount: number) => {
    const clamped = Math.min(365, Math.max(1, nextCount || 1));
    setNumDays(clamped);
    setDays((prev) => buildDaysArray(clamped, prev));
  };

  const handleApplyBulkTemplate = () => {
    const validTemplates = bulkTasks.filter((t) => t.title.trim().length > 0);
    setDays((prev) =>
      prev.map((d) => {
        const isRest =
          bulkRestInterval > 0 && d.dayNumber % bulkRestInterval === 0;
        if (isRest) {
          return {
            ...d,
            isRestDay: true,
            tasks: [],
          };
        }
        return {
          ...d,
          isRestDay: false,
          tasks: validTemplates.map((tpl) => ({
            ...tpl,
            id: makeTaskId(),
          })),
        };
      })
    );
  };

  const updateDay = (dayNumber: number, updater: (d: StudyDayPlan) => StudyDayPlan) => {
    setDays((prev) =>
      prev.map((d) => (d.dayNumber === dayNumber ? updater(d) : d))
    );
  };

  const handleAddTaskToDay = (dayNumber: number) => {
    updateDay(dayNumber, (d) => ({
      ...d,
      isRestDay: false,
      tasks: [...d.tasks, createEmptyTask()],
    }));
    setExpandedDays((prev) => ({ ...prev, [dayNumber]: true }));
  };

  const handleUpdateTask = (
    dayNumber: number,
    taskId: string,
    patch: Partial<StudyTask>
  ) => {
    updateDay(dayNumber, (d) => ({
      ...d,
      tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
    }));
  };

  const handleRemoveTask = (dayNumber: number, taskId: string) => {
    updateDay(dayNumber, (d) => ({
      ...d,
      tasks: d.tasks.filter((t) => t.id !== taskId),
    }));
  };

  const handleFileUpload = async (
    dayNumber: number,
    taskId: string,
    kind: 'html' | 'pdf',
    file: File
  ) => {
    setUploadingTaskId(taskId);
    try {
      const saved = await saveUploadedFile(file);
      handleUpdateTask(dayNumber, taskId, {
        attachmentType: kind === 'html' ? 'html-idb' : 'pdf-idb',
        idbFileId: saved.id,
        idbFileName: saved.name,
        filePath: undefined,
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to store uploaded file.'
      );
    } finally {
      setUploadingTaskId(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Please enter a Plan Name.');
      return;
    }

    const cleanedDays: StudyDayPlan[] = days.map((d) => ({
      ...d,
      tasks: d.isRestDay
        ? []
        : d.tasks
            .filter((t) => t.title.trim().length > 0)
            .map((t) => ({
              ...t,
              title: t.title.trim(),
              category: t.category.trim() || 'Task',
            })),
    }));

    const now = new Date().toISOString();
    const plan: StudyPlan = {
      id: initialPlan?.id ?? `plan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      description: description.trim() || undefined,
      startDate,
      days: cleanedDays,
      remindersEnabled,
      defaultReminderTime,
      reminderMode,
      createdAt: initialPlan?.createdAt ?? now,
      updatedAt: now,
    };

    onSavePlan(plan);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {isEditing ? `Edit "${initialPlan?.name}"` : 'Create New Plan'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {formatDateRange(startDate, days.length)} · {days.length} Days
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white/75 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-500/25 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Plan</span>
            </button>
          </div>
        </div>

        {formError && (
          <div className="mb-4 rounded-xl bg-rose-500/15 border border-rose-500/30 px-4 py-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-200">
            {formError}
          </div>
        )}

        {/* Plan Setup Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Plan Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g., 30 Day B2 Sprint, Grammar Mastery"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              placeholder="Short summary of your study goal..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => e.target.value && setStartDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Number of Days (1–365)
            </label>
            <input
              type="number"
              min={1}
              max={365}
              value={numDays}
              onChange={(e) => handleNumDaysChange(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Reminders & Alarms Section */}
        <div className="mt-5 pt-5 border-t border-slate-200/70 dark:border-slate-700/60">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={remindersEnabled}
                onChange={(e) => setRemindersEnabled(e.target.checked)}
                className="w-4 h-4 rounded accent-indigo-600"
              />
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Enable Daily Study Reminders
              </span>
            </label>

            <button
              type="button"
              onClick={() =>
                onTestReminder(reminderMode, name.trim() || 'Study Plan')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 transition cursor-pointer"
            >
              {reminderMode === 'alarm' ? (
                <AlarmClock className="w-3.5 h-3.5" />
              ) : (
                <Bell className="w-3.5 h-3.5" />
              )}
              <span>
                Test {reminderMode === 'alarm' ? 'Alarm' : 'Notification'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Default Notification Time
              </label>
              <input
                type="time"
                value={defaultReminderTime}
                onChange={(e) => setDefaultReminderTime(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Alert Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setReminderMode('notification')}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    reminderMode === 'notification'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white/70 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Notification</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReminderMode('alarm')}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    reminderMode === 'alarm'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white/70 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <AlarmClock className="w-3.5 h-3.5" />
                  <span>Alarm Mode</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Fill / Bulk Generator */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5">
        <button
          type="button"
          onClick={() => setShowBulkHelper((s) => !s)}
          className="w-full flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              Quick Fill / Bulk Generator
            </span>
          </div>
          {showBulkHelper ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
        </button>

        {showBulkHelper && (
          <div className="mt-4 space-y-3 pt-3 border-t border-slate-200/70 dark:border-slate-700/60">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generate template tasks across all {days.length} days at once, then customize individual days below.
            </p>

            <div className="space-y-2">
              {bulkTasks.map((tpl, idx) => (
                <div
                  key={tpl.id}
                  className="glass-subcard rounded-xl p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    placeholder={`Template Task ${idx + 1} title`}
                    value={tpl.title}
                    onChange={(e) =>
                      setBulkTasks((prev) =>
                        prev.map((item) =>
                          item.id === tpl.id
                            ? { ...item, title: e.target.value }
                            : item
                        )
                      )
                    }
                    className="sm:col-span-5 px-3 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    placeholder="Category (e.g. Lesen)"
                    value={tpl.category}
                    onChange={(e) =>
                      setBulkTasks((prev) =>
                        prev.map((item) =>
                          item.id === tpl.id
                            ? { ...item, category: e.target.value }
                            : item
                        )
                      )
                    }
                    className="sm:col-span-3 px-3 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                  <select
                    value={tpl.locationBadge || ''}
                    onChange={(e) =>
                      setBulkTasks((prev) =>
                        prev.map((item) =>
                          item.id === tpl.id
                            ? { ...item, locationBadge: e.target.value || undefined }
                            : item
                        )
                      )
                    }
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Home">Home</option>
                    <option value="Outside">Outside</option>
                    <option value="">No Location</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setBulkTasks((prev) =>
                        prev.filter((item) => item.id !== tpl.id)
                      )
                    }
                    aria-label="Remove template task"
                    className="sm:col-span-1 p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 justify-self-end cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setBulkTasks((prev) => [...prev, createEmptyTask()])}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Template Task</span>
                </button>

                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>Rest day every</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={bulkRestInterval}
                    onChange={(e) => setBulkRestInterval(Number(e.target.value) || 0)}
                    className="w-14 px-2 py-1 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-center text-xs"
                  />
                  <span>days (0 = none)</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleApplyBulkTemplate}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
              >
                Apply to All {days.length} Days
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Days & Tasks Editor */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Days &amp; Tasks Editor
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                const allOpen: Record<number, boolean> = {};
                days.forEach((d) => {
                  allOpen[d.dayNumber] = true;
                });
                setExpandedDays(allOpen);
              }}
              className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
            >
              Expand All
            </button>
            <span className="text-slate-400">·</span>
            <button
              type="button"
              onClick={() => setExpandedDays({})}
              className="text-slate-500 dark:text-slate-400 font-semibold hover:underline cursor-pointer"
            >
              Collapse All
            </button>
          </div>
        </div>

        {days.map((day) => {
          const dateInfo = formatDayDate(startDate, day.dayNumber);
          const isExpanded = Boolean(expandedDays[day.dayNumber]);

          return (
            <div key={day.dayNumber} className="glass-panel rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedDays((prev) => ({
                      ...prev,
                      [day.dayNumber]: !prev[day.dayNumber],
                    }))
                  }
                  className="flex items-center gap-2 text-left cursor-pointer"
                >
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500" />
                  )}
                  <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-indigo-500/12 text-indigo-700 dark:text-indigo-300">
                    Day {day.dayNumber}
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {dateInfo.fullLabel}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {day.isRestDay
                      ? '· Rest Day'
                      : `· ${day.tasks.length} ${day.tasks.length === 1 ? 'task' : 'tasks'}`}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateDay(day.dayNumber, (d) => ({
                        ...d,
                        isRestDay: !d.isRestDay,
                      }))
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      day.isRestDay
                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-800 dark:text-amber-300'
                        : 'bg-white/70 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Coffee className="w-3.5 h-3.5" />
                    <span>{day.isRestDay ? 'Rest Day' : 'Mark Rest'}</span>
                  </button>

                  {!day.isRestDay && (
                    <button
                      type="button"
                      onClick={() => handleAddTaskToDay(day.dayNumber)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Task</span>
                    </button>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-700/50 space-y-3">
                  {/* Optional Per-Day Reminder Override */}
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      Day Reminder Override:
                    </span>
                    <input
                      type="time"
                      value={day.reminderTime || ''}
                      onChange={(e) =>
                        updateDay(day.dayNumber, (d) => ({
                          ...d,
                          reminderTime: e.target.value || undefined,
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                    <select
                      value={day.reminderMode || ''}
                      onChange={(e) =>
                        updateDay(day.dayNumber, (d) => ({
                          ...d,
                          reminderMode: (e.target.value as ReminderMode) || undefined,
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="">Use Plan Default ({reminderMode})</option>
                      <option value="notification">Standard Notification</option>
                      <option value="alarm">Alarm Mode</option>
                    </select>
                  </div>

                  {!day.isRestDay && (
                    <div className="space-y-2.5">
                      {day.tasks.map((task) => (
                        <div
                          key={task.id}
                          className="glass-subcard rounded-xl p-3 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 flex-1">
                              <input
                                type="text"
                                placeholder="Task title *"
                                value={task.title}
                                onChange={(e) =>
                                  handleUpdateTask(day.dayNumber, task.id, {
                                    title: e.target.value,
                                  })
                                }
                                className="sm:col-span-5 px-3 py-1.5 rounded-lg bg-white/85 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white"
                              />
                              <input
                                type="text"
                                placeholder="Category (Lesen, Exam...)"
                                value={task.category}
                                onChange={(e) =>
                                  handleUpdateTask(day.dayNumber, task.id, {
                                    category: e.target.value,
                                  })
                                }
                                className="sm:col-span-4 px-3 py-1.5 rounded-lg bg-white/85 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                              />
                              <select
                                value={task.locationBadge || ''}
                                onChange={(e) =>
                                  handleUpdateTask(day.dayNumber, task.id, {
                                    locationBadge: e.target.value || undefined,
                                  })
                                }
                                className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-white/85 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                              >
                                <option value="Home">Home</option>
                                <option value="Outside">Outside</option>
                                <option value="">No Location</option>
                              </select>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveTask(day.dayNumber, task.id)}
                              aria-label="Remove task"
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Attachment & Per-Task Reminder */}
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                            <select
                              value={
                                task.attachmentType === 'html-idb'
                                  ? 'html-path'
                                  : task.attachmentType === 'pdf-idb'
                                    ? 'pdf-path'
                                    : task.attachmentType
                              }
                              onChange={(e) =>
                                handleUpdateTask(day.dayNumber, task.id, {
                                  attachmentType: e.target.value as TaskAttachmentType,
                                })
                              }
                              className="sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-white/85 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                            >
                              <option value="none">Plain Checklist</option>
                              <option value="url">External URL (YouTube/Web)</option>
                              <option value="html-path">HTML Lesson (Path or Upload)</option>
                              <option value="pdf-path">PDF Document (Path or Upload)</option>
                            </select>

                            {task.attachmentType === 'url' && (
                              <input
                                type="url"
                                placeholder="https://youtu.be/..."
                                value={task.url || ''}
                                onChange={(e) =>
                                  handleUpdateTask(day.dayNumber, task.id, {
                                    url: e.target.value,
                                  })
                                }
                                className="sm:col-span-5 px-3 py-1.5 rounded-lg bg-white/85 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                              />
                            )}

                            {(task.attachmentType === 'html-path' ||
                              task.attachmentType === 'html-idb') && (
                              <div className="sm:col-span-5 flex items-center gap-1.5">
                                <input
                                  type="text"
                                  placeholder="lesen/1.html or upload"
                                  value={
                                    task.attachmentType === 'html-idb'
                                      ? `Uploaded: ${task.idbFileName || 'lesson.html'}`
                                      : task.filePath || ''
                                  }
                                  readOnly={task.attachmentType === 'html-idb'}
                                  onChange={(e) =>
                                    handleUpdateTask(day.dayNumber, task.id, {
                                      attachmentType: 'html-path',
                                      filePath: e.target.value,
                                    })
                                  }
                                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white/85 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                                />
                                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 cursor-pointer shrink-0">
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>
                                    {uploadingTaskId === task.id ? '...' : '.html'}
                                  </span>
                                  <input
                                    type="file"
                                    accept=".html,.htm,text/html"
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) handleFileUpload(day.dayNumber, task.id, 'html', f);
                                    }}
                                  />
                                </label>
                              </div>
                            )}

                            {(task.attachmentType === 'pdf-path' ||
                              task.attachmentType === 'pdf-idb') && (
                              <div className="sm:col-span-5 flex items-center gap-1.5">
                                <input
                                  type="text"
                                  placeholder="exams/Telc/Telc_B1.pdf or upload"
                                  value={
                                    task.attachmentType === 'pdf-idb'
                                      ? `Uploaded: ${task.idbFileName || 'doc.pdf'}`
                                      : task.filePath || ''
                                  }
                                  readOnly={task.attachmentType === 'pdf-idb'}
                                  onChange={(e) =>
                                    handleUpdateTask(day.dayNumber, task.id, {
                                      attachmentType: 'pdf-path',
                                      filePath: e.target.value,
                                    })
                                  }
                                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white/85 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                                />
                                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 cursor-pointer shrink-0">
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>
                                    {uploadingTaskId === task.id ? '...' : '.pdf'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="application/pdf,.pdf"
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) handleFileUpload(day.dayNumber, task.id, 'pdf', f);
                                    }}
                                  />
                                </label>
                              </div>
                            )}

                            {task.attachmentType === 'none' && (
                              <div className="sm:col-span-5 text-[11px] text-slate-400">
                                Plain checklist item
                              </div>
                            )}

                            <div className="sm:col-span-3 flex items-center gap-1">
                              <input
                                type="time"
                                title="Optional task reminder time"
                                value={task.reminderTime || ''}
                                onChange={(e) =>
                                  handleUpdateTask(day.dayNumber, task.id, {
                                    reminderTime: e.target.value || undefined,
                                  })
                                }
                                className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-white/85 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                              />
                              {task.reminderTime && (
                                <button
                                  type="button"
                                  title="Toggle task alarm vs notification"
                                  onClick={() =>
                                    handleUpdateTask(day.dayNumber, task.id, {
                                      reminderMode:
                                        task.reminderMode === 'alarm'
                                          ? 'notification'
                                          : 'alarm',
                                    })
                                  }
                                  className={`p-1.5 rounded-lg cursor-pointer ${
                                    task.reminderMode === 'alarm'
                                      ? 'bg-rose-500/20 text-rose-600'
                                      : 'bg-indigo-500/15 text-indigo-600'
                                  }`}
                                >
                                  {task.reminderMode === 'alarm' ? (
                                    <AlarmClock className="w-3.5 h-3.5" />
                                  ) : (
                                    <Bell className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Save Bar */}
      <div className="flex items-center justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/75 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/25 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Plan</span>
        </button>
      </div>
    </form>
  );
}
