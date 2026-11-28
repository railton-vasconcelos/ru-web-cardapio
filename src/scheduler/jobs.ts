import type { EnvConfig } from '../config/env.js';
import type { EvolutionDispatcher } from '../dispatcher/evolutionClient.js';
import { formatDailyWhatsAppMessage } from '../formatter/whatsappMessage.js';
import { renderWeeklyCardPng } from '../renderer/weeklyCard.js';
import { parseFortalezaDayHtml } from '../scraper/fortalezaParser.js';
import { fetchHtmlWithRetry } from '../scraper/ufcClient.js';
import type { MenuStore } from '../storage/menuStore.js';
import type { DayMenu, WeeklyMenu } from '../types/menu.js';
import { getIsoWeekId, getLocalDateParts, getWeekdaysForDate } from './dateUtils.js';

function detectMenuChanges(previous: WeeklyMenu, next: WeeklyMenu): string[] {
  if (previous.weekId !== next.weekId) return [];
  const changes: string[] = [];

  for (const nextDay of next.days) {
    const prevDay = previous.days.find((d) => d.date === nextDay.date);
    if (!prevDay) continue;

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
  now = new Date()
): Promise<WeeklyMenu | null> {
  const { isoDate } = getLocalDateParts(now, env.TZ);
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

    if (previousMenu && env.WHATSAPP_CHANNEL_JID) {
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
    await dispatcher
      .sendAdminAlert(
        `Falha na sincronização das 05:50 (${isoDate}).\nErro: ${errMsg}\nO sistema manterá o cache local se disponível.`
      )
      .catch((alertErr) => console.error('❌ Falha ao enviar alerta admin:', alertErr));

    return null;
  }
}

export async function dispatchDailyJob(
  env: EnvConfig,
  store: MenuStore,
  dispatcher: EvolutionDispatcher,
  now = new Date()
): Promise<void> {
  const { isoDate, dayOfWeek } = getLocalDateParts(now, env.TZ);
  const channelJid = env.WHATSAPP_CHANNEL_JID;

  if (!channelJid && !env.DRY_RUN) {
    throw new Error('WHATSAPP_CHANNEL_JID is required when DRY_RUN is false.');
  }

  const targetJid = channelJid ?? 'DRY_RUN@newsletter';
  const menu = await store.loadLatestMenu();

  if (!menu) {
    const msg = `Nenhum cardápio encontrado em cache para o disparo de ${isoDate}.`;
    console.error(`❌ [Dispatch] ${msg}`);
    await dispatcher.sendAdminAlert(msg).catch(() => null);
    return;
  }

  const todayIdx = menu.days.findIndex((d) => d.date === isoDate);
  if (todayIdx === -1) {
    const msg = `Data ${isoDate} não encontrada no cardápio em cache (${menu.weekId}).`;
    console.warn(`⚠️ [Dispatch] ${msg}`);
    await dispatcher.sendAdminAlert(msg).catch(() => null);
    return;
  }

  const today = menu.days[todayIdx];
  const tomorrow = menu.days[todayIdx + 1];
  const message = formatDailyWhatsAppMessage(today, tomorrow, Boolean(menu.stale));

  // On Mondays (dayOfWeek === 1), also send the weekly overview PNG card
  if (dayOfWeek === 1) {
    try {
      const pngBuffer = await renderWeeklyCardPng(menu);
      await dispatcher.sendImage(
        targetJid,
        pngBuffer,
        `📅 *Visão Geral da Semana (${menu.weekId}) — RU UFC Fortaleza*`
      );
      console.log(`🖼️ [Dispatch] Card semanal (${menu.weekId}) enviado.`);
    } catch (imgErr) {
      const errMsg = imgErr instanceof Error ? imgErr.message : String(imgErr);
      console.error(`❌ [Dispatch] Erro ao gerar/enviar card semanal: ${errMsg}`);
      await dispatcher.sendAdminAlert(`Erro ao enviar card semanal: ${errMsg}`).catch(() => null);
    }
  }

  await dispatcher.sendText(targetJid, message);
  console.log(`✅ [Dispatch] Cardápio de ${isoDate} enviado para ${targetJid}.`);
}
