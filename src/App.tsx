import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  FolderKanban,
  Moon,
  PlusCircle,
  Sun,
  X,
} from 'lucide-react';
import type { PlanProgressMap, ReminderMode, StudyPlan, StudyTask } from './types/plan';
import { createDefaultGermanPlan, DEFAULT_GERMAN_PLAN_ID } from './data/defaultPlan';
import { loadHoerenLinks } from './utils/links';
import { openExamPdf, openExternalUrl, openStoredPdf } from './utils/openExternal';
import {
  cancelPlanNotifications,
  sendTestNotification,
  syncPlanNotifications,
} from './utils/notifications';
import { LesenModal } from './components/LesenModal';
import { PlansLibrary } from './components/PlansLibrary';
import { PlanDetailView } from './components/PlanDetailView';
import { PlanBuilder } from './components/PlanBuilder';

const PLANS_STORAGE_KEY = 'deutsch-plan-plans-v2';
const PROGRESS_STORAGE_KEY = 'deutsch-plan-progress-v2';
const LEGACY_PROGRESS_KEY = 'deutsch-plan-progress-v1';
const THEME_STORAGE_KEY = 'deutsch-plan-theme';

type ActiveView =
  | { type: 'library' }
  | { type: 'detail'; planId: string }
  | { type: 'builder'; editPlanId?: string };

function loadInitialPlans(): StudyPlan[] {
  try {
    const raw = localStorage.getItem(PLANS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudyPlan[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return [createDefaultGermanPlan()];
}

function loadInitialProgress(): PlanProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PlanProgressMap;
    }

    // Migrate legacy v1 progress if present
    const legacyRaw = localStorage.getItem(LEGACY_PROGRESS_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Record<
        number,
        { lesen?: boolean; hoeren?: boolean; exam?: boolean; rest?: boolean }
      >;
      const migrated: Record<string, boolean> = {};
      for (const [dayStr, val] of Object.entries(legacy)) {
        const d = Number(dayStr);
        if (val.lesen) migrated[`d${d}-lesen`] = true;
        if (val.hoeren) migrated[`d${d}-hoeren`] = true;
        if (val.exam) migrated[`d${d}-exam`] = true;
        if (val.rest) migrated[`rest-day-${d}`] = true;
      }
      return { [DEFAULT_GERMAN_PLAN_ID]: migrated };
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function App() {
  const [plans, setPlans] = useState<StudyPlan[]>(loadInitialPlans);
  const [progressMap, setProgressMap] = useState<PlanProgressMap>(loadInitialProgress);
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [view, setView] = useState<ActiveView>({ type: 'library' });

  const [activeHtml, setActiveHtml] = useState<{
    dayNumber: number;
    title: string;
    path?: string;
    idbFileId?: string;
  } | null>(null);
  const [openingTaskId, setOpeningTaskId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    kind: 'error' | 'success';
    text: string;
  } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(plans));
    } catch {
      // ignore
    }
  }, [plans]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progressMap));
    } catch {
      // ignore
    }
  }, [progressMap]);

  // Hydrate default 14 Day German plan's Hören URLs from bundled links/*.txt
  useEffect(() => {
    loadHoerenLinks()
      .then((links) => {
        setPlans((prev) =>
          prev.map((plan) => {
            if (plan.id !== DEFAULT_GERMAN_PLAN_ID) return plan;
            return {
              ...plan,
              days: plan.days.map((day) => {
                if (day.isRestDay) return day;
                // Map day 1-6 -> index 0-5, day 8-13 -> index 6-11
                const itemIdx =
                  day.dayNumber <= 6
                    ? day.dayNumber - 1
                    : day.dayNumber >= 8 && day.dayNumber <= 13
                      ? day.dayNumber - 2
                      : -1;
                if (itemIdx < 0) return day;

                return {
                  ...day,
                  tasks: day.tasks.map((t) => {
                    if (t.id !== `d${day.dayNumber}-hoeren`) return t;
                    return {
                      ...t,
                      extraLinks: [
                        { label: 'Easy German', url: links.easyGerman[itemIdx] || '' },
                        { label: 'ZDF', url: links.zdf[itemIdx] || '' },
                      ],
                    };
                  }),
                };
              }),
            };
          })
        );
      })
      .catch(() => {
        // Links will still work if already cached in state
      });
  }, []);

  const activePlan = useMemo(() => {
    if (view.type === 'detail') {
      return plans.find((p) => p.id === view.planId) ?? null;
    }
    if (view.type === 'builder' && view.editPlanId) {
      return plans.find((p) => p.id === view.editPlanId) ?? null;
    }
    return null;
  }, [plans, view]);

  const handleSavePlan = async (savedPlan: StudyPlan) => {
    setPlans((prev) => {
      const exists = prev.some((p) => p.id === savedPlan.id);
      if (exists) {
        return prev.map((p) => (p.id === savedPlan.id ? savedPlan : p));
      }
      return [savedPlan, ...prev];
    });

    setView({ type: 'detail', planId: savedPlan.id });

    try {
      const res = await syncPlanNotifications(savedPlan);
      if (savedPlan.remindersEnabled) {
        setStatusBanner({
          kind: res.message ? 'error' : 'success',
          text:
            res.message ||
            `Saved "${savedPlan.name}" and scheduled ${res.scheduledCount} ${savedPlan.reminderMode}(s).`,
        });
      } else {
        setStatusBanner({
          kind: 'success',
          text: `Saved "${savedPlan.name}".`,
        });
      }
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        text:
          err instanceof Error
            ? `Plan saved, but reminder scheduling failed: ${err.message}`
            : 'Plan saved, but reminder scheduling failed.',
      });
    }
  };

  const handleChangePlanStartDate = async (planId: string, newStartDate: string) => {
    let updatedPlan: StudyPlan | null = null;
    setPlans((prev) =>
      prev.map((p) => {
        if (p.id !== planId) return p;
        updatedPlan = {
          ...p,
          startDate: newStartDate,
          updatedAt: new Date().toISOString(),
        };
        return updatedPlan;
      })
    );

    if (updatedPlan && (updatedPlan as StudyPlan).remindersEnabled) {
      await syncPlanNotifications(updatedPlan);
    }
  };

  const handleDuplicatePlan = (planId: string) => {
    const source = plans.find((p) => p.id === planId);
    if (!source) return;
    const now = new Date().toISOString();
    const copy: StudyPlan = {
      ...source,
      id: `plan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: `${source.name} (Copy)`,
      remindersEnabled: false,
      createdAt: now,
      updatedAt: now,
    };
    setPlans((prev) => [copy, ...prev]);
    setStatusBanner({
      kind: 'success',
      text: `Duplicated "${source.name}".`,
    });
  };

  const handleResetPlanProgress = (planId: string) => {
    setProgressMap((prev) => {
      const next = { ...prev };
      delete next[planId];
      return next;
    });
    setStatusBanner({
      kind: 'success',
      text: 'Plan progress has been reset.',
    });
  };

  const handleDeletePlan = async (planId: string) => {
    await cancelPlanNotifications(planId);
    setPlans((prev) => prev.filter((p) => p.id !== planId));
    setProgressMap((prev) => {
      const next = { ...prev };
      delete next[planId];
      return next;
    });
    if (view.type === 'detail' && view.planId === planId) {
      setView({ type: 'library' });
    }
    setStatusBanner({
      kind: 'success',
      text: 'Plan deleted.',
    });
  };

  const handleToggleTask = (planId: string, taskId: string) => {
    setProgressMap((prev) => {
      const currentPlan = prev[planId] ?? {};
      return {
        ...prev,
        [planId]: {
          ...currentPlan,
          [taskId]: !currentPlan[taskId],
        },
      };
    });
  };

  const handleOpenHtmlTask = (dayNumber: number, task: StudyTask) => {
    setActiveHtml({
      dayNumber,
      title: task.title,
      path: task.filePath,
      idbFileId: task.idbFileId,
    });
  };

  const handleOpenPdfTask = async (task: StudyTask) => {
    setStatusBanner(null);
    setOpeningTaskId(task.id);
    try {
      if (task.attachmentType === 'pdf-idb' && task.idbFileId) {
        await openStoredPdf(task.idbFileId, task.idbFileName);
      } else if (task.filePath) {
        await openExamPdf(task.filePath);
      }
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        text:
          err instanceof Error
            ? `Failed to open PDF: ${err.message}`
            : 'Failed to open PDF.',
      });
    } finally {
      setOpeningTaskId(null);
    }
  };

  const handleTestReminder = async (mode: ReminderMode, planName: string) => {
    try {
      const res = await sendTestNotification(mode, planName);
      setStatusBanner({
        kind: res.ok ? 'success' : 'error',
        text: res.message,
      });
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        text:
          err instanceof Error
            ? `Test failed: ${err.message}`
            : 'Could not trigger test notification.',
      });
    }
  };

  const handleExportPlans = () => {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      plans,
      progressMap,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-plans-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setStatusBanner({
      kind: 'success',
      text: 'Exported plans & progress backup JSON.',
    });
  };

  const handleImportPlans = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        plans?: StudyPlan[];
        progressMap?: PlanProgressMap;
      };
      if (!Array.isArray(parsed.plans)) {
        throw new Error('Invalid backup file format.');
      }
      setPlans(parsed.plans);
      if (parsed.progressMap) {
        setProgressMap(parsed.progressMap);
      }
      setView({ type: 'library' });
      setStatusBanner({
        kind: 'success',
        text: `Imported ${parsed.plans.length} plan(s) successfully.`,
      });
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        text:
          err instanceof Error ? `Import failed: ${err.message}` : 'Import failed.',
      });
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden pb-24 sm:pb-14">
      {/* Subtle Modern Gradient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-indigo-400/25 dark:bg-indigo-600/20 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-[28rem] w-[28rem] rounded-full bg-sky-400/20 dark:bg-sky-500/15 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-amber-300/20 dark:bg-emerald-600/15 blur-3xl" />
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))]">
        {/* Top Navigation Bar */}
        <nav className="glass-panel rounded-2xl px-4 py-3 mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
              <BookOpenCheck className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900 dark:text-white">
              Study Planner
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setView({ type: 'library' })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                view.type !== 'builder'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>My Plans</span>
            </button>

            <button
              type="button"
              onClick={() => setView({ type: 'builder' })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                view.type === 'builder'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Create New Plan</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="p-2 rounded-xl bg-white/75 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600" />
            )}
          </button>
        </nav>

        {/* Status / Notification Toast Banner */}
        {statusBanner && (
          <div
            className={`mb-5 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm ${
              statusBanner.kind === 'error'
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-800 dark:text-rose-200'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {statusBanner.kind === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{statusBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              aria-label="Dismiss message"
              className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main Content */}
        {view.type === 'library' && (
          <PlansLibrary
            plans={plans}
            progressMap={progressMap}
            onOpenPlan={(planId) => setView({ type: 'detail', planId })}
            onEditPlan={(planId) =>
              setView({ type: 'builder', editPlanId: planId })
            }
            onDuplicatePlan={handleDuplicatePlan}
            onResetPlanProgress={handleResetPlanProgress}
            onDeletePlan={handleDeletePlan}
            onGoToBuilder={() => setView({ type: 'builder' })}
            onExportPlans={handleExportPlans}
            onImportPlans={handleImportPlans}
          />
        )}

        {view.type === 'detail' && activePlan && (
          <PlanDetailView
            plan={activePlan}
            planProgress={progressMap[activePlan.id] ?? {}}
            openingTaskId={openingTaskId}
            onBackToLibrary={() => setView({ type: 'library' })}
            onEditPlan={() =>
              setView({ type: 'builder', editPlanId: activePlan.id })
            }
            onChangeStartDate={(d) =>
              handleChangePlanStartDate(activePlan.id, d)
            }
            onResetProgress={() => handleResetPlanProgress(activePlan.id)}
            onToggleTask={(taskId) => handleToggleTask(activePlan.id, taskId)}
            onOpenHtmlTask={handleOpenHtmlTask}
            onOpenPdfTask={handleOpenPdfTask}
            onOpenUrl={openExternalUrl}
            onTestReminder={handleTestReminder}
          />
        )}

        {view.type === 'builder' && (
          <PlanBuilder
            initialPlan={activePlan}
            onSavePlan={handleSavePlan}
            onCancel={() =>
              view.editPlanId
                ? setView({ type: 'detail', planId: view.editPlanId })
                : setView({ type: 'library' })
            }
            onTestReminder={handleTestReminder}
          />
        )}
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 bg-gradient-to-t from-slate-100/95 via-slate-100/80 to-transparent dark:from-slate-950/95 dark:via-slate-950/80">
        <div className="glass-panel rounded-2xl p-1.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setView({ type: 'library' })}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              view.type !== 'builder'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <FolderKanban className="w-4 h-4" />
            <span>My Plans</span>
          </button>
          <button
            type="button"
            onClick={() => setView({ type: 'builder' })}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              view.type === 'builder'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create New Plan</span>
          </button>
        </div>
      </div>

      {/* Full-screen HTML Lesson Modal */}
      {activeHtml && (
        <LesenModal
          dayNumber={activeHtml.dayNumber}
          title={activeHtml.title}
          path={activeHtml.path}
          idbFileId={activeHtml.idbFileId}
          onClose={() => setActiveHtml(null)}
        />
      )}
    </div>
  );
}

export default App;
