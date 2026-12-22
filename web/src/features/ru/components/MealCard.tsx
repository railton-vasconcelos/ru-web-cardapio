import { Leaf, UtensilsCrossed } from 'lucide-react';
import type { MealItems } from '../types';

interface MealCardProps {
  variant: 'almoco' | 'jantar';
  title: string;
  scheduleHint: string;
  campusNote: string;
  meal?: MealItems;
}

const IMAGE_MAP: Record<'almoco' | 'jantar', { file: string; alt: string }> = {
  almoco: {
    file: 'images/almoco.jpg',
    alt: 'Prato de almoço com arroz, carne grelhada e salada fresca',
  },
  jantar: {
    file: 'images/jantar.jpg',
    alt: 'Prato quente de jantar com arroz e ensopado temperado',
  },
};

export function MealCard({ variant, title, scheduleHint, campusNote, meal }: MealCardProps) {
  const image = IMAGE_MAP[variant];
  const imgSrc = `${import.meta.env.BASE_URL}${image.file}`;

  const hasAnyItem =
    Boolean(meal) &&
    (meal!.principal.length > 0 ||
      meal!.vegetariano.length > 0 ||
      meal!.acompanhamentos.length > 0 ||
      Boolean(meal!.guarnicao?.length) ||
      Boolean(meal!.salada?.length) ||
      Boolean(meal!.sobremesa?.length) ||
      Boolean(meal!.suco?.length));

  const secondaryRows = meal
    ? [
        { key: 'acompanhamentos', label: 'Acompanhamento', items: meal.acompanhamentos },
        { key: 'guarnicao', label: 'Guarnição', items: meal.guarnicao ?? [] },
        { key: 'salada', label: 'Salada', items: meal.salada ?? [] },
        { key: 'sobremesa', label: 'Sobremesa', items: meal.sobremesa ?? [] },
        { key: 'suco', label: 'Suco', items: meal.suco ?? [] },
      ].filter((row) => row.items.length > 0)
    : [];

  return (
    <article className="ru-meal">
      <div className="ru-meal-cover">
        <img src={imgSrc} alt={image.alt} loading="lazy" />
        <div className="ru-meal-cover-scrim" aria-hidden="true" />
        <div className="ru-meal-cover-meta">
          <div>
            <h3>{title}</h3>
            <span className="ru-meal-cover-campus">{campusNote}</span>
          </div>
          <span className="ru-meal-hours">{scheduleHint}</span>
        </div>
      </div>

      <div className="ru-meal-content">
        {!hasAnyItem ? (
          <div className="ru-meal-missing">
            <UtensilsCrossed size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Cardápio ainda não publicado para esta refeição.</span>
          </div>
        ) : (
          <>
            {meal!.principal.length > 0 && (
              <div className="ru-main-course">
                <span className="ru-course-label">Prato principal</span>
                <p className="ru-course-title">{meal!.principal.join(' / ')}</p>
              </div>
            )}

            {meal!.vegetariano.length > 0 && (
              <div className="ru-veg-course">
                <span className="ru-veg-label">
                  <Leaf size={13} strokeWidth={2.1} aria-hidden="true" />
                  Opção vegetariana
                </span>
                <p className="ru-veg-value">{meal!.vegetariano.join(' / ')}</p>
              </div>
            )}

            {secondaryRows.length > 0 && (
              <dl className="ru-menu-table">
                {secondaryRows.map((row) => (
                  <div key={row.key} className="ru-menu-line">
                    <dt>{row.label}</dt>
                    <dd>{row.items.join(', ')}</dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </div>
    </article>
  );
}
