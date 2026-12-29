import { dia } from "./comum.js";
import { proximos, agendaToda } from "./ponte.js";
import { proximosCardio, limpo } from "./treino.js";
const NADO = /nata[cç]|nadar|piscina/i, hora = (h) => `${h}h`;
export const temCorrida = (d, agora) => { const k = dia(agora); return proximosCardio(d.treino || { itens: [] }, proximos(d.agenda, agora), k).find((x) => x.d === k && !x.nado) && !(d.treino?.itens || []).some((i) => i.s === "corrida" && i.d === k) ? proximosCardio(d.treino || { itens: [] }, proximos(d.agenda, agora), k).find((x) => x.d === k && !x.nado) : null; };
/** Escolhe no máximo um aviso útil para agora. Cada um tem hora para valer e aparece uma vez só. */
export function escolhe({ d, horas = null, agora = new Date(), feitos = [], leve = "óculos, touca e nadadeira", fecho = false }) {
  const hj = dia(agora), h = agora.getHours() + agora.getMinutes() / 60, novo = (a) => a && !feitos.includes(a.id) && a, ag = proximos(agendaToda(d), agora), l = [];
  const nado = ag.find((i) => !i.dia && NADO.test(i.t) && i.x - agora <= 65 * 6e4 && i.x - agora >= 20 * 6e4); if (nado) l.push({ id: `nado-${nado.k}`, ic: "gota", t: `${limpo(nado.t)} às ${nado.hora}`, s: `Leve ${leve}` });
  const run = temCorrida(d, agora); if (run && horas) {
    const hoje = horas.filter((x) => x.d === hj && x.h >= Math.floor(h) && x.h <= 21), molha = hoje.filter((x) => x.p >= 55).map((x) => x.h);
    if (molha.length && h >= 8 && h < 20) { let fim = molha[0]; while (molha.includes(fim + 1)) fim++; const seco = Math.floor(h) + 1 < molha[0], depois = fim < 20; if (molha[0] - h <= 5 || h >= 13) l.push({ id: `corrida-${hj}`, ic: "chuva", t: `Chuva ${molha[0] <= h ? "até" : `das ${hora(molha[0])} às`} ${hora(fim + 1)}`, s: `${run.n}: ${seco ? `melhor antes das ${hora(molha[0])}` : depois ? `melhor depois das ${hora(fim + 1)}` : "hoje está difícil na rua"}` }); }
    else if (!molha.length && h >= 16 && h < 19.5) l.push({ id: `corrida-${hj}`, ic: "corrida", t: `Corrida de hoje: ${run.n}`, s: "Sem chuva prevista até a noite" });
  }
  if (!fecho && h >= 20 && h < 23) {
    const am = new Date(agora); am.setDate(am.getDate() + 1); const k = dia(am), cedo = ag.find((i) => i.k === k && !i.dia && i.x.getHours() + i.x.getMinutes() / 60 <= 10.5); if (cedo) l.push({ id: `vespera-${k}`, ic: "agenda", t: `Amanhã, ${cedo.hora}: ${limpo(cedo.t)}`, s: NADO.test(cedo.t) ? `Já separe ${leve}` : cedo.onde || "É o primeiro compromisso do dia" });
    let n = 0; const x = new Date(agora); for (x.setDate(x.getDate() - 1); d.dias?.[dia(x)] >= 5; x.setDate(x.getDate() - 1)) n++; if (n >= 2 && (d.dias?.[hj] || 0) < 5 && h < 22.5) l.push({ id: `sequencia-${hj}`, ic: "alvo", t: `Sequência de ${n} dias de estudo`, s: "Um foco curto hoje ainda mantém" });
  }
  return l.find(novo) || null;
}
