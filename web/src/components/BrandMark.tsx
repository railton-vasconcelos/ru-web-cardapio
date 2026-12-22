import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../lib/theme';

export interface FacilitaLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const ICON_SIZES: Record<NonNullable<FacilitaLogoProps['size']>, number> = {
  sm: 20,
  md: 28,
  lg: 36,
};

export function FacilitaLogo({
  size = 'sm',
  showWordmark = true,
  className = '',
}: FacilitaLogoProps) {
  const iconSize = ICON_SIZES[size];
  const rootClass = `facilita-logo facilita-logo-${size}${className ? ` ${className}` : ''}`;

  return (
    <span className={rootClass}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="facilita-logo-mark"
      >
        <g transform="rotate(-58 16 16)">
          <path
            d="M5.6 19.2A2.6 2.6 0 0 1 10.8 19.2V21.4A2.6 2.6 0 0 0 16 21.4V10.6A2.6 2.6 0 0 1 21.2 10.6V12.8A2.6 2.6 0 0 0 26.4 12.8"
            stroke="var(--logo-path)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M3.5 16H26.2"
            stroke="var(--logo-slash)"
            strokeWidth="3.1"
            strokeLinecap="round"
          />
          <path
            d="M21.4 11.4L26.8 16L21.4 20.6"
            stroke="var(--logo-slash)"
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="3" fill="var(--logo-node)" />
        </g>
      </svg>
      {showWordmark && <span className="facilita-wordmark">Facilita</span>}
    </span>
  );
}

export interface ThemeToggleProps {
  mode: ThemeMode;
  onToggle: () => void;
  compact?: boolean;
  className?: string;
}

export function ThemeToggle({
  mode,
  onToggle,
  compact = false,
  className = '',
}: ThemeToggleProps) {
  const isLight = mode === 'light';
  const label = isLight ? 'Ativar modo escuro' : 'Ativar modo claro suave';
  const rootClass = `theme-toggle${compact ? ' is-compact' : ''}${className ? ` ${className}` : ''}`;

  return (
    <button
      type="button"
      className={rootClass}
      onClick={onToggle}
      aria-label={label}
      aria-pressed={isLight}
      title={label}
    >
      {isLight ? (
        <Moon size={15} aria-hidden="true" />
      ) : (
        <Sun size={15} aria-hidden="true" />
      )}
      {!compact && (
        <span className="theme-toggle-label">
          {isLight ? 'Escuro' : 'Claro suave'}
        </span>
      )}
    </button>
  );
}
