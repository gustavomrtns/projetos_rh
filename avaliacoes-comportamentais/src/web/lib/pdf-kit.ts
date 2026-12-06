// Pequeno kit de desenho sobre pdf-lib, com coordenadas "y para baixo" (origem no topo).
import { PDFDocument, PDFFont, PDFPage, rgb, type RGB } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
type Env = { ASSETS: { fetch: (request: Request) => Promise<Response> } };

export const A4 = { w: 595.28, h: 841.89 };
export const M = 40; // margem

export const hex = (h: string): RGB => {
  const n = parseInt(h.replace("#", ""), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

// IDV GT360°. O equivalente da interface está em src/web/theme.css.
export const C = {
  ink: hex("#232220"),
  paper: hex("#f6f4f1"),
  red: hex("#c71717"),
  lime: hex("#8fff00"),
  white: hex("#ffffff"),
  mute: hex("#58524c"),
  line: hex("#d7d0c8"),
  // cores semânticas do DISC (apenas nos componentes de resultado)
  D: hex("#c71717"),
  I: hex("#e0a800"),
  S: hex("#2e9e4f"),
  Cc: hex("#1f5fd1"),
};
export const factorColor = (code: string): RGB => (code === "D" ? C.D : code === "I" ? C.I : code === "S" ? C.S : code === "C" ? C.Cc : C.red);

export interface Fonts { body: PDFFont; bold: PDFFont; head: PDFFont; headX: PDFFont; serif: PDFFont }

async function asset(env: Env, origin: string, path: string): Promise<ArrayBuffer> {
  const res = await env.ASSETS.fetch(new Request(`${origin}${path}`));
  if (!res.ok) throw new Error(`Fonte não encontrada: ${path}`);
  return res.arrayBuffer();
}

export class Pdf {
  doc!: PDFDocument;
  fonts!: Fonts;
  page!: PDFPage;
  y = M;
  footerText = "";
  private pages: PDFPage[] = [];

  static async create(env: Env, origin: string, title: string): Promise<Pdf> {
    const p = new Pdf();
    p.doc = await PDFDocument.create();
    p.doc.registerFontkit(fontkit);
    p.doc.setTitle(title);
    p.doc.setProducer("Avaliação Comportamental");
    p.doc.setCreator("Avaliação Comportamental");
    const [a, b, c, d, e] = await Promise.all([
      asset(env, origin, "/fonts/sora-latin-400-normal.woff"),
      asset(env, origin, "/fonts/sora-latin-600-normal.woff"),
      asset(env, origin, "/fonts/sora-latin-700-normal.woff"),
      asset(env, origin, "/fonts/sora-latin-800-normal.woff"),
      asset(env, origin, "/fonts/dm-serif-display-latin-400-normal.woff"),
    ]);
    p.fonts = {
      body: await p.doc.embedFont(a, { subset: true }),
      bold: await p.doc.embedFont(b, { subset: true }),
      head: await p.doc.embedFont(c, { subset: true }),
      headX: await p.doc.embedFont(d, { subset: true }),
      serif: await p.doc.embedFont(e, { subset: true }),
    };
    return p;
  }

  addPage(): PDFPage {
    this.page = this.doc.addPage([A4.w, A4.h]);
    this.pages.push(this.page);
    this.y = M;
    return this.page;
  }

  ensure(h: number) {
    if (this.y + h > A4.h - 60) this.addPage();
  }

  rect(x: number, y: number, w: number, h: number, color: RGB, opacity = 1) {
    this.page.drawRectangle({ x, y: A4.h - y - h, width: w, height: h, color, opacity });
  }

  strokeRect(x: number, y: number, w: number, h: number, color: RGB, width = 0.7) {
    this.page.drawRectangle({ x, y: A4.h - y - h, width: w, height: h, borderColor: color, borderWidth: width });
  }

  line(x1: number, y1: number, x2: number, y2: number, color: RGB = C.line, width = 0.7, dash?: number[]) {
    this.page.drawLine({ start: { x: x1, y: A4.h - y1 }, end: { x: x2, y: A4.h - y2 }, thickness: width, color, dashArray: dash });
  }

  text(s: string, x: number, y: number, o: { size?: number; font?: PDFFont; color?: RGB; maxWidth?: number } = {}) {
    const size = o.size ?? 9;
    const font = o.font ?? this.fonts.body;
    this.page.drawText(clean(s), { x, y: A4.h - y - size * 0.8, size, font, color: o.color ?? C.ink });
    return font.widthOfTextAtSize(clean(s), size);
  }

  width(s: string, size: number, font?: PDFFont) {
    return (font ?? this.fonts.body).widthOfTextAtSize(clean(s), size);
  }

  wrap(s: string, size: number, maxW: number, font?: PDFFont): string[] {
    const f = font ?? this.fonts.body;
    const out: string[] = [];
    for (const para of clean(s).split(/\n/)) {
      let cur = "";
      for (const w of para.split(/\s+/).filter(Boolean)) {
        const t = cur ? `${cur} ${w}` : w;
        if (f.widthOfTextAtSize(t, size) <= maxW) cur = t;
        else { if (cur) out.push(cur); cur = w; }
      }
      out.push(cur);
    }
    return out;
  }

  /** Parágrafo com quebra automática e de página. Retorna a altura usada. */
  para(s: string, x: number, maxW: number, o: { size?: number; font?: PDFFont; color?: RGB; lead?: number; gap?: number } = {}) {
    const size = o.size ?? 9;
    const lead = o.lead ?? size * 1.45;
    const lines = this.wrap(s, size, maxW, o.font);
    for (const ln of lines) {
      this.ensure(lead);
      this.text(ln, x, this.y, { size, font: o.font, color: o.color });
      this.y += lead;
    }
    this.y += o.gap ?? 0;
  }

  /** Cabeçalho institucional com a marca GT 360° (IDV). */
  header(title: string, subtitle: string, eyebrow = "GESTÃO DE TALENTOS  °  RECRUTAMENTO E SELEÇÃO") {
    const band = ["#b84c4c", "#c71717", "#8b837d", "#393734", "#ac1515", "#8fff00"];
    band.forEach((c, i) => this.rect((A4.w / band.length) * i, 0, A4.w / band.length + 0.5, 5, hex(c)));
    // marca: quadrado vermelho com tarja limão e "GT"
    this.rect(M, 20, 42, 42, C.red);
    this.rect(M + 30, 20, 12, 42, C.lime);
    this.text("GT", M + 5, 33, { size: 15, font: this.fonts.headX, color: C.white });
    const tx = M + 56;
    this.text(eyebrow, tx, 20, { size: 7, font: this.fonts.bold, color: C.red });
    this.text(title, tx, 33, { size: 18, font: this.fonts.serif, color: C.ink });
    this.text(subtitle, tx, 55, { size: 8, color: C.mute });
    this.line(M, 72, A4.w - M, 72, C.line, 0.8);
    this.y = 90;
  }

  h2(s: string) {
    this.ensure(30);
    this.y += 6;
    this.text(s.toUpperCase(), M, this.y, { size: 9, font: this.fonts.headX, color: C.red });
    this.y += 13;
    this.line(M, this.y, A4.w - M, this.y, C.ink, 0.8);
    this.y += 8;
  }

  /** Barras horizontais de pontuação com linha de referência opcional. */
  bars(
    items: { code: string; label: string; score: number; extra?: string }[],
    x: number, y: number, w: number, o: { min: number; max: number; threshold: number | null; rowH?: number },
  ) {
    const rowH = o.rowH ?? 26;
    const labelW = Math.min(170, Math.max(92, ...items.map((it) => this.width(it.label, 8.5, this.fonts.bold) + 10)));
    const trackX = x + labelW;
    const trackW = w - labelW - 78;
    const scaleX = (v: number) => trackX + ((v - o.min) / (o.max - o.min)) * trackW;
    items.forEach((it, i) => {
      const ry = y + i * rowH;
      this.text(it.label, x, ry + 3, { size: 8.5, font: this.fonts.bold });
      this.rect(trackX, ry, trackW, 14, C.paper);
      this.rect(trackX, ry, Math.max(scaleX(it.score) - trackX, 1), 14, factorColor(it.code));
      this.text(it.score.toFixed(1).replace(".", ","), trackX + trackW + 6, ry + 2.5, { size: 9, font: this.fonts.bold });
      if (it.extra) this.text(it.extra, trackX + trackW + 32, ry + 3.5, { size: 7, font: this.fonts.bold, color: C.mute });
    });
    const h = items.length * rowH;
    if (o.threshold !== null) {
      const tx = scaleX(o.threshold);
      this.line(tx, y - 6, tx, y + h - 6, C.ink, 0.9, [3, 2]);
      this.text(`ref. ${o.threshold.toFixed(1).replace(".", ",")}`, tx - 14, y - 15, { size: 6.5, color: C.mute });
    }
    // escala
    for (let v = o.min; v <= o.max; v++) {
      this.text(String(v), scaleX(v) - 2, y + h - 3, { size: 6.5, color: C.mute });
    }
    return h + 10;
  }

  /** Radar poligonal (n >= 3). */
  radar(items: { letter: string; score: number }[], cx: number, cy: number, R: number, min: number, max: number) {
    const n = items.length;
    const pt = (k: number, v: number) => {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / n;
      const r = ((v - min) / (max - min)) * R;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
    };
    const path = (vals: number[]) => vals.map((v, k) => `${k ? "L" : "M"} ${pt(k, v)[0].toFixed(2)} ${pt(k, v)[1].toFixed(2)}`).join(" ") + " Z";
    for (let v = min; v <= max; v++) {
      this.page.drawSvgPath(path(items.map(() => v)), { x: 0, y: A4.h, borderColor: v === 4 ? C.mute : C.line, borderWidth: v === 4 ? 0.9 : 0.5 });
    }
    items.forEach((_, k) => { const [x, y] = pt(k, max); this.line(cx, cy, x, y, C.line, 0.5); });
    this.page.drawSvgPath(path(items.map((i) => i.score)), { x: 0, y: A4.h, color: C.red, opacity: 0.18, borderColor: C.red, borderWidth: 1.4 });
    items.forEach((it, k) => {
      const [x, y] = pt(k, it.score);
      this.page.drawCircle({ x, y: A4.h - y, size: 2.6, color: C.ink });
      const [lx, ly] = pt(k, max + (max - min) * 0.2);
      const label = `${it.letter} ${it.score.toFixed(1).replace(".", ",")}`;
      this.text(label, lx - this.width(label, 8.5, this.fonts.bold) / 2, ly - 4, { size: 8.5, font: this.fonts.bold });
    });
  }

  /** Rodapé e numeração em todas as páginas. */
  finish(): Promise<Uint8Array> {
    const n = this.pages.length;
    this.pages.forEach((pg, i) => {
      this.page = pg;
      this.line(M, A4.h - 38, A4.w - M, A4.h - 38, C.line, 0.6);
      this.text(this.footerText, M, A4.h - 31, { size: 6.8, color: C.mute });
      const t = `Página ${i + 1} de ${n}`;
      this.text(t, A4.w - M - this.width(t, 6.8), A4.h - 31, { size: 6.8, color: C.mute });
    });
    return this.doc.save();
  }
}

/** Remove caracteres de controle e normaliza travessões para hífen simples. */
export function clean(s: string): string {
  return String(s ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/[–—]/g, "-");
}
