'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Volume2,
  VolumeX,
  Maximize2,
  Radio,
  Crosshair,
  ExternalLink,
  Clock,
  Star,
  SkipForward,
  Headphones,
} from 'lucide-react';
import { useMultiviewStore } from '@/store/useMultiviewStore';
import { StreamPlatform } from '@/types/stream';

interface StreamPlayerProps {
  videoId: string;
  isFocus: boolean;
  onPromote?: () => void;
  onEnded?: () => void;
  onError?: () => void;
  onSkipNext?: () => void;
  title?: string;
  channel?: string;
  viewers?: number;
  badge?: string;
  platform?: StreamPlatform;
  country?: string;
  publishedAt?: string;
  isLive?: boolean;
}

const COUNTRY_FLAGS: Record<string, string> = {
  FR: '🇫🇷 FR',
  US: '🇺🇸 US',
  UK: '🇬🇧 UK',
  DE: '🇩🇪 DE',
  JP: '🇯🇵 JP',
  IN: '🇮🇳 IN',
  QA: '🇶🇦 QA',
  IL: '🇮🇱 IL',
  GLOBAL: '🌍 INT',
};

export const StreamPlayer: React.FC<StreamPlayerProps> = ({
  videoId,
  isFocus,
  onPromote,
  onEnded,
  onError,
  onSkipNext,
  title,
  channel,
  viewers,
  badge,
  platform = 'youtube',
  country,
  publishedAt,
  isLive,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const {
    isMuted,
    volume,
    toggleMute,
    bookmarkedIds,
    toggleBookmark,
    audioHoverPreview,
    language,
    markStreamVerified,
  } = useMultiviewStore();

  const [isHovered, setIsHovered] = useState(false);
  const [playbackData, setPlaybackData] = useState<{ videoId: string; progress: { current: number; duration: number } | null }>({
    videoId,
    progress: null,
  });

  const endedVideoIdRef = useRef<string | null>(null);
  const hasActuallyStartedRef = useRef<boolean>(false);
  const maxPlayTimeRef = useRef<number>(0);
  const videoDurationRef = useRef<number>(0);

  useEffect(() => {
    hasActuallyStartedRef.current = false;
    maxPlayTimeRef.current = 0;
    videoDurationRef.current = 0;
    endedVideoIdRef.current = null;
  }, [videoId]);

  const playbackProgress = playbackData.videoId === videoId ? playbackData.progress : null;
  const isBookmarked = bookmarkedIds.includes(videoId);
  const isShortVideo = Boolean(
    playbackProgress &&
    playbackProgress.duration > 0 &&
    playbackProgress.duration <= 75
  );

  // Compute embed URL based on platform
  let embedUrl = '';
  if (platform === 'twitch') {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    const parentParam = hostname === '0.0.0.0' ? 'localhost' : hostname || 'localhost';
    const url = new URL('https://player.twitch.tv/');
    url.searchParams.set('channel', videoId.toLowerCase());
    url.searchParams.set('parent', parentParam);
    if (parentParam !== 'localhost') {
      url.searchParams.append('parent', 'localhost');
    }
    url.searchParams.append('parent', '127.0.0.1');
    url.searchParams.set('autoplay', 'true');
    const shouldHear = isFocus ? !isMuted : (audioHoverPreview && isHovered);
    url.searchParams.set('muted', shouldHear ? 'false' : 'true');
    url.searchParams.set('controls', isFocus ? 'true' : 'false');
    embedUrl = url.toString();
  } else {
    const url = new URL(`https://www.youtube.com/embed/${videoId}`);
    url.searchParams.set('enablejsapi', '1');
    url.searchParams.set('autoplay', '1');
    const shouldHear = isFocus ? !isMuted : (audioHoverPreview && isHovered);
    url.searchParams.set('mute', shouldHear ? '0' : '1');
    url.searchParams.set('controls', isFocus ? '1' : '0');
    url.searchParams.set('modestbranding', '1');
    url.searchParams.set('rel', '0');
    url.searchParams.set('playsinline', '1');
    embedUrl = url.toString();
  }

  // Handle postMessage commands for YouTube volume/quality
  useEffect(() => {
    if (platform !== 'youtube') return;
    const iframeWindow = iframeRef.current?.contentWindow;
    if (!iframeWindow) return;

    const sendPlayerSettings = () => {
      const targetQuality = isFocus ? 'highres' : 'tiny';
      iframeWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'setPlaybackQuality', args: [targetQuality] }),
        '*'
      );

      const shouldHear = isFocus ? !isMuted : (audioHoverPreview && isHovered);
      if (shouldHear) {
        iframeWindow.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: [] }), '*');
        iframeWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [volume] }), '*');
      } else {
        iframeWindow.postMessage(JSON.stringify({ event: 'command', func: 'mute', args: [] }), '*');
      }
    };

    const timer1 = setTimeout(sendPlayerSettings, 800);
    const timer2 = setTimeout(sendPlayerSettings, 2000);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [isFocus, videoId, isMuted, volume, platform, audioHoverPreview, isHovered]);

  // Robust YouTube IFrame Event Handshake, Error Recovery & Auto-Advance Detection
  const handleIframeLoad = useCallback(() => {
    if (platform !== 'youtube') return;
    const iframeWindow = iframeRef.current?.contentWindow;
    if (!iframeWindow) return;

    iframeWindow.postMessage(JSON.stringify({ event: 'listening', id: videoId }), '*');
    iframeWindow.postMessage(
      JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'], id: videoId }),
      '*'
    );
    iframeWindow.postMessage(
      JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onError'], id: videoId }),
      '*'
    );
  }, [platform, videoId]);

  useEffect(() => {
    if (platform !== 'youtube') return;
    const iframeWindow = iframeRef.current?.contentWindow;
    if (!iframeWindow) return;

    const interval = setInterval(() => {
      iframeWindow.postMessage(JSON.stringify({ event: 'listening', id: videoId }), '*');
      iframeWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'], id: videoId }),
        '*'
      );
      iframeWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onError'], id: videoId }),
        '*'
      );
    }, 2500);

    const handleMessage = (event: MessageEvent) => {
      // 1. STRICT ISOLATION: Accept messages ONLY from THIS player's own iframe!
      // This prevents events from secondary monitors or external scripts from leaking to this player.
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) {
        return;
      }

      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (!data) return;

        // 2. Fatal Embed Restriction Handling:
        // YouTube embed error codes:
        // - 100: Video removed or private
        // - 101 / 150: The video owner does not allow embedded playback
        // NOTE: If video has ALREADY started playing (hasActuallyStartedRef.current = true),
        // any subsequent error is an ad blocker or telemetry failure and MUST NEVER skip the video!
        const rawCode =
          typeof data.info?.errorCode === 'number'
            ? data.info.errorCode
            : typeof data.info?.error === 'number'
            ? data.info.error
            : typeof data.info === 'number' && data.event === 'onError'
            ? data.info
            : null;

        const isFatalEmbedError =
          !hasActuallyStartedRef.current &&
          (rawCode === 100 || rawCode === 101 || rawCode === 150);

        if (isFatalEmbedError) {
          onError?.();
          return;
        }

        // 3. Live Stream Protection:
        // 24/7 Live streams NEVER end and must NEVER auto-advance!
        if (isLive) {
          if (
            (data.event === 'infoDelivery' && (data.info?.playerState === 1 || data.info?.playerState === 3)) ||
            (data.event === 'onStateChange' && (data.info === 1 || data.info === 3))
          ) {
            hasActuallyStartedRef.current = true;
            markStreamVerified(videoId);
          }
          return;
        }

        // 4. Playback Progress & Duration Tracking
        if (data.event === 'infoDelivery' && data.info) {
          if (data.info.playerState === 1 || data.info.playerState === 3) {
            hasActuallyStartedRef.current = true;
            markStreamVerified(videoId);
          }
          if (typeof data.info.currentTime === 'number') {
            const curr = data.info.currentTime;
            maxPlayTimeRef.current = Math.max(maxPlayTimeRef.current, curr);
            if (curr >= 2) {
              hasActuallyStartedRef.current = true;
            }
          }
          if (typeof data.info.duration === 'number' && data.info.duration > 0) {
            videoDurationRef.current = data.info.duration;
            setPlaybackData({
              videoId,
              progress: {
                current: data.info.currentTime || maxPlayTimeRef.current,
                duration: data.info.duration,
              },
            });
          }
        }

        if (data.event === 'onStateChange') {
          if (data.info === 1 || data.info === 3 || data.info === 5) {
            hasActuallyStartedRef.current = true;
            markStreamVerified(videoId);
          }
        }

        const dur = videoDurationRef.current;
        const curr = data.info?.currentTime ?? maxPlayTimeRef.current;
        const played = maxPlayTimeRef.current;
        const isShort = dur > 0 && dur <= 60;

        // 5. Short / Reel Loop Detection (STRICTLY for short videos <= 60 seconds):
        if (isShort && hasActuallyStartedRef.current && endedVideoIdRef.current !== videoId) {
          // A short has reached its end or looped back after playing >= 80%
          const nearEnd = dur >= 8 && curr >= dur - 1.2 && played >= dur * 0.75;
          const loopedBack = played >= dur * 0.8 && curr < 2.0;

          if (nearEnd || loopedBack) {
            endedVideoIdRef.current = videoId;
            if (isFocus && onEnded) {
              onEnded();
            }
            return;
          }
        }

        // 6. Regular VOD completion (YT.PlayerState.ENDED = 0):
        const isEndedSignal =
          (data.event === 'onStateChange' && data.info === 0) ||
          (data.event === 'infoDelivery' && data.info?.playerState === 0);

        if (isEndedSignal && endedVideoIdRef.current !== videoId) {
          // Genuine completion requires:
          // - Video has actually started playing
          // - Duration is established (> 10s)
          // - Playhead is within 3.5s of the actual end of the video
          // This PREVENTS ANY pre-roll ad completion (at 15s) or buffering hiccup from skipping a long video!
          const isGenuineEnd =
            hasActuallyStartedRef.current &&
            dur > 10 &&
            played >= dur - 3.5;

          if (isGenuineEnd) {
            endedVideoIdRef.current = videoId;
            if (isFocus && onEnded) {
              onEnded();
            }
          }
        }
      } catch {
        // Ignore non-JSON messages
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      clearInterval(interval);
      window.removeEventListener('message', handleMessage);
    };
  }, [platform, videoId, isFocus, isLive, onEnded, onError, markStreamVerified]);

  const toggleFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      containerRef.current.requestFullscreen().catch(() => {});
    }
  };

  const directExternalLink =
    platform === 'twitch'
      ? `https://www.twitch.tv/${videoId}`
      : `https://www.youtube.com/watch?v=${videoId}`;

  const isTwitch = platform === 'twitch';

  return (
    <div
      ref={containerRef}
      onClick={!isFocus ? onPromote : undefined}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role={!isFocus ? 'button' : undefined}
      tabIndex={!isFocus ? 0 : undefined}
      onKeyDown={!isFocus ? (e) => { if (e.key === 'Enter' || e.key === ' ') onPromote?.(); } : undefined}
      className={`group relative w-full h-full bg-[#0a0a0c] border transition-all duration-300 overflow-hidden select-none ${
        isFocus
          ? isTwitch
            ? 'border-purple-600 shadow-[0_0_30px_rgba(168,85,247,0.35)] ring-1 ring-purple-500/50'
            : 'border-red-600 shadow-[0_0_30px_rgba(220,38,38,0.35)] ring-1 ring-red-500/50'
          : 'border-zinc-800/90 hover:border-zinc-500 cursor-pointer opacity-95 hover:opacity-100 hover:shadow-lg'
      }`}
    >
      {/* Corner Accents */}
      <div
        className={`pointer-events-none absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 z-20 ${
          isTwitch ? 'border-purple-500' : 'border-red-500'
        }`}
      />
      <div
        className={`pointer-events-none absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 z-20 ${
          isTwitch ? 'border-purple-500' : 'border-red-500'
        }`}
      />
      <div
        className={`pointer-events-none absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 z-20 ${
          isTwitch ? 'border-purple-500' : 'border-red-500'
        }`}
      />
      <div
        className={`pointer-events-none absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 z-20 ${
          isTwitch ? 'border-purple-500' : 'border-red-500'
        }`}
      />

      {/* Video Display (Embedded Iframe for YouTube/Twitch) */}
      <iframe
        ref={iframeRef}
        onLoad={handleIframeLoad}
        src={embedUrl}
        title={title || `multilive-player-${videoId}`}
        className="w-full h-full pointer-events-auto border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
        loading="lazy"
      />

      {/* Live Playback Progress Bar (for YouTube) */}
      {isFocus && playbackProgress && (
        <div className="absolute top-0 inset-x-0 h-1 bg-zinc-800/80 z-30 pointer-events-none">
          <div
            className="h-full bg-red-600 shadow-[0_0_8px_rgba(220,38,38,0.8)] transition-all duration-500 ease-linear"
            style={{ width: `${Math.min(100, (playbackProgress.current / playbackProgress.duration) * 100)}%` }}
          />
        </div>
      )}

      {/* TOP HUD BAR */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none z-20">
        <div className="flex items-center gap-1.5 bg-black/95 backdrop-blur-md border border-zinc-700/80 px-2.5 py-1 rounded shadow-lg text-xs font-semibold text-readable">
          <span className="flex h-2.5 w-2.5 relative">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                isFocus
                  ? isTwitch
                    ? 'bg-purple-400'
                    : 'bg-red-400'
                  : 'bg-amber-400'
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                isFocus
                  ? isTwitch
                    ? 'bg-purple-500'
                    : 'bg-red-600'
                  : 'bg-amber-500'
              }`}
            />
          </span>

          {/* Platform Badge */}
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded font-extrabold uppercase ${
              isTwitch
                ? 'bg-purple-950 text-purple-200 border border-purple-500/80'
                : 'bg-red-950 text-red-200 border border-red-500/80'
            }`}
          >
            {isTwitch ? 'TWITCH' : 'YOUTUBE'}
          </span>

          {/* Country Badge */}
          {country && (
            <span className="text-zinc-100 bg-zinc-900 border border-zinc-700 px-1.5 py-0.5 rounded text-[10px] font-bold">
              {COUNTRY_FLAGS[country] || country}
            </span>
          )}

          <span className={`text-[11px] font-bold ${isFocus ? (isTwitch ? 'text-purple-300' : 'text-red-400') : 'text-amber-300'}`}>
            {isFocus ? (language === 'en' ? 'MAIN FOCUS' : 'DIRECT PRINCIPAL') : (language === 'en' ? 'SECONDARY' : 'MONITEUR SECONDAIRE')}
          </span>

          {badge && (
            <span className="text-zinc-300 ml-1 border-l border-zinc-700 pl-1.5 uppercase font-medium text-[10px]">
              {badge.replace('//', '•')}
            </span>
          )}

          {/* Freshness Badge */}
          {publishedAt && (
            <span className="text-cyan-300 bg-cyan-950/80 border border-cyan-700 text-[10px] px-1.5 py-0.5 rounded ml-1 flex items-center gap-1 font-medium">
              <Clock className="w-3 h-3 text-cyan-400" />
              {publishedAt}
            </span>
          )}

          {/* Reel / Short Badge */}
          {isShortVideo && (
            <span className="text-amber-300 bg-amber-950/90 border border-amber-500/80 text-[10px] px-1.5 py-0.5 rounded ml-1 flex items-center gap-1 font-extrabold">
              ⚡ {language === 'en' ? 'REEL • AUTO-NEXT' : 'REEL • SUIVANT AUTO'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Audio Hover Indicator for Secondary Monitors */}
          {!isFocus && audioHoverPreview && isHovered && (
            <span className="bg-emerald-950/90 border border-emerald-500 text-emerald-300 px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 animate-pulse">
              <Headphones className="w-3 h-3" /> SOLO AUDIO
            </span>
          )}

          {/* Skip to Next Video Button (Master Focus Only) */}
          {isFocus && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSkipNext?.();
              }}
              className="pointer-events-auto bg-black/90 hover:bg-red-950/90 border border-zinc-700 hover:border-red-500 text-zinc-200 hover:text-white px-2 py-1 rounded text-xs font-bold flex items-center gap-1 transition-all shadow-md cursor-pointer"
              title="Passer à la vidéo suivante immédiatement (Raccourci K ou ➡)"
            >
              <SkipForward className="w-3.5 h-3.5 text-red-400" />
              <span>{language === 'en' ? 'NEXT' : 'SUIVANT'}</span>
            </button>
          )}

          {/* Bookmark Toggle Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleBookmark(videoId);
            }}
            className={`pointer-events-auto p-1 rounded border transition-colors shadow-md ${
              isBookmarked
                ? 'bg-amber-950/90 border-amber-500 text-amber-400'
                : 'bg-black/90 hover:bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200'
            }`}
            title={isBookmarked ? 'Retirer des favoris' : 'Épingler dans les favoris'}
          >
            <Star className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-400 text-amber-400' : ''}`} />
          </button>

          {/* Quick Mute indicator / toggle for focus stream */}
          {isFocus && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleMute();
              }}
              className="pointer-events-auto bg-black/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 hover:text-white px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-colors shadow-md cursor-pointer"
              title={isMuted ? 'Rétablir le son (Touche M)' : 'Couper le son (Touche M)'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
              <span>{isMuted ? 'MUET' : `${volume}%`}</span>
            </button>
          )}

          {/* Direct external link button */}
          <a
            href={directExternalLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-auto bg-black/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white p-1 rounded transition-colors shadow-md"
            title="Ouvrir le flux directement dans un nouvel onglet"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {/* Fullscreen Button */}
          {isFocus && (
            <button
              type="button"
              onClick={toggleFullscreen}
              className="pointer-events-auto bg-black/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white p-1 rounded transition-colors shadow-md cursor-pointer"
              title="Plein écran (F)"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* BOTTOM INFO OVERLAY WITH HIGH CONTRAST */}
      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/85 to-transparent p-3 pointer-events-none z-20">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            {title && (
              <p className="text-white text-sm font-semibold truncate text-readable leading-snug">
                {title}
              </p>
            )}
            <div className="flex items-center gap-3 text-xs text-zinc-300 mt-1 text-readable">
              {channel && (
                <span className="uppercase text-amber-300 font-bold truncate max-w-[240px]">
                  {channel}
                </span>
              )}
              {publishedAt && (
                <span className="text-cyan-300 font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {publishedAt}
                </span>
              )}
              {viewers !== undefined && (
                <span className="flex items-center gap-1 text-red-400 font-bold">
                  <Radio className="w-3 h-3" />
                  {viewers.toLocaleString()} {isLive ? 'SPECTATEURS' : 'VUES'}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CLICK INTERCEPT OVERLAY FOR PASSIVE MONITOR (Swap to Focus) */}
      {!isFocus && (
        <div className="absolute inset-0 z-10 bg-transparent hover:bg-zinc-950/30 transition-all flex items-center justify-center">
          <div
            className={`transition-all duration-200 pointer-events-none px-3.5 py-2 bg-black/95 border text-xs font-bold tracking-wider rounded-md shadow-2xl flex items-center gap-2 ${
              isTwitch
                ? 'border-purple-500 text-purple-200'
                : 'border-red-600 text-red-300'
            } ${isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}
          >
            <Crosshair className={`w-4 h-4 animate-spin ${isTwitch ? 'text-purple-400' : 'text-red-500'}`} />
            <span>{language === 'en' ? 'SWAP TO FOCUS' : 'METTRE EN FOCUS'}</span>
          </div>
        </div>
      )}
    </div>
  );
};
