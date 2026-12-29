import { dados, muda, dia } from "./comum.js";
const API = "https://api.todoist.com/api/v1";
const local = (d) => `${dia(d)}T${d.toTimeString().slice(0, 5)}`;
class Falha extends Error { constructor(n) { super(`HTTP ${n}`); this.n = n; } }

/** Só o painel fala com o Todoist; o notch recebe tudo pelo canal interno. */
export class Sincronia {
  chave = ""; projeto = ""; pid = null; rodando = false; denovo = false; espera = 0; parado = false;
  constructor(aviso) { this.aviso = aviso; setInterval(() => this.roda(), 20000); addEventListener("online", () => this.roda()); }
  configura(chave, projeto) {
    chave = String(chave || "").trim(); projeto = String(projeto || "").trim();
    if (chave === this.chave && projeto === this.projeto) return;
    this.chave = chave; this.projeto = projeto; this.pid = null; this.parado = false; this.aviso({}); this.roda();
  }
  empurra() { if (dados.apagadas.length || dados.tarefas.some((t) => t.pend || t.data || (!t.tid && !t.ok))) { clearTimeout(this.espera); this.espera = setTimeout(() => this.roda(), 400); } }
  async pede(rota, metodo = "GET", corpo) {
    const r = await fetch(API + rota, { method: metodo, headers: { Authorization: `Bearer ${this.chave}`, ...(corpo && { "Content-Type": "application/json" }) }, body: corpo && JSON.stringify(corpo), signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Falha(r.status);
    return r.status === 204 ? null : r.json().catch(() => null);
  }
  async tudo(rota) { const l = []; let cur = null; do { const r = await this.pede(`${rota}${rota.includes("?") ? "&" : "?"}limit=200${cur ? `&cursor=${encodeURIComponent(cur)}` : ""}`); l.push(...r.results); cur = r.next_cursor; } while (cur); return l; }
  /** Se a tarefa já não existe lá, não há o que repetir. */
  async semFalta(p) { try { return await p; } catch (e) { if (e instanceof Falha && e.n === 404) return null; throw e; } }

  async roda() {
    if (!this.chave || this.parado) return;
    if (this.rodando) { this.denovo = true; return; }
    this.rodando = true; const chave = this.chave, projeto = this.projeto, mudou = () => chave !== this.chave || projeto !== this.projeto;
    try {
      if (!this.pid) {
        const ps = await this.tudo("/projects"); if (mudou()) return;
        const p = projeto ? ps.find((i) => i.name.toLowerCase() === projeto.toLowerCase()) : ps.find((i) => i.inbox_project || i.is_inbox_project);
        if (!p) { this.aviso({ erro: projeto ? "Projeto não encontrado" : "Entrada não encontrada" }); return; }
        this.pid = String(p.id);
        if (dados.conta !== this.pid) muda((d) => { d.tarefas = d.conta ? d.tarefas.filter((t) => !t.tid) : d.tarefas; d.apagadas = []; d.conta = this.pid; });
      }
      for (const tid of [...dados.apagadas]) { await this.semFalta(this.pede(`/tasks/${tid}`, "DELETE")); muda((d) => (d.apagadas = d.apagadas.filter((i) => i !== tid))); }
      for (const { id } of [...dados.tarefas]) {
        const t = dados.tarefas.find((i) => i.id === id); if (!t || mudou()) continue;
        if (!t.tid && !t.ok) {
          const n = await this.pede("/tasks", "POST", { content: t.t, project_id: this.pid, ...(t.quando && { due_string: t.quando.replace("T", " "), due_lang: "en" }) });
          muda((d) => { const x = d.tarefas.find((i) => i.id === id); if (x) { x.tid = String(n.id); if (!x.ok) delete x.pend; } else d.apagadas.push(String(n.id)); });
        } else if (t.pend && t.tid) {
          const quer = t.ok; await this.semFalta(this.pede(`/tasks/${t.tid}/${quer ? "close" : "reopen"}`, "POST"));
          muda((d) => { const x = d.tarefas.find((i) => i.id === id); if (x && x.ok === quer) delete x.pend; });
        }
      }
      for (const { id } of dados.tarefas.filter((t) => t.data)) {
        const t = dados.tarefas.find((i) => i.id === id), quer = t?.quando || t?.dia; if (!t || mudou()) continue;
        if (t.tid && !t.ok && quer) await this.semFalta(this.pede(`/tasks/${t.tid}`, "POST", { due_string: quer.replace("T", " "), due_lang: "en" }));
        muda((d) => { const x = d.tarefas.find((i) => i.id === id); if (x && (x.quando || x.dia) === quer) delete x.data; });
      }
      const la = (await this.tudo(`/tasks?project_id=${this.pid}`)).sort((a, b) => (a.child_order ?? 0) - (b.child_order ?? 0)); if (mudou()) return;
      const ids = new Set(la.map((t) => String(t.id))), sumiu = {};
      for (const t of dados.tarefas) if (t.tid && !t.ok && !t.pend && !ids.has(t.tid)) { const r = await this.semFalta(this.pede(`/tasks/${t.tid}`)); sumiu[t.tid] = r && !r.is_deleted && r.checked ? "feita" : "fora"; }
      const antes = JSON.stringify(dados.tarefas), novo = structuredClone(dados.tarefas).filter((t) => t.pend || sumiu[t.tid] !== "fora").filter((t) => t.pend || !t.ok || t.em === dia() || ids.has(t.tid));
      for (const t of novo) if (!t.pend && sumiu[t.tid] === "feita") { t.ok = true; t.em = dia(); }
      for (const r of la) {
        const tid = String(r.id), x = novo.find((t) => t.tid === tid);
        if (dados.apagadas.includes(tid)) continue;
        const so = r.due && !/T\d\d:\d\d/.test(r.due.datetime || r.due.date || "") ? String(r.due.date).slice(0, 10) : "", rep = !!r.due?.is_recurring; let q = r.due?.datetime || r.due?.date || ""; q = /T\d\d:\d\d/.test(q) ? (/Z$/.test(q) ? local(new Date(q)) : q.slice(0, 16)) : "";
        if (!x) novo.push({ id: crypto.randomUUID(), tid, t: r.content, ok: false, ...(q && { quando: q }), ...(so && { dia: so }), ...(rep && { rep }) }); else { x.t = r.content; if (!x.pend) x.ok = false; if (!x.data) { if (q) x.quando = q; else delete x.quando; if (so) x.dia = so; else delete x.dia; } if (rep) x.rep = true; else delete x.rep; }
      }
      const ordem = new Map(la.map((t, i) => [String(t.id), i])); novo.sort((a, b) => a.ok - b.ok || (ordem.get(a.tid) ?? 1e6) - (ordem.get(b.tid) ?? 1e6));
      if (JSON.stringify(novo) !== antes) muda((d) => (d.tarefas = novo));
      this.aviso({ ok: true });
    } catch (e) {
      const n = e instanceof Falha ? e.n : 0; console.warn("Todoist:", String(e));
      if (n === 401 || n === 403) this.parado = true;
      this.aviso({ erro: this.parado ? "Chave do Todoist recusada" : n === 429 ? "Todoist ocupado, tentando de novo" : "Sem conexão, sincronizo depois" });
    } finally { this.rodando = false; if (this.denovo) { this.denovo = false; setTimeout(() => this.roda(), 300); } }
  }
}
