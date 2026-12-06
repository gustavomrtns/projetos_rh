import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, X, AlertTriangle } from "lucide-react";
import { STATUS_LABEL, type EffectiveStatus } from "../../shared/types";

/** Marca GT 360° (quadrado vermelho com tarja limão) e identificação da empresa. */
export function Brand() {
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 96 96" className="size-10 shrink-0" role="img" aria-label="GT 360°">
        <rect width="96" height="96" rx="21" fill="#c71717" />
        <rect x="70" y="0" width="26" height="96" fill="#8fff00" />
        <text x="37" y="58" fontSize="32" fontFamily="Arial, sans-serif" fontWeight="700" textAnchor="middle" fill="#fff">GT</text>
      </svg>
      <div className="leading-[1.1]">
        <div className="font-display text-xl text-ink">GT 360°</div>
        <div className="strap !text-[10px] !tracking-[.14em] text-mute mt-0.5">Workspace de Gestão de Pessoas</div>
      </div>
    </div>
  );
}

/** Faixa em degradê e cabeçalho no padrão dos módulos do GT 360°. */
export function GtHeader({ children }: { children?: ReactNode }) {
  return (
    <>
      <div className="brand-band" aria-hidden />
      <header className="bg-white shadow-[0_2px_12px_rgba(0,0,0,.08)] relative z-10">
        <div className="px-4 md:px-6 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Brand />
          {children && <div className="ml-auto">{children}</div>}
        </div>
      </header>
    </>
  );
}

export function Strap({ children }: { children: ReactNode }) {
  return <span className="strap text-brand">{children}</span>;
}

const STATUS_STYLE: Record<EffectiveStatus, string> = {
  pendente: "bg-paper text-ink border-line",
  em_andamento: "bg-[#e9f2ff] text-[#16407f] border-[#b6d0f5]",
  concluida: "bg-[#e6f6ea] text-[#1b6b35] border-[#a8dbb7]",
  expirada: "bg-[#fff3df] text-[#7a4b00] border-[#f1d19b]",
  cancelada: "bg-[#fdecec] text-[#9b1212] border-[#f2b4b4]",
};
const STATUS_DOT: Record<EffectiveStatus, string> = { pendente: "○", em_andamento: "◐", concluida: "●", expirada: "◷", cancelada: "✕" };

export function StatusBadge({ status }: { status: EffectiveStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS_STYLE[status]}`}>
      <span aria-hidden>{STATUS_DOT[status]}</span>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  return (
    <div className="flex items-center gap-2 min-w-[96px]">
      <div className="h-2 flex-1 rounded-full bg-paper overflow-hidden" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? "Progresso"}>
        <div className="h-full bg-brand rounded-full transition-[width] duration-300" style={{ width: `${value}%` }} />
      </div>
      <span className="text-xs tabular-nums text-mute w-9 text-right">{value}%</span>
    </div>
  );
}

export function Modal({ title, onClose, children, wide = false, side = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; side?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; prev?.focus(); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex" style={{ justifyContent: side ? "flex-end" : "center", alignItems: side ? "stretch" : "center" }}>
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className={`relative bg-white outline-none rise flex flex-col ${side ? "h-full w-full max-w-xl border-l border-line" : `w-[calc(100%-1.5rem)] ${wide ? "max-w-2xl" : "max-w-lg"} max-h-[92vh] rounded-[18px]`}`}>
        <div className="flex items-center justify-between gap-4 px-6 pt-5 pb-3 border-b border-line">
          <h2 id={titleId} className="text-lg font-extrabold">{title}</h2>
          <button className="btn btn-ghost !min-h-9 !px-2" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, error, hint, required, children }: { label: string; error?: string; hint?: string; required?: boolean; children: (id: string, describedBy?: string) => ReactNode }) {
  const id = useId();
  const dId = `${id}-d`;
  return (
    <div>
      <label htmlFor={id} className="label">{label}{required && <span className="text-brand" aria-hidden> *</span>}</label>
      {children(id, error || hint ? dId : undefined)}
      {error ? <p id={dId} className="err" role="alert">{error}</p> : hint ? <p id={dId} className="hint mt-1">{hint}</p> : null}
    </div>
  );
}

// ---- toasts ----
type Toast = { id: number; kind: "ok" | "error"; text: string };
const ToastCtx = createContext<(kind: "ok" | "error", text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((kind: "ok" | "error", text: string) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, kind, text }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} role={t.kind === "error" ? "alert" : "status"} className={`rise flex items-start gap-2 rounded-xl border px-4 py-3 text-sm font-medium bg-white shadow-sm ${t.kind === "error" ? "border-brand text-brand" : "border-line"}`}>
            {t.kind === "ok" ? <CheckCircle2 size={18} className="text-[#1b6b35] mt-0.5 shrink-0" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function ConfirmDialog({ title, body, confirmLabel, danger, onConfirm, onClose, busy }: { title: string; body: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => void; onClose: () => void; busy?: boolean }) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="text-sm leading-relaxed space-y-4">
        <div>{body}</div>
        <div className="flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className={`btn ${danger ? "btn-danger" : "btn-primary"}`} onClick={onConfirm} disabled={busy}>{confirmLabel}</button>
        </div>
      </div>
    </Modal>
  );
}

export function Spinner({ label = "Carregando" }: { label?: string }) {
  return <div role="status" className="py-10 text-center text-sm text-mute">{label}…</div>;
}

export function copyText(text: string): Promise<boolean> {
  return navigator.clipboard?.writeText(text).then(() => true, () => fallbackCopy(text)) ?? Promise.resolve(fallbackCopy(text));
}
function fallbackCopy(text: string): boolean {
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { ok = false; }
  ta.remove();
  return ok;
}
