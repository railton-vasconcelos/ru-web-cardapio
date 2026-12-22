import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getRuPeriodStatus } from '../src/config/vacationSchedule.js';
import type { EnvConfig } from '../src/config/env.js';
import type { EvolutionDispatcher } from '../src/dispatcher/evolutionClient.js';
import { formatDailyWhatsAppMessage } from '../src/formatter/whatsappMessage.js';
import { dispatchDailyJob, syncWeeklyMenuJob } from '../src/scheduler/jobs.js';
import { MenuStore } from '../src/storage/menuStore.js';
import type { DayMenu } from '../src/types/menu.js';

function makeDay(date: string): DayMenu {
  return {
    date,
    weekday: 'segunda',
    status: 'disponivel',
    almoco: {
      principal: ['Frango assado'],
      vegetariano: ['Grão-de-bico'],
      acompanhamentos: ['Arroz branco', 'Feijão'],
      salada: ['Alface'],
    },
    jantar: {
      principal: ['Carne cozida'],
      vegetariano: ['Soja refogada'],
      acompanhamentos: ['Arroz', 'Feijão'],
    },
  };
}

describe('vacationSchedule (2026/2027)', () => {
  it('detects closed_recess from 2026-12-21 to 2027-01-03', () => {
    expect(getRuPeriodStatus('2026-12-20').mode).toBe('normal');
    expect(getRuPeriodStatus('2026-12-21').mode).toBe('closed_recess');
    expect(getRuPeriodStatus('2026-12-22').mode).toBe('closed_recess');
    expect(getRuPeriodStatus('2027-01-03').mode).toBe('closed_recess');
  });

  it('detects vacation_special from 2027-01-04 to 2027-02-28 and normal from 2027-03-01', () => {
    expect(getRuPeriodStatus('2027-01-04').mode).toBe('vacation_special');
    expect(getRuPeriodStatus('2027-02-28').mode).toBe('vacation_special');
    expect(getRuPeriodStatus('2027-03-01').mode).toBe('normal');
  });

  it('includes vacation rules in daily message during 2027-01-04..2027-02-28 and omits after 2027-03-01', () => {
    const vacMsg = formatDailyWhatsAppMessage(makeDay('2027-01-04'));
    expect(vacMsg).toContain('Pici II fechado até 28/02');
    expect(vacMsg).toContain('Regime Especial de Férias (04/01 a 28/02)');
    expect(vacMsg).toContain('17:00 às 19:00');
    expect(vacMsg).toContain('R$ 3,00');

    const normalMsg = formatDailyWhatsAppMessage(makeDay('2027-03-01'));
    expect(normalMsg).toContain('Pici • Benfica • Porangabuçu • Labomar');
    expect(normalMsg).not.toContain('Regime Especial de Férias');
  });

  it('skips sync and dispatch silently during closed_recess', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ru-recess-'));
    try {
      const store = new MenuStore(tmpDir);
      const sentTexts: string[] = [];
      const alerts: string[] = [];

      const dispatcher = {
        sendText: async (_jid: string, text: string) => {
          sentTexts.push(text);
        },
        sendImage: async () => {},
        sendAdminAlert: async (msg: string) => {
          alerts.push(msg);
        },
      } as unknown as EvolutionDispatcher;

      const env: EnvConfig = {
        EVOLUTION_BASE_URL: 'http://localhost',
        EVOLUTION_INSTANCE: 'test',
        EVOLUTION_API_KEY: 'key',
        WHATSAPP_CHANNEL_JID: '123@newsletter',
        ADMIN_WHATSAPP_JID: undefined,
        RU_MENU_URL: 'https://www.ufc.br/restaurante/cardapio/1-restaurante-universitario-de-fortaleza',
        TZ: 'America/Fortaleza',
        DATA_DIR: tmpDir,
        DRY_RUN: true,
      };

      const recessDate = new Date('2026-12-22T09:00:00Z'); // 06:00 Fortaleza
      const synced = await syncWeeklyMenuJob(env, store, dispatcher, recessDate);
      await dispatchDailyJob(env, store, dispatcher, recessDate);

      expect(synced).toBeNull();
      expect(sentTexts).toHaveLength(0);
      expect(alerts).toHaveLength(0);
      expect(await store.loadPendingDispatch()).toBeNull();
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
