export const tipo = (n) => (n <= 1 ? ["sol", "Céu limpo"] : n === 2 ? ["parcial", "Parcialmente nublado"] : n === 3 ? ["nuvem", "Nublado"] : n <= 48 ? ["nevoa", "Névoa"] : n >= 95 ? ["raio", "Tempestade"] : n >= 71 && n <= 77 ? ["nuvem", "Neve"] : ["chuva", "Chuva"]);
const UF = { AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins" };
const simples = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
/** Aceita "Cidade", "Cidade/UF", "Cidade - UF" e "Cidade, Estado". */
export function escolheCidade(l, estado) { const e = simples(UF[estado?.toUpperCase()] || estado); return (e && l.find((i) => simples(i.admin1).includes(e))) || l.find((i) => i.country_code === "BR") || l[0]; }

/** Junta horas seguidas de chuva em faixas, para virar fala. */
export function chuva(h) {
  if (!h?.time?.length) return ""; const hoje = h.time[0].slice(0, 10), g = [];
  h.time.forEach((t, i) => { const p = h.precipitation_probability?.[i] ?? 0, mm = h.precipitation?.[i] ?? 0; if (p < 30 && mm < 0.2) return; const u = g.at(-1); if (u && u.i === i - 1) { u.i = i; u.fim = t; u.p = Math.max(u.p, p); u.mm += mm; } else g.push({ i, ini: t, fim: t, p, mm }); });
  const hr = (t) => `${Number(t.slice(11, 13))}h`, fimHr = (t) => `${(Number(t.slice(11, 13)) + 1) % 24}h`;
  return g.length ? `Chuva nas próximas 24 horas: ${g.map((x) => `${x.ini.slice(0, 10) === hoje ? "hoje" : "amanhã"} das ${hr(x.ini)} às ${fimHr(x.fim)}, até ${Math.round(x.p)}% de chance, ${x.mm.toFixed(1).replace(".", ",")} mm`).join("; ")}. ` : "Sem chuva prevista nas próximas 24 horas. ";
}

/** Previsão em texto para o assistente (Open-Meteo, sem chave). */
export const previsao = async (cidade) => (await previsaoCompleta(cidade)).texto;
export async function previsaoCompleta(cidade) {
  const j = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
  const [nome, estado] = String(cidade).split(/\s*[/,]\s*|\s+-\s+/), g = await j(`https://geocoding-api.open-meteo.com/v1/search?count=10&language=pt&name=${encodeURIComponent(nome)}`), l = escolheCidade(g.results || [], estado);
  if (!l) return { texto: `Erro: cidade não encontrada: ${cidade}` };
  const d = await j(`https://api.open-meteo.com/v1/forecast?latitude=${l.latitude}&longitude=${l.longitude}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&hourly=precipitation_probability,precipitation,temperature_2m,weather_code&forecast_hours=24&timezone=auto&forecast_days=4`);
  const D = d.daily, dias = D.time.map((t, i) => `${i ? new Date(`${t}T12:00`).toLocaleDateString("pt-BR", { weekday: "long" }) : "hoje"}: ${tipo(D.weather_code[i])[1].toLowerCase()}, ${Math.round(D.temperature_2m_min[i])} a ${Math.round(D.temperature_2m_max[i])} graus, ${D.precipitation_probability_max?.[i] ?? "?"}% de chance de chuva`);
  const H = d.hourly, P = H?.precipitation_probability || [], k = P.findIndex((p) => p >= 50), ini = Math.max(0, Math.min((H?.time?.length || 0) - 6, k > 4 ? k - 1 : 0)), ic = (cod, t) => { const n = Number(t.slice(11, 13)), i = tipo(cod)[0]; return i === "sol" && (n >= 19 || n < 6) ? "lua" : i; };
  const horas = H?.temperature_2m && H.weather_code ? H.time.slice(ini, ini + 6).map((t, i) => ({ h: Number(t.slice(11, 13)), ic: ic(H.weather_code[ini + i], t), t: Math.round(H.temperature_2m[ini + i]), p: Math.round(P[ini + i] || 0) })) : [];
  const cena = { cidade: l.name, nome: tipo(d.current.weather_code)[1], ic: tipo(d.current.weather_code)[0], t: Math.round(d.current.temperature_2m), max: Math.round(D.temperature_2m_max[0]), min: Math.round(D.temperature_2m_min[0]), chuva: Math.round(D.precipitation_probability_max?.[0] ?? 0), horas };
  const porHora = (H?.time || []).map((t, i) => ({ d: t.slice(0, 10), h: Number(t.slice(11, 13)), p: Math.round(P[i] || 0) }));
  return { cena, porHora, texto: `${l.name}, ${l.admin1 || l.country}: ${Math.round(d.current.temperature_2m)} graus agora, ${tipo(d.current.weather_code)[1].toLowerCase()}. ${chuva(d.hourly)}${dias.join("; ")}.` };
}
