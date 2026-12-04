import { useRef, useState } from 'react';
import {
  AlarmClock,
  Bell,
  CalendarRange,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { PlanProgressMap, StudyPlan } from '../types/plan';
import { formatDateRange } from '../utils/dates';

interface PlansLibraryProps {
  plans: StudyPlan[];
  progressMap: PlanProgressMap;
  onOpenPlan: (planId: string) => void;
  onEditPlan: (planId: string) => void;
  onDuplicatePlan: (planId: string) => void;
  onResetPlanProgress: (planId: string) => void;
  onDeletePlan: (planId: string) => void;
  onGoToBuilder: () => void;
  onExportPlans: () => void;
  onImportPlans: (file: File) => void;
}

export function PlansLibrary({
  plans,
  progressMap,
  onOpenPlan,
  onEditPlan,
  onDuplicatePlan,
  onResetPlanProgress,
  onDeletePlan,
  onGoToBuilder,
  onExportPlans,
  onImportPlans,
}: PlansLibraryProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'reset' | 'delete';
    plan: StudyPlan;
  } | null>(null);

  return (
    <div className="space-y-5">
      {/* Library Toolbar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            My Study Plans ({plans.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select a plan to track daily tasks, or back up your library as JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportPlans}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/75 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/75 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportPlans(file);
                e.target.value = '';
              }
            }}
          />

          <button
            type="button"
            onClick={onGoToBuilder}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-500/25 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Plan</span>
          </button>
        </div>
      </div>

      {/* Plans Grid */}
      {plans.length === 0 ? (
        <div className="glass-panel rounded-3xl p-8 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
            You don&apos;t have any study plans yet.
          </p>
          <button
            type="button"
            onClick={onGoToBuilder}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Your First Plan</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {plans.map((plan) => {
            const planProgress = progressMap[plan.id] ?? {};
            const totalTasks = plan.days.reduce(
              (acc, d) => acc + (d.isRestDay ? 0 : d.tasks.length),
              0
            );
            const completedTasks = plan.days.reduce((acc, d) => {
              if (d.isRestDay) return acc;
              return (
                acc +
                d.tasks.filter((t) => Boolean(planProgress[t.id])).length
              );
            }, 0);
            const pct =
              totalTasks > 0
                ? Math.round((completedTasks / totalTasks) * 100)
                : 0;

            return (
              <article
                key={plan.id}
                className="glass-panel rounded-3xl p-5 transition hover:border-indigo-400/60"
              >
                <div
                  onClick={() => onOpenPlan(plan.id)}
                  className="cursor-pointer group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition truncate">
                          {plan.name}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/12 text-indigo-700 dark:text-indigo-300">
                          {plan.days.length} Days
                        </span>
                        {plan.remindersEnabled && (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              plan.reminderMode === 'alarm'
                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {plan.reminderMode === 'alarm' ? (
                              <AlarmClock className="w-3 h-3" />
                            ) : (
                              <Bell className="w-3 h-3" />
                            )}
                            {plan.defaultReminderTime}
                          </span>
                        )}
                      </div>

                      {plan.description && (
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2 mb-2">
                          {plan.description}
                        </p>
                      )}

                      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <CalendarRange className="w-3.5 h-3.5" />
                        <span>
                          {formatDateRange(plan.startDate, plan.days.length)}
                        </span>
                      </div>
                    </div>

                    <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition shrink-0">
                      <ChevronRight className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-600 dark:text-slate-300">
                        {completedTasks} / {totalTasks} Tasks Completed
                      </span>
                      <span className="text-indigo-600 dark:text-indigo-400">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800/90 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-700/50 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenPlan(plan.id)}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
                  >
                    Open Plan
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditPlan(plan.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDuplicatePlan(plan.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Duplicate</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmAction({ type: 'reset', plan })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-400 hover:text-amber-600 dark:hover:text-amber-400 transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmAction({ type: 'delete', plan })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:border-rose-400 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel w-full max-w-sm rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {confirmAction.type === 'delete'
                ? `Delete "${confirmAction.plan.name}"?`
                : `Reset progress for "${confirmAction.plan.name}"?`}
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {confirmAction.type === 'delete'
                ? 'This will permanently remove this plan and its scheduled notifications.'
                : 'This will clear all completed checkboxes for this plan so you can start a fresh cycle.'}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-200/70 dark:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmAction.type === 'delete') {
                    onDeletePlan(confirmAction.plan.id);
                  } else {
                    onResetPlanProgress(confirmAction.plan.id);
                  }
                  setConfirmAction(null);
                }}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
              >
                {confirmAction.type === 'delete' ? 'Delete' : 'Yes, Reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
