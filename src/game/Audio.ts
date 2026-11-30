import type { SoundEvent } from './Simulation';

export class GameAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private crowd: AudioBufferSourceNode | null = null;
  private crowdGain: GainNode | null = null;
  enabled = true; volume = .45;
  private seed = 731;
  private random() { this.seed = this.seed * 16807 % 2147483647; return (this.seed - 1) / 2147483646; }

  unlock() {
    if (!this.context) {
      try {
        this.context = new AudioContext(); this.master = this.context.createGain(); this.master.connect(this.context.destination);
        this.noise = this.context.createBuffer(1, this.context.sampleRate * 2, this.context.sampleRate);
        const data = this.noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = this.random() * 2 - 1;
      } catch { return; }
    }
    this.context.resume().catch(() => {}); this.setVolume(this.volume, this.enabled);
  }

  setVolume(volume: number, enabled: boolean) {
    this.volume = volume; this.enabled = enabled;
    if (this.context && this.master) this.master.gain.setTargetAtTime(enabled ? volume * .55 : 0, this.context.currentTime, .08);
  }

  ambient(active: boolean) {
    if (!this.context || !this.master || !this.noise) return;
    if (!this.crowd) {
      this.crowd = this.context.createBufferSource(); this.crowd.buffer = this.noise; this.crowd.loop = true;
      const filter = this.context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1050;
      this.crowdGain = this.context.createGain(); this.crowdGain.gain.value = 0;
      this.crowd.connect(filter).connect(this.crowdGain).connect(this.master); this.crowd.start();
    }
    this.crowdGain?.gain.setTargetAtTime(active ? .12 : 0, this.context.currentTime, .7);
  }

  play(event: SoundEvent) {
    const ctx = this.context; if (!ctx || !this.master || !this.enabled || ctx.state !== 'running') return;
    const time = ctx.currentTime;
    if (event === 'swish' || event === 'cheer' || event === 'pass') {
      const source = ctx.createBufferSource(); source.buffer = this.noise;
      const filter = ctx.createBiquadFilter(); filter.type = event === 'cheer' ? 'lowpass' : 'bandpass'; filter.frequency.value = event === 'cheer' ? 1700 : event === 'swish' ? 3200 : 500;
      const gain = ctx.createGain(); const duration = event === 'cheer' ? 1.4 : .25;
      gain.gain.setValueAtTime(.0001, time); gain.gain.exponentialRampToValueAtTime(event === 'cheer' ? .16 : .13, time + .04); gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
      source.connect(filter).connect(gain).connect(this.master); source.start(time, this.random()); source.stop(time + duration); return;
    }
    const oscillator = ctx.createOscillator(), gain = ctx.createGain();
    const frequency = event === 'bounce' ? 125 : event === 'rim' ? 480 : event === 'whistle' ? 2100 : event === 'steal' ? 790 : 210;
    const duration = event === 'whistle' ? .2 : event === 'bounce' ? .115 : .13;
    oscillator.type = event === 'whistle' ? 'sine' : event === 'rim' ? 'triangle' : 'sine';
    oscillator.frequency.setValueAtTime(frequency, time); oscillator.frequency.exponentialRampToValueAtTime(event === 'bounce' ? 48 : frequency * .85, time + duration);
    gain.gain.setValueAtTime(event === 'bounce' ? .22 : event === 'whistle' ? .08 : .12, time); gain.gain.exponentialRampToValueAtTime(.001, time + duration);
    oscillator.connect(gain).connect(this.master); oscillator.start(); oscillator.stop(time + duration);
  }

  dispose() { this.crowd?.stop(); this.context?.close().catch(() => {}); }
}
