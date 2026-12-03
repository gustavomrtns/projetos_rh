import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Search, ChevronLeft, ChevronRight, Eye, Link2, BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api, download, errMsg } from "../lib/api";
import { ProgressBar, Spinner, StatusBadge, useToast, Modal } from "../components/ui";
import { fmtFull, fmtShort, isOpen, useSuggestions } from "./shared";
import { DetailsDrawer } from "./Details";
import { ShareView } from "./ShareView";
import { STATUS_LABEL, type ApplicationRow, type EffectiveStatus } from "../../shared/types";

export function AppsTable({ limit, paginate, refreshKey, onChanged, allowExport, allowArchivedToggle }: {
  limit: number; paginate?: boolean; refreshKey: number; onChanged: () => void; allowExport?: boolean; allowArchivedToggle?: boolean;
}) {
  const toast = useToast();
  const nav = useNavigate();
  const sug = useSuggestions(refreshKey);
  const [filters, setFilters] = useState({ q: "", job: "", unit: "", status: "", from: "", to: "", archived: false });
  const [debouncedQ, setDebouncedQ] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ rows: ApplicationRow[]; total: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [share, setShare] = useState<null | { name: string; job: string; expiresAt: string; link: string; message: string }>(null);

  useEffect(() => { const t = setTimeout(() => { setDebouncedQ(filters.q); setPage(0); }, 250); return () => clearTimeout(t); }, [filters.q]);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (debouncedQ) p.set("q", debouncedQ);
    for (const k of ["job", "unit", "status", "from", "to"] as const) if (filters[k]) p.set(k, filters[k]);
    if (filters.archived) p.set("archived", "1");
    return p;
  }, [debouncedQ, filters.job, filters.unit, filters.status, filters.from, filters.to, filters.archived]);

  const load = useCallback(() => {
    setLoading(true);
    const p = new URLSearchParams(query); p.set("limit", String(limit)); p.set("offset", String(page * limit));
    api.get<{ rows: ApplicationRow[]; total: number }>(`/api/admin/applications?${p}`).then(setData).catch((e) => toast("error", errMsg(e))).finally(() => setLoading(false));
  }, [query, limit, page, toast]);
  useEffect(() => { load(); }, [load, refreshKey]);

  const set = (k: keyof typeof filters) => (e: { target: { value: string } }) => { setFilters((f) => ({ ...f, [k]: e.target.value })); setPage(0); };
  const pages = data ? Math.max(1, Math.ceil(data.total / limit)) : 1;

  async function quickLink(a: ApplicationRow) {
    try { const r = await api.get<any>(`/api/admin/applications/${a.id}/link`); setShare({ name: a.participantName, job: a.job, expiresAt: a.expiresAt, link: r.link, message: r.message }); }
    catch (e) { toast("error", errMsg(e)); }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-4" role="search">
        <div className="relative flex-1 min-w-[220px]">
          <label htmlFor="f-q" className="label">Buscar</label>
          <Search size={16} className="absolute left-3 bottom-[13px] text-mute" aria-hidden />
          <input id="f-q" className="input !pl-9" placeholder="Nome, e-mail, matrícula ou vaga" value={filters.q} onChange={set("q")} />
        </div>
        <Sel id="f-job" label="Vaga" value={filters.job} onChange={set("job")} options={sug.jobs} />
        <Sel id="f-unit" label="Unidade" value={filters.unit} onChange={set("unit")} options={sug.units} />
        <div><label htmlFor="f-status" className="label">Status</label>
          <select id="f-status" className="input" value={filters.status} onChange={set("status")}>
            <option value="">Todos</option>
            {(Object.keys(STATUS_LABEL) as EffectiveStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select></div>
        <div><label htmlFor="f-from" className="label">De</label><input id="f-from" type="date" className="input" value={filters.from} onChange={set("from")} /></div>
        <div><label htmlFor="f-to" className="label">Até</label><input id="f-to" type="date" className="input" value={filters.to} onChange={set("to")} /></div>
        {allowArchivedToggle && <label className="flex items-center gap-2 text-sm font-semibold pb-3"><input type="checkbox" className="accent-ink" checked={filters.archived} onChange={(e) => { setFilters((f) => ({ ...f, archived: e.target.checked })); setPage(0); }} /> Arquivadas</label>}
        {allowExport && <button className="btn btn-ghost" onClick={() => download(`/api/admin/export.csv?${query}`, "avaliacoes-disc.csv").catch((e) => toast("error", errMsg(e)))}><Download size={16} /> Exportar CSV</button>}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[860px]">
          <caption className="sr-only">Avaliações</caption>
          <thead className="bg-paper text-left">
            <tr>{["Participante", "Vaga ou processo", "Unidade", "Criação", "Prazo", "Status", "Preenchimento", "Ações"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold text-xs uppercase tracking-wide text-mute whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data?.rows.map((a) => (
              <tr key={a.id} className="hover:bg-paper/60 transition-colors">
                <td className="px-4 py-3"><button className="text-left font-semibold underline-offset-4 hover:underline" onClick={() => setOpen(a.id)}>{a.participantName}</button><div className="hint">{a.participantEmail}</div></td>
                <td className="px-4 py-3">{a.job}</td>
                <td className="px-4 py-3">{a.unit || <span className="text-mute">n/i</span>}</td>
                <td className="px-4 py-3 whitespace-nowrap">{fmtShort(a.createdAt)}</td>
                <td className="px-4 py-3 whitespace-nowrap" title={fmtFull(a.expiresAt)}>{fmtShort(a.expiresAt)}</td>
                <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                <td className="px-4 py-3"><ProgressBar value={a.progress} label={`Preenchimento de ${a.participantName}`} /></td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    <button className="btn btn-ghost !min-h-9 !px-2.5" onClick={() => setOpen(a.id)} aria-label={`Detalhes de ${a.participantName}`} title="Detalhes"><Eye size={16} /></button>
                    {isOpen(a) && <button className="btn btn-ghost !min-h-9 !px-2.5" onClick={() => quickLink(a)} aria-label={`Copiar link de ${a.participantName}`} title="Link e mensagem"><Link2 size={16} /></button>}
                    {a.storedStatus === "concluida" && <button className="btn btn-ghost !min-h-9 !px-2.5" onClick={() => nav(`/admin/avaliacoes/${a.id}/resultado`)} aria-label={`Resultado de ${a.participantName}`} title="Resultado"><BarChart3 size={16} /></button>}
                  </div>
                </td>
              </tr>
            ))}
            {data && !data.rows.length && <tr><td colSpan={8} className="px-4 py-10 text-center text-mute">Nenhuma avaliação encontrada. {!filters.archived && "Use “+ Nova avaliação” para liberar a primeira."}</td></tr>}
          </tbody>
        </table>
        {!data && <Spinner />}
      </div>

      {paginate && data && data.total > limit && (
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="text-mute">{data.total} avaliações</span>
          <div className="flex items-center gap-2">
            <button className="btn btn-ghost !min-h-9" disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)} aria-label="Página anterior"><ChevronLeft size={16} /></button>
            <span aria-live="polite">Página {page + 1} de {pages}</span>
            <button className="btn btn-ghost !min-h-9" disabled={page + 1 >= pages || loading} onClick={() => setPage((p) => p + 1)} aria-label="Próxima página"><ChevronRight size={16} /></button>
          </div>
        </div>
      )}

      {open && <DetailsDrawer id={open} onClose={() => setOpen(null)} onChanged={() => { load(); onChanged(); }} />}
      {share && <Modal title="Compartilhar avaliação" onClose={() => setShare(null)} wide><ShareView {...share} /></Modal>}
    </div>
  );
}

function Sel({ id, label, value, onChange, options }: { id: string; label: string; value: string; onChange: (e: any) => void; options: string[] }) {
  return (
    <div><label htmlFor={id} className="label">{label}</label>
      <select id={id} className="input max-w-[200px]" value={value} onChange={onChange}><option value="">Todas</option>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></div>
  );
}
