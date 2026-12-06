import { describe, it, expect } from "vitest";
import disc from "../src/shared/instruments/disc-v1.json";
import fixture from "./fixture-planilha.json";
import {
  scoreInstrument, validateAnswers, mean10, IncompleteAnswersError, formatScore, ENGINE_VERSION,
} from "../src/shared/engine";
import type { InstrumentDef } from "../src/shared/types";

const def = disc as unknown as InstrumentDef;
const all = (v: number) => Object.fromEntries(def.items.map((i) => [i.code, v]));

describe("contrato do instrumento DISC v1", () => {
  it("tem 40 itens, 10 por dimensão, códigos D1..D10, I1..I10, S1..S10, C1..C10", () => {
    expect(def.items).toHaveLength(40);
    for (const f of "DISC") {
      const codes = def.items.filter((i) => i.factor === f).map((i) => i.code);
      expect(codes).toEqual(Array.from({ length: 10 }, (_, n) => `${f}${n + 1}`));
    }
  });
  it("escala 1,2,3,5,6,7 sem o valor 4", () => {
    expect(def.scale.values).toEqual([1, 2, 3, 5, 6, 7]);
    expect(def.scale.values).not.toContain(4);
  });
  it("todos os itens têm os quatro descritores preenchidos", () => {
    for (const i of def.items) {
      expect(i.poles?.lowExtreme).toBeTruthy();
      expect(i.poles?.low).toBeTruthy();
      expect(i.poles?.high).toBeTruthy();
      expect(i.poles?.highExtreme).toBeTruthy();
    }
  });
});

describe("regressão matemática contra a planilha original", () => {
  const res = scoreInstrument(def, fixture.answers);
  const get = (c: string) => res.factors.find((f) => f.code === c)!;
  it("Dominância 5,8 Alta", () => { expect(get("D").score).toBe(5.8); expect(get("D").intensity).toBe("high"); });
  it("Influência 4,5 Alta", () => { expect(get("I").score).toBe(4.5); expect(get("I").intensity).toBe("high"); });
  it("Estabilidade 1,5 Baixa", () => { expect(get("S").score).toBe(1.5); expect(get("S").intensity).toBe("low"); });
  it("Cautela 4,0 Alta (limite exato)", () => { expect(get("C").score).toBe(4.0); expect(get("C").intensity).toBe("high"); });
  it("registra a versão do motor", () => { expect(res.engineVersion).toBe(ENGINE_VERSION); });
  it("formata com vírgula e uma casa", () => { expect(formatScore(get("D").score10)).toBe("5,8"); expect(formatScore(get("C").score10)).toBe("4,0"); });
});

describe("limites e casos especiais", () => {
  it("todas as respostas 1 => 1,0; todas 7 => 7,0", () => {
    expect(scoreInstrument(def, all(1)).factors.every((f) => f.score === 1)).toBe(true);
    expect(scoreInstrument(def, all(7)).factors.every((f) => f.score === 7)).toBe(true);
  });
  it("média 3,9 é baixa e 4,0 é alta (fronteira)", () => {
    const a = all(1);
    // D: soma 39 => 3,9
    const dCodes = def.items.filter((i) => i.factor === "D").map((i) => i.code);
    dCodes.forEach((c, n) => (a[c] = [7, 7, 7, 7, 5, 2, 1, 1, 1, 1][n]));
    // 7*4=28 + 5 + 2 + 4 = 39
    const r = scoreInstrument(def, a).factors.find((f) => f.code === "D")!;
    expect(r.sum).toBe(39); expect(r.score).toBe(3.9); expect(r.intensity).toBe("low");
    a[dCodes[9]] = 2; // 40
    const r2 = scoreInstrument(def, a).factors.find((f) => f.code === "D")!;
    expect(r2.score).toBe(4.0); expect(r2.intensity).toBe("high");
  });
  it("empates são identificados", () => {
    const r = scoreInstrument(def, all(5));
    expect(r.topFactors).toEqual(["D", "I", "S", "C"]);
    expect(r.ties).toEqual([["D", "I", "S", "C"]]);
  });
  it("resultados não somam 100% e não há índice de compatibilidade", () => {
    const r = scoreInstrument(def, fixture.answers) as unknown as Record<string, unknown>;
    for (const k of ["compatibility", "fit", "percent", "employability", "approved"]) expect(k in r).toBe(false);
  });
  it("mean10 arredonda meio para cima sem ponto flutuante", () => {
    expect(mean10(58, 10)).toBe(58);
    expect(mean10(5, 2)).toBe(25); // 2,5 -> 25 (x10)
    expect(mean10(1, 3)).toBe(3);  // 0,333 -> 0,3
    expect(mean10(2, 3)).toBe(7);  // 0,667 -> 0,7
  });
});

describe("validação de respostas", () => {
  it("rejeita o valor 4, valores fora da escala e não inteiros", () => {
    const a: Record<string, unknown> = { ...all(5), D1: 4, D2: 0, D3: 8, D4: 5.5, D5: "5" };
    const v = validateAnswers(def, a);
    expect(v.complete).toBe(false);
    expect(v.invalid.sort()).toEqual(["D1", "D2", "D3", "D4", "D5"]);
  });
  it("detecta itens faltantes e códigos desconhecidos", () => {
    const a: Record<string, number> = { ...all(5) };
    delete a.C10; a.X99 = 5;
    const v = validateAnswers(def, a);
    expect(v.missing).toEqual(["C10"]);
    expect(v.unknown).toEqual(["X99"]);
  });
  it("não calcula resultado definitivo para avaliação incompleta", () => {
    const a: Record<string, number> = { ...all(5) };
    delete a.S3;
    expect(() => scoreInstrument(def, a)).toThrow(IncompleteAnswersError);
  });
});


import sab from "../src/shared/instruments/sabotadores-v1.json";
describe("Sabotadores (instrumento próprio)", () => {
  const def = sab as unknown as InstrumentDef;
  it("tem 8 padrões com 5 afirmações cada, escala 1 a 5", () => {
    expect(def.factors).toHaveLength(8); expect(def.items).toHaveLength(40);
    for (const f of def.factors) expect(def.items.filter((i) => i.factor === f.code)).toHaveLength(5);
    expect(def.scale.values).toEqual([1, 2, 3, 4, 5]);
  });
  it("todo item tem texto e todo padrão tem conteúdo completo por intensidade", () => {
    for (const i of def.items) expect((i.prompt ?? "").length).toBeGreaterThan(20);
    for (const f of def.factors) {
      const c = def.content[f.code];
      expect(c.general && c.tendencies).toBeTruthy();
      for (const k of ["high", "low"] as const) for (const x of ["isPerson", "strengths", "weaknesses", "idealPlacement"] as const) expect(c[k]?.[x]?.length).toBeGreaterThan(10);
    }
  });
  it("pontua por média: tudo 5 => 5,0 frequente; tudo 1 => 1,0 pouco frequente; 3,5 é fronteira", () => {
    const all = (v: number) => Object.fromEntries(def.items.map((i) => [i.code, v]));
    const hi = scoreInstrument(def, all(5)); expect(hi.factors.every((f) => f.score === 5 && f.intensity === "high")).toBe(true);
    const lo = scoreInstrument(def, all(1)); expect(lo.factors.every((f) => f.score === 1 && f.intensity === "low")).toBe(true);
    const a = all(3); const per = def.items.filter((i) => i.factor === "PER"); per.forEach((i, k) => (a[i.code] = k < 3 ? 4 : 3));
    expect(scoreInstrument(def, a).factors.find((f) => f.code === "PER")).toMatchObject({ sum: 18, score: 3.6, intensity: "high" });
    per.forEach((i, k) => (a[i.code] = k < 2 ? 4 : 3));
    expect(scoreInstrument(def, a).factors.find((f) => f.code === "PER")).toMatchObject({ sum: 17, score: 3.4, intensity: "low" });
  });
  it("recusa valor fora da escala (0, 6) e itens faltantes", () => {
    const a = Object.fromEntries(def.items.map((i) => [i.code, 3])); a[def.items[0].code] = 6;
    expect(() => scoreInstrument(def, a)).toThrow();
    delete a[def.items[1].code]; expect(() => scoreInstrument(def, a)).toThrow();
  });
});
