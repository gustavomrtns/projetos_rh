import { Bar, BarChart, Cell, LabelList, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from "recharts";
import type { FactorScore } from "../../shared/types";

export const FACTOR_COLOR: Record<string, string> = { D: "#c71717", I: "#e0a800", S: "#2e9e4f", C: "#1f5fd1" };
export const colorOf = (code: string) => FACTOR_COLOR[code] ?? "#c71717";
const fmt = (n: number) => n.toFixed(1).replace(".", ",");

export function ScoreBars({ factors, min, max, threshold }: { factors: FactorScore[]; min: number; max: number; threshold: number | null }) {
  const data = factors.map((f) => ({ name: `${f.letter}  ${f.name}`, score: f.score, code: f.code }));
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <div style={{ height: Math.max(260, factors.length * 34 + 70) }} role="img" aria-label={`Gráfico de barras: ${factors.map((f) => `${f.name} ${fmt(f.score)}`).join(", ")}. Escala de ${min} a ${max}${threshold !== null ? `, linha de referência em ${fmt(threshold)}` : ""}.`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 18, right: 36, left: 8, bottom: 4 }}>
          <XAxis type="number" domain={[min, max]} ticks={ticks} tick={{ fontSize: 12 }} allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={factors.length > 6 ? 190 : 118} tick={{ fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} />
          {threshold !== null && <ReferenceLine x={threshold} stroke="#232220" strokeDasharray="5 4" label={{ value: `ref. ${fmt(threshold)}`, position: "top", fontSize: 11, fill: "#58524c" }} />}
          <Bar dataKey="score" barSize={24} radius={[0, 6, 6, 0]} isAnimationActive={false} background={{ fill: "#f8f7f4", radius: 6 }}>
            {data.map((d) => <Cell key={d.code} fill={colorOf(d.code)} />)}
            <LabelList dataKey="score" position="right" formatter={(v: number) => fmt(v)} style={{ fontSize: 12, fontWeight: 700, fill: "#232220" }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScoreRadar({ factors, min, max }: { factors: FactorScore[]; min: number; max: number }) {
  const data = factors.map((f) => ({ subject: f.letter, score: f.score }));
  return (
    <div style={{ height: Math.max(260, factors.length * 34 + 70) }} role="img" aria-label={`Gráfico radar: ${factors.map((f) => `${f.name} ${fmt(f.score)}`).join(", ")}. Escala de ${min} a ${max}.`}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="#cfccc3" />
          <PolarAngleAxis dataKey="subject" tick={{ fontSize: 13, fontWeight: 700, fill: "#232220" }} />
          <PolarRadiusAxis angle={90} domain={[min, max]} tickCount={max - min + 1} tick={{ fontSize: 10, fill: "#58524c" }} axisLine={false} />
          <Radar dataKey="score" stroke="#c71717" strokeWidth={2} fill="#c71717" fillOpacity={0.18} isAnimationActive={false} dot={{ r: 3, fill: "#232220" }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
