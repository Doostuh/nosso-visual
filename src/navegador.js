import { PERFIL } from "./perfil.js";
import * as c from "./comum.js";
const NAVEGADOR = /[\\/](chrome|msedge|firefox|brave|opera|vivaldi)\.exe$/i;
/* Janelas que nunca são enviadas, mesmo que você peça. */
export const PRIVADO = new RegExp(`${PERFIL.paginas}|whatsapp|telegram|gmail|outlook|e-?mail|caixa de entrada|banco|bradesco|ita[uú]|santander|nubank|caixa econ|sicoob|sicredi|senha|password|inprivate|inc[oó]gnito|an[oô]nima`, "i");
const liso = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
export const janelas = async () => ((await c.chama(c.C.GetUserAppWindows)) || []).filter((j) => !j.isIconic && NAVEGADOR.test(j.process?.path || "")).sort((a, b) => b.lastForegroundAt - a.lastForegroundAt);
async function foto(j) { return ((await c.chama(c.C.GetUserAppWindowsPreviews)) || {})[j.id]?.data || null; }

/** Espera a página da pesquisa carregar e devolve só a imagem dessa janela. */
export async function verPesquisa(texto) {
  const alvo = liso(texto).slice(0, 40);
  for (let i = 0; i < 16; i++) {
    await dorme(500); const j = (await janelas()).find((w) => liso(w.title).includes(alvo)); if (!j || PRIVADO.test(j.title.replace(texto, ""))) continue;
    await dorme(1600); const agora = (await janelas()).find((w) => w.id === j.id); if (!agora || !liso(agora.title).includes(alvo)) return null; return foto(j);
  }
  return null;
}
export async function verAtual() {
  const j = (await janelas())[0]; if (!j) return { erro: "Erro: nenhum navegador aberto na tela." };
  if (PRIVADO.test(j.title)) return { erro: "Erro: essa página parece particular ou de trabalho, então não olho." };
  const img = await foto(j); return img ? { img } : { erro: "Erro: não consegui ver a janela." };
}
