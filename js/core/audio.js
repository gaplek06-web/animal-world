const VOICE_MAP = {
  voice_cat: 'Cat',
  voice_dog: 'Dog',
  voice_cow: 'Cow',
  voice_duck: 'Duck',
  voice_lion: 'Lion',
  voice_elephant: 'Elephant',
  voice_fish: 'Fish',
  voice_bird: 'Bird',
  voice_owl: 'Bird',
  voice_num_1_to_10: 'Count the animals!',
};

// Ubah angka ini jika masih terlalu cepat/lambat (ideal anak: 0.65 - 0.80)
const SPEAK_RATE = 0.72;
const SPEAK_PITCH = 1.08;
const REPEAT_GAP_MS = 550;

export class AudioManager {
  constructor(initialEnabled = true) {
    this.enabled = Boolean(initialEnabled);
    this.voiceEl = new Audio();
    this.voiceEl.preload = 'auto';
    this.audioCtx = null;
    this.speakTimer = null;
    this.speakRunId = 0;
    this.preferredVoice = null;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.pickVoice();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', () => this.pickVoice());
      } else {
        window.speechSynthesis.onvoiceschanged = () => this.pickVoice();
      }
    }
  }

  get muted() {
    return !this.enabled;
  }

  set muted(value) {
    this.enabled = !value;
  }

  pickVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const isEnglish = (v) => /^en(-|_|$)/i.test(v.lang || '');
    const enVoices = voices.filter(isEnglish);
    if (!enVoices.length) {
      this.preferredVoice = null;
      return null;
    }

    const online = typeof navigator === 'undefined' || navigator.onLine !== false;
    const score = (v) => {
      const name = `${v.name || ''}`.toLowerCase();
      let s = 0;
      if (/^en-us$/i.test(v.lang)) s += 20;
      else if (/^en-gb$/i.test(v.lang)) s += 15;
      else s += 10;

      // Prioritaskan suara natural/ramah anak di Edge & Chrome
      if (name.includes('ana') && name.includes('natural')) s += 60;
      if (name.includes('aria') || name.includes('jenny') || name.includes('emma')) s += 50;
      if (name.includes('natural') || name.includes('neural')) s += 45;
      if (online && name.includes('google us english')) s += 42;
      if (online && name.includes('google uk english female')) s += 40;
      if (name.includes('samantha') || name.includes('zira') || name.includes('hazel')) s += 30;
      if (name.includes('david') || name.includes('mark')) s -= 10;
      if (v.localService) s += online ? 5 : 50;
      return s;
    };

    enVoices.sort((a, b) => score(b) - score(a));
    this.preferredVoice = enVoices[0] || null;
    return this.preferredVoice;
  }

  getContext() {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  stop() {
    this.speakRunId += 1;
    if (this.speakTimer) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    try {
      this.voiceEl.pause();
      this.voiceEl.currentTime = 0;
    } catch {
      // Abaikan jika audio belum dimuat.
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Abaikan error SpeechSynthesis.
      }
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.stop();
    }
  }

  isEnabled() {
    return this.enabled;
  }

  setMuted(muted) {
    this.setEnabled(!muted);
  }

  isMuted() {
    return !this.enabled;
  }

  toggleMute() {
    this.setEnabled(!this.enabled);
    return !this.enabled;
  }

  speakText(text, { repeat = true, rate = SPEAK_RATE } = {}) {
    if (!this.enabled || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }

    const synth = window.speechSynthesis;
    const runId = ++this.speakRunId;
    if (this.speakTimer) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }

    const makeUtter = (usePreferred, customRate) => {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.volume = 1;
      utter.rate = customRate;
      utter.pitch = SPEAK_PITCH;
      if (usePreferred && this.preferredVoice) {
        utter.voice = this.preferredVoice;
        utter.lang = this.preferredVoice.lang || 'en-US';
      }
      return utter;
    };

    const runStep = (attempt, usePreferred) => {
      if (runId !== this.speakRunId || !this.enabled) return;

      // Pengulangan ke-2 sedikit lebih pelan agar pelafalan makin jelas
      const currentRate = attempt === 1 ? rate : Math.max(0.62, rate - 0.05);
      const utter = makeUtter(usePreferred, currentRate);

      utter.onend = () => {
        if (runId !== this.speakRunId || !this.enabled) return;
        if (repeat && attempt === 1) {
          this.speakTimer = setTimeout(() => {
            this.speakTimer = null;
            runStep(2, usePreferred);
          }, REPEAT_GAP_MS);
        }
      };

      utter.onerror = (event) => {
        if (runId !== this.speakRunId || !this.enabled) return;
        if (event && (event.error === 'canceled' || event.error === 'interrupted')) return;
        // Jika suara cloud/pilihan gagal (mis. offline), coba ulang pakai suara default lokal
        if (usePreferred && this.preferredVoice) {
          runStep(attempt, false);
        }
      };

      try {
        synth.speak(utter);
      } catch {
        if (usePreferred && this.preferredVoice) {
          runStep(attempt, false);
        }
      }
    };

    const start = () => {
      if (runId !== this.speakRunId || !this.enabled) return;
      if (!this.preferredVoice) this.pickVoice();
      runStep(1, true);
    };

    if (synth.speaking || synth.pending) {
      try {
        synth.cancel();
      } catch {
        // Abaikan error cancel.
      }
      this.speakTimer = setTimeout(() => {
        this.speakTimer = null;
        start();
      }, 90);
    } else {
      start();
    }

    return true;
  }

  playVoice(src) {
    if (!this.enabled || !src) return;

    const match = String(src).match(/(voice_[a-z0-9_]+)/i);
    const key = match ? match[1].toLowerCase() : '';
    const spokenText = VOICE_MAP[key];

    if (spokenText) {
      const shouldRepeat = key !== 'voice_num_1_to_10';
      const ok = this.speakText(spokenText, { repeat: shouldRepeat });
      if (ok) return;
    }

    try {
      this.voiceEl.pause();
      this.voiceEl.src = src;
      this.voiceEl.currentTime = 0;
      const promise = this.voiceEl.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
    } catch {
      // Abaikan error playback agar game tetap berjalan offline.
    }
  }

  playFeedback(isCorrect) {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const playNote = (freq, start, dur, type = 'sine', vol = 0.11) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(vol, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      };

      if (isCorrect) {
        // Nada ceria naik C5 -> E5 -> G5
        playNote(523.25, now, 0.16, 'sine', 0.11);
        playNote(659.25, now + 0.09, 0.16, 'sine', 0.11);
        playNote(783.99, now + 0.18, 0.28, 'sine', 0.12);
      } else {
        // Nada lembut saat salah agar anak tidak kaget
        playNote(290, now, 0.16, 'triangle', 0.09);
        playNote(220, now + 0.12, 0.22, 'triangle', 0.09);
      }
    } catch {
      // Abaikan jika audio context diblokir.
    }
  }
}