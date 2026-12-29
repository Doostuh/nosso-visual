import { CARGA, PRIM, NOME, FIG } from "./corpo-dados.js";
/** Recuperação muscular com a mesma conta do app Meu Treino: cada estímulo decai com o tempo. Com o resumo do app, usa as séries feitas de verdade; sem ele, as do plano. */
export const RM = { peito: "Peito", ombros: "Ombros", biceps: "Bíceps", triceps: "Tríceps", costas: "Costas", trapezio: "Trapézio", abdomen: "Abdômen", lombar: "Lombar", gluteo: "Glúteos", quadriceps: "Quadríceps", posterior: "Posterior", panturrilha: "Panturrilha" };
const CAP = { peito: 12, ombros: 12, biceps: 8, triceps: 8, costas: 14, trapezio: 8, abdomen: 10, lombar: 8, gluteo: 12, quadriceps: 14, posterior: 12, panturrilha: 10 }, TAU = { peito: 26, ombros: 22, biceps: 20, triceps: 20, costas: 28, trapezio: 20, abdomen: 18, lombar: 30, gluteo: 28, quadriceps: 32, posterior: 32, panturrilha: 22 };
const NADO = { costas: 5, ombros: 5, triceps: 2, peito: 2 };
export const letraDe = (i) => (i.s === "musculacao" && /^Treino ([A-E])$/i.exec(i.n)?.[1].toUpperCase()) || "";
export function recuperacao(itens, agora = Date.now(), plano = null) {
  const F = Object.fromEntries(Object.keys(RM).map((k) => [k, 0]));
  for (const i of itens || []) {
    const t = +new Date(`${i.d}T${i.h || (i.s === "corrida" ? "17:30" : "11:00")}`), h = (agora - t) / 36e5; if (!(h >= 0 && h <= 168)) continue; const soma = (m, q) => { F[m] += q * Math.exp(-h / TAU[m]); }, L = letraDe(i);
    if (i.carga) { for (const [m, q] of Object.entries(i.carga)) if (m in F) soma(m, q); }
    else if (L) { const f = Math.max(0.4, Math.min(1, (i.min || 34) / 34)); for (const [m, q] of Object.entries(plano?.[L]?.c || (plano ? {} : CARGA[L]))) soma(m, q * f); }
    else if (i.s === "corrida" && i.km) { let f = /prova|tiro|interval|ritmo|limiar|subida|fartlek/i.test(i.n) ? 1.35 : 1; if (i.fc) f *= Math.min(1.5, Math.max(0.6, (i.fc - 115) / 35)); const k = i.km * f; soma("quadriceps", k * 0.45); soma("posterior", k * 0.35); soma("gluteo", k * 0.3); soma("panturrilha", k * 0.55); }
    else if (i.s === "natacao" && i.km) for (const [m, q] of Object.entries(NADO)) soma(m, q * i.km);
  }
  return Object.fromEntries(Object.keys(RM).map((m) => [m, { pct: Math.max(0, Math.min(100, Math.round(100 - (F[m] / CAP[m]) * 100))), h: F[m] > 0.15 * CAP[m] ? Math.ceil(TAU[m] * Math.log(F[m] / (0.15 * CAP[m]))) : 0 }]));
}
/** Músculos principais: os do plano que o app mandou, ou os do plano padrão. */
const prim = (k, plano) => { if (!plano) return PRIM[k]; const e = Object.entries(plano[k]?.c || {}).filter(([m]) => m in RM), mx = Math.max(...e.map(([, q]) => q)), l = e.filter(([, q]) => q >= mx * 0.5).map(([m]) => m); return l.length ? l : Object.keys(RM); };
const nota = (k, R, plano) => { const p = prim(k, plano).map((m) => R[m].pct); return Math.round(0.6 * (p.reduce((a, b) => a + b, 0) / p.length) + 0.4 * Math.min(...p)); };
export const quandoPronto = (h, agora = Date.now()) => { if (h <= 0) return "pronto"; if (h < 8) return `em ${h} h`; const d = Math.round((new Date(new Date(agora + h * 36e5).toDateString()) - new Date(new Date(agora).toDateString())) / 864e5); return d <= 0 ? "à noite" : d === 1 ? "amanhã" : `em ${d} dias`; };
/** Próximo da fila A a E, com a prontidão. Se os músculos dele estão cansados e outro treino está bem melhor, sugere a troca. */
export function proximoTreino(itens, agora = Date.now(), prox = "", plano = null) {
  const u = [...(itens || [])].filter(letraDe).sort((a, b) => (a.d + (a.h || "") < b.d + (b.h || "") ? 1 : -1))[0], R = recuperacao(itens, agora, plano), L = plano ? Object.keys(plano).sort() : [..."ABCDE"], nome = (x) => (plano ? plano[x]?.nome || "" : NOME[x]); if (!u) return { R, k: "", cansados: [] };
  const k = (L.includes(prox) && prox) || L[L.indexOf(letraDe(u)) + 1] || L[0], n = nota(k, R, plano), melhor = L.map((x) => [x, nota(x, R, plano)]).sort((a, b) => b[1] - a[1])[0], cansados = Object.keys(RM).filter((m) => R[m].pct < 85).sort((a, b) => R[a].pct - R[b].pct);
  return { R, k, nome: nome(k), n, cansados, atrapalha: prim(k, plano).filter((m) => R[m].pct < 75), troca: n < 70 && melhor[0] !== k && melhor[1] - n >= 12 ? { k: melhor[0], n: melhor[1], nome: nome(melhor[0]) } : null };
}
const cor = (p) => { if (p >= 85) return ""; const t = Math.max(0, Math.min(1, (83 - p) / 63)); return `hsl(${Math.round(44 - 40 * t)} 92% ${Math.round(62 - 5 * t)}%)`; };
export const corDe = cor;
export const boneco = (R) => ["f", "b"].map((l) => `<svg class="fgc" viewBox="${FIG[`v${l}`]}" role="img" aria-label="Músculos, ${l === "f" ? "frente" : "costas"}">${FIG[l].map(([m, d]) => `<path d="${d}"${m ? ` class="m"${cor(R[m].pct) ? ` style="fill:${cor(R[m].pct)}"` : ""}><title>${RM[m]}: ${R[m].pct}%</title></path>` : "/>"}`).join("")}</svg>`).join("");
