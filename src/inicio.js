import * as c from "./comum.js";
import { PERFIL } from "./perfil.js";
import { previsaoCompleta } from "./clima.js";
import { lePonte } from "./ponte.js";
import CODIGO from "../pacote/ponte-google/Codigo.gs";
const { esc, icone } = c, N = "@velozo/notch", P = "@velozo/painel", PASSOS = ["oi", "voce", "cidade", "ia", "extras", "agenda", "tarefas", "estudo", "treino", "ligar", "fim"];
const NOMES = ["Aurora", "Minerva", "Oráculo", "Computador"], LIGA = [["escutar", "Atender pelo nome", "O nome é reconhecido no computador. Depois dele, a conversa vai para o Google"], ["mensagens", "Mostrar mensagens no topo", "WhatsApp e outros avisos do Windows"], ["sugerir", "Sugerir resposta", "A conversa aberta vai para a IA. Nada é enviado sem o seu clique"], ["ver-navegador", "Ler a página quando eu pedir", "Para resolver questões e resumir. Envia uma foto da janela"], ["controlar", "Clicar e escrever no navegador", "Só quando você pedir. Precisa dele para riscar a questão na página"]];
const FONTES = { openai: "https://platform.openai.com/api-keys", tavily: "https://app.tavily.com/home", ia: "https://aistudio.google.com/apikey", agenda: "https://script.google.com/create", tarefas: "https://app.todoist.com/app/settings/integrations/developer" };
const erroDe = (e) => { const t = String(e?.message || e); return /permission|denied|allow/i.test(t) ? "O Seelen não deixou gravar. Nas configurações dele, permita que o Notch altere configurações." : /fetch|timeout|network/i.test(t) ? "Sem conexão. Tente de novo." : t.slice(0, 160); };
/** Guarda no próprio Seelen. Na primeira vez, ele pergunta à pessoa se o Notch pode. */
export async function grava(notch, painel) { const s = await c.Settings.getAsync(), b = s.inner.byWidget; for (const [id, o] of [[N, notch], [P, painel]]) if (o) b[id] = { enabled: true, ...b[id], ...o }; await s.save(); }
const TESTES = {
  async cidade(v) { const r = await previsaoCompleta(v.cidade); if (!r.cena) throw new Error("Não achei essa cidade. Escreva como Cidade/UF."); return `${r.texto.split(":")[0]}: ${r.cena.t}° agora`; },
  async ia(v) { const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", { headers: { "x-goog-api-key": v["gemini-chave"] }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status === 429 ? "O limite gratuito acabou por agora, mas a chave parece certa." : "O Google recusou essa chave. Copie de novo, inteira."); return "Chave funcionando"; },
  async extras(v) { const k = String(v["openai-chave"] || "").trim(); if (!k) return ""; const r = await fetch("https://api.openai.com/v1/models", { headers: { Authorization: `Bearer ${k}` }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status === 401 ? "A OpenAI recusou essa chave. Copie de novo, inteira." : `A OpenAI respondeu com erro ${r.status}. Tente de novo.`); return "Chave da OpenAI aceita"; },
  async agenda(v) { const r = await lePonte(v.ponte, ""); if (!r.agenda) throw new Error("O script respondeu, mas sem acesso à agenda. Autorize o acesso e publique de novo."); return r.agenda.length ? `Agenda conectada: ${r.agenda.length} ${r.agenda.length === 1 ? "compromisso" : "compromissos"} nos próximos dias` : "Agenda conectada, sem compromissos nos próximos dias"; },
  async tarefas(v) { const r = await fetch("https://api.todoist.com/api/v1/projects?limit=1", { headers: { Authorization: `Bearer ${v["todoist-chave"]}` }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error("O Todoist recusou essa chave. Copie de novo, inteira."); return "Todoist conectado"; },
};
const CAMPO = { cidade: "cidade", ia: "gemini-chave", agenda: "ponte", tarefas: "todoist-chave" };

/** Configuração guiada: um passo por vez, no próprio notch. ctx: palco, w, livre(). */
export function criaInicio(ctx) {
  let g = { i: 0, feito: !PERFIL.guia }, v = {}, msg = null, testando = false; try { g = { ...g, ...JSON.parse(localStorage.getItem("guia") || "{}") }; } catch {}
  const { palco } = ctx, lembra = () => { try { localStorage.setItem("guia", JSON.stringify(g)); } catch {} }, passo = () => PASSOS[g.i];
  const campo = (k, dica, senha) => `<input class="gc" data-k="${k}" type="${senha ? "password" : "text"}" autocomplete="off" spellcheck="false" placeholder="${esc(dica)}" value="${esc(v[k] ?? "")}">`, chave = (k, t, s) => `<button class="gl" role="switch" aria-checked="${!!v[k]}" data-faz="liga:${k}"><span><b>${t}</b><small>${s}</small></span><i></i></button>`;
  const abre = (k, t) => `<button data-faz="abre:${k}">${t}</button>`, lista = (l) => `<ol>${l.map((x) => `<li>${x}</li>`).join("")}</ol>`;
  const TELAS = {
    oi: () => ["Vamos deixar com a sua cara", `<p>São poucos passos, e dá para pular qualquer um. As chaves ficam só neste computador.</p>${chave("atualizar", "Receber atualizações sozinho", "Quem preparou este programa para você publica as novidades. Elas entram com o computador parado e você vê o que mudou. Quem publica não vê nada seu")}`],
    voce: () => ["Quem é quem", `<label>Como você quer ser chamada ou chamado</label>${campo("pessoa", "Seu nome")}<label>Nome da assistente</label><div class="gn">${NOMES.map((n) => `<button data-faz="nome:${n}" aria-pressed="${v.assistente === n}">${n}</button>`).join("")}</div>${campo("assistente", "Ou escreva outro nome")}`],
    cidade: () => ["Previsão do tempo", `<label>Sua cidade</label>${campo("cidade", "Cidade/UF")}`],
    ia: () => ["A inteligência da assistente", `${lista(["Abra o Google AI Studio e entre com a sua conta", "Clique em Criar chave de API e copie", "Cole aqui"])}<div class="gb">${abre("ia", "Abrir o AI Studio")}</div>${campo("gemini-chave", "Chave do Gemini", true)}<p class="gp">É gratuito, com limite por dia. No plano gratuito, o Google pode usar as conversas para melhorar os produtos dele.</p>`],
    extras: () => ["Mais rápida e mais caprichada", `<p>Os dois são opcionais.</p><label>OpenAI: responde e resolve questões mais rápido. É paga por uso</label><div class="ge">${campo("openai-chave", "Chave da OpenAI", true)}${abre("openai", "Abrir")}</div><label>Tavily: fotos e textos completos nas notícias. Tem plano gratuito</label><div class="ge">${campo("busca-chave", "Chave do Tavily", true)}${abre("tavily", "Abrir")}</div><p class="gp">Na OpenAI, a chave só funciona com crédito na conta. Defina um limite de gasto por lá.</p>`],
    agenda: () => ["Google Agenda e notícias", `${lista(["Copie o código e abra o Google Script", "Apague o que estiver lá, cole e salve", "Em Implantar, escolha Nova implantação e App da Web", "Executar como: Eu. Quem pode acessar: Qualquer pessoa", "Autorize e copie o endereço que termina em /exec"])}<div class="gb"><button data-faz="codigo">Copiar o código</button>${abre("agenda", "Abrir o Google Script")}</div>${campo("ponte", "https://script.google.com/…/exec", true)}<p class="gp">O script é seu e só lê a agenda. Trate o endereço como senha.</p>`],
    tarefas: () => ["Tarefas no celular", `${lista(["Crie uma conta gratuita no Todoist e instale no celular", "Abra a página da chave, em Integrações, Desenvolvedor", "Copie a chave e cole aqui"])}<div class="gb">${abre("tarefas", "Abrir o Todoist")}</div>${campo("todoist-chave", "Chave do Todoist", true)}<p class="gp">Sem isso, as tarefas funcionam só neste computador.</p>`],
    estudo: () => ["Estudo", `<label>Página que abre no modo estudo</label>${campo("estudo-site", "https://")}<label>Prova e data, para a contagem</label><div class="gd">${campo("prova-nome", "Nome da prova")}${campo("prova-data", "DD/MM/AAAA")}</div><label>Assuntos das notícias</label>${campo("temas", "concurso fiscal, sua região")}`],
    treino: () => ["Treinos do Meu Treino", v.ponte ? `${lista(["No celular, abra o Meu Treino e vá em Ajustes", "Em Painel do computador, cole o mesmo endereço da agenda", "Toque em Enviar agora"])}<div class="gb"><button data-faz="ponte">Copiar o endereço</button></div><p class="gp">O cartão de treinos aparece no computador depois do primeiro envio.</p>` : `<p>Este passo usa o endereço da agenda. Volte e conclua aquele passo, ou deixe para depois.</p>`],
    ligar: () => ["O que ela pode fazer", LIGA.map((x) => chave(...x)).join("")],
    fim: () => ["Tudo pronto", `<p>${v.escutar && v["gemini-chave"] ? `Diga <b>${esc(v.assistente || "Oráculo")}</b> e peça alguma coisa.` : "Passe o mouse aqui no topo e escreva um pedido, ou use Win + Alt + O para falar."}</p>${`<ol class="sol">${["Faça o resumo do meu dia", "Vou estudar", "Resolve essa questão", "Cópias"].map((x) => `<li>“${x}”</li>`).join("")}</ol>`}<p class="gp">Para mudar algo depois, escreva <b>configurar</b> no campo da assistente.</p>`],
  };
  function mostra() {
    const k = passo(), [t, h] = TELAS[k](), ult = k === "fim"; palco.cena("guia", { html: `<div class="gui"><header><b>${t}</b><small>${g.i + 1} de ${PASSOS.length}</small></header>${h}<p class="gm" data-tom="${msg?.tom || ""}" ${msg ? "" : "hidden"}>${esc(msg?.t || "")}</p><footer>${g.i ? `<button data-faz="volta">Voltar</button>` : `<button data-faz="depois">Agora não</button>`}${ult ? "" : `<button data-faz="pula">Pular</button>`}<button class="cheio" data-faz="segue" ${testando ? "disabled" : ""}>${ult ? "Concluir" : testando ? "Testando" : g.i ? "Continuar" : "Começar"}</button></footer></div>`, faz }).then((ok) => ok && campos());
  }
  function campos() {
    for (const e of palco.alvo.querySelectorAll(".gc")) {
      e.addEventListener("pointerdown", async () => { try { await ctx.w.window.setFocusable(true); await ctx.w.focus(); } catch {} e.focus(); }); e.addEventListener("blur", () => setTimeout(() => !palco.alvo.querySelector(".gc:focus") && ctx.w.window.setFocusable(false).catch(() => {}), 200));
      e.addEventListener("input", () => (v[e.dataset.k] = e.value)); e.addEventListener("keydown", (x) => { if (x.key === "Enter") faz("segue"); if (x.key === "Escape") e.blur(); });
    }
  }
  const diz = (t, tom = "") => { msg = t ? { t, tom } : null; const e = palco.alvo.querySelector(".gm"); if (e) { e.hidden = !t; e.textContent = t || ""; e.dataset.tom = tom; palco.ajusta(); } };
  async function copia(t, ok) { try { await ctx.w.window.setFocusable(true); await ctx.w.focus(); await navigator.clipboard.writeText(t); diz(ok, "ok"); } catch (e) { console.warn("[guia] copiar:", String(e).slice(0, 80)); diz("Não consegui copiar. Clique em um campo desta tela e tente de novo.", "erro"); } }
  async function guarda(k) {
    const s = (...l) => Object.fromEntries(l.map((x) => [x, String(v[x] ?? "").trim()]));
    if (k === "oi") return grava({ atualizar: v.atualizar !== false }); if (k === "voce") { const n = String(v.assistente || "").trim(), da = NOMES.includes(n); return grava({ pessoa: String(v.pessoa || "").trim(), nome: da ? n : "Oráculo", "nome-outro": da ? "" : n }); }
    if (k === "ia") return grava(s("gemini-chave")); if (k === "extras") return grava(s("openai-chave", "busca-chave")); if (k === "cidade") return grava(null, s("cidade")); if (k === "agenda") return grava(null, s("ponte")); if (k === "tarefas") return grava(null, s("todoist-chave")); if (k === "estudo") return grava(s("estudo-site"), s("prova-nome", "prova-data", "temas"));
    if (k === "ligar") return grava(Object.fromEntries(LIGA.map(([x]) => [x, !!v[x]])));
  }
  const vai = (n) => { g.i = Math.max(0, Math.min(PASSOS.length - 1, g.i + n)); msg = null; lembra(); mostra(); }, encerra = () => { g.feito = true; g.i = 0; lembra(); ctx.w.window.setFocusable(false).catch(() => {}); palco.tira(); };
  async function faz(f) {
    if (testando) return; const [a, k] = f.split(":"), p = passo();
    if (a === "volta") return vai(-1); if (a === "pula") return vai(1); if (a === "depois") return encerra(); if (a === "abre") return void window.open(FONTES[k]); if (a === "codigo") return copia(CODIGO, "Código copiado. Cole no Google Script."); if (a === "ponte") return copia(v.ponte, "Endereço copiado. Ele vale como senha: mande só para você.");
    if (a === "nome") { v.assistente = k; return mostra(); } if (a === "liga") { v[k] = !v[k]; if (k === "controlar" && v[k]) v["ver-navegador"] = true; if (k === "sugerir" && v[k]) v.mensagens = true; if (k === "ver-navegador" && !v[k]) v.controlar = false; if (k === "mensagens" && !v[k]) v.sugerir = false; palco.alvo.querySelectorAll(".gl").forEach((e) => e.setAttribute("aria-checked", String(!!v[e.dataset.faz.slice(5)]))); return; }
    if (a !== "segue") return; if (p === "fim") return encerra(); const q = CAMPO[p]; if (q && !String(v[q] || "").trim()) return vai(1); if (q) v[q] = v[q].trim();
    if (p === "estudo" && v["prova-data"] && !/^\d{2}\/\d{2}\/\d{4}$/.test(v["prova-data"].trim())) return diz("Escreva a data como 25/03/2027.", "erro"); if (p === "estudo" && v["estudo-site"] && !/^https:\/\//.test(v["estudo-site"].trim())) return diz("O endereço da página começa com https://", "erro");
    testando = true; const b = palco.alvo.querySelector('[data-faz="segue"]'); if (b) { b.disabled = true; b.textContent = q ? "Testando" : "Guardando"; } diz(""); const lento = setTimeout(() => diz("Se aparecer uma janela do Seelen pedindo permissão, clique em Permitir."), 2500); let ok = "";
    try { if (TESTES[p]) ok = await TESTES[p](v); await guarda(p); } catch (e) { clearTimeout(lento); testando = false; if (b) { b.disabled = false; b.textContent = "Continuar"; } console.warn("[guia]", p, erroDe(e)); return diz(erroDe(e), "erro"); }
    clearTimeout(lento); if (ok) { diz(ok, "ok"); await new Promise((r) => setTimeout(r, 1500)); } testando = false; if (passo() === p) vai(1);
  }
  /** Se outra coisa ocupou o notch no meio do guia, ele volta quando houver espaço. */
  setInterval(() => { if (!g.feito && palco.nome !== "guia" && ctx.livre()) mostra(); }, 3000);
  return { aberto: () => !g.feito, configura(cfg, painel) { v = { ...v, ...Object.fromEntries(["pessoa", "gemini-chave", "openai-chave", "busca-chave", "estudo-site", ...LIGA.map(([x]) => x)].map((k) => [k, v[k] ?? cfg[k]])), atualizar: v.atualizar ?? cfg.atualizar !== false, assistente: v.assistente ?? (cfg["nome-outro"]?.trim() || cfg.nome), ...Object.fromEntries(["cidade", "ponte", "todoist-chave", "prova-nome", "prova-data", "temas"].map((k) => [k, v[k] ?? painel?.[k] ?? (k === "temas" ? "concurso fiscal, Paraná" : "")])) }; }, abre() { g = { i: 0, feito: false }; msg = null; lembra(); mostra(); }, direto: (t) => /^\s*(configurar|configura[cç][aã]o|configura[cç][oõ]es)\s*$/i.test(t) };
}
/** Depois de uma atualização, conta o que mudou, uma vez só. */
export async function criaNovidades(ctx) {
  let n; try { const r = await fetch(`${await c.arquivoDoPainel("versao.json")}?t=${Date.now()}`); if (!r.ok) return; n = await r.json(); } catch { return; } const v = String(n?.v || ""), l = (Array.isArray(n?.novidades) ? n.novidades : []).map((t) => String(t).slice(0, 160)).slice(0, 4); if (!v) return; let antes = ""; try { antes = localStorage.getItem("versao") || ""; } catch {}
  const guarda = () => { try { localStorage.setItem("versao", v); } catch {} }; if (!antes || !l.length) return antes === v ? undefined : guarda(); if (antes === v) return;
  const id = setInterval(() => { if (!ctx.livre()) return; clearInterval(id); guarda(); ctx.palco.cena("novidades", { l, faz: () => ctx.palco.tira() }, { dura: 25000 }); }, 5000);
}
