import { criaEstudo } from "./estudo.js";
import { GPT } from "./openai.js";
import { particular, local, pensa } from "./sugestao.js";
import * as c from "./comum.js";
import { Palco, leAviso } from "./palco.js";
import { criaLousa } from "./lousa.js";
import { criaPomodoro } from "./pomodoro.js";
import { aparelhos, baixas } from "./aparelhos.js";
import { criaInicio, criaNovidades } from "./inicio.js";
import { criaAssistente } from "./assistente.js";
const { $, icone, chama, C, Ev, esc } = c;
const w = c.Widget.self;
await w.init({ saveAndRestoreLastRect: false, useThemes: false });

let altJanela = 270, altPainel = 252, voltaJanela = 0; const LARG = 520, ALT = 270, notch = $("#notch");
let cfg = {}, media = null, saida = null, entrada = null, radios = [], arrastaVol = false, fecha;
const tempo = new c.Tempo();
document.querySelectorAll("[data-i]").forEach((e) => (e.innerHTML = icone(e.dataset.i, Number(e.dataset.t) || 18)));

let cobrindo = null;
async function posiciona() {
  if (cobrindo) return w.setPosition(cobrindo);
  const m = await c.monitorPrincipal(); if (!m) return;
  const L = Math.round(LARG * m.scaleFactor), A = Math.round(altJanela * m.scaleFactor), x = Math.round((m.rect.left + m.rect.right - L) / 2);
  await w.setPosition({ left: x, top: m.rect.top, right: x + L, bottom: m.rect.top + A });
}
let abaAtual = "musica";
function aba(n) {
  document.querySelectorAll("[data-aba]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.aba === n)));
  document.querySelectorAll(".pagina").forEach((p) => (p.hidden = p.id !== n)); abaAtual = n; onda();
}
document.querySelectorAll("[data-aba]").forEach((b) => (b.onclick = () => aba(b.dataset.aba)));
const palco = new Palco(notch, w); let altPalco = 0;
/** A janela transparente cresce só enquanto precisa; o painel tem a altura do conteúdo da aba. */
function janelaPara() { const h = "aberto" in notch.dataset ? altPainel : altPalco, q = h > 262 ? 570 : ALT; clearTimeout(voltaJanela); if (q > altJanela) { altJanela = q; posiciona(); } else if (q < altJanela) voltaJanela = setTimeout(() => { altJanela = q; posiciona(); }, 700); }
palco.aoMedir = (h) => { altPalco = h; janelaPara(); };
new ResizeObserver(([e]) => { const h = Math.ceil(e.borderBoxSize[0].blockSize); if (h < 60) return; altPainel = Math.min(552, h); notch.style.setProperty("--ah", `${altPainel}px`); janelaPara(); }).observe($(".dentro"));
let preso = 0;
function abre(v, atraso = 260) { if (v && palco.ativo) return; if (!v && Date.now() < preso) atraso = Math.max(atraso, preso - Date.now()); clearTimeout(fecha); if (v) { notch.dataset.aberto = ""; janelaPara(); onda(); } else fecha = setTimeout(() => { if (!["nova", "pedido"].includes(document.activeElement?.id) && !ia.ocupado()) { delete notch.dataset.aberto; janelaPara(); onda(); } }, atraso); }
for (const i of ["#nova", "#pedido"]) $(i).addEventListener("blur", () => { if (!notch.matches(":hover")) abre(false); });

/* lousa: enquanto há riscos, a janela transparente do notch cobre o monitor do navegador */
let focado = null;
const lousa = criaLousa({
  async cobre(q) { const x = q ? q.l + q.w / 2 : NaN, y = q ? q.t + q.h / 2 : NaN, l = await c.monitores(), m = l.find((i) => x >= i.rect.left && x < i.rect.right && y >= i.rect.top && y < i.rect.bottom) || (await c.monitorPrincipal()); cobrindo = { ...m.rect }; await posiciona(); const larg = m.rect.right - m.rect.left; for (let k = 0; k < 20 && Math.abs(innerWidth * devicePixelRatio - larg) > 4; k++) await new Promise((r) => setTimeout(r, 50)); lousa.el.classList.add("solido"); return m.rect; },
  solta() { lousa.el.classList.remove("solido"); if (cobrindo) { cobrindo = null; posiciona(); } },
  naFrente: (id) => !focado || focado.id === id || /seelen/i.test(focado.exe || ""), falando: () => ia.falando(), navega: (f) => ia.navega(f), sumiu: () => ia.fimDaLousa(), resumo: () => ia.resumoDaLousa(), mais: (p) => ia.maisDaLousa(p), respondeu: (ok, t) => ia.respondeu(ok, t),
});
/* assistente */
const ia = criaAssistente(w, {
  palco, midia: () => media, saida: () => saida, aba,
  mostra(v, tempo) { if (tempo) preso = Date.now() + tempo; if (v) abre(true); else if (!notch.matches(":hover")) abre(false, tempo); },
  guia: () => guia, lousa, foco: (a, min) => pomo.comando(a, min), estudo: () => estudo, livre: () => vago() && Date.now() - c.mexeu < 9e4 && !estudo.segura(),
});
const guia = criaInicio({ palco, w, livre: () => vago() }), sabePainel = async (v) => guia.configura(v, (await c.Settings.getAsync().catch(() => null))?.inner?.byWidget?.["@velozo/painel"]);
const pomo = criaPomodoro({ palco, aoMudarAltura: () => {} });
/* modo estudo */
const vago = () => !palco.ativo && !("aberto" in notch.dataset) && !notch.hasAttribute("data-some") && !cobrindo && !ia.ocupado();
const estudo = criaEstudo({
  cfg: () => cfg, midia: () => media, youtube: (b) => ia.youtube(b), abriu: () => ia.abriu(), focando: () => pomo.focando(), correndo: () => pomo.rodando(), ocupado: () => !vago(), naPausa: () => palco.nome === "pomo" && !palco.voz,
  foco: (a) => (a === "estudar" ? pomo.estuda() : pomo.encerra()), pinta: () => { const on = estudo.ligado(), b = $("#pEstudo"); b.setAttribute("aria-pressed", String(on)); b.title = on ? "Desligar o modo estudo" : "Ligar o modo estudo"; },
  cartao: (o) => { if (!palco.voz) palco.cena("util", { ic: "livro", ...o, faz: () => palco.tira() }, { dura: 5000 }); },
  mostraGuardadas: (l) => palco.cena("guardadas", { l, faz: (f) => { const k = l[Number(f.slice(4))]?.k; if (f.startsWith("ver:") && conversas.has(k)) mostraConversa(k); else palco.tira(); } }, { dura: 25000 }),
});
$("#pEstudo").onclick = () => { abre(false, 0); estudo.troca(); }; estudo.pinta();
/* música */
const hms = (t) => (t >= 3600 ? `${Math.floor(t / 3600)}:${String(Math.floor((t % 3600) / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}` : c.mmss(t));
const N_ONDA = 44; $("#onda").innerHTML = "<i></i>".repeat(N_ONDA); const barrasOnda = [...$("#onda").children]; let largaOnda = null, ligandoOnda = false;
/** Onda real do som, só enquanto a aba está aberta. */
async function onda() {
  const quer = "aberto" in notch.dataset && abaAtual === "musica"; if (ligandoOnda || quer === !!largaOnda) return; ligandoOnda = true;
  try { if (quer) { const f = await c.subscribe(Ev.MediaWaveform, ({ payload }) => { const l = payload?.frequencies; if (!l?.length) return; $("#onda").dataset.viva = ""; barrasOnda.forEach((b, i) => { const k = Math.floor(Math.pow(i / N_ONDA, 1.6) * l.length * 0.75), v = (Number(l[k]) + 92) / 72; b.style.transform = `scaleY(${Math.max(0.07, Math.min(1, v || 0)).toFixed(3)})`; }); }); largaOnda = typeof f === "function" ? f : () => {}; } else { largaOnda(); largaOnda = null; delete $("#onda").dataset.viva; } } catch (e) { console.warn("Onda:", String(e).slice(0, 120)); } ligandoOnda = false;
}
let capaAtual, faixaAtual = null;
const livre = () => !palco.ativo && !("aberto" in notch.dataset) && !notch.hasAttribute("data-some") && !notch.hasAttribute("data-fino");
async function mostraMusica(l) {
  media = c.musicaAtual(l); tempo.recebe(media);
  const url = c.urlArquivo(media?.thumbnail);
  $("#titulo").textContent = media?.title || "Nada tocando";
  $("#artista").textContent = media ? media.author || "" : "Abra o Spotify, o YouTube ou outro player"; $("#player").textContent = media?.owner?.name || "";
  const pula = !!media?.availableControls.seek && tempo.total > 0; $("#menos10").hidden = $("#mais10").hidden = !pula; $("#musica").toggleAttribute("data-vazio", !media);
  $("#tocar").innerHTML = icone(media?.playing ? "pausa" : "play", 22);
  $("#ant").disabled = !media?.availableControls.previous; $("#prox").disabled = !media?.availableControls.next; $("#tocar").disabled = !media;
  $("#pos").disabled = !media?.availableControls.seek || !tempo.total;
  notch.toggleAttribute("data-tocando", !!media?.playing);
  const faixa = media?.playing ? `${media.title}|${media.author}` : "", primeira = faixaAtual === null;
  if (primeira) faixaAtual = faixa; else if (faixa && faixa !== faixaAtual) { faixaAtual = faixa; if (cfg.espiar !== false) setTimeout(() => { if (faixaAtual === faixa && media?.playing && livre()) palco.cena("musica", { t: media.title, a: media.author || media.owner?.name || "", capa: c.urlArquivo(media.thumbnail) }, { dura: 3800 }); }, 700); }
  if (url !== capaAtual) {
    capaAtual = url;
    document.querySelectorAll(".capa").forEach((e) => { e.style.backgroundImage = url ? `url("${url.replace(/"/g, "%22")}")` : ""; e.innerHTML = url ? "" : icone("musica", 16); });
    const cor = await c.corDaCapa(url); if (url === capaAtual) notch.style.setProperty("--cor", cor || "20 24 34");
  }
  pinta();
}
$("#ant").onclick = () => media && chama(C.MediaPrev, { id: media.umid });
$("#prox").onclick = () => media && chama(C.MediaNext, { id: media.umid });
$("#tocar").onclick = () => media && chama(C.MediaTogglePlayPause, { id: media.umid });
const salta = (s) => media && chama(C.MediaSeek, { id: media.umid, position: Math.round(Math.max(0, Math.min(tempo.total - 1, tempo.agora + s)) * 1e9) }); $("#menos10").onclick = () => salta(-10); $("#mais10").onclick = () => salta(10); $("#mMudo").onclick = () => $("#c-som").click();
$("#pos").onchange = (e) => media && chama(C.MediaSeek, { id: media.umid, position: Math.round((e.target.value / 1000) * tempo.total * 1e9) });

/* som, microfone, rádios */
const fundo = (e) => e.style.setProperty("--p", `${(100 * e.value) / e.max}%`);
function mostraSom([ent, sai]) {
  saida = sai.find((d) => d.isDefaultMultimedia); entrada = ent.find((d) => d.isDefaultMultimedia);
  if (saida && !arrastaVol) { const v = $("#vol"); v.value = Math.round(saida.volume * 100); fundo(v); $("#volN").textContent = v.value; }
  $("#vol").disabled = !saida; $("#mMudo").innerHTML = icone(saida?.muted ? "mudo" : "som", 17); $("#mMudo").disabled = !saida;
  liga("som", !!saida && !saida.muted, saida ? (saida.muted ? "Mudo" : "Ligado") : "Sem saída");
  liga("mic", !!entrada && !entrada.muted, entrada ? (entrada.muted ? "Mudo" : "Ligado") : "Sem microfone");
}
$("#vol").onpointerdown = () => (arrastaVol = true); addEventListener("pointerup", () => (arrastaVol = false));
$("#vol").oninput = (e) => { fundo(e.target); $("#volN").textContent = e.target.value; if (saida) chama(C.SetVolumeLevel, { deviceId: saida.id, sessionId: null, level: e.target.value / 100 }); };
function liga(id, on, txt) { const b = $(`#c-${id}`); b.setAttribute("aria-pressed", String(on)); $("small", b).textContent = txt; }
function mostraRadios(l) {
  radios = l;
  for (const [id, k] of [["wifi", "WiFi"], ["bt", "Bluetooth"]]) { const r = l.find((i) => i.kind === k); $(`#c-${id}`).disabled = !r; liga(id, !!r?.isEnabled, r ? (r.isEnabled ? "Ligado" : "Desligado") : "Não encontrado"); }
}
const radio = (k) => { const r = radios.find((i) => i.kind === k); if (r) chama(C.SetRadioState, { kind: k, enabled: !r.isEnabled }); };
$("#c-wifi").onclick = () => radio("WiFi"); $("#c-bt").onclick = () => radio("Bluetooth");
$("#c-som").onclick = () => saida && chama(C.MediaToggleMute, { deviceId: saida.id, sessionId: null });
$("#c-mic").onclick = () => entrada && chama(C.MediaToggleMute, { deviceId: entrada.id, sessionId: null });
let noite = false; const mostraNoite = (v) => { noite = !!v; liga("noite", noite, noite ? "Ligada" : "Desligada"); };
$("#c-noite").onclick = async () => { await chama(C.SystemSetNightLightEnabled, { enabled: !noite }); mostraNoite(await chama(C.SystemGetNightLightEnabled)); };
function mostraBateria(l) { const b = l[0]; $("#c-bat").hidden = !b; if (b) liga("bat", b.state.toLowerCase() === "charging", `${Math.round(b.percentage)}%${b.state.toLowerCase() === "charging" ? ", carregando" : ""}`); }

/* bateria de fone, mouse e teclado */
let ligados = []; const avisados = new Set((() => { try { return JSON.parse(localStorage.getItem("bat-avisos") || "[]"); } catch { return []; } })());
function mostraAparelhos(l) {
  if (l) ligados = aparelhos(l); const v = cfg["bateria-aparelhos"] === false ? [] : ligados.slice(0, 4), e = $("#aparelhos"); e.hidden = !v.length;
  e.innerHTML = v.map((a) => `<span class="${a.q <= 20 ? "fraco" : ""}" title="${esc(a.n)}">${icone(a.ic, 16)}<em>${esc(a.n)}</em><b>${a.q}%</b></span>`).join("");
}
function avisaBateria() {
  if (cfg["bateria-aparelhos"] === false || !ligados.length || !vago()) return; const antes = avisados.size, a = baixas(ligados, avisados)[0]; if (a) { avisados.add(a.k); palco.cena("util", { ic: a.ic, t: `Bateria em ${a.q}%`, s: a.n, faz: () => palco.tira() }, { dura: 9000 }); }
  if (a || avisados.size !== antes) try { localStorage.setItem("bat-avisos", JSON.stringify([...avisados])); } catch {}
}
setInterval(avisaBateria, 5000);
c.permiteDigitar(w, $("#nova"));
$("#lista").onclick = (e) => { const id = e.target.closest("[data-id]")?.dataset.id; if (id) e.target.closest(".apagar") ? c.apaga(id) : e.target.closest(".caixa") ? c.marca(id) : pomo.mira(id); };

function pinta() {
  pomo.pinta(); const f = pomo.rodando() ? pomo.faixa() : null, m = $("#miniAnel"); m.toggleAttribute("hidden", !f); if (f) { m.dataset.fase = f.fase; m.querySelector(".vai").style.strokeDashoffset = String(100 * f.p); }
  const ja = new Date(), poe = (e, t) => e.textContent !== t && (e.textContent = t), ocupa = f ? f.txt : media?.playing ? media.title || "" : ""; notch.toggleAttribute("data-ocupa", !!ocupa); poe($("#mini"), ocupa);
  for (const e of ["#mHora", "#aHora"]) poe($(e), ja.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })); for (const e of ["#mData", "#aData"]) poe($(e), ja.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" }).replaceAll(".", "").replaceAll(" de ", " "));
  if ("aberto" in notch.dataset) {
    $("#t0").textContent = media ? hms(tempo.agora) : ""; $("#t1").textContent = tempo.total ? `-${hms(tempo.total - tempo.agora)}` : "";
    const p = $("#pos"); if (!p.matches(":active")) { p.value = tempo.total ? (1000 * tempo.agora) / tempo.total : 0; fundo(p); }
  }
}
c.aoMudar(() => {
  const l = [...c.dados.tarefas].sort((a, b) => a.ok - b.ok), alvo = pomo.alvo();
  $("#lista").innerHTML = l.map((t) => `<li data-id="${t.id}" class="${t.id === alvo && !t.ok ? "mira" : ""}"><button class="caixa" role="checkbox" aria-checked="${t.ok}" aria-label="${esc(t.t)}">${t.ok ? icone("ok", 12) : ""}</button><span title="Focar nesta tarefa">${esc(t.t)}</span>${t.pomos ? `<small class="pm" title="Focos concluídos">${t.pomos}</small>` : ""}${c.hora(t)}<button class="apagar" aria-label="Apagar tarefa">${icone("x", 13)}</button></li>`).join("") || '<li class="vazio">Nenhuma tarefa ainda.</li>';
  pinta();
});

/* some em tela cheia; encolhe sobre janela maximizada */
function janela(a) {
  focado = a; viuApp(a);
  const daqui = !principal || a.monitor === principal.id;
  if (!daqui) return;
  // a área de trabalho também ocupa a tela toda, mas não é um app em tela cheia
  const mesa = ["Progman", "WorkerW"].includes(a.class);
  notch.toggleAttribute("data-some", !!a.isFullscreened && !mesa);
  notch.toggleAttribute("data-fino", !!a.isMaximized && cfg.encolher !== false); notch.toggleAttribute("data-hora", cfg["hora-fino"] === true);
}
let principal = await c.monitorPrincipal();
let chaveAntes;
await c.config(w, (v) => { cfg = v; mostraAparelhos(); sabePainel(v); pomo.configura(v); pinta(); const k = JSON.stringify([v["gemini-chave"], v["openai-chave"], v["openai-modelo"], v.nome, v["nome-outro"], v.escutar, v.falar, v["falar-texto"], v.olhos, v["ver-navegador"], v["ao-vivo"], v["voz-ia"], v["modelo-voz"], v["fim-silencio"], v["aviso-agenda"], v.controlar, v["busca-chave"], v.interesses, v.modelo, v.pessoa]); if (k !== chaveAntes) { chaveAntes = k; ia.configura(v); } });
await posiciona();
await c.subscribe(Ev.SystemMonitorsChanged, async () => { principal = await c.monitorPrincipal(); posiciona(); });
await c.areaClicavel(w, (el) => abre(!!el && !lousa.el.contains(el)), (dx, dy) => ia.olhos.olha(dx, dy - 15));
/* mensagens e avisos do Windows: ficam só na memória. Para a IA vai só conversa pessoal, e só para sugerir resposta */
let vistos = null, aberta = null; const filaAvisos = [], conversas = new Map(), chaveDe = (n) => `${n.umid}|${n.t}`;
const usa = async (n, args, tipo, dados = {}) => { try { await c.invoke(C.ActivateNotification, { id: n.id, umid: n.umid, args, activationType: tipo, inputData: dados }); return true; } catch (e) { console.warn("Aviso:", String(e).slice(0, 160)); return false; } };
const tempoDe = (n) => Math.min(22000, 8000 + n.s.length * 45 + (n.fotos.length ? 4000 : 0));
const quemIA = () => ({ chave: cfg["gemini-chave"]?.trim(), modelo: "", ...(cfg["openai-chave"]?.trim() && { openai: cfg["openai-chave"].trim(), gpt: GPT.rapido }) });
let relogioSug = 0, envio = 0;
/** Com a chave da OpenAI, sugere sozinho. Só com o Gemini gratuito, espera o clique. Conversa de trabalho usa a sugestão local. */
function sugere(k, clicou) {
  clearTimeout(relogioSug); clearTimeout(envio); const v = conversas.get(k), alvo = v?.msgs.at(-1); if (cfg.sugerir === false || !v?.n.responde || !alvo || alvo.eu) return palco.sugestao(null);
  const poe = (t) => { v.sug = t; v.sugDe = alvo; if (aberta === k && v.msgs.at(-1) === alvo) palco.sugestao(t ? { t } : null); }; if (v.sugDe === alvo) return poe(v.sug);
  const ia = quemIA(); if (!particular(v.n, v.msgs, cfg["conversas-fora"]) || (!ia.chave && !ia.gpt)) return poe(local(v.msgs)); if (!ia.gpt && !clicou) return palco.sugestao({ pede: true });
  palco.sugestao({ espera: true }); relogioSug = setTimeout(async () => { let t = ""; try { t = await pensa(ia, v.n, v.msgs, cfg.pessoa); console.info("[aviso] sugestão pronta"); } catch (e) { console.warn("[aviso] sugestão falhou:", e.status || e.name); t = local(v.msgs); } poe(t); }, clicou ? 0 : 900);
}
async function responde(k, t) {
  const v = conversas.get(k), x = v.n, b = x.responde?.botao, m = { eu: true, t }; clearTimeout(envio); v.msgs.push(m); v.em = Date.now(); const pinta = (d) => { if (aberta === k && palco.nome === "mensagem") palco.fio(v.msgs.slice(-12), d); }; palco.sugestao(null); pinta(9000);
  m.falhou = !(b && (await usa(x, b["@arguments"], b["@activationType"], { [x.responde.campo]: t }))); if (m.falhou) pinta(12000); else limpa(daConversa(k));
}
function mostraConversa(k) {
  const v = conversas.get(k), n = v.n; aberta = k;
  palco.cena("mensagem", { ...n, msgs: v.msgs.slice(-12), prontas: String(cfg["respostas-prontas"] ?? "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 4), faz: async (f, t) => {
    if (f === "responde") return responde(k, t); if (f === "sugere") return sugere(k, true); if (f === "desfaz") { clearTimeout(envio); return palco.sugestao({ t: v.sug }); }
    if (f === "mandasug") { const s = v.sug; palco.sugestao({ t: s, enviando: true }); envio = setTimeout(() => responde(k, s), 3000); return; }
    if (f.startsWith("acao")) { const a = v.n.acoes[Number(f.slice(4))]; if (a) usa(v.n, a["@arguments"], a["@activationType"]); } if (f === "abre") usa(v.n, v.n.lanca, v.n.tipo); limpa(daConversa(k)); palco.tira();
  } }, { dura: tempoDe(n) }).then(() => { palco.fila(filaAvisos.length); sugere(k); });
}
function proximoAviso() {
  if (palco.ativo || "aberto" in notch.dataset || notch.hasAttribute("data-some")) return; aberta = null; let a; while ((a = filaAvisos.shift()) && Date.now() - a.em > 12e4); if (a) mostraConversa(a.k);
}
palco.aoSair = () => { aberta = null; clearTimeout(envio); setTimeout(proximoAviso, 500); };
/* A barra conta os avisos parados na central do Windows. Aviso que já foi visto sai de lá. */
let contaZap = "", central = [], limpando = Promise.resolve(), relogioLimpa = 0;
function limpa(quais) { const l = central.filter(quais).map((a) => a.id); if (!l.length) return; central = central.filter((a) => !l.includes(a.id)); console.info("[aviso] tirando", l.length, "da central"); limpando = limpando.then(async () => { for (const id of l) await c.invoke(C.NotificationsClose, { id }).catch(() => {}); }); }
const doApp = (a) => (n) => !!a && ((!!a.umid && n.appUmid === a.umid) || (!!a.exe && c.liso(String(a.exe).split(/[\\/]/).pop().replace(/\.exe$/i, "")).split(".")[0] === c.liso(n.appName)));
/** Abriu o aplicativo e ficou nele: os avisos dele foram vistos. */
function viuApp(a) { clearTimeout(relogioLimpa); relogioLimpa = setTimeout(() => { if (focado === a) limpa(doApp(a)); }, 1500); }
const daConversa = (k) => (a) => { if (/seelen/i.test(a.appName)) return false; try { return chaveDe(leAviso(a)) === k; } catch { return false; } };
function chegouAviso(l) {
  central = l; if (!vistos) { const j = new Set(); const velhas = new Set(); for (const a of [...l].sort((x, y) => y.id - x.id)) { const n = leAviso(a), k = `${chaveDe(n)}|${n.s}`; if (n.s && !n.fotos.length && j.has(k)) velhas.add(a.id); j.add(k); } limpa((a) => velhas.has(a.id)); }
  const ids = new Set(l.map((i) => i.id)), novos = vistos ? l.filter((a) => !vistos.has(a.id)) : []; if (!vistos) l.slice(0, 6).forEach((a) => console.info("[aviso] na central,", a.appName, leAviso(a).forma)); vistos = ids;
  if (cfg.mensagens !== false) for (const a of novos) {
    if (/seelen/i.test(a.appName)) continue; const n = leAviso(a), k = chaveDe(n); console.info("[aviso]", n.app, n.forma); if (!n.s && !n.fotos.length && !n.responde) n.s = "";
    let v = conversas.get(k); if (!v || Date.now() - v.em > 432e5) { v = { n, msgs: [], em: 0 }; conversas.set(k, v); }
    /* o WhatsApp solta o mesmo aviso de novo, com outro número: atualiza por onde responder, mas não repete a mensagem */
    const agora = Date.now(), m = { t: n.semFoto || n.fotos.length ? n.s.replace(/^[\s\p{Extended_Pictographic}\ufe0f]*(foto|imagem|photo)\s*/iu, "") : n.s, fotos: n.fotos, semFoto: n.semFoto, em: agora }, curta = m.t.length < 16;
    const repetida = v.msgs.some((x) => !x.eu && x.t === m.t && !!x.semFoto === !!m.semFoto && (x.fotos || []).length === m.fotos.length && x.fotos.every((f, i) => f === m.fotos[i]) && agora - x.em < (curta ? 20000 : 432e5)); const antes = v.n.id; v.n = n; const tira = () => antes !== n.id && limpa((x) => x.id === antes);
    /* texto curto igual ao último do contato: soma um contador, sem abrir de novo nem pedir outra sugestão */
    const ult = v.msgs.findLast((x) => !x.eu); if (!repetida && ult && ult === v.msgs.at(-1) && ult.t === m.t && !!ult.semFoto === !!m.semFoto && !m.fotos.length && !(ult.fotos || []).length) { ult.vezes = (ult.vezes || 1) + 1; ult.em = agora; v.em = agora; console.info("[aviso] igual à anterior, somado"); tira(); if (aberta === k && palco.nome === "mensagem") palco.fio(v.msgs.slice(-12), tempoDe(n)); continue; }
    if (repetida) { console.info("[aviso] repetido, ignorado"); tira(); continue; }
    v.msgs.push(m); if (v.msgs.length > 40) v.msgs.splice(0, v.msgs.length - 40); v.em = agora;
    if (aberta === k && palco.nome === "mensagem") { palco.fio(v.msgs.slice(-12), tempoDe(n)); sugere(k); } else if (estudo.segura(n.t)) estudo.guarda(k, n.t || n.app); else if (!filaAvisos.some((i) => i.k === k)) filaAvisos.push({ k, em: Date.now() });
  }
  if (focado && novos.length) viuApp(focado); if (aberta) palco.fila(filaAvisos.length); proximoAviso();
}
aba("musica"); await w.ready();
await Promise.allSettled([
  c.observa(C.GetMediaSessions, Ev.MediaSessions, mostraMusica), c.observa(C.GetMediaDevices, Ev.MediaDevices, mostraSom),
  c.observa(C.GetRadios, Ev.RadiosChanged, mostraRadios), c.observa(C.GetBatteries, Ev.BatteriesStatus, mostraBateria), c.observa(C.GetBluetoothDevices, Ev.BluetoothDevicesChanged, mostraAparelhos),
  /* só o número que o WhatsApp publica no Windows, para conferir o contador da barra */
  c.observa(C.GetUserAppWindows, Ev.UserAppWindowsChanged, (l) => { const b = (l || []).find((j) => /whatsapp/i.test(j.umid || ""))?.badgeValue ?? null, n = central.filter((a) => /whatsapp/i.test(a.appUmid || a.appName)).length, k = `${JSON.stringify(b)}|${n}`; if (k !== contaZap) { contaZap = k; console.info("[barra] WhatsApp publica", b, "e tem", n, "avisos na central"); } }),
  c.observa(C.GetNotifications, Ev.Notifications, chegouAviso), c.observa(C.GetFocusedApp, Ev.GlobalFocusChanged, janela), chama(C.SystemGetNightLightEnabled).then(mostraNoite),
]);
setInterval(pinta, 1000);
criaNovidades({ palco, livre: () => vago() });
