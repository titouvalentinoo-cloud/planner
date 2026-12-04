import { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, ExternalLink, Loader2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { getStoredFile } from '../utils/idbFiles';

interface LesenModalProps {
  title: string;
  path?: string;
  idbFileId?: string;
  dayNumber: number;
  onClose: () => void;
}

export function LesenModal({
  title,
  path,
  idbFileId,
  dayNumber,
  onClose,
}: LesenModalProps) {
  const isNative = Capacitor.isNativePlatform();
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() =>
    path ? `./${path.replace(/^\/+/, '')}` : null
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;

    if (path) {
      setResolvedSrc(`./${path.replace(/^\/+/, '')}`);
      setLoadError(null);
      return;
    }

    if (idbFileId) {
      setResolvedSrc(null);
      setLoadError(null);
      getStoredFile(idbFileId)
        .then((record) => {
          if (cancelled) return;
          if (!record) {
            setLoadError('Custom HTML file not found in offline storage.');
            return;
          }
          objectUrl = URL.createObjectURL(
            new Blob([record.data], { type: 'text/html' })
          );
          setResolvedSrc(objectUrl);
        })
        .catch(() => {
          if (!cancelled) {
            setLoadError('Failed to load custom HTML file.');
          }
        });
    }

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [path, idbFileId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Day ${dayNumber}: ${title}`}
    >
      <header className="flex items-center justify-between gap-3 px-4 py-3 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 shadow-sm pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Plan</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 shrink-0">
              <BookOpen className="w-3.5 h-3.5" />
              Day {dayNumber} · HTML
            </span>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h2>
          </div>
        </div>

        {!isNative && resolvedSrc && (
          <a
            href={resolvedSrc}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition shrink-0"
          >
            <span>Open in New Tab</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </header>

      <div className="flex-1 w-full bg-white dark:bg-slate-950 overflow-hidden flex items-center justify-center">
        {loadError ? (
          <p className="text-sm text-rose-600 dark:text-rose-400 px-4 text-center">
            {loadError}
          </p>
        ) : !resolvedSrc ? (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading offline HTML lesson...</span>
          </div>
        ) : (
          <iframe
            src={resolvedSrc}
            title={title}
            className="w-full h-full border-0"
          />
        )}
      </div>
    </div>
  );
}
