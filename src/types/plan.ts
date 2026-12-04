export type TaskAttachmentType =
  | 'none'
  | 'url'
  | 'html-path'
  | 'html-idb'
  | 'pdf-path'
  | 'pdf-idb';

export type ReminderMode = 'notification' | 'alarm';

export interface TaskLink {
  label: string;
  url: string;
}

export interface StudyTask {
  id: string;
  title: string;
  category: string;
  locationBadge?: 'Home' | 'Outside' | string;
  attachmentType: TaskAttachmentType;
  url?: string;
  extraLinks?: TaskLink[];
  filePath?: string;
  idbFileId?: string;
  idbFileName?: string;
  reminderTime?: string; // optional HH:mm override
  reminderMode?: ReminderMode;
}

export interface StudyDayPlan {
  dayNumber: number;
  isRestDay: boolean;
  tasks: StudyTask[];
  reminderTime?: string; // optional HH:mm override
  reminderMode?: ReminderMode;
}

export interface StudyPlan {
  id: string;
  name: string;
  description?: string;
  startDate: string; // YYYY-MM-DD
  days: StudyDayPlan[];
  remindersEnabled: boolean;
  defaultReminderTime: string; // HH:mm
  reminderMode: ReminderMode;
  createdAt: string;
  updatedAt: string;
}

// planId -> key ('taskId' or 'rest-day-N') -> boolean
export type PlanProgressMap = Record<string, Record<string, boolean>>;
