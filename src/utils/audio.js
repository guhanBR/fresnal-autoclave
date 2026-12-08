import { loadProgress, updateSoundSettings } from './storage.js';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.musicTimer = null;
    this.musicStep = 0;
    const settings = loadProgress();
    this.soundEnabled = settings.soundEnabled;
    this.musicEnabled = settings.musicEnabled;
    this.sfxVolume = settings.sfxVolume;
    this.musicVolume = settings.musicVolume;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  refreshSettings() {
    const settings = loadProgress();
    this.soundEnabled = settings.soundEnabled;
    this.musicEnabled = settings.musicEnabled;
    this.sfxVolume = settings.sfxVolume;
    this.musicVolume = settings.musicVolume;
    if (!this.musicEnabled) {
      this.stopMusic();
    }
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = enabled;
    updateSoundSettings({ soundEnabled: enabled });
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    updateSoundSettings({ musicEnabled: enabled });
    if (!enabled) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    updateSoundSettings({ sfxVolume: this.sfxVolume });
  }

  setMusicVolume(vol) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    updateSoundSettings({ musicVolume: this.musicVolume });
  }

  toggleMuteAll() {
    const mute = this.soundEnabled || this.musicEnabled;
    this.setSoundEnabled(!mute);
    this.setMusicEnabled(!mute);
    return !mute;
  }

  playTone(freq, duration = 0.12, type = 'square', volumeMult = 0.25, slideTo = null) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    const vol = Math.max(0.001, this.sfxVolume * volumeMult);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise(duration = 0.18, volumeMult = 0.15) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const sampleRate = ctx.sampleRate;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1200;

    const gain = ctx.createGain();
    gain.gain.value = this.sfxVolume * volumeMult;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  playClick() {
    this.playTone(620, 0.06, 'square', 0.16, 480);
  }

  playSwitch(on = true) {
    if (on) {
      this.playTone(340, 0.08, 'triangle', 0.28, 680);
    } else {
      this.playTone(500, 0.08, 'triangle', 0.22, 260);
    }
  }

  playPipeRotate() {
    this.playTone(180, 0.09, 'sawtooth', 0.2, 240);
    setTimeout(() => this.playNoise(0.06, 0.12), 20);
  }

  playSteam() {
    this.playNoise(0.32, 0.22);
  }

  playPickup() {
    this.playTone(523.25, 0.08, 'square', 0.2);
    setTimeout(() => this.playTone(783.99, 0.14, 'square', 0.22), 70);
  }

  playClue() {
    this.playTone(440, 0.09, 'sine', 0.24);
    setTimeout(() => this.playTone(554.37, 0.12, 'sine', 0.24), 80);
  }

  playError() {
    this.playTone(170, 0.16, 'sawtooth', 0.25, 110);
    setTimeout(() => this.playTone(125, 0.22, 'sawtooth', 0.25, 85), 110);
  }

  playSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.14, 'triangle', 0.26), idx * 75);
    });
  }

  playDoorUnlock() {
    this.playTone(120, 0.18, 'sawtooth', 0.22, 220);
    setTimeout(() => this.playNoise(0.25, 0.18), 90);
    setTimeout(() => this.playTone(440, 0.16, 'triangle', 0.24, 660), 180);
  }

  playVictory() {
    const fanfare = [392.0, 523.25, 659.25, 783.99, 659.25, 1046.5];
    fanfare.forEach((n, i) => {
      setTimeout(() => this.playTone(n, i === fanfare.length - 1 ? 0.45 : 0.16, 'triangle', 0.28), i * 130);
    });
  }

  startMusic() {
    if (!this.musicEnabled || this.musicTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Dark industrial ambient bass + subtle arpeggio
    const bassLine = [110, 110, 130.81, 98, 110, 110, 146.83, 130.81];
    const arpLine = [220, 261.63, 329.63, 261.63, 220, 293.66, 329.63, 392.0];

    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.musicStep % bassLine.length;

      // Bass pulse
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'triangle';
      bOsc.frequency.setValueAtTime(bassLine[idx], now);
      bGain.gain.setValueAtTime(this.musicVolume * 0.16, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      bOsc.connect(bGain);
      bGain.connect(this.ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + 0.43);

      // Subtle high tech blip every 2nd step
      if (this.musicStep % 2 === 0) {
        const aOsc = this.ctx.createOscillator();
        const aGain = this.ctx.createGain();
        aOsc.type = 'sine';
        aOsc.frequency.setValueAtTime(arpLine[idx], now);
        aGain.gain.setValueAtTime(this.musicVolume * 0.08, now);
        aGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        aOsc.connect(aGain);
        aGain.connect(this.ctx.destination);
        aOsc.start(now);
        aOsc.stop(now + 0.26);
      }

      this.musicStep++;
    }, 480);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
