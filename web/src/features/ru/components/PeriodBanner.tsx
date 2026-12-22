import { AlertTriangle, CalendarClock, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { stripMarkdownStars } from '../lib/ruSchedule';
import type { RuPeriodStatus } from '../types';

interface PeriodBannerProps {
  status: RuPeriodStatus;
}

export function PeriodBanner({ status }: PeriodBannerProps) {
  const [expanded, setExpanded] = useState(false);

  if (status.mode === 'normal') return null;

  if (status.mode === 'closed_recess') {
    return (
      <section className="ru-period-banner is-recess" role="status" aria-live="polite">
        <div className="ru-period-icon">
          <AlertTriangle size={20} strokeWidth={1.85} aria-hidden="true" />
        </div>
        <div className="ru-period-content">
          <div className="ru-period-heading">
            <span className="ru-period-badge">Recesso acadêmico</span>
            <h2>RU fechado de 21/12 a 03/01</h2>
          </div>
          <p className="ru-period-desc">
            {status.recessNotice ??
              'Restaurantes fechados em recesso de 21/12 a 03/01. Reabertura em 04/01 em regime especial de férias.'}
          </p>
        </div>
      </section>
    );
  }

  const rules = (status.vacationFooterLines ?? [])
    .map(stripMarkdownStars)
    .filter((line) => line.length > 0 && !line.toLowerCase().startsWith('regime especial de férias'));

  return (
    <section className="ru-period-banner is-vacation" aria-label="Regime especial de férias">
      <div className="ru-period-top">
        <div className="ru-period-icon">
          <CalendarClock size={20} strokeWidth={1.85} aria-hidden="true" />
        </div>
        <div className="ru-period-content">
          <div className="ru-period-heading">
            <span className="ru-period-badge">Regime especial de férias · 04/01 a 28/02</span>
            <h2>Pici II fechado · Jantar das 17:00 às 19:00</h2>
          </div>
          <p className="ru-period-desc">
            Abertos: Pici I, Benfica, Porangabuçu e Labomar. Pici II reabre em 01/03.
          </p>
        </div>
        {rules.length > 0 && (
          <button
            type="button"
            className="ru-period-toggle"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            <span>{expanded ? 'Ocultar regras' : 'Ver regras'}</span>
            {expanded ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
          </button>
        )}
      </div>

      {expanded && rules.length > 0 && (
        <ul className="ru-period-rules">
          {rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
