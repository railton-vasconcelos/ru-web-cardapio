import {
  Apple,
  CupSoda,
  Leaf,
  Salad,
  Soup,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';
import type { MealItems } from '../types';
import { MealIllustration } from './MealIllustration';

interface MealCardProps {
  variant: 'almoco' | 'jantar';
  title: string;
  scheduleHint: string;
  meal?: MealItems;
}

interface SecondaryRow {
  key: string;
  label: string;
  items: string[];
  icon: typeof Soup;
}

export function MealCard({ variant, title, scheduleHint, meal }: MealCardProps) {
  const hasAnyItem =
    Boolean(meal) &&
    (meal!.principal.length > 0 ||
      meal!.vegetariano.length > 0 ||
      meal!.acompanhamentos.length > 0 ||
      Boolean(meal!.guarnicao?.length) ||
      Boolean(meal!.salada?.length) ||
      Boolean(meal!.sobremesa?.length) ||
      Boolean(meal!.suco?.length));

  const secondaryRows: SecondaryRow[] = meal
    ? [
        { key: 'acompanhamentos', label: 'Acompanhamento', items: meal.acompanhamentos, icon: Utensils },
        { key: 'guarnicao', label: 'Guarnição', items: meal.guarnicao ?? [], icon: Soup },
        { key: 'salada', label: 'Salada', items: meal.salada ?? [], icon: Salad },
        { key: 'sobremesa', label: 'Sobremesa', items: meal.sobremesa ?? [], icon: Apple },
        { key: 'suco', label: 'Suco', items: meal.suco ?? [], icon: CupSoda },
      ].filter((row) => row.items.length > 0)
    : [];

  return (
    <article className={`ru-meal-card ru-meal-${variant}`}>
      <header className="ru-meal-header">
        <MealIllustration variant={variant} />
        <div className="ru-meal-heading">
          <div className="ru-meal-title-row">
            <h2>{title}</h2>
            <span className="ru-meal-time">{scheduleHint}</span>
          </div>
          <p className="ru-meal-sub">
            {variant === 'almoco' ? 'Refeição principal do dia' : 'Refeição noturna · Pici I e Benfica'}
          </p>
        </div>
      </header>

      {!hasAnyItem ? (
        <div className="ru-meal-empty">
          <UtensilsCrossed size={18} strokeWidth={1.75} aria-hidden="true" />
          <span>Cardápio não informado para esta refeição.</span>
        </div>
      ) : (
        <div className="ru-meal-body">
          {meal!.principal.length > 0 && (
            <div className="ru-dish-highlight">
              <span className="ru-dish-kicker">Principal</span>
              <ul className="ru-dish-main-list">
                {meal!.principal.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {meal!.vegetariano.length > 0 && (
            <div className="ru-dish-veg">
              <span className="ru-veg-badge">
                <Leaf size={13} strokeWidth={2} aria-hidden="true" />
                Vegetariano
              </span>
              <p className="ru-dish-veg-text">{meal!.vegetariano.join(' · ')}</p>
            </div>
          )}

          {secondaryRows.length > 0 && (
            <dl className="ru-meal-grid">
              {secondaryRows.map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.key} className="ru-meal-row">
                    <dt>
                      <Icon size={14} strokeWidth={1.9} aria-hidden="true" />
                      <span>{row.label}</span>
                    </dt>
                    <dd>{row.items.join(', ')}</dd>
                  </div>
                );
              })}
            </dl>
          )}
        </div>
      )}
    </article>
  );
}
