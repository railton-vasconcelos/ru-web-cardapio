import fs from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EnvConfig } from '../src/config/env.js';
import { EvolutionDispatcher } from '../src/dispatcher/evolutionClient.js';
import { createRuHttpServer } from '../src/server/httpServer.js';
import { WhatsAppInviteResolver } from '../src/server/whatsappInvite.js';
import { MenuStore } from '../src/storage/menuStore.js';
import type { WeeklyMenu } from '../src/types/menu.js';

function makeEnv(dataDir: string, overrides: Partial<EnvConfig> = {}): EnvConfig {
  return {
    RU_MENU_URL:
      'https://ufc2012.ufc.br/restaurante/cardapio/1-restaurante-universitario-de-fortaleza',
    DATA_DIR: dataDir,
    WHATSAPP_GROUP_JID: '120363415373960410@g.us',
    TZ: 'America/Fortaleza',
    DRY_RUN: true,
    HTTP_ENABLED: true,
    PORT: 0,
    CORS_ORIGIN: 'https://facilita.dev,http://localhost:5173',
    REFRESH_COOLDOWN_MS: 60_000,
    ...overrides,
  };
}

const SAMPLE_WEEK: WeeklyMenu = {
  weekId: '2027-W02',
  campusGroup: 'fortaleza',
  sourceUrl: 'https://ufc2012.ufc.br/restaurante/cardapio/1-restaurante-universitario-de-fortaleza',
  fetchedAt: '2027-01-11T08:50:00.000Z',
  stale: false,
  days: [
    {
      date: '2027-01-11',
      weekday: 'segunda',
      status: 'disponivel',
      almoco: {
        principal: ['Frango assado'],
        vegetariano: ['Omelete de legumes'],
        acompanhamentos: ['Arroz branco', 'Feijão carioca'],
        salada: ['Alface e tomate'],
        sobremesa: ['Melancia'],
        suco: ['Acerola'],
      },
      jantar: {
        principal: ['Carne moída'],
        vegetariano: ['Lentilha refogada'],
        acompanhamentos: ['Arroz parboilizado', 'Macarrão'],
      },
    },
    {
      date: '2027-01-12',
      weekday: 'terca',
      status: 'disponivel',
      almoco: {
        principal: ['Peixe ao molho'],
        vegetariano: ['Grão-de-bico'],
        acompanhamentos: ['Arroz branco', 'Feijão preto'],
      },
    },
  ],
};

describe('WhatsAppInviteResolver', () => {
  it('resolve inviteCode automaticamente via Evolution API e cacheia resultado', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ inviteCode: 'ABC123XYZ' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const resolver = new WhatsAppInviteResolver(
      {
        EVOLUTION_API_URL: 'https://evo.local',
        EVOLUTION_API_KEY: 'secret',
        EVOLUTION_INSTANCE: 'bot-ru',
        WHATSAPP_GROUP_JID: '120363415373960410@g.us',
      },
      fetchMock as unknown as typeof fetch
    );

    const first = await resolver.getGroupInviteUrl();
    const second = await resolver.getGroupInviteUrl();

    expect(first).toBe('https://chat.whatsapp.com/ABC123XYZ');
    expect(second).toBe('https://chat.whatsapp.com/ABC123XYZ');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://evo.local/group/inviteCode/bot-ru?groupJid=120363415373960410%40g.us',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ apikey: 'secret' }),
      })
    );
  });

  it('usa WHATSAPP_GROUP_URL como fallback se a Evolution API falhar', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('network down'));

    const resolver = new WhatsAppInviteResolver(
      {
        EVOLUTION_API_URL: 'https://evo.local',
        EVOLUTION_API_KEY: 'secret',
        EVOLUTION_INSTANCE: 'bot-ru',
        WHATSAPP_GROUP_JID: '120363415373960410@g.us',
        WHATSAPP_GROUP_URL: 'https://chat.whatsapp.com/FALLBACK999',
      },
      fetchMock as unknown as typeof fetch
    );

    const url = await resolver.getGroupInviteUrl();
    expect(url).toBe('https://chat.whatsapp.com/FALLBACK999');
  });
});

describe('RU HTTP Server', () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ru-http-test-'));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  async function withServer(
    options: { now?: Date; env?: Partial<EnvConfig>; syncFn?: (now: Date) => Promise<WeeklyMenu | null> },
    fn: (baseUrl: string, store: MenuStore) => Promise<void>
  ) {
    const env = makeEnv(tmpDir, options.env);
    const store = new MenuStore(tmpDir);
    const dispatcher = new EvolutionDispatcher(env);
    const server = createRuHttpServer({
      env,
      store,
      dispatcher,
      syncFn: options.syncFn,
      nowFn: () => options.now ?? new Date('2027-01-11T14:00:00Z'),
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const { port } = server.address() as AddressInfo;
    try {
      await fn(`http://127.0.0.1:${port}`, store);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }

  it('retorna /health, /api/menu/week e /api/menu/today com regime de férias e CORS restrito', async () => {
    await withServer(
      {
        now: new Date('2027-01-11T14:00:00Z'),
        env: { WHATSAPP_GROUP_URL: 'https://chat.whatsapp.com/TESTE' },
      },
      async (baseUrl, store) => {
        await store.saveWeeklyMenu(SAMPLE_WEEK);

        const healthRes = await fetch(`${baseUrl}/health`, {
          headers: { Origin: 'https://facilita.dev' },
        });
        expect(healthRes.status).toBe(200);
        expect(healthRes.headers.get('access-control-allow-origin')).toBe('https://facilita.dev');
        const health = await healthRes.json();
        expect(health).toMatchObject({
          ok: true,
          service: 'ru-web-cardapio',
          mode: 'vacation_special',
          hasMenu: true,
          weekId: '2027-W02',
        });

        const weekRes = await fetch(`${baseUrl}/api/menu/week`, {
          headers: { Origin: 'https://evil.example.com' },
        });
        expect(weekRes.status).toBe(200);
        expect(weekRes.headers.get('access-control-allow-origin')).toBeNull();
        const week = await weekRes.json();
        expect(week.periodStatus.mode).toBe('vacation_special');
        expect(week.whatsappGroupUrl).toBe('https://chat.whatsapp.com/TESTE');
        expect(week.menu.days).toHaveLength(2);

        const todayRes = await fetch(`${baseUrl}/api/menu/today`);
        expect(todayRes.status).toBe(200);
        const today = await todayRes.json();
        expect(today.day.date).toBe('2027-01-11');
        expect(today.tomorrow.date).toBe('2027-01-12');
      }
    );
  });

  it('bloqueia refresh em recesso e aplica cooldown em dias normais', async () => {
    const syncSpy = vi.fn().mockResolvedValue(SAMPLE_WEEK);

    // Recesso (2026-12-22)
    await withServer(
      { now: new Date('2026-12-22T14:00:00Z'), syncFn: syncSpy },
      async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/menu/refresh`, { method: 'POST' });
        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.refreshed).toBe(false);
        expect(data.reason).toBe('closed_recess');
        expect(data.periodStatus.mode).toBe('closed_recess');
        expect(syncSpy).not.toHaveBeenCalled();
      }
    );

    // Dia normal/férias com cooldown
    await withServer(
      { now: new Date('2027-01-11T14:00:00Z'), syncFn: syncSpy },
      async (baseUrl) => {
        const first = await (await fetch(`${baseUrl}/api/menu/refresh`, { method: 'POST' })).json();
        expect(first.refreshed).toBe(true);
        expect(first.reason).toBe('synced');
        expect(syncSpy).toHaveBeenCalledTimes(1);

        const second = await (await fetch(`${baseUrl}/api/menu/refresh`, { method: 'POST' })).json();
        expect(second.refreshed).toBe(false);
        expect(second.reason).toBe('cooldown');
        expect(second.retryAfterSeconds).toBeGreaterThan(0);
        expect(syncSpy).toHaveBeenCalledTimes(1);
      }
    );
  });
});
