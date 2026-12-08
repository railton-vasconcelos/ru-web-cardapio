import * as cheerio from 'cheerio';
import type { AnyNode } from 'domhandler';
import { fixTypos } from './typoFixes.js';
import type { DayMenu, DesjejumInfo, MealItems, Weekday } from '../types/menu.js';

const INTERIOR_CAMPUSES = ['quixada', 'sobral', 'crateus', 'russas', 'itapaje'];

function cleanText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Extracts dish names from a table cell, ignoring allergen/dietary tags like "(Contém Lactose)".
 * Preserves allergen info only if no separate main desc span exists.
 */
function extractItemsFromCell($: cheerio.CheerioAPI, cell: cheerio.Cheerio<AnyNode>): string[] {
  const items: string[] = [];

  // Each line in the cell is separated by <br /> or multiple <span class="desc">
  // Allergen spans have extra classes like "desc lactose" or "desc gluten"
  const html = cell.html() ?? '';
  const segments = html.split(/<br\s*\/?>/i);

  for (const segment of segments) {
    const seg$ = cheerio.load(segment);
    const primarySpans = seg$('span.desc').filter((_, el) => {
      const cls = seg$(el).attr('class') ?? '';
      return cls.trim() === 'desc';
    });

    let line = '';
    if (primarySpans.length > 0) {
      line = primarySpans
        .map((_, el) => cleanText(seg$(el).text()))
        .get()
        .filter(Boolean)
        .join(' ');
    } else {
      line = cleanText(seg$.root().text());
    }

    if (line && !/^\(contém/i.test(line)) {
      const hasLactose = seg$('span.lactose').length > 0;
      const hasGluten = seg$('span.gluten').length > 0;
      const tags = `${hasLactose ? '[L]' : ''}${hasGluten ? '[G]' : ''}`;
      const name = fixTypos(line);
      items.push(tags ? `${name} ${tags}` : name);
    }
  }

  return items;
}

function parseStandardMeal($: cheerio.CheerioAPI, table: cheerio.Cheerio<AnyNode>): MealItems | undefined {
  if (table.length === 0) return undefined;

  const meal: MealItems = {
    principal: [],
    vegetariano: [],
    acompanhamentos: [],
  };

  table.find('tr.item').each((_, row) => {
    const tds = $(row).find('td');
    if (tds.length < 2) return;

    const categoryClass = ($(tds[0]).attr('class') ?? '').toLowerCase();
    const items = extractItemsFromCell($, $(tds[1]));
    if (items.length === 0) return;

    if (categoryClass.includes('principal')) {
      meal.principal.push(...items);
    } else if (categoryClass.includes('vegetariano')) {
      meal.vegetariano.push(...items);
    } else if (categoryClass.includes('acompanhamento')) {
      meal.acompanhamentos.push(...items);
    } else if (categoryClass.includes('guarnicao')) {
      meal.guarnicao = [...(meal.guarnicao ?? []), ...items];
    } else if (categoryClass.includes('salada')) {
      meal.salada = [...(meal.salada ?? []), ...items];
    } else if (categoryClass.includes('sobremesa')) {
      meal.sobremesa = [...(meal.sobremesa ?? []), ...items];
    } else if (categoryClass.includes('suco')) {
      meal.suco = [...(meal.suco ?? []), ...items];
    }
  });

  const hasAny =
    meal.principal.length > 0 ||
    meal.vegetariano.length > 0 ||
    meal.acompanhamentos.length > 0;

  return hasAny ? meal : undefined;
}

function parseDesjejum($: cheerio.CheerioAPI, table: cheerio.Cheerio<AnyNode>): DesjejumInfo | undefined {
  if (table.length === 0) return undefined;

  const info: DesjejumInfo = {
    exclusivoResidencia: true,
    bebidas: [],
    paes: [],
    frutas: [],
    especial: [],
    itens: [],
  };

  table.find('tr.item').each((_, row) => {
    const tds = $(row).find('td');
    if (tds.length < 2) return;

    const categoryClass = ($(tds[0]).attr('class') ?? '').toLowerCase();
    const items = extractItemsFromCell($, $(tds[1]));
    if (items.length === 0) return;

    info.itens.push(...items);

    if (categoryClass.includes('bebidas')) {
      info.bebidas.push(...items);
    } else if (categoryClass.includes('paes')) {
      info.paes.push(...items);
    } else if (categoryClass.includes('frutas')) {
      info.frutas.push(...items);
    } else if (categoryClass.includes('especial')) {
      info.especial.push(...items);
    }
  });

  return info.itens.length > 0 ? info : undefined;
}

/**
 * Parses a single Fortaleza RU day page HTML into a structured DayMenu.
 * Rejects pages that appear to belong to interior campuses.
 */
export function parseFortalezaDayHtml(
  html: string,
  date: string,
  weekday: Weekday
): DayMenu {
  const $ = cheerio.load(html);
  const contentContainer = $('#conteudo .c-cardapios');
  const heading = cleanText(contentContainer.find('h2').first().text())
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // Safety guard: ignore interior campuses if accidentally fetched
  for (const interior of INTERIOR_CAMPUSES) {
    if (heading.includes(interior)) {
      throw new Error(`Unexpected interior campus page detected: "${heading}"`);
    }
  }

  const desjejum = parseDesjejum($, contentContainer.find('table.refeicao.desjejum'));
  const almoco = parseStandardMeal($, contentContainer.find('table.refeicao.almoco'));
  const jantar = parseStandardMeal($, contentContainer.find('table.refeicao.jantar'));

  if (!almoco && !jantar && !desjejum) {
    // Check if there is an explicit notice on the page (e.g., holiday or closed)
    const noticeText = cleanText(
      contentContainer.find('.mensagem, .aviso, p').first().text()
    );
    return {
      date,
      weekday,
      status: 'sem_funcionamento',
      motivoIndisponibilidade: noticeText || 'Cardápio não disponível / Sem funcionamento',
    };
  }

  return {
    date,
    weekday,
    status: 'disponivel',
    desjejum,
    almoco,
    jantar,
  };
}
