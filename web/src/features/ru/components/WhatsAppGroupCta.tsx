import { ArrowUpRight } from 'lucide-react';

interface WhatsAppGroupCtaProps {
  groupUrl: string | null;
}

function WhatsAppIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="ru-wa-icon"
    >
      <path
        d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.33.16 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.87 11.87 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42ZM12.07 21.8h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.83 9.83 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7c0 5.45-4.44 9.89-9.89 9.89Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function WhatsAppGroupCta({ groupUrl }: WhatsAppGroupCtaProps) {
  if (!groupUrl) return null;

  return (
    <section className="ru-wa-cta" aria-label="Grupo do WhatsApp RU Web Cardápio">
      <div className="ru-wa-copy">
        <span className="ru-wa-eyebrow">Bot automático às 06:00 · Seg a Sex</span>
        <h2>Quer receber no WhatsApp sem precisar abrir o site?</h2>
        <p>
          Entre no grupo do <strong>RU Web Cardápio</strong> e receba o cardápio do dia + visão semanal
          direto no seu celular.
        </p>
      </div>

      <a
        href={groupUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="ru-wa-button"
      >
        <WhatsAppIcon />
        <span>Entrar no grupo do WhatsApp</span>
        <ArrowUpRight size={16} strokeWidth={2.1} aria-hidden="true" />
      </a>
    </section>
  );
}
