/** OpenAI, opcional: entra na frente do Gemini para resolver questões, explicar e ler a tela. Se falhar, o Gemini assume. */
export const GPT = { rapido: "gpt-6-luna", equilibrado: "gpt-6.1-terra", caprichado: "gpt-6.2-sol" };
export const ehGPT = (m) => /^gpt-/.test(m || "");
/** Esquema do Gemini no formato estrito da OpenAI: tudo obrigatório, e o que era opcional aceita null. */
export function estrito(s, opcional) {
  const t = String(s.type || "STRING").toLowerCase(), o = { type: opcional ? [t, "null"] : t }; if (s.description) o.description = s.description; if (s.enum) o.enum = opcional ? [...s.enum, null] : s.enum;
  if (t === "array") o.items = estrito(s.items || { type: "STRING" });
  if (t === "object") { const p = s.properties || {}, tem = new Set(s.required || []); o.properties = Object.fromEntries(Object.entries(p).map(([k, x]) => [k, estrito(x, !tem.has(k))])); o.required = Object.keys(p); o.additionalProperties = false; }
  return o;
}
const semNulos = (v) => (Array.isArray(v) ? v.filter((x) => x !== null).map(semNulos) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null).map(([k, x]) => [k, semNulos(x)])) : v);
let aviso = "", avisado = "";
/** Problema da chave ou do crédito, para contar à pessoa uma vez só. */
export const avisoOpenAI = () => { if (!aviso || aviso === avisado) return ""; avisado = aviso; return aviso; };
const erro = (msg, status) => Object.assign(new Error(msg), { status });
const pensados = {}, recusas = {};
export async function pedeGPT({ chave, modelo, fotos = [], texto, esquema, nivel = "low", sinal }) {
  const id = modelo; for (let solto = !!recusas[id]; ; solto = true) {
    const t0 = Date.now(), r = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${chave}` }, signal: sinal, body: JSON.stringify({ model: modelo, store: false, max_output_tokens: 16000, reasoning: { effort: nivel },
      input: [{ role: "user", content: [...fotos.map((f) => ({ type: "input_image", image_url: `data:image/jpeg;base64,${f}`, detail: "high" })), { type: "input_text", text: solto ? `${texto}\n\nResponda só com um JSON que siga este esquema: ${JSON.stringify(esquema)}` : texto }] }],
      text: { format: solto ? { type: "json_object" } : { type: "json_schema", name: "resposta", strict: true, schema: (pensados[JSON.stringify(esquema)] ||= estrito(esquema)) } } }) });
    if (!r.ok) {
      const e = (await r.json().catch(() => null))?.error || {}, semCredito = /credit|quota|billing/i.test(`${e.code} ${e.type}`); console.warn("[openai]", modelo, r.status, String(e.code || e.type || "").slice(0, 60), String(e.param || "").slice(0, 60)); if (r.status === 400 && !solto) { recusas[id] = true; continue; }
      if (r.status === 401) aviso = "A OpenAI recusou a chave. Confira nas configurações do Notch."; else if (semCredito) aviso = "A conta da OpenAI está sem crédito."; else if ([403, 404].includes(r.status)) aviso = `Sua conta da OpenAI não tem acesso ao ${modelo}. Troque o modelo nas configurações.`; throw erro(`OpenAI HTTP ${r.status}`, r.status);
    }
    const j = await r.json(), c = (j.output || []).filter((x) => x.type === "message").flatMap((x) => x.content || []), t = c.filter((x) => x.type === "output_text").map((x) => x.text).join(""); aviso = avisado = "";
    console.info("[openai]", modelo, "em", Date.now() - t0, "ms, tokens", j.usage?.input_tokens, "+", j.usage?.output_tokens); if (j.status === "incomplete" || !t) throw new Error("a resposta da OpenAI veio incompleta"); return semNulos(JSON.parse(t));
  }
}
