import { useState } from "react";
import { Copy, Mail, MessageCircle, Check, ShieldAlert } from "lucide-react";
import { copyText, useToast } from "../components/ui";
import { fmtFull } from "./shared";

export function ShareView({ name, job, expiresAt, link, message, subject }: { name: string; job: string; expiresAt: string; link: string; message: string; subject?: string }) {
  const toast = useToast();
  const [done, setDone] = useState<"link" | "msg" | null>(null);
  const copy = async (what: "link" | "msg") => {
    const ok = await copyText(what === "link" ? link : message);
    if (ok) { setDone(what); toast("ok", what === "link" ? "Link copiado." : "Mensagem copiada."); setTimeout(() => setDone(null), 2000); }
    else toast("error", "Não foi possível copiar. Selecione o texto e copie manualmente.");
  };
  const wa = `https://wa.me/?text=${encodeURIComponent(message)}`;
  const mail = `mailto:?subject=${encodeURIComponent(subject ?? "Convite para a Avaliação Comportamental")}&body=${encodeURIComponent(message)}`;
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div><dt className="hint">Participante</dt><dd className="font-semibold">{name}</dd></div>
        <div><dt className="hint">Vaga</dt><dd className="font-semibold">{job}</dd></div>
        <div className="col-span-2"><dt className="hint">Prazo de preenchimento</dt><dd className="font-semibold">{fmtFull(expiresAt)} (horário de Manaus)</dd></div>
      </dl>
      <div>
        <label htmlFor="share-link" className="label">Link exclusivo</label>
        <input id="share-link" readOnly className="input font-mono text-xs" value={link} onFocus={(e) => e.currentTarget.select()} />
      </div>
      <div className="flex flex-wrap gap-2"><a className="btn btn-ghost" href={link} target="_blank" rel="noopener noreferrer">Abrir preenchimento</a>
        <button className="btn btn-primary" onClick={() => copy("link")}>{done === "link" ? <Check size={16} /> : <Copy size={16} />} Copiar link</button>
        <button className="btn btn-ghost" onClick={() => copy("msg")}>{done === "msg" ? <Check size={16} /> : <Copy size={16} />} Copiar mensagem</button>
        <a className="btn btn-ghost" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> WhatsApp</a>
        <a className="btn btn-ghost" href={mail}><Mail size={16} /> Abrir e-mail</a>
      </div>
      <details className="rounded-xl border border-line bg-paper p-3 text-sm">
        <summary className="cursor-pointer font-semibold">Ver mensagem</summary>
        <pre className="mt-2 whitespace-pre-wrap font-sans text-[13px] leading-relaxed">{message}</pre>
      </details>
      <p className="flex gap-2 text-xs text-mute"><ShieldAlert size={16} className="shrink-0 mt-0.5" />
        O link abre o preenchimento desta avaliação. O envio é feito por você, sem disparo automático.</p>
    </div>
  );
}
