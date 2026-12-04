import { useMemo, useState } from 'react';
import {
  AlarmClock,
  ArrowLeft,
  Bell,
  Calendar,
  Edit3,
  RotateCcw,
} from 'lucide-react';
import type { StudyPlan, StudyTask } from '../types/plan';
import { formatDateRange } from '../utils/dates';
import { DayCard } from './DayCard';

interface PlanDetailViewProps {
  plan: StudyPlan;
  planProgress: Record<string, boolean>;
  openingTaskId: string | null;
  onBackToLibrary: () => void;
  onEditPlan: () => void;
  onChangeStartDate: (newStartDate: string) => void;
  onResetProgress: () => void;
  onToggleTask: (taskId: string) => void;
  onOpenHtmlTask: (dayNumber: number, task: StudyTask) => void;
  onOpenPdfTask: (task: StudyTask) => void;
  onOpenUrl: (url: string) => void;
  onTestReminder: (mode: 'notification' | 'alarm', planName: string) => void;
}

export function PlanDetailView({
  plan,
  planProgress,
  openingTaskId,
  onBackToLibrary,
  onEditPlan,
  onChangeStartDate,
  onResetProgress,
  onToggleTask,
  onOpenHtmlTask,
  onOpenPdfTask,
  onOpenUrl,
  onTestReminder,
}: PlanDetailViewProps) {
  const [weekFilter, setWeekFilter] = useState<'all' | number>('all');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const totalTasks = useMemo(
    () =>
      plan.days.reduce(
        (acc, d) => acc + (d.isRestDay ? 0 : d.tasks.length),
        0
      ),
    [plan.days]
  );

  const completedTasks = useMemo(
    () =>
      plan.days.reduce((acc, d) => {
        if (d.isRestDay) return acc;
        return acc + d.tasks.filter((t) => Boolean(planProgress[t.id])).length;
      }, 0),
    [plan.days, planProgress]
  );

  const completionPct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const totalWeeks = Math.ceil(plan.days.length / 7);

  const visibleDays = useMemo(() => {
    if (weekFilter === 'all') return plan.days;
    const startIdx = (weekFilter - 1) * 7;
    return plan.days.slice(startIdx, startIdx + 7);
  }, [plan.days, weekFilter]);

  return (
    <div className="space-y-5">
      {/* Plan Header */}
      <header className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <button
            type="button"
            onClick={onBackToLibrary}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>My Plans</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onTestReminder(plan.reminderMode, plan.name)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 transition cursor-pointer"
            >
              {plan.reminderMode === 'alarm' ? (
                <AlarmClock className="w-3.5 h-3.5" />
              ) : (
                <Bell className="w-3.5 h-3.5" />
              )}
              <span>
                Test {plan.reminderMode === 'alarm' ? 'Alarm' : 'Notification'}
              </span>
            </button>

            <button
              type="button"
              onClick={onEditPlan}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Plan</span>
            </button>

            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-400 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {plan.name}
            </h2>
            {plan.description && (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {plan.description}
              </p>
            )}
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-1.5">
              {formatDateRange(plan.startDate, plan.days.length)} ·{' '}
              {plan.days.length} Days
            </p>
          </div>

          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/75 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Calendar className="w-3.5 h-3.5 text-indigo-500" />
            <span>Start:</span>
            <input
              type="date"
              value={plan.startDate}
              onChange={(e) => {
                if (e.target.value) onChangeStartDate(e.target.value);
              }}
              className="bg-transparent focus:outline-none text-slate-900 dark:text-white cursor-pointer"
            />
          </label>
        </div>

        {/* Progress Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs sm:text-sm font-semibold mb-2">
            <span className="text-slate-700 dark:text-slate-200">
              {completedTasks} / {totalTasks} Tasks Completed
            </span>
            <span className="text-indigo-600 dark:text-indigo-400">
              {completionPct}%
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-200/80 dark:bg-slate-800/90 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        {/* Week Filter Tabs */}
        {totalWeeks > 1 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <div
              className="inline-flex flex-wrap p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 border border-slate-300/40 dark:border-slate-700/60"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={weekFilter === 'all'}
                onClick={() => setWeekFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  weekFilter === 'all'
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                All Days ({plan.days.length})
              </button>
              {Array.from({ length: totalWeeks }, (_, i) => i + 1).map((wk) => (
                <button
                  key={wk}
                  type="button"
                  role="tab"
                  aria-selected={weekFilter === wk}
                  onClick={() => setWeekFilter(wk)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    weekFilter === wk
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Week {wk}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Day Cards */}
      <div className="space-y-4">
        {visibleDays.map((day) => (
          <DayCard
            key={day.dayNumber}
            day={day}
            startDate={plan.startDate}
            remindersEnabled={plan.remindersEnabled}
            defaultReminderTime={plan.defaultReminderTime}
            defaultReminderMode={plan.reminderMode}
            dayProgress={planProgress}
            openingTaskId={openingTaskId}
            onToggleTask={onToggleTask}
            onOpenHtmlTask={onOpenHtmlTask}
            onOpenPdfTask={onOpenPdfTask}
            onOpenUrl={onOpenUrl}
          />
        ))}
      </div>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel w-full max-w-sm rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Reset Plan Progress?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              This will clear all completed checkboxes for &ldquo;{plan.name}&rdquo;.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-200/70 dark:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setShowResetConfirm(false);
                }}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
              >
                Yes, Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
