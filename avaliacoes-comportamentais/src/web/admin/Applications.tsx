import { useState } from "react";
import { Plus } from "lucide-react";
import { AppsTable } from "./AppsTable";
import { NewEvaluationModal } from "./NewEvaluation";

export default function Applications() {
  const [key, setKey] = useState(0);
  const [newOpen, setNewOpen] = useState(false);
  const refresh = () => setKey((k) => k + 1);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="strap text-brand">Avaliações</p>
          <h1 className="text-3xl font-extrabold mt-1">Histórico e acompanhamento</h1>
        </div>
        <button className="btn btn-primary !px-5" onClick={() => setNewOpen(true)}><Plus size={18} /> Nova avaliação</button>
      </div>
      <AppsTable limit={20} paginate allowExport allowArchivedToggle refreshKey={key} onChanged={refresh} />
      {newOpen && <NewEvaluationModal onClose={() => setNewOpen(false)} onCreated={refresh} />}
    </div>
  );
}
