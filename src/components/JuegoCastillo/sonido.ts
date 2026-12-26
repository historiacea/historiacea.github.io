/* Sonido sintetizado con Web Audio: golpes, pasos, viento y una melodía de laúd muy sencilla. */
export class Sonido {
  private ctx?: AudioContext;
  private salida?: GainNode;
  private ruido?: AudioBuffer;
  private reloj?: number;
  private paso = 0;
  tension = false;
  mudo = false;

  iniciar() {
    if (this.ctx) return void this.ctx.resume();
    const C = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!C) return;
    const c: AudioContext = (this.ctx = new C());
    this.salida = c.createGain();
    this.salida.gain.value = this.mudo ? 0 : 0.6;
    this.salida.connect(c.destination);
    const b = (this.ruido = c.createBuffer(1, c.sampleRate * 2, c.sampleRate));
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Viento
    const v = c.createBufferSource();
    v.buffer = b;
    v.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 380;
    f.Q.value = 0.7;
    const g = c.createGain();
    g.gain.value = 0.035;
    const o = c.createOscillator();
    const og = c.createGain();
    o.frequency.value = 0.13;
    og.gain.value = 0.02;
    o.connect(og).connect(g.gain);
    v.connect(f).connect(g).connect(this.salida);
    v.start();
    o.start();
    this.compas();
  }

  silenciar(m: boolean) {
    this.mudo = m;
    if (this.salida && this.ctx) this.salida.gain.setTargetAtTime(m ? 0 : 0.6, this.ctx.currentTime, 0.05);
  }

  pausar(p: boolean) {
    if (p) this.ctx?.suspend();
    else this.ctx?.resume();
  }

  private nota(f: number, dur: number, vol: number, tipo: OscillatorType = 'triangle', desliza = 0) {
    const { ctx: c, salida } = this;
    if (!c || !salida || c.state !== 'running') return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = tipo;
    o.frequency.value = f;
    if (desliza) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * desliza), c.currentTime + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(vol, c.currentTime + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(salida);
    o.start();
    o.stop(c.currentTime + dur + 0.05);
  }

  private soplo(f: number, dur: number, vol: number, q = 1, hasta = f) {
    const { ctx: c, salida, ruido } = this;
    if (!c || !salida || !ruido || c.state !== 'running') return;
    const s = c.createBufferSource();
    s.buffer = ruido;
    const b = c.createBiquadFilter();
    b.type = 'bandpass';
    b.Q.value = q;
    b.frequency.setValueAtTime(f, c.currentTime);
    b.frequency.exponentialRampToValueAtTime(hasta, c.currentTime + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    s.connect(b).connect(g).connect(salida);
    s.start(0, Math.random());
    s.stop(c.currentTime + dur + 0.02);
  }

  // Melodía en modo dórico de re
  private compas() {
    const re = 146.83;
    const esc = [0, 2, 3, 5, 7, 9, 10, 12, 14, 15];
    const calma = [0, -1, 4, -1, 3, 2, -1, 1, 0, -1, 2, 4, 5, -1, 4, -1, 7, -1, 6, 4, 5, -1, 3, -1, 2, 3, 1, -1, 0, -1, -1, -1];
    const lucha = [0, 0, 4, 0, 3, 0, 2, 1, 0, 0, 4, 0, 5, 4, 3, 1];
    const i = this.paso++;
    const p = this.tension ? lucha : calma;
    const n = p[i % p.length];
    if (n >= 0) this.nota(re * 2 ** (esc[n] / 12) * (this.tension ? 1 : 2), 0.9, this.tension ? 0.07 : 0.045);
    if (i % 8 === 0) this.nota(re / 2, 2.4, 0.08);
    if (this.tension && i % 2 === 0) this.nota(82, 0.16, i % 8 === 0 ? 0.3 : 0.15, 'sine', 0.5);
    this.reloj = window.setTimeout(() => this.compas(), this.tension ? 185 : 330);
  }

  tajo() { this.soplo(900, 0.16, 0.16, 1.2, 2600); }
  golpe() { this.soplo(320, 0.16, 0.5, 0.8, 130); this.nota(150, 0.14, 0.22, 'sine', 0.45); }
  choque() { for (const f of [1870, 2490, 3310]) this.nota(f, 0.32, 0.06, 'square', 0.97); this.soplo(3400, 0.08, 0.3, 0.8); }
  pisada() { this.soplo(190 + Math.random() * 90, 0.07, 0.09, 1); }
  dolor() { this.nota(190, 0.22, 0.13, 'sawtooth', 0.6); }
  premio() { [0, 4, 7, 12].forEach((s, i) => setTimeout(() => this.nota(440 * 2 ** (s / 12), 0.6, 0.09), i * 90)); }
  cadena() { for (let i = 0; i < 5; i++) setTimeout(() => { this.nota(1500 + Math.random() * 1500, 0.12, 0.05, 'square'); this.soplo(2500, 0.05, 0.14); }, i * 80); }
  soga() { this.soplo(700, 0.4, 0.1, 2, 350); }
  piedra() { this.soplo(240, 0.3, 0.45, 0.7, 80); }
  alarma() { for (let i = 0; i < 6; i++) setTimeout(() => { this.nota(520, 1.3, 0.13, 'sine'); this.nota(1246, 0.7, 0.05, 'sine'); }, i * 520); }
  galope() { [0, 90, 190].forEach((t) => setTimeout(() => this.soplo(170, 0.08, 0.28, 1, 90), t)); }
  letra() { this.nota(330, 0.05, 0.03); }
  // Paseo: la cuerda de la ballesta, la flecha que pasa silbando y la que se clava
  disparo() { this.nota(196, 0.18, 0.12, 'triangle', 0.6); this.soplo(1400, 0.06, 0.12, 2); }
  silbido() { this.soplo(2600, 0.32, 0.22, 3, 700); }
  clavar() { this.soplo(420, 0.09, 0.35, 1.2, 160); this.nota(118, 0.12, 0.16, 'sine', 0.6); }
  punto() { [0, 7].forEach((s, i) => setTimeout(() => this.nota(587 * 2 ** (s / 12), 0.5, 0.06), i * 110)); }

  destruir() {
    clearTimeout(this.reloj);
    this.ctx?.close();
    this.ctx = undefined;
  }
}
