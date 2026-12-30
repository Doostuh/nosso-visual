import { invoke, subscribe, SeelenCommand as C, SeelenEvent as Ev, Settings, Widget } from "@seelen-ui/lib";
import { core, path } from "@seelen-ui/lib/tauri";
export { invoke, subscribe, C, Ev, Settings, Widget };

/* ---------- ícones (SVG de linha) ---------- */
const P = {
  musica: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  foco: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
  controles: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  ant: '<path d="M18 5v14l-10-7zM6 5v14"/>', prox: '<path d="M6 5v14l10-7zM18 5v14"/>',
  play: '<path d="M7 4v16l13-8z"/>', pausa: '<path d="M8 5v14M16 5v14"/>',
  som: '<path d="M11 5 6 9H3v6h3l5 4zM15.5 9a4 4 0 0 1 0 6M18.5 6a8 8 0 0 1 0 12"/>',
  mudo: '<path d="M11 5 6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5"/>',
  wifi: '<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><path d="M12 19.5h.01"/>',
  bluetooth: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
  ouvido: '<path d="M7 9a5 5 0 0 1 10 0c0 4-4 4.500-4 8a3 3 0 0 1-5.500 1.500M10 9.500a2 2 0 0 1 4 0c0 1.500-1.500 1.800-1.500 3"/>', ouvidoOff: '<path d="M7 9a5 5 0 0 1 10 0c0 4-4 4.500-4 8a3 3 0 0 1-5.500 1.500M10 9.500a2 2 0 0 1 4 0c0 1.500-1.500 1.800-1.500 3M3 3l18 18"/>',
  micOff: '<path d="M9 9v2a3 3 0 0 0 5 2.200M15 10V5a3 3 0 0 0-5.900-.8M5 11a7 7 0 0 0 11 5.700M19 11a7 7 0 0 1-.6 2.800M12 18v4M3 3l18 18"/>', assistente: '<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.500"/>', resumo: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 6V3M5 9 3.500 7.500M19 9l1.500-1.500"/>',
  copia: '<rect x="8" y="8" width="12" height="13" rx="2.500"/><path d="M16 8V5.500A2.500 2.500 0 0 0 13.500 3h-7A2.500 2.500 0 0 0 4 5.500v8A2.500 2.500 0 0 0 6.500 16H8"/>', elo: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>', folhas: '<path d="M7 3h7l5 5v13H7zM14 3v5h5"/>',
  envia: '<path d="M4 12 20 4l-5 16-3.500-6.500z"/><path d="m11.500 13.500 4-4"/>', foto: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.600"/><path d="m4 17 5-4 4 3 3-2.500 4 3.500"/>', volta: '<path d="m14 6-6 6 6 6"/>',
  folga: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.500a2.500 2.500 0 0 1 0 5H16M8 3v2.500M12 3v2.500"/>', livro: '<path d="M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13"/>', corrida: '<circle cx="15" cy="4.500" r="2"/><path d="M6 11l3.500-3.500 4 1.500-2.500 5 3.500 2.500V21M11 14l-1.500 3.500H5M13.500 9l2 3H19"/>', gota: '<path d="M3 17c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0M3 21c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0M5 13l5-4 4 4M10 9l3-3"/><circle cx="18" cy="10" r="2"/>', menos: '<path d="M5 12h14"/>',
  lupa: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', cursor: '<path d="m5 3 14 7-6 2-2.500 6z"/>', sino: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 2h-15zM10 21h4"/>', amplia: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
  treino: '<path d="M3 12h2M19 12h2M7 7v10M17 7v10M5 9.500v5M19 9.500v5M7 12h10"/>',
  agenda: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>', livro: '<path d="M12 7v13M12 7c-2-2-5-2.500-8-2.500V17c3 0 6 .5 8 3 2-2.500 5-3 8-3V4.500C17 4.500 14 5 12 7z"/>', jornal: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.500 9h6M7.500 12.500h6M7.500 16h3"/>',
  lua: '<path d="M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10z"/>',
  fone: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.500" height="7" rx="2"/><rect x="16.500" y="14" width="4.500" height="7" rx="2"/>', mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v3"/>', teclado: '<rect x="2" y="6" width="20" height="12" rx="2.500"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>',
  bateria: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', ok: '<path d="m5 12 5 5L20 7"/>',
  chama: '<path d="M12 22a7 7 0 0 0 7-7c0-4-3-6-4-10-3 1.500-4 4-4 6-1-.5-1.500-1.500-1.500-3C7 10 5 12 5 15a7 7 0 0 0 7 7z"/>',
  alvo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>', refaz: '<path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600 19 19M19 5l-1.400 1.400M6.400 17.600 5 19"/>',
  nuvem: '<path d="M7 19a4.500 4.500 0 0 1-.5-9A6 6 0 0 1 18 9.500 4.800 4.800 0 0 1 17.500 19z"/>',
  parcial: '<path d="M8 3v1M3 8h1M4.500 4.500l.8.8M11.500 4.500l-.8.8M5 10a3.200 3.200 0 0 1 5.500-3"/><path d="M9 20a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 19 12.500a3.800 3.800 0 0 1-.5 7.500z"/>',
  chuva: '<path d="M7 15a4.500 4.500 0 0 1-.5-9A6 6 0 0 1 18 5.500 4.800 4.800 0 0 1 17.500 15zM8 18l-1 3M12.500 18l-1 3M17 18l-1 3"/>',
  raio: '<path d="M7 14a4.500 4.500 0 0 1-.5-9A6 6 0 0 1 18 4.500 4.800 4.800 0 0 1 17.500 14M13 11l-3 5h4l-3 5"/>',
  nevoa: '<path d="M4 8h16M6 12h12M4 16h16"/>',
};
export const icone = (n, t = 18) =>
  `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ""}</svg>`;

export const $ = (s, r = document) => r.querySelector(s);
export const liso = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const urlArquivo = (p) => (p ? core.convertFileSrc(p) : null);
export const arquivoDoPainel = async (n) => core.convertFileSrc(await path.join(await path.appDataDir(), "widgets", "painel", n));
export const dia = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const mmss = (s) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/** Chama um comando do Seelen; se ele falhar, registra e segue. */
export async function chama(cmd, args) {
  try { return await invoke(cmd, args); } catch (e) { console.warn("Comando falhou:", cmd, String(e)); return null; }
}
/** Lê o valor atual e continua ouvindo as mudanças. */
export async function observa(cmd, ev, cb) {
  await subscribe(ev, ({ payload }) => cb(payload));
  const v = await chama(cmd);
  if (v != null) cb(v);
}

/* ---------- dados de estudo, iguais nos dois widgets ---------- */
const VAZIO = { v: 0, apagadas: [], conta: "", tarefas: [], dias: {}, foco: { fase: "foco", fim: 0, resta: 0 } };
const canal = new BroadcastChannel("nosso-setup");
const ouvintes = new Set();
export let dados = ler();
function ler() { try { return { ...VAZIO, ...JSON.parse(localStorage.getItem("dados") || "{}") }; } catch { return structuredClone(VAZIO); } }
function guarda() { try { localStorage.setItem("dados", JSON.stringify(dados)); } catch (e) { console.warn(String(e)); } }
export function muda(fn) { fn(dados); dados.v = Math.max(Date.now(), dados.v + 1); guarda(); canal.postMessage({ dados }); ouvintes.forEach((f) => f()); }
export function aoMudar(f) { ouvintes.add(f); f(); }
canal.onmessage = ({ data }) => {
  if (data.pede) { if (dados.v) canal.postMessage({ dados }); return; }
  if (data.dados && data.dados.v > dados.v) { dados = data.dados; guarda(); ouvintes.forEach((f) => f()); }
};
canal.postMessage({ pede: true });

export function diasSeguidos() {
  const d = new Date(); let n = 0;
  if (!dados.dias[dia(d)]) d.setDate(d.getDate() - 1);
  while (dados.dias[dia(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export const novaTarefa = (t, quando) => { t = String(t).trim(); if (t) muda((d) => d.tarefas.push({ id: crypto.randomUUID(), t: t.slice(0, 120), ok: false, ...(quando && { quando }) })); };
export const hora = (t) => { if (!t.quando) return ""; const q = new Date(t.quando), h = t.quando.slice(11, 16); return `<time>${dia(q) === dia() ? h : `${q.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} ${h}`}</time>`; };
export const marca = (id) => muda((d) => { const x = d.tarefas.find((i) => i.id === id); if (x) { x.ok = !x.ok; x.em = dia(); x.pend = true; } });
export const apaga = (id) => muda((d) => { const x = d.tarefas.find((i) => i.id === id); if (x?.tid) d.apagadas.push(x.tid); d.tarefas = d.tarefas.filter((i) => i.id !== id); });

/* ---------- música ---------- */
export function musicaAtual(l) { return l.find((s) => s.playing && s.default) || l.find((s) => s.playing) || l.find((s) => s.default) || l[0] || null; }
/** A posição só chega quando muda no Windows: entre um aviso e outro, contamos aqui. */
export class Tempo {
  s = null; base = 0; em = 0;
  recebe(s) {
    const p = s ? Number(s.timeline.position) / 1e9 : 0;
    if (!s || !this.s || this.s.title !== s.title || this.s.playing !== s.playing || Number(this.s.timeline.position) !== Number(s.timeline.position)) { this.base = p; this.em = Date.now(); }
    this.s = s;
  }
  get total() { return this.s ? Number(this.s.timeline.end) / 1e9 : 0; }
  get agora() { return Math.min(this.total, this.base + (this.s?.playing ? (Date.now() - this.em) / 1000 : 0)); }
}
/** Cor predominante da capa, escurecida para o texto branco continuar legível. */
export function corDaCapa(url) {
  return new Promise((ok) => {
    if (!url) return ok(null);
    const i = new Image(); i.crossOrigin = "anonymous"; i.onerror = () => ok(null);
    i.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = c.height = 24;
        const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0, 24, 24);
        const p = x.getImageData(0, 0, 24, 24).data; let r = 0, g = 0, b = 0, t = 0;
        for (let k = 0; k < p.length; k += 4) { const mx = Math.max(p[k], p[k + 1], p[k + 2]), mn = Math.min(p[k], p[k + 1], p[k + 2]); const w = (mx - mn) ** 2 / 255 + 1; r += p[k] * w; g += p[k + 1] * w; b += p[k + 2] * w; t += w; }
        r /= t; g /= t; b /= t; const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b, f = Math.min(1, 80 / (lum || 1));
        ok([r * f, g * f, b * f].map(Math.round).join(" "));
      } catch { ok(null); }
    };
    i.src = url;
  });
}

/* ---------- janela transparente: só os elementos .solido recebem o mouse ---------- */
/** Quando o mouse se mexeu pela última vez: sinal de que há alguém no computador. */
export let mexeu = 0;
export async function areaClicavel(widget, aoPassar, aoMover) {
  let livre = true, dentro = null;
  await widget.window.setIgnoreCursorEvents(true);
  await subscribe(Ev.GlobalMouseMove, ({ payload: [mx, my] }) => {
    mexeu = Date.now();
    if (document.documentElement.dataset.arrastando) return;
    const { x, y, width, height } = widget.frame; aoMover?.(mx - x - width / 2, my - y);
    const cabe = mx >= x && my >= y && mx < x + width && my < y + height;
    const el = cabe ? document.elementFromPoint((mx - x) / devicePixelRatio, (my - y) / devicePixelRatio)?.closest(".solido") : null;
    if (!!el === livre) { livre = !el; widget.window.setIgnoreCursorEvents(livre); }
    if (el !== dentro) { dentro = el; aoPassar?.(el); }
  });
}
/** Esses widgets não recebem teclado; liberamos só enquanto um campo está em uso. */
export function permiteDigitar(widget, campo, aoEnviar = novaTarefa) {
  campo.addEventListener("pointerdown", async () => {
    try { await widget.window.setFocusable(true); await widget.focus(); } catch (e) { console.warn(String(e)); }
    campo.focus();
  });
  campo.addEventListener("blur", () => widget.window.setFocusable(false).catch(() => {}));
  campo.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const t = campo.value.trim(); campo.value = ""; if (t) aoEnviar(t); }
    if (e.key === "Escape") campo.blur();
  });
}
export const monitores = async () => (await chama(C.SystemGetMonitors)) || [];
export async function monitorPrincipal() { const m = (await chama(C.SystemGetMonitors)) || []; return m.find((i) => i.isPrimary) || m[0]; }
export async function config(widget, cb) {
  const usa = (s) => cb({ ...widget.getDefaultConfig(), ...s.getCurrentWidgetConfig() });
  await subscribe(Ev.StateSettingsChanged, ({ payload }) => usa(new Settings(payload))); usa(await Settings.getAsync());
}
