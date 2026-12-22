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
  const isRecess = periodStatus.mode === 'closed_recess';
  const isVacation = periodStatus.mode === 'vacation_special';

  const campusLine = isVacation
    ? 'Pici I, Benfica, Porangabuçu e Labomar · Pici II fechado até 28/02'
    : 'Pici I, Pici II, Benfica, Porangabuçu e Labomar';

  const dinnerHint = isVacation ? '17:00 – 19:00' : '17:30 – 19:30';
  const heroImg = `${import.meta.env.BASE_URL}images/almoco.jpg`;
  const jantarImg = `${import.meta.env.BASE_URL}images/jantar.jpg`;
  const desjejumImg = `${import.meta.env.BASE_URL}images/desjejum.jpg`;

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

  return (
    <div className="ru-page">
      <header className="ru-nav">
        <div className="ru-nav-inner">
          <a href={HUB_URL} className="ru-back" aria-label="Voltar para o hub Facilita">
            <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
            <FacilitaLogo size="sm" />
          </a>

          <div className="ru-nav-right">
            {(isOffline || fromCache) && (
              <span
                className="ru-offline-tag"
                title={
                  cachedAt
                    ? `Exibindo cardápio salvo em ${formatUpdatedTimestamp(cachedAt)}`
                    : 'Sem conexão com o servidor'
                }
              >
                <WifiOff size={13} strokeWidth={2} aria-hidden="true" />
                <span>{isOffline ? 'Offline' : 'Salvo no aparelho'}</span>
              </span>
            )}

            <button
              type="button"
              className="ru-icon-btn"
              onClick={refresh}
              disabled={refreshing}
              aria-busy={refreshing}
              title="Atualizar cardápio direto da UFC"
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

      <main className="ru-container">
        {/* Hero editorial com fotografia real */}
        <section className="ru-hero">
          <div className="ru-hero-copy">
            <p className="ru-hero-kicker">
              Restaurante Universitário da UFC · Fortaleza
              {weekRange && !isRecess ? ` · ${weekRange}` : ''}
            </p>
            <h1>
              {isRecess
                ? 'RU fechado em recesso até 03 de janeiro.'
                : 'O que tem no RU hoje.'}
            </h1>
            <p className="ru-hero-sub">
              {isRecess
                ? 'Os restaurantes voltam em 04/01 em regime especial de férias. Quer receber o cardápio todo dia às 06h no WhatsApp sem precisar abrir o site?'
                : `${campusLine}. Quer receber todo dia às 06h sem precisar abrir o site?`}
            </p>

            <div className="ru-hero-actions">
              <WhatsAppGroupCta groupUrl={data?.whatsappGroupUrl ?? null} />
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ru-source-link"
              >
                <span>Portal oficial UFC</span>
                <ExternalLink size={14} strokeWidth={2} aria-hidden="true" />
              </a>
            </div>
          </div>

          <figure className="ru-hero-media">
            <img
              src={heroImg}
              alt="Refeição servida com arroz, carne grelhada e salada fresca"
            />
            <figcaption className="ru-hero-caption">
              {isRecess ? (
                <>
                  <span className="ru-status-dot is-warn" aria-hidden="true" />
                  <span>Recesso 21/12 – 03/01 · Reabertura em 04/01</span>
                </>
              ) : isVacation ? (
                <>
                  <span className="ru-status-dot is-ok" aria-hidden="true" />
                  <span>Regime de férias · Jantar 17:00–19:00</span>
                </>
              ) : (
                <>
                  <span className="ru-status-dot is-ok" aria-hidden="true" />
                  <span>Almoço 11:00–14:00 · Jantar 17:30–19:30</span>
                </>
              )}
            </figcaption>
          </figure>
        </section>

        {feedback && (
          <div className="ru-feedback" role="status" aria-live="polite">
            {feedback}
          </div>
        )}

        <PeriodBanner status={periodStatus} />

        {isRecess ? (
          /* Durante o recesso: guia visual do retorno em 04/01 com fotos reais */
          <section className="ru-recess-board" aria-label="Calendário de retorno do RU">
            <div className="ru-section-head">
              <h2>Como funciona na volta (04/01 a 28/02)</h2>
              <span className="ru-section-meta">Regime especial de férias</span>
            </div>

            <div className="ru-recess-grid">
              <article className="ru-preview-card">
                <div className="ru-preview-photo">
                  <img src={heroImg} alt="Almoço no Restaurante Universitário" loading="lazy" />
                  <span className="ru-preview-time">11:00 – 14:00</span>
                </div>
                <div className="ru-preview-body">
                  <h3>Almoço</h3>
                  <p>Aberto em Pici I, Benfica, Porangabuçu e Labomar. Pici II permanece fechado até 28/02 e reabre em 01/03.</p>
                </div>
              </article>

              <article className="ru-preview-card">
                <div className="ru-preview-photo">
                  <img src={jantarImg} alt="Jantar no Restaurante Universitário" loading="lazy" />
                  <span className="ru-preview-time">17:00 – 19:00</span>
                </div>
                <div className="ru-preview-body">
                  <h3>Jantar (horário reduzido)</h3>
                  <p>Servido no Pici I e no Benfica das 17h às 19h durante o período de férias acadêmicas.</p>
                </div>
              </article>

              <article className="ru-preview-card">
                <div className="ru-preview-photo">
                  <img src={desjejumImg} alt="Café da manhã dos residentes" loading="lazy" />
                  <span className="ru-preview-time">Residência</span>
                </div>
                <div className="ru-preview-body">
                  <h3>Desjejum &amp; acesso</h3>
                  <p>Residentes, auxílios, isenções e participantes de atividades com declaração. Demais estudantes: ticket a R$ 3,00.</p>
                </div>
              </article>
            </div>
          </section>
        ) : (
          /* Semana ativa: abas Segunda–Sexta + cards fotográficos das refeições */
          <section className="ru-week-section" aria-label="Cardápio da semana">
            <WeekdayTabs
              days={days}
              selectedDay={selectedDay}
              todayIsoDate={data?.today.isoDate ?? ''}
              onSelect={setSelectedDay}
            />

            <div
              id="ru-day-panel"
              role="tabpanel"
              aria-labelledby={`tab-${selectedDay}`}
              className="ru-day-stage"
            >
              {loading ? (
                <div className="ru-meals-grid" aria-busy="true" aria-label="Carregando cardápio">
                  <div className="ru-skeleton" />
                  <div className="ru-skeleton" />
                </div>
              ) : error && !activeDay ? (
                <div className="ru-empty" role="alert">
                  <CalendarOff size={22} strokeWidth={1.75} aria-hidden="true" />
                  <h3>Não foi possível carregar o cardápio</h3>
                  <p>{error}</p>
                  <button type="button" className="ru-btn-solid" onClick={refresh}>
                    Tentar novamente
                  </button>
                </div>
              ) : !activeDay ? (
                <div className="ru-empty">
                  <CalendarOff size={22} strokeWidth={1.75} aria-hidden="true" />
                  <h3>Cardápio da semana ainda não publicado</h3>
                  <p>A UFC ainda não disponibilizou os pratos deste dia no portal oficial.</p>
                  <button type="button" className="ru-btn-solid" onClick={refresh}>
                    Atualizar agora
                  </button>
                </div>
              ) : (
                <>
                  <div className="ru-day-bar">
                    <div className="ru-day-heading">
                      <h2>{WEEKDAY_FULL[activeDay.weekday]}</h2>
                      <span className="ru-day-date">{formatDateShort(activeDay.date)}</span>
                      {data?.menu?.stale && (
                        <span className="ru-stale-note">Cache local (portal UFC instável)</span>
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
                            <span>Copiado</span>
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
                    <div className="ru-empty">
                      <CalendarOff size={22} strokeWidth={1.75} aria-hidden="true" />
                      <h3>Sem funcionamento informado</h3>
                      <p>
                        {activeDay.motivoIndisponibilidade ??
                          'O portal da UFC não listou refeições para esta data.'}
                      </p>
                      <button type="button" className="ru-btn-solid" onClick={refresh}>
                        Verificar novamente
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="ru-meals-grid">
                        <MealCard
                          variant="almoco"
                          title="Almoço"
                          scheduleHint="11:00 – 14:00"
                          campusNote={isVacation ? 'Pici I, Benfica, Porangabuçu e Labomar' : 'Todos os campi de Fortaleza'}
                          meal={activeDay.almoco}
                        />
                        <MealCard
                          variant="jantar"
                          title="Jantar"
                          scheduleHint={dinnerHint}
                          campusNote="Pici I e Benfica"
                          meal={activeDay.jantar}
                        />
                      </div>

                      <DesjejumCard desjejum={activeDay.desjejum} />
                    </>
                  )}
                </>
              )}
            </div>
          </section>
        )}

        <PwaInstallSection />
      </main>

      <footer className="ru-footer">
        <div className="ru-footer-inner">
          <span>
            Dados oficiais:{' '}
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
              ufc2012.ufc.br/restaurante
            </a>
          </span>
          <span className="ru-footer-time">
            Sincronizado em {formatUpdatedTimestamp(data?.menu?.fetchedAt ?? cachedAt)}
          </span>
        </div>
      </footer>
    </div>
  );
}
