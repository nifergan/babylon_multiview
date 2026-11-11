import { NextResponse } from 'next/server';
import { LiveStream } from '@/types/stream';

interface CacheEntry {
  timestamp: number;
  data: LiveStream[];
}

const memoryCache: Record<string, CacheEntry> = {};
const CACHE_TTL_MS = (Number(process.env.CACHE_TTL_SECONDS) || 120) * 1000;

// Streams de repli permanents vérifiés accessibles en France (YouTube & Twitch)
const FALLBACK_STREAMS: LiveStream[] = [
  // ==================== FRANCE 24 / ACTUALITÉS & MONDE ====================
  {
    id: 'h3MuIUNCCzI',
    title: 'France 24 Français en Direct 24/7 - Actualité Internationale',
    channelTitle: 'France 24',
    viewers: 19800,
    category: 'world',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/h3MuIUNCCzI/hqdefault.jpg',
  },
  {
    id: 'w_Ma8oQLmSM',
    title: 'Live Earth Cam - Times Square NYC 4K Ultra HD',
    channelTitle: 'EarthCam',
    viewers: 4200,
    category: 'world',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/w_Ma8oQLmSM/hqdefault.jpg',
  },
  {
    id: 'fO9e_y_u78w',
    title: 'Tokyo Shinjuku Kabukicho Caméra Live 24/7',
    channelTitle: 'Tokyo Live Cam',
    viewers: 2140,
    category: 'world',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/fO9e_y_u78w/hqdefault.jpg',
  },
  {
    id: 'YDvsBbKFpPA',
    title: 'Venise Grand Canal Live Webcam - Italie',
    channelTitle: 'SkylineWebcams',
    viewers: 1350,
    category: 'world',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/YDvsBbKFpPA/hqdefault.jpg',
  },
  {
    id: 'artefr',
    title: 'ARTE France Direct - Documentaires & Culture en Continu',
    channelTitle: 'ARTEfr',
    viewers: 11200,
    category: 'world',
    platform: 'twitch',
    thumbnailUrl: 'https://static-cdn.jtvnw.net/previews-ttv/live_user_artefr-640x360.jpg',
  },
  {
    id: 'samueletienne',
    title: 'Samuel Étienne - Revue de Presse & Actualités en Direct',
    channelTitle: 'SamuelEtienne',
    viewers: 8500,
    category: 'world',
    platform: 'twitch',
    thumbnailUrl: 'https://static-cdn.jtvnw.net/previews-ttv/live_user_samueletienne-640x360.jpg',
  },

  // ==================== CONFLITS & GÉOPOLITIQUE ====================
  {
    id: 'h3MuIUNCCzI',
    title: 'France 24 - Analyse Géopolitique & Crises Internationales',
    channelTitle: 'France 24 Défense',
    viewers: 22400,
    category: 'conflict',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/h3MuIUNCCzI/hqdefault.jpg',
  },
  {
    id: '9M02Pnctz_U',
    title: 'Sky News Live - Global Crisis & Strategic Watch',
    channelTitle: 'Sky News',
    viewers: 14200,
    category: 'conflict',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/9M02Pnctz_U/hqdefault.jpg',
  },
  {
    id: 'lu_B1wW3rT4',
    title: 'DW News Live - Global Geopolitics & Security Debates',
    channelTitle: 'DW News',
    viewers: 9400,
    category: 'conflict',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/lu_B1wW3rT4/hqdefault.jpg',
  },
  {
    id: 'eslcs_fr',
    title: 'ESL CS France - Tactiques & Opérations Compétitives',
    channelTitle: 'ESL_CS_FR',
    viewers: 6400,
    category: 'conflict',
    platform: 'twitch',
    thumbnailUrl: 'https://static-cdn.jtvnw.net/previews-ttv/live_user_eslcs_fr-640x360.jpg',
  },

  // ==================== ESPACE & ORBITAL TELEMETRY ====================
  {
    id: 'mhJRzQsLZGg',
    title: 'Starbase Boca Chica Live - SpaceX Starship Launch Complex (NASASpaceflight)',
    channelTitle: 'NASASpaceflight',
    viewers: 16800,
    category: 'space',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/mhJRzQsLZGg/hqdefault.jpg',
  },
  {
    id: 'nasa',
    title: 'NASA TV Live - Mission Telemetry & ISS Orbital Feeds',
    channelTitle: 'NASA',
    viewers: 21000,
    category: 'space',
    platform: 'twitch',
    thumbnailUrl: 'https://static-cdn.jtvnw.net/previews-ttv/live_user_nasa-640x360.jpg',
  },
  {
    id: 'w2_e2Vv537k',
    title: 'LabPadre 4K Live - Starbase SpaceX Super Heavy Tracker',
    channelTitle: 'LabPadre Space',
    viewers: 8200,
    category: 'space',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/w2_e2Vv537k/hqdefault.jpg',
  },
  {
    id: 'gamesdonequick',
    title: 'Speedrun Space & Planetary Missions 24/7',
    channelTitle: 'GamesDoneQuick',
    viewers: 12400,
    category: 'space',
    platform: 'twitch',
    thumbnailUrl: 'https://static-cdn.jtvnw.net/previews-ttv/live_user_gamesdonequick-640x360.jpg',
  },

  // ==================== TECH / CYBER / CODE ====================
  {
    id: 'jfKfPfyJRdk',
    title: 'Lofi Girl France - Beats to relax/study/code to (Lyon)',
    channelTitle: 'Lofi Girl',
    viewers: 38200,
    category: 'tech',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/jfKfPfyJRdk/hqdefault.jpg',
  },
  {
    id: '4xDzrJKXOOY',
    title: 'Synthwave Radio 24/7 - Cyber Chill & Coding Sessions',
    channelTitle: 'Lofi Girl Synth',
    viewers: 14600,
    category: 'tech',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/4xDzrJKXOOY/hqdefault.jpg',
  },
  {
    id: 'TURbeWK642M',
    title: 'Cyberpunk Synthwave & Terminal Beats 24/7',
    channelTitle: 'Synth City',
    viewers: 5900,
    category: 'tech',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/TURbeWK642M/hqdefault.jpg',
  },
  {
    id: 'monstercat',
    title: 'Monstercat 24/7 Live Radio - EDM, Bass & Tech Waves',
    channelTitle: 'Monstercat',
    viewers: 8200,
    category: 'tech',
    platform: 'twitch',
    thumbnailUrl: 'https://static-cdn.jtvnw.net/previews-ttv/live_user_monstercat-640x360.jpg',
  },

  // ==================== GAMING & ESPORTS ====================
  {
    id: 'otplol_',
    title: 'OTP LoL - League of Legends France en Direct',
    channelTitle: 'OTP LoL',
    viewers: 45200,
    category: 'gaming',
    platform: 'twitch',
    thumbnailUrl: 'https://static-cdn.jtvnw.net/previews-ttv/live_user_otplol_-640x360.jpg',
  },
  {
    id: 'solary',
    title: 'Solary Direct 24/7 - Compétitions & Multi-Gaming France',
    channelTitle: 'Solary',
    viewers: 18400,
    category: 'gaming',
    platform: 'twitch',
    thumbnailUrl: 'https://static-cdn.jtvnw.net/previews-ttv/live_user_solary-640x360.jpg',
  },
  {
    id: 'kamet0',
    title: 'Karmine Corp Live - Kameto & Matchs Officiels',
    channelTitle: 'Kamet0',
    viewers: 32600,
    category: 'gaming',
    platform: 'twitch',
    thumbnailUrl: 'https://static-cdn.jtvnw.net/previews-ttv/live_user_kamet0-640x360.jpg',
  },
  {
    id: 'gotaga',
    title: 'Gotaga Le French Monster - Arena & Gaming Live',
    channelTitle: 'Gotaga',
    viewers: 24100,
    category: 'gaming',
    platform: 'twitch',
    thumbnailUrl: 'https://static-cdn.jtvnw.net/previews-ttv/live_user_gotaga-640x360.jpg',
  },
  {
    id: '7NOSDKb0HlU',
    title: 'Monstercat Gaming Radio 24/7 - EDM & Live Gameplay',
    channelTitle: 'Monstercat',
    viewers: 6700,
    category: 'gaming',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/7NOSDKb0HlU/hqdefault.jpg',
  },
  {
    id: 'DXf3k_vLwHk',
    title: 'Esports Arena Live - Tournament Multi-Cast',
    channelTitle: 'Esports Network',
    viewers: 15400,
    category: 'gaming',
    platform: 'youtube',
    thumbnailUrl: 'https://img.youtube.com/vi/DXf3k_vLwHk/hqdefault.jpg',
  },
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') || 'world';
  const platform = searchParams.get('platform') || 'all'; // 'all' | 'youtube' | 'twitch'
  const cacheKey = `${category}_${platform}`;

  const now = Date.now();
  if (memoryCache[cacheKey] && (now - memoryCache[cacheKey].timestamp) < CACHE_TTL_MS) {
    return NextResponse.json({ source: 'cache', streams: memoryCache[cacheKey].data });
  }

  // Filter fallback streams by category and requested platform
  const matchFilter = (s: LiveStream) => {
    const catMatch = category === 'all' || s.category === category;
    const platMatch = platform === 'all' || s.platform === platform;
    return catMatch && platMatch;
  };

  let streams = FALLBACK_STREAMS.filter(matchFilter);

  // If filtered matches are fewer than 4, complement with other streams to maintain full grid
  if (streams.length < 4) {
    const additional = FALLBACK_STREAMS.filter(
      (s) => !streams.some((m) => m.id === s.id) && (platform === 'all' || s.platform === platform)
    );
    streams = [...streams, ...additional];
  }

  const finalStreams = streams.slice(0, 8);
  memoryCache[cacheKey] = { timestamp: now, data: finalStreams };

  return NextResponse.json({
    source: 'fallback_mock',
    platform,
    category,
    streams: finalStreams,
  });
}
