import {
  FilesetResolver,
  HandLandmarker,
  NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import { FallingPhotoItem, HandGesture } from '../types/christmas';

// ============================================================================
// 1. Media Asset Constants (Gate Image, Falling Photos & Video Gift URL)
// ============================================================================

export const GATE_IMAGE_URL =
  '/assets/aistudio/A_nh_chu_p_ma_n_hi_nh_2026-12-24_212028_1b1241ae.jpg';

export const FALLING_PHOTOS: FallingPhotoItem[] = [
  {
    id: 'mem-1',
    src: '/assets/aistudio/54ff0d52-39e6-4198-9ce2-b9a26d4302b5_5ab4533a.jfif',
    alt: 'Kỷ niệm 1',
    objectPosition: '50% 50%',
    leftPercent: 14,
    scaleFactor: 0.84,
    aspectRatio: 1.778,
    durationSec: 4.9,
    delaySec: 0.0,
    swayPx: 14,
    rotateStartDeg: -6,
    rotateEndDeg: 4,
  },
  {
    id: 'mem-2',
    src: '/assets/aistudio/4523c23d-dd3d-4b51-95b9-f42f43493074_92bd4501.jfif',
    alt: 'Kỷ niệm 2',
    objectPosition: '50% 50%',
    leftPercent: 25,
    scaleFactor: 0.84,
    aspectRatio: 1.778,
    durationSec: 5.2,
    delaySec: 0.45,
    swayPx: -16,
    rotateStartDeg: 5,
    rotateEndDeg: -5,
  },
  {
    id: 'mem-3',
    src: '/assets/aistudio/567654407_122180930018370348_5525362615859138706_n_08f5f5fa.jpg',
    alt: 'Kỷ niệm 3',
    objectPosition: '50% 50%',
    leftPercent: 37,
    scaleFactor: 0.94,
    aspectRatio: 1.333,
    durationSec: 4.7,
    delaySec: 0.85,
    swayPx: 14,
    rotateStartDeg: -5,
    rotateEndDeg: 6,
  },
  {
    id: 'mem-4',
    src: '/assets/aistudio/a9a95567-4c3c-45ec-a252-29a47c7206bd_44bd0923.jfif',
    alt: 'Kỷ niệm 4',
    objectPosition: '50% 50%',
    leftPercent: 49,
    scaleFactor: 0.84,
    aspectRatio: 1.778,
    durationSec: 5.3,
    delaySec: 1.25,
    swayPx: -15,
    rotateStartDeg: 4,
    rotateEndDeg: -5,
  },
  {
    id: 'mem-5',
    src: '/assets/aistudio/_nh_ch_p_m_n_h_nh_2026-10-25_162733_210bd7d4.jpg',
    alt: 'Kỷ niệm 5',
    objectPosition: '50% 50%',
    leftPercent: 61,
    scaleFactor: 0.95,
    aspectRatio: 1.327,
    durationSec: 4.9,
    delaySec: 1.6,
    swayPx: 16,
    rotateStartDeg: -6,
    rotateEndDeg: 4,
  },
  {
    id: 'mem-6',
    src: '/assets/aistudio/_nh_ch_p_m_n_h_nh_2026-11-27_191854_314305be.jpg',
    alt: 'Kỷ niệm 6',
    objectPosition: '50% 50%',
    leftPercent: 73,
    scaleFactor: 0.86,
    aspectRatio: 1.651,
    durationSec: 5.1,
    delaySec: 2.0,
    swayPx: -15,
    rotateStartDeg: 6,
    rotateEndDeg: -6,
  },
  {
    id: 'mem-7',
    src: '/assets/aistudio/A_nh_chu_p_ma_n_hi_nh_2026-12-24_211922_b085f5d7.jpg',
    alt: 'Kỷ niệm 7',
    objectPosition: '50% 50%',
    leftPercent: 84,
    scaleFactor: 0.94,
    aspectRatio: 1.337,
    durationSec: 4.8,
    delaySec: 2.35,
    swayPx: -14,
    rotateStartDeg: -5,
    rotateEndDeg: 5,
  },
  {
    id: 'mem-8',
    src: '/assets/aistudio/A_nh_chu_p_ma_n_hi_nh_2026-12-24_211925_3cf02b3d.jpg',
    alt: 'Kỷ niệm 8',
    objectPosition: '50% 50%',
    leftPercent: 18,
    scaleFactor: 0.96,
    aspectRatio: 1.228,
    durationSec: 5.4,
    delaySec: 2.75,
    swayPx: 14,
    rotateStartDeg: 5,
    rotateEndDeg: -6,
  },
  {
    id: 'mem-9',
    src: '/assets/aistudio/455952052_122120262344370348_8642651607002171907_n_7ca8bcda.jpg',
    alt: 'Kỷ niệm 9',
    objectPosition: '50% 50%',
    leftPercent: 30,
    scaleFactor: 0.9,
    aspectRatio: 1.499,
    durationSec: 4.9,
    delaySec: 3.1,
    swayPx: 16,
    rotateStartDeg: -4,
    rotateEndDeg: 6,
  },
  {
    id: 'mem-10',
    src: '/assets/aistudio/c4be3eb3-4213-46cf-b3e1-67df137987f5_820e7efc.jfif',
    alt: 'Kỷ niệm 10',
    objectPosition: '50% 50%',
    leftPercent: 42,
    scaleFactor: 0.84,
    aspectRatio: 1.778,
    durationSec: 4.8,
    delaySec: 3.45,
    swayPx: -16,
    rotateStartDeg: 6,
    rotateEndDeg: -4,
  },
  {
    id: 'mem-11',
    src: '/assets/aistudio/5f938b2e-3f35-43dc-b0fd-b37d0c6f3787_fc7733c9.jfif',
    alt: 'Kỷ niệm 11',
    objectPosition: '50% 50%',
    leftPercent: 54,
    scaleFactor: 0.84,
    aspectRatio: 1.778,
    durationSec: 5.2,
    delaySec: 3.85,
    swayPx: 14,
    rotateStartDeg: -6,
    rotateEndDeg: 5,
  },
  {
    id: 'mem-12',
    src: '/assets/aistudio/7b46890e-4cf9-4e54-8303-cf9c7cff5af1_2dd744e7.jpg',
    alt: 'Kỷ niệm 12',
    objectPosition: '50% 50%',
    leftPercent: 66,
    scaleFactor: 1.1,
    aspectRatio: 0.746,
    durationSec: 5.0,
    delaySec: 4.2,
    swayPx: -16,
    rotateStartDeg: 5,
    rotateEndDeg: -5,
  },
  {
    id: 'mem-13',
    src: '/assets/aistudio/449091609_1845804172570319_8968429972341614740_n_81bf8053.jpg',
    alt: 'Kỷ niệm 13',
    objectPosition: '50% 50%',
    leftPercent: 78,
    scaleFactor: 0.94,
    aspectRatio: 1.333,
    durationSec: 4.7,
    delaySec: 4.55,
    swayPx: -15,
    rotateStartDeg: -5,
    rotateEndDeg: 6,
  },
  {
    id: 'mem-14',
    src: '/assets/aistudio/470209823_122139288890370348_3158370029124505319_n_4a54d04b.jpg',
    alt: 'Kỷ niệm 14',
    objectPosition: '50% 50%',
    leftPercent: 84,
    scaleFactor: 0.9,
    aspectRatio: 1.499,
    durationSec: 5.1,
    delaySec: 4.9,
    swayPx: -14,
    rotateStartDeg: 4,
    rotateEndDeg: -6,
  },
  {
    id: 'mem-15',
    src: '/assets/aistudio/515287040_122168605532370348_471119958622340378_n_a3f147b6.jpg',
    alt: 'Kỷ niệm 15',
    objectPosition: '50% 50%',
    leftPercent: 35,
    scaleFactor: 0.94,
    aspectRatio: 1.333,
    durationSec: 5.0,
    delaySec: 5.25,
    swayPx: 15,
    rotateStartDeg: -5,
    rotateEndDeg: 4,
  },
  {
    id: 'mem-16',
    src: '/assets/aistudio/Thi_t_k__ch_a_c__t_n_d8c5d918.png',
    alt: 'Kỷ niệm 16',
    objectPosition: '50% 50%',
    leftPercent: 63,
    scaleFactor: 1.1,
    aspectRatio: 0.75,
    durationSec: 4.9,
    delaySec: 5.6,
    swayPx: -14,
    rotateStartDeg: 4,
    rotateEndDeg: -5,
  },
];

// ============================================================================
// 2. Procedural Christmas Sound Effects (Web Audio API)
//    (Nhạc nền YouTube được quản lý tại: src/config/mediaLinks.ts)
// ============================================================================

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const C4 = 60, E4 = 64, F4 = 65, G4 = 67, A4 = 69;
const C5 = 72, D5 = 74, E5 = 76, G5 = 79, A5 = 81;

export class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isMuted = false;
  private volume = 0.24;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  public playUnlockChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const notes = [C5, E5, G5, C5 + 12];
    notes.forEach((m, i) => {
      this.triggerBellNote(midiToFreq(m), ctx.currentTime + i * 0.09, 0.7, 0.2);
    });
  }

  public playSparkleChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const base = [G5, A5, C5 + 12];
    const pick = base[Math.floor(Math.random() * base.length)];
    this.triggerBellNote(midiToFreq(pick), ctx.currentTime, 0.45, 0.14);
  }

  public playSecretLetterChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const chord = [F4, A4, C5, E5, G5];
    chord.forEach((m, i) => {
      this.triggerBellNote(midiToFreq(m), ctx.currentTime + i * 0.065, 1.35, 0.15);
    });
  }

  public playTreeAscendChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const scale = [C4, E4, G4, C5, E5, G5, C5 + 12];
    scale.forEach((m, i) => {
      this.triggerBellNote(midiToFreq(m), ctx.currentTime + i * 0.14, 0.85, 0.13);
    });
  }

  public playFireworkBurst(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const duration = 0.9;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.18));
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.7);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);

    noiseSrc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noiseSrc.start(ctx.currentTime);

    const chimes = [G5, A5, C5 + 12, D5 + 12, E5 + 12, G5 + 12];
    chimes.forEach((m, idx) => {
      this.triggerBellNote(
        midiToFreq(m),
        ctx.currentTime + 0.05 + idx * 0.075,
        1.1,
        0.13,
      );
    });
  }

  private triggerBellNote(
    freq: number,
    startTime: number,
    duration: number,
    gainPeak: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainPeak, startTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(env);
    osc2.connect(osc2Gain);
    osc2Gain.connect(env);
    env.connect(this.masterGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.04);
    osc2.stop(startTime + duration + 0.04);
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

// ============================================================================
// 3. Webcam Hand Gesture Tracker (MediaPipe Vision)
// ============================================================================

export interface HandTrackerCallbacks {
  onGestureChange: (gesture: HandGesture) => void;
  onStatusChange: (
    status: 'idle' | 'loading' | 'active' | 'error',
    message?: string,
  ) => void;
}

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

function dist2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function classifyHands(hands: NormalizedLandmark[][]): HandGesture {
  if (!hands || hands.length === 0) return 'none';

  if (hands.length >= 2) {
    const h1 = hands[0];
    const h2 = hands[1];
    const indexDist = dist2D(h1[8], h2[8]);
    const thumbDist = dist2D(h1[4], h2[4]);
    const palmScale = Math.max(0.08, dist2D(h1[0], h1[9]));
    if (indexDist < palmScale * 1.25 && thumbDist < palmScale * 1.25) {
      return 'heart';
    }
  }

  const lm = hands[0];
  const palmSize = Math.max(0.06, dist2D(lm[0], lm[9]));

  const indexExtended = dist2D(lm[8], lm[0]) > dist2D(lm[6], lm[0]) * 1.12;
  const middleExtended = dist2D(lm[12], lm[0]) > dist2D(lm[10], lm[0]) * 1.12;
  const ringExtended = dist2D(lm[16], lm[0]) > dist2D(lm[14], lm[0]) * 1.12;
  const pinkyExtended = dist2D(lm[20], lm[0]) > dist2D(lm[18], lm[0]) * 1.12;

  const extendedCount =
    Number(indexExtended) +
    Number(middleExtended) +
    Number(ringExtended) +
    Number(pinkyExtended);

  const thumbIndexPinch = dist2D(lm[4], lm[8]) < palmSize * 0.45;
  const indexTipHigh = dist2D(lm[8], lm[5]) > palmSize * 0.42;
  if (
    thumbIndexPinch &&
    indexTipHigh &&
    !middleExtended &&
    !ringExtended &&
    !pinkyExtended
  ) {
    return 'heart';
  }

  if (extendedCount >= 4) return 'open';
  if (extendedCount === 0) return 'fist';

  return 'none';
}

const DETECT_INTERVAL_MS = 120; // ~8.3 FPS off vsync to prevent WebGL jank
const DETECT_WIDTH = 256;
const DETECT_HEIGHT = 192;
const MAX_EMPTY_FRAMES_BEFORE_RESET = 3;

let cachedLandmarker: HandLandmarker | null = null;
let landmarkerPromise: Promise<HandLandmarker> | null = null;

async function createLandmarkerWithDelegate(
  vision: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>,
  delegate: 'GPU' | 'CPU',
): Promise<HandLandmarker> {
  return HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: '/mediapipe/hand_landmarker.task',
      delegate,
    },
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: 0.55,
    minHandPresenceConfidence: 0.55,
    minTrackingConfidence: 0.5,
  });
}

async function getSharedHandLandmarker(): Promise<HandLandmarker> {
  if (cachedLandmarker) return cachedLandmarker;
  if (landmarkerPromise) return landmarkerPromise;

  landmarkerPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
    let instance: HandLandmarker;
    try {
      instance = await createLandmarkerWithDelegate(vision, 'GPU');
    } catch {
      instance = await createLandmarkerWithDelegate(vision, 'CPU');
    }
    cachedLandmarker = instance;
    return instance;
  })();

  try {
    return await landmarkerPromise;
  } catch (err) {
    landmarkerPromise = null;
    throw err;
  }
}

async function openCameraStream(): Promise<MediaStream> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('UNSUPPORTED');
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: DETECT_WIDTH, max: 320 },
        height: { ideal: DETECT_HEIGHT, max: 240 },
        frameRate: { ideal: 12, max: 20 },
      },
      audio: false,
    });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.name === 'OverconstrainedError' || err.name === 'ConstraintNotSatisfiedError')
    ) {
      return await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
    }
    throw err;
  }
}

export class HandGestureTracker {
  private landmarker: HandLandmarker | null = null;
  private stream: MediaStream | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private overlayCanvas: HTMLCanvasElement | null = null;
  private overlayCtx: CanvasRenderingContext2D | null = null;
  private detectCanvas: HTMLCanvasElement | null = null;
  private detectCtx: CanvasRenderingContext2D | null = null;
  private drawOverlayEnabled = true;
  private callbacks: HandTrackerCallbacks;
  private running = false;
  private startToken = 0;
  private timerId: number | null = null;
  private lastVideoTime = -1;
  private emptyFrames = 0;
  private hadHandsLastFrame = false;
  private history: HandGesture[] = [];
  private activeGesture: HandGesture = 'none';

  constructor(callbacks: HandTrackerCallbacks) {
    this.callbacks = callbacks;
  }

  public setDrawOverlayEnabled(enabled: boolean): void {
    this.drawOverlayEnabled = enabled;
    if (!enabled && this.overlayCanvas && this.overlayCtx && this.hadHandsLastFrame) {
      this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
      this.hadHandsLastFrame = false;
    }
  }

  private ensureDetectCanvas(): boolean {
    if (this.detectCanvas && this.detectCtx) return true;
    if (typeof document === 'undefined') return false;
    const canvas = document.createElement('canvas');
    canvas.width = DETECT_WIDTH;
    canvas.height = DETECT_HEIGHT;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return false;
    this.detectCanvas = canvas;
    this.detectCtx = ctx;
    return true;
  }

  public async start(
    videoEl: HTMLVideoElement,
    overlayCanvas: HTMLCanvasElement | null,
  ): Promise<void> {
    if (this.running) return;
    const token = ++this.startToken;
    this.videoEl = videoEl;
    this.overlayCanvas = overlayCanvas;
    this.overlayCtx = overlayCanvas ? overlayCanvas.getContext('2d') : null;
    this.callbacks.onStatusChange('loading');

    try {
      // Open webcam stream first so preview renders immediately without waiting on WASM
      const stream = await openCameraStream();

      if (token !== this.startToken) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      this.stream = stream;
      videoEl.muted = true;
      videoEl.playsInline = true;
      videoEl.srcObject = stream;

      if (videoEl.readyState < 1) {
        await new Promise<void>((resolve, reject) => {
          const onMeta = () => {
            cleanup();
            resolve();
          };
          const onErr = () => {
            cleanup();
            reject(new Error('VIDEO_LOAD_ERROR'));
          };
          const cleanup = () => {
            videoEl.removeEventListener('loadedmetadata', onMeta);
            videoEl.removeEventListener('error', onErr);
          };
          videoEl.addEventListener('loadedmetadata', onMeta);
          videoEl.addEventListener('error', onErr);
        });
      }

      await videoEl.play();

      if (token !== this.startToken) {
        this.cleanupResources();
        return;
      }

      // Let video preview paint smoothly before WASM/delegate init
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 80);
      });

      const landmarker = await getSharedHandLandmarker();

      if (token !== this.startToken) {
        this.cleanupResources();
        return;
      }

      this.ensureDetectCanvas();
      this.landmarker = landmarker;
      this.running = true;
      this.callbacks.onStatusChange('active');
      this.scheduleNext(0);
    } catch (err) {
      this.cleanupResources();
      let msg =
        'Không thể khởi động máy ảnh. Hãy kiểm tra quyền camera hoặc dùng các nút cử chỉ bên dưới.';

      if (err instanceof Error) {
        if (err.message === 'UNSUPPORTED' || !window.isSecureContext) {
          msg =
            'Trình duyệt hoặc môi trường hiện tại không hỗ trợ truy cập máy ảnh (yêu cầu HTTPS).';
        } else if (
          err.name === 'NotAllowedError' ||
          err.name === 'PermissionDeniedError'
        ) {
          msg =
            'Bạn chưa cấp quyền máy ảnh. Hãy cho phép quyền Camera trên trình duyệt rồi bật lại.';
        } else if (
          err.name === 'NotFoundError' ||
          err.name === 'DevicesNotFoundError'
        ) {
          msg = 'Không tìm thấy thiết bị máy ảnh (webcam) trên máy của bạn.';
        } else if (
          err.name === 'NotReadableError' ||
          err.name === 'TrackStartError'
        ) {
          msg =
            'Máy ảnh đang được sử dụng bởi ứng dụng khác. Hãy đóng ứng dụng đó rồi thử lại.';
        }
      }

      this.callbacks.onStatusChange('error', msg);
    }
  }

  private scheduleNext(delayMs: number): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
    }
    this.timerId = window.setTimeout(this.tickDetect, delayMs);
  }

  private tickDetect = (): void => {
    if (!this.running || !this.videoEl || !this.landmarker) return;

    if (!document.hidden) {
      const video = this.videoEl;
      if (
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.currentTime !== this.lastVideoTime
      ) {
        this.lastVideoTime = video.currentTime;
        try {
          // Downscale webcam frame onto a small offscreen canvas so MediaPipe never processes 720p/1080p
          let source: HTMLVideoElement | HTMLCanvasElement = video;
          if (this.detectCanvas && this.detectCtx) {
            this.detectCtx.drawImage(video, 0, 0, DETECT_WIDTH, DETECT_HEIGHT);
            source = this.detectCanvas;
          }

          const result = this.landmarker.detectForVideo(source, performance.now());
          const hands = result.landmarks || [];

          if (this.drawOverlayEnabled) {
            this.drawOverlay(hands);
          }

          const rawGesture = classifyHands(hands);
          if (rawGesture === 'none') {
            this.emptyFrames++;
            if (this.emptyFrames >= MAX_EMPTY_FRAMES_BEFORE_RESET) {
              this.history.length = 0;
              this.activeGesture = 'none';
            }
          } else {
            this.emptyFrames = 0;
            this.history.push(rawGesture);
            if (this.history.length > 5) this.history.shift();

            let count = 0;
            for (let i = 0; i < this.history.length; i++) {
              if (this.history[i] === rawGesture) count++;
            }
            if (count >= 3 && rawGesture !== this.activeGesture) {
              this.activeGesture = rawGesture;
              this.callbacks.onGestureChange(rawGesture);
            }
          }
        } catch {
          // Skip transient frame errors
        }
      }
    }

    if (this.running) {
      this.scheduleNext(DETECT_INTERVAL_MS);
    }
  };

  private drawOverlay(hands: NormalizedLandmark[][]): void {
    const canvas = this.overlayCanvas;
    const ctx = this.overlayCtx;
    if (!canvas || !ctx) return;

    if (hands.length === 0) {
      if (this.hadHandsLastFrame) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        this.hadHandsLastFrame = false;
      }
      return;
    }

    this.hadHandsLastFrame = true;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
    ctx.fillStyle = '#fef3c7';

    // Batch all bone segments and joints into two path draws per hand
    for (let hi = 0; hi < hands.length; hi++) {
      const hand = hands[hi];

      ctx.beginPath();
      for (let i = 0; i < HAND_CONNECTIONS.length; i++) {
        const [a, b] = HAND_CONNECTIONS[i];
        const pa = hand[a];
        const pb = hand[b];
        ctx.moveTo((1 - pa.x) * w, pa.y * h);
        ctx.lineTo((1 - pb.x) * w, pb.y * h);
      }
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i < hand.length; i++) {
        const pt = hand[i];
        const px = (1 - pt.x) * w;
        const py = pt.y * h;
        ctx.moveTo(px + 2.5, py);
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }

  private cleanupResources(): void {
    this.running = false;
    this.startToken++;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
    if (this.overlayCanvas && this.overlayCtx) {
      this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    }
    this.hadHandsLastFrame = false;
    this.emptyFrames = 0;
    this.history.length = 0;
    this.activeGesture = 'none';
    this.lastVideoTime = -1;
  }

  public stop(): void {
    this.cleanupResources();
    this.callbacks.onStatusChange('idle');
  }
}
