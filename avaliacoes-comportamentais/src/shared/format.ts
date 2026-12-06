import type { EffectiveStatus, StoredStatus } from "./types";

export const TIMEZONE = "America/Manaus";

export function effectiveStatus(stored: StoredStatus, expiresAt: string, now = new Date()): EffectiveStatus {
  if ((stored === "pendente" || stored === "em_andamento") && new Date(expiresAt).getTime() < now.getTime()) {
    return "expirada";
  }
  return stored;
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TIMEZONE, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
}

export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("pt-BR", { timeZone: TIMEZONE, day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("pt-BR", { timeZone: TIMEZONE, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  return `${date} às ${time}`;
}

export function buildInviteMessage(p: { name: string; job: string; link: string; expiresAt: string }): string {
  return [
    `Olá, ${p.name}!`,
    "",
    `Como parte do nosso processo seletivo para a oportunidade de ${p.job}, convidamos você a preencher a Avaliação Comportamental (de 15 a 30 minutos).`,
    "",
    "Acesse pelo link abaixo:",
    "",
    p.link,
    "",
    `Prazo para conclusão: ${fmtDateTime(p.expiresAt)} (horário de Manaus).`,
    "",
    "Em caso de dúvidas, entre em contato com a equipe de Gestão de Talentos.",
  ].join("\n");
}
