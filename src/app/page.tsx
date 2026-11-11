'use client';

import React, { useEffect, useState, useTransition, useCallback } from 'react';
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
  Plus,
  LayoutGrid,
  MonitorPlay,
  Tv,
  X,
  Keyboard,
} from 'lucide-react';
import { useMultiviewStore, LayoutMode } from '@/store/useMultiviewStore';
import { TacticalPlayer } from '@/components/TacticalPlayer';
import { CategoryId, LiveStream, PlatformFilter, StreamPlatform } from '@/types/stream';

interface CategoryItem {
  id: CategoryId;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CATEGORIES: CategoryItem[] = [
  { id: 'world', label: 'WORLD INTEL', sublabel: 'France 24 & Global Webcams', icon: Globe },
  { id: 'conflict', label: 'CONFLICT // DEFENSE', sublabel: 'Crises, Sécurité & Géopolitique', icon: ShieldAlert },
  { id: 'tech', label: 'TECH // CYBER', sublabel: 'Lofi Girl, Code & Synthwave', icon: Cpu },
  { id: 'gaming', label: 'GAMING // ESPORTS', sublabel: 'OTP LoL, Solary, Gotaga & Sims', icon: Gamepad2 },
  { id: 'space', label: 'SPACE // ORBITAL', sublabel: 'Starbase SpaceX & NASA TV', icon: Rocket },
];

export default function BabylonMultiviewPage() {
  const {
    activeCategory,
    activePlatform,
    allStreams,
    focusedStreamId,
    secondaryStreamIds,
    tapeStreamIds,
    isLoading,
    error,
    volume,
    isMuted,
    layoutMode,
    setCategory,
    setPlatform,
    setStreams,
    promoteToFocus,
    toggleMute,
    setVolume,
    setLayoutMode,
    addCustomStream,
    setLoading,
    setError,
  } = useMultiviewStore();

  const [, startTransition] = useTransition();
  const [currentTime, setCurrentTime] = useState<string>('');
  const [sourceType, setSourceType] = useState<string>('INIT');

  // Custom Stream Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [customInputUrl, setCustomInputUrl] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customChannel, setCustomChannel] = useState('');
  const [customPlatform, setCustomPlatform] = useState<StreamPlatform>('youtube');
  const [customError, setCustomError] = useState('');

  // Keyboard shortcut hints modal
  const [isHelpOpen, setIsHelpOpen] = useState(false);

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

  // Fetch streams when active category or platform changes
  useEffect(() => {
    let isCancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/streams?category=${activeCategory}&platform=${activePlatform}`);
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
          const msg = err instanceof Error ? err.message : 'Échec de connexion réseau';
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
  }, [activeCategory, activePlatform, setError, setLoading, setStreams]);

  const handleManualRefresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/streams?category=${activeCategory}&platform=${activePlatform}`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const data = await res.json();
      setSourceType(data.source || 'LIVE');
      if (Array.isArray(data.streams)) {
        setStreams(data.streams);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Échec de connexion réseau';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [activeCategory, activePlatform, setError, setLoading, setStreams]);

  // Resolve stream objects
  const focusedStream = allStreams.find((s) => s.id === focusedStreamId) || allStreams[0];
  const secondaryStreams: LiveStream[] = secondaryStreamIds
    .map((id) => allStreams.find((s) => s.id === id))
    .filter((s): s is LiveStream => Boolean(s));
  const tapeStreams: LiveStream[] = tapeStreamIds
    .map((id) => allStreams.find((s) => s.id === id))
    .filter((s): s is LiveStream => Boolean(s));

  // Tactical Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === '1' && secondaryStreams[0]) {
        promoteToFocus(secondaryStreams[0].id);
      } else if (e.key === '2' && secondaryStreams[1]) {
        promoteToFocus(secondaryStreams[1].id);
      } else if (e.key === '3' && secondaryStreams[2]) {
        promoteToFocus(secondaryStreams[2].id);
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key.toLowerCase() === 'r') {
        handleManualRefresh();
      } else if (e.key.toLowerCase() === 'l') {
        const modes: LayoutMode[] = ['asymmetric', 'quad', 'hero'];
        const nextIdx = (modes.indexOf(layoutMode) + 1) % modes.length;
        setLayoutMode(modes[nextIdx]);
      } else if (e.key === '?') {
        setIsHelpOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [secondaryStreams, promoteToFocus, toggleMute, handleManualRefresh, layoutMode, setLayoutMode]);

  // Extract ID from input and detect platform
  const parseTargetInput = (input: string): { id: string; platform: StreamPlatform } | null => {
    const cleaned = input.trim();
    if (!cleaned) return null;

    // Check Twitch URL
    const twitchMatch = cleaned.match(/(?:twitch\.tv\/)([a-zA-Z0-9_]{3,25})/i);
    if (twitchMatch) {
      return { id: twitchMatch[1].toLowerCase(), platform: 'twitch' };
    }

    // Check YouTube URL or 11-char ID
    const ytMatch = cleaned.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
    if (ytMatch) {
      return { id: ytMatch[1], platform: 'youtube' };
    }

    if (/^[a-zA-Z0-9_-]{11}$/.test(cleaned)) {
      return { id: cleaned, platform: 'youtube' };
    }

    // Raw Twitch channel name if selected
    if (/^[a-zA-Z0-9_]{3,25}$/.test(cleaned) && customPlatform === 'twitch') {
      return { id: cleaned.toLowerCase(), platform: 'twitch' };
    }

    return null;
  };

  const handleAddCustomStream = (e: React.FormEvent) => {
    e.preventDefault();
    const result = parseTargetInput(customInputUrl);
    if (!result) {
      setCustomError('Veuillez entrer une URL valide (YouTube ou Twitch) ou un identifiant de chaîne.');
      return;
    }

    const newStream: LiveStream = {
      id: result.id,
      title: customTitle.trim() || `Flux Cible [${result.id}]`,
      channelTitle: customChannel.trim() || (result.platform === 'twitch' ? `Twitch / ${result.id}` : 'YouTube Target'),
      viewers: Math.floor(Math.random() * 5000) + 1000,
      thumbnailUrl:
        result.platform === 'twitch'
          ? `https://static-cdn.jtvnw.net/previews-ttv/live_user_${result.id}-640x360.jpg`
          : `https://img.youtube.com/vi/${result.id}/hqdefault.jpg`,
      category: activeCategory,
      platform: result.platform,
    };

    addCustomStream(newStream);
    setCustomInputUrl('');
    setCustomTitle('');
    setCustomChannel('');
    setCustomError('');
    setIsAddModalOpen(false);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#0a0a0c] text-zinc-200 select-none font-mono relative">
      {/* 1. TOP TACTICAL TICKER BAR (Bande défilante rouge bordeaux/chrome) */}
      <header className="flex-none bg-gradient-to-r from-[#1f090d] via-[#120a10] to-[#0c0d14] border-b border-red-950/80 px-3 py-1 flex items-center justify-between text-[11px] z-30">
        <div className="flex items-center gap-3 overflow-hidden flex-1 mr-4">
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-red-900/60 border border-red-600/80 text-red-200 font-bold uppercase tracking-widest text-[10px] shrink-0">
            <span className="inline-block w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
            INTEL // TICKER
          </div>
          <div className="overflow-hidden relative whitespace-nowrap flex-1 mask-linear">
            <div className="animate-ticker text-zinc-300 text-[10px] tracking-wide inline-flex gap-8">
              <span>[RECON TACTIQUE] FRANCE 24 &bull; OTP LOL &bull; STARBASE &bull; LOFI GIRL ACTIVE</span>
              <span>•</span>
              <span>GEO-GRID: NOMINAL // YOUTUBE &amp; TWITCH DUAL STREAMING ENGINE</span>
              <span>•</span>
              {allStreams.map((s, idx) => (
                <span key={s.id || idx} className="text-zinc-300">
                  <span className={s.platform === 'twitch' ? 'text-purple-400 font-semibold' : 'text-red-400 font-semibold'}>
                    [{s.platform === 'twitch' ? 'TWITCH' : 'YT'}] FEED-0{idx + 1}:
                  </span>{' '}
                  <span className="text-zinc-100">{s.channelTitle}</span> - {s.title.substring(0, 45)}...
                </span>
              ))}
              <span>•</span>
              <span>[BABYLON MULTILIVE] MATRIX OPERATIONAL // ZERO LOSS</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 text-[10px]">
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
                  MIL-OSD v4.3
                </span>
              </h1>
              <p className="text-[10px] text-zinc-500 tracking-wider">
                SURVEILLANCE VIDÉO TACTIQUE &bull; YOUTUBE LIVE &amp; TWITCH
              </p>
            </div>
          </div>
        </div>

        {/* Tactical Platform Switcher, Layout & Quick Controls */}
        <div className="flex items-center gap-3 text-xs">
          {/* PLATFORM SWITCHER (YouTube / Twitch / All) */}
          <div className="flex items-center bg-black/80 border border-zinc-800 rounded p-0.5">
            {(['all', 'youtube', 'twitch'] as PlatformFilter[]).map((p) => {
              const isActive = activePlatform === p;
              const label = p === 'all' ? 'TOUS' : p === 'youtube' ? 'YOUTUBE' : 'TWITCH';
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                    isActive
                      ? p === 'twitch'
                        ? 'bg-purple-900/80 text-purple-200 border border-purple-500/70 shadow-[0_0_10px_rgba(168,85,247,0.3)]'
                        : p === 'youtube'
                        ? 'bg-red-950/80 text-red-300 border border-red-600/70 shadow-[0_0_10px_rgba(220,38,38,0.3)]'
                        : 'bg-zinc-800 text-zinc-100 border border-zinc-600'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Layout Mode Selector */}
          <div className="flex items-center bg-black/80 border border-zinc-800 rounded p-0.5">
            <button
              type="button"
              onClick={() => setLayoutMode('asymmetric')}
              className={`px-2 py-1 rounded text-[10px] font-semibold flex items-center gap-1 transition-all ${
                layoutMode === 'asymmetric'
                  ? 'bg-red-950/80 text-red-400 border border-red-700/60'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Mosaïque Asymétrique 1+3"
            >
              <LayoutGrid className="w-3 h-3" />
              <span>1+3 MOSAIC</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('quad')}
              className={`px-2 py-1 rounded text-[10px] font-semibold flex items-center gap-1 transition-all ${
                layoutMode === 'quad'
                  ? 'bg-red-950/80 text-red-400 border border-red-700/60'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Grille Quad 2x2"
            >
              <Tv className="w-3 h-3" />
              <span>QUAD 2x2</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('hero')}
              className={`px-2 py-1 rounded text-[10px] font-semibold flex items-center gap-1 transition-all ${
                layoutMode === 'hero'
                  ? 'bg-red-950/80 text-red-400 border border-red-700/60'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Focus Hero Agrandie"
            >
              <MonitorPlay className="w-3 h-3" />
              <span>FULL HERO</span>
            </button>
          </div>

          {/* Add Custom Feed Button */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1 bg-red-950/60 hover:bg-red-900/70 border border-red-600/70 text-red-400 px-2.5 py-1 rounded text-[11px] font-semibold transition-all"
            title="Ajouter un live YouTube ou Twitch personnalisé"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ ADD TARGET</span>
          </button>

          {/* Master Audio Controls */}
          <div className="flex items-center gap-2 bg-black/80 border border-zinc-800 px-2.5 py-1 rounded">
            <button
              type="button"
              onClick={toggleMute}
              className="flex items-center gap-1 text-zinc-300 hover:text-red-400 transition-colors"
              title={isMuted ? 'Rétablir le son (Touche M)' : 'Couper le son (Touche M)'}
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-red-500" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-green-400" />
              )}
              <span className="text-[10px] font-semibold">
                {isMuted ? 'MUTED' : `${volume}%`}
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
              className="w-14 h-1 accent-red-600 bg-zinc-800 rounded cursor-pointer"
            />
          </div>

          {/* Refresh button */}
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isLoading}
            className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-red-600/60 px-2.5 py-1 rounded text-zinc-200 transition-all text-[11px] font-semibold disabled:opacity-50"
            title="Actualiser les flux (Touche R)"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-red-500' : 'text-zinc-400'}`} />
            <span>{isLoading ? 'SYNC...' : 'REFRESH'}</span>
          </button>

          {/* Hotkeys Quick Help Button */}
          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            className="bg-black/80 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 p-1 rounded"
            title="Raccourcis clavier"
          >
            <Keyboard className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE (SIDEBAR + OBSERVATION MOSAIC) */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT SIDEBAR: ARBORESCENT CATEGORY NAVIGATION */}
        <aside className="w-56 flex-none bg-[#0c0c10] border-r border-zinc-800/90 flex flex-col justify-between overflow-y-auto p-2.5 z-20">
          <div className="space-y-4">
            <div className="px-2 pt-1 pb-0">
              <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-red-500" /> SECTEURS D&apos;OBSERVATION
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
                <span className="text-zinc-200 font-bold uppercase">{layoutMode}</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>PLATEFORME</span>
                <span className="text-amber-400 font-bold uppercase">{activePlatform}</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>ZONE ACTIVE</span>
                <span className="text-green-400 font-bold">FRANCE / GLOBAL</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>AFFICHAGE</span>
                <span className="text-cyan-400 font-bold">CRISP CLEAR</span>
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
              <span>ALERT // ANOMALIE D&apos;INGESTION: {error} (REPLI SUR LA MATRICE LOCALE)</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-red-400 hover:text-white font-bold"
              >
                DISMISS
              </button>
            </div>
          )}

          {/* DYNAMIC LAYOUT CONTAINER */}
          {layoutMode === 'asymmetric' && (
            /* 1+3 ASYMMETRIC GRID: 1 COL SECONDARIES (3 STACKED), 2 COLS HERO FOCUS */
            <div className="flex-1 min-h-0 grid grid-cols-3 gap-2">
              {/* Secondary Stack (col-span-1) */}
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
                        keyHint={`${idx + 1}`}
                        platform={stream.platform}
                      />
                    </div>
                  ))
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-zinc-800 text-zinc-600 text-xs">
                    <Activity className="w-6 h-6 mb-2 animate-pulse text-zinc-700" />
                    <span>SYNCHRONISATION DES MONITEURS...</span>
                  </div>
                )}
              </section>

              {/* Hero Viewport (col-span-2) */}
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
                    platform={focusedStream.platform}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center border border-zinc-800 bg-zinc-950/40 text-zinc-500 text-xs">
                    <Radio className="w-8 h-8 mb-2 animate-ping text-red-600" />
                    <p className="font-bold text-zinc-300">RECHERCHE D&apos;UN TRANSPONDEUR EN DIRECT...</p>
                  </div>
                )}
              </section>
            </div>
          )}

          {layoutMode === 'quad' && (
            /* QUAD 2x2 GRID */
            <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-2">
              {focusedStream && (
                <div className="w-full h-full min-h-0">
                  <TacticalPlayer
                    key={focusedStream.id}
                    videoId={focusedStream.id}
                    isFocus={true}
                    title={focusedStream.title}
                    channel={focusedStream.channelTitle}
                    viewers={focusedStream.viewers}
                    badge="QUAD 01 // FOCUS"
                    platform={focusedStream.platform}
                  />
                </div>
              )}
              {secondaryStreams.slice(0, 3).map((stream, idx) => (
                <div key={stream.id} className="w-full h-full min-h-0">
                  <TacticalPlayer
                    videoId={stream.id}
                    isFocus={false}
                    onPromote={() => promoteToFocus(stream.id)}
                    title={stream.title}
                    channel={stream.channelTitle}
                    viewers={stream.viewers}
                    badge={`QUAD 0${idx + 2}`}
                    keyHint={`${idx + 1}`}
                    platform={stream.platform}
                  />
                </div>
              ))}
            </div>
          )}

          {layoutMode === 'hero' && (
            /* FULL HERO VIEWPORT WITH COMPACT SECONDARY SIDE-STRIP */
            <div className="flex-1 min-h-0 flex gap-2">
              <section className="flex-1 h-full min-h-0">
                {focusedStream ? (
                  <TacticalPlayer
                    key={focusedStream.id}
                    videoId={focusedStream.id}
                    isFocus={true}
                    title={focusedStream.title}
                    channel={focusedStream.channelTitle}
                    viewers={focusedStream.viewers}
                    badge="HERO FOCUS // MAXIMIZED"
                    platform={focusedStream.platform}
                  />
                ) : null}
              </section>
              <section className="w-48 flex-none flex flex-col gap-2 min-h-0">
                {secondaryStreams.slice(0, 3).map((stream, idx) => (
                  <div key={stream.id} className="flex-1 min-h-0">
                    <TacticalPlayer
                      videoId={stream.id}
                      isFocus={false}
                      onPromote={() => promoteToFocus(stream.id)}
                      title={stream.title}
                      channel={stream.channelTitle}
                      viewers={stream.viewers}
                      badge={`SUB ${idx + 1}`}
                      keyHint={`${idx + 1}`}
                      platform={stream.platform}
                    />
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* 4. BOTTOM FILMSTRIP (Bandeau inférieur défilant des flux découverts) */}
          <div className="flex-none h-28 bg-[#0c0c10] border border-zinc-800/90 rounded p-1.5 flex flex-col z-20">
            <div className="flex-none flex items-center justify-between pb-1 px-1 border-b border-zinc-800/60 text-[10px]">
              <span className="text-zinc-400 font-semibold tracking-wider flex items-center gap-1.5 uppercase">
                <Sliders className="w-3 h-3 text-red-500" /> FILMSTRIP // FLUX DISPONIBLES ({allStreams.length} TOTAL &bull; {tapeStreams.length} EN ATTENTE)
              </span>
              <span className="text-zinc-500 text-[9px]">
                CLIQUEZ SUR UN FLUX POUR LE PROMETTRE EN FOCUS &bull; TOUCHES [1-3] POUR ÉCHANGER
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-x-auto flex items-center gap-2 pt-1.5">
              {allStreams.map((stream, idx) => {
                const isCurrentFocus = stream.id === focusedStreamId;
                const isSecondary = secondaryStreamIds.includes(stream.id);
                const isTwitch = stream.platform === 'twitch';
                return (
                  <button
                    key={stream.id || idx}
                    type="button"
                    onClick={() => promoteToFocus(stream.id)}
                    className={`relative flex-none w-44 h-full rounded overflow-hidden border text-left transition-all duration-200 group ${
                      isCurrentFocus
                        ? isTwitch
                          ? 'border-purple-500 ring-1 ring-purple-500/50 bg-purple-950/30'
                          : 'border-red-500 ring-1 ring-red-500/50 bg-red-950/30'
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
                        (e.target as HTMLImageElement).src =
                          stream.platform === 'twitch'
                            ? `https://static-cdn.jtvnw.net/previews-ttv/live_user_${stream.id}-640x360.jpg`
                            : `https://img.youtube.com/vi/${stream.id}/hqdefault.jpg`;
                      }}
                    />

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent p-1.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <span
                            className={`text-[7px] font-extrabold px-1 rounded uppercase ${
                              isTwitch ? 'bg-purple-900 text-purple-200' : 'bg-red-900 text-red-200'
                            }`}
                          >
                            {isTwitch ? 'TW' : 'YT'}
                          </span>
                          <span
                            className={`text-[8px] font-bold px-1 py-0.2 rounded uppercase ${
                              isCurrentFocus
                                ? isTwitch
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-red-600 text-white'
                                : isSecondary
                                ? 'bg-amber-600 text-black font-extrabold'
                                : 'bg-black/70 text-zinc-300'
                            }`}
                          >
                            {isCurrentFocus ? 'FOCUS' : isSecondary ? 'SUB' : `FEED ${idx + 1}`}
                          </span>
                        </div>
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

      {/* MODAL: ADD CUSTOM TARGET (YouTube or Twitch) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101015] border border-red-600/80 rounded max-w-md w-full p-4 shadow-[0_0_40px_rgba(220,38,38,0.3)] font-mono space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div className="flex items-center gap-2 text-red-500 font-bold text-sm">
                <Plus className="w-4 h-4" />
                <span>INJECTER UN FLUX (YOUTUBE OU TWITCH)</span>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-zinc-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomStream} className="space-y-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1 font-semibold uppercase text-[10px]">
                  Plateforme cible
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomPlatform('youtube')}
                    className={`flex-1 py-1 rounded text-xs font-bold border transition-colors ${
                      customPlatform === 'youtube'
                        ? 'bg-red-950 border-red-600 text-red-400'
                        : 'bg-black border-zinc-800 text-zinc-400'
                    }`}
                  >
                    YOUTUBE
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomPlatform('twitch')}
                    className={`flex-1 py-1 rounded text-xs font-bold border transition-colors ${
                      customPlatform === 'twitch'
                        ? 'bg-purple-950 border-purple-600 text-purple-400'
                        : 'bg-black border-zinc-800 text-zinc-400'
                    }`}
                  >
                    TWITCH
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-semibold uppercase text-[10px]">
                  {customPlatform === 'twitch'
                    ? 'Nom de la chaîne Twitch ou URL'
                    : 'URL YouTube Live ou identifiant vidéo'}{' '}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    customPlatform === 'twitch'
                      ? 'ex: otplol_ ou https://twitch.tv/otplol_'
                      : 'ex: https://youtube.com/watch?v=... ou identifiant'
                  }
                  value={customInputUrl}
                  onChange={(e) => setCustomInputUrl(e.target.value)}
                  className="w-full bg-black border border-zinc-700 focus:border-red-500 px-3 py-1.5 rounded text-zinc-100 outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-semibold uppercase text-[10px]">
                  Titre personnalisé (Optionnel)
                </label>
                <input
                  type="text"
                  placeholder="ex: Surveillance Directe"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full bg-black border border-zinc-700 focus:border-red-500 px-3 py-1.5 rounded text-zinc-100 outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-semibold uppercase text-[10px]">
                  Nom de la chaîne / Station (Optionnel)
                </label>
                <input
                  type="text"
                  placeholder="ex: Chaîne Tactique"
                  value={customChannel}
                  onChange={(e) => setCustomChannel(e.target.value)}
                  className="w-full bg-black border border-zinc-700 focus:border-red-500 px-3 py-1.5 rounded text-zinc-100 outline-none font-mono"
                />
              </div>

              {customError && (
                <p className="text-red-500 text-[11px] font-semibold">{customError}</p>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold"
                >
                  ANNULER
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  DÉPLOYER LA CIBLE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: KEYBOARD SHORTCUTS REFERENCE */}
      {isHelpOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101015] border border-zinc-700 rounded max-w-sm w-full p-4 font-mono space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <span className="text-sm font-bold text-red-500 flex items-center gap-1.5">
                <Keyboard className="w-4 h-4" /> RACCOURCIS CLAVIER TACTIQUES
              </span>
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="text-zinc-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-zinc-300">
              <div className="flex items-center justify-between py-1 border-b border-zinc-900">
                <span>Promouvoir Moniteur 01 en Focus</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold">1</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-900">
                <span>Promouvoir Moniteur 02 en Focus</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold">2</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-900">
                <span>Promouvoir Moniteur 03 en Focus</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold">3</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-900">
                <span>Couper / Rétablir le Son Master</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold">M</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-900">
                <span>Actualiser les Flux en Direct</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold">R</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-900">
                <span>Changer la Disposition (1+3 / Quad / Hero)</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold">L</kbd>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsHelpOpen(false)}
              className="w-full mt-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded"
            >
              FERMER
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
