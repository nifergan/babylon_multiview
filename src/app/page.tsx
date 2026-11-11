'use client';

import React, { useEffect, useState, useTransition } from 'react';
import {
  Globe,
  ShieldAlert,
  Cpu,
  Gamepad2,
  Rocket,
  Volume2,
  VolumeX,
  RefreshCw,
  Sliders,
  Activity,
  Layers,
  Terminal,
  Radio,
} from 'lucide-react';
import { useMultiviewStore } from '@/store/useMultiviewStore';
import { TacticalPlayer } from '@/components/TacticalPlayer';
import { CategoryId, LiveStream } from '@/types/stream';

interface CategoryItem {
  id: CategoryId;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CATEGORIES: CategoryItem[] = [
  { id: 'world', label: 'WORLD INTEL', sublabel: 'Global Webcams & Sat Feeds', icon: Globe },
  { id: 'conflict', label: 'CONFLICT // DEFENSE', sublabel: 'Crisis & Strategic News', icon: ShieldAlert },
  { id: 'tech', label: 'TECH // CYBER', sublabel: 'Net, AI & Code Broadcasts', icon: Cpu },
  { id: 'gaming', label: 'GAMING // ESPORTS', sublabel: 'Arena Competitions & Sims', icon: Gamepad2 },
  { id: 'space', label: 'SPACE // ORBITAL', sublabel: 'ISS Telemetry & Deep Space', icon: Rocket },
];

export default function BabylonMultiviewPage() {
  const {
    activeCategory,
    allStreams,
    focusedStreamId,
    secondaryStreamIds,
    tapeStreamIds,
    isLoading,
    error,
    volume,
    isMuted,
    setCategory,
    setStreams,
    promoteToFocus,
    toggleMute,
    setVolume,
    setLoading,
    setError,
  } = useMultiviewStore();

  const [, startTransition] = useTransition();
  const [currentTime, setCurrentTime] = useState<string>('');
  const [sourceType, setSourceType] = useState<string>('INIT');

  // Real-time tactical clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch streams when active category changes
  useEffect(() => {
    let isCancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/streams?category=${activeCategory}`);
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        const data = await res.json();
        if (!isCancelled) {
          setSourceType(data.source || 'LIVE');
          if (Array.isArray(data.streams)) {
            setStreams(data.streams);
          }
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          const msg = err instanceof Error ? err.message : 'Unknown network failure';
          setError(msg);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }, 0);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [activeCategory, setError, setLoading, setStreams]);

  const handleManualRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/streams?category=${activeCategory}`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const data = await res.json();
      setSourceType(data.source || 'LIVE');
      if (Array.isArray(data.streams)) {
        setStreams(data.streams);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown network failure';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Resolve stream objects
  const focusedStream = allStreams.find((s) => s.id === focusedStreamId) || allStreams[0];
  const secondaryStreams: LiveStream[] = secondaryStreamIds
    .map((id) => allStreams.find((s) => s.id === id))
    .filter((s): s is LiveStream => Boolean(s));
  const tapeStreams: LiveStream[] = tapeStreamIds
    .map((id) => allStreams.find((s) => s.id === id))
    .filter((s): s is LiveStream => Boolean(s));

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#0a0a0c] text-zinc-200 select-none font-mono">
      {/* 1. TOP TACTICAL TICKER BAR (Bande défilante rouge bordeaux/chrome) */}
      <header className="flex-none bg-gradient-to-r from-[#1f090d] via-[#120a10] to-[#0c0d14] border-b border-red-950/80 px-3 py-1 flex items-center justify-between text-[11px] z-30">
        <div className="flex items-center gap-3 overflow-hidden flex-1 mr-4">
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-red-900/60 border border-red-600/80 text-red-200 font-bold uppercase tracking-widest text-[10px] shrink-0">
            <span className="inline-block w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
            INTEL // TICKER
          </div>
          <div className="overflow-hidden relative whitespace-nowrap flex-1 mask-linear">
            <div className="animate-ticker text-zinc-300 text-[10px] tracking-wide inline-flex gap-8">
              <span>[SECURE SATCOM] UPLINK LEVEL-4 ACTIVE // CRYPTO-KEY: VALIDATED</span>
              <span>•</span>
              <span>GEO-STATIONARY ORBITAL GRID: NOMINAL // ZERO PACKET LOSS</span>
              <span>•</span>
              {allStreams.map((s, idx) => (
                <span key={s.id || idx} className="text-zinc-300">
                  <span className="text-red-400 font-semibold">FEED-0{idx + 1}:</span>{' '}
                  <span className="text-zinc-100">{s.channelTitle}</span> - {s.title.substring(0, 45)}...
                </span>
              ))}
              <span>•</span>
              <span>[BABYLON DEFENSE DIRECTIVE] SURVEILLANCE MATRIX IN PROGRESS</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 text-[10px]">
          <span className="text-zinc-400 border border-zinc-800 bg-black/60 px-2 py-0.5 rounded">
            SRC: <span className="text-amber-400 font-bold uppercase">{sourceType}</span>
          </span>
          <span className="text-zinc-300 bg-black/60 border border-zinc-800 px-2 py-0.5 rounded tracking-wider">
            {currentTime || 'SYNCHRONIZING...'}
          </span>
        </div>
      </header>

      {/* 2. SUB-HEADER HUD CONTROLS */}
      <div className="flex-none bg-[#0e0e13] border-b border-zinc-800/90 px-4 py-2 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-red-500" />
            <div>
              <h1 className="text-sm font-extrabold tracking-widest text-zinc-100 flex items-center gap-2">
                BABYLON TACTICAL MULTIVIEW
                <span className="text-[9px] font-semibold bg-red-600/20 text-red-400 border border-red-600/50 px-1.5 py-0.2 rounded uppercase">
                  MIL-OSD v4.2
                </span>
              </h1>
              <p className="text-[10px] text-zinc-500 tracking-wider">
                TACTICAL MULTI-FEED YOUTUBE SURVEILLANCE &amp; RECON DISPATCH
              </p>
            </div>
          </div>
        </div>

        {/* Global Master Audio & Feed Controls */}
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2 bg-black/70 border border-zinc-800 px-3 py-1 rounded">
            <button
              type="button"
              onClick={toggleMute}
              className="flex items-center gap-1.5 text-zinc-300 hover:text-red-400 transition-colors"
              title={isMuted ? 'Unmute Master Focus Feed' : 'Mute Master Focus Feed'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-red-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-green-400" />
              )}
              <span className="text-[11px] font-semibold">
                {isMuted ? 'MASTER MUTE' : `VOL: ${volume}%`}
              </span>
            </button>
            <input
              type="range"
              min="0"
              max="100"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                if (isMuted) toggleMute();
                setVolume(Number(e.target.value));
              }}
              className="w-16 h-1 accent-red-600 bg-zinc-800 rounded cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isLoading}
            className="flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-red-600/60 px-3 py-1 rounded text-zinc-200 transition-all text-[11px] font-semibold disabled:opacity-50"
            title="Refresh active feeds"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-red-500' : 'text-zinc-400'}`} />
            <span>{isLoading ? 'SYNCING...' : 'REFRESH'}</span>
          </button>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE (SIDEBAR + 3-COLUMN MOSAIC) */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT SIDEBAR: ARBORESCENT CATEGORY NAVIGATION */}
        <aside className="w-56 flex-none bg-[#0c0c10] border-r border-zinc-800/90 flex flex-col justify-between overflow-y-auto p-2.5 z-20">
          <div className="space-y-4">
            <div className="px-2 pt-1 pb-0">
              <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-red-500" /> SECTORS / TARGETS
              </span>
            </div>

            <nav className="space-y-1">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      startTransition(() => {
                        setCategory(cat.id);
                      });
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded border transition-all flex items-start gap-2.5 group ${
                      isActive
                        ? 'bg-gradient-to-r from-red-950/70 to-zinc-900 border-red-600 text-white shadow-[0_0_12px_rgba(220,38,38,0.25)]'
                        : 'bg-zinc-950/40 border-zinc-800/80 hover:border-zinc-600 hover:bg-zinc-900/60 text-zinc-400'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mt-0.5 shrink-0 transition-colors ${
                        isActive ? 'text-red-500' : 'text-zinc-500 group-hover:text-zinc-300'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[11px] font-bold tracking-wider truncate ${
                            isActive ? 'text-red-400' : 'text-zinc-200'
                          }`}
                        >
                          {cat.label}
                        </span>
                        {isActive && (
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                        )}
                      </div>
                      <p className="text-[9px] text-zinc-500 truncate leading-tight mt-0.5">
                        {cat.sublabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* SIDEBAR TACTICAL TELEMETRY WIDGET */}
          <div className="mt-4 pt-3 border-t border-zinc-800/80 space-y-2 text-[10px]">
            <div className="bg-black/60 border border-zinc-800 p-2 rounded space-y-1.5">
              <div className="flex items-center justify-between text-zinc-400">
                <span>LAYOUT</span>
                <span className="text-zinc-200 font-bold">1+3 MOSAIC</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>LATENCY</span>
                <span className="text-green-400 font-bold">18 MS</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>BUFFER STATUS</span>
                <span className="text-cyan-400 font-bold">OPTIMAL</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>ENCRYPTION</span>
                <span className="text-amber-400 font-bold">AES-256</span>
              </div>
            </div>

            <div className="text-[9px] text-zinc-500 text-center tracking-widest uppercase">
              STATUS: NOMINAL // ALL SYSTEMS GO
            </div>
          </div>
        </aside>

        {/* CENTER OBSERVATION MOSAIC */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-[#0a0a0c] p-2 gap-2">
          {error && (
            <div className="flex-none bg-red-950/80 border border-red-600 text-red-200 text-xs px-3 py-1.5 rounded flex items-center justify-between">
              <span>ALERT // STREAM INGESTION ANOMALY: {error} (REVERTING TO FALLBACK MATRIX)</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-red-400 hover:text-white font-bold"
              >
                DISMISS
              </button>
            </div>
          )}

          {/* 3-COLUMN ASYMMETRIC GRID: 1 COL SECONDARIES (3 STACKED), 2 COLS HERO FOCUS */}
          <div className="flex-1 min-h-0 grid grid-cols-3 gap-2">
            {/* LEFT / SECONDARY STACK (col-span-1): 3 vertical stacked secondary streams */}
            <section className="col-span-1 h-full flex flex-col gap-2 min-h-0">
              {secondaryStreams.length > 0 ? (
                secondaryStreams.slice(0, 3).map((stream, idx) => (
                  <div key={stream.id} className="flex-1 min-h-0">
                    <TacticalPlayer
                      videoId={stream.id}
                      isFocus={false}
                      onPromote={() => promoteToFocus(stream.id)}
                      title={stream.title}
                      channel={stream.channelTitle}
                      viewers={stream.viewers}
                      badge={`MONITOR 0${idx + 1}`}
                    />
                  </div>
                ))
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-zinc-800 text-zinc-600 text-xs">
                  <Activity className="w-6 h-6 mb-2 animate-pulse text-zinc-700" />
                  <span>AWAITING SECONDARY FEEDS...</span>
                </div>
              )}
            </section>

            {/* HERO VIEWPORT (col-span-2): Large primary focus player */}
            <section className="col-span-2 h-full min-h-0">
              {focusedStream ? (
                <TacticalPlayer
                  key={focusedStream.id}
                  videoId={focusedStream.id}
                  isFocus={true}
                  title={focusedStream.title}
                  channel={focusedStream.channelTitle}
                  viewers={focusedStream.viewers}
                  badge="MASTER FEED // ACTIVE"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center border border-zinc-800 bg-zinc-950/40 text-zinc-500 text-xs">
                  <Radio className="w-8 h-8 mb-2 animate-ping text-red-600" />
                  <p className="font-bold text-zinc-300">SEARCHING ACTIVE SATELLITE TRANSPONDER...</p>
                  <p className="text-[10px] text-zinc-500 mt-1">INITIALIZING STREAM FEED HANDSHAKE</p>
                </div>
              )}
            </section>
          </div>

          {/* 4. BOTTOM FILMSTRIP (Bandeau inférieur défilant des flux découverts) */}
          <div className="flex-none h-28 bg-[#0c0c10] border border-zinc-800/90 rounded p-1.5 flex flex-col z-20">
            <div className="flex-none flex items-center justify-between pb-1 px-1 border-b border-zinc-800/60 text-[10px]">
              <span className="text-zinc-400 font-semibold tracking-wider flex items-center gap-1.5 uppercase">
                <Sliders className="w-3 h-3 text-red-500" /> FILMSTRIP // DISCOVERED SIGNALS ({allStreams.length} TOTAL &bull; {tapeStreams.length} QUEUED)
              </span>
              <span className="text-zinc-500 text-[9px]">
                CLICK ANY FEED TO PROMOTE TO MASTER FOCUS
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-x-auto flex items-center gap-2 pt-1.5">
              {allStreams.map((stream, idx) => {
                const isCurrentFocus = stream.id === focusedStreamId;
                const isSecondary = secondaryStreamIds.includes(stream.id);
                return (
                  <button
                    key={stream.id || idx}
                    type="button"
                    onClick={() => promoteToFocus(stream.id)}
                    className={`relative flex-none w-44 h-full rounded overflow-hidden border text-left transition-all duration-200 group ${
                      isCurrentFocus
                        ? 'border-red-500 ring-1 ring-red-500/50 bg-red-950/30'
                        : isSecondary
                        ? 'border-amber-600/70 bg-zinc-900/60 hover:border-red-500'
                        : 'border-zinc-800 bg-zinc-950/80 hover:border-zinc-500'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={stream.thumbnailUrl}
                      alt={stream.title}
                      className="w-full h-full object-cover opacity-60 group-hover:opacity-90 transition-opacity"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${stream.id}/hqdefault.jpg`;
                      }}
                    />

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent p-1.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[8px] font-bold px-1 py-0.2 rounded uppercase ${
                            isCurrentFocus
                              ? 'bg-red-600 text-white'
                              : isSecondary
                              ? 'bg-amber-600 text-black font-extrabold'
                              : 'bg-black/70 text-zinc-300'
                          }`}
                        >
                          {isCurrentFocus ? 'FOCUS' : isSecondary ? 'SUB' : `FEED ${idx + 1}`}
                        </span>
                        <span className="text-[8px] text-zinc-400 bg-black/60 px-1 rounded">
                          {stream.viewers.toLocaleString()}
                        </span>
                      </div>

                      <div>
                        <p className="text-[9px] font-medium text-zinc-100 truncate">
                          {stream.title}
                        </p>
                        <p className="text-[8px] text-zinc-400 truncate uppercase">
                          {stream.channelTitle}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
