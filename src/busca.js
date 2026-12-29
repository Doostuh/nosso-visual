/** Pesquisa sem abrir o navegador, pela Tavily: devolve o texto das páginas, não só os títulos. */
const curto = (t, n) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, n), site = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
export async function tavily(chave, query, op = {}) {
  const r = await fetch("https://api.tavily.com/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${chave}` }, signal: AbortSignal.timeout(20000), body: JSON.stringify({ query: query.slice(0, 390), search_depth: "basic", max_results: 5, ...op }) });
  if (!r.ok) { const e = new Error(`Tavily HTTP ${r.status}`); e.status = r.status; throw e; } const j = await r.json();
  return { resposta: curto(j.answer, 900), itens: (j.results || []).filter((i) => /^https?:\/\//.test(i.url || "")).map((i) => ({ t: curto(i.title, 160), txt: curto(i.content, 900), link: i.url, fonte: site(i.url), em: i.published_date || "", ...(op.include_raw_content && { corpo: curto(i.raw_content, 3200) }), ...(op.include_images && { imgs: (i.images || []).map((m) => (typeof m === "string" ? m : m?.url)).filter((m) => /^https:\/\//.test(m || "")).slice(0, 14) }) })) };
}
export async function pesquisa(chave, p) {
  if (!chave) return { erro: "a pesquisa precisa da chave gratuita da Tavily, que vai nas configurações do Notch" }; const t0 = Date.now();
  try {
    const v = await tavily(chave, p, { include_answer: true, ...(/\b(hoje|agora|ontem|not[ií]cia|[uú]ltim|resultado|jogo)/i.test(p) && { time_range: "week" }) }); console.info("[busca] em", Date.now() - t0, "ms,", v.itens.length, "páginas"); if (!v.itens.length) return { erro: "a pesquisa não trouxe resultados" };
    return { fontes: [...new Set(v.itens.map((i) => i.fonte))].slice(0, 4), texto: `${v.resposta ? `Resumo da busca: ${v.resposta}\n` : ""}Páginas:\n${v.itens.map((i) => `- ${i.fonte}${i.em ? ` (${i.em})` : ""}: ${i.t}. ${i.txt}`).join("\n")}` };
  } catch (e) { console.warn("[busca] falhou:", String(e.message || e)); return { erro: e.status === 401 || e.status === 403 ? "a chave da Tavily foi recusada" : [429, 432, 433].includes(e.status) ? "o limite gratuito da Tavily acabou por enquanto" : "a pesquisa está fora do ar" }; }
}
