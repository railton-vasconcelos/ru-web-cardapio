import { Apple, Coffee, Croissant, Sparkles } from 'lucide-react';
import type { DesjejumInfo } from '../types';
import { MealIllustration } from './MealIllustration';

interface DesjejumCardProps {
  desjejum?: DesjejumInfo;
}

export function DesjejumCard({ desjejum }: DesjejumCardProps) {
  if (!desjejum || desjejum.itens.length === 0) return null;

  const groups = [
    { key: 'bebidas', label: 'Bebidas', items: desjejum.bebidas, icon: Coffee },
    { key: 'paes', label: 'Pães', items: desjejum.paes, icon: Croissant },
    { key: 'frutas', label: 'Frutas', items: desjejum.frutas, icon: Apple },
    { key: 'especial', label: 'Especial', items: desjejum.especial, icon: Sparkles },
  ].filter((g) => g.items.length > 0);

  return (
    <article className="ru-desjejum-card">
      <header className="ru-meal-header">
        <MealIllustration variant="desjejum" />
        <div className="ru-meal-heading">
          <div className="ru-meal-title-row">
            <h2>Desjejum</h2>
            <span className="ru-exclusive-badge">Exclusivo Residência / Auxílio Moradia</span>
          </div>
          <p className="ru-meal-sub">Café da manhã servido aos residentes universitários</p>
        </div>
      </header>

      {groups.length > 0 ? (
        <dl className="ru-desjejum-grid">
          {groups.map((group) => {
            const Icon = group.icon;
            return (
              <div key={group.key} className="ru-meal-row">
                <dt>
                  <Icon size={14} strokeWidth={1.9} aria-hidden="true" />
                  <span>{group.label}</span>
                </dt>
                <dd>{group.items.join(', ')}</dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <p className="ru-desjejum-fallback">{desjejum.itens.join(', ')}</p>
      )}
    </article>
  );
}
