import React from 'react';
import {
  Camera,
  CameraOff,
  Eye,
  EyeOff,
  Heart,
  Pause,
  Play,
  RotateCw,
  Settings,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MUSIC_LINKS } from '../config/mediaLinks';
import {
  HandGesture,
  LIGHT_PRESETS,
  LightTheme,
  PhotoRainConfig,
  SceneMode,
  SnowConfig,
} from '../types/christmas';

interface ControlDockProps {
  hideAllUI: boolean;
  onToggleHideAllUI: () => void;
  panelOpen: boolean;
  onTogglePanel: () => void;

  mode: SceneMode;
  onModeChange: (mode: SceneMode) => void;
  cameraEnabled: boolean;
  cameraStatus: 'idle' | 'loading' | 'active' | 'error';
  cameraError: string | null;
  detectedGesture: HandGesture;
  onToggleCamera: () => void;

  lightTheme: LightTheme;
  onChangeLightTheme: (theme: LightTheme) => void;

  snowConfig: SnowConfig;
  onChangeSnowConfig: (cfg: SnowConfig) => void;

  photoConfig: PhotoRainConfig;
  onChangePhotoConfig: (cfg: PhotoRainConfig) => void;

  isPlaying: boolean;
  isMuted: boolean;
  currentTrackIndex: number;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onSelectTrack: (idx: number) => void;

  autoRotate: boolean;
  onToggleAutoRotate: () => void;
}

export const ControlDock: React.FC<ControlDockProps> = React.memo(({
  hideAllUI,
  onToggleHideAllUI,
  panelOpen,
  onTogglePanel,
  mode,
  onModeChange,
  cameraEnabled,
  cameraStatus,
  cameraError,
  detectedGesture,
  onToggleCamera,
  lightTheme,
  onChangeLightTheme,
  snowConfig,
  onChangeSnowConfig,
  photoConfig,
  onChangePhotoConfig,
  isPlaying,
  isMuted,
  currentTrackIndex,
  onTogglePlay,
  onToggleMute,
  onSelectTrack,
  autoRotate,
  onToggleAutoRotate,
}) => {
  // When all UI is hidden, render only a tiny subtle corner restore icon
  if (hideAllUI) {
    return (
      <button
        type="button"
        onClick={onToggleHideAllUI}
        title="Hiện lại các mục"
        aria-label="Hiện lại các mục"
        className="fixed top-4 right-4 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#0a1022]/55 text-slate-300 opacity-40 hover:opacity-100 hover:text-amber-200 transition-opacity"
      >
        <Eye className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="fixed top-4 right-4 z-30 flex flex-col items-end gap-2.5">
      {/* Minimal Corner Action Icons: Pause/Resume Rotate + Hide All + Gear Control Panel Toggle */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleAutoRotate}
          title={autoRotate ? 'Ngừng quay' : 'Tiếp tục quay'}
          aria-label={autoRotate ? 'Ngừng quay' : 'Tiếp tục quay'}
          className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-lg transition-colors ${
            autoRotate
              ? 'border-white/14 bg-[#0a1022]/90 text-slate-200 hover:border-amber-400/50 hover:text-amber-200'
              : 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
          }`}
        >
          {autoRotate ? (
            <Pause className="h-4 w-4" />
          ) : (
            <RotateCw className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleHideAllUI}
          title="Ẩn hết các mục"
          aria-label="Ẩn hết các mục"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/14 bg-[#0a1022]/90 text-slate-200 shadow-lg hover:border-amber-400/50 hover:text-amber-200 transition-colors"
        >
          <EyeOff className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onTogglePanel}
          title={panelOpen ? 'Ẩn bảng điều khiển' : 'Mở bảng điều khiển'}
          aria-label={panelOpen ? 'Ẩn bảng điều khiển' : 'Mở bảng điều khiển'}
          className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-lg transition-colors ${
            panelOpen
              ? 'border-amber-400 bg-amber-500 text-slate-950'
              : 'border-white/14 bg-[#0a1022]/90 text-slate-200 hover:border-amber-400/50 hover:text-amber-200'
          }`}
        >
          <Settings
            className={`h-4 w-4 transition-transform duration-300 ${
              panelOpen ? 'rotate-90' : 'rotate-0'
            }`}
          />
        </button>
      </div>

      {/* Minimalist Gear Control Panel */}
      {panelOpen && (
        <div className="w-[316px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-5.5rem)] overflow-y-auto rounded-2xl border border-white/14 bg-[#0a1022]/94 p-4 shadow-2xl space-y-4">
          {/* 1. Chế độ & Camera cử chỉ */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">Chế độ & Cử chỉ</span>
              <button
                type="button"
                onClick={onToggleCamera}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  cameraEnabled
                    ? 'bg-rose-500/20 text-rose-200 border border-rose-400/50'
                    : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                }`}
              >
                {cameraEnabled ? (
                  <>
                    <CameraOff className="h-3.5 w-3.5" />
                    <span>Tắt máy ảnh</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5" />
                    <span>Máy ảnh</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onModeChange('tree')}
                className={`flex flex-col items-center gap-1 rounded-xl border py-2 px-1.5 text-[11px] font-medium transition-colors ${
                  mode === 'tree'
                    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Trees className="h-3.5 w-3.5 text-emerald-300" />
                <span>Cây thông</span>
              </button>

              <button
                type="button"
                onClick={() => onModeChange('ornaments')}
                className={`flex flex-col items-center gap-1 rounded-xl border py-2 px-1.5 text-[11px] font-medium transition-colors ${
                  mode === 'ornaments'
                    ? 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                <span>Phụ kiện</span>
              </button>

              <button
                type="button"
                onClick={() => onModeChange('merry_christmas')}
                className={`flex flex-col items-center gap-1 rounded-xl border py-2 px-1.5 text-[11px] font-medium transition-colors ${
                  mode === 'merry_christmas'
                    ? 'border-rose-400/70 bg-rose-500/20 text-rose-100'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Heart className="h-3.5 w-3.5 text-rose-400" />
                <span>Thả tim</span>
              </button>
            </div>

            {(cameraError || cameraStatus === 'active' || cameraStatus === 'loading') && (
              <p
                className={`text-[11px] leading-snug ${
                  cameraError ? 'text-rose-300' : 'text-slate-400'
                }`}
              >
                {cameraError
                  ? cameraError
                  : cameraStatus === 'loading'
                    ? 'Đang mở máy ảnh...'
                    : detectedGesture === 'fist'
                      ? 'Nhận diện: Nắm tay · Cây thông'
                      : detectedGesture === 'open'
                        ? 'Nhận diện: Mở tay · Phụ kiện bay'
                        : detectedGesture === 'heart'
                          ? 'Nhận diện: Thả tim · Merry Christmas'
                          : 'Nắm tay · Mở tay · Thả tim trước máy ảnh'}
              </p>
            )}
          </div>

          <div className="h-px bg-white/10" />

          {/* 2. Ánh sáng */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">Ánh sáng cây</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  title="Màu tán cây"
                  value={lightTheme.primary}
                  onChange={(e) =>
                    onChangeLightTheme({
                      ...lightTheme,
                      id: 'custom',
                      name: 'Tùy chỉnh',
                      primary: e.target.value,
                    })
                  }
                  className="h-5 w-5 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                />
                <input
                  type="color"
                  title="Màu dải đèn"
                  value={lightTheme.secondary}
                  onChange={(e) =>
                    onChangeLightTheme({
                      ...lightTheme,
                      id: 'custom',
                      name: 'Tùy chỉnh',
                      secondary: e.target.value,
                      star: e.target.value,
                    })
                  }
                  className="h-5 w-5 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                />
                <input
                  type="color"
                  title="Màu điểm nhấn"
                  value={lightTheme.accent}
                  onChange={(e) =>
                    onChangeLightTheme({
                      ...lightTheme,
                      id: 'custom',
                      name: 'Tùy chỉnh',
                      accent: e.target.value,
                    })
                  }
                  className="h-5 w-5 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {LIGHT_PRESETS.map((preset) => {
                const isCurrent = lightTheme.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangeLightTheme(preset)}
                    className={`flex flex-col items-center gap-1 rounded-lg border py-1.5 px-1 text-[11px] transition-colors ${
                      isCurrent
                        ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center -space-x-1">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: preset.secondary }}
                      />
                    </span>
                    <span className="truncate w-full text-center">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-px bg-white/10" />

          {/* 3. Tuyết rơi */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">Tốc độ tuyết</span>
              <input
                type="range"
                min={0.2}
                max={2.5}
                step={0.05}
                value={snowConfig.speed}
                onChange={(e) =>
                  onChangeSnowConfig({
                    ...snowConfig,
                    speed: parseFloat(e.target.value),
                  })
                }
                className="christmas-slider w-28"
              />
              <span
                className="w-8 text-right text-[11px] text-amber-300 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {snowConfig.speed.toFixed(1)}x
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">Mật độ tuyết</span>
              <input
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={snowConfig.density}
                onChange={(e) =>
                  onChangeSnowConfig({
                    ...snowConfig,
                    density: parseFloat(e.target.value),
                  })
                }
                className="christmas-slider w-28"
              />
              <span
                className="w-8 text-right text-[11px] text-amber-300 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {Math.round(snowConfig.density * 100)}%
              </span>
            </div>
          </div>

          <div className="h-px bg-white/10" />

          {/* 4. Ảnh rơi bo tròn (px) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">Cỡ ảnh rơi</span>
              <input
                type="range"
                min={90}
                max={360}
                step={2}
                value={photoConfig.sizePx}
                onChange={(e) =>
                  onChangePhotoConfig({
                    ...photoConfig,
                    sizePx: parseInt(e.target.value, 10),
                  })
                }
                className="christmas-slider w-24"
              />
              <span
                className="w-12 text-right text-[11px] text-amber-300 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {photoConfig.sizePx}px
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">Bo tròn ảnh</span>
              <input
                type="range"
                min={0}
                max={48}
                step={2}
                value={photoConfig.radiusPx}
                onChange={(e) =>
                  onChangePhotoConfig({
                    ...photoConfig,
                    radiusPx: parseInt(e.target.value, 10),
                  })
                }
                className="christmas-slider w-24"
              />
              <span
                className="w-12 text-right text-[11px] text-amber-300 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {photoConfig.radiusPx}px
              </span>
            </div>
          </div>

          <div className="h-px bg-white/10" />

          {/* 5. Nhạc Giáng sinh & Tự xoay */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">Nhạc nền</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 hover:text-amber-200"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 hover:text-amber-200"
                >
                  {isMuted ? (
                    <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onToggleAutoRotate}
                  title={autoRotate ? 'Ngừng quay' : 'Tiếp tục quay'}
                  aria-label={autoRotate ? 'Ngừng quay' : 'Tiếp tục quay'}
                  className={`flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition-colors ${
                    autoRotate
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                      : 'border-white/12 bg-white/5 text-slate-300 hover:text-amber-200'
                  }`}
                >
                  <RotateCw className="h-3 w-3" />
                  <span>{autoRotate ? 'Ngừng quay' : 'Quay lại'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {MUSIC_LINKS.map((song, idx) => {
                const active = idx === currentTrackIndex;
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => onSelectTrack(idx)}
                    className={`truncate rounded-lg border px-2 py-1.5 text-left text-[11px] transition-colors ${
                      active
                        ? 'border-amber-400/70 bg-amber-500/20 text-amber-100 font-medium'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {song.title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
