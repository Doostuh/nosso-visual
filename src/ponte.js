import { dia } from "./comum.js";
const VALE = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
const txt = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

const num = (v, mx) => { const n = Number(v); return Number.isFinite(n) ? Math.max(-mx, Math.min(mx, n)) : 0; };
/** Resumo das cargas, mandado pelo app Meu Treino. Confere tudo: é texto que veio de fora. */
export function treinoDoApp(j) {
  if (j?.v !== 1 || !Array.isArray(j.sess)) return null; const letra = (k) => (/^[A-E]$/.test(k) ? k : "");
  return { em: txt(j.em, 30), prox: letra(j.prox), ...(j.plano && typeof j.plano === "object" && { plano: Object.fromEntries(Object.entries(j.plano).filter(([k]) => letra(k)).map(([k, x]) => [k, { nome: txt(x?.nome, 60), c: Object.fromEntries(Object.entries(x?.c || {}).filter(([m]) => /^[a-z]{4,12}$/.test(m)).slice(0, 12).map(([m, q]) => [m, num(q, 60)])) }])) }), forca: j.forca == null ? null : num(j.forca, 500), sess: j.sess.filter((x) => letra(x?.k) && !Number.isNaN(+new Date(x.d))).slice(-14).map((x) => ({ d: new Date(x.d).toISOString(), k: x.k, min: num(x.min, 600), vol: num(x.vol, 1e6), pr: num(x.pr, 99), c: Object.fromEntries(Object.entries(x.c || {}).filter(([m]) => /^[a-z]{4,12}$/.test(m)).slice(0, 12).map(([m, q]) => [m, num(q, 60)])) })),
    marcas: (Array.isArray(j.marcas) ? j.marcas : []).slice(0, 8).map((m) => ({ n: txt(m?.n, 60), kg: num(m?.kg, 1000), reps: num(m?.reps, 100), d: txt(m?.d, 10), pct: num(m?.pct, 1000), ses: num(m?.ses, 999) })) };
}
/** Agenda e manchetes vêm de um script na conta Google da própria pessoa. */
export async function lePonte(url, temas) {
  if (!VALE.test(url)) throw new Error("O endereço da ponte precisa terminar em /exec");
  const r = await fetch(`${url}?temas=${encodeURIComponent(temas || "")}`, { signal: AbortSignal.timeout(30000), credentials: "omit" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(await r.text().then((t) => { if (t.trimStart()[0] !== "{") throw new Error("A ponte pediu login: em Quem pode acessar, escolha Qualquer pessoa"); return t; }));
  return {
    agenda: Array.isArray(j.agenda) ? j.agenda.filter((i) => i?.ini && !Number.isNaN(+new Date(i.ini))).map((i) => ({ t: txt(i.t, 120), ini: String(i.ini), fim: String(i.fim), dia: !!i.dia, onde: txt(i.onde, 90) })) : null,
    noticias: Array.isArray(j.noticias) ? j.noticias.filter((n) => /^https:\/\//.test(n?.link)).map((n) => ({ t: txt(n.t, 160), fonte: txt(n.fonte, 40), link: n.link, em: n.em, tema: txt(n.tema, 40) })) : null,
    treino: treinoDoApp(j.treino),
    erro: j.erroAgenda || j.erroNoticias || "",
  };
}
/** Agenda do Google mais a natação, que é montada direto no Garmin Connect e nenhum conector enxerga. Dia com natação já marcada ou já feita não repete. */
export function agendaToda(d) {
  const a = d?.agenda || [], ja = new Set([...a.filter((i) => /nata[cç]|nadar|piscina/i.test(i.t)).map((i) => dia(new Date(i.dia ? `${i.ini.slice(0, 10)}T00:00` : i.ini))), ...(d?.treino?.itens || []).filter((i) => i.s === "natacao").map((i) => i.d)]), lim = Date.now() + 7 * 864e5;
  const n = (d?.natacao?.itens || []).filter((i) => /^\d{4}-\d\d-\d\d$/.test(i?.d) && !ja.has(i.d)).map((i) => { const x = new Date(`${i.d}T${i.hora || "09:30"}`); return { t: txt(i.n, 120), ini: x.toISOString(), fim: new Date(+x + (i.min || 45) * 6e4).toISOString(), dia: false, onde: txt(i.oque, 160) }; }).filter((i) => +new Date(i.ini) < lim);
  return n.length ? [...a, ...n] : d?.agenda;
}
const inicio = (i) => new Date(i.dia ? `${i.ini.slice(0, 10)}T00:00` : i.ini), final = (i) => new Date(i.dia ? `${i.fim.slice(0, 10)}T00:00` : i.fim);
/** O que ainda não acabou, com o dia em que aparece. */
export function proximos(l, agora = new Date()) {
  const h = dia(agora), am = new Date(agora); am.setDate(am.getDate() + 1); const a = dia(am);
  return (l || []).filter((i) => final(i) > agora).map((i) => { const x = inicio(i), k = x < agora ? h : dia(x); return { ...i, x, k, quando: k === h ? "Hoje" : k === a ? "Amanhã" : x.toLocaleDateString("pt-BR", { weekday: "long" }).replace(/^./, (s) => s.toUpperCase()), hora: i.dia ? "dia todo" : x < agora ? "agora" : x.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) }; }).sort((p, q) => (p.k < q.k ? -1 : p.k > q.k ? 1 : q.dia - p.dia || p.x - q.x));
}
/** Uma manchete de cada tema por vez, para nenhum assunto tomar o cartão. */
export function misto(l, n) { const g = {}; for (const i of l || []) (g[i.tema] ||= []).push(i); const s = [], vis = new Set(); for (let k = 0; s.length < n && k < 6; k++) for (const v of Object.values(g)) if (v[k] && !vis.has(v[k].t) && s.length < n) { vis.add(v[k].t); s.push(v[k]); } return s; }
