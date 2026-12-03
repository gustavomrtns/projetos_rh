// Tipos compartilhados entre Worker e frontend.

export type FactorCode = string;

export interface FactorDef {
  code: FactorCode;
  name: string;
  letter: string;
}

export interface FactorContent {
  general?: string;
  orientedTo?: string;
  tendencies?: string;
  motivation?: string;
  fear?: string;
  shows?: string;
  limitations?: string;
  high?: { isPerson: string; strengths: string; weaknesses: string; idealPlacement: string };
  low?: { isPerson: string; strengths: string; weaknesses: string; idealPlacement: string };
}

export interface BipolarPoles {
  lowExtreme: string;
  low: string;
  high: string;
  highExtreme: string;
}

export interface InstrumentItem {
  code: string;
  factor: FactorCode;
  poles?: BipolarPoles;
  prompt?: string;
}

export interface InstrumentDef {
  code: string;
  version: string;
  name: string;
  shortName: string;
  status: "active" | "retired";
  source: { description: string };
  /** Rótulos dos campos de texto por intensidade (padrão DISC). */
  contentLabels?: { isPerson: string; strengths: string; weaknesses: string; idealPlacement: string };
  itemKind: "bipolar" | "statement";
  scale: {
    values: number[];
    min: number | null;
    max: number | null;
    excludedValues?: number[];
    sharedDescriptors?: Record<string, "low" | "high">;
    /** Rótulo por valor da escala (itens do tipo afirmação). */
    labels?: Record<string, string>;
    note?: string;
  };
  scoring: {
    method: "mean";
    decimals: number;
    threshold: number | null;
    intensityLabels?: { high: string; low: string };
    /** Complemento exibido após o rótulo (ex.: "Alta" + "intensidade"). */
    intensityNoun?: string;
    note?: string;
  };
  factors: FactorDef[];
  content: Record<FactorCode, FactorContent>;
  items: InstrumentItem[];
}

export type Intensity = "high" | "low" | null;

export interface FactorScore {
  code: FactorCode;
  name: string;
  letter: string;
  count: number;
  sum: number;
  /** pontuação x10 (inteiro), evita erros de ponto flutuante */
  score10: number;
  score: number;
  intensity: Intensity;
}

export interface InstrumentScores {
  instrumentCode: string;
  instrumentVersion: string;
  engineVersion: string;
  factors: FactorScore[];
  /** fatores com a maior pontuação (mais de um em caso de empate) */
  topFactors: FactorCode[];
  /** grupos de fatores com pontuação idêntica (tamanho >= 2) */
  ties: FactorCode[][];
  distribution: Record<string, number>;
}

export type StoredStatus = "pendente" | "em_andamento" | "concluida" | "cancelada";
export type EffectiveStatus = StoredStatus | "expirada";

export const STATUS_LABEL: Record<EffectiveStatus, string> = {
  pendente: "Pendente",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  expirada: "Expirada",
  cancelada: "Cancelada",
};

export const DEADLINE_PRESETS = [
  { id: "24h", label: "24 horas", hours: 24 },
  { id: "48h", label: "48 horas", hours: 48 },
  { id: "72h", label: "72 horas", hours: 72 },
  { id: "7d", label: "7 dias", hours: 168 },
  { id: "custom", label: "Prazo personalizado", hours: 0 },
] as const;
export type DeadlinePresetId = (typeof DEADLINE_PRESETS)[number]["id"];

export interface ApplicationRow {
  id: string;
  participantName: string;
  participantEmail: string;
  registration: string | null;
  currentRole: string | null;
  phone: string | null;
  job: string;
  unit: string | null;
  internalNotes: string | null;
  hrNotes: string | null;
  status: EffectiveStatus;
  storedStatus: StoredStatus;
  createdAt: string;
  expiresAt: string;
  startedAt: string | null;
  completedAt: string | null;
  archivedAt: string | null;
  feedbackReleasedAt: string | null;
  previousApplicationId: string | null;
  answeredCount: number;
  totalCount: number;
  progress: number; // 0-100
  instruments: { code: string; name: string; shortName: string; version: string; completedAt: string | null }[];
  isDemo: boolean;
  anonymized: boolean;
}

export interface CreateApplicationInput {
  fullName: string;
  email: string;
  job: string;
  registration?: string;
  unit?: string;
  currentRole?: string;
  phone?: string;
  internalNotes?: string;
  deadline: { preset: DeadlinePresetId; at?: string };
  instruments?: string[]; // códigos; padrão: ["disc"]
}
