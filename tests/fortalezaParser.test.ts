import { describe, expect, it } from 'vitest';
import { parseFortalezaDayHtml } from '../src/scraper/fortalezaParser.js';

const SAMPLE_DAY_HTML = `
<div class="eleven columns" id="conteudo"><div class="c-cardapios">
  <h2>Restaurante Universitário de Fortaleza</h2>
  <h3 id="desjejum">Desjejum</h3>
  <table class="refeicao desjejum">
    <tbody class="listras">
      <tr class="item">
        <td class="bebidas">Bebidas</td>
        <td class="bebidas"><span class="desc">Café</span><br /><span class="desc">Leite integral </span><span class="desc lactose"> (Contém Lactose)</span></td>
      </tr>
      <tr class="item">
        <td class="paes">Pães</td>
        <td class="paes"><span class="desc">Pão Carioca</span><span class="desc gluten"> (Contém Glúten)</span></td>
      </tr>
    </tbody>
  </table>
  <h3 id="almoco">Almoço</h3>
  <table class="refeicao almoco">
    <tbody class="listras">
      <tr class="item">
        <td class="principal">Principal</td>
        <td class="principal"><span class="desc">Carne do Sol</span><br /><span class="desc">Peixe Assado</span></td>
      </tr>
      <tr class="item">
        <td class="vegetariano">Vegetariano</td>
        <td class="vegetariano"><span class="desc">Refogado de Soja</span></td>
      </tr>
      <tr class="item">
        <td class="acompanhamento">Acompanhamento</td>
        <td class="acompanhamento"><span class="desc">Arroz Branco</span><br /><span class="desc">Feijão Carioca</span></td>
      </tr>
      <tr class="item">
        <td class="suco">Suco</td>
        <td class="suco"><span class="desc">Cajá</span></td>
      </tr>
    </tbody>
  </table>
  <h3 id="jantar">Jantar</h3>
  <table class="refeicao jantar">
    <tbody class="listras">
      <tr class="item">
        <td class="principal">Principal</td>
        <td class="principal"><span class="desc">Torta de Calabresa</span><span class="desc lactose"> (Contém Lactose)</span><br /><span class="desc">Cubos Frango à Chinesa</span></td>
      </tr>
      <tr class="item">
        <td class="vegetariano">Vegetariano</td>
        <td class="vegetariano"><span class="desc">Lasanha de brócolis</span></td>
      </tr>
      <tr class="item">
        <td class="acompanhamento">Acompanhamento</td>
        <td class="acompanhamento"><span class="desc">Arroz Branco</span></td>
      </tr>
    </tbody>
  </table>
</div></div>
`;

describe('parseFortalezaDayHtml', () => {
  it('parses Fortaleza meals and flags Desjejum as exclusivoResidencia', () => {
    const parsed = parseFortalezaDayHtml(SAMPLE_DAY_HTML, '2026-11-27', 'sexta');

    expect(parsed.status).toBe('disponivel');
    expect(parsed.desjejum?.exclusivoResidencia).toBe(true);
    expect(parsed.desjejum?.bebidas).toEqual(['Café', 'Leite integral [L]']);
    expect(parsed.almoco?.principal).toEqual(['Carne do Sol', 'Peixe Assado']);
    expect(parsed.almoco?.vegetariano).toEqual(['Refogado de Soja']);
    expect(parsed.almoco?.suco).toEqual(['Cajá']);
    expect(parsed.jantar?.principal).toEqual(['Torta de Calabresa [L]', 'Cubos Frango à Chinesa']);
  });

  it('rejects interior campuses such as Quixadá or Sobral', () => {
    const interiorHtml = `
      <div id="conteudo"><div class="c-cardapios">
        <h2>Restaurante Universitário de Quixadá</h2>
      </div></div>
    `;
    expect(() => parseFortalezaDayHtml(interiorHtml, '2026-11-27', 'sexta')).toThrow(
      /interior campus/i
    );
  });

  it('returns sem_funcionamento when no meals are present', () => {
    const holidayHtml = `
      <div id="conteudo"><div class="c-cardapios">
        <h2>Restaurante Universitário de Fortaleza</h2>
        <p class="aviso">Feriado Municipal - Sem funcionamento</p>
      </div></div>
    `;
    const parsed = parseFortalezaDayHtml(holidayHtml, '2026-11-27', 'sexta');
    expect(parsed.status).toBe('sem_funcionamento');
    expect(parsed.motivoIndisponibilidade).toContain('Feriado Municipal');
  });
});
