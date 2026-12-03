import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { api } from "../lib/api";
import { AppsTable } from "./AppsTable";
import { NewEvaluationModal } from "./NewEvaluation";

interface Counts { total: number; pendente: number; em_andamento: number; concluida: number }

export default function Overview() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [key, setKey] = useState(0);
  const [newOpen, setNewOpen] = useState(false);
  useEffect(() => { api.get<Counts>("/api/admin/overview").then(setCounts).catch(() => {}); }, [key]);
  const refresh = () => setKey((k) => k + 1);
  const kpis: [string, number | undefined, string][] = [
    ["Total de avaliações", counts?.total, "Todas as avaliações ativas"],
    ["Pendentes", counts?.pendente, "Criadas e ainda não iniciadas"],
    ["Em andamento", counts?.em_andamento, "Iniciadas e não finalizadas"],
    ["Concluídas", counts?.concluida, "Enviadas pelo participante"],
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="strap text-brand">Dashboard</p>
          <h1 className="text-3xl font-extrabold mt-1">Dashboard de avaliações comportamentais</h1>
        </div>
        <button className="btn btn-primary !px-5" onClick={() => setNewOpen(true)}><Plus size={18} /> Nova avaliação</button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Indicadores">
        {kpis.map(([label, n, sub], i) => (
          <div key={label} className={`card p-5 ${i === 3 ? "border-ink" : ""}`}>
            <p className="text-sm font-semibold">{label}</p>
            <p className="mt-2 text-4xl font-extrabold font-display tabular-nums" aria-live="polite">{n ?? "…"}</p>
            <p className="hint mt-1">{sub}</p>
          </div>
        ))}
      </div>
      <section aria-labelledby="recent">
        <h2 id="recent" className="text-lg font-extrabold mb-3">Avaliações recentes</h2>
        <AppsTable limit={8} refreshKey={key} onChanged={refresh} />
      </section>
      {newOpen && <NewEvaluationModal onClose={() => setNewOpen(false)} onCreated={refresh} />}
    </div>
  );
}
