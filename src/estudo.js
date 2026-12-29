import * as c from "./comum.js";
import { PERFIL } from "./perfil.js";
const { chama, C } = c;
const PLANTAO = /sobreaviso|plant[aã]o/i, GUARDA = "sobreaviso-ate", dorme = (ms) => new Promise((r) => setTimeout(r, ms));
/** Sobreaviso vai das 8h às 8h. No último dia a agenda já não devolve o evento de madrugada, por isso o fim fica guardado. */
export function sobreaviso(d, agora = Date.now()) {
  if (!PERFIL.plantao) return false;
  let ate = 0; try { ate = Number(localStorage.getItem(GUARDA)) || 0; } catch {} let achou = false;
  for (const i of d?.agenda || []) { if (!PLANTAO.test(i.t)) continue; const ini = +new Date(i.dia ? `${i.ini.slice(0, 10)}T08:00` : i.ini), fim = +new Date(i.dia ? `${i.fim.slice(0, 10)}T08:00` : i.fim); if (ini <= agora && agora < fim) { achou = true; ate = Math.max(ate, fim); } }
  if (achou) try { localStorage.setItem(GUARDA, String(ate)); } catch {} return achou || (agora < ate && new Date(agora).getHours() < 8);
}
/** Modo estudo: silencia, abre a página de estudo, liga o som e o foco. No fim, tudo volta como estava. */
export function criaEstudo(ctx) {
  const est = () => c.dados.estudando || null, cfg = ctx.cfg, guardadas = new Map(); let parado = 0, vendo = 0, ligando = false;
  const muda = (o) => c.muda((d) => { if (o) d.estudando = { ...d.estudando, ...o }; else delete d.estudando; });
  const modo = async (m) => { try { await c.invoke(C.SetNotificationsMode, { mode: m }); return true; } catch (e) { console.warn("[estudo] avisos do Windows:", String(e).slice(0, 120)); return false; } };
  /** Sem agenda não dá para saber do sobreaviso: na dúvida, não silencia. */
  const podeCalar = () => !PERFIL.plantao || (!!c.dados.agenda && !sobreaviso(c.dados));
  async function cala() { if (est()?.calado || !podeCalar()) return; const antes = await c.invoke(C.GetNotificationsMode).catch(() => "All"); muda({ calado: true, antes: antes || "All" }); await modo("PriorityOnly"); }
  async function descala() { const e = est(); if (!e?.calado) return; await modo(e.antes || "All"); if (est()) muda({ calado: false }); }
  async function som() {
    const quer = String(cfg()["estudo-som"] ?? "ruído branco para TDAH").trim(), m = ctx.midia(); if (!quer || m?.playing) return;
    if (m && /ru[ií]do|noise|lo-?fi|foco|concentra|estud/i.test(m.title || "")) { await chama(C.MediaTogglePlayPause, { id: m.umid }); muda({ som: m.title }); return; }
    if (/^https:\/\//.test(quer)) { window.open(quer); await dorme(6000); } else { const r = await ctx.youtube(quer); console.info("[estudo] som:", /^Erro/.test(r?.texto || r || "") ? "não tocou" : "ok"); } if (est()) muda({ som: ctx.midia()?.title || quer });
  }
  async function liga() {
    if (est() || ligando) return "O modo estudo já está ligado."; ligando = true; parado = 0; guardadas.clear(); muda({ em: Date.now(), min0: c.dados.dias[c.dia()] || 0, dia: c.dia() }); ctx.pinta();
    const plantao = sobreaviso(c.dados), sem = PERFIL.plantao && !c.dados.agenda;
    (async () => {
      try { await cala(); await som().catch((e) => console.warn("[estudo] som:", String(e).slice(0, 120))); if (!est()) return;
        const site = String(cfg()["estudo-site"] || "https://portal.guruja.com.br/").trim(); if (/^https:\/\//.test(site)) { window.open(site); ctx.abriu(); }
        ctx.foco("estudar"); await dorme(1200); if (est()) ctx.cartao({ t: "Modo estudo", s: plantao ? "Você está de sobreaviso: os avisos continuam ligados" : sem ? "Sem ler a agenda, deixei os avisos ligados" : est().calado ? "Avisos guardados até a pausa" : "Foco contando" });
      } finally { ligando = false; }
    })();
    return `Modo estudo ligado: som, ${cfg()["estudo-site"] ? "página de estudo" : "portal da Guruja"} e foco. ${plantao ? "Avise que, como ela está de sobreaviso, os avisos continuam ligados." : sem ? "Avise que não consegui ler a agenda, então deixei os avisos ligados." : "Os avisos ficam guardados até a pausa."}`;
  }
  async function desliga(motivo = "") {
    const e = est(); if (!e) return "O modo estudo já está desligado."; ctx.foco("encerrar"); const min = Math.max(0, (e.dia === c.dia() ? 0 : c.dados.dias[e.dia] || 0) + (c.dados.dias[c.dia()] || 0) - (e.min0 || 0)); await descala();
    const m = ctx.midia(); if (e.som && m?.playing && m.title === e.som) await chama(C.MediaTogglePlayPause, { id: m.umid }); muda(null); ctx.pinta(); parado = 0;
    const t = min ? `${min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min} min`} de estudo` : "Modo estudo desligado"; ctx.cartao({ t, s: motivo || (guardadas.size ? "Já mostro o que chegou" : e.calado ? "Avisos ligados de novo" : "Bom descanso") }); return `Modo estudo desligado. ${min ? `Foram ${min} minutos de foco.` : ""} ${guardadas.size} conversa(s) guardada(s).`;
  }
  /** Só guarda avisos durante o foco. Na pausa eles aparecem. */
  const segura = (nome = "") => { const e = est(); if (!e?.calado || !ctx.focando()) return false; return !String(cfg()["estudo-passa"] || "").split(",").map(c.liso).filter(Boolean).some((x) => c.liso(nome).includes(x)); };
  setInterval(() => {
    const e = est(); vendo = ctx.naPausa() ? vendo + 1 : 0; /* o cartão da pausa cede o lugar depois de uns 8 segundos */ if (guardadas.size && !segura() && (!ctx.ocupado() || vendo > 3)) { const l = [...guardadas].map(([k, v]) => ({ k, ...v })); guardadas.clear(); ctx.mostraGuardadas(l); } if (!e || ligando) return;
    if (e.calado && !podeCalar()) { descala(); ctx.cartao({ t: "Sobreaviso começou", s: "Avisos ligados de novo" }); } /* passou das 5 horas ou ficou 25 min sem foco: não deixa o Windows mudo por esquecimento */
    parado = ctx.correndo() ? 0 : parado || Date.now(); if (Date.now() - e.em > 18e6 || (parado && Date.now() - parado > 15e5)) desliga("Desliguei porque o foco estava parado");
  }, 2000);
  return { pinta: () => ctx.pinta(), ligado: () => !!est(), liga, desliga, troca: () => (est() ? desliga() : liga()), segura, guarda(k, nome) { const v = guardadas.get(k); guardadas.set(k, { nome, n: (v?.n || 0) + 1 }); } };
}
