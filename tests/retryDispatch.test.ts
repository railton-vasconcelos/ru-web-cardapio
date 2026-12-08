import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EnvConfig } from '../src/config/env.js';
import type { EvolutionDispatcher } from '../src/dispatcher/evolutionClient.js';
import { dispatchDailyJob, retryPendingDispatchJob } from '../src/scheduler/jobs.js';
import { fetchHtmlWithRetry } from '../src/scraper/ufcClient.js';
import { MenuStore } from '../src/storage/menuStore.js';

vi.mock('../src/scraper/ufcClient.js', () => ({ fetchHtmlWithRetry: vi.fn() }));
vi.mock('../src/renderer/weeklyCard.js', () => ({
  renderWeeklyCardPng: vi.fn(async () => Buffer.from('png')),
}));

const EMPTY = '<div id="conteudo"><div class="c-cardapios"><p>Não há cardápio.</p></div></div>';
const FULL =
  '<div id="conteudo"><div class="c-cardapios"><table class="refeicao almoco"><tr class="item">' +
  '<td class="principal">P</td><td><span class="desc">Frango</span></td></tr></table></div></div>';

const env = {
  RU_MENU_URL: 'https://example.com/ru',
  TZ: 'America/Fortaleza',
  WHATSAPP_CHANNEL_JID: 'grupo@g.us',
  DRY_RUN: false,
} as EnvConfig;

// 2026-12-07 is a Monday; Fortaleza is UTC-3
const MON_0600 = new Date('2026-12-07T09:00:00Z');
const MON_0720 = new Date('2026-12-07T10:20:00Z');
const MON_2000 = new Date('2026-12-07T23:00:00Z');

let dir: string;
let store: MenuStore;
const dispatcher = {
  sendText: vi.fn(async () => {}),
  sendImageAsDocument: vi.fn(async () => {}),
  sendAdminAlert: vi.fn(async () => {}),
};
const d = dispatcher as unknown as EvolutionDispatcher;
const site = (html: (url: string) => string) =>
  vi.mocked(fetchHtmlWithRetry).mockImplementation(async (url) => html(url));

async function emptyMonday() {
  await store.saveWeeklyMenu({
    weekId: '2026-W50',
    campusGroup: 'fortaleza',
    sourceUrl: env.RU_MENU_URL,
    fetchedAt: MON_0600.toISOString(),
    days: [{ date: '2026-12-07', weekday: 'segunda', status: 'sem_funcionamento' }],
  });
  await dispatchDailyJob(env, store, d, MON_0600);
}

beforeEach(async () => {
  vi.clearAllMocks();
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ru-retry-'));
  store = new MenuStore(dir);
});
afterEach(() => fs.rm(dir, { recursive: true, force: true }));

describe('retry of unpublished menu', () => {
  it('sends only the notice at 06:00, then card and daily once when published', async () => {
    await emptyMonday();
    expect(dispatcher.sendImageAsDocument).not.toHaveBeenCalled();
    expect(dispatcher.sendText).toHaveBeenCalledTimes(1);

    site(() => EMPTY);
    await retryPendingDispatchJob(env, store, d, MON_0720);
    expect(dispatcher.sendText).toHaveBeenCalledTimes(1);

    site(() => FULL);
    await retryPendingDispatchJob(env, store, d, MON_0720);
    await retryPendingDispatchJob(env, store, d, MON_0720);
    expect(dispatcher.sendImageAsDocument).toHaveBeenCalledTimes(1);
    expect(dispatcher.sendText).toHaveBeenCalledTimes(2); // notice + menu, no erratum
  });

  it('sends the card at the end of a holiday Monday', async () => {
    await emptyMonday();
    site((url) => (url.endsWith('2026-12-07') ? EMPTY : FULL));
    await retryPendingDispatchJob(env, store, d, MON_0720);
    expect(dispatcher.sendImageAsDocument).not.toHaveBeenCalled();
    await retryPendingDispatchJob(env, store, d, MON_2000);
    expect(dispatcher.sendImageAsDocument).toHaveBeenCalledTimes(1);
  });

  it('does nothing without a pending dispatch', async () => {
    await retryPendingDispatchJob(env, store, d, MON_0720);
    expect(fetchHtmlWithRetry).not.toHaveBeenCalled();
  });
});
