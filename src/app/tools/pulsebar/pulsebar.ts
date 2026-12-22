import { Component, DestroyRef, afterNextRender, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH, canEncodeAudio, canEncodeVideo,
} from 'mediabunny';
import { Cursor } from '../../shared/cursor';
import { Look, WATERMARK_FONT, drawFrame, titleFont } from './draw';
import {
  DEFAULTS, FORMATS, FREE_SECONDS, GREEN_SCREEN, Numeric, OPTIONS, RANGES, RESETS, Settings, fallFor, isProOption, sanitize, snap, toFree,
} from './settings';
import { FPS, animate, spectrum } from './spectrum';

const SAMPLE_RATE = 48000; // AAC-friendly; decoding resamples everything to this
const MAX_MINUTES = 10; // decoded audio is held in memory (~23 MB per minute)
const MAX_IMAGE_MB = 20;
const STORAGE_KEY = 'pulsebar-settings';
const OLD_STORAGE_KEY = 'soundwave-settings'; // the tool's old name; read once so returning users keep their settings
const MIN_CLIP = 1; // seconds
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.thegpworx.pulsebar';
const ON_PLAY_STORE: boolean = false; // set to true once the listing is public

export function loadSettings(): Settings {
  try {
    return toFree(sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(OLD_STORAGE_KEY) ?? '{}')));
  } catch {
    return DEFAULTS; // storage blocked (private mode) or corrupt: just start fresh
  }
}

@Component({
  selector: 'app-pulsebar',
  imports: [RouterLink, NgTemplateOutlet, Cursor],
  templateUrl: './pulsebar.html',
  styleUrl: './pulsebar.css',
})
export class Pulsebar {
  options = OPTIONS;
  ranges = RANGES;
  resets = RESETS;
  greenScreen = GREEN_SCREEN;
  maxMinutes = MAX_MINUTES;
  freeSeconds = FREE_SECONDS;
  isProOption = isProOption;
  playStoreUrl = ON_PLAY_STORE ? PLAY_STORE_URL : undefined;
  unsupportedText = "This browser can't create MP4 videos, so Export won't work here. Try the latest Chrome, Edge or Safari.";
  canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  audio = viewChild.required<ElementRef<HTMLAudioElement>>('audio');
  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>('exportDialog');
  private proDialog = viewChild.required<ElementRef<HTMLDialogElement>>('proDialog');

  fileName = signal('');
  audioUrl = signal<string | undefined>(undefined);
  status = signal(''); // "Reading…" / "Analyzing…" while busy
  error = signal('');       // audio load error, shown by the audio picker
  imageError = signal('');  // shown by the image picker
  exportError = signal(''); // shown by the Export button
  unsupported = signal(false); // browser can't encode MP4; checked on load so it's known before any setup
  progress = signal<number | null>(null); // 0..1 while exporting
  download = signal<{ url: string; name: string } | undefined>(undefined);
  exporting = computed(() => this.progress() !== null);
  busy = computed(() => this.exporting() || !!this.status());

  settings = signal(loadSettings());
  size = computed(() => FORMATS[this.settings().format]);
  title = signal('');
  image = signal<ImageBitmap | undefined>(undefined);
  imageName = signal('');

  duration = signal(0);
  trimStart = signal(0);
  trimEnd = signal(0);
  // The trim slider keeps start/end inside the audio; only audio shorter than a clip can fail.
  trimError = computed(() => (this.trimEnd() - this.trimStart() < MIN_CLIP ? `Audio must be at least ${MIN_CLIP} second long.` : ''));
  tooLong = computed(() => this.trimEnd() - this.trimStart() > FREE_SECONDS + 0.05); // tolerance for the slider's float steps

  private raw = signal<{ bars: number; data: Float32Array } | undefined>(undefined);
  private anim = computed(() => {
    const raw = this.raw();
    const s = this.settings();
    return raw && animate(raw.data, raw.bars, s.sensitivity, fallFor(s.smoothness));
  });
  look = computed<Look>(() => ({ ...this.settings(), title: this.title().trim(), image: this.image(), watermark: true }));

  private buffer?: AudioBuffer;
  private destroyed = false;
  private cancelRequested = false;
  private bgBeforeGreen = DEFAULTS.bg;

  constructor() {
    effect(() => {
      const s = this.settings();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      } catch {
        // Remembering settings is a convenience; if storage is blocked the page still works.
      }
    });

    let raf = 0;
    const loop = () => {
      this.drawPreview();
      raf = requestAnimationFrame(loop);
    };
    afterNextRender(() => {
      loop();
      const { width, height } = this.size();
      canEncodeVideo('avc', { width, height })
        .then(ok => this.unsupported.set(!ok))
        .catch(() => this.unsupported.set(true));
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      cancelAnimationFrame(raf);
      this.image()?.close();
      this.revokeUrls();
    });
  }

  update(patch: Partial<Settings>) {
    const barsChanged = patch.bars !== undefined && patch.bars !== this.settings().bars;
    this.settings.update(s => ({ ...s, ...patch }));
    if (barsChanged) this.analyze();
  }

  /** Pro options exist only in the Android app: choosing one explains that and changes nothing. */
  choose<K extends keyof Settings>(key: K, value: Settings[K]) {
    if (isProOption(key, value)) return this.showPro();
    this.update({ [key]: value } as Partial<Settings>);
  }

  showPro() {
    this.proDialog().nativeElement.showModal();
  }

  /** Slider or stepper change for a numeric setting; `delta` steps by the setting's step size. */
  setNumber(key: Numeric, value: number, delta = 0) {
    this.choose(key, snap(key, value + delta * RANGES[key][2]));
  }

  /** Green Screen toggles: a second press goes back to the colour picked before it (the default after a reload). */
  toggleGreenScreen() {
    const bg = this.settings().bg;
    if (bg === GREEN_SCREEN) return this.update({ bg: this.bgBeforeGreen });
    this.bgBeforeGreen = bg;
    this.update({ bg: GREEN_SCREEN });
  }

  async load(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // so picking the same file again still fires (change)
    if (!file) return;

    this.revokeUrls();
    this.buffer = undefined;
    this.raw.set(undefined);
    this.error.set('');
    this.exportError.set('');
    this.fileName.set(file.name);
    this.status.set(`Reading ${file.name}…`);
    try {
      const buffer = await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(await file.arrayBuffer());
      if (buffer.duration > MAX_MINUTES * 60) throw new Error(`Recordings up to ${MAX_MINUTES} minutes are supported.`);
      this.buffer = buffer;
      this.duration.set(buffer.duration);
      this.trimStart.set(0);
      this.trimEnd.set(Math.min(Math.floor(buffer.duration * 10) / 10, FREE_SECONDS));
      await this.analyze();
      this.audioUrl.set(URL.createObjectURL(file));
    } catch (e) {
      this.buffer = undefined;
      this.fileName.set('');
      this.error.set(e instanceof DOMException
        ? "That file couldn't be read as audio. Try an MP3, WAV, M4A or OGG file."
        : (e as Error).message);
    } finally {
      this.status.set('');
    }
  }

  /** Back to the empty state: no audio, clip or exported video. Visual settings stay. */
  clearAudio() {
    this.audio().nativeElement.pause();
    this.revokeUrls();
    this.buffer = undefined;
    this.raw.set(undefined);
    this.fileName.set('');
    this.error.set('');
    this.exportError.set('');
    this.duration.set(0);
    this.trimStart.set(0);
    this.trimEnd.set(0);
  }

  /** The slow FFT pass; reruns only when the bar count changes. */
  private async analyze() {
    const buffer = this.buffer;
    if (!buffer) return;
    const bars = this.settings().bars;
    this.status.set('Analyzing…');
    await new Promise(r => setTimeout(r)); // let the status paint before the main thread is busy
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
    this.raw.set({ bars, data: spectrum(channels, buffer.sampleRate, bars) });
    this.status.set('');
  }

  async loadImage(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.imageError.set('');
    try {
      if (!file.type.startsWith('image/')) throw new Error('Choose an image file (JPG, PNG, WebP or GIF).');
      if (file.size > MAX_IMAGE_MB * 1e6) throw new Error(`Images up to ${MAX_IMAGE_MB} MB are supported.`);
      const bitmap = await createImageBitmap(file);
      this.image()?.close();
      this.image.set(bitmap);
      this.imageName.set(file.name);
    } catch (e) {
      this.imageError.set(e instanceof DOMException ? "That image couldn't be opened." : (e as Error).message);
    }
  }

  clearImage() {
    this.image()?.close();
    this.image.set(undefined);
    this.imageName.set('');
  }

  numberFrom(event: Event) {
    return (event.target as HTMLInputElement).valueAsNumber;
  }

  /** Trim handles stay inside the audio and at least MIN_CLIP apart; moving one seeks the preview there. */
  setTrim(which: 'start' | 'end', event: Event) {
    const input = event.target as HTMLInputElement;
    const v = which === 'start'
      ? Math.max(0, Math.min(input.valueAsNumber, this.trimEnd() - MIN_CLIP))
      : Math.min(this.duration(), Math.max(input.valueAsNumber, this.trimStart() + MIN_CLIP));
    input.value = String(v); // the binding won't re-set it when the clamped value didn't change
    (which === 'start' ? this.trimStart : this.trimEnd).set(v);
    this.audio().nativeElement.currentTime = v;
  }

  /** Seconds as m:ss. */
  time(s: number) {
    return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  }

  /** Escape mid-export cancels the export (the dialog closes when it stops); once the video is ready it closes like any dialog. */
  dialogCancel(event: Event) {
    if (!this.exporting()) return;
    event.preventDefault();
    this.cancelExport();
  }

  cancelExport() {
    this.cancelRequested = true;
  }

  async export() {
    const { buffer } = this;
    const anim = this.anim();
    if (!buffer || !anim || this.busy() || this.trimError() || this.tooLong()) return;
    this.audio().nativeElement.pause();
    this.exportError.set('');
    this.cancelRequested = false;
    this.revokeDownload();
    this.progress.set(0);
    this.dialog().nativeElement.showModal(); // makes the rest of the page inert until the export ends

    const { width, height } = this.size();
    const look = this.look();
    const [start, end] = [this.trimStart(), this.trimEnd()];
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
    try {
      const supported = await canEncodeVideo('avc', { width, height })
        && await canEncodeAudio('aac', { numberOfChannels: buffer.numberOfChannels, sampleRate: buffer.sampleRate });
      if (!supported) throw new Error("This browser can't create MP4 videos. Try the latest Chrome, Edge or Safari.");
      if (look.title) await document.fonts.load(titleFont(look, 40));
      await document.fonts.load(WATERMARK_FONT);

      const video = new CanvasSource(canvas, { codec: 'avc', quality: QUALITY_HIGH });
      const audio = new AudioBufferSource({ codec: 'aac', quality: QUALITY_HIGH });
      output.addVideoTrack(video, { frameRate: FPS });
      output.addAudioTrack(audio);
      await output.start();
      await audio.add(slice(buffer, start, end));

      const first = Math.floor(start * FPS);
      const last = Math.ceil(end * FPS);
      for (let f = first; f < last; f++) {
        if (this.destroyed || this.cancelRequested) throw new Error('Export cancelled.');
        drawFrame(ctx, anim, f, look);
        await video.add((f - first) / FPS, 1 / FPS);
        if (f % FPS === 0) {
          this.progress.set((f - first) / (last - first));
          await new Promise(r => setTimeout(r)); // let the progress bar repaint
        }
      }
      await output.finalize();

      const blob = new Blob([output.target.buffer!], { type: 'video/mp4' });
      const name = this.fileName().replace(/\.[^.]+$/, '') + '-pulsebar.mp4';
      this.download.set({ url: URL.createObjectURL(blob), name });
    } catch (e) {
      await output.cancel().catch(() => undefined);
      if (!this.cancelRequested) this.exportError.set((e as Error).message || 'Export failed.');
      this.dialog().nativeElement.close();
    } finally {
      this.progress.set(null);
    }
  }

  private drawPreview() {
    const ctx = this.canvas().nativeElement.getContext('2d')!;
    const frame = Math.floor(this.audio().nativeElement.currentTime * FPS);
    drawFrame(ctx, this.anim(), frame, this.look());
  }

  private revokeDownload() {
    const d = this.download();
    if (d) URL.revokeObjectURL(d.url);
    this.download.set(undefined);
  }

  private revokeUrls() {
    this.revokeDownload();
    const url = this.audioUrl();
    if (url) URL.revokeObjectURL(url);
    this.audioUrl.set(undefined);
  }
}

/** Copy of the audio between start and end seconds. */
function slice(buffer: AudioBuffer, start: number, end: number): AudioBuffer {
  const from = Math.round(start * buffer.sampleRate);
  const to = Math.min(buffer.length, Math.round(end * buffer.sampleRate));
  const out = new AudioBuffer({ length: to - from, numberOfChannels: buffer.numberOfChannels, sampleRate: buffer.sampleRate });
  for (let c = 0; c < buffer.numberOfChannels; c++) out.copyToChannel(buffer.getChannelData(c).subarray(from, to), c);
  return out;
}
