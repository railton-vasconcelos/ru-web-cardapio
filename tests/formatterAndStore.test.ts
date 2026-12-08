import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatDailyWhatsAppMessage } from '../src/formatter/whatsappMessage.js';
import { renderWeeklyCardPng } from '../src/renderer/weeklyCard.js';
import { formatPeriodBr } from '../src/scheduler/dateUtils.js';
import { fixTypos } from '../src/scraper/typoFixes.js';
import { MenuStore } from '../src/storage/menuStore.js';
import type { WeeklyMenu } from '../src/types/menu.js';

const MOCK_WEEK: WeeklyMenu = {
  weekId: '2026-W48',
  campusGroup: 'fortaleza',
  sourceUrl: 'https://ufc2012.ufc.br/restaurante/cardapio/1-restaurante-universitario-de-fortaleza',
  fetchedAt: '2026-11-28T09:50:00.000Z',
  days: [
    {
      date: '2026-11-30',
      weekday: 'segunda',
      status: 'disponivel',
      desjejum: {
        exclusivoResidencia: true,
        bebidas: ['Café'],
        paes: ['Pão Carioca'],
        frutas: ['Banana'],
        especial: [],
        itens: ['Café', 'Pão Carioca', 'Banana'],
      },
      almoco: {
        principal: ['Frango Assado', 'Bife Acebolado'],
        vegetariano: ['Soja Refogada'],
        acompanhamentos: ['Arroz Branco', 'Feijão Carioca'],
        suco: ['Acerola'],
        sobremesa: ['Melancia'],
      },
      jantar: {
        principal: ['Carne Moída'],
        vegetariano: ['Omelete'],
        acompanhamentos: ['Arroz Branco', 'Macarrão'],
      },
    },
    {
      date: '2026-12-01',
      weekday: 'terca',
      status: 'disponivel',
      almoco: {
        principal: ['Bisteca Suína'],
        vegetariano: ['Grão-de-bico'],
        acompanhamentos: ['Arroz Branco'],
      },
      jantar: {
        principal: ['Iscas de Frango'],
        vegetariano: ['Torta de Legumes'],
        acompanhamentos: ['Arroz Branco'],
      },
    },
  ],
};

describe('typo fixes and period', () => {
  it('fixes known misspellings and keeps capitalization', () => {
    expect(fixTypos('Feijçao de Corda, Carne moida, Cubos Suino')).toBe(
      'Feijão de Corda, Carne moída, Cubos Suíno'
    );
  });

  it('formats the week period, also across months', () => {
    expect(formatPeriodBr('2026-12-07', '2026-12-11')).toBe('07 a 11 de dezembro');
    expect(formatPeriodBr('2026-11-30', '2026-12-04')).toBe('30 de novembro a 04 de dezembro');
  });
});

describe('MenuStore, Formatter, and WeeklyCardRenderer', () => {
  it('saves, loads, and marks latest menu as stale atomically', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ru-store-'));
    const store = new MenuStore(tmpDir);

    await store.saveWeeklyMenu(MOCK_WEEK);
    const loaded = await store.loadLatestMenu();
    expect(loaded?.weekId).toBe('2026-W48');
    expect(loaded?.stale).toBeUndefined();

    const stale = await store.markLatestAsStale();
    expect(stale?.stale).toBe(true);
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('formats daily WhatsApp message with Desjejum note and next-day spoiler', () => {
    const msg = formatDailyWhatsAppMessage(MOCK_WEEK.days[0], MOCK_WEEK.days[1]);

    expect(msg).toContain('CARDÁPIO RU UFC — FORTALEZA');
    expect(msg).toContain('Frango Assado / Bife Acebolado');
    expect(msg).toContain('exclusivo Residência Universitária / Auxílio Moradia');
    expect(msg).toContain('Spoiler de amanhã (Terça)');
    expect(msg).toContain('Bisteca Suína');
    expect(msg).toContain('Iscas de Frango');
  });

  it('renders a valid PNG buffer for the weekly card', async () => {
    const png = await renderWeeklyCardPng(MOCK_WEEK);
    expect(png.byteLength).toBeGreaterThan(5000);
    // PNG magic bytes: 89 50 4E 47
    expect(png.subarray(0, 4).toString('hex')).toBe('89504e47');
  });
});
