/** Conversa por voz em tempo real (Gemini Live): áudio contínuo nos dois sentidos, com interrupção. */
const URL_WS = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent";
const b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const pcm = (f) => { const o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) o[i] = Math.max(-1, Math.min(1, f[i])) * 32767; return b64(new Uint8Array(o.buffer)); };
const jpeg = (webp) => new Promise((ok) => { const i = new Image(); i.onload = () => { const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0); ok(c.toDataURL("image/jpeg", 0.85).split(",")[1]); }; i.onerror = () => ok(null); i.src = `data:image/webp;base64,${webp}`; });

export class AoVivo {
  ativa = false; pronta = false; gera = 0; novo = false; espera = []; tocando = new Set(); viu = false; ultima = 0;
  /** ev: estado(s), nivel(n), texto(t), ferramenta(nome, args, viu), fim(motivo) */
  constructor(ev) { this.ev = ev; }

  abre(op) {
    this.op = op; this.ativa = true; this.pronta = false; this.espera = [...(op.audio || [])]; this.viu = !!op.texto; this.virou = false; this.fala = ""; this.ouvido = ""; this.gera++; this.novo = false; this.motivo = null; this.encerrando = this.descarta = this.gerando = false; this.ultima = Date.now();
    return this.conecta(true).catch((e) => { if (!this.ativa || e.definitivo) throw e; console.warn("[vivo] nova tentativa:", e.message); return this.conecta(false); }).catch((e) => { this.fecha(null); throw e; });
  }
  conecta(completo) {
    return new Promise((ok, erro) => {
      const { chave, modelo, voz, sistema, ferramentas } = this.op, ws = (this.ws = new WebSocket(`${URL_WS}?key=${encodeURIComponent(chave)}`)); ws.binaryType = "arraybuffer"; const t0 = Date.now();
      const prazo = setTimeout(() => { erro(new Error("a conversa demorou para conectar")); ws.close(); }, 9000);
      ws.onopen = () => this.envia({ setup: {
        model: `models/${modelo}`, generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voz } } } },
        systemInstruction: { parts: [{ text: sistema }] }, tools: [{ functionDeclarations: ferramentas }], outputAudioTranscription: {}, inputAudioTranscription: {},
        ...(completo && { contextWindowCompression: { slidingWindow: {} }, realtimeInputConfig: { automaticActivityDetection: { startOfSpeechSensitivity: "START_SENSITIVITY_LOW", prefixPaddingMs: 200, silenceDurationMs: 600 } } }),
      } });
      ws.onmessage = async ({ data }) => {
        if (ws !== this.ws) return; let m; try { m = JSON.parse(typeof data === "string" ? data : new TextDecoder().decode(data)); } catch { return; }
        if (m.setupComplete) { clearTimeout(prazo); this.pronta = true; console.info("[vivo] conectada em", Date.now() - t0, "ms"); for (const a of this.espera) this.audio(a); this.espera = []; if (this.op.texto) this.envia({ realtimeInput: { text: this.op.texto } }); this.ev.estado(this.op.texto ? "pensando" : "ouvindo"); this.relogio = setInterval(() => this.confere(), 1000); ok(); return; }
        this.recebe(m);
      };
      ws.onclose = ({ code, reason }) => {
        clearTimeout(prazo); if (ws !== this.ws) return;
        if (!this.pronta) { const e = new Error(`${code} ${reason || "sem motivo"}`.slice(0, 200)); e.definitivo = /quota|exhausted|api key|permission|leaked/i.test(reason || ""); erro(e); return; }
        console.info("[vivo] encerrada pelo servidor:", code, String(reason || "").slice(0, 120)); this.fecha(/quota|exhausted/i.test(reason || "") ? "limite" : "caiu");
      };
    });
  }
  envia(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); }
  audio(b) { if (!this.ativa) return; if (!this.pronta) { this.espera.push(b); if (this.espera.length > 160) this.espera.shift(); return; } for (let i = 0; i < b.length; i += 1024) this.envia({ realtimeInput: { audio: { data: pcm(b.subarray(i, i + 1024)), mimeType: "audio/pcm;rate=16000" } } }); }
  /** Corta o que está falando e passa para outro assunto; o resto da fala antiga é descartado. */
  pula(t) { this.cala(); this.gera++; this.descarta = !!this.gerando; this.acabou = false; this.texto(t, true); }
  /** externo: texto vindo de fora (notícias); enquanto ele vale, nenhuma ação é aceita. */
  texto(t, externo) { this.ultima = Date.now(); if (externo) { this.viu = true; this.novo = true; } else this.fala = ""; this.envia({ realtimeInput: { text: t } }); this.ev.estado("pensando"); }

  recebe(m) {
    const s = m.serverContent;
    if (s) {
      if (s.inputTranscription?.text) { if (this.virou) { this.ouvido = ""; this.ev.falou?.(); } this.ouvido = (this.ouvido || "") + s.inputTranscription.text; this.ev.ouvi?.(this.ouvido.trim()); this.ultima = Date.now(); if (this.virou) { this.viu = false; this.virou = false; } }
      if (s.generationComplete || s.turnComplete || s.interrupted) { if (this.descarta) { this.descarta = this.gerando = false; if (!s.interrupted) return; } this.gerando = false; } else if (s.modelTurn || s.outputTranscription) this.gerando = true;
      if (this.descarta) return;
      if (s.interrupted) { this.ev.falou?.(true); this.cala(); this.fala = ""; this.gera++; this.novo = false; this.ev.estado("ouvindo"); }
      if (s.outputTranscription?.text) this.dito(s.outputTranscription.text);
      for (const p of s.modelTurn?.parts || []) if (p.inlineData?.data) this.toca(p.inlineData.data);
      if (s.turnComplete) { this.virou = true; this.ultima = Date.now(); this.acabou = true; this.novo = true; if (!this.tocando.size) this.silenciou(); }
    }
    if (m.toolCall) this.usa(m.toolCall.functionCalls || []);
    if (m.goAway) console.info("[vivo] o servidor vai encerrar a sessão");
  }
  /** A transcrição chega antes do som: espera a hora em que a frase vai soar. */
  dito(t) {
    const g = this.gera, zera = this.novo, falta = this.ctx && this.tocando.size ? Math.max(0, (this.quando - this.ctx.currentTime) * 1000) : 0; this.novo = false;
    const mostra = () => { if (!this.ativa || g !== this.gera) return; if (zera) this.fala = ""; this.fala += t; this.ev.texto(this.fala.trim()); }; falta < 40 ? mostra() : setTimeout(mostra, falta);
  }
  async usa(l) { this.usando = (this.usando || 0) + 1; try { await this.executa(l); } finally { this.usando--; } }
  async executa(l) {
    this.ultima = Date.now(); if (!this.tocando.size) this.ev.estado("pensando"); const r = [];
    for (const f of l) {
      if (f.name === "encerrar_conversa") { this.encerrando = true; r.push({ id: f.id, name: f.name, response: { result: "Despeça-se em poucas palavras." } }); clearTimeout(this.despedida); this.despedida = setTimeout(() => this.fecha("tchau"), 9000); continue; }
      const v = await this.ev.ferramenta(f.name, f.args || {}, this.viu);
      if (v?.imagem) { const j = await jpeg(v.imagem); if (j) { this.viu = true; this.virou = false; this.envia({ realtimeInput: { video: { data: j, mimeType: "image/jpeg" } } }); } }
      if (v?.encerra) { this.encerrando = true; clearTimeout(this.despedida); this.despedida = setTimeout(() => this.fecha("tchau"), 12000); }
      if (v?.externo) { this.viu = true; this.virou = false; }
      r.push({ id: f.id, name: f.name, response: { result: v?.texto || v } });
    }
    this.ultima = Date.now(); this.envia({ toolResponse: { functionResponses: r } });
  }

  toca(dados) {
    if (!this.ctx) { this.ctx = new AudioContext({ sampleRate: 24000 }); this.ctx.resume(); this.saida = this.ctx.createAnalyser(); this.saida.fftSize = 512; this.saida.connect(this.ctx.destination); this.quando = 0; }
    const bin = atob(dados), n = bin.length >> 1; if (!n) return; const buf = this.ctx.createBuffer(1, n, 24000), f = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { let v = bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8); if (v > 32767) v -= 65536; f[i] = v / 32768; }
    const s = this.ctx.createBufferSource(); s.buffer = buf; s.connect(this.saida); if (!this.tocando.size) { this.acabou = false; this.ev.estado("falando"); this.boca(); }
    this.quando = Math.max(this.quando, this.ctx.currentTime + 0.06); s.start(this.quando); this.quando += buf.duration; this.tocando.add(s);
    s.onended = () => { this.tocando.delete(s); this.ultima = Date.now(); if (!this.tocando.size && this.acabou) this.silenciou(); };
  }
  /** Os olhos acompanham o volume real da voz. */
  boca() { const d = new Float32Array(512), passo = () => { if (!this.tocando.size || !this.saida) return this.ev.nivel(0); this.saida.getFloatTimeDomainData(d); let s = 0; for (const x of d) s += x * x; this.ev.nivel(Math.min(1, Math.sqrt(s / d.length) * 5)); setTimeout(passo, 60); }; passo(); }
  silenciou() { if (this.encerrando) return this.fecha("tchau"); if (this.ativa) { this.ev.estado("ouvindo"); this.ev.terminou?.(); } }
  cala() { for (const s of this.tocando) { s.onended = null; try { s.stop(); } catch {} } this.tocando.clear(); this.quando = 0; }
  confere() { if (this.tocando.size || this.usando) { this.ultima = Date.now(); return; } if (Date.now() - this.ultima > (this.op.silencio || 25) * 1000) this.fecha("silencio"); }
  fecha(motivo) {
    if (!this.ativa) return; this.ativa = this.pronta = false; clearInterval(this.relogio); clearTimeout(this.despedida); this.cala(); this.ctx?.close().catch(() => {}); this.ctx = this.saida = null; this.espera = [];
    const ws = this.ws; this.ws = null; try { ws?.close(); } catch {} if (motivo) { console.info("[vivo] fim:", motivo); this.ev.fim(motivo); }
  }
}
