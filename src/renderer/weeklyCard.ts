import fs from 'node:fs/promises';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { formatPeriodBr } from '../scheduler/dateUtils.js';
import type { DayMenu, DesjejumInfo, MealItems, WeeklyMenu, Weekday } from '../types/menu.js';

const WEEKDAY_SHORT: Record<Weekday, string> = {
  segunda: 'SEGUNDA',
  terca: 'TERÇA',
  quarta: 'QUARTA',
  quinta: 'QUINTA',
  sexta: 'SEXTA',
};

function formatDateBr(isoDate: string): string {
  const [, month, day] = isoDate.split('-');
  return `${day}/${month}`;
}

function el(
  type: string,
  style: Record<string, string | number>,
  children: unknown
) {
  return {
    type,
    props: {
      style,
      children,
    },
  };
}

const WIDTH = 1080;
const MAX_SIDE = 4096; // largest side WhatsApp keeps for HD photos

function line(label: string, items: string[] | undefined) {
  if (!items || items.length === 0) return null;
  return el('div', { display: 'flex', marginTop: 5, fontSize: 19, lineHeight: 1.3 }, [
    el('div', { display: 'flex', width: 118, flexShrink: 0, color: '#64748b' }, label),
    el('div', { display: 'flex', flex: 1, color: '#1e293b' }, items.join(', ')),
  ]);
}

function renderMeal(title: string, background: string, color: string, meal?: MealItems) {
  const rows = meal
    ? [
        // Main dishes get one large line each: it is what people look for first
        ...meal.principal.map((dish) =>
          el('div', { display: 'flex', fontSize: 23, fontWeight: 700, lineHeight: 1.25, color: '#0f172a', marginBottom: 4 }, dish)
        ),
        meal.vegetariano.length > 0
          ? el('div', { display: 'flex', fontSize: 20, lineHeight: 1.3, color: '#15803d', marginTop: 2, marginBottom: 6 }, `Veg: ${meal.vegetariano.join(', ')}`)
          : null,
        line('Acomp.', meal.acompanhamentos),
        line('Guarnição', meal.guarnicao),
        line('Salada', meal.salada),
        line('Sobremesa', meal.sobremesa),
        line('Suco', meal.suco),
      ].filter(Boolean)
    : [el('div', { display: 'flex', fontSize: 20, color: '#64748b' }, 'Não disponível')];

  return el('div', { display: 'flex', flexDirection: 'column', width: 498, backgroundColor: background, borderRadius: 14, padding: 16 }, [
    el('div', { display: 'flex', fontSize: 18, fontWeight: 700, color, marginBottom: 10 }, title),
    ...rows,
  ]);
}

function renderDesjejum(desjejum?: DesjejumInfo) {
  if (!desjejum || desjejum.itens.length === 0) return null;
  return el('div', { display: 'flex', fontSize: 16, lineHeight: 1.35, color: '#64748b', marginTop: 10 }, `Desjejum (residentes): ${desjejum.itens.join(', ')}`);
}

function renderDay(day: DayMenu) {
  const body =
    day.status === 'sem_funcionamento'
      ? el('div', { display: 'flex', justifyContent: 'center', backgroundColor: '#fef2f2', borderRadius: 14, padding: 24, fontSize: 21, color: '#991b1b' }, day.motivoIndisponibilidade ?? 'Sem funcionamento')
      : el('div', { display: 'flex', justifyContent: 'space-between' }, [
          renderMeal('ALMOÇO', '#fff7e6', '#b45309', day.almoco),
          renderMeal('JANTAR', '#eef4ff', '#1d4ed8', day.jantar),
        ]);

  return el(
    'div',
    { display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', borderRadius: 20, padding: 16, marginTop: 16, border: '1px solid #e2e8f0' },
    [
      el('div', { display: 'flex', alignItems: 'center', marginBottom: 12 }, [
        el('div', { display: 'flex', fontSize: 28, fontWeight: 700, color: '#0f172a' }, WEEKDAY_SHORT[day.weekday]),
        el('div', { display: 'flex', fontSize: 24, color: '#64748b', marginLeft: 14 }, formatDateBr(day.date)),
      ]),
      body,
      renderDesjejum(day.desjejum),
    ].filter(Boolean)
  );
}

/**
 * Renders the weekly overview as a portrait PNG (one block per day), sized for reading on a phone.
 */
export async function renderWeeklyCardPng(
  menu: WeeklyMenu,
  fontsDir = path.resolve(process.cwd(), 'assets/fonts')
): Promise<Buffer> {
  const [regularFont, boldFont] = await Promise.all([
    fs.readFile(path.join(fontsDir, 'DejaVuSans.ttf')),
    fs.readFile(path.join(fontsDir, 'DejaVuSans-Bold.ttf')),
  ]);

  const first = menu.days[0];
  const last = menu.days[menu.days.length - 1];
  const period = first && last ? `De ${formatPeriodBr(first.date, last.date)}` : menu.weekId;

  const vdom = el(
    'div',
    { display: 'flex', flexDirection: 'column', width: WIDTH, backgroundColor: '#f1f5f9', padding: 20, fontFamily: 'DejaVu Sans' },
    [
      el('div', { display: 'flex', flexDirection: 'column', backgroundColor: '#0f172a', borderRadius: 20, padding: 24 }, [
        el('div', { display: 'flex', fontSize: 36, fontWeight: 700, color: '#ffffff' }, 'VISÃO GERAL DA SEMANA'),
        el('div', { display: 'flex', fontSize: 26, fontWeight: 700, color: '#e2e8f0', marginTop: 10 }, period),
        el('div', { display: 'flex', fontSize: 18, color: '#94a3b8', marginTop: 6 }, 'RU UFC Fortaleza • Pici • Benfica • Porangabuçu • Labomar'),
      ]),
      ...menu.days.map(renderDay),
      el('div', { display: 'flex', justifyContent: 'space-between', fontSize: 16, color: '#64748b', marginTop: 16 }, [
        el('div', { display: 'flex' }, '[L] contém lactose • [G] contém glúten'),
        el('div', { display: 'flex' }, 'Fonte: Portal UFC (sujeito a alterações)'),
      ]),
    ]
  );

  // Height is omitted so it follows the content
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const svg = await satori(vdom as any, {
    width: WIDTH,
    fonts: [
      { name: 'DejaVu Sans', data: regularFont, weight: 400, style: 'normal' },
      { name: 'DejaVu Sans', data: boldFont, weight: 700, style: 'normal' },
    ],
  });

  const height = Number(/height="([\d.]+)"/.exec(svg)?.[1] ?? WIDTH);
  const scale = Math.min(2, MAX_SIDE / Math.max(WIDTH, height));
  return new Resvg(svg, { fitTo: { mode: 'width', value: Math.floor(WIDTH * scale) } })
    .render()
    .asPng();
}
