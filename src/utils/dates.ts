export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseISODateLocal(isoDate: string): Date {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  const [y, m, d] = parts;
  return new Date(y, m - 1, d);
}

export function addDaysISO(startDateISO: string, offsetDays: number): string {
  const base = parseISODateLocal(startDateISO);
  base.setDate(base.getDate() + offsetDays);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDayDate(startDateISO: string, dayNumber: number): {
  isoDate: string;
  weekday: string;
  shortDate: string;
  fullLabel: string;
} {
  const isoDate = addDaysISO(startDateISO, dayNumber - 1);
  const dateObj = parseISODateLocal(isoDate);
  const weekday = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
  const shortDate = dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return {
    isoDate,
    weekday,
    shortDate,
    fullLabel: `${weekday}, ${shortDate}`,
  };
}

export function formatDateRange(startDateISO: string, totalDays: number): string {
  if (totalDays <= 0) return startDateISO;
  const start = parseISODateLocal(startDateISO).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const endISO = addDaysISO(startDateISO, Math.max(0, totalDays - 1));
  const end = parseISODateLocal(endISO).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${start} – ${end}`;
}

export function combineDateAndTime(isoDate: string, timeHHMM: string): Date {
  const base = parseISODateLocal(isoDate);
  const [hhStr, mmStr] = (timeHHMM || '09:00').split(':');
  const hh = Math.min(23, Math.max(0, Number(hhStr) || 9));
  const mm = Math.min(59, Math.max(0, Number(mmStr) || 0));
  base.setHours(hh, mm, 0, 0);
  return base;
}
