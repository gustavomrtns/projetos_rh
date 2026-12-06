import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, FileDown, Send, EyeOff, ArrowUp, ArrowDown, Info, Save } from "lucide-react";
import { api, download, errMsg } from "../lib/api";
import { Spinner, StatusBadge, useToast } from "../components/ui";
import { colorOf, ScoreBars, ScoreRadar } from "./charts";
import { fmtFull } from "./shared";
import type { ApplicationRow, FactorContent, InstrumentScores } from "../../shared/types";

interface ResultInstrument {
  code: string; name: string; shortName: string; version: string;
  source: { description: string };
  contentLabels: { isPerson: string; strengths: string; weaknesses: string; idealPlacement: string } | null;
  scale: { min: number | null; max: number | null }; threshold: number | null;
  intensityLabels: { high: string; low: string } | null; intensityNoun: string | null; scores: InstrumentScores | null;
  content: Record<string, FactorContent>;
}
interface Result { application: ApplicationRow; instruments: ResultInstrument[] }

const FIELDS: [keyof FactorContent, string][] = [["orientedTo", "Orientado para"], ["tendencies", "Tendências"], ["motivation", "O que motiva"], ["fear", "Receio"], ["shows", "Demonstra"], ["limitations", "Limitações"]];
const fmt = (n: number) => n.toFixed(1).replace(".", ",");

export default function ResultPage() {
  const { id } = useParams();
  const toast = useToast();
  const [r, setR] = useState<Result | null>(null);
  const [err, setErr] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => api.get<Result>(`/api/admin/applications/${id}/result`).then((x) => { setR(x); setNotes(x.application.hrNotes ?? ""); }).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, [id]);

  if (err) return <div className="card p-6"><p role="alert" className="font-semibold">{err}</p><Link to="/admin/avaliacoes" className="underline">Voltar às avaliações</Link></div>;
  if (!r) return <Spinner />;
  const a = r.application;

  const saveNotes = async () => {
    setSaving(true);
    try { await api.patch(`/api/admin/applications/${a.id}/notes`, { hrNotes: notes }); toast("ok", "Observações salvas."); } catch (e) { toast("error", errMsg(e)); } finally { setSaving(false); }
  };
  const release = async (rel: boolean) => {
    try { await api.post(`/api/admin/applications/${a.id}/release-feedback`, { release: rel }); toast("ok", rel ? "Devolutiva liberada ao participante." : "Liberação retirada."); load(); } catch (e) { toast("error", errMsg(e)); }
  };
  const dl = (path: string, name: string) => download(`/api/admin/applications/${a.id}/${path}`, name).catch((e) => toast("error", errMsg(e)));

  return (
    <div className="space-y-6">
      <Link to="/admin/avaliacoes" className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"><ArrowLeft size={16} /> Voltar às avaliações</Link>

      <header className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="strap text-brand">Resultado comportamental</p>
            <h1 className="text-3xl font-extrabold mt-1">{a.participantName}</h1>
            <dl className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-sm">
              <div><dt className="hint">Vaga</dt><dd className="font-semibold">{a.job}</dd></div>
              <div><dt className="hint">Unidade</dt><dd className="font-semibold">{a.unit || "n/i"}</dd></div>
              <div><dt className="hint">Data de aplicação</dt><dd className="font-semibold">{fmtFull(a.completedAt)}</dd></div>
              <div><dt className="hint">Instrumento</dt><dd className="font-semibold">{r.instruments.map((i) => `${i.shortName} v${i.version}`).join(", ")}</dd></div>
            </dl>
          </div>
          <StatusBadge status={a.status} />
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={() => dl("report.pdf", "Relatorio-RH.pdf")}><FileDown size={16} /> Relatório técnico (RH)</button>
          <button className="btn btn-ghost" onClick={() => dl("report-participante.pdf", "Resumo-participante.pdf")}><FileDown size={16} /> Resumo do participante</button>
          {a.feedbackReleasedAt
            ? <button className="btn btn-ghost" onClick={() => release(false)}><EyeOff size={16} /> Retirar devolutiva</button>
            : <button className="btn btn-ghost" onClick={() => release(true)}><Send size={16} /> Liberar devolutiva</button>}
        </div>
        <p className="hint mt-2">{a.feedbackReleasedAt ? `Devolutiva liberada em ${fmtFull(a.feedbackReleasedAt)}.` : "O participante não vê o resultado até você liberar a devolutiva."}</p>
      </header>

      {r.instruments.map((inst) => inst.scores && (
        <section key={inst.code} className="space-y-5" aria-labelledby={`h-${inst.code}`}>
          <h2 id={`h-${inst.code}`} className="text-xl font-extrabold">{inst.name}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {inst.scores.factors.map((f) => (
              <article key={f.code} className="card p-5 relative overflow-hidden" aria-label={`${f.name}: ${fmt(f.score)}, ${f.intensity ? inst.intensityLabels?.[f.intensity] : ""}`}>
                <span className="absolute left-0 top-0 bottom-0 w-1.5" style={{ background: colorOf(f.code) }} aria-hidden />
                <div className="flex items-center gap-2">
                  <span className="grid place-items-center size-7 rounded-md text-white text-sm font-extrabold font-display" style={{ background: colorOf(f.code) }} aria-hidden>{f.letter}</span>
                  <h3 className="font-extrabold text-sm leading-tight">{f.letter} · {f.name}</h3>
                </div>
                <p className="mt-3 text-4xl font-extrabold font-display tabular-nums">{fmt(f.score)}</p>
                {f.intensity && inst.intensityLabels && (
                  <p className="mt-1 inline-flex items-center gap-1 text-sm font-bold">{f.intensity === "high" ? <ArrowUp size={15} /> : <ArrowDown size={15} />} {inst.intensityLabels[f.intensity]}{inst.intensityNoun ? ` ${inst.intensityNoun}` : ""}</p>
                )}
                <p className="hint mt-1">Soma {f.sum} de {f.count} itens</p>
              </article>
            ))}
          </div>
          {inst.scores.ties.length > 0 && (
            <p className="flex gap-2 rounded-xl bg-paper p-3 text-sm"><Info size={16} className="mt-0.5 shrink-0" /> Há pontuações idênticas entre dimensões ({inst.scores.ties.map((g) => g.map((c) => inst.scores!.factors.find((x) => x.code === c)?.name ?? c).join(" e ")).join("; ")}). Não existe ordem de preferência entre elas.</p>
          )}
          <div className="grid lg:grid-cols-2 gap-4">
            <div className="card p-4"><h3 className="font-extrabold text-sm mb-1">Pontuação por dimensão</h3><ScoreBars factors={inst.scores.factors} min={inst.scale.min ?? 1} max={inst.scale.max ?? 7} threshold={inst.threshold} /></div>
            <div className="card p-4"><h3 className="font-extrabold text-sm mb-1">Perfil radar (escala de {inst.scale.min ?? 1} a {inst.scale.max ?? 7})</h3><ScoreRadar factors={inst.scores.factors} min={inst.scale.min ?? 1} max={inst.scale.max ?? 7} /></div>
          </div>

          <div className="card p-5">
            <h3 className="font-extrabold">Descrição das dimensões</h3>
            <p className="hint mt-1 mb-3">Descrição geral de cada dimensão e leitura conforme a intensidade obtida.</p>
            <div className="space-y-2">
              {inst.scores.factors.map((f) => {
                const c = inst.content[f.code];
                if (!c) return null;
                const lvl = f.intensity ? c[f.intensity] : undefined;
                const L = inst.contentLabels ?? { isPerson: "A pessoa é", strengths: "Pontos fortes", weaknesses: "Pontos de atenção", idealPlacement: "Posicionamento ideal" };
                return (
                  <details key={f.code} className="rounded-xl border border-line p-3">
                    <summary className="cursor-pointer font-semibold">{f.letter} · {f.name} <span className="text-mute font-normal">({fmt(f.score)})</span></summary>
                    <div className="mt-3 space-y-2 text-sm leading-relaxed">
                      {c.general && <p className="whitespace-pre-line">{c.general}</p>}
                      <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
                        {FIELDS.map(([k, label]) => c[k] ? <div key={k}><dt className="hint">{label}</dt><dd>{c[k] as string}</dd></div> : null)}
                      </dl>
                      {lvl && <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 border-t border-line pt-2">
                        <div><dt className="hint">{L.isPerson}</dt><dd>{lvl.isPerson}</dd></div><div><dt className="hint">{L.strengths}</dt><dd>{lvl.strengths}</dd></div>
                        <div><dt className="hint">{L.weaknesses}</dt><dd>{lvl.weaknesses}</dd></div><div><dt className="hint">{L.idealPlacement}</dt><dd>{lvl.idealPlacement}</dd></div></dl>}
                    </div>
                  </details>
                );
              })}
            </div>
            <p className="hint mt-3">Fonte: {inst.source.description}</p>
          </div>
        </section>
      ))}

      <section className="card p-5" aria-labelledby="h-notes">
        <h2 id="h-notes" className="text-lg font-extrabold">Observações do RH</h2>
        <p className="hint mb-2">Registros de entrevista e do processo seletivo. Visíveis apenas ao RH e incluídos no relatório técnico.</p>
        <label htmlFor="notes" className="sr-only">Observações do RH</label>
        <textarea id="notes" rows={5} maxLength={8000} className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="mt-2 flex items-center justify-between"><span className="hint">{notes.length}/8000</span><button className="btn btn-primary" onClick={saveNotes} disabled={saving}><Save size={16} /> {saving ? "Salvando…" : "Salvar observações"}</button></div>
      </section>

      <p className="text-xs text-mute max-w-3xl">O resultado é matemático e complementar. Não é laudo psicológico, diagnóstico nem parecer de aptidão profissional, e não gera decisão automatizada sobre contratação ou movimentação.</p>
    </div>
  );
}
