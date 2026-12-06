import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import "../../../gt360/unified-flow.css";
import "./theme.css";
import { ToastProvider } from "./components/ui";
import ImportResult from "./admin/ImportResult";
import ParticipantApp from "./participant/ParticipantApp";

// O admin (com gráficos) é carregado sob demanda: o participante baixa só o necessário.
const AdminLayout = lazy(() => import("./admin/AdminLayout"));
const Overview = lazy(() => import("./admin/Overview"));
const Applications = lazy(() => import("./admin/Applications"));
const ResultPage = lazy(() => import("./admin/ResultPage"));
const Settings = lazy(() => import("./admin/Settings"));

function NotFound() {
  return <main className="min-h-screen grid place-items-center p-6"><div className="card p-8 text-center"><h1 className="text-2xl font-extrabold">Página não encontrada</h1></div></main>;
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ToastProvider>
      <HashRouter>
        <Suspense fallback={<div role="status" className="p-10 text-center text-sm text-mute">Carregando…</div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/admin" replace />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Overview />} />
            <Route path="receber/:receipt" element={<ImportResult />} />
            <Route path="avaliacoes" element={<Applications />} />
            <Route path="avaliacoes/:id/resultado" element={<ResultPage />} />
            <Route path="configuracoes" element={<Settings />} />
          </Route>
          <Route path="/avaliacao/:token" element={<ParticipantApp />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </HashRouter>
    </ToastProvider>
  </React.StrictMode>,
);
