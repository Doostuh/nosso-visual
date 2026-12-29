/** Rosto de robô de mesa, desenho nosso: olhos luminosos numa tela escura. */
export const HUMORES = ["feliz", "surpreso", "triste", "curioso", "apaixonado", "bravo"];
export class Olhos {
  estado = "sono"; nivel = 0; mouse = 0;
  constructor(els) {
    this.els = els; els.forEach((e) => (e.innerHTML = "<i></i><i></i>")); this.muda("sono");
    const pisca = () => { this.pisca(); if (Math.random() < 0.22) setTimeout(() => this.pisca(), 230); setTimeout(pisca, 2200 + Math.random() * 3800); }; setTimeout(pisca, 1500);
    /* parado, olha em volta de vez em quando */
    setInterval(() => { if (this.estado !== "atento" || Date.now() - this.mouse < 2500) return; const r = Math.random(); this.mira(r < 0.3 ? -0.9 : r < 0.6 ? 0.9 : 0, r < 0.6 ? -0.1 : 0); }, 2300);
  }
  pisca() { this.els.forEach((e) => { e.dataset.pisca = ""; setTimeout(() => delete e.dataset.pisca, 120); }); }
  muda(s) { if (this.estado === s) return; this.estado = s; this.els.forEach((e) => { e.dataset.estado = s; if (s !== "falando") delete e.dataset.humor; }); if (s === "ouvindo") this.mira(0, 0); if (s !== "ouvindo" && s !== "atento") this.som(0); }
  humor(h, ms = 0) { const v = HUMORES.includes(h) ? h : null; this.els.forEach((e) => (v ? (e.dataset.humor = v) : delete e.dataset.humor)); clearTimeout(this.t); if (v && ms) this.t = setTimeout(() => this.humor(null), ms); }
  /** 0 a 1: quanto mais alto você fala, mais os olhos crescem e balançam. */
  som(n) { this.nivel = n > this.nivel ? n : this.nivel * 0.7 + n * 0.3; this.lado = -(this.lado || 1); this.els.forEach((e) => { e.style.setProperty("--som", this.nivel.toFixed(2)); e.style.setProperty("--gira", `${(this.nivel > 0.12 ? this.lado * this.nivel * 5 : 0).toFixed(1)}deg`); }); }
  mira(x, y) { this.els.forEach((e) => { e.style.setProperty("--ox", x.toFixed(2)); e.style.setProperty("--oy", y.toFixed(2)); }); }
  olha(dx, dy) { if (this.estado === "ouvindo" || this.estado === "pensando") return; this.mouse = Date.now(); const d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / 260); this.mira((dx / d) * f, (dy / d) * f); }
}
