import type { MusicTrackId } from '../types';

class RomanticAudioEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private activeTrack: MusicTrackId = 'none';
  private playing = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.06,
    detune = 0
  ) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (detune) osc.detune.setValueAtTime(detune, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  public start(track: MusicTrackId, customUrl?: string) {
    this.stop();
    if (track === 'none') return;

    this.activeTrack = track;
    this.playing = true;

    if (track === 'custom-upload' && customUrl) {
      const audio = new Audio(customUrl);
      audio.loop = true;
      audio.volume = 0.65;
      audio.play().catch(() => undefined);
      this.audioEl = audio;
      return;
    }

    this.ensureContext();

    // Scale frequencies tailored to each romantic mood
    const progressions: Record<Exclude<MusicTrackId, 'none' | 'custom-upload'>, { notes: number[]; wave: OscillatorType; tempoMs: number; gain: number }> = {
      // Raag Yaman inspired warm Indian pentatonic notes
      'sitar-serenade': {
        notes: [261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25, 493.88, 440.0, 392.0, 329.63],
        wave: 'triangle',
        tempoMs: 560,
        gain: 0.055,
      },
      // Soft classical waltz
      'midnight-piano': {
        notes: [220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 196.0, 246.94, 293.66, 392.0, 329.63, 293.66],
        wave: 'sine',
        tempoMs: 650,
        gain: 0.06,
      },
      // Gentle acoustic chord progression
      'monsoon-acoustic': {
        notes: [196.0, 246.94, 293.66, 369.99, 440.0, 392.0, 293.66, 246.94],
        wave: 'triangle',
        tempoMs: 620,
        gain: 0.05,
      },
      // Auspicious celebratory chime
      'shehnai-echo': {
        notes: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 493.88, 440.0],
        wave: 'sine',
        tempoMs: 500,
        gain: 0.055,
      },
    };

    const preset =
      progressions[track as Exclude<MusicTrackId, 'none' | 'custom-upload'>] ||
      progressions['sitar-serenade'];

    let step = 0;
    const tick = () => {
      if (!this.playing) return;
      const note = preset.notes[step % preset.notes.length];
      this.playTone(note, (preset.tempoMs / 1000) * 2.1, preset.wave, preset.gain);
      if (step % 4 === 0) {
        // Warm octave bass drone
        this.playTone(note / 2, (preset.tempoMs / 1000) * 3.5, 'sine', preset.gain * 0.55);
      }
      step += 1;
    };

    tick();
    this.timer = window.setInterval(tick, preset.tempoMs);
  }

  public stop() {
    this.playing = false;
    this.activeTrack = 'none';
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }
  }

  public isPlaying(track?: MusicTrackId) {
    if (!this.playing) return false;
    return track ? this.activeTrack === track : true;
  }
}

export const romanticAudio = new RomanticAudioEngine();
