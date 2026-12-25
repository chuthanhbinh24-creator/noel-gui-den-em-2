import { ChristmasSong } from '../types/christmas';

/**
 * ============================================================================
 *  >>> FILE QUẢN LÝ LINK NHẠC NỀN <<<
 * ----------------------------------------------------------------------------
 *  Chỉ cần chỉnh sửa các đường link bên dưới (KHÔNG bắt buộc là YouTube):
 *  - Hỗ trợ: YouTube, Vimeo, Dailymotion, Google Drive, file .mp4/.webm/.mov,
 *            file nhạc .mp3/.m4a/.wav/.ogg, đường dẫn local (/music/...),
 *            hoặc bất kỳ link web/video/audio https:// nào.
 *
 *  1) [NHẠC NỀN]              -> sửa `url` trong danh sách `MUSIC_LINKS`
 *  2) [NGƯỜI NGỒI TRÊN GHẾ]   -> sửa `url` trong `WATCHER_LINK` (mở ở tab khác)
 * ============================================================================
 */

/* ============================================================================
 * [1] DANH SÁCH NHẠC NỀN / VIDEO NHẠC (GÁN LINK BẤT KỲ TẠI ĐÂY)
 * ============================================================================ */
export const MUSIC_LINKS: ChristmasSong[] = [
  {
    id: 'sao-minh-chua-nam-tay-nhau',
    title: 'Sao Mình Chưa Nắm Tay Nhau',
    url: 'https://www.youtube.com/watch?v=A1fzGMnIZq8',
  },
  {
    id: 'track-ozwmexbiseo',
    title: 'Chẳng Giống Giáng Sinh',
    url: 'https://www.youtube.com/watch?v=OzWmEXBiSeo&list=OLAK5uy_nAvpcZ457I1bK3gIOR6EJLRP4yebtUxaQ&index=2',
  },
  {
    id: 'sai-gon-dau-co-lanh',
    title: 'Sài Gòn Đâu Có Lạnh',
    url: 'https://www.youtube.com/watch?v=ZMTH0WbLY78',
  },
  {
    id: 'hoa-sua',
    title: 'Hoa Sữa',
    url: 'https://www.youtube.com/watch?v=QkPNYhIrv94',
  },
];

/* ============================================================================
 * [2] ĐƯỜNG LINK KHI BẤM VÀO HÌNH NGƯỜI NGỒI TRÊN GHẾ (MỞ Ở TAB KHÁC)
 * ============================================================================ */
export const WATCHER_LINK = {
  url: 'https://noel-gui-den-em-drab.vercel.app/',
  hoverLabel: 'Nhấp để mở món quà đặc biệt ở tab khác',
};

/* ============================================================================
 * Hàm nhận diện định dạng link video/audio & kiểm tra URL an toàn
 * ============================================================================ */

export type ResolvedMediaSource =
  | { kind: 'youtube'; src: string }
  | { kind: 'vimeo'; src: string }
  | { kind: 'direct_audio'; src: string }
  | { kind: 'direct_video'; src: string }
  | { kind: 'iframe'; src: string };

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
const AUDIO_EXT_PATTERN = /\.(mp3|m4a|wav|ogg|oga|aac|flac|opus)(\?.*|#.*)?$/i;
const VIDEO_EXT_PATTERN = /\.(mp4|webm|mov|m4v|ogv)(\?.*|#.*)?$/i;

function extractYouTubeId(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  if (host === 'youtu.be') {
    const id = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    return YOUTUBE_ID_PATTERN.test(id) ? id : null;
  }

  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    const vParam = parsed.searchParams.get('v');
    if (vParam && YOUTUBE_ID_PATTERN.test(vParam)) return vParam;

    const parts = parsed.pathname.split('/').filter(Boolean);
    const markerIdx = parts.findIndex(
      (p) => p === 'embed' || p === 'shorts' || p === 'live' || p === 'v',
    );
    if (markerIdx !== -1 && parts[markerIdx + 1]) {
      const candidate = parts[markerIdx + 1];
      return YOUTUBE_ID_PATTERN.test(candidate) ? candidate : null;
    }
  }

  return null;
}

function extractVimeoId(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'vimeo.com' && host !== 'player.vimeo.com') return null;
  const match = parsed.pathname.match(/\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}

function extractDailymotionId(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'dai.ly') {
    const id = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    return id || null;
  }
  if (host === 'dailymotion.com' || host === 'geo.dailymotion.com') {
    const match = parsed.pathname.match(/\/(?:embed\/)?video\/([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
  }
  return null;
}

function extractGoogleDrivePreviewUrl(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'drive.google.com') return null;
  const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) {
    return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  }
  const idParam = parsed.searchParams.get('id');
  if (idParam) {
    return `https://drive.google.com/file/d/${idParam}/preview`;
  }
  return null;
}

export function resolveMusicSource(
  rawUrl: string,
  options: { autoplay: boolean; muted: boolean; loop?: boolean },
): ResolvedMediaSource | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Local media path inside /public (e.g. /music/song.mp3 or /music/video.mp4)
  if (trimmed.startsWith('/')) {
    if (AUDIO_EXT_PATTERN.test(trimmed)) {
      return { kind: 'direct_audio', src: trimmed };
    }
    if (VIDEO_EXT_PATTERN.test(trimmed)) {
      return { kind: 'direct_video', src: trimmed };
    }
    return { kind: 'iframe', src: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  // 1. Direct audio file (.mp3, .m4a, .wav, .ogg...)
  if (AUDIO_EXT_PATTERN.test(parsed.pathname)) {
    return { kind: 'direct_audio', src: parsed.toString() };
  }

  // 2. Direct video file (.mp4, .webm, .mov...)
  if (VIDEO_EXT_PATTERN.test(parsed.pathname)) {
    return { kind: 'direct_video', src: parsed.toString() };
  }

  // 3. YouTube link
  const shouldLoop = options.loop !== false;
  const youtubeId = extractYouTubeId(parsed);
  if (youtubeId) {
    const params = new URLSearchParams({
      enablejsapi: '1',
      autoplay: options.autoplay ? '1' : '0',
      mute: options.muted ? '1' : '0',
      playsinline: '1',
      rel: '0',
      modestbranding: '1',
    });
    if (shouldLoop) {
      params.set('loop', '1');
      params.set('playlist', youtubeId);
    }
    if (typeof window !== 'undefined' && window.location?.origin) {
      params.set('origin', window.location.origin);
    }
    return {
      kind: 'youtube',
      src: `https://www.youtube-nocookie.com/embed/${youtubeId}?${params.toString()}`,
    };
  }

  // 4. Vimeo link
  const vimeoId = extractVimeoId(parsed);
  if (vimeoId) {
    const params = new URLSearchParams({
      autoplay: options.autoplay ? '1' : '0',
      muted: options.muted ? '1' : '0',
      loop: shouldLoop ? '1' : '0',
      api: '1',
    });
    return {
      kind: 'vimeo',
      src: `https://player.vimeo.com/video/${vimeoId}?${params.toString()}`,
    };
  }

  // 5. Dailymotion link
  const dailymotionId = extractDailymotionId(parsed);
  if (dailymotionId) {
    const params = new URLSearchParams({
      autoplay: options.autoplay ? '1' : '0',
      mute: options.muted ? '1' : '0',
    });
    return {
      kind: 'iframe',
      src: `https://www.dailymotion.com/embed/video/${dailymotionId}?${params.toString()}`,
    };
  }

  // 6. Google Drive share link -> preview embed
  const drivePreview = extractGoogleDrivePreviewUrl(parsed);
  if (drivePreview) {
    return { kind: 'iframe', src: drivePreview };
  }

  // 7. Fallback: any other valid video/audio embed URL
  return { kind: 'iframe', src: parsed.toString() };
}
