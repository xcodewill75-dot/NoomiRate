export interface UploadedMediaResult {
  url: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'video';
}

const EXT_MIME_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  ogv: 'video/ogg',
};

function inferMimeType(file: File): string {
  if (file.type && (file.type.startsWith('image/') || file.type.startsWith('video/'))) {
    return file.type;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return EXT_MIME_MAP[ext] || file.type || 'application/octet-stream';
}

/**
 * Stretches any image from the user's gallery strictly to a 1x1 square JPEG.
 */
export async function stretchImageToSquareJpeg(file: File, size = 256): Promise<File> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Не удалось прочитать изображение.'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Браузер не поддерживает обработку изображения.');

    // Explicitly stretch (no crop/cover) to exact 1x1 square
    ctx.drawImage(img, 0, 0, size, size);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9),
    );
    if (!blob) throw new Error('Не удалось сжать изображение.');
    return new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadMediaFile(file: File): Promise<UploadedMediaResult> {
  if (file.size > 25 * 1024 * 1024) {
    throw new Error('Файл слишком большой (максимум 25 МБ).');
  }
  const contentType = inferMimeType(file);
  if (!contentType.startsWith('image/') && !contentType.startsWith('video/')) {
    throw new Error('Можно загружать только изображения (JPG, PNG, WebP, GIF) или видео (MP4, WebM, MOV).');
  }

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': contentType,
      'x-filename': encodeURIComponent(file.name),
    },
    body: file,
  });

  const data = (await res.json()) as UploadedMediaResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Не удалось загрузить файл.');
  }
  return data;
}

export function isDirectVideoUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/uploads/')) return /\.(mp4|webm|mov|ogv)$/i.test(url);
  return /\.(mp4|webm|mov|ogv)(\?.*)?$/i.test(url);
}

export function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      const shortsMatch = parsed.pathname.match(/\/shorts\/([^/?]+)/);
      if (shortsMatch?.[1]) return `https://www.youtube.com/embed/${shortsMatch[1]}`;
    }
    return null;
  } catch {
    return null;
  }
}

export function formatShortTime(ts: unknown): string {
  if (!ts) return '';
  let date: Date | null = null;
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    date = (ts as { toDate: () => Date }).toDate();
  } else if (ts instanceof Date) {
    date = ts;
  }
  if (!date) return '';
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function playNotificationBeep(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Ignore audio context errors when blocked
  }
}

export function triggerBrowserPush(title: string, body: string): void {
  playNotificationBeep();
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // Ignore Notification constructor errors in restricted iframes
    }
  }
}
