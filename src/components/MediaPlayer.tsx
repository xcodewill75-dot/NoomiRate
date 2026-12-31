import React from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { getYouTubeEmbedUrl, isDirectVideoUrl } from '../lib/upload';

interface MediaPlayerProps {
  url: string;
  title: string;
  compact?: boolean;
}

export const MediaPlayer: React.FC<MediaPlayerProps> = ({ url, title, compact = false }) => {
  if (!url) {
    return (
      <div className="rounded-lg border border-white/10 bg-black/40 p-4 text-xs text-neutral-400">
        Видео ещё не прикреплено
      </div>
    );
  }

  const ytEmbed = getYouTubeEmbedUrl(url);
  if (ytEmbed) {
    return (
      <div className={`w-full overflow-hidden rounded-lg border border-white/10 bg-black ${compact ? 'aspect-video max-h-48' : 'aspect-video'}`}>
        <iframe
          src={ytEmbed}
          title={title}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  if (isDirectVideoUrl(url)) {
    return (
      <div className={`w-full overflow-hidden rounded-lg border border-white/10 bg-black ${compact ? 'max-h-56' : 'max-h-96'}`}>
        <video
          src={url}
          controls
          preload="metadata"
          className="w-full h-full max-h-96 object-contain bg-black"
        />
      </div>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white hover:border-[var(--nr-border)] transition-colors"
    >
      <span className="flex items-center gap-2 min-w-0">
        <Play className="w-4 h-4 shrink-0 text-[var(--nr-accent-bright)]" />
        <span className="truncate">{url}</span>
      </span>
      <ExternalLink className="w-4 h-4 shrink-0 text-neutral-400" />
    </a>
  );
};
