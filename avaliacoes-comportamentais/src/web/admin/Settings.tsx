import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { api, errMsg } from "../lib/api";
import { Field, useToast } from "../components/ui";
import { fmtFull, useMe } from "./shared";

interface Inst { code: string; name: string; shortName: string; version: string; status: string; itemCount: number; factorCount: number; source: { authorization: string; reviewStatus: string } }
interface Ev { id: number; at: string; actorType: string; actor: string | null; action: string; entityType: string | null }

export default function Settings() {
  const me = useMe();
  const toast = useToast();
  const [s, setS] = useState({ defaultDeadlineHours: 168, retentionMonths: 24 });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [insts, setInsts] = useState<Inst[]>([]);
  const [events, setEvents] = useState<Ev[]>([]);
  const [ret, setRet] = useState<{ months: number; candidates: { id: string; name: string; job: string; createdAt: string }[] } | null>(null);

  useEffect(() => {
    api.get<typeof s>("/api/admin/settings").then(setS).catch(() => {});
    api.get<{ instruments: Inst[] }>("/api/admin/instruments").then((r) => setInsts(r.instruments)).catch(() => {});
    api.get<{ events: Ev[] }>("/api/admin/audit?limit=30").then((r) => setEvents(r.events)).catch(() => {});
    api.get<any>("/api/admin/retention").then(setRet).catch(() => {});
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setErrors({});
    try { await api.put("/api/admin/settings", s); toast("ok", "Configurações salvas."); }
    catch (err: any) { if (err.data?.errors) setErrors(err.data.errors); else toast("error", errMsg(err)); }
  }


  return (
    <div className="space-y-6 max-w-5xl">
      <div><p className="strap text-brand">Configurações</p><h1 className="text-3xl font-extrabold mt-1">Parâmetros e governança</h1></div>

      <form onSubmit={save} className="card p-6 space-y-4">
        <h2 className="text-lg font-extrabold">Prazos e retenção</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Prazo padrão de preenchimento (horas)" error={errors.defaultDeadlineHours} hint={`Hoje: ${s.defaultDeadlineHours} h (${(s.defaultDeadlineHours / 24).toFixed(1).replace(".", ",")} dias). O padrão é 7 dias (168 h).`}>
            {(id, d) => <input id={id} aria-describedby={d} type="number" min={1} max={2160} className="input" value={s.defaultDeadlineHours} onChange={(e) => setS({ ...s, defaultDeadlineHours: Number(e.target.value) })} />}
          </Field>
          <Field label="Retenção dos registros (meses)" error={errors.retentionMonths} hint="Prazo após o qual avaliações concluídas ou canceladas passam a constar na lista de retenção.">
            {(id, d) => <input id={id} aria-describedby={d} type="number" min={1} max={120} className="input" value={s.retentionMonths} onChange={(e) => setS({ ...s, retentionMonths: Number(e.target.value) })} />}
          </Field>
        </div>
        <button className="btn btn-primary"><Save size={16} /> Salvar</button>
      </form>

      <section className="card p-6" aria-labelledby="h-inst">
        <h2 id="h-inst" className="text-lg font-extrabold mb-3">Instrumentos</h2>
        <div className="overflow-x-auto"><table className="w-full text-sm min-w-[560px]">
          <thead className="text-left text-xs uppercase text-mute"><tr><th className="py-2 pr-3">Instrumento</th><th className="pr-3">Versão</th><th className="pr-3">Itens</th><th>Situação</th></tr></thead>
          <tbody className="divide-y divide-line">{insts.map((i) => (
            <tr key={i.code}><td className="py-2 pr-3 font-semibold">{i.name}</td><td className="pr-3">{i.version}</td><td className="pr-3">{i.itemCount}</td>
              <td>{i.status === "active" ? "Ativo" : "Inativo"}</td></tr>))}</tbody>
        </table></div>
      </section>

      <section className="card p-6" aria-labelledby="h-ret">
        <h2 id="h-ret" className="text-lg font-extrabold mb-1">Retenção</h2>
        <p className="hint mb-3">Avaliações concluídas ou canceladas com mais de {ret?.months ?? s.retentionMonths} meses. A anonimização é manual e controlada (abra a avaliação e use “Anonimizar”).</p>
        {ret?.candidates.length ? <ul className="divide-y divide-line text-sm">{ret.candidates.map((c) => <li key={c.id} className="py-2 flex justify-between"><span>{c.name} <span className="hint">· {c.job}</span></span><span className="hint">{fmtFull(c.createdAt)}</span></li>)}</ul> : <p className="text-sm">Nenhum registro além do prazo de retenção.</p>}
      </section>

      <section className="card p-6" aria-labelledby="h-aud">
        <h2 id="h-aud" className="text-lg font-extrabold mb-3">Trilha de auditoria (30 mais recentes)</h2>
        <div className="overflow-x-auto"><table className="w-full text-sm min-w-[560px]">
          <thead className="text-left text-xs uppercase text-mute"><tr><th className="py-2 pr-3">Quando</th><th className="pr-3">Quem</th><th>Ação</th></tr></thead>
          <tbody className="divide-y divide-line">{events.map((e) => <tr key={e.id}><td className="py-1.5 pr-3 whitespace-nowrap">{fmtFull(e.at)}</td><td className="pr-3">{e.actor ?? e.actorType}</td><td className="font-mono text-xs">{e.action}</td></tr>)}</tbody>
        </table></div>
      </section>
    </div>
  );
}
