import type { Weekday } from '../types/menu.js';

const WEEKDAYS: Weekday[] = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'];

/**
 * Returns YYYY-MM-DD and day-of-week (0=Sun..6=Sat) in the target timezone (America/Fortaleza).
 */
export function getLocalDateParts(now = new Date(), timeZone = 'America/Fortaleza'): {
  isoDate: string;
  dayOfWeek: number;
} {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const isoDate = formatter.format(now); // YYYY-MM-DD
  const [y, m, d] = isoDate.split('-').map(Number);
  const utcMidday = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return { isoDate, dayOfWeek: utcMidday.getUTCDay() };
}

/**
 * Computes ISO week identifier (e.g., "2026-W48") for a given YYYY-MM-DD date.
 */
export function getIsoWeekId(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Returns the 5 Mon-Fri dates (YYYY-MM-DD + weekday) for the week containing `referenceIsoDate`.
 */
export function getWeekdaysForDate(referenceIsoDate: string): Array<{ date: string; weekday: Weekday }> {
  const [y, m, d] = referenceIsoDate.split('-').map(Number);
  const ref = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dayOfWeek = ref.getUTCDay() || 7; // 1=Mon..7=Sun
  const monday = new Date(ref);
  monday.setUTCDate(ref.getUTCDate() - (dayOfWeek - 1));

  return WEEKDAYS.map((weekday, idx) => {
    const target = new Date(monday);
    target.setUTCDate(monday.getUTCDate() + idx);
    const date = target.toISOString().slice(0, 10);
    return { date, weekday };
  });
}

const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** "07 a 11 de dezembro", or "30 de novembro a 04 de dezembro" across months. */
export function formatPeriodBr(firstIso: string, lastIso: string): string {
  const [, m1, d1] = firstIso.split('-');
  const [, m2, d2] = lastIso.split('-');
  const month = (m: string) => MONTHS[Number(m) - 1];
  return m1 === m2
    ? `${d1} a ${d2} de ${month(m2)}`
    : `${d1} de ${month(m1)} a ${d2} de ${month(m2)}`;
}
