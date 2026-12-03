import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Archive, BarChart3, CalendarClock, Copy, FileDown, Link2, RefreshCw, Send, Ban, Repeat, UserX, Eye, EyeOff } from "lucide-react";
import { api, download, errMsg } from "../lib/api";
import { ConfirmDialog, Modal, ProgressBar, Spinner, StatusBadge, useToast } from "../components/ui";
import { DeadlinePicker, defaultDeadline, deadlinePayload, fmtFull, isOpen, type DeadlineValue } from "./shared";
import { ShareView } from "./ShareView";
import { STATUS_LABEL, type ApplicationRow } from "../../shared/types";

interface Detail { application: ApplicationRow; history: ApplicationRow[]; events: { at: string; actorType: string; actor: string | null; action: string }[] }
interface Share { name: string; job: string; expiresAt: string; link: string; message: string }

const ACTION_LABEL: Record<string, string> = {
  application_created: "Avaliação criada", application_reapplied: "Reaplicação criada", assessment_started: "Participante iniciou",
  assessment_resumed: "Participante retomou", assessment_completed: "Participante concluiu", email_confirmation_failed: "Falha na confirmação de e-mail",
  deadline_extended: "Prazo prorrogado", access_revoked: "Acesso revogado", link_regenerated: "Novo link gerado", link_viewed: "Link consultado pelo RH",
  result_viewed: "Resultado consultado", report_exported: "Relatório exportado", hr_notes_updated: "Observações do RH atualizadas",
  feedback_released: "Devolutiva liberada ao participante", feedback_withdrawn: "Liberação da devolutiva retirada", archived: "Arquivada", unarchived: "Desarquivada",
  participant_anonymized: "Participante anonimizado", participant_report_downloaded: "Participante baixou o resumo",
};

export function DetailsDrawer({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const nav = useNavigate();
  const [d, setD] = useState<Detail | null>(null);
  const [share, setShare] = useState<Share | null>(null);
  const [panel, setPanel] = useState<null | "extend" | "revoke" | "newlink" | "reapply" | "anonymize">(null);
  const [deadline, setDeadline] = useState<DeadlineValue>({ preset: "7d", at: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get<Detail>(`/api/admin/applications/${id}`).then(setD).catch((e) => toast("error", errMsg(e))), [id, toast]);
  useEffect(() => { load(); api.get<{ defaultDeadlineHours: number }>("/api/admin/settings").then((s) => setDeadline(defaultDeadline(s.defaultDeadlineHours))).catch(() => {}); }, [load]);

  const run = async (fn: () => Promise<void>, okMsg?: string) => {
    setBusy(true);
    try { await fn(); if (okMsg) toast("ok", okMsg); await load(); onChanged(); } catch (e) { toast("error", errMsg(e)); } finally { setBusy(false); }
  };

  const showLink = (path: "link" | "new-link") => run(async () => {
    const r = path === "link" ? await api.get<any>(`/api/admin/applications/${id}/link`) : await api.post<any>(`/api/admin/applications/${id}/new-link`);
    const a = d!.application;
    setShare({ name: a.participantName, job: a.job, expiresAt: r.expiresAt ?? r.application?.expiresAt ?? a.expiresAt, link: r.link, message: r.message });
    setPanel(null);
  });

  if (!d) return <Modal side title="Detalhes da avaliação" onClose={onClose}><Spinner /></Modal>;
  const a = d.application;
  const open = isOpen(a);
  const done = a.storedStatus === "concluida";

  return (
    <>
      <Modal side title="Detalhes da avaliação" onClose={onClose}>
        <div className="space-y-6">
          <section>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-extrabold leading-tight">{a.participantName}</h3>
                <p className="text-sm text-mute break-all">{a.participantEmail}</p>
              </div>
              <StatusBadge status={a.status} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <Item k="Vaga ou processo" v={a.job} /><Item k="Unidade" v={a.unit} />
              <Item k="Matrícula" v={a.registration} /><Item k="Cargo atual" v={a.currentRole} />
              <Item k="Telefone" v={a.phone} /><Item k="Criada em" v={fmtFull(a.createdAt)} />
              <Item k="Prazo" v={fmtFull(a.expiresAt)} /><Item k="Concluída em" v={fmtFull(a.completedAt)} />
              <Item k="Instrumentos" v={a.instruments.map((i) => `${i.shortName} v${i.version}`).join(", ")} />
            </dl>
            <div className="mt-4"><div className="hint mb-1">Preenchimento ({a.answeredCount} de {a.totalCount} questões)</div><ProgressBar value={a.progress} label="Preenchimento" /></div>
            {a.internalNotes && <p className="mt-3 rounded-lg bg-paper p-3 text-sm"><b>Observações internas:</b> {a.internalNotes}</p>}
            {a.previousApplicationId && <p className="mt-2 hint">Reaplicação de uma avaliação anterior (histórico preservado).</p>}
          </section>

          <section aria-label="Ações">
            <h3 className="strap text-brand mb-2">Ações</h3>
            <div className="flex flex-wrap gap-2">
              {open && <button className="btn btn-primary" onClick={() => showLink("link")} disabled={busy}><Link2 size={16} /> Copiar link</button>}
              {open && <button className="btn btn-ghost" onClick={() => showLink("link")} disabled={busy}><Copy size={16} /> Copiar mensagem</button>}
              {open && <button className="btn btn-ghost" onClick={() => setPanel("extend")}><CalendarClock size={16} /> Prorrogar prazo</button>}
              {a.storedStatus !== "concluida" && <button className="btn btn-ghost" onClick={() => setPanel("newlink")}><RefreshCw size={16} /> Gerar novo link</button>}
              {open && <button className="btn btn-danger" onClick={() => setPanel("revoke")}><Ban size={16} /> Revogar acesso</button>}
              {done && <button className="btn btn-primary" onClick={() => nav(`/admin/avaliacoes/${a.id}/resultado`)}><BarChart3 size={16} /> Consultar resultado</button>}
              {done && <button className="btn btn-ghost" onClick={() => run(() => download(`/api/admin/applications/${a.id}/report.pdf`, "Relatorio-RH.pdf"))}><FileDown size={16} /> Relatório técnico (RH)</button>}
              {done && <button className="btn btn-ghost" onClick={() => run(() => download(`/api/admin/applications/${a.id}/report-participante.pdf`, "Resumo-participante.pdf"))}><FileDown size={16} /> Resumo do participante</button>}
              {done && (a.feedbackReleasedAt
                ? <button className="btn btn-ghost" onClick={() => run(async () => { await api.post(`/api/admin/applications/${a.id}/release-feedback`, { release: false }); }, "Liberação retirada.")}><EyeOff size={16} /> Retirar devolutiva</button>
                : <button className="btn btn-ghost" onClick={() => run(async () => { await api.post(`/api/admin/applications/${a.id}/release-feedback`, { release: true }); }, "Devolutiva liberada ao participante.")}><Send size={16} /> Liberar devolutiva</button>)}
              <button className="btn btn-ghost" onClick={() => { setPanel("reapply"); }}><Repeat size={16} /> Criar nova aplicação</button>
              {a.archivedAt
                ? <button className="btn btn-ghost" onClick={() => run(async () => { await api.post(`/api/admin/applications/${a.id}/unarchive`); }, "Registro desarquivado.")}><Archive size={16} /> Desarquivar</button>
                : <button className="btn btn-ghost" onClick={() => run(async () => { await api.post(`/api/admin/applications/${a.id}/archive`); onClose(); }, "Registro arquivado.")}><Archive size={16} /> Arquivar registro</button>}
              {!open && !a.anonymized && <button className="btn btn-danger" onClick={() => setPanel("anonymize")}><UserX size={16} /> Anonimizar</button>}
            </div>
            {done && <p className="hint mt-2 flex items-center gap-1">{a.feedbackReleasedAt ? <><Eye size={14} /> Devolutiva liberada em {fmtFull(a.feedbackReleasedAt)}. O participante pode baixar o resumo pelo próprio link.</> : <><EyeOff size={14} /> O participante só acessa o resumo depois da liberação pelo RH.</>}</p>}
          </section>

          {d.history.length > 0 && (
            <section>
              <h3 className="strap text-brand mb-2">Outras avaliações do participante</h3>
              <ul className="divide-y divide-line rounded-xl border border-line text-sm">
                {d.history.map((h) => <li key={h.id} className="flex items-center justify-between gap-2 px-3 py-2"><span>{h.job}<span className="hint block">{fmtFull(h.createdAt)}</span></span><StatusBadge status={h.status} /></li>)}
              </ul>
            </section>
          )}

          <section>
            <h3 className="strap text-brand mb-2">Histórico de eventos</h3>
            <ol className="space-y-1.5 text-sm">
              {d.events.map((e, i) => <li key={i} className="flex justify-between gap-3"><span>{ACTION_LABEL[e.action] ?? e.action}</span><span className="hint whitespace-nowrap">{fmtFull(e.at)}</span></li>)}
              {!d.events.length && <li className="hint">Sem eventos.</li>}
            </ol>
          </section>
        </div>
      </Modal>

      {share && <Modal title="Compartilhar avaliação" onClose={() => setShare(null)} wide><ShareView {...share} /></Modal>}

      {panel === "extend" && (
        <Modal title="Prorrogar prazo" onClose={() => setPanel(null)}>
          <div className="space-y-4">
            <p className="text-sm">Prazo atual: <b>{fmtFull(a.expiresAt)}</b>. A prorrogação também reativa um link já vencido.</p>
            <DeadlinePicker value={deadline} onChange={setDeadline} />
            <div className="flex justify-end gap-2"><button className="btn btn-ghost" onClick={() => setPanel(null)}>Cancelar</button>
              <button className="btn btn-primary" disabled={busy} onClick={() => run(async () => { await api.post(`/api/admin/applications/${a.id}/extend`, deadlinePayload(deadline)); setPanel(null); }, "Prazo atualizado.")}>Confirmar novo prazo</button></div>
          </div>
        </Modal>
      )}
      {panel === "reapply" && (
        <Modal title="Criar nova aplicação" onClose={() => setPanel(null)}>
          <div className="space-y-4">
            <p className="text-sm">Será criado um <b>novo registro</b> para {a.participantName}, com novo link. O histórico anterior é preservado.</p>
            <DeadlinePicker value={deadline} onChange={setDeadline} />
            <div className="flex justify-end gap-2"><button className="btn btn-ghost" onClick={() => setPanel(null)}>Cancelar</button>
              <button className="btn btn-primary" disabled={busy} onClick={() => run(async () => {
                const r = await api.post<any>(`/api/admin/applications/${a.id}/reapply`, { deadline: deadlinePayload(deadline) });
                setShare({ name: r.application.participantName, job: r.application.job, expiresAt: r.application.expiresAt, link: r.link, message: r.message }); setPanel(null);
              }, "Nova aplicação criada.")}>Criar e gerar link</button></div>
          </div>
        </Modal>
      )}
      {panel === "revoke" && <ConfirmDialog danger title="Revogar acesso" confirmLabel="Revogar acesso" busy={busy} onClose={() => setPanel(null)}
        body={<>O link atual deixará de funcionar e a avaliação ficará <b>{STATUS_LABEL.cancelada}</b>. As respostas já salvas são mantidas. Você poderá gerar um novo link depois.</>}
        onConfirm={() => run(async () => { await api.post(`/api/admin/applications/${a.id}/revoke`); setPanel(null); }, "Acesso revogado.")} />}
      {panel === "newlink" && <ConfirmDialog title="Gerar novo link" confirmLabel="Gerar novo link" busy={busy} onClose={() => setPanel(null)}
        body={<>O link anterior será <b>invalidado imediatamente</b>. As respostas já salvas são mantidas. {a.storedStatus === "cancelada" && "A avaliação voltará a ficar ativa."} {a.status === "expirada" && <b>O prazo já venceu: prorrogue o prazo para que o novo link funcione.</b>}</>}
        onConfirm={() => showLink("new-link")} />}
      {panel === "anonymize" && <ConfirmDialog danger title="Anonimizar participante" confirmLabel="Anonimizar definitivamente" busy={busy} onClose={() => setPanel(null)}
        body={<>Nome, e-mail, matrícula, cargo, telefone e observações serão <b>removidos de forma irreversível</b>. As pontuações permanecem, sem identificação. Esta ação vale para todas as avaliações deste participante.</>}
        onConfirm={() => run(async () => { await api.post(`/api/admin/applications/${a.id}/anonymize`, { confirm: true }); setPanel(null); }, "Participante anonimizado.")} />}
    </>
  );
}

function Item({ k, v }: { k: string; v?: string | null }) {
  return <div><dt className="hint">{k}</dt><dd className="font-semibold break-words">{v || "n/i"}</dd></div>;
}
