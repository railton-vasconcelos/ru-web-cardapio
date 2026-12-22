import type { DesjejumInfo } from '../types';

interface DesjejumCardProps {
  desjejum?: DesjejumInfo;
}

export function DesjejumCard({ desjejum }: DesjejumCardProps) {
  if (!desjejum || desjejum.itens.length === 0) return null;

  const imgSrc = `${import.meta.env.BASE_URL}images/desjejum.jpg`;

  const groups = [
    { key: 'bebidas', label: 'Bebidas', items: desjejum.bebidas },
    { key: 'paes', label: 'Pães', items: desjejum.paes },
    { key: 'frutas', label: 'Frutas', items: desjejum.frutas },
    { key: 'especial', label: 'Especial', items: desjejum.especial },
  ].filter((g) => g.items.length > 0);

  return (
    <article className="ru-desjejum">
      <div className="ru-desjejum-photo">
        <img
          src={imgSrc}
          alt="Café da manhã com café preto, pão crocante e acompanhamentos"
          loading="lazy"
        />
      </div>

      <div className="ru-desjejum-body">
        <div className="ru-desjejum-head">
          <h3>Desjejum</h3>
          <span className="ru-desjejum-note">Exclusivo Residência Universitária e Auxílio Moradia</span>
        </div>

        {groups.length > 0 ? (
          <dl className="ru-menu-table ru-desjejum-table">
            {groups.map((group) => (
              <div key={group.key} className="ru-menu-line">
                <dt>{group.label}</dt>
                <dd>{group.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="ru-desjejum-plain">{desjejum.itens.join(', ')}</p>
        )}
      </div>
    </article>
  );
}
