import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mail } from 'lucide-react';
import { MUSIC_LINKS, WATCHER_LINK, resolveMusicSource } from './config/mediaLinks';
import { ChristmasAudioEngine, HandGestureTracker } from './media/christmasMedia';
import { ControlDock } from './components/ControlDock';
import { FallingMemoriesOverlay } from './components/FallingMemoriesOverlay';
import { PasswordGate } from './components/PasswordGate';
import { SecretLetterModal } from './letter/SecretLetterModal';
import { ChristmasSceneEngine } from './three/ChristmasSceneEngine';
import {
  HandGesture,
  LIGHT_PRESETS,
  LightTheme,
  PhotoRainConfig,
  SceneMode,
  SnowConfig,
} from './types/christmas';

const MUSIC_VOLUME = 0.28;
const MUSIC_VOLUME_PERCENT = Math.round(MUSIC_VOLUME * 100);

export default function App() {
  const [unlocked, setUnlocked] = useState(false);

  // Minimal UI visibility & corner gear panel state
  const [hideAllUI, setHideAllUI] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);

  // Scene & customization state
  const [mode, setMode] = useState<SceneMode>('tree');
  const [lightTheme, setLightTheme] = useState<LightTheme>(LIGHT_PRESETS[0]);
  const [snowConfig, setSnowConfig] = useState<SnowConfig>({
    speed: 1.0,
    density: 0.72,
  });
  const [photoConfig, setPhotoConfig] = useState<PhotoRainConfig>({
    sizePx: 300,
    radiusPx: 18,
  });
  const [autoRotate, setAutoRotate] = useState(true);

  // Background music / video state (supports YouTube, Vimeo, Dailymotion, Drive, MP3/MP4, etc.)
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);

  // Hand camera state
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<
    'idle' | 'loading' | 'active' | 'error'
  >('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [detectedGesture, setDetectedGesture] = useState<HandGesture>('none');

  // Interaction & Secret Letter state
  const [hoverInfo, setHoverInfo] = useState<{
    label: string;
    isSecret: boolean;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [secretOpen, setSecretOpen] = useState(false);
  const [showFallingPhotos, setShowFallingPhotos] = useState(false);
  const [finaleRunId, setFinaleRunId] = useState(0);

  // Refs for persistent WebGL, audio, and webcam tracker
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ChristmasSceneEngine | null>(null);
  const audioRef = useRef<ChristmasAudioEngine | null>(null);
  const trackerRef = useRef<HandGestureTracker | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaIframeRef = useRef<HTMLIFrameElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const videoMediaElRef = useRef<HTMLVideoElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastAutoAdvanceRef = useRef<number>(0);

  const activeMusicUrl =
    MUSIC_LINKS[currentTrackIndex]?.url ?? MUSIC_LINKS[0]?.url ?? '';
  const hasMultipleTracks = MUSIC_LINKS.length > 1;

  const musicSource = useMemo(
    () =>
      resolveMusicSource(activeMusicUrl, {
        autoplay: unlocked,
        muted: false,
        loop: !hasMultipleTracks,
      }),
    [activeMusicUrl, unlocked, hasMultipleTracks],
  );

  const syncIframeCommand = useCallback(
    (action: 'play' | 'pause' | 'mute' | 'unmute' | 'volume') => {
      const win = mediaIframeRef.current?.contentWindow;
      if (!win || !musicSource) return;

      if (musicSource.kind === 'youtube') {
        if (action === 'volume') {
          win.postMessage(
            JSON.stringify({
              event: 'command',
              func: 'setVolume',
              args: [MUSIC_VOLUME_PERCENT],
            }),
            'https://www.youtube-nocookie.com',
          );
          return;
        }
        if (action === 'unmute' || action === 'play') {
          win.postMessage(
            JSON.stringify({
              event: 'command',
              func: 'setVolume',
              args: [MUSIC_VOLUME_PERCENT],
            }),
            'https://www.youtube-nocookie.com',
          );
        }
        const funcMap = {
          play: 'playVideo',
          pause: 'pauseVideo',
          mute: 'mute',
          unmute: 'unMute',
        } as const;
        win.postMessage(
          JSON.stringify({ event: 'command', func: funcMap[action], args: [] }),
          'https://www.youtube-nocookie.com',
        );
      } else if (musicSource.kind === 'vimeo') {
        const payload =
          action === 'play'
            ? { method: 'play' }
            : action === 'pause'
              ? { method: 'pause' }
              : action === 'mute'
                ? { method: 'setVolume', value: 0 }
                : { method: 'setVolume', value: MUSIC_VOLUME };
        win.postMessage(JSON.stringify(payload), 'https://player.vimeo.com');
      }
    },
    [musicSource],
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const handleNextTrack = useCallback(() => {
    if (MUSIC_LINKS.length <= 1) return;
    const now = Date.now();
    if (now - lastAutoAdvanceRef.current < 1500) return;
    lastAutoAdvanceRef.current = now;
    setCurrentTrackIndex((prev) => {
      const nextIdx = (prev + 1) % MUSIC_LINKS.length;
      const nextTrack = MUSIC_LINKS[nextIdx];
      if (nextTrack) {
        showToast(`Chuyển bài · ${nextTrack.title}`);
      }
      return nextIdx;
    });
    setIsPlaying(true);
  }, [showToast]);

  // Keep YouTube/Vimeo embed volume comfortably lowered and auto-advance on track end
  useEffect(() => {
    if (!unlocked || !musicSource) return;
    if (musicSource.kind !== 'youtube' && musicSource.kind !== 'vimeo') return;

    const subscribeAndLowerVolume = () => {
      const win = mediaIframeRef.current?.contentWindow;
      if (win && musicSource.kind === 'youtube') {
        win.postMessage(
          JSON.stringify({ event: 'listening' }),
          'https://www.youtube-nocookie.com',
        );
      } else if (win && musicSource.kind === 'vimeo') {
        win.postMessage(
          JSON.stringify({ method: 'addEventListener', value: 'finish' }),
          'https://player.vimeo.com',
        );
      }
      syncIframeCommand(isMuted ? 'mute' : 'volume');
    };

    const handlePlayerMessage = (event: MessageEvent) => {
      if (
        event.origin === 'https://www.youtube-nocookie.com' ||
        event.origin === 'https://www.youtube.com'
      ) {
        if (typeof event.data !== 'string') return;
        try {
          const payload = JSON.parse(event.data) as {
            event?: string;
            info?: number | { playerState?: number };
          };
          if (payload.event === 'onReady') {
            subscribeAndLowerVolume();
          } else if (
            (payload.event === 'onStateChange' && payload.info === 0) ||
            (payload.event === 'infoDelivery' &&
              typeof payload.info === 'object' &&
              payload.info !== null &&
              payload.info.playerState === 0)
          ) {
            handleNextTrack();
          }
        } catch {
          // Ignore non-JSON messages from player iframe
        }
      } else if (event.origin === 'https://player.vimeo.com') {
        if (typeof event.data !== 'string') return;
        try {
          const payload = JSON.parse(event.data) as { event?: string };
          if (payload.event === 'finish') {
            handleNextTrack();
          }
        } catch {
          // Ignore non-JSON messages from Vimeo iframe
        }
      }
    };

    window.addEventListener('message', handlePlayerMessage);
    const timers = [400, 1000, 2000].map((delay) =>
      window.setTimeout(subscribeAndLowerVolume, delay),
    );

    return () => {
      window.removeEventListener('message', handlePlayerMessage);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [unlocked, musicSource, isMuted, syncIframeCommand, handleNextTrack]);

  // Sync direct HTML5 audio/video playback, volume & mute state
  useEffect(() => {
    if (!unlocked || !musicSource) return;
    const el =
      musicSource.kind === 'direct_audio'
        ? audioElRef.current
        : musicSource.kind === 'direct_video'
          ? videoMediaElRef.current
          : null;
    if (!el) return;

    el.volume = MUSIC_VOLUME;
    el.muted = isMuted;
    if (isPlaying) {
      el.play().catch(() => {
        // Ignore browser autoplay rejection until user interacts
      });
    } else {
      el.pause();
    }
  }, [unlocked, musicSource, isPlaying, isMuted]);

  // Initialize Audio Engine once & clean up toast timer on unmount
  useEffect(() => {
    const audio = new ChristmasAudioEngine();
    audioRef.current = audio;
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // Initialize Three.js WebGL scene once when unlocked
  useEffect(() => {
    if (!unlocked || !canvasMountRef.current) return;

    const engine = new ChristmasSceneEngine(
      canvasMountRef.current,
      LIGHT_PRESETS[0],
      {
        onSecretLetterClick: () => {
          audioRef.current?.playSecretLetterChord();
          setSecretOpen(true);
        },
        onWatcherClick: () => {
          audioRef.current?.playSparkleChime();
          const link = document.createElement('a');
          link.href = WATCHER_LINK.url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          document.body.appendChild(link);
          link.click();
          link.remove();
        },
        onOrnamentClicked: (label) => {
          audioRef.current?.playSparkleChime();
          showToast(label);
        },
        onHoverChange: (label, isSecret) => {
          setHoverInfo(label ? { label, isSecret } : null);
        },
        onFinaleStage: (stage) => {
          if (stage === 'crowd_appear') {
            audioRef.current?.playSparkleChime();
          } else if (stage === 'tree_ascend') {
            audioRef.current?.playTreeAscendChime();
          } else if (stage === 'firework_explode') {
            audioRef.current?.playFireworkBurst();
          } else if (stage === 'ho_ngoc_text') {
            audioRef.current?.playSecretLetterChord();
            setFinaleRunId((n) => n + 1);
            setShowFallingPhotos(true);
          } else if (stage === 'collapse_fall') {
            setShowFallingPhotos(false);
          } else if (stage === 'reform_tree') {
            audioRef.current?.playSparkleChime();
          }
        },
      },
    );

    sceneRef.current = engine;
    return () => {
      engine.dispose();
      sceneRef.current = null;
    };
  }, [unlocked, showToast]);

  // Sync theme, snow, autoRotate to Three.js engine

  useEffect(() => {
    sceneRef.current?.setLightTheme(lightTheme);
  }, [lightTheme]);

  useEffect(() => {
    sceneRef.current?.setSnowConfig(snowConfig);
  }, [snowConfig]);

  useEffect(() => {
    sceneRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    sceneRef.current?.setCameraActive(cameraEnabled);
  }, [cameraEnabled, unlocked]);

  useEffect(() => {
    trackerRef.current?.setDrawOverlayEnabled(!hideAllUI);
  }, [hideAllUI]);

  const handleUnlock = () => {
    setUnlocked(true);
    setIsPlaying(true);
    audioRef.current?.playUnlockChime();
  };

  // Camera gesture tracker lifecycle (reuses single tracker instance across toggles)
  useEffect(() => {
    if (!trackerRef.current) {
      trackerRef.current = new HandGestureTracker({
        onGestureChange: (gesture) => {
          setDetectedGesture(gesture);
          if (gesture === 'fist') {
            setShowFallingPhotos(false);
            setMode('tree');
            sceneRef.current?.setMode('tree');
            showToast('Nắm tay · Hóa thành cây thông Noel');
          } else if (gesture === 'open') {
            setShowFallingPhotos(false);
            setMode('ornaments');
            sceneRef.current?.setMode('ornaments');
            showToast('Mở tay · Phụ kiện bay lơ lửng');
          } else if (gesture === 'heart') {
            setShowFallingPhotos(false);
            setMode('merry_christmas');
            sceneRef.current?.setMode('merry_christmas');
            audioRef.current?.playSecretLetterChord();
            showToast('Thả tim · Merry Christmas');
          }
        },
        onStatusChange: (status, message) => {
          setCameraStatus(status);
          if (status === 'error' && message) {
            setCameraError(message);
            setCameraEnabled(false);
            showToast(message);
          } else if (status === 'active') {
            setCameraError(null);
          }
        },
      });
    }

    const tracker = trackerRef.current;
    if (!cameraEnabled) {
      tracker.stop();
      setDetectedGesture('none');
      return;
    }

    const videoEl = videoRef.current;
    if (!videoEl) return;
    tracker.setDrawOverlayEnabled(!hideAllUI);
    tracker.start(videoEl, overlayCanvasRef.current);

    return () => {
      tracker.stop();
    };
  }, [cameraEnabled, showToast]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      syncIframeCommand(next ? 'play' : 'pause');
      return next;
    });
  }, [syncIframeCommand]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      audioRef.current?.setMuted(next);
      syncIframeCommand(next ? 'mute' : 'unmute');
      return next;
    });
  }, [syncIframeCommand]);

  const handleSelectTrack = useCallback(
    (idx: number) => {
      const track = MUSIC_LINKS[idx];
      if (!track) return;
      setCurrentTrackIndex(idx);
      setIsPlaying(true);
      showToast(`Đang phát · ${track.title}`);
    },
    [showToast],
  );

  const handleToggleHideAllUI = useCallback(() => {
    setHideAllUI((h) => !h);
  }, []);

  const handleTogglePanel = useCallback(() => {
    setPanelOpen((o) => !o);
  }, []);

  const handleModeChange = useCallback((nextMode: SceneMode) => {
    setShowFallingPhotos(false);
    setMode(nextMode);
    sceneRef.current?.setMode(nextMode);
  }, []);

  const handleToggleCamera = useCallback(() => {
    setCameraError(null);
    setCameraEnabled((prev) => !prev);
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((r) => !r);
  }, []);

  const handleCloseSecret = useCallback(() => {
    setSecretOpen(false);
    setShowFallingPhotos(false);
    setMode('tree');
    sceneRef.current?.triggerGrandFinale();
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#050814]">
      {/* Password Opening Gate */}
      {!unlocked && <PasswordGate onUnlock={handleUnlock} />}

      {/* Dedicated Isolated 3D WebGL Mount */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Cảnh cây thông Noel 3D tương tác"
      />

      {/* 16 Falling Rounded px-configured Photos during "Giáng sinh vui vẻ / Hổ Ngốc" */}
      <FallingMemoriesOverlay
        key={finaleRunId}
        active={unlocked && showFallingPhotos}
        photoConfig={photoConfig}
      />

      {/* Discreet bottom action to return to the tree anytime */}
      {unlocked && showFallingPhotos && !hideAllUI && (
        <div className="fixed bottom-5 left-1/2 z-20 -translate-x-1/2">
          <button
            type="button"
            onClick={() => {
              setShowFallingPhotos(false);
              setMode('tree');
              sceneRef.current?.setMode('tree');
            }}
            className="rounded-full border border-amber-300/40 bg-[#0a1022]/90 px-4 py-2 text-xs font-medium text-amber-100 shadow-lg hover:border-amber-300 hover:bg-amber-500/20 transition-colors"
          >
            Quay lại cây thông
          </button>
        </div>
      )}

      {/* Hover Tooltip / Transient Event Feedback (Hidden when hideAllUI is true) */}
      {unlocked && !hideAllUI && (hoverInfo || toastMessage) && (
        <div className="pointer-events-none fixed top-5 left-1/2 z-20 -translate-x-1/2 max-w-[90vw]">
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#0a1022]/92 px-4 py-2 text-xs font-medium text-amber-100 shadow-lg text-center">
            {hoverInfo?.isSecret && <Mail className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
            <span>{hoverInfo ? hoverInfo.label : toastMessage}</span>
          </div>
        </div>
      )}

      {/* Live Webcam Preview PIP when Hand Gesture Camera is active */}
      <div
        className={`fixed bottom-4 right-4 z-20 overflow-hidden rounded-xl border border-amber-400/40 bg-[#0a1022]/95 shadow-xl transition-opacity duration-300 ${
          cameraEnabled && !hideAllUI
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="relative h-[120px] w-[160px]">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover -scale-x-100"
          />
          <canvas
            ref={overlayCanvasRef}
            width={160}
            height={120}
            className="absolute inset-0 h-full w-full pointer-events-none"
          />
          <div className="absolute inset-x-0 bottom-0 bg-black/75 px-2 py-1 text-[11px] font-medium text-amber-200 text-center truncate">
            {cameraStatus === 'loading'
              ? 'Đang bật máy ảnh...'
              : detectedGesture === 'fist'
                ? 'Nắm tay → Cây thông'
                : detectedGesture === 'open'
                  ? 'Mở tay → Phụ kiện bay'
                  : detectedGesture === 'heart'
                    ? 'Thả tim → Merry Christmas'
                    : 'Đưa tay vào khung hình'}
          </div>
        </div>
      </div>

      {/* Corner Gear Control Panel & Hide-All UI Toggle */}
      {unlocked && (
        <ControlDock
          hideAllUI={hideAllUI}
          onToggleHideAllUI={handleToggleHideAllUI}
          panelOpen={panelOpen}
          onTogglePanel={handleTogglePanel}
          mode={mode}
          onModeChange={handleModeChange}
          cameraEnabled={cameraEnabled}
          cameraStatus={cameraStatus}
          cameraError={cameraError}
          detectedGesture={detectedGesture}
          onToggleCamera={handleToggleCamera}
          lightTheme={lightTheme}
          onChangeLightTheme={setLightTheme}
          snowConfig={snowConfig}
          onChangeSnowConfig={setSnowConfig}
          photoConfig={photoConfig}
          onChangePhotoConfig={setPhotoConfig}
          isPlaying={isPlaying}
          isMuted={isMuted}
          currentTrackIndex={currentTrackIndex}
          onTogglePlay={handleTogglePlay}
          onToggleMute={handleToggleMute}
          onSelectTrack={handleSelectTrack}
          autoRotate={autoRotate}
          onToggleAutoRotate={handleToggleAutoRotate}
        />
      )}

      {/* Background Multi-Format Music / Video Player */}
      {unlocked && musicSource?.kind === 'direct_audio' && (
        <audio
          key={musicSource.src}
          ref={audioElRef}
          src={musicSource.src}
          loop={!hasMultipleTracks}
          onEnded={handleNextTrack}
          autoPlay={isPlaying}
          muted={isMuted}
          preload="none"
          aria-hidden="true"
        />
      )}
      {unlocked && musicSource?.kind === 'direct_video' && (
        <video
          key={musicSource.src}
          ref={videoMediaElRef}
          src={musicSource.src}
          loop={!hasMultipleTracks}
          onEnded={handleNextTrack}
          playsInline
          autoPlay={isPlaying}
          muted={isMuted}
          className="pointer-events-none fixed -bottom-10 left-0 h-px w-px opacity-0"
          aria-hidden="true"
        />
      )}
      {unlocked &&
        musicSource &&
        (musicSource.kind === 'youtube' ||
          musicSource.kind === 'vimeo' ||
          (musicSource.kind === 'iframe' && isPlaying && !isMuted)) && (
          <iframe
            key={musicSource.src}
            ref={mediaIframeRef}
            src={musicSource.src}
            title="Nhạc nền Giáng sinh"
            allow="autoplay; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => {
              if (musicSource.kind === 'youtube') {
                mediaIframeRef.current?.contentWindow?.postMessage(
                  JSON.stringify({ event: 'listening' }),
                  'https://www.youtube-nocookie.com',
                );
              } else if (musicSource.kind === 'vimeo') {
                mediaIframeRef.current?.contentWindow?.postMessage(
                  JSON.stringify({ method: 'addEventListener', value: 'finish' }),
                  'https://player.vimeo.com',
                );
              }
              if (musicSource.kind === 'youtube' || musicSource.kind === 'vimeo') {
                syncIframeCommand('volume');
                if (isMuted) syncIframeCommand('mute');
                if (!isPlaying) syncIframeCommand('pause');
              }
            }}
            className="pointer-events-none fixed -bottom-10 left-0 h-px w-px opacity-0"
            aria-hidden="true"
          />
        )}

      {/* Secret New Year Letter Modal */}
      <SecretLetterModal open={secretOpen} onClose={handleCloseSecret} />
    </div>
  );
}
