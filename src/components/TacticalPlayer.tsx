'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Maximize2, Radio } from 'lucide-react';
import { useMultiviewStore } from '@/store/useMultiviewStore';

interface TacticalPlayerProps {
  videoId: string;
  isFocus: boolean;
  onPromote?: () => void;
  title?: string;
  channel?: string;
  viewers?: number;
  badge?: string;
}

export const TacticalPlayer: React.FC<TacticalPlayerProps> = ({
  videoId,
  isFocus,
  onPromote,
  title,
  channel,
  viewers,
  badge,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { isMuted, volume, toggleMute } = useMultiviewStore();
  const [isHovered, setIsHovered] = useState(false);

  // Construct embed URL strictly compliant with YouTube IFrame Player API
  const embedUrl = new URL(`https://www.youtube.com/embed/${videoId}`);
  embedUrl.searchParams.set('enablejsapi', '1');
  embedUrl.searchParams.set('autoplay', '1');
  embedUrl.searchParams.set('mute', isFocus ? (isMuted ? '1' : '0') : '1');
  embedUrl.searchParams.set('controls', isFocus ? '1' : '0');
  embedUrl.searchParams.set('modestbranding', '1');
  embedUrl.searchParams.set('rel', '0');
  embedUrl.searchParams.set('playsinline', '1');
  if (typeof window !== 'undefined') {
    embedUrl.searchParams.set('origin', window.location.origin);
  }

  // Handle postMessage commands for quality, mute/unmute, and volume
  useEffect(() => {
    const iframeWindow = iframeRef.current?.contentWindow;
    if (!iframeWindow) return;

    const sendTacticalSettings = () => {
      const targetQuality = isFocus ? 'highres' : 'tiny';
      // Throttle/post quality command
      iframeWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'setPlaybackQuality', args: [targetQuality] }),
        '*'
      );

      // Audio safety: ONLY focus stream can un-mute
      if (isFocus) {
        if (isMuted) {
          iframeWindow.postMessage(JSON.stringify({ event: 'command', func: 'mute', args: [] }), '*');
        } else {
          iframeWindow.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: [] }), '*');
          iframeWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [volume] }), '*');
        }
      } else {
        // Passive feeds are ALWAYS muted
        iframeWindow.postMessage(JSON.stringify({ event: 'command', func: 'mute', args: [] }), '*');
      }
    };

    // Stagger commands to allow iframe API handshake
    const timer1 = setTimeout(sendTacticalSettings, 800);
    const timer2 = setTimeout(sendTacticalSettings, 2000);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [isFocus, videoId, isMuted, volume]);

  return (
    <div
      onClick={!isFocus ? onPromote : undefined}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role={!isFocus ? 'button' : undefined}
      tabIndex={!isFocus ? 0 : undefined}
      onKeyDown={!isFocus ? (e) => { if (e.key === 'Enter' || e.key === ' ') onPromote?.(); } : undefined}
      className={`group relative w-full h-full bg-[#0a0a0c] border transition-all duration-300 overflow-hidden select-none ${
        isFocus
          ? 'border-red-600/90 shadow-[0_0_30px_rgba(220,38,38,0.35)] ring-1 ring-red-500/40'
          : 'border-zinc-800/80 hover:border-red-500/70 cursor-pointer opacity-90 hover:opacity-100 hover:shadow-[0_0_20px_rgba(220,38,38,0.2)]'
      }`}
    >
      {/* Corner Brackets Tactical HUD Decor */}
      <div className="pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-red-500/70 z-20" />
      <div className="pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-red-500/70 z-20" />
      <div className="pointer-events-none absolute bottom-0 left-0 w-2.5 h-2.5 border-b-2 border-l-2 border-red-500/70 z-20" />
      <div className="pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-red-500/70 z-20" />

      {/* Embedded YouTube Iframe */}
      <iframe
        ref={iframeRef}
        src={embedUrl.toString()}
        title={title || `tactical-player-${videoId}`}
        className="w-full h-full pointer-events-auto border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        loading="lazy"
      />

      {/* TOP HUD BAR */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none z-20">
        <div className="flex items-center gap-1.5 bg-black/80 backdrop-blur-sm border border-zinc-800/80 px-2 py-0.5 rounded text-[10px] font-mono tracking-wider font-semibold">
          <span className="flex h-2 w-2 relative">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                isFocus ? 'bg-red-400' : 'bg-amber-400'
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                isFocus ? 'bg-red-600' : 'bg-amber-500'
              }`}
            />
          </span>
          <span className={isFocus ? 'text-red-500 font-bold' : 'text-amber-400'}>
            {isFocus ? 'FEED // MASTER FOCUS' : 'FEED // PASSIVE MONITOR'}
          </span>
          {badge && (
            <span className="text-zinc-500 ml-1 border-l border-zinc-700 pl-1.5 uppercase">
              {badge}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Quality Indicator */}
          <span className="bg-black/80 backdrop-blur-sm border border-zinc-800 text-[9px] font-mono px-1.5 py-0.5 rounded text-zinc-400 font-medium">
            {isFocus ? '1080P // HI-RES' : '144P // LOW-BW'}
          </span>

          {/* Quick Mute indicator / toggle for focus stream */}
          {isFocus && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleMute();
              }}
              className="pointer-events-auto bg-black/80 hover:bg-red-950/80 border border-red-600/60 text-red-400 px-1.5 py-0.5 rounded text-[10px] font-mono flex items-center gap-1 transition-colors"
              title={isMuted ? 'Unmute master feed' : 'Mute master feed'}
            >
              {isMuted ? <VolumeX className="w-3 h-3 text-red-400" /> : <Volume2 className="w-3 h-3 text-green-400" />}
              <span>{isMuted ? 'MUTED' : `${volume}%`}</span>
            </button>
          )}
        </div>
      </div>

      {/* BOTTOM INFO OVERLAY */}
      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-2.5 pointer-events-none z-20 transition-opacity">
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0 flex-1">
            {title && (
              <p className="text-zinc-100 text-xs font-mono font-medium truncate drop-shadow">
                {title}
              </p>
            )}
            <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400">
              {channel && <span className="uppercase text-zinc-300 font-semibold">{channel}</span>}
              {viewers !== undefined && (
                <span className="flex items-center gap-1 text-red-400">
                  <Radio className="w-2.5 h-2.5" />
                  {viewers.toLocaleString()} OBSERVERS
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CLICK INTERCEPT OVERLAY FOR PASSIVE MONITOR (Swap to Focus) */}
      {!isFocus && (
        <div className="absolute inset-0 z-10 bg-transparent hover:bg-red-950/20 transition-all flex items-center justify-center">
          <div
            className={`transition-all duration-200 pointer-events-none px-3 py-1.5 bg-black/90 border border-red-600 text-red-500 font-mono text-xs font-bold tracking-wider rounded shadow-lg flex items-center gap-1.5 ${
              isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5 animate-pulse" />
            <span>PROMOTE TO MASTER</span>
          </div>
        </div>
      )}
    </div>
  );
};
