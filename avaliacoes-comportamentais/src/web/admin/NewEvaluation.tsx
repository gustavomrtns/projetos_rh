import { useEffect, useState } from "react";
import { api, ApiError, errMsg } from "../lib/api";
import { Field, Modal, useToast } from "../components/ui";
import { DeadlinePicker, defaultDeadline, deadlinePayload, useSuggestions, type DeadlineValue } from "./shared";
import { ShareView } from "./ShareView";
import type { ApplicationRow } from "../../shared/types";

interface InstrumentInfo { code: string; name: string; shortName: string; status: string; itemCount: number }
interface Created { application: ApplicationRow; link: string; message: string }

export function NewEvaluationModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const toast = useToast();
  const sug = useSuggestions();
  const [f, setF] = useState({ fullName: "", email: "", job: "", registration: "", unit: "", currentRole: "", phone: "", internalNotes: "" });
  const [deadline, setDeadline] = useState<DeadlineValue>({ preset: "7d", at: "" });
  const [instruments, setInstruments] = useState<InstrumentInfo[]>([]);
  const [chosen, setChosen] = useState<string[]>(["disc", "sabotadores"]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    api.get<{ defaultDeadlineHours: number }>("/api/admin/settings").then((s) => setDeadline(defaultDeadline(s.defaultDeadlineHours))).catch(() => {});
    api.get<{ instruments: InstrumentInfo[] }>("/api/admin/instruments").then((r) => setInstruments(r.instruments)).catch(() => {});
  }, []);

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErrors({});
    try {
      const r = await api.post<Created>("/api/admin/applications", { ...f, deadline: deadlinePayload(deadline), instruments: chosen });
      setCreated(r); onCreated();
    } catch (err) {
      if (err instanceof ApiError && err.data?.errors) setErrors(err.data.errors);
      else toast("error", errMsg(err));
    } finally { setBusy(false); }
  }

  if (created) {
    return (
      <Modal title="Avaliação criada" onClose={onClose} wide>
        <div className="space-y-4">
          <p className="text-sm">Compartilhe o link abaixo com o participante. A avaliação já aparece como <b>Pendente</b> na lista.</p>
          <ShareView name={created.application.participantName} job={created.application.job} expiresAt={created.application.expiresAt} link={created.link} message={created.message} />
          <div className="flex justify-end pt-2"><button className="btn btn-primary" onClick={onClose}>Concluir</button></div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Nova avaliação" onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Nome completo" required error={errors.fullName}>{(id, d) => <input id={id} aria-describedby={d} className="input" value={f.fullName} onChange={set("fullName")} autoComplete="off" autoFocus />}</Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="E-mail" required error={errors.email}>{(id, d) => <input id={id} aria-describedby={d} type="email" className="input" value={f.email} onChange={set("email")} autoComplete="off" />}</Field>
          <Field label="Vaga ou processo seletivo" required error={errors.job}>{(id, d) => <><input id={id} aria-describedby={d} list="dl-jobs" className="input" value={f.job} onChange={set("job")} autoComplete="off" /><datalist id="dl-jobs">{sug.jobs.map((j) => <option key={j} value={j} />)}</datalist></>}</Field>
        </div>
        <DeadlinePicker value={deadline} onChange={setDeadline} error={errors.deadline} />
        <fieldset>
          <legend className="label">Instrumentos</legend>
          <div className="flex flex-wrap gap-3">
            {instruments.map((i) => {
              return (
                <label key={i.code} className="flex items-start gap-2 rounded-xl border border-line px-3 py-2 text-sm cursor-pointer">
                  <input type="checkbox" className="mt-1 accent-ink" checked={chosen.includes(i.code)}
                    onChange={(e) => setChosen((c) => (e.target.checked ? [...c, i.code] : c.filter((x) => x !== i.code)))} />
                  <span><b>{i.name}</b><span className="block hint">{i.itemCount} questões</span></span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <button type="button" className="text-sm font-semibold underline underline-offset-4" onClick={() => setMore((m) => !m)} aria-expanded={more}>
          {more ? "Ocultar campos opcionais" : "Campos opcionais (matrícula, unidade, cargo atual, telefone, observações)"}
        </button>
        {more && (
          <div className="grid sm:grid-cols-2 gap-4 rise">
            <Field label="Matrícula">{(id) => <input id={id} className="input" value={f.registration} onChange={set("registration")} />}</Field>
            <Field label="Unidade">{(id) => <><input id={id} list="dl-units" className="input" value={f.unit} onChange={set("unit")} /><datalist id="dl-units">{sug.units.map((j) => <option key={j} value={j} />)}</datalist></>}</Field>
            <Field label="Cargo atual">{(id) => <><input id={id} list="dl-roles" className="input" value={f.currentRole} onChange={set("currentRole")} /><datalist id="dl-roles">{sug.roles.map((j) => <option key={j} value={j} />)}</datalist></>}</Field>
            <Field label="Telefone">{(id) => <input id={id} type="tel" className="input" value={f.phone} onChange={set("phone")} />}</Field>
            <div className="sm:col-span-2"><Field label="Observações internas" hint="Visíveis apenas ao RH. Não aparecem para o participante.">{(id, d) => <textarea id={id} aria-describedby={d} rows={3} className="input" value={f.internalNotes} onChange={set("internalNotes")} />}</Field></div>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? "Criando…" : "Criar avaliação e gerar link"}</button>
        </div>
      </form>
    </Modal>
  );
}
