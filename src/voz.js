import { core } from "@seelen-ui/lib/tauri";
import * as tauri from "@seelen-ui/lib/tauri";
const diz = (...a) => console.info("[voz]", ...a), prazo = (p, ms, m) => Promise.race([p, new Promise((_, e) => setTimeout(() => e(new Error(m)), ms))]);
const TAXA = 16000, CHAMADAS = ["ei", "oi", "olá"];

function wav(pedacos) {
  const n = pedacos.reduce((s, p) => s + p.length, 0), b = new DataView(new ArrayBuffer(44 + n * 2)); let o = 0;
  const t = (s) => { for (const c of s) b.setUint8(o++, c.charCodeAt(0)); }, u4 = (v) => { b.setUint32(o, v, true); o += 4; }, u2 = (v) => { b.setUint16(o, v, true); o += 2; };
  t("RIFF"); u4(36 + n * 2); t("WAVEfmt "); u4(16); u2(1); u2(1); u4(TAXA); u4(TAXA * 2); u2(2); u2(16); t("data"); u4(n * 2);
  for (const p of pedacos) for (const x of p) { b.setInt16(o, Math.max(-1, Math.min(1, x)) * 32767, true); o += 2; }
  const u = new Uint8Array(b.buffer); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
}

/** A palavra de ativação é reconhecida aqui no PC. Só sai daqui o áudio gravado depois dela. */
export class Voz {
  ligada = false; ocupada = false; modo = "espera"; anel = []; total = 0; piso = 0.003; rms = []; pico = 0; gravado = []; fala = 0; quieto = 0; desde = 0;
  constructor(ev) { this.ev = ev; }

  async modelo() {
    if (Voz.pronto) return Voz.pronto;
    return (Voz.pronto = (async () => {
      const dir = await tauri.path.appDataDir(), url = async (n) => core.convertFileSrc(await tauri.path.join(dir, "widgets", "notch", "voz", n));
      const pega = async (n) => { const r = await fetch(await url(n)); if (!r.ok) throw new Error(`Arquivo de voz ausente: ${n}`); return r.arrayBuffer(); };
      const [js, a, b] = await Promise.all(["vosk.js", "modelo-pt.0", "modelo-pt.1"].map(pega));
      await new Promise((ok, erro) => { const s = document.createElement("script"); s.src = URL.createObjectURL(new Blob([js], { type: "text/javascript" })); s.onload = ok; s.onerror = () => erro(new Error("vosk.js não carregou")); document.head.append(s); });
      const pacote = URL.createObjectURL(new Blob([a, b], { type: "application/gzip" }));
      const t0 = Date.now(); try { const m = await prazo(globalThis.Vosk.createModel(pacote), 40000, "o modelo de voz não carregou"); diz(`modelo carregado em ${Date.now() - t0} ms`); return m; } finally { URL.revokeObjectURL(pacote); }
    })().catch((e) => { Voz.pronto = null; throw e; }));
  }

  async microfone() {
    if (this.ctx) return; if (this.abrindo) return this.abrindo;
    this.abrindo = this._microfone(); try { await this.abrindo; } finally { this.abrindo = null; }
  }
  async _microfone() {
    this.fluxo = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    this.ctx = new AudioContext({ sampleRate: TAXA }); await this.ctx.resume();
    this.fonte = this.ctx.createMediaStreamSource(this.fluxo); this.no = this.ctx.createScriptProcessor(2048, 1, 1);
    this.no.onaudioprocess = (e) => this.bloco(new Float32Array(e.inputBuffer.getChannelData(0)));
    this.fonte.connect(this.no); this.no.connect(this.ctx.destination);
    diz(`microfone aberto: ${this.ctx.sampleRate} Hz, ${this.ctx.state}`);
  }

  /** Hífen vira espaço, e palavras fora do vocabulário do modelo são recusadas com aviso. */
  async prepara(nome) {
    const n = nome.toLowerCase().replace(/[-–_.,!?]/g, " ").replace(/\s+/g, " ").trim().replace(/^(ei|oi|olá) /, "");
    if (!Voz.palavras) { const r = await fetch(core.convertFileSrc(await tauri.path.join(await tauri.path.appDataDir(), "widgets", "notch", "voz", "palavras.txt"))); if (r.ok) Voz.palavras = new Set((await r.text()).split("\n")); }
    const fora = Voz.palavras ? n.split(" ").filter((p) => !Voz.palavras.has(p)) : [];
    if (!n || fora.length) { const e = new Error(`Não consigo reconhecer "${fora[0] || nome}" como nome. Escolha outro nas configurações do Notch.`); e.nome = true; throw e; }
    return n;
  }
  /** Uma operação por vez: ligar e desligar juntos abriria dois microfones. */
  fila(fn) { const p = (this.ultima || Promise.resolve()).catch(() => {}).then(fn); this.ultima = p; return p; }
  liga(nome) { return this.fila(() => this._liga(nome)); }
  desliga() { return this.fila(() => this._desliga()); }
  async _liga(nome) {
    let ruim; try { nome = await this.prepara(nome); } catch (e) { if (!e.nome) throw e; ruim = e; }
    if (ruim) { await this._desliga(); throw ruim; }
    if (this.ligada && this.nome === nome) return;
    await this._desliga(); const m = await this.modelo(); await this.microfone();
    this.nome = nome; this.rec = new m.KaldiRecognizer(TAXA, JSON.stringify([...CHAMADAS.map((c) => `${c} ${nome}`), nome, "[unk]"]));
    this.rec.setWords(true); this.base = this.total;
    this.rec.on("result", ({ result }) => this.confere(result));
    /* Com ruído de fundo o reconhecedor não percebe a pausa: ao ouvir o nome, pedimos o resultado logo. */
    this.rec.on("partialresult", ({ result }) => { if (this.modo !== "espera" || this.ocupada || this.pedindo || !new RegExp(`(^|(ei|oi|olá) )${nome}$`).test(result.partial || "")) return; const r = this.rec; this.pedindo = setTimeout(() => { this.pedindo = null; if (this.rec === r && this.modo === "espera") r.retrieveFinalResult(); }, 550); });
    this.ligada = true; diz(`escutando o nome "${nome}"`);
  }
  async _desliga() {
    this.ligada = false; this.modo = "espera"; this.nome = null; try { this.rec?.remove(); } catch {} this.rec = null;
    this.fluxo?.getTracks().forEach((t) => t.stop()); this.no?.disconnect(); await this.ctx?.close().catch(() => {}); this.ctx = this.fluxo = this.no = null; this.anel = []; this.ev.nivel?.(0);
  }

  confere({ result = [] }) {
    if (this.ocupada || this.modo !== "espera" || !this.ligada) return;
    const alvo = this.nome.split(" "), ult = alvo.length - 1;
    for (let i = 0; i + ult < result.length; i++) {
      const p = result.slice(i, i + alvo.length);
      if (!p.every((w, k) => w.word === alvo[k])) continue;
      const conf = Math.min(...p.map((w) => w.conf)), dura = p[ult].end - p[0].start, chamou = i > 0 && CHAMADAS.includes(result[i - 1].word), ini = this.base + p[0].start * TAXA,
        /* sem o "ei", só vale se você não vinha falando: evita disparar com a palavra no meio de uma conversa */
        antes = this.anel.reduce((t, [pos, x, f]) => t + (f && pos + x.length > ini - 1.8 * TAXA && pos + x.length < ini ? x.length / TAXA : 0), 0), ok = (chamou || antes < 0.6) && conf >= (chamou ? 0.7 : 0.85) && dura >= 0.25 && (chamou || !i);
      diz(`nome ouvido: confiança ${conf.toFixed(2)}, ${dura.toFixed(2)} s, com "ei": ${chamou}, fala antes ${antes.toFixed(1)} s, aceito: ${ok}`); if (!ok) { if (conf >= 0.5 && (chamou || !i)) this.ev.quase?.(); continue; }
      /* O pedido pode vir colado no nome: recupera do anel o que já foi dito e segue gravando até a pausa. */
      const depois = this.base + (p[ult].end + 0.15) * TAXA, pedaco = this.anel.filter(([pos, x]) => pos + x.length > this.base + (p[0].start - 0.4) * TAXA); if (!pedaco.length) pedaco.push(...this.anel.slice(-20));
      let fala = 0, quieto = 0; for (const [pos, x, f] of pedaco) { const t = x.length / TAXA; if (f && pos > depois) { fala += t; quieto = 0; } else quieto += t; }
      if (this.ev.chamou?.(pedaco.map((x) => x[1]), fala, quieto)) return;
      this.ouve(pedaco.map((x) => x[1]), fala, quieto);
      return;
    }
  }

  /** Grava um pedido até você parar de falar. */
  async ouve(ja = [], fala = 0, quieto = 0) {
    if (this.ocupada) return;
    await this.microfone(); this.gravado = ja; this.fala = fala; this.quieto = quieto; this.desde = Date.now(); this.pico = 0; this.modo = "grava"; this.ev.estado("ouvindo", fala > 0.2);
  }
  cancela() { if (this.modo === "grava") { this.modo = "espera"; this.gravado = []; this.ev.estado("atento"); if (!this.ligada) this.desliga(); } }

  bloco(b) {
    const rms = Math.sqrt(b.reduce((s, x) => s + x * x, 0) / b.length), seg = b.length / TAXA;
    /* O piso é o som mais baixo dos últimos segundos, então acompanha ventilador, chuva ou ruído branco. */
    this.rms.push(rms); if (this.rms.length > 48) this.rms.shift(); const ord = [...this.rms].sort((x, y) => x - y); this.piso = ord[Math.floor(ord.length * 0.15)];
    if (this.modo === "grava") this.pico = Math.max(this.pico * 0.995, rms); const falando = rms > Math.max(0.006, this.piso * 2, this.modo === "grava" ? this.pico * 0.16 : 0);
    this.anel.push([this.total, b, falando]); this.total += b.length; while (this.anel.length > 1 && this.anel[0][0] < this.total - 15 * TAXA) this.anel.shift();
    this.ev.audio?.(b); if (!this.ocupada || this.ouvindoVivo) this.ev.nivel?.(falando ? Math.min(1, (rms - this.piso) * 9) : 0);
    if (this.rec && this.modo === "espera") this.rec.acceptWaveformFloat(this.ocupada ? new Float32Array(b.length) : b.slice(), TAXA);
    else if (this.rec) this.base += b.length;
    if (this.modo !== "grava") return;
    this.gravado.push(b); if (falando) { this.fala += seg; this.quieto = 0; } else this.quieto += seg;
    const idade = (Date.now() - this.desde) / 1000;
    if (this.fala < 0.25 && idade > 7) { diz(`ninguém falou: piso ${this.piso.toFixed(4)}, pico ${this.pico.toFixed(3)}`); return this.cancela(); }
    if ((this.fala >= 0.25 && this.quieto > 1.1) || idade > 15) { diz(`pedido gravado: ${this.fala.toFixed(1)} s de fala, piso ${this.piso.toFixed(4)}, pico ${this.pico.toFixed(3)}${this.quieto > 1.1 ? "" : ", por tempo"}`); this.entrega(this.gravado); }
  }
  entrega(p) { this.modo = "espera"; this.gravado = []; if (!this.ligada) this.desliga(); this.ev.pedido(wav(p)); }

  diz(texto, comVoz) {
    return new Promise((ok) => {
      if (!comVoz || !texto || !globalThis.speechSynthesis) return ok();
      const f = new SpeechSynthesisUtterance(texto.replace(/[*_#`]/g, "")), v = speechSynthesis.getVoices().filter((i) => /^pt/i.test(i.lang));
      f.voice = v.find((i) => /natural/i.test(i.name) && /BR/i.test(i.lang)) || v.find((i) => /BR/i.test(i.lang)) || v[0] || null; f.lang = "pt-BR"; f.rate = 1.08;
      const t = setTimeout(ok, 4000 + texto.length * 110); f.onend = f.onerror = () => { clearTimeout(t); ok(); };
      speechSynthesis.cancel(); speechSynthesis.speak(f);
    });
  }
  cala() { globalThis.speechSynthesis?.cancel(); }
}
