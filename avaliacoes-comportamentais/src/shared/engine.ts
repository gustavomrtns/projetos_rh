// Motor de cálculo determinístico. Executado no backend (fonte da verdade)
// e reutilizado nos testes. Sem aleatoriedade, sem IA, sem dependências.
import type {
  FactorScore,
  Intensity,
  InstrumentDef,
  InstrumentScores,
} from "./types";

export const ENGINE_VERSION = "1.0.0";

export class IncompleteAnswersError extends Error {
  constructor(public missing: string[], public invalid: string[]) {
    super("Respostas incompletas ou inválidas");
  }
}

export interface AnswerValidation {
  complete: boolean;
  missing: string[];
  invalid: string[];
  unknown: string[];
}

export function isValidValue(def: InstrumentDef, value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && def.scale.values.includes(value);
}

export function validateAnswers(def: InstrumentDef, answers: Record<string, unknown>): AnswerValidation {
  const codes = new Set(def.items.map((i) => i.code));
  const missing: string[] = [];
  const invalid: string[] = [];
  for (const it of def.items) {
    if (!(it.code in answers) || answers[it.code] === null || answers[it.code] === undefined) {
      missing.push(it.code);
    } else if (!isValidValue(def, answers[it.code])) {
      invalid.push(it.code);
    }
  }
  const unknown = Object.keys(answers).filter((k) => !codes.has(k));
  return { complete: missing.length === 0 && invalid.length === 0, missing, invalid, unknown };
}

/** Arredondamento "meio para cima" em aritmética inteira: round(sum*10/count). */
export function mean10(sum: number, count: number): number {
  return Math.floor((sum * 20 + count) / (2 * count));
}

export function scoreInstrument(def: InstrumentDef, answers: Record<string, number>): InstrumentScores {
  const v = validateAnswers(def, answers);
  if (!v.complete) throw new IncompleteAnswersError(v.missing, v.invalid);
  if (def.scoring.method !== "mean") throw new Error(`Método de pontuação não suportado: ${def.scoring.method}`);

  const factors: FactorScore[] = def.factors.map((f) => {
    const items = def.items.filter((i) => i.factor === f.code);
    const sum = items.reduce((acc, i) => acc + answers[i.code], 0);
    const score10 = mean10(sum, items.length);
    const threshold = def.scoring.threshold;
    const intensity: Intensity = threshold === null ? null : score10 >= Math.round(threshold * 10) ? "high" : "low";
    return {
      code: f.code,
      name: f.name,
      letter: f.letter,
      count: items.length,
      sum,
      score10,
      score: score10 / 10,
      intensity,
    };
  });

  const max = Math.max(...factors.map((f) => f.score10));
  const topFactors = factors.filter((f) => f.score10 === max).map((f) => f.code);
  const byScore = new Map<number, string[]>();
  for (const f of factors) byScore.set(f.score10, [...(byScore.get(f.score10) ?? []), f.code]);
  const ties = [...byScore.values()].filter((g) => g.length >= 2);

  const distribution: Record<string, number> = {};
  for (const val of def.scale.values) distribution[String(val)] = 0;
  for (const it of def.items) distribution[String(answers[it.code])]++;

  return {
    instrumentCode: def.code,
    instrumentVersion: def.version,
    engineVersion: ENGINE_VERSION,
    factors,
    topFactors,
    ties,
    distribution,
  };
}

/** "5,8" */
export function formatScore(score10: number): string {
  return (score10 / 10).toFixed(1).replace(".", ",");
}
