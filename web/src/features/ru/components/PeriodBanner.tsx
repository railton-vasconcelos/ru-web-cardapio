import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { stripMarkdownStars } from '../lib/ruSchedule';
import type { RuPeriodStatus } from '../types';

interface PeriodBannerProps {
  status: RuPeriodStatus;
}

export function PeriodBanner({ status }: PeriodBannerProps) {
  const [expanded, setExpanded] = useState(false);

  if (status.mode !== 'vacation_special') return null;

  const rules = (status.vacationFooterLines ?? [])
    .map(stripMarkdownStars)
    .filter((line) => line.length > 0 && !line.toLowerCase().startsWith('regime especial de férias'));

  return (
    <section className="ru-vacation-strip" aria-label="Regime especial de férias">
      <div className="ru-vacation-row">
        <div className="ru-vacation-summary">
          <strong>Regime especial de férias (04/01 a 28/02)</strong>
          <span>Pici I, Benfica, Porangabuçu e Labomar abertos · Jantar das 17:00 às 19:00 · Pici II reabre em 01/03.</span>
        </div>

        {rules.length > 0 && (
          <button
            type="button"
            className="ru-text-toggle"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            <span>{expanded ? 'Fechar regras' : 'Quem pode acessar'}</span>
            {expanded ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
          </button>
        )}
      </div>

      {expanded && rules.length > 0 && (
        <ul className="ru-vacation-list">
          {rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
