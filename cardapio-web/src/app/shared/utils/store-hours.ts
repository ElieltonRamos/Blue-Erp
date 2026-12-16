import { StoreHours } from "../../features/store-info/types/store";

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function intervalsOf(hours: StoreHours[], weekday: number): string {
  return hours
    .filter((hour) => hour.weekday === weekday)
    .sort((a, b) => a.open.localeCompare(b.open))
    .map((hour) => `${hour.open} às ${hour.close}`)
    .join(' e ');
}

export function formatTodayHours(hours: StoreHours[], now: Date = new Date()): string {
  return intervalsOf(hours, now.getDay()) || 'Fechado';
}

export function formatStoreHours(hours: StoreHours[]): { days: string; times: string }[] {
  const groups: { start: number; end: number; times: string }[] = [];

  WEEK_ORDER.forEach((weekday, index) => {
    const times = intervalsOf(hours, weekday) || 'Fechado';
    const last = groups[groups.length - 1];
    if (last && last.times === times) last.end = index;
    else groups.push({ start: index, end: index, times });
  });

  return groups.map(({ start, end, times }) => {
    const first = WEEKDAYS[WEEK_ORDER[start]];
    const final = WEEKDAYS[WEEK_ORDER[end]];
    const days =
      start === end ? first : end - start === 1 ? `${first} e ${final}` : `${first} a ${final}`;
    return { days, times };
  });
}

export function formatDeliveryTime(min: number | null, max: number | null): string | null {
  if (min !== null && max !== null) return min === max ? `${min} min` : `${min} a ${max} min`;
  if (min !== null) return `a partir de ${min} min`;
  if (max !== null) return `até ${max} min`;
  return null;
}
