import { describe, expect, it } from 'vitest';
import {
  formatDateShort,
  formatDayMenuForCopy,
  formatWeekRange,
  getClientPeriodStatus,
  getDefaultWeekday,
} from '../src/features/ru/lib/ruSchedule';
import type { DayMenu } from '../src/features/ru/types';

const DAYS: DayMenu[] = [
  { date: '2027-01-04', weekday: 'segunda', status: 'disponivel' },
  { date: '2027-01-05', weekday: 'terca', status: 'disponivel' },
  { date: '2027-01-06', weekday: 'quarta', status: 'sem_funcionamento', motivoIndisponibilidade: 'Feriado' },
];

describe('ruSchedule helpers', () => {
  it('espelha corretamente recesso e férias de vacationSchedule.ts', () => {
    expect(getClientPeriodStatus('2026-12-20').mode).toBe('normal');
    expect(getClientPeriodStatus('2026-12-21').mode).toBe('closed_recess');
    expect(getClientPeriodStatus('2027-01-03').mode).toBe('closed_recess');
    expect(getClientPeriodStatus('2027-01-04').mode).toBe('vacation_special');
    expect(getClientPeriodStatus('2027-02-28').mode).toBe('vacation_special');
    expect(getClientPeriodStatus('2027-03-01').mode).toBe('normal');
  });

  it('seleciona o dia atual quando presente na semana ou cai no primeiro disponível', () => {
    expect(getDefaultWeekday(DAYS, '2027-01-05')).toBe('terca');
    expect(getDefaultWeekday(DAYS, '2027-01-09')).toBe('segunda');
  });

  it('formata datas e intervalo da semana corretamente', () => {
    expect(formatDateShort('2027-01-04')).toBe('04/01');
    expect(formatWeekRange(DAYS)).toBe('04 a 06 de janeiro');
  });

  it('formata texto de cópia do dia incluindo nota de férias', () => {
    const text = formatDayMenuForCopy(
      {
        date: '2027-01-04',
        weekday: 'segunda',
        status: 'disponivel',
        almoco: {
          principal: ['Frango grelhado'],
          vegetariano: ['Torta de legumes'],
          acompanhamentos: ['Arroz', 'Feijão'],
        },
      },
      getClientPeriodStatus('2027-01-04')
    );

    expect(text).toContain('Segunda-feira, 04/01');
    expect(text).toContain('Frango grelhado');
    expect(text).toContain('Jantar 17h–19h');
    expect(text).toContain('https://facilita.dev/ru');
  });
});
