import type { EnvConfig } from '../config/env.js';
import { getRuPeriodStatus } from '../config/vacationSchedule.js';
import type { EvolutionDispatcher } from '../dispatcher/evolutionClient.js';
import { formatDailyWhatsAppMessage } from '../formatter/whatsappMessage.js';
import { renderWeeklyCardPng } from '../renderer/weeklyCard.js';
import { parseFortalezaDayHtml } from '../scraper/fortalezaParser.js';
import { fetchHtmlWithRetry } from '../scraper/ufcClient.js';
import type { MenuStore } from '../storage/menuStore.js';
import type { DayMenu, WeeklyMenu } from '../types/menu.js';
import { formatPeriodBr, getIsoWeekId, getLocalDateParts, getWeekdaysForDate } from './dateUtils.js';

function detectMenuChanges(previous: WeeklyMenu, next: WeeklyMenu): string[] {
  if (previous.weekId !== next.weekId) return [];
  const changes: string[] = [];

  for (const nextDay of next.days) {
    const prevDay = previous.days.find((d) => d.date === nextDay.date);
    if (!prevDay) continue;

    // A late publication is delivered by the dispatch/retry jobs, not as an erratum.
    if (prevDay.status === 'sem_funcionamento' && nextDay.status === 'disponivel') continue;

    if (prevDay.status !== nextDay.status) {
      changes.push(`• *${nextDay.weekday} (${nextDay.date}):* status alterado para _${nextDay.status}_`);
      continue;
    }

    const prevAlmoco = prevDay.almoco?.principal.join(' / ') ?? '';
    const nextAlmoco = nextDay.almoco?.principal.join(' / ') ?? '';
    if (prevAlmoco !== nextAlmoco) {
      changes.push(`• *${nextDay.weekday} (Almoço):* ${nextAlmoco || 'removido'}`);
    }

    const prevJantar = prevDay.jantar?.principal.join(' / ') ?? '';
    const nextJantar = nextDay.jantar?.principal.join(' / ') ?? '';
    if (prevJantar !== nextJantar) {
      changes.push(`• *${nextDay.weekday} (Jantar):* ${nextJantar || 'removido'}`);
    }
  }

  return changes;
}

export async function syncWeeklyMenuJob(
  env: EnvConfig,
  store: MenuStore,
  dispatcher: EvolutionDispatcher,
  now = new Date(),
  { quiet = false }: { quiet?: boolean } = {}
): Promise<WeeklyMenu | null> {
  const { isoDate } = getLocalDateParts(now, env.TZ);
  const periodStatus = getRuPeriodStatus(isoDate);
  if (periodStatus.mode === 'closed_recess') {
    console.log(`🏖️ [Sync] Recesso do RU (${isoDate}): sincronização pausada até 04/01.`);
    await store.savePendingDispatch(null).catch(() => null);
    return null;
  }

  const weekId = getIsoWeekId(isoDate);
  const targets = getWeekdaysForDate(isoDate);
  const baseUrl = env.RU_MENU_URL.replace(/\/$/, '');

  console.log(`🔄 [Sync] Iniciando sincronização da semana ${weekId}...`);

  try {
    const days: DayMenu[] = [];

    for (const target of targets) {
      const dayUrl = `${baseUrl}/${target.date}`;
      const html = await fetchHtmlWithRetry(dayUrl);
      const parsed = parseFortalezaDayHtml(html, target.date, target.weekday);
      days.push(parsed);
    }

    const weeklyMenu: WeeklyMenu = {
      weekId,
      campusGroup: 'fortaleza',
      sourceUrl: env.RU_MENU_URL,
      fetchedAt: new Date().toISOString(),
      stale: false,
      days,
    };

    const previousMenu = await store.loadLatestMenu().catch(() => null);
    await store.saveWeeklyMenu(weeklyMenu);
    console.log(`✅ [Sync] Semana ${weekId} salva com ${days.length} dias.`);

    if (!quiet && previousMenu && env.WHATSAPP_CHANNEL_JID) {
      const changes = detectMenuChanges(previousMenu, weeklyMenu);
      if (changes.length > 0) {
        const errata = [
          `📢 *Atualização no Cardápio (${weekId})*`,
          ...changes,
        ].join('\n');
        await dispatcher.sendText(env.WHATSAPP_CHANNEL_JID, errata).catch((err) => {
          console.error('❌ [Sync] Falha ao enviar errata:', err);
        });
      }
    }

    return weeklyMenu;
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error(`❌ [Sync] Falha ao sincronizar cardápio: ${errMsg}`);

    await store.markLatestAsStale().catch(() => null);
    if (quiet) return null; // retries must not alert the admin every 20 minutes

    await dispatcher
      .sendAdminAlert(
        `Falha na sincronização das 05:50 (${isoDate}).\nErro: ${errMsg}\nO sistema manterá o cache local se disponível.`
      )
      .catch((alertErr) => console.error('❌ Falha ao enviar alerta admin:', alertErr));

    return null;
  }
}

function resolveTargetJid(env: EnvConfig): string {
  if (!env.WHATSAPP_CHANNEL_JID && !env.DRY_RUN) {
    throw new Error('WHATSAPP_CHANNEL_JID is required when DRY_RUN is false.');
  }
  return env.WHATSAPP_CHANNEL_JID ?? 'DRY_RUN@newsletter';
}

export function weeklyCardCaption(menu: WeeklyMenu): string {
  const period = formatPeriodBr(menu.days[0].date, menu.days[menu.days.length - 1].date);
  return `📅 *Visão Geral da Semana — ${period}*\nRU UFC Fortaleza`;
}

async function sendWeeklyCard(
  dispatcher: EvolutionDispatcher,
  targetJid: string,
  menu: WeeklyMenu
): Promise<boolean> {
  try {
    const pngBuffer = await renderWeeklyCardPng(menu);
    await dispatcher.sendImage(
      targetJid,
      pngBuffer,
      weeklyCardCaption(menu)
    );
    console.log(`🖼️ [Dispatch] Card semanal (${menu.weekId}) enviado.`);
    return true;
  } catch (imgErr) {
    const errMsg = imgErr instanceof Error ? imgErr.message : String(imgErr);
    console.error(`❌ [Dispatch] Erro ao gerar/enviar card semanal: ${errMsg}`);
    await dispatcher.sendAdminAlert(`Erro ao enviar card semanal: ${errMsg}`).catch(() => null);
    return false;
  }
}

function dailyMessage(menu: WeeklyMenu, isoDate: string): string {
  const idx = menu.days.findIndex((d) => d.date === isoDate);
  return formatDailyWhatsAppMessage(menu.days[idx], menu.days[idx + 1], Boolean(menu.stale));
}

export async function dispatchDailyJob(
  env: EnvConfig,
  store: MenuStore,
  dispatcher: EvolutionDispatcher,
  now = new Date()
): Promise<void> {
  const { isoDate, dayOfWeek } = getLocalDateParts(now, env.TZ);
  const periodStatus = getRuPeriodStatus(isoDate);
  if (periodStatus.mode === 'closed_recess') {
    console.log(`🏖️ [Dispatch] Recesso do RU (${isoDate}): nenhum disparo até 04/01.`);
    await store.savePendingDispatch(null).catch(() => null);
    return;
  }

  const isMonday = dayOfWeek === 1;
  const targetJid = resolveTargetJid(env);
  const menu = await store.loadLatestMenu();
  const today = menu?.days.find((d) => d.date === isoDate);

  if (!menu || !today) {
    const msg = `Cardápio de ${isoDate} não encontrado em cache. Nova tentativa a cada 20 minutos.`;
    console.warn(`⚠️ [Dispatch] ${msg}`);
    await store.savePendingDispatch({ date: isoDate, daily: true, weeklyCard: isMonday });
    await dispatcher.sendAdminAlert(msg).catch(() => null);
    return;
  }

  if (today.status === 'sem_funcionamento') {
    // Saved before sending, so a failed notice does not cancel the retries.
    await store.savePendingDispatch({ date: isoDate, daily: true, weeklyCard: isMonday });
    await dispatcher.sendText(
      targetJid,
      `${dailyMessage(menu, isoDate)}\n\n🔄 _Enviaremos assim que o cardápio for publicado._`
    );
    console.log(`⏳ [Dispatch] Cardápio de ${isoDate} indisponível; aguardando publicação.`);
    return;
  }

  const cardSent = isMonday ? await sendWeeklyCard(dispatcher, targetJid, menu) : true;
  await dispatcher.sendText(targetJid, dailyMessage(menu, isoDate));
  await store.savePendingDispatch(
    cardSent ? null : { date: isoDate, daily: false, weeklyCard: true }
  );
  console.log(`✅ [Dispatch] Cardápio de ${isoDate} enviado para ${targetJid}.`);
}

/** Local hour from which a Monday card is sent even if Monday itself stays closed (holiday). */
const LAST_RETRY_HOUR = 20;

export async function retryPendingDispatchJob(
  env: EnvConfig,
  store: MenuStore,
  dispatcher: EvolutionDispatcher,
  now = new Date()
): Promise<void> {
  const { isoDate } = getLocalDateParts(now, env.TZ);
  if (getRuPeriodStatus(isoDate).mode === 'closed_recess') {
    await store.savePendingDispatch(null).catch(() => null);
    return;
  }

  const pending = await store.loadPendingDispatch();
  if (!pending || pending.date !== isoDate) return;

  const menu = await syncWeeklyMenuJob(env, store, dispatcher, now, { quiet: true });
  const today = menu?.days.find((d) => d.date === isoDate);
  if (!menu || !today) return;

  const targetJid = resolveTargetJid(env);
  const published = today.status === 'disponivel';
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: env.TZ, hour: '2-digit', hourCycle: 'h23' }).format(now)
  );
  const holidayFallback =
    hour >= LAST_RETRY_HOUR && menu.days.some((d) => d.status === 'disponivel');

  const next = { ...pending };

  if (next.weeklyCard && (published || holidayFallback)) {
    next.weeklyCard = !(await sendWeeklyCard(dispatcher, targetJid, menu));
    await store.savePendingDispatch(next);
  }

  if (next.daily && published) {
    await dispatcher.sendText(targetJid, dailyMessage(menu, isoDate));
    next.daily = false;
    console.log(`✅ [Retry] Cardápio de ${isoDate} publicado e enviado.`);
  }

  await store.savePendingDispatch(next.daily || next.weeklyCard ? next : null);
}
