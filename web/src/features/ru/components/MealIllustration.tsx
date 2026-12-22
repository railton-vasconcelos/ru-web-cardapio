interface MealIllustrationProps {
  variant: 'almoco' | 'jantar' | 'desjejum';
}

/**
 * Ilustrações geométricas autorais no estilo 02. Instrumento (traço técnico 1.6px, sem neon).
 */
export function MealIllustration({ variant }: MealIllustrationProps) {
  if (variant === 'almoco') {
    return (
      <svg
        width="44"
        height="44"
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="ru-meal-art"
      >
        <rect x="2" y="2" width="40" height="40" rx="8" fill="var(--surface-muted)" stroke="var(--border)" strokeWidth="1.2" />
        {/* Sol geométrico */}
        <circle cx="22" cy="14" r="4.2" fill="var(--route-soft)" stroke="var(--route)" strokeWidth="1.6" />
        <path d="M22 6.8V8.2M29.2 14H27.8M16.2 14H14.8M27.1 8.9L26.1 9.9M17.9 9.9L16.9 8.9" stroke="var(--route)" strokeWidth="1.5" strokeLinecap="round" />
        {/* Prato técnico / tampa */}
        <path d="M11 29.5H33" stroke="var(--text-secondary)" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M13.5 29.5C13.5 24.8 17.3 21.5 22 21.5C26.7 21.5 30.5 24.8 30.5 29.5" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M20.2 19.6H23.8" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M14 33H30" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === 'jantar') {
    return (
      <svg
        width="44"
        height="44"
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="ru-meal-art"
      >
        <rect x="2" y="2" width="40" height="40" rx="8" fill="var(--surface-muted)" stroke="var(--border)" strokeWidth="1.2" />
        {/* Lua crescente */}
        <path
          d="M27.5 11.8A5.2 5.2 0 1 1 20.8 8.2A4.1 4.1 0 0 0 27.5 11.8Z"
          fill="var(--accent-soft)"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Tigela quente */}
        <path
          d="M12.5 23.5H31.5C31.5 28.5 27.6 32.2 22 32.2C16.4 32.2 12.5 28.5 12.5 23.5Z"
          fill="var(--route-soft)"
          stroke="var(--route)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M17.5 34.5H26.5" stroke="var(--text-secondary)" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M18 19.8C18 18.6 19 18.2 19 17M22 19.8C22 18.6 23 18.2 23 17" stroke="var(--text-muted)" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="ru-meal-art"
    >
      <rect x="2" y="2" width="40" height="40" rx="8" fill="var(--surface-muted)" stroke="var(--border)" strokeWidth="1.2" />
      {/* Vapor */}
      <path d="M17 14.5C17 13 18.2 12.6 18.2 11.2M22 14.5C22 13 23.2 12.6 23.2 11.2" stroke="var(--route)" strokeWidth="1.5" strokeLinecap="round" />
      {/* Xícara */}
      <path
        d="M13 18.5H27.5V26.5C27.5 29.6 25 32 21.8 32H18.7C15.5 32 13 29.6 13 26.5V18.5Z"
        fill="var(--accent-soft)"
        stroke="var(--accent)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M27.5 20.5H30C31.5 20.5 32.5 21.6 32.5 23C32.5 24.4 31.5 25.5 30 25.5H27.5" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12 34.5H29" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
