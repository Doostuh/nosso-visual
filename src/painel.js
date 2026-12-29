import * as c from "./comum.js";
import { tipo, escolheCidade } from "./clima.js";
import { Sincronia } from "./todoist.js";
import { noticiasDoDia } from "./jornal.js";
import { lePonte, proximos, agendaToda } from "./ponte.js";
import { resumoTreino, face, idade, limpo, comApp, semana } from "./treino.js";
import { encaixa, usaDesfoque, iniciaFundo } from "./fundo.js";
const { $, icone, chama, C, Ev, esc } = c;
const w = c.Widget.self;
await w.init({ saveAndRestoreLastRect: false, useThemes: false });
document.querySelectorAll("[data-i]").forEach((e) => (e.innerHTML = icone(e.dataset.i, Number(e.dataset.t) || 18)));

let cfg = {}, media = null; const tempo = new c.Tempo();
$("#trF").onclick = (e) => { const f = e.target.dataset.face; if (f) { try { localStorage.setItem("face", f); } catch {} extras(); } };
async function posiciona() { const m = await c.monitorPrincipal(); if (m) await w.setPosition(m.rect); }

/* posição dos cartões: cada um tem coluna e ordem. Só o que for solto fora das colunas guarda um ponto próprio, em fração da tela. */
const PADRAO = [["clima", "agenda", "treino", "sistema"], ["tarefas", "estudo", "noticias", "musica"]];
let pos = {}, ordem = PADRAO; try { pos = JSON.parse(localStorage.getItem("pos3") || "{}"); const o = JSON.parse(localStorage.getItem("ordem") || "null"); if (o?.length === 2 && [...o.flat()].sort().join() === [...PADRAO.flat()].sort().join()) ordem = o; } catch {}
const guardaPos = () => { try { localStorage.setItem("pos3", JSON.stringify(pos)); localStorage.setItem("ordem", JSON.stringify(ordem)); } catch {} };
const colunaX = (n) => (n < 1 || innerWidth >= 1500 ? innerWidth - 330 - 320 * n : 26);
/** Lugar padrão: duas colunas à direita. O que não cabe na altura tenta a outra coluna, depois uma terceira. */
function empilha() {
  const larga = innerWidth >= 1500, cols = [[colunaX(0), 26], [colunaX(1), 26], [innerWidth - 330 - 320 * (larga ? 2 : 1), larga ? 26 : 200]], fim = innerHeight - 84, sobra = [];
  const rel = $("#relogio"); if (!pos.relogio) { const meio = innerWidth / 2, lim = (larga ? cols[1][0] : cols[0][0]) - 12 - rel.offsetWidth / 2; rel.style.left = `${Math.round(Math.min(meio, lim))}px`; }
  const poe = (id, ns) => { const e = $(`#${id}`), h = e.offsetHeight, k = ns.find((n) => cols[n][1] + h <= fim); e.classList.toggle("semlugar", k == null); if (k == null) return false; e.style.left = `${Math.max(0, cols[k][0])}px`; e.style.top = `${cols[k][1]}px`; cols[k][1] += h + 14; return true; };
  ordem.forEach((l, n) => l.forEach((id) => { if (!pos[id] && !$(`#${id}`).hidden && !poe(id, [n])) sobra.push([id, 1 - n]); })); for (const [id, n] of sobra) poe(id, [n, 2]);
}
/** Soltou em cima de uma coluna: entra na ordem dela, e os outros abrem espaço. */
function encosta(e) {
  if (e.id === "relogio") return; const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, n = [0, 1].find((k) => Math.abs(cx - colunaX(k) - r.width / 2) < 130); if (n === undefined) return;
  ordem = ordem.map((l) => l.filter((id) => id !== e.id)); const l = ordem[n], q = l.findIndex((id) => { const x = $(`#${id}`); if (x.hidden || pos[id]) return false; const b = x.getBoundingClientRect(); return b.top + b.height / 2 > r.top; }); l.splice(q < 0 ? l.length : q, 0, e.id); delete pos[e.id];
}
function arruma() {
  empilha();
  document.querySelectorAll(".cartao").forEach((e) => {
    const p = pos[e.id]; e.classList.toggle("movido", !!p); if (!p) { if (e.id === "relogio") e.style.top = ""; return; }
    e.style.left = `${Math.max(0, Math.min(1, p[0])) * Math.max(0, innerWidth - e.offsetWidth)}px`; e.style.top = `${Math.max(0, Math.min(1, p[1])) * Math.max(0, innerHeight - e.offsetHeight)}px`;
  });
  encaixa();
}
document.addEventListener("transitionend", (e) => { if (e.target.classList?.contains("cartao")) encaixa(); });
let quadro = 0; const medidor = new ResizeObserver(() => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(arruma); }); document.querySelectorAll(".cartao").forEach((e) => medidor.observe(e));
addEventListener("resize", () => { extras(); arruma(); });
document.querySelectorAll(".cartao").forEach((e) => {
  e.addEventListener("pointerdown", (ev) => {
    if (ev.button || cfg.travar || ev.target.closest("button,input,li")) return;
    const r = e.getBoundingClientRect(), dx = ev.clientX - r.left, dy = ev.clientY - r.top; let moveu = false;
    e.setPointerCapture(ev.pointerId); document.documentElement.dataset.arrastando = "1";
    const mv = (m) => {
      if (!moveu && Math.hypot(m.clientX - ev.clientX, m.clientY - ev.clientY) < 4) return; moveu = true;
      const lx = Math.max(1, innerWidth - r.width), ly = Math.max(1, innerHeight - r.height);
      const g = (v, l) => Math.max(0, Math.min(l, Math.round(v / 8) * 8));
      pos[e.id] = [g(m.clientX - dx, lx) / lx, g(m.clientY - dy, ly) / ly]; arruma();
    };
    const fim = () => { e.removeEventListener("pointermove", mv); delete document.documentElement.dataset.arrastando; if (moveu) { encosta(e); guardaPos(); arruma(); } };
    e.addEventListener("pointermove", mv); e.addEventListener("pointerup", fim, { once: true }); e.addEventListener("pointercancel", fim, { once: true });
  });
});

/* relógio, semana e contagem para a prova */
let ultimo = "";
function relogio(forca) {
  const d = new Date(), hm = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (hm === ultimo && !forca) return; ultimo = hm;
  const ds = d.toLocaleDateString("pt-BR", { weekday: "long" });
  $("#diaSem").textContent = ds[0].toUpperCase() + ds.slice(1); $("#data").textContent = d.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
  const ini = new Date(d); ini.setDate(d.getDate() - d.getDay());
  $("#calendario").innerHTML = [..."DSTQQSS"].map((l, i) => { const x = new Date(ini); x.setDate(ini.getDate() + i); const h = c.dia(x) === c.dia(d); return `<div class="${h ? "hoje" : ""}${c.dados.dias[c.dia(x)] ? " estudou" : ""}"><i>${l}</i><b>${x.getDate()}</b></div>`; }).join("");
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(cfg["prova-data"] || "").trim()), e = $("#prova"); e.hidden = true;
  if (m) { const n = Math.round((new Date(+m[3], m[2] - 1, +m[1]) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); if (n >= 0) { e.hidden = false; $("span", e).textContent = `${n === 0 ? "É hoje" : n === 1 ? "Falta 1 dia" : `Faltam ${n} dias`}: ${cfg["prova-nome"] || "prova"}`; } }
}

/* sistema */
const barra = (id, v) => { v = Math.max(0, Math.min(100, v || 0)); $(`#${id} meter`).value = v; $(`#${id} b`).style.width = `${v}%`; $(`#${id} span`).textContent = `${Math.round(v)}%`; };

/* clima (Open-Meteo, sem chave) */
let cidadeAtual, localClima, pedido = 0;
const resumo = (k, v) => { if (c.dados.resumo?.[k] !== v) c.muda((d) => { d.resumo = { ...d.resumo, [k]: v }; }); };
async function clima(cidade) {
  const eu = ++pedido, el = $("#climaC"); cidade = String(cidade || "").trim();
  if (!cidade) { el.innerHTML = '<p class="vazio">Informe a cidade nas configurações do widget.</p>'; return; }
  try {
    const j = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
    if (cidade !== cidadeAtual || !localClima) { const [nome, estado] = cidade.split(/\s*[/,]\s*|\s+-\s+/); const g = await j(`https://geocoding-api.open-meteo.com/v1/search?count=10&language=pt&name=${encodeURIComponent(nome)}`); if (eu !== pedido) return; localClima = escolheCidade(g.results || [], estado); cidadeAtual = cidade; }
    if (!localClima) { el.innerHTML = `<p class="vazio">Cidade não encontrada: ${esc(cidade)}</p>`; return; }
    const d = await j(`https://api.open-meteo.com/v1/forecast?latitude=${localClima.latitude}&longitude=${localClima.longitude}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`);
    if (eu !== pedido) return; const [i, n] = tipo(d.current.weather_code);
    resumo("clima", `${localClima.name}, ${Math.round(d.current.temperature_2m)} graus agora, ${n.toLowerCase()}; hoje máxima ${Math.round(d.daily.temperature_2m_max[0])}, mínima ${Math.round(d.daily.temperature_2m_min[0])}, ${tipo(d.daily.weather_code[0])[1].toLowerCase()}`);
    el.innerHTML = `<div class="agora" title="${esc(localClima.name)}">${icone(i, 30)}<strong>${Math.round(d.current.temperature_2m)}°</strong><small>${n}</small></div><div class="prev">${[1, 2, 3].map((k) => { const x = new Date(`${d.daily.time[k]}T12:00`), [ic, nm] = tipo(d.daily.weather_code[k]); return `<div title="${nm}, mínima ${Math.round(d.daily.temperature_2m_min[k])}°"><small>${x.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}</small>${icone(ic, 17)}<b>${Math.round(d.daily.temperature_2m_max[k])}°</b></div>`; }).join("")}</div>`;
  } catch (e) { console.warn("Clima:", String(e)); if (eu === pedido && !$(".agora", el)) el.innerHTML = '<p class="vazio">Sem conexão com a previsão do tempo. Tento de novo em 5 minutos.</p>'; }
}

/* música */
function mostraMusica(l) {
  media = c.musicaAtual(l); tempo.recebe(media); const u = c.urlArquivo(media?.thumbnail);
  $("#musica").hidden = !media || cfg["ver-musica"] === false; if (!media) return;
  $("#mTit").textContent = media.title; $("#mArt").textContent = media.author || media.owner?.name || "";
  $("#disco").style.backgroundImage = u ? `url("${u.replace(/"/g, "%22")}")` : ""; $("#disco").toggleAttribute("data-gira", media.playing);
  $("#mTocar").innerHTML = icone(media.playing ? "pausa" : "play", 17); progresso(); arruma();
}
const progresso = () => { $("#mBarra b").style.width = tempo.total ? `${(100 * tempo.agora) / tempo.total}%` : "0"; };
$("#mAnt").onclick = () => media && chama(C.MediaPrev, { id: media.umid }); $("#mProx").onclick = () => media && chama(C.MediaNext, { id: media.umid });
$("#mTocar").onclick = () => media && chama(C.MediaTogglePlayPause, { id: media.umid });

/* tarefas */
c.permiteDigitar(w, $("#nova"));
$("#lista").onclick = (e) => { const id = e.target.closest("[data-id]")?.dataset.id; if (id) e.target.closest(".apagar") ? c.apaga(id) : c.marca(id); };
c.aoMudar(() => {
  const l = c.dados.tarefas, n = c.diasSeguidos(), hoje = c.dados.dias[c.dia()] || 0;
  $("#lista").innerHTML = l.map((t) => `<li data-id="${t.id}"><button class="caixa" role="checkbox" aria-checked="${t.ok}" aria-label="${esc(t.t)}">${t.ok ? icone("ok", 12) : ""}</button><span>${esc(t.t)}</span>${c.hora(t)}<button class="apagar" aria-label="Apagar tarefa">${icone("x", 13)}</button></li>`).join("") || '<li class="vazio">Nenhuma tarefa ainda.</li>';
  $("#seq").textContent = n ? `${n} ${n === 1 ? "dia seguido" : "dias seguidos"} de estudo` : "Nenhum foco hoje ainda"; $("#hojeMin").textContent = hoje ? `${hoje} min hoje` : "";
  relogio(true); arruma();
});

/* agenda, estudo e notícias: ficam nos dados comuns, para a assistente também usar */
const guardaSe = (k, v) => { if (v && JSON.stringify(c.dados[k]) !== JSON.stringify(v)) c.muda((d) => { d[k] = v; }); };
let ponteAtual = "", avisoPonte = "", lendo = false;
async function ponte() {
  const url = String(cfg.ponte || "").trim(); if (!url) { avisoPonte = ""; if (c.dados.agenda || c.dados.noticias) c.muda((d) => { delete d.agenda; delete d.noticias; }); else extras(); return; } if (lendo) return; lendo = true;
  try { const r = await lePonte(url, cfg.temas); guardaSe("agenda", r.agenda); guardaSe("noticias", r.noticias); if (r.treino) { guardaSe("treinoApp", r.treino); juntaTreino(); } avisoPonte = r.agenda ? "" : "O Google não liberou a agenda. Rode a função testar no script."; if (r.erro) console.warn("Ponte:", r.erro); console.info("[ponte]", r.agenda?.length ?? "sem", "compromissos,", r.noticias?.length ?? "sem", "manchetes", r.treino ? `e ${r.treino.sess.length} treinos do app` : ""); }
  catch (e) { console.warn("Ponte:", String(e.message || e)); avisoPonte = /ponte/i.test(e.message) ? e.message : "Sem conexão com a agenda. Tento de novo em 5 minutos."; }
  lendo = false; extras();
}
let treinoCru = null; const juntaTreino = () => { const x = comApp(treinoCru, c.dados.treinoApp); if (x) guardaSe("treino", x); };
async function leTreino() { try { const r = await fetch(`${await c.arquivoDoPainel("treino.json")}?t=${Date.now()}`); if (!r.ok) return; const j = await r.json(); if (j?.em && Array.isArray(j.itens)) { treinoCru = j; juntaTreino(); } } catch (e) { console.warn("Treino:", String(e)); } try { const r = await fetch(`${await c.arquivoDoPainel("natacao.json")}?t=${Date.now()}`), j = r.ok && (await r.json()); if (Array.isArray(j?.itens)) guardaSe("natacao", j); } catch (e) { console.warn("Natação:", String(e)); } }
async function estudo() { try { const r = await fetch(`${await c.arquivoDoPainel("estudo.json")}?t=${Date.now()}`); if (!r.ok) return; const j = await r.json(); if (j?.total > 0 && Array.isArray(j.pendentes)) guardaSe("estudo", j); } catch (e) { console.warn("Estudo:", String(e)); } }
function extras() {
  const ag = proximos(agendaToda(c.dados)); let dia = ""; const quando = (i) => { if (i.quando === dia) return ""; dia = i.quando; return i.quando.replace("-feira", ""); };
  $("#agendaC").innerHTML = !cfg.ponte && !ag.length ? '<p class="vazio">Cole o endereço da ponte do Google nas configurações do Painel.</p>' : ag.slice(0, 5).map((i) => `<div class="ev"><time>${quando(i)}</time><span title="${esc([i.t, i.onde].filter(Boolean).join(", "))}">${esc(limpo(i.t))}</span>${i.hora === "dia todo" ? "" : `<small>${i.hora}</small>`}</div>`).join("") || (avisoPonte ? "" : c.dados.agenda ? '<p class="vazio">Nada marcado nos próximos dias.</p>' : '<p class="vazio">Lendo a agenda</p>');
  $("#agAviso").hidden = !avisoPonte; $("#agAviso").textContent = avisoPonte;
  const s = c.dados.estudo; $("#estudo").hidden = !s || cfg["ver-estudo"] === false;
  if (s) {
    const d = Math.round((new Date(`${c.dia()}T00:00`) - new Date(`${s.em.slice(0, 10)}T00:00`)) / 864e5);
    $("#esTit").textContent = `Guruja, meta ${s.meta}`; $("#esN").textContent = `${s.feitas} de ${s.total}`; $("#esBarra b").style.width = `${(100 * s.feitas) / s.total}%`;
    $("#esL").innerHTML = s.pendentes.slice(0, 2).map((p) => `<div class="ev"><span title="${esc(p.t)}"><b>${esc(p.d)}</b>${esc(p.t)}</span></div>`).join("") || '<p class="vazio">Meta concluída.</p>';
    $("#esPe").textContent = [s.questoes ? `${Math.round((100 * s.acertos) / s.questoes)}% de acertos` : "", s.atraso > 0 ? `${s.atraso + Math.max(0, s.pendentes.length ? d : 0)} dias de atraso` : ""].filter(Boolean).join(", "); $("#esEm").textContent = d <= 0 ? "hoje" : d === 1 ? "ontem" : `há ${d} dias`;
  }
  const t = c.dados.treino; $("#treino").hidden = !t || cfg["ver-treino"] === false;
  if (t) {
    const r = resumoTreino(t); let f = "corpo"; try { f = localStorage.getItem("face") || f; } catch {} $("#trF").innerHTML = [["corpo", "Corpo"], ["proximos", "Próximos"], ["marcas", "Marcas"]].map(([k, n]) => `<button data-face="${k}" aria-pressed="${k === f}">${n}</button>`).join("");
    $("#trC").innerHTML = face(f, t, { agenda: ag, hoje: c.dia(), icone: c.icone }); $("#trP").textContent = semana(r); $("#trE").textContent = idade(t.em, c.dia());
  }
  const n = noticiasDoDia(innerHeight < 950 ? 2 : 3); $("#noticias").hidden = !n.length || cfg["ver-noticias"] === false;
  $("#noL").innerHTML = n.map((i) => `<li><button data-link="${esc(i.link)}" title="${esc([i.r, i.p].filter(Boolean).join(" ") || i.t)}">${i.img ? `<img src="${esc(i.img)}" alt="" referrerpolicy="no-referrer">` : ""}<span>${esc(i.t)}</span><small>${esc(i.fonte)}</small></button></li>`).join("");
  arruma();
}
$("#noOuvir").onclick = () => c.muda((d) => { d.pedido = { k: "jornal", em: Date.now() }; });
$("#noL").onclick = (e) => { const u = e.target.closest("[data-link]")?.dataset.link; if (/^https:\/\//.test(u || "")) window.open(u); };
c.aoMudar(extras);

const sinc = new Sincronia(({ erro, ok }) => { const e = $("#sinc"); e.hidden = !erro; e.textContent = erro || ""; e.classList.toggle("erro", !!erro); arruma(); });
c.aoMudar(() => sinc.empurra());
await c.config(w, (v) => {
  sinc.configura(v["todoist-chave"], v["todoist-projeto"]);
  const antes = cfg.cidade; cfg = v;
  for (const k of ["relogio", "calendario", "sistema", "clima", "tarefas", "agenda"]) $(`#${k}`).hidden = v[`ver-${k}`] === false;
  $("#musica").hidden = !media || v["ver-musica"] === false; document.documentElement.style.setProperty("--opac", `${v.opacidade ?? 45}%`);
  usaDesfoque(v.desfoque !== false); const po = `${v.ponte}|${v.temas}`; if (po !== ponteAtual) { ponteAtual = po; ponte(); } extras();
  document.documentElement.toggleAttribute("data-travado", !!v.travar);
  if (v["ver-clima"] !== false && v.cidade !== antes) clima(v.cidade); relogio(true); arruma(); resumo("prova", $("#prova").hidden ? "" : $("#prova span").textContent);
});
await posiciona(); await c.subscribe(Ev.SystemMonitorsChanged, posiciona); await c.areaClicavel(w);
await iniciaFundo(); await w.ready(); arruma(); estudo(); leTreino();

/* Win + D põe a área de trabalho na frente até das janelas de fundo. Quando não resta janela
   aberta neste monitor, o painel sobe; quando qualquer uma volta, ele retorna para trás. */
let foco = null, janelas = [], acima = false, espera, fila = Promise.resolve();
const mesa = (a) => ["Progman", "WorkerW"].includes(a?.class);
/* Focos que não significam "abriu outra janela": o próprio painel, outros widgets e partes do Windows. */
const neutro = (a) => !a || a.id === w.windowId || /[\\/]seelen-ui\.exe$/i.test(a.exe || "") || (!mesa(a) && /[\\/]explorer\.exe$/i.test(a.exe || ""));
async function camada() {
  const m = await c.monitorPrincipal(), quer = mesa(foco) && !janelas.some((j) => !j.isIconic && (!m || j.monitor === m.id));
  if (quer === acima) return;
  if (quer) { await w.window.setAlwaysOnBottom(false); await w.window.setAlwaysOnTop(true); } else { await w.window.setAlwaysOnTop(false); await w.window.setAlwaysOnBottom(true); }
  acima = quer;
}
const revisa = () => { clearTimeout(espera); espera = setTimeout(() => (fila = fila.then(camada).catch((e) => console.warn("Camada:", String(e)))), 150); };
await Promise.allSettled([
  c.observa(C.GetFocusedApp, Ev.GlobalFocusChanged, (a) => { if (!neutro(a)) foco = a; revisa(); }), c.observa(C.GetUserAppWindows, Ev.UserAppWindowsChanged, (l) => { janelas = l; revisa(); }),
  c.observa(C.GetMediaSessions, Ev.MediaSessions, mostraMusica),
  c.observa(C.GetSystemCores, Ev.SystemCoresChanged, (l) => barra("cpu", l.reduce((s, i) => s + i.usage, 0) / (l.length || 1))),
  c.observa(C.GetSystemGpus, Ev.SystemGpusChanged, (l) => { $("#gpu").hidden = !l.length; barra("gpu", Math.max(0, ...l.map((g) => g.usage))); }),
  c.observa(C.GetSystemMemory, Ev.SystemMemoryChanged, (m) => barra("ram", (100 * (m.total - m.free)) / (m.total || 1))),
]);
setInterval(() => { relogio(); if (media?.playing) progresso(); }, 1000);
setInterval(() => cfg["ver-clima"] !== false && !$(".agora") && cfg.cidade && clima(cfg.cidade), 3e5);
setInterval(() => cfg["ver-clima"] !== false && cfg.cidade && clima(cfg.cidade), 18e5);
setInterval(ponte, 3e5); setInterval(estudo, 6e5); setInterval(leTreino, 6e5); setInterval(extras, 6e4); addEventListener("online", ponte);
