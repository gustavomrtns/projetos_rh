import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import { DEADLINE_PRESETS, type ApplicationRow, type DeadlinePresetId } from "../../shared/types";
import { Field } from "../components/ui";

export interface Me {
  admin: { name: string; email: string };
  org: { name: string; unit: string };
}
const MeCtx = createContext<Me | null>(null);
export const useMe = () => useContext(MeCtx)!;
export function MeProvider({ me, children }: { me: Me; children: ReactNode }) {
  return <MeCtx.Provider value={me}>{children}</MeCtx.Provider>;
}

export interface Suggestions { jobs: string[]; units: string[]; roles: string[] }
export function useSuggestions(refreshKey = 0) {
  const [s, setS] = useState<Suggestions>({ jobs: [], units: [], roles: [] });
  useEffect(() => { api.get<Suggestions>("/api/admin/suggestions").then(setS).catch(() => {}); }, [refreshKey]);
  return s;
}

export type DeadlineValue = { preset: DeadlinePresetId; at: string };

export function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function defaultDeadline(hours: number): DeadlineValue {
  const m = DEADLINE_PRESETS.find((p) => p.hours === hours);
  return m ? { preset: m.id, at: "" } : { preset: "custom", at: toLocalInput(new Date(Date.now() + hours * 3600_000)) };
}

export function deadlinePayload(v: DeadlineValue) {
  return v.preset === "custom" ? { preset: "custom", at: v.at ? new Date(v.at).toISOString() : undefined } : { preset: v.preset };
}

export function DeadlinePicker({ value, onChange, error }: { value: DeadlineValue; onChange: (v: DeadlineValue) => void; error?: string }) {
  return (
    <fieldset>
      <legend className="label">Prazo de preenchimento</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup">
        {DEADLINE_PRESETS.map((p) => (
          <label key={p.id} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${value.preset === p.id ? "bg-brand text-white border-brand" : "bg-white border-line hover:bg-paper"}`}>
            <input type="radio" name="deadline" className="sr-only" checked={value.preset === p.id}
              onChange={() => onChange({ preset: p.id, at: p.id === "custom" && !value.at ? toLocalInput(new Date(Date.now() + 7 * 86400_000)) : value.at })} />
            {p.label}
          </label>
        ))}
      </div>
      {value.preset === "custom" && (
        <div className="mt-3 max-w-xs">
          <Field label="Data e hora limite" error={error} required>
            {(id, d) => <input id={id} aria-describedby={d} type="datetime-local" className="input" value={value.at} onChange={(e) => onChange({ ...value, at: e.target.value })} />}
          </Field>
        </div>
      )}
      {value.preset !== "custom" && error && <p className="err" role="alert">{error}</p>}
    </fieldset>
  );
}

export function fmtShort(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Manaus", day: "2-digit", month: "2-digit", year: "2-digit" }).format(new Date(iso));
}
export function fmtFull(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Manaus", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)).replace(",", " às");
}

export const isOpen = (a: ApplicationRow) => a.storedStatus === "pendente" || a.storedStatus === "em_andamento";
