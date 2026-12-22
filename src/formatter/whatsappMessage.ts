import { getRuPeriodStatus } from '../config/vacationSchedule.js';
import type { DayMenu, DesjejumInfo, MealItems, Weekday } from '../types/menu.js';

const WEEKDAY_LABEL: Record<Weekday, string> = {
  segunda: 'Segunda-feira',
  terca: 'Terça-feira',
  quarta: 'Quarta-feira',
  quinta: 'Quinta-feira',
  sexta: 'Sexta-feira',
};

function formatDateBr(isoDate: string): string {
  const [, month, day] = isoDate.split('-');
  return `${day}/${month}`;
}

function formatMealBlock(titleEmoji: string, title: string, meal?: MealItems): string[] {
  const lines: string[] = [`${titleEmoji} *${title}*`];

  if (!meal) {
    lines.push('   _Não disponível para esta refeição._');
    return lines;
  }

  if (meal.principal.length > 0) {
    lines.push(`🍖 *Principal:* ${meal.principal.join(' / ')}`);
  }
  if (meal.vegetariano.length > 0) {
    lines.push(`🥗 *Vegetariano:* ${meal.vegetariano.join(' / ')}`);
  }
  if (meal.acompanhamentos.length > 0) {
    lines.push(`🍚 *Acompanhamento:* ${meal.acompanhamentos.join(', ')}`);
  }
  if (meal.guarnicao && meal.guarnicao.length > 0) {
    lines.push(`🍲 *Guarnição:* ${meal.guarnicao.join(', ')}`);
  }
  if (meal.salada && meal.salada.length > 0) {
    lines.push(`🥬 *Salada:* ${meal.salada.join(', ')}`);
  }
  if (meal.sobremesa && meal.sobremesa.length > 0) {
    lines.push(`🍎 *Sobremesa:* ${meal.sobremesa.join(', ')}`);
  }
  if (meal.suco && meal.suco.length > 0) {
    lines.push(`🧃 *Suco:* ${meal.suco.join(', ')}`);
  }

  return lines;
}

function formatDesjejumBlock(desjejum?: DesjejumInfo): string[] {
  if (!desjejum || desjejum.itens.length === 0) return [];

  const lines: string[] = [
    '☕ *DESJEJUM*',
    '_(exclusivo Residência Universitária / Auxílio Moradia)_',
  ];

  if (desjejum.bebidas.length > 0) lines.push(`• *Bebidas:* ${desjejum.bebidas.join(', ')}`);
  if (desjejum.paes.length > 0) lines.push(`• *Pães:* ${desjejum.paes.join(', ')}`);
  if (desjejum.frutas.length > 0) lines.push(`• *Frutas:* ${desjejum.frutas.join(', ')}`);
  if (desjejum.especial.length > 0) lines.push(`• *Especial:* ${desjejum.especial.join(', ')}`);

  if (lines.length === 2) {
    lines.push(`• ${desjejum.itens.join(', ')}`);
  }

  return lines;
}

/**
 * Formats the consolidated daily WhatsApp message (Lunch + Dinner + Desjejum note + next-day spoiler).
 */
export function formatDailyWhatsAppMessage(
  today: DayMenu,
  tomorrow?: DayMenu,
  isStale = false
): string {
  const periodStatus = getRuPeriodStatus(today.date);
  const subtitle = periodStatus.campusSubtitle ?? 'Pici • Benfica • Porangabuçu • Labomar';

  const header = [
    `🍽️ *CARDÁPIO RU UFC — FORTALEZA*`,
    `📅 *${WEEKDAY_LABEL[today.weekday]}, ${formatDateBr(today.date)}*`,
    `📍 _${subtitle}_`,
    '━━━━━━━━━━━━━━━━━━',
  ];

  if (today.status === 'sem_funcionamento') {
    const motivo = today.motivoIndisponibilidade ?? 'Sem funcionamento hoje.';
    return [...header, '', `⚠️ *Aviso:* ${motivo}`].join('\n');
  }

  const sections: string[] = [...header, ''];

  sections.push(...formatMealBlock('☀️', 'ALMOÇO', today.almoco), '');
  sections.push('┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈', '');
  sections.push(...formatMealBlock('🌙', 'JANTAR', today.jantar));

  const desjejumLines = formatDesjejumBlock(today.desjejum);
  if (desjejumLines.length > 0) {
    sections.push('', '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈', '', ...desjejumLines);
  }

  if (tomorrow) {
    const nextDayName = WEEKDAY_LABEL[tomorrow.weekday].split('-')[0];
    if (tomorrow.status === 'sem_funcionamento') {
      const motivo = tomorrow.motivoIndisponibilidade ?? 'Sem funcionamento';
      sections.push('', '━━━━━━━━━━━━━━━━━━', `⚠️ *Amanhã (${nextDayName}):* ${motivo}`);
    } else if (tomorrow.status === 'disponivel') {
      const almocoSpoiler = tomorrow.almoco?.principal.join(' / ');
      const jantarSpoiler = tomorrow.jantar?.principal.join(' / ');

      if (almocoSpoiler || jantarSpoiler) {
        sections.push('', '━━━━━━━━━━━━━━━━━━', `🔮 *Spoiler de amanhã (${nextDayName}):*`);
        if (almocoSpoiler) sections.push(`☀️ *Almoço:* ${almocoSpoiler}`);
        if (jantarSpoiler) sections.push(`🌙 *Jantar:* ${jantarSpoiler}`);
      }
    }
  }

  if (periodStatus.vacationFooterLines && periodStatus.vacationFooterLines.length > 0) {
    sections.push('', '━━━━━━━━━━━━━━━━━━', ...periodStatus.vacationFooterLines);
  }

  if (isStale) {
    sections.push('', 'ℹ️ _Dados em cache (instabilidade temporária no portal UFC)._');
  }

  return sections.join('\n');
}
