import * as c from "./comum.js";
/** Vidro desfocado de verdade: cada cartão desenha o pedaço do papel de parede que está atrás dele, com desfoque. */
/** O papel padrão do Seelen não é arquivo: é um degradê com a cor de destaque do Windows. Refazemos o mesmo desenho. */
let ultimoDiz = "", cores = null, escuro = true;
async function padrao() {
  const s = await c.Settings.getAsync().catch(() => null); if (s?.inner?.byWidget?.["@seelen/wallpaper-manager"]?.enabled === false || !cores) return null;
  const cor = (v) => ([v?.r, v?.g, v?.b].every(Number.isFinite) ? `rgb(${v.r},${v.g},${v.b})` : null), de = cor(cores.accent_darkest), ate = cor(escuro ? cores.accent_dark : cores.accent); if (!de || !ate) return null;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900" color-interpolation-filters="sRGB"><defs><linearGradient id="g" gradientTransform="rotate(236, 0.5, 0.5)" x1="50%" y1="0%" x2="50%" y2="100%"><stop offset="0%" stop-color="${de}"/><stop offset="100%" stop-color="${ate}"/></linearGradient><filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.007 0.003" numOctaves="1" seed="2" stitchTiles="stitch" result="t"/><feGaussianBlur stdDeviation="20 0" in="t" edgeMode="duplicate" result="b"/><feColorMatrix type="saturate" values="0" in="b" result="m"/><feBlend mode="color-dodge" in="SourceGraphic" in2="m"/></filter></defs><rect width="1600" height="900" fill="${de}"/><rect width="1600" height="900" fill="url(#g)" filter="url(#f)"/></svg>`)}`;
}
let img = null, url = null, papeis = [], mesas = null, ligado = true;
const raiz = document.documentElement;
export function encaixa() {
  if (!img || !ligado) return; const e = Math.max(innerWidth / img.naturalWidth, innerHeight / img.naturalHeight), w = img.naturalWidth * e, h = img.naturalHeight * e;
  raiz.style.setProperty("--pw", `${w}px ${h}px`);
  document.querySelectorAll(".vidro").forEach((v) => { const r = v.getBoundingClientRect(); v.style.setProperty("--pp", `${(innerWidth - w) / 2 - r.left + 40}px ${(innerHeight - h) / 2 - r.top + 40}px`); });
}
let vez = 0;
async function troca() {
  const eu = ++vez;
  const m = await c.monitorPrincipal(), v = mesas?.monitors?.[m?.id], a = v?.workspaces?.flat().find((i) => i.id === v.active_workspace), p = papeis.find((i) => i.id === a?.wallpaper);
  const arq = p && (p.type === "Image" ? p.filename : p.thumbnailFilename), novo = !ligado ? null : arq ? c.urlArquivo(`${p.metadata.path}\\${arq}`) : mesas && !p ? await padrao() : null;
  const diz = `${mesas ? "mesas" : "sem mesas"}, monitor ${v ? "ok" : "não achado"}, papel ${a?.wallpaper || "nenhum"} (${p?.type || "-"}), cores ${cores ? "ok" : "não"}, ligado ${ligado}`; if (diz !== ultimoDiz) { ultimoDiz = diz; console.info("[vidro]", diz); }
  if (eu !== vez || novo === url) return; url = novo; if (!novo) { img = null; raiz.removeAttribute("data-desfoque"); return; }
  const i = new Image(); i.onload = () => { if (url !== novo) return; console.info("[vidro] desfoque:", novo.startsWith("data:") ? "papel padrão" : "imagem"); img = i; raiz.style.setProperty("--papel", `url("${novo.replace(/"/g, "%22")}")`); encaixa(); raiz.setAttribute("data-desfoque", ""); }; i.onerror = () => { if (url === novo) { img = null; raiz.removeAttribute("data-desfoque"); } }; i.src = novo;
}
export const usaDesfoque = (s) => { ligado = s; troca(); };
export const iniciaFundo = () => Promise.allSettled([c.observa(c.C.SystemGetColors, c.Ev.ColorsChanged, (v) => { cores = v; troca(); }), c.observa(c.C.SystemGetDarkMode, c.Ev.DarkModeChanged, (v) => { escuro = !!v; troca(); }), c.observa(c.C.StateGetWallpapers, c.Ev.StateWallpapersChanged, (l) => { papeis = l; troca(); }), c.observa(c.C.StateGetVirtualDesktops, c.Ev.VirtualDesktopsChanged, (m) => { mesas = m; troca(); })]);
