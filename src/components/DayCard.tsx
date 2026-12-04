import {
  AlarmClock,
  Bell,
  BookOpen,
  Check,
  Coffee,
  ExternalLink,
  FileText,
  Home,
  Link2,
  Loader2,
  MapPin,
  Play,
} from 'lucide-react';
import type { StudyDayPlan, StudyTask } from '../types/plan';
import { formatDayDate } from '../utils/dates';

interface DayCardProps {
  day: StudyDayPlan;
  startDate: string;
  remindersEnabled: boolean;
  defaultReminderTime: string;
  defaultReminderMode: 'notification' | 'alarm';
  dayProgress: Record<string, boolean>;
  openingTaskId: string | null;
  onToggleTask: (taskId: string) => void;
  onOpenHtmlTask: (dayNumber: number, task: StudyTask) => void;
  onOpenPdfTask: (task: StudyTask) => void;
  onOpenUrl: (url: string) => void;
}

function TaskCheckbox({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center border transition-all shrink-0 cursor-pointer ${
        checked
          ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm shadow-indigo-500/30'
          : 'bg-white/70 dark:bg-slate-800/70 border-slate-300 dark:border-slate-600 hover:border-indigo-400 dark:hover:border-indigo-400'
      }`}
    >
      {checked && <Check className="w-4 h-4 stroke-[2.75]" />}
    </button>
  );
}

export function DayCard({
  day,
  startDate,
  remindersEnabled,
  defaultReminderTime,
  defaultReminderMode,
  dayProgress,
  openingTaskId,
  onToggleTask,
  onOpenHtmlTask,
  onOpenPdfTask,
  onOpenUrl,
}: DayCardProps) {
  const dateInfo = formatDayDate(startDate, day.dayNumber);
  const effectiveTime = day.reminderTime || defaultReminderTime;
  const effectiveMode = day.reminderMode || defaultReminderMode;

  if (day.isRestDay) {
    const restKey = `rest-day-${day.dayNumber}`;
    const restDone = Boolean(dayProgress[restKey]);

    return (
      <article
        className={`glass-panel rounded-2xl p-5 transition-all ${
          restDone ? 'ring-2 ring-emerald-500/40' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 dark:bg-amber-400/15 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Day {day.dayNumber}
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {dateInfo.fullLabel}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Rest / Free Review Day
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Optional check-in — consolidate notes or take a break.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleTask(restKey)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              restDone
                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                : 'bg-white/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-indigo-400'
            }`}
          >
            <Check className={`w-4 h-4 ${restDone ? 'opacity-100' : 'opacity-40'}`} />
            <span>{restDone ? 'Checked In' : 'Optional Check-in'}</span>
          </button>
        </div>
      </article>
    );
  }

  const totalTasks = day.tasks.length;
  const completedCount = day.tasks.filter((t) => Boolean(dayProgress[t.id])).length;
  const allDone = totalTasks > 0 && completedCount === totalTasks;

  return (
    <article
      className={`glass-panel rounded-2xl p-5 transition-all ${
        allDone ? 'ring-2 ring-emerald-500/45' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-600/12 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300">
            Day {day.dayNumber}
          </span>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            {dateInfo.fullLabel}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {(remindersEnabled || day.reminderTime) && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                effectiveMode === 'alarm'
                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  : 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
              }`}
              title={`Scheduled ${effectiveMode} at ${effectiveTime}`}
            >
              {effectiveMode === 'alarm' ? (
                <AlarmClock className="w-3 h-3" />
              ) : (
                <Bell className="w-3 h-3" />
              )}
              {effectiveTime}
            </span>
          )}

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
              allDone
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800/80 dark:text-slate-300'
            }`}
          >
            {allDone && <Check className="w-3.5 h-3.5" />}
            {completedCount} / {totalTasks} Done
          </span>
        </div>
      </div>

      {day.tasks.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 italic">
          No tasks added for this day yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {day.tasks.map((task) => {
            const checked = Boolean(dayProgress[task.id]);
            const isOpening = openingTaskId === task.id;
            const isOutside =
              task.locationBadge?.toLowerCase() === 'outside';

            return (
              <div
                key={task.id}
                className="glass-subcard rounded-xl p-3 flex items-start gap-3 transition hover:border-indigo-300/70 dark:hover:border-indigo-500/40"
              >
                <TaskCheckbox
                  checked={checked}
                  label={`Mark Day ${day.dayNumber} ${task.title} as complete`}
                  onChange={() => onToggleTask(task.id)}
                />

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    {task.locationBadge && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          isOutside
                            ? 'bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300'
                            : 'bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300'
                        }`}
                      >
                        {isOutside ? (
                          <MapPin className="w-3 h-3" />
                        ) : (
                          <Home className="w-3 h-3" />
                        )}
                        {task.locationBadge}
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200/75 text-slate-700 dark:bg-slate-700/70 dark:text-slate-200">
                      {task.category}
                    </span>

                    {task.reminderTime && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-violet-500/15 text-violet-700 dark:text-violet-300">
                        {task.reminderMode === 'alarm' ? (
                          <AlarmClock className="w-3 h-3" />
                        ) : (
                          <Bell className="w-3 h-3" />
                        )}
                        {task.reminderTime}
                      </span>
                    )}
                  </div>

                  {/* Attachment / Action rendering */}
                  {task.extraLinks && task.extraLinks.length > 0 ? (
                    <div className="space-y-1.5">
                      <div
                        className={`text-sm font-semibold ${
                          checked
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {task.extraLinks.map((lnk, i) => (
                          <button
                            key={`${task.id}-lnk-${i}`}
                            type="button"
                            disabled={!lnk.url}
                            onClick={() => lnk.url && onOpenUrl(lnk.url)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                              checked
                                ? 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                : i % 2 === 0
                                  ? 'bg-rose-500/12 text-rose-700 hover:bg-rose-500/20 dark:bg-rose-500/20 dark:text-rose-300'
                                  : 'bg-orange-500/12 text-orange-700 hover:bg-orange-500/20 dark:bg-orange-500/20 dark:text-orange-300'
                            }`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>{lnk.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : task.attachmentType === 'html-path' ||
                    task.attachmentType === 'html-idb' ? (
                    <button
                      type="button"
                      onClick={() => onOpenHtmlTask(day.dayNumber, task)}
                      className={`text-left text-sm sm:text-base font-semibold transition cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1.5 ${
                        checked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <BookOpen className="w-4 h-4 shrink-0 text-indigo-500" />
                      <span className="break-words">{task.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                    </button>
                  ) : task.attachmentType === 'pdf-path' ||
                    task.attachmentType === 'pdf-idb' ? (
                    <button
                      type="button"
                      disabled={isOpening}
                      onClick={() => onOpenPdfTask(task)}
                      className={`text-left text-sm sm:text-base font-semibold transition cursor-pointer hover:text-amber-700 dark:hover:text-amber-300 flex items-center gap-1.5 disabled:opacity-60 ${
                        checked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <FileText className="w-4 h-4 shrink-0 text-amber-500" />
                      <span className="break-words">{task.title}</span>
                      {isOpening ? (
                        <Loader2 className="w-4 h-4 animate-spin shrink-0 text-amber-600" />
                      ) : (
                        <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      )}
                    </button>
                  ) : task.attachmentType === 'url' && task.url ? (
                    <button
                      type="button"
                      onClick={() => onOpenUrl(task.url!)}
                      className={`text-left text-sm sm:text-base font-semibold transition cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1.5 ${
                        checked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <Link2 className="w-4 h-4 shrink-0 text-sky-500" />
                      <span className="break-words">{task.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                    </button>
                  ) : (
                    <div
                      className={`text-sm sm:text-base font-semibold ${
                        checked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
