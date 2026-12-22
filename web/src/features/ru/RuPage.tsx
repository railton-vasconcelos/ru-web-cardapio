import {
  ArrowLeft,
  CalendarOff,
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import { FacilitaLogo, ThemeToggle } from '../../components/BrandMark';
import { useThemeMode } from '../../lib/theme';
import { DesjejumCard } from './components/DesjejumCard';
import { MealCard } from './components/MealCard';
import { PeriodBanner } from './components/PeriodBanner';
import { PwaInstallSection } from './components/PwaInstallSection';
import { WeekdayTabs } from './components/WeekdayTabs';
import { WhatsAppGroupCta } from './components/WhatsAppGroupCta';
import { useWeeklyMenu } from './hooks/useWeeklyMenu';
import {
  DEFAULT_UFC_SOURCE_URL,
  formatDateShort,
  formatDayMenuForCopy,
  formatUpdatedTimestamp,
  formatWeekRange,
  WEEKDAY_FULL,
} from './lib/ruSchedule';

const HUB_URL = (import.meta.env.VITE_HUB_URL as string | undefined)?.trim() || '/';

export function RuPage() {
  const { mode, toggleMode } = useThemeMode();
  const {
    data,
    selectedDay,
    setSelectedDay,
    loading,
    refreshing,
    fromCache,
    cachedAt,
    isOffline,
    error,
    feedback,
    refresh,
  } = useWeeklyMenu();

  const [copied, setCopied] = useState(false);

  const periodStatus = data?.periodStatus ?? { mode: 'normal' as const };
  const days = data?.menu?.days ?? [];
  const activeDay = days.find((d) => d.weekday === selectedDay) ?? null;
  const weekRange = formatWeekRange(days);
  const sourceUrl = data?.sourceUrl ?? DEFAULT_UFC_SOURCE_URL;
  const campusSubtitle =
    periodStatus.campusSubtitle ?? 'Pici I • Pici II • Benfica • Porangabuçu • Labomar';

  const dinnerHint =
    periodStatus.mode === 'vacation_special' ? '17:00 – 19:00' : '17:30 – 19:30';

  const handleCopyDay = async () => {
    if (!activeDay) return;
    try {
      await navigator.clipboard.writeText(formatDayMenuForCopy(activeDay, periodStatus));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Sem permissão de clipboard
    }
  };

  const showRecessOnly = periodStatus.mode === 'closed_recess';

  return (
    <div className="ru-shell">
      <header className="ru-topbar">
        <div className="ru-topbar-inner">
          <a href={HUB_URL} className="ru-hub-link" aria-label="Voltar para o hub Facilita">
            <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
            <FacilitaLogo size="sm" />
          </a>

          <div className="ru-topbar-actions">
            {(isOffline || fromCache) && (
              <span
                className="ru-status-pill is-offline"
                title={
                  cachedAt
                    ? `Exibindo cópia local salva em ${formatUpdatedTimestamp(cachedAt)}`
                    : 'Sem conexão com o servidor'
                }
              >
                <WifiOff size={13} strokeWidth={2} aria-hidden="true" />
                <span>{isOffline ? 'Offline' : 'Cache local'}</span>
              </span>
            )}

            <button
              type="button"
              className="ru-refresh-btn"
              onClick={refresh}
              disabled={refreshing}
              aria-busy={refreshing}
              title="Buscar atualização do cardápio na UFC"
            >
              <RefreshCw
                size={15}
                strokeWidth={2}
                aria-hidden="true"
                className={refreshing ? 'is-spinning' : ''}
              />
              <span>{refreshing ? 'Atualizando' : 'Atualizar'}</span>
            </button>

            <ThemeToggle mode={mode} onToggle={toggleMode} />
          </div>
        </div>
      </header>

      <main className="ru-main">
        <section className="ru-hero">
          <div className="ru-hero-top">
            <span className="ru-eyebrow">Restaurante Universitário · UFC Fortaleza</span>
            {weekRange && !showRecessOnly && (
              <span className="ru-week-badge">Semana · {weekRange}</span>
            )}
          </div>
          <h1>Cardápio do RU</h1>
          <p className="ru-campus-line">{campusSubtitle}</p>
        </section>

        {feedback && (
          <div className="ru-toast" role="status" aria-live="polite">
            {feedback}
          </div>
        )}

        <PeriodBanner status={periodStatus} />

        {!showRecessOnly && (
          <>
            <WeekdayTabs
              days={days}
              selectedDay={selectedDay}
              todayIsoDate={data?.today.isoDate ?? ''}
              onSelect={setSelectedDay}
            />

            <section
              id="ru-day-panel"
              role="tabpanel"
              aria-labelledby={`tab-${selectedDay}`}
              className="ru-day-panel"
            >
              {loading ? (
                <div className="ru-skeleton-grid" aria-busy="true" aria-label="Carregando cardápio">
                  <div className="ru-skeleton-card" />
                  <div className="ru-skeleton-card" />
                </div>
              ) : error && !activeDay ? (
                <div className="ru-empty-state is-error" role="alert">
                  <CalendarOff size={24} strokeWidth={1.75} aria-hidden="true" />
                  <h3>Não foi possível carregar o cardápio</h3>
                  <p>{error}</p>
                  <div className="ru-empty-actions">
                    <button type="button" className="ru-primary-btn" onClick={refresh}>
                      Tentar novamente
                    </button>
                    <a
                      href={sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ru-secondary-link"
                    >
                      Abrir portal da UFC
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ) : !activeDay ? (
                <div className="ru-empty-state">
                  <CalendarOff size={24} strokeWidth={1.75} aria-hidden="true" />
                  <h3>Cardápio da semana ainda não publicado</h3>
                  <p>
                    A UFC ainda não disponibilizou o cardápio para este dia. Você pode tentar
                    atualizar agora ou consultar o portal oficial.
                  </p>
                  <div className="ru-empty-actions">
                    <button type="button" className="ru-primary-btn" onClick={refresh}>
                      Atualizar cardápio
                    </button>
                    <a
                      href={sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ru-secondary-link"
                    >
                      Ver no portal UFC
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ) : (
                <>
                  <div className="ru-day-header">
                    <div className="ru-day-title-group">
                      <h2>
                        {WEEKDAY_FULL[activeDay.weekday]}
                        <span className="ru-day-date-inline"> · {formatDateShort(activeDay.date)}</span>
                      </h2>
                      {data?.menu?.stale && (
                        <span className="ru-stale-tag">Cache (portal UFC instável)</span>
                      )}
                    </div>

                    {activeDay.status === 'disponivel' && (
                      <button
                        type="button"
                        className="ru-copy-btn"
                        onClick={handleCopyDay}
                        aria-live="polite"
                      >
                        {copied ? (
                          <>
                            <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                            <span>Cardápio copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy size={14} strokeWidth={2} aria-hidden="true" />
                            <span>Copiar dia</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {activeDay.status === 'sem_funcionamento' ? (
                    <div className="ru-empty-state">
                      <CalendarOff size={24} strokeWidth={1.75} aria-hidden="true" />
                      <h3>Sem funcionamento informado</h3>
                      <p>
                        {activeDay.motivoIndisponibilidade ??
                          'O portal da UFC não listou refeições para esta data.'}
                      </p>
                      <div className="ru-empty-actions">
                        <button type="button" className="ru-primary-btn" onClick={refresh}>
                          Verificar novamente
                        </button>
                        <a
                          href={sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ru-secondary-link"
                        >
                          Conferir no portal UFC
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="ru-meals-grid">
                        <MealCard
                          variant="almoco"
                          title="Almoço"
                          scheduleHint="11:00 – 14:00"
                          meal={activeDay.almoco}
                        />
                        <MealCard
                          variant="jantar"
                          title="Jantar"
                          scheduleHint={dinnerHint}
                          meal={activeDay.jantar}
                        />
                      </div>

                      <DesjejumCard desjejum={activeDay.desjejum} />
                    </>
                  )}
                </>
              )}
            </section>
          </>
        )}

        <WhatsAppGroupCta groupUrl={data?.whatsappGroupUrl ?? null} />

        <PwaInstallSection />
      </main>

      <footer className="ru-footer">
        <div className="ru-footer-inner">
          <div className="ru-footer-meta">
            <span>
              Fonte oficial:{' '}
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                Restaurante Universitário da UFC
              </a>
            </span>
            <span className="ru-footer-sep" aria-hidden="true">
              ·
            </span>
            <span className="ru-footer-sync">
              Atualizado em {formatUpdatedTimestamp(data?.menu?.fetchedAt ?? cachedAt)}
            </span>
          </div>
          <a href={HUB_URL} className="ru-footer-hub">
            Facilita · Utilidades UFC
          </a>
        </div>
      </footer>
    </div>
  );
}
