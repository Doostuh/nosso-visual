/** Bateria de fone, mouse e teclado: só os que estão ligados por Bluetooth e informam a carga ao Windows. */
const FONE = /fone|buds|pods|head|ear|airdots|tune|jbl|soundcore/i, RATO = /mouse|\bmx (master|anywhere)|\bm\d{3}\b/i, TECLA = /teclado|keyboard|\bkeys\b|\bk\d{3}\b/i;
export function tipoDe(d) {
  const m = d.classRaw ? (d.classRaw >> 8) & 31 : 0, s = (d.classRaw >> 6) & 3, a = d.appearanceRaw || 0, g = a >> 6;
  if (a === 961 || (m === 5 && s === 1)) return "teclado"; if (a === 962 || (m === 5 && s === 2)) return "mouse"; if (m === 4 || g === 37) return "fone";
  return TECLA.test(d.name) ? "teclado" : RATO.test(d.name) ? "mouse" : FONE.test(d.name) ? "fone" : "bluetooth";
}
/** O mesmo aparelho pode aparecer duas vezes (Bluetooth comum e de baixa energia): fica um só, com a menor carga. */
export function aparelhos(l) {
  const v = new Map(); for (const d of l || []) { if (!d.connected || d.batteryLevel == null) continue; const n = String(d.name || "Aparelho").replace(/^LE[-_ ]/i, "").trim(), k = n.toLowerCase(), x = v.get(k), q = Math.max(0, Math.min(100, Math.round(d.batteryLevel))); if (!x || q < x.q) v.set(k, { k, n, q, ic: x && x.ic !== "bluetooth" ? x.ic : tipoDe(d) }); }
  return [...v.values()].sort((a, b) => a.q - b.q);
}
/** Avisa uma vez ao chegar em 20%, e só volta a avisar depois de recarregar. Devolve quem avisar agora. */
export function baixas(l, avisados) { for (const a of l) if (a.q > 35) avisados.delete(a.k); return l.filter((a) => a.q <= 20 && !avisados.has(a.k)); }
