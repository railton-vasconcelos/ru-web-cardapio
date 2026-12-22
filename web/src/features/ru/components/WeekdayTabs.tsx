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
    <nav className="ru-weekday-nav" aria-label="Dias da semana">
      <div className="ru-weekday-list" role="tablist" aria-label="Selecionar dia do cardápio">
        {WEEKDAY_ORDER.map((weekday) => {
          const day = byWeekday.get(weekday);
          const isSelected = selectedDay === weekday;
          const isToday = day?.date === todayIsoDate;
          const isClosed = day?.status === 'sem_funcionamento';

          return (
            <button
              key={weekday}
              type="button"
              role="tab"
              id={`tab-${weekday}`}
              aria-selected={isSelected}
              aria-controls="ru-day-panel"
              aria-label={`${WEEKDAY_FULL[weekday]}${day ? `, ${formatDateShort(day.date)}` : ''}${isToday ? ' (hoje)' : ''}`}
              className={`ru-weekday-tab${isSelected ? ' is-active' : ''}${isToday ? ' is-today' : ''}${isClosed ? ' is-closed' : ''}`}
              onClick={() => onSelect(weekday)}
            >
              <span className="ru-weekday-top">
                <span className="ru-weekday-name">{WEEKDAY_SHORT[weekday]}</span>
                {isToday && <span className="ru-today-pill">Hoje</span>}
              </span>
              <span className="ru-weekday-date">
                {day ? formatDateShort(day.date) : '--/--'}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
