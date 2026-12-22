import { formatDateShort, WEEKDAY_FULL, WEEKDAY_ORDER, WEEKDAY_SHORT } from '../lib/ruSchedule';
import type { DayMenu, Weekday } from '../types';

interface WeekdayTabsProps {
  days: DayMenu[];
  selectedDay: Weekday;
  todayIsoDate: string;
  onSelect: (day: Weekday) => void;
}

export function WeekdayTabs({ days, selectedDay, todayIsoDate, onSelect }: WeekdayTabsProps) {
  const byWeekday = new Map<Weekday, DayMenu>();
  for (const day of days) {
    byWeekday.set(day.weekday, day);
  }

  return (
    <nav className="ru-days-bar" aria-label="Dias da semana">
      <div className="ru-days-track" role="tablist" aria-label="Selecionar dia do cardápio">
        {WEEKDAY_ORDER.map((weekday) => {
          const day = byWeekday.get(weekday);
          const isSelected = selectedDay === weekday;
          const isToday = day?.date === todayIsoDate;

          return (
            <button
              key={weekday}
              type="button"
              role="tab"
              id={`tab-${weekday}`}
              aria-selected={isSelected}
              aria-controls="ru-day-panel"
              aria-label={`${WEEKDAY_FULL[weekday]}${day ? `, ${formatDateShort(day.date)}` : ''}${isToday ? ' (hoje)' : ''}`}
              className={`ru-day-tab${isSelected ? ' is-active' : ''}${isToday ? ' is-today' : ''}`}
              onClick={() => onSelect(weekday)}
            >
              <span className="ru-day-tab-name">
                {WEEKDAY_SHORT[weekday]}
                {isToday && <span className="ru-day-dot" aria-hidden="true" />}
              </span>
              <span className="ru-day-tab-date">
                {day ? formatDateShort(day.date) : '--/--'}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
