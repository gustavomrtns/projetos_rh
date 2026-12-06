import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Download, Lock, ShieldCheck } from "lucide-react";
import { api, ApiError, download, errMsg, assessmentSession } from "../lib/api";
import { ConfirmDialog, GtHeader, Spinner, Strap } from "../components/ui";
import { fmtDateTime } from "../../shared/format";
import { GUIDELINES, PRIVACY_NOTICE } from "./privacy";

interface Info {
  state: "open" | "completed" | "expired" | "revoked" | "invalid";
  org?: { name: string; unit: string }; expiresAt?: string; participantName?: string; job?: string;
  resuming?: boolean; feedbackReleased?: boolean; totalQuestions?: number; instruments?: string[];
}
interface Question { n: number; section: string; kind: "bipolar" | "statement"; poles: { lowExtreme: string; low: string; high: string; highExtreme: string } | null; prompt: string | null; scale: number[]; shared: Record<string, "low" | "high"> | null; labels: Record<string, string> | null }
type Step = "id" | "quiz" | "review" | "done";

function useNarrow(maxPx = 560) {
  const q = `(max-width: ${maxPx}px)`;
  const [narrow, setNarrow] = useState(() => (typeof window !== "undefined" ? window.matchMedia(q).matches : false));
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setNarrow(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [q]);
  return narrow;
}

export default function ParticipantApp() {
  const { token = "" } = useParams();
  const base = `/api/p/${encodeURIComponent(token)}`;
  const [info, setInfo] = useState<Info | null>(null);
  const [step, setStep] = useState<Step>("id");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [cur, setCur] = useState(1);
  const [notice, setNotice] = useState("");
  const h1 = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = "Avaliação comportamental";
    api.get<Info>(base).then(setInfo).catch((e) => setInfo(e instanceof ApiError && e.data?.state ? e.data : { state: "invalid" }));
  }, [base]);
  useEffect(() => { if(info)window.GTModuleBoot?.ready(); }, [info]);
  useEffect(() => { h1.current?.focus(); window.scrollTo({ top: 0 }); }, [step, info?.state]);

  const loadSession = useCallback(async () => {
    const s = await api.get<{ questions: Question[]; answers: Record<number, number> }>(`${base}/session`);
    setQuestions(s.questions); setAnswers(s.answers);
    const first = s.questions.find((q) => !(q.n in s.answers));
    if (first) { setCur(first.n); setStep("quiz"); } else { setStep("review"); }
  }, [base]);

  const sessionLost = useCallback(() => { setNotice("Sua sessão expirou. Confirme seu e-mail para continuar de onde parou."); setStep("id"); }, []);

  return (
    <div className="assessment-participant min-h-screen flex flex-col bg-paper">
      <GtHeader><Strap>{info?.org?.unit ?? "Gestão de Talentos"} ° Avaliação comportamental</Strap></GtHeader>
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-6 sm:py-10">
        {!info ? <Spinner /> : info.state === "invalid" ? (
          <StateCard h1={h1} icon={<Lock size={28} />} title="Link inválido" text="Não encontramos esta avaliação. Confira se o link foi copiado por completo ou solicite um novo link à equipe de Gestão de Talentos." />
        ) : info.state === "expired" ? (
          <StateCard h1={h1} icon={<Clock size={28} />} title="Prazo encerrado" text="O prazo para preencher esta avaliação terminou. Entre em contato com a equipe de Gestão de Talentos para combinar os próximos passos." />
        ) : info.state === "revoked" ? (
          <StateCard h1={h1} icon={<Lock size={28} />} title="Acesso encerrado" text="Este link não está mais ativo. Entre em contato com a equipe de Gestão de Talentos." />
        ) : info.state === "completed" ? (
          <><CompletedCard h1={h1} info={info} base={base} /><div className="card p-6 mt-4"><a className="btn btn-ghost" href={assessmentSession.receipt(assessmentSession.publicApp(token))}>Entregar resultado ao RH</a></div></>
        ) : step === "id" ? (
          <Identification h1={h1} info={info} base={base} notice={notice} onStarted={async () => { setNotice(""); try { await loadSession(); } catch (e) { setNotice(errMsg(e)); } }} />
        ) : step === "quiz" ? (
          <Quiz h1={h1} base={base} questions={questions} answers={answers} setAnswers={setAnswers} cur={cur} setCur={setCur} onReview={() => setStep("review")} onLost={sessionLost} onGone={(s) => setInfo({ ...info, state: s })} />
        ) : step === "review" ? (
          <Review h1={h1} base={base} questions={questions} answers={answers} onGo={(n) => { setCur(n); setStep("quiz"); }} onDone={() => { setStep("done"); setInfo({...info,state:"completed"}); }} onLost={sessionLost} />
        ) : (
          <DoneCard h1={h1} />
        )}
      </main>
      <footer className="px-4 py-6 text-center text-xs text-mute">
        <p className="inline-flex items-center gap-1.5"><ShieldCheck size={14} aria-hidden /> Inventários de autopercepção · Aquisição de Talentos</p>
      </footer>
    </div>
  );
}

function StateCard({ h1, icon, title, text }: { h1: React.RefObject<HTMLHeadingElement>; icon: React.ReactNode; title: string; text: string }) {
  return (
    <section className="card p-8 text-center rise" aria-labelledby="t">
      <div className="mx-auto grid place-items-center size-14 rounded-full bg-paper mb-4" aria-hidden>{icon}</div>
      <h1 id="t" ref={h1} tabIndex={-1} className="text-2xl font-extrabold outline-none">{title}</h1>
      <p className="mt-3 text-mute max-w-md mx-auto">{text}</p>
    </section>
  );
}

function Stepper({ step }: { step: 1 | 2 | 3 | 4 }) {
  const labels = ["Identificação", "Questionário", "Revisão", "Conclusão"];
  return (
    <ol className="flex items-center gap-2 mb-5 text-xs font-semibold" aria-label="Etapas">
      {labels.map((l, i) => (
        <li key={l} className="flex items-center gap-2 flex-1" aria-current={i + 1 === step ? "step" : undefined}>
          <span className={`grid place-items-center size-6 rounded-full border text-[11px] ${i + 1 < step ? "bg-brand text-white border-brand" : i + 1 === step ? "bg-lime border-ink text-ink" : "bg-white border-line text-mute"}`}>{i + 1 < step ? "✓" : i + 1}</span>
          <span className={`hidden sm:inline ${i + 1 === step ? "text-ink" : "text-mute"}`}>{l}</span>
          {i < 3 && <span className="h-px flex-1 bg-line" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

function Identification({ h1, info, base, notice, onStarted }: { h1: React.RefObject<HTMLHeadingElement>; info: Info; base: string; notice: string; onStarted: () => void }) {
  const [email, setEmail] = useState("");
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState(notice);
  const [busy, setBusy] = useState(false);
  const first = (info.participantName ?? "").split(" ")[0];
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await api.post(`${base}/start`, { email, acceptPrivacy: ok }); await onStarted(); }
    catch (e) { setErr(e instanceof ApiError && e.status === 403 ? "O e-mail informado não confere com o cadastrado. Use o mesmo e-mail em que você recebeu o convite." : errMsg(e)); }
    finally { setBusy(false); }
  }
  return (
    <>
      <Stepper step={1} />
      <section className="card p-6 sm:p-8 rise" aria-labelledby="t">
        <Strap>Etapa 1 de 4</Strap>
        <h1 id="t" ref={h1} tabIndex={-1} className="text-3xl font-extrabold mt-1 outline-none">Olá, {first}!</h1>
        <p className="mt-2">Você foi convidado(a) a preencher a <b>Avaliação comportamental</b> para a oportunidade de <b>{info.job}</b>.</p>
        <p className="mt-1 text-sm text-mute">Prazo para conclusão: <b className="text-ink">{fmtDateTime(info.expiresAt)}</b> (horário de Manaus). São {info.totalQuestions} questões.</p>

        <h2 className="mt-6 font-extrabold">Orientações</h2>
        <ul className="mt-2 space-y-1.5 text-sm list-disc pl-5">{GUIDELINES.map((g) => <li key={g}>{g}</li>)}</ul>

        <h2 className="mt-6 font-extrabold">Aviso de privacidade</h2>
        <div className="mt-2 rounded-xl border border-line bg-paper p-4 text-sm space-y-2 max-h-52 overflow-y-auto" tabIndex={0} role="region" aria-label="Aviso de privacidade">
          {PRIVACY_NOTICE.map((p) => <p key={p}>{p}</p>)}
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="label">Confirme o e-mail em que você recebeu o convite</label>
            <input id="email" type="email" className="input" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby="email-h" required />
            <p id="email-h" className="hint mt-1">Esta confirmação não substitui uma senha. Mantenha o seu link em sigilo.</p>
          </div>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 size-4 accent-ink" checked={ok} onChange={(e) => setOk(e.target.checked)} /> Li o aviso de privacidade e estou ciente.</label>
          {err && <p role="alert" className="err !text-sm">{err}</p>}
          <button className="btn btn-primary !px-6 !min-h-12 w-full sm:w-auto" disabled={busy || !ok || !email}>{busy ? "Verificando…" : info.resuming ? "Continuar avaliação" : "Iniciar avaliação"} <ArrowRight size={18} /></button>
        </form>
      </section>
    </>
  );
}

function ScaleQuestion({ q, value, onPick }: { q: Question; value: number | undefined; onPick: (v: number) => void }) {
  const vals = q.scale;
  const narrow = useNarrow();
  // Agrupa posições que compartilham o mesmo descritor (como as células mescladas da planilha).
  const groups = useMemo(() => {
    if (q.kind !== "bipolar" || !q.poles || !q.shared) return vals.map((v) => ({ label: q.labels?.[String(v)] ?? String(v), span: 1 }));
    const out: { label: string; span: number }[] = [];
    vals.forEach((v, i) => {
      const side = q.shared![String(v)];
      const label = side ? (side === "low" ? q.poles!.low : q.poles!.high) : i === 0 ? q.poles!.lowExtreme : q.poles!.highExtreme;
      const prev = out[out.length - 1];
      if (side && prev && prev.label === label) prev.span++; else out.push({ label, span: 1 });
    });
    return out;
  }, [q, vals]);
  const labelAt = (i: number) => { let acc = 0; for (const g of groups) { acc += g.span; if (i < acc) return g.label; } return ""; };
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = value === undefined ? -1 : vals.indexOf(value);
  const focusAt = (i: number) => requestAnimationFrame(() => refs.current[i]?.focus());
  const pickAt = (i: number) => { onPick(vals[i]); focusAt(i); };
  const move = (to: number) => pickAt((to + vals.length) % vals.length);
  const name = q.kind === "bipolar" && q.poles ? `entre ${q.poles.lowExtreme} e ${q.poles.highExtreme}` : q.prompt ?? "";

  // Teclas 1 a 6 funcionam em qualquer ponto da tela (fora de campos de texto).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (/^[1-9]$/.test(e.key) && Number(e.key) <= vals.length) pickAt(Number(e.key) - 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const Radio = ({ i }: { i: number }) => {
    const sel = value === vals[i];
    return (
      <button type="button" role="radio" aria-checked={sel} tabIndex={sel || (idx < 0 && i === 0) ? 0 : -1} ref={(el) => (refs.current[i] = el)}
        aria-label={`Posição ${i + 1} de ${vals.length}: ${labelAt(i)}`} onClick={() => onPick(vals[i])}
        className={`grid place-items-center size-11 sm:size-12 shrink-0 rounded-full border-2 transition-all duration-150 ${sel ? "bg-brand border-brand text-white scale-105 ring-4 ring-lime" : "bg-white border-ink/70 hover:bg-paper hover:scale-105"}`}>
        <span className="text-sm font-bold" aria-hidden>{sel ? "✓" : i + 1}</span>
      </button>
    );
  };

  const onGroupKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move((idx < 0 ? -1 : idx) + 1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move((idx < 0 ? 0 : idx) - 1); }
  };

  if (narrow) {
    let start = 0;
    return (
      <div role="radiogroup" aria-label={`Questão ${q.n}, ${name}`} onKeyDown={onGroupKey} className="space-y-2">
        {groups.map((g, gi) => {
          const from = start; start += g.span;
          return (
            <div key={gi} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-paper/60 px-3 py-2">
              <span className="text-[15px] font-semibold leading-tight">{g.label}</span>
              <span className="flex gap-1.5">{Array.from({ length: g.span }, (_, k) => <Radio key={from + k} i={from + k} />)}</span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div role="radiogroup" aria-label={`Questão ${q.n}, ${name}`} onKeyDown={onGroupKey}>
      <div className="grid gap-x-1" style={{ gridTemplateColumns: `repeat(${vals.length}, minmax(0, 1fr))` }}>
        {vals.map((v, i) => <div key={v} className="flex justify-center py-2"><Radio i={i} /></div>)}
      </div>
      <div className="grid gap-x-1 mt-1 text-center text-sm font-semibold leading-tight" style={{ gridTemplateColumns: `repeat(${vals.length}, minmax(0, 1fr))` }} aria-hidden>
        {groups.map((g, i) => <div key={i} style={{ gridColumn: `span ${g.span}` }} className="px-1">{g.label}</div>)}
      </div>
    </div>
  );
}

function Quiz({ h1, base, questions, answers, setAnswers, cur, setCur, onReview, onLost, onGone }: {
  h1: React.RefObject<HTMLHeadingElement>; base: string; questions: Question[]; answers: Record<number, number>;
  setAnswers: React.Dispatch<React.SetStateAction<Record<number, number>>>; cur: number; setCur: (n: number) => void;
  onReview: () => void; onLost: () => void; onGone: (s: "expired" | "revoked") => void;
}) {
  const q = questions[cur - 1];
  const total = questions.length;
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState("");
  const answered = Object.keys(answers).length;

  async function pick(v: number) {
    const prev = answers[q.n];
    setAnswers((a) => ({ ...a, [q.n]: v })); setSaving(true); setSaveErr("");
    try { await api.put(`${base}/answers/${q.n}`, { value: v }); }
    catch (e) {
      if (e instanceof ApiError && e.status === 401) return onLost();
      if (e instanceof ApiError && (e.status === 410)) return onGone(e.data?.state === "revoked" ? "revoked" : "expired");
      setAnswers((a) => { const c = { ...a }; if (prev === undefined) delete c[q.n]; else c[q.n] = prev; return c; });
      setSaveErr("Não foi possível salvar esta resposta. Verifique sua conexão e selecione novamente.");
    } finally { setSaving(false); }
  }

  const next = () => { if (cur < total) setCur(cur + 1); else onReview(); };
  const pct = Math.round(((cur - 1) / total) * 100);

  return (
    <>
      <Stepper step={2} />
      <section className="card p-5 sm:p-8 rise" aria-labelledby="t" key={q.n}>
        <div className="flex items-center justify-between text-sm font-semibold">
          <span>Questão {cur} de {total}</span>
          <span className="text-mute" aria-live="polite">{saving ? "Salvando…" : saveErr ? "" : q.n in answers ? "Resposta salva" : " "}</span>
        </div>
        <div className="mt-2 h-2.5 rounded-full bg-paper overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} aria-label={`${answered} de ${total} questões respondidas`}>
          <div className="h-full bg-brand transition-[width] duration-300" style={{ width: `${Math.max(pct, 2)}%` }} />
        </div>

        {q.section && <p className="mt-6 sm:mt-8 text-center strap text-mute">{q.section}</p>}
        <h1 id="t" ref={h1} tabIndex={-1} className="mt-2 text-xl sm:text-2xl font-extrabold text-center outline-none">
          {q.kind === "bipolar" && q.poles ? <>Como você se descreve, entre <span className="whitespace-nowrap">“{q.poles.low}”</span> e <span className="whitespace-nowrap">“{q.poles.high}”</span>?</> : q.prompt}
        </h1>
        <p className="text-center text-sm text-mute mt-1">{q.kind === "bipolar" ? "Escolha a posição que melhor representa como você costuma ser." : "Indique o quanto você concorda com a afirmação."}</p>

        <div className="mt-6 sm:mt-8"><ScaleQuestion q={q} value={answers[q.n]} onPick={pick} /></div>
        {saveErr && <p role="alert" className="err !text-sm text-center mt-4">{saveErr}</p>}

        <div className="mt-8 flex items-center justify-between gap-3">
          <button className="btn btn-ghost" disabled={cur === 1} onClick={() => setCur(cur - 1)}><ArrowLeft size={16} /> Voltar</button>
          <button className="btn btn-primary !px-6" disabled={!(q.n in answers) || saving} onClick={next}>{cur === total ? "Revisar respostas" : "Continuar"} <ArrowRight size={16} /></button>
        </div>
        <p className="hidden sm:block text-center hint mt-4">Teclado: use as teclas 1 a {q.scale.length} ou as setas para escolher e Enter em “Continuar”.</p>
      </section>
    </>
  );
}

function Review({ h1, base, questions, answers, onGo, onDone, onLost }: {
  h1: React.RefObject<HTMLHeadingElement>; base: string; questions: Question[]; answers: Record<number, number>;
  onGo: (n: number) => void; onDone: () => void; onLost: () => void;
}) {
  const done = Object.keys(answers).length;
  const pending = questions.length - done;
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function finish() {
    setBusy(true); setErr("");
    try { await api.post(`${base}/finish`); setConfirm(false); onDone(); }
    catch (e) {
      setConfirm(false);
      if (e instanceof ApiError && e.status === 401) return onLost();
      if (e instanceof ApiError && e.status === 409) return onDone();
      setErr(errMsg(e));
    } finally { setBusy(false); }
  }
  return (
    <>
      <Stepper step={3} />
      <section className="card p-6 sm:p-8 rise" aria-labelledby="t">
        <Strap>Etapa 3 de 4</Strap>
        <h1 id="t" ref={h1} tabIndex={-1} className="text-2xl sm:text-3xl font-extrabold mt-1 outline-none">Revise suas respostas</h1>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-paper p-4"><p className="text-3xl font-extrabold font-display">{done}</p><p className="text-sm font-semibold">respondidas</p></div>
          <div className={`rounded-xl p-4 ${pending ? "bg-[#fff3df]" : "bg-paper"}`}><p className="text-3xl font-extrabold font-display">{pending}</p><p className="text-sm font-semibold">pendentes</p></div>
        </div>
        <p className="mt-4 text-sm text-mute">Toque em uma questão para voltar e ajustar a resposta. {pending > 0 ? "O envio fica liberado quando todas estiverem respondidas." : "Tudo respondido. Você pode enviar."}</p>
        <ol className="mt-4 grid grid-cols-8 sm:grid-cols-10 gap-2" aria-label="Questões">
          {questions.map((q) => {
            const a = q.n in answers;
            return (
              <li key={q.n}><button onClick={() => onGo(q.n)} aria-label={`Questão ${q.n}, ${a ? "respondida" : "pendente"}`}
                className={`w-full aspect-square rounded-lg border-2 text-sm font-bold transition-colors ${a ? "bg-brand text-white border-brand" : "bg-lime border-ink text-ink"}`}>{q.n}</button></li>
            );
          })}
        </ol>
        <div className="mt-2 text-xs text-mute flex gap-4"><span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-brand" aria-hidden /> respondida</span><span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-lime border border-ink" aria-hidden /> pendente</span></div>
        {err && <p role="alert" className="err !text-sm mt-4">{err}</p>}
        <div className="mt-8 flex items-center justify-between gap-3">
          <button className="btn btn-ghost" onClick={() => onGo(questions[questions.length - 1].n)}><ArrowLeft size={16} /> Voltar</button>
          <button className="btn btn-primary !px-6" disabled={pending > 0 || busy} onClick={() => setConfirm(true)}>Enviar avaliação</button>
        </div>
      </section>
      {confirm && <ConfirmDialog title="Enviar avaliação?" confirmLabel="Sim, enviar definitivamente" busy={busy} onClose={() => setConfirm(false)} onConfirm={finish}
        body={<>Depois do envio <b>não será possível alterar</b> as respostas nem refazer a avaliação por este link.</>} />}
    </>
  );
}

function DoneCard({ h1 }: { h1: React.RefObject<HTMLHeadingElement> }) {
  return (
    <>
      <Stepper step={4} />
      <section className="card p-8 text-center rise" aria-labelledby="t">
        <div className="mx-auto grid place-items-center size-16 rounded-full bg-lime mb-4" aria-hidden><CheckCircle2 size={34} /></div>
        <h1 id="t" ref={h1} tabIndex={-1} className="text-3xl font-extrabold outline-none">Avaliação concluída!</h1>
        <p className="mt-3 max-w-md mx-auto">Suas respostas foram registradas com sucesso. A equipe de Gestão de Talentos dará continuidade às próximas etapas do processo.</p>
      </section>
    </>
  );
}

function CompletedCard({ h1, info, base }: { h1: React.RefObject<HTMLHeadingElement>; info: Info; base: string }) {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function get(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await api.post(`${base}/start`, { email }); await download(`${base}/report.pdf`, "Meu-resumo.pdf"); }
    catch (e) { setErr(e instanceof ApiError && e.status === 403 ? "O e-mail informado não confere com o cadastrado." : errMsg(e)); }
    finally { setBusy(false); }
  }
  return (
    <section className="card p-8 text-center rise" aria-labelledby="t">
      <div className="mx-auto grid place-items-center size-16 rounded-full bg-lime mb-4" aria-hidden><CheckCircle2 size={34} /></div>
      <h1 id="t" ref={h1} tabIndex={-1} className="text-3xl font-extrabold outline-none">Avaliação concluída!</h1>
      <p className="mt-3 max-w-md mx-auto">Suas respostas foram registradas com sucesso. A equipe de Gestão de Talentos dará continuidade às próximas etapas do processo.</p>
      {info.feedbackReleased && (
        <form onSubmit={get} className="mt-8 max-w-sm mx-auto text-left space-y-3 border-t border-line pt-6" noValidate>
          <h2 className="font-extrabold">Seu resumo está disponível</h2>
          <p className="text-sm text-mute">A equipe de Gestão de Talentos liberou o resumo do seu resultado. Confirme seu e-mail para baixar.</p>
          <label htmlFor="e2" className="label">E-mail cadastrado</label>
          <input id="e2" type="email" className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          {err && <p role="alert" className="err !text-sm">{err}</p>}
          <button className="btn btn-primary w-full" disabled={busy || !email}><Download size={16} /> {busy ? "Gerando…" : "Baixar resumo em PDF"}</button>
        </form>
      )}
    </section>
  );
}
