/**
 * Würfelausdrücke wie „1d20“, „2W6+3“, „d100-5“ oder „3d6 + 1d4“.
 * „W“ (deutsch) und „d“ werden gleich behandelt.
 */

export interface DiceTerm {
  count: number;
  sides: number;
  sign: 1 | -1;
}

export interface ParsedDice {
  terms: DiceTerm[];
  modifier: number;
  normalized: string;
}

export interface DiceRollResult {
  expression: string;
  rolls: { sides: number; value: number; sign: 1 | -1 }[];
  modifier: number;
  total: number;
}

const MAX_DICE = 50;
const MAX_SIDES = 1000;

export function parseDice(expression: string): ParsedDice | undefined {
  const cleaned = expression.toLowerCase().replaceAll('w', 'd').replaceAll(/\s+/g, '');
  if (cleaned.length === 0 || cleaned.length > 60) return undefined;
  const tokenPattern = /([+-]?)(\d*d\d+|\d+)/g;
  let consumed = 0;
  const terms: DiceTerm[] = [];
  let modifier = 0;
  let diceCount = 0;
  for (const match of cleaned.matchAll(tokenPattern)) {
    if (match.index !== consumed) return undefined;
    consumed += match[0].length;
    const sign: 1 | -1 = match[1] === '-' ? -1 : 1;
    const body = match[2] ?? '';
    if (body.includes('d')) {
      const [countText, sidesText] = body.split('d');
      const count = countText === '' || countText === undefined ? 1 : Number(countText);
      const sides = Number(sidesText);
      if (!Number.isInteger(count) || count < 1 || !Number.isInteger(sides) || sides < 2) {
        return undefined;
      }
      if (sides > MAX_SIDES) return undefined;
      diceCount += count;
      terms.push({ count, sides, sign });
    } else {
      modifier += sign * Number(body);
    }
  }
  if (consumed !== cleaned.length || diceCount === 0 || diceCount > MAX_DICE) return undefined;
  const normalized =
    terms
      .map(
        (term, index) => `${term.sign < 0 ? '-' : index > 0 ? '+' : ''}${term.count}d${term.sides}`,
      )
      .join('') + (modifier === 0 ? '' : modifier > 0 ? `+${modifier}` : `${modifier}`);
  return { terms, modifier, normalized };
}

export function rollDice(
  expression: string,
  random: () => number = Math.random,
): DiceRollResult | undefined {
  const parsed = parseDice(expression);
  if (parsed === undefined) return undefined;
  const rolls: DiceRollResult['rolls'] = [];
  let total = parsed.modifier;
  for (const term of parsed.terms) {
    for (let index = 0; index < term.count; index += 1) {
      const value = 1 + Math.floor(random() * term.sides);
      rolls.push({ sides: term.sides, value, sign: term.sign });
      total += term.sign * value;
    }
  }
  return { expression: parsed.normalized, rolls, modifier: parsed.modifier, total };
}
