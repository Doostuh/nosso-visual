/**
 * Ponte do nosso painel: entrega a sua agenda (só leitura) e as manchetes.
 * Implantar > Nova implantação > App da Web > Executar como: Eu > Quem pode acessar: Qualquer pessoa.
 * O endereço gerado funciona como uma senha: cole só nas configurações do Painel.
 */
const DIAS = 8;

function doGet(e) {
  const r = { v: 1, em: new Date().toISOString() };
  try { r.agenda = agenda_(); } catch (x) { r.erroAgenda = String(x).slice(0, 160); }
  try { const x = PropertiesService.getScriptProperties().getProperty("treino"); if (x) r.treino = JSON.parse(x); } catch (x) {}
  try { r.noticias = noticias_(String((e && e.parameter && e.parameter.temas) || "").slice(0, 200)); } catch (x) { r.erroNoticias = String(x).slice(0, 160); }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

/** O app Meu Treino manda aqui um resumo das cargas quando você termina um treino. Guarda só o último. */
function doPost(e) {
  const diz = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  try {
    const x = String((e && e.postData && e.postData.contents) || ""); if (x.length > 8500) throw new Error("resumo grande demais");
    const j = JSON.parse(x); if (j.k !== "treino" || j.v !== 1 || !Array.isArray(j.sess)) throw new Error("formato desconhecido");
    PropertiesService.getScriptProperties().setProperty("treino", JSON.stringify(j)); return diz({ ok: true });
  } catch (x) { return diz({ ok: false, erro: String(x.message || x).slice(0, 120) }); }
}

/** Rode esta função uma vez para autorizar e conferir. */
function testar() {
  const r = JSON.parse(doGet({ parameter: { temas: "concurso fiscal" } }).getContent());
  Logger.log("Compromissos: %s. Manchetes: %s. %s %s", (r.agenda || []).length, (r.noticias || []).length, r.erroAgenda || "", r.erroNoticias || "");
}

function agenda_() {
  const ini = new Date(); ini.setHours(0, 0, 0, 0);
  const fim = new Date(ini.getTime() + DIAS * 864e5), tz = Session.getScriptTimeZone(), vistos = {}, l = [];
  CalendarApp.getAllCalendars().filter((c) => c.isSelected() && !c.isHidden()).forEach((c) => c.getEvents(ini, fim).forEach((v) => {
    if (v.getMyStatus() === CalendarApp.GuestStatus.NO) return;
    const dia = v.isAllDayEvent(), f = (d) => (dia ? Utilities.formatDate(d, tz, "yyyy-MM-dd") : d.toISOString());
    const i = { t: (v.getTitle() || "Sem título").slice(0, 120), ini: f(dia ? v.getAllDayStartDate() : v.getStartTime()), fim: f(dia ? v.getAllDayEndDate() : v.getEndTime()), dia: dia, onde: (v.getLocation() || "").slice(0, 90) };
    const k = i.t + i.ini; if (!vistos[k]) { vistos[k] = 1; l.push(i); }
  }));
  return l.sort((a, b) => (a.ini < b.ini ? -1 : 1)).slice(0, 40);
}

function noticias_(temas) {
  const guarda = CacheService.getScriptCache(), k = "n" + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, temas)), pronto = guarda.get(k);
  if (pronto) return JSON.parse(pronto);
  const fimUrl = "hl=pt-BR&gl=BR&ceid=BR:pt-419", ts = temas.split(",").map((t) => t.trim()).filter(String).slice(0, 4);
  const fontes = [{ tema: "Brasil", url: "https://news.google.com/rss?" + fimUrl }].concat(ts.map((t) => ({ tema: t, url: "https://news.google.com/rss/search?q=" + encodeURIComponent(t + " when:3d") + "&" + fimUrl })));
  const res = UrlFetchApp.fetchAll(fontes.map((f) => ({ url: f.url, muteHttpExceptions: true }))), l = [];
  res.forEach((r, n) => {
    if (r.getResponseCode() !== 200) return;
    XmlService.parse(r.getContentText()).getRootElement().getChild("channel").getChildren("item").slice(0, 4).forEach((i) => {
      const x = (c) => i.getChildText(c) || "", fonte = x("source"); let t = x("title"); if (fonte && t.slice(-fonte.length - 3) === " - " + fonte) t = t.slice(0, -fonte.length - 3);
      l.push({ t: t.slice(0, 160), fonte: fonte.slice(0, 40), link: x("link"), em: new Date(x("pubDate")).toISOString(), tema: fontes[n].tema });
    });
  });
  if (!l.length) throw new Error("Nenhuma manchete recebida");
  guarda.put(k, JSON.stringify(l).slice(0, 99000), 1200);
  return l;
}
