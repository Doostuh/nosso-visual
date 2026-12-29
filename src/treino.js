import { proximoTreino, quandoPronto, boneco, corDe, RM } from "./corpo.js";
const dias = (a, b) => Math.round((new Date(`${a.slice(0, 10)}T00:00`) - new Date(`${b.slice(0, 10)}T00:00`)) / 864e5), v = (n, c = 1) => n.toFixed(c).replace(".", ",");
/** Resumo dos 7 dias até a última atualização, e o próximo treino de musculação na ordem A a E. */
export function resumoTreino(t) {
  const l = t.itens.filter((i) => { const n = dias(t.em, i.d); return n >= 0 && n < 7; }), soma = (s, k) => l.filter((i) => i.s === s).reduce((a, i) => a + (i[k] || 0), 0);
  const m = t.itens.filter((i) => i.s === "musculacao" && /^Treino [A-E]$/i.test(i.n)).sort((a, b) => (a.d < b.d ? 1 : -1))[0], letra = m?.n.slice(-1).toUpperCase();
  return { n: l.length, min: l.reduce((a, i) => a + i.min, 0), corrida: soma("corrida", "km"), natacao: Math.round(soma("natacao", "km") * 1000), forca: l.filter((i) => i.s === "musculacao").length, proximo: letra ? `Treino ${"ABCDE"["ABCDE".indexOf(letra) + 1] || "A"}` : "", ultimos: [...t.itens].sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 3) };
}
/** Só o que houve: quem não corre nem nada não vê zeros. */
export const semana = (r) => `7 dias: ${[r.corrida ? `${v(r.corrida)} km` : "", r.natacao ? `${r.natacao} m` : "", `${r.forca} ${r.forca === 1 ? "treino" : "treinos"}`].filter(Boolean).join(", ")}`;
export const horas = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` : `${m} min`);
export const detalhe = (i) => (i.s === "natacao" && i.km ? `${Math.round(i.km * 1000)} m` : i.km ? `${v(i.km)} km` : `${i.min} min`);
export const idade = (em, hoje) => { const d = dias(hoje, em); return d <= 0 ? "hoje" : d === 1 ? "ontem" : `há ${d} dias`; };
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (m) => `&#${m.charCodeAt(0)};`);
const curto = (n) => Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
/** Junta o que o app Meu Treino mandou com o que veio do Garmin: a mesma musculação no mesmo dia vira uma só, agora com as cargas reais. */
export function comApp(t, app) {
  if (!app?.sess?.length) return t; t ||= { em: app.em, itens: [], marcas: [], semanas: [], planejados: [] }; const itens = t.itens.map((i) => ({ ...i })), p2 = (n) => String(n).padStart(2, "0"); let novo = 0;
  for (const x of app.sess) { const q = new Date(x.d), d = `${q.getFullYear()}-${p2(q.getMonth() + 1)}-${p2(q.getDate())}`, h = `${p2(q.getHours())}:${p2(q.getMinutes())}`, i = itens.find((y) => y.s === "musculacao" && y.d === d && y.n === `Treino ${x.k}`); novo = Math.max(novo, +q); if (i) { i.h = h; i.carga = x.c; } else itens.push({ d, h, s: "musculacao", n: `Treino ${x.k}`, min: x.min, carga: x.c }); }
  itens.sort((a, b) => (a.d + (a.h || "") < b.d + (b.h || "") ? 1 : -1)); const ult = itens.find((i) => i.s === "musculacao"); return { ...t, itens, ...(ult?.carga && app.prox && { prox: app.prox }), ...(app.plano && { plano: app.plano }), cargas: app.marcas, forca: app.forca, appEm: app.em };
}
/** Tira figurinhas e a distância repetida dos títulos que o Runna põe na agenda. */
export const limpo = (t) => { const s = String(t || "").replace(/[\p{Extended_Pictographic}\ufe0f\u200d]/gu, "").trim(), [a, b] = s.split(/\s+•\s+/); return b && a.toLowerCase().replace(/\s/g, "").includes(b.toLowerCase().replace(/\s/g, "")) ? a : s || String(t || ""); };
const CARDIO = /corrid|\brun\b|runna|long[aã]o|\btiros?\b|intervalad|regenerativ|(?:\d|\b)km\b|nata[cç][aã]o|nadar|piscina/i, NADO = /nata[cç]|nadar|piscina/i;
/** Lembrete de técnica que ele pediu para ver antes de nadar. */
export const TECNICA = "Cotovelo dobrado e antebraço solto. Polegar pela lateral, da coxa à axila; a mão entra na linha do ombro.";
/** Corridas e natação futuras: vêm do Garmin, se estiverem lá, e da agenda do Google (é por ela que o Runna chega). */
export function proximosCardio(t, agenda = [], hoje = "") {
  const l = [...(t?.planejados || []).filter((p) => p.d >= hoje).map((p) => ({ d: p.d, n: p.n, hora: "" })), ...agenda.filter((i) => CARDIO.test(i.t)).map((i) => ({ d: i.k, n: i.t, hora: i.hora === "dia todo" ? "" : i.hora }))], v = new Set();
  return l.filter((x) => { const k = `${x.d}${NADO.test(x.n)}`; return !v.has(k) && v.add(k); }).sort((a, b) => (a.d < b.d ? -1 : 1)).slice(0, 3).map((x) => ({ ...x, n: limpo(x.n), nado: NADO.test(x.n), quando: dias(x.d, hoje) <= 0 ? "Hoje" : dias(x.d, hoje) === 1 ? "Amanhã" : new Date(`${x.d}T12:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "numeric" }).replace(".", "") }));
}
const junta = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l.at(-1)}` : l[0] || "");
/** As três faces do mesmo cartão, no painel e no notch. */
export function face(qual, t, { agenda = [], hoje, icone }) {
  const p = proximoTreino(t.itens, Date.now(), t.prox, t.plano), nova = (m) => m.d && dias(hoje, m.d) >= 0 && dias(hoje, m.d) <= 14;
  if (qual === "proximos") {
    const l = proximosCardio(t, agenda, hoje), nado = l.find((x) => x.nado); return `<div class="tp">${p.k ? `<div>${icone("treino", 17)}<span><b>Treino ${(p.troca || p).k}</b><small>${esc((p.troca || p).nome)}</small></span><em>${p.troca ? `${p.troca.n}%, melhor que o ${p.k}` : `${p.n}% pronto`}</em></div>` : ""}${l.map((x) => `<div>${icone(x.nado ? "gota" : "corrida", 17)}<span><b>${esc(x.quando)}${x.hora ? `, ${esc(x.hora)}` : ""}</b><small title="${esc(x.n)}">${esc(x.n)}</small></span></div>`).join("")}${l.some((x) => !x.nado) ? "" : `<p>Nenhuma corrida marcada. Ligue o calendário do Runna ao Google Agenda para ver aqui.</p>`}<p class="tec">${icone("gota", 14)}${nado ? "" : "Ao nadar: "}${TECNICA}</p></div>`;
  }
  if (qual === "marcas") {
    const s = (t.semanas || []).slice(-8), mx = Math.max(1, ...s.map((x) => x.h)); return `<div class="tm">${(t.marcas || []).slice(0, 4).map((m) => `<div${nova(m) ? ' class="nova"' : ""} title="${m.d ? m.d.split("-").reverse().join("/") : ""}"><small>${esc(m.n)}</small><b>${esc(m.t)}</b>${nova(m) ? "<em>recorde novo</em>" : `<em>${esc((m.d || "").slice(0, 4))}</em>`}</div>`).join("")}</div>${t.cargas?.length ? `<ul class="tg">${t.cargas.slice(0, t.marcas?.length ? 3 : 6).map((m) => `<li title="${esc(m.n)}, ${m.ses} treinos"><span>${esc(m.n)}</span><b>${curto(m.kg)} kg × ${m.reps}</b><em class="${m.pct > 0 ? "sobe" : ""}">${m.pct > 0 ? "+" : ""}${Math.round(m.pct)}%</em></li>`).join("")}</ul><p>${t.forca == null ? "Evolução desde o primeiro treino." : `Força nos últimos 30 dias: <b>${t.forca > 0 ? "+" : ""}${v(t.forca)}%</b>`}</p>` : s.length ? `<div class="ts" role="img" aria-label="Horas de treino por semana">${s.map((x, i) => `<i style="--v:${Math.max(3, Math.round((x.h / mx) * 100))}%"${i === s.length - 1 ? ' class="h"' : ""} title="Semana de ${x.i.slice(8)}/${x.i.slice(5, 7)}: ${v(x.h)} h"></i>`).join("")}</div><p>Horas por semana. ${s.length > 1 ? `Na passada, ${v(s.at(-2).h)} h` : ""}${s.length > 1 && s.at(-2).h >= mx ? ", a maior das últimas 8" : ""}.</p>` : ""}`;
  }
  const c = p.cansados.slice(0, 3), hj = proximosCardio(t, agenda, hoje).find((x) => x.d <= hoje); return `<div class="tc">${boneco(p.R)}<div>${p.k ? `<b class="pr">Treino ${p.k}</b><small>${p.troca ? `Cansado. Prefira o ${p.troca.k}, ${esc(p.troca.nome.toLowerCase())}` : p.n >= 85 ? "Liberado" : p.n >= 65 ? "Liberado, com cuidado" : "Músculos cansados"}</small>` : ""}${hj ? `<small class="hj" title="${esc(hj.n)}">Hoje: ${esc(hj.n)}</small>` : ""}${c.length ? `<ul>${c.map((m) => `<li><i style="background:${corDe(p.R[m].pct)}"></i>${RM[m]}<em>${quandoPronto(p.R[m].h)}</em></li>`).join("")}</ul>` : "<p>Tudo recuperado.</p>"}</div></div>`;
}
export function treinoTxt(t, agenda = [], hoje = "") {
  if (!t) return ""; const r = resumoTreino(t), p = proximoTreino(t.itens, Date.now(), t.prox, t.plano), l = hoje ? proximosCardio(t, agenda, hoje) : [];
  return `Treinos (dados de ${t.em.slice(0, 10)}): ${r.n} em 7 dias, ${horas(r.min)}, ${v(r.corrida)} km de corrida, ${r.natacao} m de natação, ${r.forca} de musculação. ${p.k ? `Próximo de musculação: Treino ${p.k} (${p.nome}), prontidão ${p.n}%${p.troca ? `; músculos dele cansados, melhor o Treino ${p.troca.k} (${p.troca.nome}), ${p.troca.n}%` : ""}. ` : ""}Recuperação estimada: ${p.cansados.length ? p.cansados.map((m) => `${RM[m]} ${p.R[m].pct}%, ${quandoPronto(p.R[m].h)}`).join("; ") : "tudo recuperado"}. ${l.length ? `Corridas e natação marcadas: ${l.map((x) => `${x.quando} ${x.n}`).join("; ")}.` : "Nenhuma corrida ou natação futura marcada na agenda."}${t.marcas?.length ? ` Recordes: ${t.marcas.map((m) => `${m.n} ${m.t}${m.d ? ` em ${m.d}` : ""}`).join("; ")}.` : ""}${t.semanas?.length ? ` Horas por semana, da mais antiga à atual: ${t.semanas.map((s) => v(s.h)).join(", ")}.` : ""}${t.cargas?.length ? ` Cargas no app: melhor série de cada exercício, com a evolução desde o começo: ${t.cargas.map((m) => `${m.n} ${curto(m.kg)} kg por ${m.reps}, ${m.pct > 0 ? "+" : ""}${m.pct}%`).join("; ")}.${t.forca == null ? "" : ` Força geral em 30 dias: ${t.forca}%.`}` : ""} Técnica para o próximo treino de natação: ${TECNICA} Últimos: ${t.itens.slice(0, 7).map((i) => `${i.d} ${i.n}, ${detalhe(i)}${i.r ? `, ${i.r}` : ""}`).join("; ")}.`;
}
