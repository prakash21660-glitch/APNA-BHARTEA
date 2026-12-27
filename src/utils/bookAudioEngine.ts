export type NarrationBlockKind = 'title' | 'heading' | 'body';

export interface NarrationBlock {
  text: string;
  kind: NarrationBlockKind;
}

export interface BookAudioTrackMeta {
  bookId: string;
  title: string;
  author: string;
  artworkUrl?: string;
  narrationLines: string[];
  structuredBlocks?: NarrationBlock[];
}

export interface BookAudioSnapshot {
  activeBookId: string | null;
  activeTitle: string;
  isPlaying: boolean;
  backgroundPlay: boolean;
  playbackRate: number;
  currentTime: number;
  duration: number;
  wavDownloadUrl: string | null;
}

interface SpokenSegment {
  text: string;
  kind: NarrationBlockKind;
  pauseAfterMs: number;
  isHindiScript: boolean;
  isHinglish: boolean;
}

const BG_PLAY_STORAGE_KEY = 'bhartea_audio_background_play_v1';

function loadBackgroundPlaySetting(): boolean {
  try {
    return window.localStorage.getItem(BG_PLAY_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveBackgroundPlaySetting(enabled: boolean): void {
  try {
    window.localStorage.setItem(BG_PLAY_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage error
  }
}

function writeAscii(view: DataView, offset: number, value: string): void {
  for (let i = 0; i < value.length; i++) {
    view.setUint8(offset + i, value.charCodeAt(i));
  }
}

/**
 * Generates a 100% silent PCM audio buffer (zero audible music or chimes)
 * strictly to keep the OS MediaSession / lock-screen controls active when
 * Background Audio playback is enabled.
 */
function createSilentKeepAliveWavUrl(durationSec = 10): string {
  const sampleRate = 8000;
  const totalSamples = sampleRate * durationSec;
  const dataBytes = totalSamples * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataBytes, true);
  // All PCM sample bytes remain 0 -> strictly silent

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

const HINGLISH_HINT_RE =
  /\b(hai|hain|nahi|nhi|kya|kaise|kyunki|aur|mein|me|ko|se|ka|ki|ke|karo|padh|padho|samjho|liye|wala|wali|wale|bhi|toh|par|lekin|agar|jab|tab|apna|apne|sapne|mehnat|jeetna|topper|safalta|shuru|raho|hota|hoti|hote)\b/i;

function cleanTextForNaturalReading(raw: string): string {
  return raw
    .replace(/\r\n/g, ' ')
    .replace(/[*_`#~^|]/g, '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s*(?:->|=>|→|⇒)\s*/g, ', ')
    .replace(/\s*[—–]+\s*/g, ', ')
    .replace(/\s+--\s+/g, ', ')
    .replace(/\bQ(\d+)\.\s*/gi, 'Question $1, ')
    .replace(/\be\.g\./gi, 'for example')
    .replace(/\bi\.e\./gi, 'that is')
    .replace(/\bvs\.?\b/gi, 'versus')
    .replace(/\s*&\s*/g, ' and ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitLongSentenceAtClause(sentence: string, maxLen = 155): string[] {
  if (sentence.length <= maxLen) return [sentence];
  const parts = sentence.split(/(?<=[,;:])\s+/);
  const result: string[] = [];
  let buf = '';

  for (const part of parts) {
    if (!part) continue;
    if (!buf) {
      buf = part;
    } else if (buf.length + 1 + part.length <= maxLen) {
      buf = `${buf} ${part}`;
    } else {
      result.push(buf);
      buf = part;
    }
  }
  if (buf) result.push(buf);
  return result.length > 0 ? result : [sentence];
}

function buildSpokenSegments(track: BookAudioTrackMeta): SpokenSegment[] {
  const blocks: NarrationBlock[] =
    track.structuredBlocks && track.structuredBlocks.length > 0
      ? track.structuredBlocks
      : track.narrationLines.map((text, idx) => ({
          text,
          kind: idx === 0 ? 'title' : 'body',
        }));

  const segments: SpokenSegment[] = [];

  for (const block of blocks) {
    const cleaned = cleanTextForNaturalReading(block.text);
    if (!cleaned) continue;

    if (block.kind === 'title' || block.kind === 'heading') {
      const isHindiScript = /[\u0900-\u097F]/.test(cleaned);
      const isHinglish = !isHindiScript && HINGLISH_HINT_RE.test(cleaned);
      segments.push({
        text: cleaned,
        kind: block.kind,
        pauseAfterMs: block.kind === 'title' ? 460 : 380,
        isHindiScript,
        isHinglish,
      });
      continue;
    }

    // Split paragraph into sentences cleanly (supports both Hindi । and English . ? !)
    const rawSentences = cleaned
      .split(/(?<=[.!?।])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const sentences = rawSentences.length > 0 ? rawSentences : [cleaned];

    sentences.forEach((sentence, sIdx) => {
      const subParts = splitLongSentenceAtClause(sentence);
      const isLastSentenceInBlock = sIdx === sentences.length - 1;

      subParts.forEach((part, pIdx) => {
        const isLastPart = pIdx === subParts.length - 1;
        const isHindiScript = /[\u0900-\u097F]/.test(part);
        const isHinglish = !isHindiScript && HINGLISH_HINT_RE.test(part);

        let pauseAfterMs = 210;
        if (!isLastPart) {
          pauseAfterMs = 125; // Brief conversational breath at comma/clause
        } else if (/[?]$/.test(part)) {
          pauseAfterMs = 290;
        } else if (/[!]$/.test(part)) {
          pauseAfterMs = 260;
        }
        if (isLastPart && isLastSentenceInBlock) {
          pauseAfterMs += 160; // Natural paragraph break
        }

        segments.push({
          text: part,
          kind: 'body',
          pauseAfterMs,
          isHindiScript,
          isHinglish,
        });
      });
    });
  }

  return segments;
}

function scoreHumanVoice(
  voice: SpeechSynthesisVoice,
  preferHindi: boolean,
  preferIndianEnglish: boolean
): number {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase().replace('_', '-');
  let score = 0;

  // Reject robotic/legacy synth engines strongly
  if (
    name.includes('espeak') ||
    name.includes('festival') ||
    name.includes('flite') ||
    name.includes('mbrola') ||
    name.includes('compact')
  ) {
    score -= 200;
  }

  // Prefer neural / natural / human cloud & studio voices
  if (name.includes('natural')) score += 130;
  if (name.includes('neural')) score += 120;
  if (name.includes('wavenet')) score += 115;
  if (name.includes('online')) score += 100;
  if (name.includes('studio')) score += 95;
  if (name.includes('google')) score += 90;
  if (name.includes('enhanced') || name.includes('premium')) score += 70;

  // Recognizable natural human voice presets on Android, Edge, Windows & macOS
  if (
    name.includes('swara') ||
    name.includes('madhur') ||
    name.includes('lekha') ||
    name.includes('neerja') ||
    name.includes('prabhat') ||
    name.includes('rishi') ||
    name.includes('veena') ||
    name.includes('aria') ||
    name.includes('jenny') ||
    name.includes('ava') ||
    name.includes('andrew') ||
    name.includes('sonia') ||
    name.includes('samantha') ||
    name.includes('daniel')
  ) {
    score += 65;
  }

  if (preferHindi) {
    if (lang === 'hi-in') score += 120;
    else if (lang.startsWith('hi')) score += 95;
    else if (lang === 'en-in') score += 15;
    else score -= 80;
  } else if (preferIndianEnglish) {
    if (lang === 'en-in') score += 120;
    else if (lang === 'hi-in') score += 45;
    else if (lang.startsWith('en-gb') || lang.startsWith('en-us')) score += 75;
    else if (lang.startsWith('en')) score += 60;
    else score -= 80;
  } else {
    if (lang === 'en-in') score += 100;
    else if (lang === 'en-gb' || lang === 'en-us') score += 92;
    else if (lang.startsWith('en')) score += 75;
    else score -= 80;
  }

  // Network-backed natural voices usually sound noticeably warmer than local fallback
  if (!voice.localService) score += 15;

  return score;
}

function selectBestHumanVoice(
  voices: SpeechSynthesisVoice[],
  preferHindi: boolean,
  preferIndianEnglish: boolean
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;

  for (const voice of voices) {
    const score = scoreHumanVoice(voice, preferHindi, preferIndianEnglish);
    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  // Only assign if language reasonably matches so we never force Hindi through a French voice
  if (!bestVoice) return null;
  const bestLang = bestVoice.lang.toLowerCase();
  if (preferHindi && !bestLang.startsWith('hi') && !bestLang.startsWith('en-in')) {
    return null;
  }
  if (!preferHindi && !bestLang.startsWith('en')) {
    return null;
  }
  return bestVoice;
}

class BookAudioController {
  private audioEl: HTMLAudioElement | null = null;
  private listeners = new Set<(snap: BookAudioSnapshot) => void>();
  private state: BookAudioSnapshot = {
    activeBookId: null,
    activeTitle: '',
    isPlaying: false,
    backgroundPlay: loadBackgroundPlaySetting(),
    playbackRate: 1.0,
    currentTime: 0,
    duration: 10,
    wavDownloadUrl: null,
  };
  private currentTrack: BookAudioTrackMeta | null = null;
  private segments: SpokenSegment[] = [];
  private speechIndex = 0;
  private speechToken = 0;
  private nextSegmentTimer: number | null = null;
  private speechResumeGuardTimer: number | null = null;
  private visibilityBound = false;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private voicesBound = false;
  private silentKeepAliveUrl: string | null = null;

  private refreshVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return [];
    }
    try {
      const list = window.speechSynthesis.getVoices();
      if (list && list.length > 0) {
        this.cachedVoices = list;
      }
      if (!this.voicesBound) {
        this.voicesBound = true;
        window.speechSynthesis.addEventListener?.('voiceschanged', () => {
          try {
            const updated = window.speechSynthesis.getVoices();
            if (updated && updated.length > 0) {
              this.cachedVoices = updated;
            }
          } catch {
            // Ignore voice reload errors
          }
        });
      }
    } catch {
      // Ignore speechSynthesis access errors
    }
    return this.cachedVoices;
  }

  private ensureAudioElement(): HTMLAudioElement {
    if (!this.audioEl) {
      const el = document.createElement('audio');
      el.preload = 'auto';
      el.loop = true;
      // Silent keepalive only — zero audible background music
      el.volume = 0.01;
      el.setAttribute('playsinline', 'true');
      el.addEventListener('timeupdate', () => {
        this.state.currentTime = el.currentTime;
        this.state.duration =
          Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 10;
      });
      el.addEventListener('play', () => {
        this.state = { ...this.state, isPlaying: true };
        this.emit();
      });
      el.addEventListener('pause', () => {
        this.state = { ...this.state, isPlaying: false };
        this.stopSpeechOnly();
        this.emit();
      });
      this.audioEl = el;
    }

    if (!this.visibilityBound && typeof document !== 'undefined') {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && !this.state.backgroundPlay && this.state.isPlaying) {
          this.pause();
        } else if (
          !document.hidden &&
          this.state.isPlaying &&
          typeof window !== 'undefined' &&
          'speechSynthesis' in window &&
          !window.speechSynthesis.speaking
        ) {
          this.speakNextChunk(this.speechToken);
        }
      });
    }

    return this.audioEl;
  }

  private emit(): void {
    for (const fn of this.listeners) {
      fn({ ...this.state });
    }
  }

  subscribe(fn: (snap: BookAudioSnapshot) => void): () => void {
    this.listeners.add(fn);
    fn({ ...this.state });
    return () => {
      this.listeners.delete(fn);
    };
  }

  getSnapshot(): BookAudioSnapshot {
    return { ...this.state };
  }

  setBackgroundPlay(enabled: boolean): void {
    saveBackgroundPlaySetting(enabled);
    this.state = { ...this.state, backgroundPlay: enabled };
    this.emit();
  }

  toggleBackgroundPlay(): boolean {
    const next = !this.state.backgroundPlay;
    this.setBackgroundPlay(next);
    return next;
  }

  setPlaybackRate(rate: number): void {
    const clamped = Math.max(0.75, Math.min(1.25, rate));
    this.state = { ...this.state, playbackRate: clamped };
    this.emit();
  }

  private clearSpeechTimers(): void {
    if (this.nextSegmentTimer !== null) {
      window.clearTimeout(this.nextSegmentTimer);
      this.nextSegmentTimer = null;
    }
    if (this.speechResumeGuardTimer !== null) {
      window.clearInterval(this.speechResumeGuardTimer);
      this.speechResumeGuardTimer = null;
    }
  }

  private stopSpeechOnly(): void {
    this.speechToken += 1;
    this.clearSpeechTimers();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancellation error
      }
    }
  }

  private speakNextChunk(token: number): void {
    if (token !== this.speechToken) return;
    if (!this.currentTrack || !this.state.isPlaying) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (this.segments.length === 0) {
      this.segments = buildSpokenSegments(this.currentTrack);
    }
    if (this.segments.length === 0) return;

    if (this.speechIndex >= this.segments.length) {
      this.speechIndex = 0;
    }

    const segment = this.segments[this.speechIndex];
    if (!segment) return;

    try {
      const voices = this.refreshVoices();
      const chosenVoice = selectBestHumanVoice(
        voices,
        segment.isHindiScript,
        segment.isHinglish
      );

      const utter = new SpeechSynthesisUtterance(segment.text);
      if (chosenVoice) {
        utter.voice = chosenVoice;
        utter.lang = chosenVoice.lang;
      } else {
        utter.lang = segment.isHindiScript ? 'hi-IN' : 'en-IN';
      }

      // Natural human speaking pace & warm neutral vocal inflection
      const baseRate =
        segment.kind === 'title'
          ? 0.91
          : segment.kind === 'heading'
            ? 0.92
            : 0.95;
      utter.rate = Number((baseRate * this.state.playbackRate).toFixed(2));
      utter.pitch =
        segment.kind === 'heading' || /[?]$/.test(segment.text) ? 1.02 : 1.0;
      utter.volume = 1.0;

      // Guard against desktop Chrome pausing mid-utterance
      this.clearSpeechTimers();
      this.speechResumeGuardTimer = window.setInterval(() => {
        if (token !== this.speechToken || !this.state.isPlaying) {
          this.clearSpeechTimers();
          return;
        }
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        } catch {
          // Ignore resume guard error
        }
      }, 3500);

      utter.onend = () => {
        if (token !== this.speechToken) return;
        this.clearSpeechTimers();
        this.speechIndex =
          (this.speechIndex + 1) % Math.max(1, this.segments.length);
        this.nextSegmentTimer = window.setTimeout(() => {
          this.speakNextChunk(token);
        }, segment.pauseAfterMs);
      };

      utter.onerror = () => {
        if (token !== this.speechToken) return;
        this.clearSpeechTimers();
      };

      window.speechSynthesis.speak(utter);
    } catch {
      this.clearSpeechTimers();
    }
  }

  private syncMediaSession(track: BookAudioTrackMeta): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const artworkType = track.artworkUrl?.startsWith('data:image/svg+xml')
        ? 'image/svg+xml'
        : track.artworkUrl?.startsWith('data:image/webp')
          ? 'image/webp'
          : 'image/png';
      const artwork: MediaImage[] = track.artworkUrl
        ? [{ src: track.artworkUrl, sizes: '512x512', type: artworkType }]
        : [];
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.author,
        album: 'Bhartea Audio Reader',
        artwork,
      });
      navigator.mediaSession.setActionHandler('play', () => {
        if (this.currentTrack) {
          void this.play(this.currentTrack);
        }
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        this.pause();
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        this.stop();
      });
      navigator.mediaSession.setActionHandler('seekbackward', () => {
        this.speechIndex = Math.max(0, this.speechIndex - 2);
        if (this.state.isPlaying) {
          this.stopSpeechOnly();
          this.speakNextChunk(this.speechToken);
        }
      });
      navigator.mediaSession.setActionHandler('seekforward', () => {
        if (this.segments.length > 0) {
          this.speechIndex = (this.speechIndex + 2) % this.segments.length;
        }
        if (this.state.isPlaying) {
          this.stopSpeechOnly();
          this.speakNextChunk(this.speechToken);
        }
      });
    } catch {
      // MediaSession not supported in this browser context
    }
  }

  async play(track: BookAudioTrackMeta): Promise<void> {
    this.refreshVoices();
    const el = this.ensureAudioElement();
    const isNewBook = this.state.activeBookId !== track.bookId;

    if (isNewBook) {
      this.stopSpeechOnly();
      if (this.silentKeepAliveUrl) {
        URL.revokeObjectURL(this.silentKeepAliveUrl);
      }
      const silentKeepAliveUrl = createSilentKeepAliveWavUrl();
      this.silentKeepAliveUrl = silentKeepAliveUrl;
      el.src = silentKeepAliveUrl;
      el.currentTime = 0;
      this.speechIndex = 0;
      this.currentTrack = track;
      this.segments = buildSpokenSegments(track);
      this.state = {
        ...this.state,
        activeBookId: track.bookId,
        activeTitle: track.title,
        wavDownloadUrl: null,
        currentTime: 0,
      };
    } else {
      this.currentTrack = track;
      if (this.segments.length === 0) {
        this.segments = buildSpokenSegments(track);
      }
    }

    this.syncMediaSession(track);
    this.state = { ...this.state, isPlaying: true };
    this.emit();

    try {
      await el.play();
    } catch {
      // Keep speech synthesis running even if background silent element doesn't autoplay
    }

    this.stopSpeechOnly();
    const token = this.speechToken;
    this.speakNextChunk(token);
  }

  pause(): void {
    if (this.audioEl) {
      this.audioEl.pause();
    }
    this.stopSpeechOnly();
    this.state = { ...this.state, isPlaying: false };
    this.emit();
  }

  stop(): void {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
    this.stopSpeechOnly();
    this.speechIndex = 0;
    this.state = { ...this.state, isPlaying: false, currentTime: 0 };
    this.emit();
  }

  togglePlay(track: BookAudioTrackMeta): void {
    if (this.state.activeBookId === track.bookId && this.state.isPlaying) {
      this.pause();
    } else {
      void this.play(track);
    }
  }

  handleLeaveScreen(): void {
    if (!this.state.backgroundPlay && this.state.isPlaying) {
      this.pause();
    }
  }
}

export const bookAudioEngine = new BookAudioController();

// ============================================================================
// 1019 Coin Average Game Web Audio Engine
// ============================================================================

class CoinGameAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playStartTap() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 783.99];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.045 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.18);
    });
  }

  public playSpinStep(stepIndex: number, progressRatio: number) {
    const ctx = this.getContext();
    if (!ctx) return;

    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const baseFreq = pentatonic[stepIndex % pentatonic.length];
    const freq = baseFreq * (1 + progressRatio * 0.12);

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.065, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playReelLock(reelIndex: number) {
    const ctx = this.getContext();
    if (!ctx) return;

    const lockNotes = [523.25, 587.33, 659.25, 783.99, 880.0];
    const freq = lockNotes[reelIndex % lockNotes.length];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.13, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.04, now + 0.01);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    gain.connect(ctx.destination);
    overtoneGain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.26);
    overtone.start(now);
    overtone.stop(now + 0.18);
  }

  public playRewardChime() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const melody = [
      { freq: 523.25, delay: 0.0, peak: 0.11, dur: 0.35 },
      { freq: 659.25, delay: 0.065, peak: 0.11, dur: 0.36 },
      { freq: 783.99, delay: 0.13, peak: 0.12, dur: 0.4 },
      { freq: 987.77, delay: 0.195, peak: 0.1, dur: 0.42 },
      { freq: 1046.5, delay: 0.26, peak: 0.13, dur: 0.55 },
      { freq: 1567.98, delay: 0.34, peak: 0.075, dur: 0.52 },
    ];

    melody.forEach(({ freq, delay, peak, dur }) => {
      const start = now + delay;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();
      const harmonicGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      harmonicGain.gain.setValueAtTime(0.0001, start);
      harmonicGain.gain.exponentialRampToValueAtTime(peak * 0.22, start + 0.012);
      harmonicGain.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.6);

      osc.connect(gain);
      harmonic.connect(harmonicGain);
      gain.connect(ctx.destination);
      harmonicGain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + dur + 0.04);
      harmonic.start(start);
      harmonic.stop(start + dur * 0.65);
    });
  }
}

export const coinGameAudio = new CoinGameAudioEngine();
