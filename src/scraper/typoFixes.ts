/** Misspellings seen on the UFC portal. Only unambiguous words: add new ones here. */
const FIXES: Record<string, string> = {
  feijçao: 'feijão',
  feijao: 'feijão',
  suino: 'suíno',
  suina: 'suína',
  moida: 'moída',
  macarrao: 'macarrão',
  maça: 'maçã',
  mamao: 'mamão',
  limao: 'limão',
  melao: 'melão',
  pao: 'pão',
};

export function fixTypos(text: string): string {
  return text.replace(/\p{L}+/gu, (word) => {
    const fix = FIXES[word.toLowerCase()];
    if (!fix) return word;
    return word[0] === word[0].toUpperCase() ? fix[0].toUpperCase() + fix.slice(1) : fix;
  });
}
