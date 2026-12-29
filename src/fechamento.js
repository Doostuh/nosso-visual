import { dia, muda } from "./comum.js";
import { proximos, agendaToda } from "./ponte.js";
import { limpo } from "./treino.js";
const dura = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}` : `${m} min`), soma = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
/** Atrasadas: venceram até agora e não se repetem. A que ainda vai tocar hoje fica quieta, e mexer na repetida apagaria a repetição no Todoist. */
export const vencidas = (d, agora = new Date()) => (d.tarefas || []).filter((t) => !t.ok && !t.rep && ((t.quando && new Date(t.quando) <= agora) || (!t.quando && t.dia && t.dia <= dia(agora))));
export function fechamento(d, agora = new Date()) {
  const hj = dia(agora), min = Math.round(d.dias?.[hj] || 0), feitas = (d.tarefas || []).filter((t) => t.ok && t.em === hj), l = []; let n = min >= 5 ? 1 : 0; for (let x = soma(agora, -1); d.dias?.[dia(x)] >= 5; x = soma(x, -1)) n++;
  l.push({ ic: "livro", t: "Estudo", v: min ? dura(min) : "Sem foco hoje", s: n >= 2 ? (min >= 5 ? `${n} dias seguidos` : `um foco ainda mantém ${n} dias`) : "" });
  const tr = (d.treino?.itens || []).filter((i) => i.d === hj); if (tr.length) l.push({ ic: "treino", t: "Treino", v: tr.map((i) => limpo(i.n)).join(" e "), s: tr.reduce((a, i) => a + (i.min || 0), 0) ? dura(Math.round(tr.reduce((a, i) => a + (i.min || 0), 0))) : "" });
  l.push({ ic: "ok", t: "Tarefas", v: feitas.length ? feitas.map((t) => t.t).join(", ") : "Nenhuma concluída", s: feitas.length > 1 ? `${feitas.length} feitas` : "" });
  const k = dia(soma(agora, 1)), am = proximos(agendaToda(d), agora).filter((i) => i.k === k), p = am.find((i) => !i.dia) || am[0]; l.push({ ic: "agenda", t: "Amanhã", v: p ? limpo(p.t) : "Nada marcado", s: p && !p.dia ? p.hora : "" });
  return { l, atras: vencidas(d, agora), vazio: !min && !feitas.length && !tr.length && !p && !vencidas(d, agora).length };
}
/** Passa as atrasadas para amanhã, na mesma hora. O painel leva a data nova ao Todoist. */
export function passa(ids, agora = new Date()) {
  const k = dia(soma(agora, 1)); let n = 0; muda((d) => { for (const t of d.tarefas) if (ids.includes(t.id) && !t.ok) { if (t.quando) t.quando = `${k}T${t.quando.slice(11, 16)}`; else t.dia = k; delete t.avisada; if (t.tid) t.data = true; n++; } }); return n;
}
