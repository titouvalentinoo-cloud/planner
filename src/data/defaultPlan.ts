import { STUDY_SCHEDULE } from './schedule';
import type { StudyDayPlan, StudyPlan, StudyTask } from '../types/plan';
import type { HoerenLinks } from '../utils/links';

export const DEFAULT_GERMAN_PLAN_ID = 'plan-14-day-german';

export function createDefaultGermanPlan(
  startDate = '2026-12-05',
  hoerenLinks?: HoerenLinks
): StudyPlan {
  const now = new Date().toISOString();

  const days: StudyDayPlan[] = STUDY_SCHEDULE.map((item) => {
    if (item.isRestDay) {
      return {
        dayNumber: item.day,
        isRestDay: true,
        tasks: [],
      };
    }

    const tasks: StudyTask[] = [];
    const idx = item.itemIndex ? item.itemIndex - 1 : -1;

    if (item.lesen) {
      tasks.push({
        id: `d${item.day}-lesen`,
        title: item.lesen.title,
        category: 'Lesen',
        locationBadge: 'Home',
        attachmentType: 'html-path',
        filePath: item.lesen.path,
      });
    }

    const easyUrl = idx >= 0 ? hoerenLinks?.easyGerman[idx] : undefined;
    const zdfUrl = idx >= 0 ? hoerenLinks?.zdf[idx] : undefined;
    tasks.push({
      id: `d${item.day}-hoeren`,
      title: 'Easy German & ZDF Listening',
      category: 'Hören',
      locationBadge: 'Home',
      attachmentType: 'url',
      extraLinks: [
        { label: 'Easy German', url: easyUrl || '' },
        { label: 'ZDF', url: zdfUrl || '' },
      ],
    });

    if (item.exam) {
      tasks.push({
        id: `d${item.day}-exam`,
        title: item.exam.title,
        category: `${item.exam.provider} Exam`,
        locationBadge: 'Outside',
        attachmentType: 'pdf-path',
        filePath: item.exam.path,
      });
    }

    return {
      dayNumber: item.day,
      isRestDay: false,
      tasks,
    };
  });

  return {
    id: DEFAULT_GERMAN_PLAN_ID,
    name: '14 Day German',
    description:
      '2-week B1/B2 cycle with interactive Lesen HTML lessons, Easy German & ZDF listening, and Goethe / Telc exam PDFs.',
    startDate,
    days,
    remindersEnabled: false,
    defaultReminderTime: '09:00',
    reminderMode: 'notification',
    createdAt: now,
    updatedAt: now,
  };
}
