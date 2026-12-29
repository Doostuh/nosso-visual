import * as c from "./comum.js";
const { $, icone, esc } = c;
/** Pomodoro completo: focos em série, descanso curto entre eles e um longo no fim do ciclo. Tudo ajustável aqui mesmo. */
const NOMES = { foco: "Foco", curta: "Descanso", longa: "Descanso longo" };
const PADRAO = { foco: 25, curta: 5, longa: 15, ciclos: 4, descansoAuto: true, focoAuto: false, som: true };
const MODELOS = [["Clássico", { foco: 25, curta: 5, longa: 15, ciclos: 4 }], ["Profundo", { foco: 50, curta: 10, longa: 20, ciclos: 3 }], ["Maratona", { foco: 90, curta: 20, longa: 30, ciclos: 2 }]];
const LIM = { foco: [1, 180, 5], curta: [1, 60, 1], longa: [1, 90, 5], ciclos: [2, 8, 1] };

export function criaPomodoro({ palco, aoMudarAltura, abrePainel }) {
  let cfg = {}, ajuste = false;
  const op = () => ({ ...PADRAO, foco: Number(cfg["foco-min"]) || 25, curta: Number(cfg["pausa-min"]) || 5, ...c.dados.pomo });
  const est = () => { const f = c.dados.foco || {}; return { ciclo: 0, ...f, fase: f.fase === "pausa" ? "curta" : NOMES[f.fase] ? f.fase : "foco" }; };
  const dur = (f = est().fase) => 60 * Math.max(1, est().livre && f === est().fase ? est().livre : op()[f]);
  const resta = () => { const f = est(); return f.fim ? Math.max(0, (f.fim - Date.now()) / 1000) : f.resta || dur(f.fase); };
  const total = () => est().total || dur();
  const muda = (o) => c.muda((d) => { d.foco = { ...est(), ...o }; });
  function som(tipo) {
    if (!op().som) return; try { const a = new AudioContext(), N = tipo === "foco" ? [523, 659, 784] : [784, 659, 523]; N.forEach((hz, i) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.17; o.type = "sine"; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.62); }); setTimeout(() => a.close(), 1800); } catch {}
  }
  const conta = (seg) => { const m = Math.round(seg / 60); if (m < 1) return; c.muda((d) => { const k = c.dia(); d.dias[k] = (d.dias[k] || 0) + m; }); };
  const roda = () => { const s = resta(); muda({ fim: Date.now() + s * 1000, total: total(), resta: 0 }); };
  const para = () => muda({ resta: Math.max(1, resta()), fim: 0 });
  /** Vai para outra fase. ligado: já começa contando. */
  const vai = (fase, ciclo, ligado) => { const t = op()[fase] * 60; muda({ fase, ciclo, fim: ligado ? Date.now() + t * 1000 : 0, resta: 0, total: t, livre: 0 }); };
  function segue(completou, ligado) {
    const f = est(), o = op();
    if (f.fase === "foco") { const n = completou ? f.ciclo + 1 : f.ciclo; vai(n >= o.ciclos ? "longa" : "curta", n, ligado ?? o.descansoAuto); }
    else vai("foco", f.fase === "longa" || f.ciclo >= o.ciclos ? 0 : f.ciclo, ligado ?? o.focoAuto);
  }
  function termina() {
    const f = est(); if (f.fase === "foco") { conta(f.total || dur()); c.muda((d) => { const k = c.dia(); d.focos = { ...(d.focos?.dia === k ? d.focos : { dia: k, n: 0 }) }; d.focos.n++; const t = d.tarefas.find((i) => i.id === d.foco.tarefa); if (t) t.pomos = (t.pomos || 0) + 1; }); }
    segue(true); const n = est(); som(n.fase); if (!palco.voz && !("aberto" in $("#notch").dataset)) palco.cena("pomo", { fase: n.fase, t: n.fase === "foco" ? "Hora de voltar ao foco" : f.ciclo + 1 >= op().ciclos ? "Ciclo completo!" : "Foco concluído", s: n.fase === "foco" ? `${op().foco} minutos` : `${NOMES[n.fase]} de ${op()[n.fase]} min${n.fim ? ", já contando" : ""}`, bolas: bolas(), rodando: !!n.fim, faz: (x) => { x === "pula" ? pula() : x === "mais" ? mais(5) : x === "inicia" && roda(); palco.tira(); } }, { dura: 12000 });
  }
  /** Pular foco guarda os minutos já feitos, mas não conta como foco completo. */
  function pula() { const f = est(); if (f.fase === "foco") { const feito = total() - resta(); if (feito >= 60) conta(feito); } const ia = !!f.fim; segue(false, f.fase === "foco" ? ia : ia || op().focoAuto); }
  const mais = (m) => { const f = est(), s = resta() + m * 60; if (s < 60) return; muda({ total: Math.max(s, total() + m * 60), ...(f.fim ? { fim: Date.now() + s * 1000 } : { resta: s }) }); };
  const escolhe = (fase) => { const f = est(); if (f.fase === "foco" && f.fim) { const x = total() - resta(); if (x >= 60) conta(x); } vai(fase, fase === "longa" ? op().ciclos : f.ciclo >= op().ciclos ? 0 : f.ciclo, false); };
  const zera = () => { const f = est(); if (f.fim || f.resta) vai(f.fase, f.ciclo, false); else vai("foco", 0, false); };
  const bolas = () => { const f = est(), n = op().ciclos; return Array.from({ length: n }, (_, i) => `<i class="${i < f.ciclo ? "feita" : i === f.ciclo && f.fase === "foco" ? "vez" : ""}"></i>`).join("") + `<i class="longa${f.fase === "longa" ? " vez" : ""}"></i>`; };

  /* tela */
  $("#pFases").innerHTML = ["foco", "curta", "longa"].map((f) => `<button data-fase="${f}" title="${NOMES[f]}">${{ curta: "Pausa", longa: "Longa" }[f] || NOMES[f]}</button>`).join("");
  $("#pFases").onclick = (e) => { const f = e.target.closest("[data-fase]")?.dataset.fase; if (f) escolhe(f); };
  $("#iniciar").onclick = () => (est().fim ? para() : roda()); $("#zerar").onclick = zera; $("#pPula").onclick = pula; $("#pMenos").onclick = () => mais(-5); $("#pMais").onclick = () => mais(5);
  $("#pAjusta").onclick = () => { ajuste = !ajuste; desenha(); }; $("#pPronto").onclick = () => { ajuste = false; desenha(); };
  const poe = (o) => { const antes = est(), igual = !antes.fim && !antes.resta; c.muda((d) => { d.pomo = { ...op(), ...o }; if (igual) d.foco = { ...est(), total: 0, livre: 0 }; }); };
  $("#pOpcoes").onclick = (e) => {
    const m = e.target.closest("[data-modelo]")?.dataset.modelo, k = e.target.closest("[data-passo]"), l = e.target.closest("[data-liga]")?.dataset.liga; if (m) poe(MODELOS[m][1]); if (l) poe({ [l]: !op()[l] });
    if (k) { const [a, b, p] = LIM[k.dataset.passo], s = Number(k.dataset.v), v = op()[k.dataset.passo]; poe({ [k.dataset.passo]: Math.max(a, Math.min(b, p > 1 ? (s > 0 ? Math.floor(v / p) * p + p : Math.ceil(v / p) * p - p) : v + s)) }); }
  };
  function desenha() {
    const o = op(), passo = (k, n, u) => `<div class="passo"><span>${n}</span><button data-passo="${k}" data-v="-1" aria-label="Diminuir ${n}">${icone("menos", 14)}</button><b>${o[k]}<small>${u}</small></b><button data-passo="${k}" data-v="1" aria-label="Aumentar ${n}">${icone("mais", 14)}</button></div>`, liga = (k, n) => `<button class="liga" role="switch" aria-checked="${!!o[k]}" data-liga="${k}"><span>${n}</span><i></i></button>`;
    $("#pOpcoes").innerHTML = `<div class="modelos">${MODELOS.map(([n, m], i) => `<button data-modelo="${i}" aria-pressed="${Object.keys(m).every((k) => m[k] === o[k])}"><b>${n}</b><small>${m.foco} / ${m.curta} / ${m.longa}</small></button>`).join("")}</div><div class="passos">${passo("foco", "Foco", " min")}${passo("curta", "Descanso", " min")}${passo("longa", "Descanso longo", " min")}${passo("ciclos", "Focos até o longo", "")}</div><div class="ligas">${liga("descansoAuto", "Começar o descanso sozinho")}${liga("focoAuto", "Começar o próximo foco sozinho")}${liga("som", "Som ao terminar")}</div>`;
    $("#foco").toggleAttribute("data-ajuste", ajuste); $("#pAjusta").setAttribute("aria-pressed", String(ajuste)); aoMudarAltura();
  }
  function pinta() {
    const f = est(), r = Math.ceil(resta()), t = total(), on = !!f.fim, tar = c.dados.tarefas.find((i) => i.id === f.tarefa && !i.ok);
    $("#foco").dataset.fase = f.fase; $("#rel").textContent = c.mmss(r); $("#fase").textContent = on ? (f.fase === "foco" ? `Foco ${Math.min(f.ciclo + 1, op().ciclos)} de ${op().ciclos}` : NOMES[f.fase]) : f.resta ? "Pausado" : "Pronto";
    $("#anel").style.strokeDashoffset = String(100 * Math.min(1, Math.max(0, 1 - r / t))); $("#bolas").innerHTML = bolas();
    document.querySelectorAll("#pFases button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fase === f.fase)));
    const b = $("#iniciar"), h = `${icone(on ? "pausa" : "play", 16)}<span>${on ? "Pausar" : f.resta ? "Continuar" : "Iniciar"}</span>`; if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
    $("#pPula").title = f.fase === "foco" ? "Pular para o descanso" : "Pular o descanso"; $("#pPulaTxt").textContent = f.fase === "foco" ? "Pular foco" : "Pular descanso"; $("#zerar").title = f.fim || f.resta ? "Recomeçar esta fase" : "Voltar ao primeiro foco";
    $("#pAlvo").textContent = tar ? tar.t : "Escolha uma tarefa para focar"; $("#pAlvo").toggleAttribute("data-vazio", !tar);
    const k = c.dia(), n = c.dados.focos?.dia === k ? c.dados.focos.n : 0, m = c.dados.dias[k] || 0; $("#pHoje").textContent = `${n} ${n === 1 ? "foco" : "focos"}, ${m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` : `${m} min`} hoje`;
    const d0 = new Date(), sem = Array.from({ length: 7 }, (_, i) => { const d = new Date(d0); d.setDate(d0.getDate() - 6 + i); return [c.dados.dias[c.dia(d)] || 0, d]; }), mx = Math.max(60, ...sem.map((x) => x[0])), hs = sem.map(([v, d], i) => `<i class="${i === 6 ? "h" : ""}" title="${d.toLocaleDateString("pt-BR", { weekday: "long" })}: ${v} min" style="--v:${Math.max(6, Math.round((100 * v) / mx))}%"></i>`).join(""); if ($("#pSemana").dataset.h !== hs) { $("#pSemana").dataset.h = hs; $("#pSemana").innerHTML = hs; }
  }
  /** Clique no nome da tarefa escolhe em qual você está focando. */
  const mira = (id) => muda({ tarefa: est().tarefa === id ? "" : id });
  setInterval(() => { if (est().fim && est().fim <= Date.now()) termina(); }, 500);
  return {
    pinta, desenha, mira, alvo: () => est().tarefa, configura: (v) => { cfg = v; desenha(); pinta(); }, rodando: () => !!est().fim, faixa: () => { const f = est(); return { fase: f.fase, txt: `${NOMES[f.fase]} ${c.mmss(Math.ceil(resta()))}`, p: 1 - resta() / total() }; },
    focando: () => est().fase === "foco" && !!est().fim,
    /** Modo estudo: começa um foco, saindo da pausa se for o caso. */
    estuda() { if (est().fase !== "foco") vai("foco", est().ciclo >= op().ciclos ? 0 : est().ciclo, true); else if (!est().fim) roda(); pinta(); },
    /** Guarda os minutos já feitos e para. */
    encerra() { const f = est(); if (f.fase === "foco" && (f.fim || f.resta)) { const s = total() - resta(); if (s >= 60) conta(s); } vai("foco", 0, false); pinta(); },
    comando(a, min) { if (a === "zerar") zera(); else if (a === "pular") pula(); else if (a === "pausar") est().fim && para(); else { if (min > 0) { const m = Math.min(180, Math.max(1, min)); muda({ fase: "foco", fim: 0, resta: 0, livre: m, total: m * 60 }); } if (!est().fim) roda(); } pinta(); return `${NOMES[est().fase]}, ${c.mmss(Math.ceil(resta()))} no relógio, ${est().fim ? "contando" : "parado"}. Foco ${Math.min(est().ciclo + 1, op().ciclos)} de ${op().ciclos}.`; },
  };
}
