'use client';

import React, { useEffect, useState, useTransition, useCallback, useRef } from 'react';
import {
  Globe,
  ShieldAlert,
  TrendingUp,
  Cpu,
  Rocket,
  Film,
  Gamepad2,
  Music,
  Trophy,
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
  Timer,
  Search,
  Pause,
  SkipForward,
  Star,
  History,
  Maximize,
  Headphones,
} from 'lucide-react';
import { useMultiviewStore, LayoutMode } from '@/store/useMultiviewStore';
import { StreamPlayer } from '@/components/StreamPlayer';
import { CategoryId, LiveStream, PlatformFilter, StreamPlatform, CountryFilter } from '@/types/stream';
import { translations, Language } from '@/i18n/translations';

const CATEGORY_ICONS: Record<CategoryId, React.ComponentType<{ className?: string }>> = {
  world: Globe,
  conflict: ShieldAlert,
  economy: TrendingUp,
  tech: Cpu,
  space: Rocket,
  culture: Film,
  gaming: Gamepad2,
  music: Music,
  sports: Trophy,
};

const CATEGORY_IDS: CategoryId[] = [
  'world',
  'conflict',
  'economy',
  'tech',
  'space',
  'culture',
  'gaming',
  'music',
  'sports',
];

const COUNTRY_FLAGS: Record<CountryFilter, string> = {
  ALL: '🌍',
  FR: '🇫🇷',
  IL: '🇮🇱',
  US: '🇺🇸',
  UK: '🇬🇧',
  DE: '🇩🇪',
  JP: '🌏',
  QA: '🇶🇦',
  IN: '🇮🇳',
  GLOBAL: '🌐',
};

const COUNTRY_IDS: CountryFilter[] = ['ALL', 'FR', 'IL', 'US', 'UK', 'DE', 'JP', 'QA', 'IN'];

const REFRESH_INTERVAL_SECONDS = 300; // 5 minutes

export default function MultiviewPage() {
  const {
    language,
    activeCategory,
    activePlatform,
    activeCountry,
    allStreams,
    focusedStreamId,
    secondaryStreamIds,
    bookmarkedIds,
    watchHistory,
    audioHoverPreview,
    isLoading,
    error,
    volume,
    isMuted,
    layoutMode,
    setLanguage,
    setCategory,
    setPlatform,
    setCountry,
    setStreams,
    promoteToFocus,
    advanceToNextStream,
    removeUnavailableStream,
    setVerifiedStreamIds,
    setBlockedStreamIds,
    setBookmarks,
    clearHistory,
    toggleAudioHoverPreview,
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

  // Auto-refresh countdown (5 minutes / 300 seconds) & Sync Pause
  const [secondsUntilSync, setSecondsUntilSync] = useState<number>(REFRESH_INTERVAL_SECONDS);
  const [isAutoSyncPaused, setIsAutoSyncPaused] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Auto-advance & Marquee states
  const [isAutoAdvanceEnabled, setIsAutoAdvanceEnabled] = useState<boolean>(true);
  const [autoAdvanceNotice, setAutoAdvanceNotice] = useState<string | null>(null);
  const [isFilmstripMarquee, setIsFilmstripMarquee] = useState<boolean>(true);

  // Marquee constant speed controls (in pixels per second)
  const TICKER_SPEED_PX_PER_SEC = 45; // Vitesse constante et lisible pour le texte en haut (45 px/s)
  const FILMSTRIP_SPEED_PX_PER_SEC = 32; // Vitesse constante et fluide pour les miniatures en bas (32 px/s)
  const tickerRef = useRef<HTMLDivElement>(null);
  const filmstripRef = useRef<HTMLDivElement>(null);

  // Calcul dynamique de la durée pour garantir une vitesse de défilement strictement constante du texte
  useEffect(() => {
    const updateTickerSpeed = () => {
      if (tickerRef.current) {
        const totalWidth = tickerRef.current.scrollWidth;
        const distance = totalWidth / 2;
        const duration = Math.max(15, Math.round(distance / TICKER_SPEED_PX_PER_SEC));
        tickerRef.current.style.setProperty('--ticker-duration', `${duration}s`);
      }
    };

    updateTickerSpeed();
    const observer = new ResizeObserver(updateTickerSpeed);
    if (tickerRef.current) observer.observe(tickerRef.current);
    return () => observer.disconnect();
  }, [allStreams]);

  // Zen & Favorites & History State
  const [isZenMode, setIsZenMode] = useState<boolean>(false);
  const [isFavoritesOnly, setIsFavoritesOnly] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);

  // Custom Stream Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [customInputUrl, setCustomInputUrl] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customChannel, setCustomChannel] = useState('');
  const [customPlatform, setCustomPlatform] = useState<StreamPlatform>('youtube');
  const [customError, setCustomError] = useState('');

  // Keyboard shortcut hints modal
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // Active translations
  const t = translations[language] || translations.fr;

  // Browser language auto-detection on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem('multiview_lang') as Language | null;
      if (stored === 'fr' || stored === 'en') {
        setLanguage(stored);
      } else {
        const browserLang = (navigator.language || (navigator.languages && navigator.languages[0]) || '').toLowerCase();
        if (browserLang.startsWith('en')) {
          setLanguage('en');
        } else {
          setLanguage('fr');
        }
      }
    }
  }, [setLanguage]);

  // Load Bookmarks from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = window.localStorage.getItem('multilive_bookmarks');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setBookmarks(parsed);
          }
        }
      } catch {
        // Ignore storage parsing errors
      }
    }
  }, [setBookmarks]);

  // Load Verified & Blocked lists from localStorage on mount (once)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedVerified = window.localStorage.getItem('multiview_verified_ids');
        if (storedVerified) {
          const parsed = JSON.parse(storedVerified);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setVerifiedStreamIds(parsed);
          }
        }
        // Clean up any stale blocked IDs from previous sessions so working videos are never skipped
        window.localStorage.removeItem('multiview_blocked_ids');
        setBlockedStreamIds([]);
      } catch {
        // Ignore storage read errors
      }
    }
  }, [setVerifiedStreamIds, setBlockedStreamIds]);

  // Real-time UTC clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch streams function
  const fetchCategoryStreams = useCallback(async () => {
    setTimeout(() => {
      setLoading(true);
      setError(null);
    }, 0);
    try {
      const res = await fetch(
        `/api/streams?category=${activeCategory}&platform=${activePlatform}&country=${activeCountry}`
      );
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const data = await res.json();
      setSourceType(data.source || 'LIVE');
      if (Array.isArray(data.streams)) {
        setStreams(data.streams);
      }
      setSecondsUntilSync(REFRESH_INTERVAL_SECONDS);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sync failure';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [activeCategory, activePlatform, activeCountry, setError, setLoading, setStreams]);

  // Initial fetch and fetch on category/platform/country change
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCategoryStreams();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchCategoryStreams]);

  // Clean 1-second countdown loop
  useEffect(() => {
    if (isAutoSyncPaused) return;

    const interval = setInterval(() => {
      setSecondsUntilSync((prev) => {
        if (prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isAutoSyncPaused]);

  // Trigger refresh when countdown reaches 0
  useEffect(() => {
    if (secondsUntilSync === 0 && !isAutoSyncPaused) {
      const timer = setTimeout(() => {
        fetchCategoryStreams();
        setSecondsUntilSync(REFRESH_INTERVAL_SECONDS);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [secondsUntilSync, isAutoSyncPaused, fetchCategoryStreams]);

  // Format countdown mm:ss
  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Resolve stream objects
  const focusedStream = allStreams.find((s) => s.id === focusedStreamId) || allStreams[0];
  const secondaryStreams: LiveStream[] = secondaryStreamIds
    .map((id) => allStreams.find((s) => s.id === id))
    .filter((s): s is LiveStream => Boolean(s));

  // Auto-advance logic: when focused stream ends, advance conveyor belt to next stream
  const handleFocusEnded = useCallback(() => {
    if (!isAutoAdvanceEnabled) return;
    const nextStream = advanceToNextStream();
    if (nextStream) {
      setAutoAdvanceNotice(t.notifications.autoNextNotice(nextStream.title.substring(0, 42)));
      setTimeout(() => setAutoAdvanceNotice(null), 4500);
    }
  }, [isAutoAdvanceEnabled, advanceToNextStream, t]);

  // Manual Skip to next stream
  const handleManualSkip = useCallback(() => {
    const nextStream = advanceToNextStream();
    if (nextStream) {
      setAutoAdvanceNotice(t.notifications.manualSkipNotice(nextStream.title.substring(0, 42)));
      setTimeout(() => setAutoAdvanceNotice(null), 3500);
    }
  }, [advanceToNextStream, t]);

  // Filter filmstrip streams by search term, country, and favorites
  const filteredStreams = allStreams.filter((s) => {
    if (isFavoritesOnly && !bookmarkedIds.includes(s.id)) return false;
    const matchesCountry = activeCountry === 'ALL' || s.country === activeCountry;
    if (!matchesCountry) return false;
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      s.title.toLowerCase().includes(term) ||
      s.channelTitle.toLowerCase().includes(term) ||
      s.category.toLowerCase().includes(term) ||
      s.id.toLowerCase().includes(term)
    );
  });

  // Calcul dynamique de la durée pour garantir une vitesse de défilement strictement constante des miniatures
  useEffect(() => {
    const updateFilmstripSpeed = () => {
      if (filmstripRef.current) {
        const totalWidth = filmstripRef.current.scrollWidth;
        const distance = totalWidth / 2;
        const duration = Math.max(15, Math.round(distance / FILMSTRIP_SPEED_PX_PER_SEC));
        filmstripRef.current.style.setProperty('--filmstrip-duration', `${duration}s`);
      }
    };

    updateFilmstripSpeed();
    const observer = new ResizeObserver(updateFilmstripSpeed);
    if (filmstripRef.current) observer.observe(filmstripRef.current);
    return () => observer.disconnect();
  }, [filteredStreams, isFilmstripMarquee]);

  // Keyboard Shortcuts: Full AZERTY & QWERTY compatibility + Generic Navigation Keys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // 1. Promote secondary monitors to focus
      if ((e.code === 'Digit1' || e.key === '1' || e.key === '&') && secondaryStreams[0]) {
        e.preventDefault();
        promoteToFocus(secondaryStreams[0].id);
      } else if ((e.code === 'Digit2' || e.key === '2' || e.key === 'é') && secondaryStreams[1]) {
        e.preventDefault();
        promoteToFocus(secondaryStreams[1].id);
      } else if ((e.code === 'Digit3' || e.key === '3' || e.key === '"') && secondaryStreams[2]) {
        e.preventDefault();
        promoteToFocus(secondaryStreams[2].id);
      }
      // 2. Next Video: ArrowRight or Space or K
      else if (e.key === 'ArrowRight' || e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleManualSkip();
      }
      // 3. Cycle secondary monitors: Tab or ArrowDown / ArrowUp
      else if (e.key === 'Tab' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (secondaryStreams.length > 0) {
          promoteToFocus(secondaryStreams[0].id);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (secondaryStreams.length > 1) {
          promoteToFocus(secondaryStreams[secondaryStreams.length - 1].id);
        }
      }
      // 4. Mute / Unmute
      else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      }
      // 5. Force Refresh
      else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        fetchCategoryStreams();
      }
      // 6. Pause / Resume Auto-sync
      else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setIsAutoSyncPaused((prev) => !prev);
      }
      // 7. Toggle Auto-advance
      else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setIsAutoAdvanceEnabled((prev) => !prev);
      }
      // 8. Zen / Theater Mode
      else if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        setIsZenMode((prev) => !prev);
      }
      // 9. History Modal
      else if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setIsHistoryOpen((prev) => !prev);
      }
      // 10. Filmstrip Marquee Toggle
      else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        setIsFilmstripMarquee((prev) => !prev);
      }
      // 11. Layout Mode Switcher
      else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        const modes: LayoutMode[] = ['asymmetric', 'quad', 'hero'];
        const nextIdx = (modes.indexOf(layoutMode) + 1) % modes.length;
        setLayoutMode(modes[nextIdx]);
      }
      // 12. Quick Help
      else if (e.key === '?' || e.key === 'F1') {
        e.preventDefault();
        setIsHelpOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    secondaryStreams,
    promoteToFocus,
    toggleMute,
    fetchCategoryStreams,
    layoutMode,
    setLayoutMode,
    isAutoSyncPaused,
    isAutoAdvanceEnabled,
    isFilmstripMarquee,
    handleManualSkip,
  ]);

  // Extract ID from input and detect platform (YouTube & Twitch)
  const parseTargetInput = (
    input: string
  ): { id: string; platform: StreamPlatform } | null => {
    const cleaned = input.trim();
    if (!cleaned) return null;

    // Check Twitch URL
    const twitchMatch = cleaned.match(/(?:twitch\.tv\/)([a-zA-Z0-9_]{3,25})/i);
    if (twitchMatch) {
      return { id: twitchMatch[1].toLowerCase(), platform: 'twitch' };
    }

    // Check YouTube URL or 11-char ID
    const ytMatch = cleaned.match(
      /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i
    );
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
      setCustomError(t.modals.add.invalidUrl);
      return;
    }

    const newStream: LiveStream = {
      id: result.id,
      title: customTitle.trim() || `Feed [${result.id}]`,
      channelTitle:
        customChannel.trim() ||
        (result.platform === 'twitch'
          ? `Twitch / ${result.id}`
          : 'Live Desk'),
      viewers: Math.floor(Math.random() * 5000) + 1200,
      thumbnailUrl:
        result.platform === 'twitch'
          ? `https://static-cdn.jtvnw.net/previews-ttv/live_user_${result.id}-640x360.jpg`
          : `https://img.youtube.com/vi/${result.id}/hqdefault.jpg`,
      category: activeCategory,
      platform: result.platform,
      publishedAt: language === 'en' ? 'Recently' : 'Récemment',
      isLive: result.platform === 'twitch',
    };

    addCustomStream(newStream);
    setCustomInputUrl('');
    setCustomTitle('');
    setCustomChannel('');
    setCustomError('');
    setIsAddModalOpen(false);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#0a0a0c] text-zinc-100 select-none relative font-sans">
      {/* 1. TOP TICKER BAR */}
      {!isZenMode && (
        <header className="flex-none bg-gradient-to-r from-[#1f090d] via-[#120a10] to-[#0c0d14] border-b border-red-950/80 px-3 py-1 flex items-center justify-between text-xs z-30">
          <div className="flex items-center gap-2.5 overflow-hidden flex-1 mr-4">
            <div className="flex items-center gap-1.5 px-2 py-0.5 bg-red-900/70 border border-red-600 text-red-100 font-bold uppercase tracking-wider text-[10px] shrink-0 rounded">
              <span className="inline-block w-2 h-2 bg-red-500 rounded-full animate-ping" />
              {t.tickerTag}
            </div>
            <div className="overflow-hidden relative whitespace-nowrap flex-1 mask-linear">
              <div
                ref={tickerRef}
                style={{
                  '--ticker-duration': `${Math.max(25, Math.round((Math.min(allStreams.length, 50) * 350) / TICKER_SPEED_PX_PER_SEC))}s`,
                } as React.CSSProperties}
                className="animate-ticker text-zinc-300 text-xs tracking-wide inline-flex gap-8"
              >
                {/* Premier cycle de défilement */}
                <div className="inline-flex items-center gap-6 shrink-0">
                  <span>[RADAR 1H] {t.tickerIntro}</span>
                  <span>•</span>
                  <span>{t.tickerCycle}</span>
                  <span>•</span>
                  {allStreams.slice(0, 50).map((s, idx) => (
                    <span key={`ticker-a-${s.id}-${idx}`} className="text-zinc-300">
                      <span
                        className={
                          s.platform === 'twitch'
                            ? 'text-purple-400 font-bold'
                            : 'text-red-400 font-bold'
                        }
                      >
                        [{s.platform.toUpperCase()}] {s.publishedAt ? `[${s.publishedAt}]` : ''} 0{idx + 1}:
                      </span>{' '}
                      <span className="text-zinc-100 font-semibold">{s.channelTitle}</span> - {s.title.substring(0, 52)}...
                      <span className="text-zinc-600 font-bold ml-4">•</span>
                    </span>
                  ))}
                  <span>{t.tickerContinuous}</span>
                  <span className="text-zinc-600 font-bold">•</span>
                </div>

                {/* Deuxième cycle identique pour un raccord infini 100% continu et fluide */}
                <div className="inline-flex items-center gap-6 shrink-0" aria-hidden="true">
                  <span>[RADAR 1H] {t.tickerIntro}</span>
                  <span>•</span>
                  <span>{t.tickerCycle}</span>
                  <span>•</span>
                  {allStreams.slice(0, 50).map((s, idx) => (
                    <span key={`ticker-b-${s.id}-${idx}`} className="text-zinc-300">
                      <span
                        className={
                          s.platform === 'twitch'
                            ? 'text-purple-400 font-bold'
                            : 'text-red-400 font-bold'
                        }
                      >
                        [{s.platform.toUpperCase()}] {s.publishedAt ? `[${s.publishedAt}]` : ''} 0{idx + 1}:
                      </span>{' '}
                      <span className="text-zinc-100 font-semibold">{s.channelTitle}</span> - {s.title.substring(0, 52)}...
                      <span className="text-zinc-600 font-bold ml-4">•</span>
                    </span>
                  ))}
                  <span>{t.tickerContinuous}</span>
                  <span className="text-zinc-600 font-bold">•</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs">
            {/* Countdown / Sync state button */}
            <button
              type="button"
              onClick={() => setIsAutoSyncPaused((prev) => !prev)}
              className={`h-7 px-2.5 rounded text-[11px] font-bold border transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isAutoSyncPaused
                  ? 'bg-amber-950/80 border-amber-600 text-amber-300 ring-1 ring-amber-500/50'
                  : 'bg-red-950/60 border-red-800/80 text-red-300 hover:border-red-600'
              }`}
              title={isAutoSyncPaused ? 'Resume auto-sync' : 'Pause auto-sync'}
            >
              {isAutoSyncPaused ? (
                <Pause className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ) : (
                <Timer className="w-3.5 h-3.5 text-red-500 animate-spin shrink-0" />
              )}
              <span>
                {isAutoSyncPaused ? (
                  <span>SYNC : <strong className="text-amber-400 font-bold">{t.syncPaused}</strong></span>
                ) : (
                  <span>{t.syncIn} : <strong className="text-amber-400 font-bold">{formatCountdown(secondsUntilSync)}</strong></span>
                )}
              </span>
            </button>

            <span className="text-zinc-300 border border-zinc-800 bg-black/60 px-2 py-0.5 rounded text-[11px] h-7 flex items-center whitespace-nowrap">
              {t.srcLabel}: <span className="text-amber-400 font-bold uppercase ml-1">{sourceType}</span>
            </span>
            <span className="text-zinc-200 bg-black/60 border border-zinc-800 px-2 py-0.5 rounded text-[11px] h-7 flex items-center tracking-wider font-semibold font-mono whitespace-nowrap">
              {currentTime || 'SYNCHRONIZING...'}
            </span>
          </div>
        </header>
      )}

      {/* 2. UNIFIED SUB-HEADER CONTROLS */}
      <div className="flex-none bg-[#0e0e13] border-b border-zinc-800/90 px-3 py-1.5 flex items-center justify-between gap-3 z-20 overflow-hidden">
        {/* Title strictly: "MULTIVIEW PRO" */}
        <div className="flex items-center gap-2 shrink-0">
          <Terminal className="w-4 h-4 text-red-500 shrink-0" />
          <h1 className="text-sm font-extrabold tracking-wider text-zinc-100 whitespace-nowrap">
            {t.appTitle}
          </h1>
        </div>

        {/* Studio Controls: Unified Heights, Single-Line, Clean Buttons */}
        <div className="flex items-center gap-1.5 text-xs overflow-x-auto py-0.5 scrollbar-none flex-1 justify-end">
          {/* LANGUAGE SWITCHER PILL (FR / EN) */}
          <div className="flex items-center bg-black/80 border border-zinc-800 rounded p-0.5 h-7 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage('fr')}
              className={`px-2 h-full rounded text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                language === 'fr'
                  ? 'bg-red-950 text-red-300 border border-red-600 shadow-[0_0_8px_rgba(220,38,38,0.3)]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Passer en Français"
            >
              FR
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 h-full rounded text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                language === 'en'
                  ? 'bg-red-950 text-red-300 border border-red-600 shadow-[0_0_8px_rgba(220,38,38,0.3)]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Switch to English"
            >
              EN
            </button>
          </div>

          {/* PLATFORM SWITCHER */}
          <div className="flex items-center bg-black/80 border border-zinc-800 rounded p-0.5 h-7 shrink-0">
            {(['all', 'youtube', 'twitch'] as PlatformFilter[]).map((p) => {
              const isActive = activePlatform === p;
              const label = t.platforms[p];
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`px-2 h-full rounded text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? p === 'twitch'
                        ? 'bg-purple-900/90 text-purple-200 border border-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.3)]'
                        : p === 'youtube'
                        ? 'bg-red-950 text-red-200 border border-red-600 shadow-[0_0_8px_rgba(220,38,38,0.3)]'
                        : 'bg-zinc-700 text-white border border-zinc-500'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* COUNTRY SELECTOR */}
          <div className="flex items-center bg-black/80 border border-zinc-800 rounded p-0.5 h-7 overflow-x-auto max-w-[320px] scrollbar-none shrink-0">
            {COUNTRY_IDS.map((cid) => {
              const isSelected = activeCountry === cid;
              const label = t.countries[cid] || cid;
              const flag = COUNTRY_FLAGS[cid] || '🌐';
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => {
                    startTransition(() => {
                      setCountry(cid);
                    });
                  }}
                  className={`px-2 h-full rounded text-[11px] font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-zinc-700 text-white border border-zinc-500 shadow-[0_0_8px_rgba(255,255,255,0.2)]'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                  title={`${label}`}
                >
                  <span>{flag}</span>
                  <span className="hidden xl:inline">{label}</span>
                </button>
              );
            })}
          </div>

          {/* FAVORITES FILTER BUTTON */}
          <button
            type="button"
            onClick={() => setIsFavoritesOnly((p) => !p)}
            className={`h-7 px-2.5 rounded text-[11px] font-bold flex items-center gap-1.5 border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              isFavoritesOnly
                ? 'bg-amber-950 border-amber-500 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.3)]'
                : 'bg-zinc-950/80 text-zinc-400 border-zinc-800 hover:border-zinc-600'
            }`}
            title="Favorites"
          >
            <Star className={`w-3.5 h-3.5 shrink-0 ${isFavoritesOnly ? 'fill-amber-400 text-amber-400' : ''}`} />
            <span>{t.buttons.favorites}</span>
            <span className="text-[10px] text-amber-400 font-mono">({bookmarkedIds.length})</span>
          </button>

          {/* AUDIO HOVER PREVIEW TOGGLE */}
          <button
            type="button"
            onClick={toggleAudioHoverPreview}
            className={`h-7 px-2.5 rounded text-[11px] font-bold flex items-center gap-1.5 border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              audioHoverPreview
                ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                : 'bg-zinc-950/80 text-zinc-400 border-zinc-800 hover:border-zinc-600'
            }`}
            title="Solo Hover Audio"
          >
            <Headphones className="w-3.5 h-3.5 shrink-0" />
            <span>{t.buttons.soloHover}</span>
            <span className={`text-[9px] px-1 py-0.2 rounded font-mono ${audioHoverPreview ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
              {audioHoverPreview ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* AUTO-ADVANCE TOGGLE */}
          <button
            type="button"
            onClick={() => setIsAutoAdvanceEnabled((p) => !p)}
            className={`h-7 px-2.5 rounded text-[11px] font-bold flex items-center gap-1.5 border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              isAutoAdvanceEnabled
                ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                : 'bg-zinc-950/60 text-zinc-500 border-zinc-800 hover:border-zinc-700'
            }`}
            title="Auto-Advance"
          >
            <SkipForward className={`w-3.5 h-3.5 shrink-0 ${isAutoAdvanceEnabled ? 'text-emerald-400' : 'text-zinc-600'}`} />
            <span>{t.buttons.autoNext}</span>
            <span className={`text-[9px] px-1 py-0.2 rounded font-mono ${isAutoAdvanceEnabled ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
              {isAutoAdvanceEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* MANUAL SKIP BUTTON */}
          <button
            type="button"
            onClick={handleManualSkip}
            className="h-7 px-2.5 bg-red-950/80 hover:bg-red-900 border border-red-600 text-red-200 rounded text-[11px] font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer whitespace-nowrap shrink-0"
            title="Next Video"
          >
            <SkipForward className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <span>{t.buttons.next}</span>
          </button>

          {/* Layout Mode Selector */}
          <div className="flex items-center bg-black/80 border border-zinc-800 rounded p-0.5 h-7 shrink-0">
            <button
              type="button"
              onClick={() => setLayoutMode('asymmetric')}
              className={`h-full px-2 rounded text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                layoutMode === 'asymmetric'
                  ? 'bg-red-950 text-red-300 border border-red-600'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="1+3 Asymmetric"
            >
              <LayoutGrid className="w-3 h-3" />
              <span>1+3</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('quad')}
              className={`h-full px-2 rounded text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                layoutMode === 'quad'
                  ? 'bg-red-950 text-red-300 border border-red-600'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Quad 2x2"
            >
              <Tv className="w-3 h-3" />
              <span>QUAD</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('hero')}
              className={`h-full px-2 rounded text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                layoutMode === 'hero'
                  ? 'bg-red-950 text-red-300 border border-red-600'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Full Hero"
            >
              <MonitorPlay className="w-3 h-3" />
              <span>HERO</span>
            </button>
          </div>

          {/* Add Custom Feed Button */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="h-7 px-2.5 bg-red-950/60 hover:bg-red-900/80 border border-red-600/70 text-red-300 rounded text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="Inject Target"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>{t.buttons.addFeed}</span>
          </button>

          {/* Master Audio Controls */}
          <div className="flex items-center gap-1.5 bg-black/80 border border-zinc-800 px-2 rounded h-7 whitespace-nowrap shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              className="flex items-center gap-1 text-zinc-300 hover:text-red-400 transition-colors cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-red-500 shrink-0" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              )}
              <span className="text-[11px] font-semibold">
                {isMuted ? t.buttons.muted : `${volume}%`}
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
              className="w-12 h-1 accent-red-600 bg-zinc-800 rounded cursor-pointer"
            />
          </div>

          {/* Manual Refresh button */}
          <button
            type="button"
            onClick={fetchCategoryStreams}
            disabled={isLoading}
            className="h-7 px-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-red-600/60 text-zinc-200 rounded text-[11px] font-bold flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isLoading ? 'animate-spin text-red-500' : 'text-zinc-400'}`} />
            <span>{isLoading ? t.buttons.refreshing : t.buttons.refresh}</span>
          </button>

          {/* Cinema View Button */}
          <button
            type="button"
            onClick={() => setIsZenMode((p) => !p)}
            className={`h-7 w-7 flex items-center justify-center rounded border transition-colors cursor-pointer shrink-0 ${
              isZenMode
                ? 'bg-red-950 border-red-500 text-red-300'
                : 'bg-black/80 hover:bg-zinc-800 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
            title={t.buttons.cinemaMode}
          >
            <Maximize className="w-3.5 h-3.5" />
          </button>

          {/* History Button */}
          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            className="h-7 w-7 flex items-center justify-center rounded border bg-black/80 hover:bg-zinc-800 border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
            title={t.buttons.history}
          >
            <History className="w-3.5 h-3.5" />
          </button>

          {/* Help Button */}
          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            className="h-7 w-7 flex items-center justify-center bg-black/80 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 rounded cursor-pointer shrink-0"
            title={t.buttons.help}
          >
            <Keyboard className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE (SIDEBAR + OBSERVATION MOSAIC) */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT SIDEBAR: 9 CATEGORIES (CLEAN LABELS WITHOUT '//') */}
        {!isZenMode && (
          <aside className="w-64 flex-none bg-[#0c0c10] border-r border-zinc-800/90 flex flex-col justify-between overflow-y-auto p-2.5 z-20">
            <div className="space-y-3">
              <div className="px-2 pt-1 pb-0 flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-red-500" /> {t.categoriesTitle}
                </span>
                <span className="text-[10px] text-zinc-500 font-mono">{t.windowInfo}</span>
              </div>

              <nav className="space-y-1">
                {CATEGORY_IDS.map((catId) => {
                  const Icon = CATEGORY_ICONS[catId] || Globe;
                  const isActive = activeCategory === catId;
                  const item = t.categories[catId];
                  return (
                    <button
                      key={catId}
                      type="button"
                      onClick={() => {
                        startTransition(() => {
                          setCategory(catId);
                        });
                      }}
                      className={`w-full text-left px-3 py-2 rounded-md border transition-all flex items-start gap-2.5 group cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-red-950/80 to-zinc-900 border-red-600 text-white shadow-[0_0_12px_rgba(220,38,38,0.25)]'
                          : 'bg-zinc-950/50 border-zinc-800 hover:border-zinc-600 hover:bg-zinc-900/70 text-zinc-300'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 mt-0.5 shrink-0 transition-colors ${
                          isActive ? 'text-red-500' : 'text-zinc-400 group-hover:text-zinc-200'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs font-bold tracking-wide truncate ${
                              isActive ? 'text-red-400' : 'text-zinc-100'
                            }`}
                          >
                            {item.label}
                          </span>
                          {isActive && (
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400 truncate leading-tight mt-0.5">
                          {item.sublabel}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* SIDEBAR TELEMETRY WIDGET (WITHOUT '//') */}
            <div className="mt-3 pt-2.5 border-t border-zinc-800/80 space-y-2 text-xs">
              <div className="bg-black/60 border border-zinc-800 p-2 rounded-md space-y-1.5">
                <div className="flex items-center justify-between text-zinc-400">
                  <span>{t.telemetry.layout}</span>
                  <span className="text-zinc-100 font-bold uppercase">{layoutMode}</span>
                </div>
                <div className="flex items-center justify-between text-zinc-400">
                  <span>{t.telemetry.autoSync}</span>
                  <span className="text-amber-400 font-bold">{t.telemetry.syncInterval}</span>
                </div>
                <div className="flex items-center justify-between text-zinc-400">
                  <span>{t.telemetry.window}</span>
                  <span className="text-emerald-400 font-bold">{t.telemetry.lastHour}</span>
                </div>
                <div className="flex items-center justify-between text-zinc-400">
                  <span>{t.telemetry.platform}</span>
                  <span className="text-purple-400 font-bold uppercase">{activePlatform}</span>
                </div>
                <div className="flex items-center justify-between text-zinc-400">
                  <span>{t.telemetry.bookmarks}</span>
                  <span className="text-amber-400 font-bold">{bookmarkedIds.length}</span>
                </div>
              </div>

              <div className="text-[10px] text-zinc-400 text-center tracking-widest uppercase font-semibold">
                {t.telemetry.networkStatus}
              </div>
            </div>
          </aside>
        )}

        {/* CENTER OBSERVATION MOSAIC */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-[#0a0a0c] p-2 gap-2 relative">
          {/* AUTO-ADVANCE NOTIFICATION BANNER */}
          {autoAdvanceNotice && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-black/95 border border-emerald-500 text-emerald-300 px-4 py-2 rounded-md shadow-[0_0_20px_rgba(16,185,129,0.4)] text-xs font-bold flex items-center gap-2 animate-bounce">
              <SkipForward className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span>{autoAdvanceNotice}</span>
            </div>
          )}

          {error && (
            <div className="flex-none bg-red-950/80 border border-red-600 text-red-100 text-xs px-3 py-2 rounded flex items-center justify-between">
              <span>ALERT : {error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-red-400 hover:text-white font-bold cursor-pointer"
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
                      <StreamPlayer
                        videoId={stream.id}
                        isFocus={false}
                        onPromote={() => promoteToFocus(stream.id)}
                        onError={() => removeUnavailableStream(stream.id)}
                        title={stream.title}
                        channel={stream.channelTitle}
                        viewers={stream.viewers}
                        badge={`${t.player.monitor} 0${idx + 1}`}
                        platform={stream.platform}
                        country={stream.country}
                        publishedAt={stream.publishedAt}
                        isLive={stream.isLive}
                      />
                    </div>
                  ))
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-zinc-800 text-zinc-500 text-xs">
                    <Activity className="w-6 h-6 mb-2 animate-pulse text-zinc-600" />
                    <span>SYNCHRONISATION...</span>
                  </div>
                )}
              </section>

              {/* Hero Viewport (col-span-2) */}
              <section className="col-span-2 h-full min-h-0">
                {focusedStream ? (
                  <StreamPlayer
                    key={focusedStream.id}
                    videoId={focusedStream.id}
                    isFocus={true}
                    title={focusedStream.title}
                    channel={focusedStream.channelTitle}
                    viewers={focusedStream.viewers}
                    badge={t.player.mainFocus}
                    platform={focusedStream.platform}
                    country={focusedStream.country}
                    publishedAt={focusedStream.publishedAt}
                    isLive={focusedStream.isLive}
                    onEnded={handleFocusEnded}
                    onError={() => removeUnavailableStream(focusedStream.id)}
                    onSkipNext={handleManualSkip}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center border border-zinc-800 bg-zinc-950/40 text-zinc-400 text-xs">
                    <Radio className="w-8 h-8 mb-2 animate-ping text-red-600" />
                    <p className="font-bold text-zinc-200">RÉCEPTION DU DISPATCH...</p>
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
                  <StreamPlayer
                    key={focusedStream.id}
                    videoId={focusedStream.id}
                    isFocus={true}
                    title={focusedStream.title}
                    channel={focusedStream.channelTitle}
                    viewers={focusedStream.viewers}
                    badge="QUAD 01"
                    platform={focusedStream.platform}
                    country={focusedStream.country}
                    publishedAt={focusedStream.publishedAt}
                    isLive={focusedStream.isLive}
                    onEnded={handleFocusEnded}
                    onError={() => removeUnavailableStream(focusedStream.id)}
                    onSkipNext={handleManualSkip}
                  />
                </div>
              )}
              {secondaryStreams.slice(0, 3).map((stream, idx) => (
                <div key={stream.id} className="w-full h-full min-h-0">
                  <StreamPlayer
                    videoId={stream.id}
                    isFocus={false}
                    onPromote={() => promoteToFocus(stream.id)}
                    onError={() => removeUnavailableStream(stream.id)}
                    title={stream.title}
                    channel={stream.channelTitle}
                    viewers={stream.viewers}
                    badge={`QUAD 0${idx + 2}`}
                    platform={stream.platform}
                    country={stream.country}
                    publishedAt={stream.publishedAt}
                    isLive={stream.isLive}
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
                  <StreamPlayer
                    key={focusedStream.id}
                    videoId={focusedStream.id}
                    isFocus={true}
                    title={focusedStream.title}
                    channel={focusedStream.channelTitle}
                    viewers={focusedStream.viewers}
                    badge="HERO"
                    platform={focusedStream.platform}
                    country={focusedStream.country}
                    publishedAt={focusedStream.publishedAt}
                    isLive={focusedStream.isLive}
                    onEnded={handleFocusEnded}
                    onError={() => removeUnavailableStream(focusedStream.id)}
                    onSkipNext={handleManualSkip}
                  />
                ) : null}
              </section>
              <section className="w-56 flex-none flex flex-col gap-2 min-h-0">
                {secondaryStreams.slice(0, 3).map((stream, idx) => (
                  <div key={stream.id} className="flex-1 min-h-0">
                    <StreamPlayer
                      videoId={stream.id}
                      isFocus={false}
                      onPromote={() => promoteToFocus(stream.id)}
                      onError={() => removeUnavailableStream(stream.id)}
                      title={stream.title}
                      channel={stream.channelTitle}
                      viewers={stream.viewers}
                      badge={`SUB 0${idx + 1}`}
                      platform={stream.platform}
                      country={stream.country}
                      publishedAt={stream.publishedAt}
                      isLive={stream.isLive}
                    />
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* 4. BOTTOM FILMSTRIP (WITHOUT '//') */}
          <div className="flex-none h-36 bg-[#0c0c10] border border-zinc-800/90 rounded-lg p-2 flex flex-col z-20">
            <div className="flex-none flex items-center justify-between pb-1.5 px-1 border-b border-zinc-800/60 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-zinc-200 font-bold tracking-wide flex items-center gap-1.5 uppercase">
                  <Sliders className="w-3.5 h-3.5 text-red-500" /> {t.filmstrip.title} ({filteredStreams.length}/{allStreams.length})
                </span>
                {/* Instant Search Filter */}
                <div className="relative flex items-center">
                  <Search className="w-3 h-3 text-zinc-400 absolute left-2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t.filmstrip.searchPlaceholder}
                    className="bg-black/90 border border-zinc-700 hover:border-zinc-500 focus:border-red-500 rounded pl-7 pr-4 py-0.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none w-56 transition-colors"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="absolute right-1.5 text-zinc-400 hover:text-zinc-200 text-xs leading-none cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              <span className="text-zinc-400 text-xs flex items-center gap-2">
                {/* Auto-scroll filmstrip marquee toggle */}
                <button
                  type="button"
                  onClick={() => setIsFilmstripMarquee((prev) => !prev)}
                  className={`px-2 py-0.5 rounded border text-xs font-semibold transition-colors cursor-pointer ${
                    isFilmstripMarquee
                      ? 'bg-red-950 border-red-600 text-red-200 hover:bg-red-900'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'
                  }`}
                  title="Marquee scroll toggle"
                >
                  {isFilmstripMarquee ? t.filmstrip.scrollAuto : t.filmstrip.scrollFixed}
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => setIsAutoSyncPaused((prev) => !prev)}
                  className={`px-2 py-0.5 rounded border text-xs font-semibold transition-colors cursor-pointer ${
                    isAutoSyncPaused
                      ? 'bg-amber-950 border-amber-500 text-amber-200'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'
                  }`}
                  title="Pause / Resume Sync"
                >
                  {isAutoSyncPaused ? `SYNC : ${t.syncPaused}` : `AUTO-SYNC : ${formatCountdown(secondsUntilSync)}`}
                </button>
                <span>•</span>
                <span className="font-semibold text-zinc-300">{t.filmstrip.clickToEnlarge}</span>
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden relative group/strip pt-1.5 pb-0.5">
              <div
                ref={filmstripRef}
                style={{
                  '--filmstrip-duration': `${Math.max(20, Math.round((filteredStreams.length * 218) / FILMSTRIP_SPEED_PX_PER_SEC))}s`,
                } as React.CSSProperties}
                className={`flex items-stretch gap-2.5 h-full ${
                  isFilmstripMarquee ? 'animate-filmstrip-marquee hover:paused' : 'overflow-x-auto w-full'
                }`}
              >
                {(filteredStreams.length > 0
                  ? isFilmstripMarquee
                    ? [...filteredStreams, ...filteredStreams]
                    : filteredStreams
                  : []
                ).map((stream, idx) => {
                  const isCurrentFocus = stream.id === focusedStreamId;
                  const isSecondary = secondaryStreamIds.includes(stream.id);
                  const isTwitch = stream.platform === 'twitch';
                  const isBookmarked = bookmarkedIds.includes(stream.id);
                  return (
                    <button
                      key={`${stream.id}-${idx}`}
                      type="button"
                      onClick={() => promoteToFocus(stream.id)}
                      className={`relative flex-none w-52 h-full rounded-md overflow-hidden border text-left transition-all duration-200 group cursor-pointer shadow-md ${
                        isCurrentFocus
                          ? isTwitch
                            ? 'border-purple-500 ring-2 ring-purple-500/70 bg-purple-950/40'
                            : 'border-red-500 ring-2 ring-red-500/70 bg-red-950/40'
                          : isSecondary
                          ? 'border-amber-500/80 bg-zinc-900/70 hover:border-red-500'
                          : 'border-zinc-800 bg-zinc-950 hover:border-zinc-500'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={stream.thumbnailUrl}
                        alt={stream.title}
                        className="w-full h-full object-cover opacity-70 group-hover:opacity-95 transition-opacity"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            stream.platform === 'twitch'
                              ? `https://static-cdn.jtvnw.net/previews-ttv/live_user_${stream.id}-640x360.jpg`
                              : `https://img.youtube.com/vi/${stream.id}/hqdefault.jpg`;
                        }}
                      />

                      {/* Gradient Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-transparent p-2 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <span
                              className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase ${
                                isTwitch
                                  ? 'bg-purple-900 text-purple-100'
                                  : 'bg-red-900 text-red-100'
                              }`}
                            >
                              {stream.platform === 'twitch' ? 'TW' : 'YT'}
                            </span>
                            {stream.country && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-zinc-200">
                                {stream.country}
                              </span>
                            )}
                            <span
                              className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase ${
                                isCurrentFocus
                                  ? isTwitch
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-red-600 text-white'
                                  : isSecondary
                                  ? 'bg-amber-500 text-black'
                                  : 'bg-black/80 text-zinc-300'
                              }`}
                            >
                              {isCurrentFocus ? t.filmstrip.focus : isSecondary ? t.filmstrip.sub : `0${(idx % filteredStreams.length) + 1}`}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            {isBookmarked && (
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            )}
                            {stream.publishedAt && (
                              <span className="text-[9px] font-semibold text-cyan-300 bg-black/80 px-1.5 py-0.5 rounded border border-cyan-800/50">
                                {stream.publishedAt}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="space-y-0.5 pt-1">
                          <p className="text-xs font-semibold text-white leading-tight truncate group-hover:text-red-400 transition-colors drop-shadow">
                            {stream.title}
                          </p>
                          <p className="text-[10px] font-medium text-zinc-300 truncate uppercase">
                            {stream.channelTitle}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* MODAL: ADD CUSTOM TARGET */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101015] border border-red-600/80 rounded max-w-md w-full p-4 shadow-[0_0_40px_rgba(220,38,38,0.3)] space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div className="flex items-center gap-2 text-red-500 font-bold text-sm">
                <Plus className="w-4 h-4" />
                <span>{t.modals.add.title}</span>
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
                  {t.modals.add.platformLabel}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['youtube', 'twitch'] as StreamPlatform[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setCustomPlatform(p)}
                      className={`py-1.5 rounded text-[11px] font-bold border transition-colors ${
                        customPlatform === p
                          ? p === 'twitch'
                            ? 'bg-purple-950 border-purple-600 text-purple-300'
                            : 'bg-red-950 border-red-600 text-red-300'
                          : 'bg-black border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {p.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-semibold uppercase text-[10px]">
                  {t.modals.add.urlLabel} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    customPlatform === 'twitch'
                      ? 'ex: otplol_ / https://twitch.tv/otplol_'
                      : 'ex: https://youtube.com/watch?v=...'
                  }
                  value={customInputUrl}
                  onChange={(e) => setCustomInputUrl(e.target.value)}
                  className="w-full bg-black border border-zinc-700 focus:border-red-500 px-3 py-1.5 rounded text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-semibold uppercase text-[10px]">
                  {t.modals.add.titleLabel}
                </label>
                <input
                  type="text"
                  placeholder="ex: Live Stream"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full bg-black border border-zinc-700 focus:border-red-500 px-3 py-1.5 rounded text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-semibold uppercase text-[10px]">
                  {t.modals.add.channelLabel}
                </label>
                <input
                  type="text"
                  placeholder="ex: News Desk"
                  value={customChannel}
                  onChange={(e) => setCustomChannel(e.target.value)}
                  className="w-full bg-black border border-zinc-700 focus:border-red-500 px-3 py-1.5 rounded text-zinc-100 outline-none"
                />
              </div>

              {customError && (
                <p className="text-red-500 text-[11px] font-semibold">{customError}</p>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  {t.modals.add.cancel}
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.modals.add.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: KEYBOARD SHORTCUTS REFERENCE */}
      {isHelpOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101015] border border-zinc-700 rounded-lg max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <span className="text-sm font-bold text-red-500 flex items-center gap-1.5">
                <Keyboard className="w-4 h-4" /> {t.modals.help.title}
              </span>
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-400">
              {t.modals.help.desc}
            </p>

            <div className="space-y-2 text-xs text-zinc-200">
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.mon1}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">1 / &amp;</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.mon2}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">2 / é</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.mon3}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">3 / &quot;</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.nextVid}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-emerald-400 font-bold font-mono">➡ / Space / K</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.cycleMon}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">Tab / ⬆ / ⬇</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.zen}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">Z</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.hist}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">H</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.mute}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">M</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.refresh}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">R</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.pauseSync}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">P</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.autoNextToggle}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">N</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.scrollToggle}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">S</kbd>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-zinc-800">
                <span>{t.modals.help.layoutToggle}</span>
                <kbd className="bg-zinc-800 px-2 py-0.5 rounded text-amber-400 font-bold font-mono">L</kbd>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsHelpOpen(false)}
              className="w-full mt-2 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold rounded cursor-pointer transition-colors"
            >
              {t.modals.help.close}
            </button>
          </div>
        </div>
      )}

      {/* MODAL: WATCH HISTORY */}
      {isHistoryOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101015] border border-zinc-700 rounded-md max-w-lg w-full p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <span className="text-sm font-bold text-red-400 flex items-center gap-1.5">
                <History className="w-4 h-4 text-red-500" /> {t.modals.history.title}
              </span>
              <div className="flex items-center gap-2">
                {watchHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="text-xs text-zinc-400 hover:text-red-400 cursor-pointer"
                  >
                    {t.modals.history.clear}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsHistoryOpen(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {watchHistory.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-6">
                  {t.modals.history.empty}
                </p>
              ) : (
                watchHistory.map((item, idx) => (
                  <div
                    key={`${item.stream.id}-${idx}`}
                    onClick={() => {
                      promoteToFocus(item.stream.id);
                      setIsHistoryOpen(false);
                    }}
                    className="flex items-center gap-3 p-2 rounded bg-zinc-950/70 border border-zinc-800 hover:border-red-500/80 cursor-pointer transition-all"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.stream.thumbnailUrl}
                      alt={item.stream.title}
                      className="w-16 h-10 object-cover rounded shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="text-zinc-100 font-semibold truncate">
                        {item.stream.title}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-400 mt-0.5">
                        <span className="text-amber-400 font-medium">{item.stream.channelTitle}</span>
                        <span>•</span>
                        <span className="text-zinc-500">{t.modals.history.watchedAt} {item.watchedAt}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsHistoryOpen(false)}
              className="w-full mt-2 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold rounded cursor-pointer"
            >
              {t.modals.history.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
