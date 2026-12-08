import fs from 'node:fs/promises';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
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

function renderLabeledLine(label: string, items?: string[]) {
  if (!items || items.length === 0) return null;
  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      fontSize: 10.5,
      lineHeight: 1.3,
      color: '#334155',
      marginBottom: 3,
    },
    [
      el('span', { fontWeight: 700, color: '#0f172a' }, `${label}: `),
      el('span', {}, items.join(', ')),
    ]
  );
}

function renderMealBox(
  title: string,
  bgColor: string,
  borderColor: string,
  titleColor: string,
  meal?: MealItems
) {
  const rows = meal
    ? [
        renderLabeledLine('Principal', meal.principal),
        renderLabeledLine('Vegetariano', meal.vegetariano),
        renderLabeledLine('Acomp.', meal.acompanhamentos),
        renderLabeledLine('Guarnição', meal.guarnicao),
        renderLabeledLine('Salada', meal.salada),
        renderLabeledLine('Sobremesa', meal.sobremesa),
        renderLabeledLine('Suco', meal.suco),
      ].filter(Boolean)
    : [];

  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: bgColor,
      borderRadius: 8,
      padding: 9,
      borderLeft: `4px solid ${borderColor}`,
    },
    [
      el(
        'div',
        { fontSize: 11, fontWeight: 700, color: titleColor, marginBottom: 4 },
        title
      ),
      ...(rows.length > 0
        ? rows
        : [el('div', { fontSize: 10.5, color: '#64748b' }, 'Não disponível')]),
    ]
  );
}

function renderDesjejumBox(desjejum?: DesjejumInfo) {
  if (!desjejum || desjejum.itens.length === 0) return null;

  const rows = [
    renderLabeledLine('Bebidas', desjejum.bebidas),
    renderLabeledLine('Pães', desjejum.paes),
    renderLabeledLine('Frutas', desjejum.frutas),
    renderLabeledLine('Especial', desjejum.especial),
  ].filter(Boolean);

  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#f0fdf4',
      borderRadius: 8,
      padding: 9,
      borderLeft: '4px solid #16a34a',
    },
    [
      el(
        'div',
        { fontSize: 10.5, fontWeight: 700, color: '#15803d', marginBottom: 3 },
        'DESJEJUM (Exclusivo Residência)'
      ),
      ...(rows.length > 0
        ? rows
        : [el('div', { fontSize: 10.5, color: '#334155' }, desjejum.itens.join(', '))]),
    ]
  );
}

function renderDayColumn(day: DayMenu) {
  const isClosed = day.status === 'sem_funcionamento';

  const body = isClosed
    ? el(
        'div',
        {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          flex: 1,
          padding: 12,
          backgroundColor: '#fef2f2',
          borderRadius: 8,
          color: '#991b1b',
          fontSize: 13,
          textAlign: 'center',
        },
        day.motivoIndisponibilidade ?? 'Sem funcionamento'
      )
    : el(
        'div',
        { display: 'flex', flexDirection: 'column', gap: 8, flex: 1 },
        [
          renderDesjejumBox(day.desjejum),
          renderMealBox('ALMOÇO', '#fffbeb', '#d97706', '#b45309', day.almoco),
          renderMealBox('JANTAR', '#eff6ff', '#2563eb', '#1d4ed8', day.jantar),
        ].filter(Boolean)
      );

  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      flex: 1,
      backgroundColor: '#ffffff',
      borderRadius: 12,
      padding: 10,
      border: '1px solid #e5e7eb',
      gap: 8,
    },
    [
      el(
        'div',
        {
          display: 'flex',
          flexDirection: 'column',
          borderBottom: '1px solid #e5e7eb',
          paddingBottom: 6,
        },
        [
          el(
            'div',
            { fontSize: 14, fontWeight: 700, color: '#0f172a' },
            WEEKDAY_SHORT[day.weekday]
          ),
          el(
            'div',
            { fontSize: 11.5, color: '#64748b' },
            formatDateBr(day.date)
          ),
        ]
      ),
      body,
    ]
  );
}

/**
 * Renders the complete weekly overview card (Mon-Fri, all items) as a PNG buffer using Satori + Resvg.
 */
export async function renderWeeklyCardPng(
  menu: WeeklyMenu,
  fontsDir = path.resolve(process.cwd(), 'assets/fonts')
): Promise<Buffer> {
  const [regularFont, boldFont] = await Promise.all([
    fs.readFile(path.join(fontsDir, 'DejaVuSans.ttf')),
    fs.readFile(path.join(fontsDir, 'DejaVuSans-Bold.ttf')),
  ]);

  const width = 1500;
  const height = 980;

  const vdom = el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      width,
      height,
      backgroundColor: '#f8fafc',
      padding: 24,
      fontFamily: 'DejaVu Sans',
      justifyContent: 'space-between',
    },
    [
      el(
        'div',
        {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
        },
        [
          el('div', { display: 'flex', flexDirection: 'column' }, [
            el(
              'div',
              { fontSize: 26, fontWeight: 700, color: '#0f172a' },
              'CARDÁPIO SEMANAL COMPLETO — RU UFC FORTALEZA'
            ),
            el(
              'div',
              { fontSize: 14, color: '#475569', marginTop: 4 },
              'Pici • Benfica • Porangabuçu • Labomar'
            ),
          ]),
          el(
            'div',
            {
              backgroundColor: '#0f172a',
              color: '#ffffff',
              padding: '8px 14px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
            },
            menu.weekId
          ),
        ]
      ),
      el(
        'div',
        {
          display: 'flex',
          flexDirection: 'row',
          gap: 10,
          flex: 1,
        },
        menu.days.map(renderDayColumn)
      ),
      el(
        'div',
        {
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 12,
          color: '#64748b',
          marginTop: 12,
        },
        [
          'Desjejum: exclusivo para beneficiários da Residência Universitária / Auxílio Moradia.',
          'Fonte: Portal UFC (sujeito a alterações)',
        ]
      ),
    ]
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const svg = await satori(vdom as any, {
    width,
    height,
    fonts: [
      { name: 'DejaVu Sans', data: regularFont, weight: 400, style: 'normal' },
      { name: 'DejaVu Sans', data: boldFont, weight: 700, style: 'normal' },
    ],
  });

  const resvg = new Resvg(svg, {
    // 3x the layout size (4500x2940) keeps small text sharp when zoomed
    fitTo: { mode: 'width', value: width * 3 },
  });
  return resvg.render().asPng();
}
