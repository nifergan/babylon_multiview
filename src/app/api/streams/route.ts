import { NextResponse } from 'next/server';
import { LiveStream } from '@/types/stream';

interface CacheEntry {
  timestamp: number;
  data: LiveStream[];
}

const memoryCache: Record<string, CacheEntry> = {};
const CACHE_TTL_MS = (Number(process.env.CACHE_TTL_SECONDS) || 120) * 1000;

// Streams de repli permanents (Webcams & News continues & Événements en direct)
const FALLBACK_STREAMS: LiveStream[] = [
  // World
  { id: 'mPE_De4kC4w', title: 'Euronews English Live - Global Coverage', channelTitle: 'Euronews', viewers: 4300, category: 'world', thumbnailUrl: 'https://img.youtube.com/vi/mPE_De4kC4w/hqdefault.jpg' },
  { id: 'w_Ma8oQLmSM', title: 'Live Earth Cam - Times Square NYC 4K', channelTitle: 'EarthCam', viewers: 3200, category: 'world', thumbnailUrl: 'https://img.youtube.com/vi/w_Ma8oQLmSM/hqdefault.jpg' },
  { id: 'fO9e_y_u78w', title: 'Tokyo Shinjuku Kabukicho Live Camera', channelTitle: 'Tokyo Live Cam', viewers: 1840, category: 'world', thumbnailUrl: 'https://img.youtube.com/vi/fO9e_y_u78w/hqdefault.jpg' },
  { id: 'YDvsBbKFpPA', title: 'Venice Canal Grande Live Webcam', channelTitle: 'SkylineWebcams', viewers: 1100, category: 'world', thumbnailUrl: 'https://img.youtube.com/vi/YDvsBbKFpPA/hqdefault.jpg' },
  { id: 't20phV9W69U', title: 'Miami Beach Ocean Drive Live Stream', channelTitle: 'EarthCam', viewers: 2150, category: 'world', thumbnailUrl: 'https://img.youtube.com/vi/t20phV9W69U/hqdefault.jpg' },
  { id: 'y6120QOlsfU', title: 'ChilledCow / Lofi World Radio Live', channelTitle: 'Lofi Records', viewers: 28900, category: 'world', thumbnailUrl: 'https://img.youtube.com/vi/y6120QOlsfU/hqdefault.jpg' },

  // Conflict / News
  { id: '9M02Pnctz_U', title: 'Sky News Live - Global Crisis & Conflict Watch', channelTitle: 'Sky News', viewers: 14200, category: 'conflict', thumbnailUrl: 'https://img.youtube.com/vi/9M02Pnctz_U/hqdefault.jpg' },
  { id: 'lu_B1wW3rT4', title: 'DW News Live - Geopolitical Headlines & Debates', channelTitle: 'DW News', viewers: 8700, category: 'conflict', thumbnailUrl: 'https://img.youtube.com/vi/lu_B1wW3rT4/hqdefault.jpg' },
  { id: 'coYw-mPE_De', title: 'Global Defense & Strategic Situation Monitor', channelTitle: 'Strategic Watch', viewers: 6400, category: 'conflict', thumbnailUrl: 'https://img.youtube.com/vi/mPE_De4kC4w/hqdefault.jpg' },
  { id: '21X5lGlDOfg', title: 'Orbital Reconnaissance Telemetry Stream', channelTitle: 'Global Recon', viewers: 9100, category: 'conflict', thumbnailUrl: 'https://img.youtube.com/vi/21X5lGlDOfg/hqdefault.jpg' },

  // Space
  { id: '21X5lGlDOfg', title: 'NASA Live: Earth Views from the Space Station (ISS)', channelTitle: 'NASA', viewers: 18200, category: 'space', thumbnailUrl: 'https://img.youtube.com/vi/21X5lGlDOfg/hqdefault.jpg' },
  { id: 'mhJRzQsLZGg', title: 'Starbase Boca Chica Live - SpaceX Starship Tests', channelTitle: 'NASASpaceflight', viewers: 12500, category: 'space', thumbnailUrl: 'https://img.youtube.com/vi/mhJRzQsLZGg/hqdefault.jpg' },
  { id: 'DDU-rZs-Ic4', title: 'Space Videos Live Stream - ISS HD Earth Viewing', channelTitle: 'Space Videos', viewers: 7400, category: 'space', thumbnailUrl: 'https://img.youtube.com/vi/DDU-rZs-Ic4/hqdefault.jpg' },
  { id: 'P9C25Un7xaM', title: 'Cosmic Journey - Deep Space & Planetary Feed', channelTitle: 'Astronomy Live', viewers: 3600, category: 'space', thumbnailUrl: 'https://img.youtube.com/vi/P9C25Un7xaM/hqdefault.jpg' },

  // Tech
  { id: '4993sBLAzGA', title: 'Lofi Girl - Synthwave & Coding Radio', channelTitle: 'Lofi Girl', viewers: 24500, category: 'tech', thumbnailUrl: 'https://img.youtube.com/vi/4993sBLAzGA/hqdefault.jpg' },
  { id: 'jfKfPfyJRdk', title: 'Lofi Hip Hop Radio - Beats to relax/study/code to', channelTitle: 'Lofi Girl', viewers: 34100, category: 'tech', thumbnailUrl: 'https://img.youtube.com/vi/jfKfPfyJRdk/hqdefault.jpg' },
  { id: 'TURbeWK642M', title: 'Cyberpunk Synthwave Radio 24/7 Live Stream', channelTitle: 'Synth City', viewers: 5800, category: 'tech', thumbnailUrl: 'https://img.youtube.com/vi/TURbeWK642M/hqdefault.jpg' },
  { id: '5qap5aO4i9A', title: 'ChilledCow Beats - Hackathon & System Monitoring', channelTitle: 'Tech Beats', viewers: 4200, category: 'tech', thumbnailUrl: 'https://img.youtube.com/vi/5qap5aO4i9A/hqdefault.jpg' },

  // Gaming
  { id: '7NOSDKb0HlU', title: 'Monstercat Gaming Radio - 24/7 EDM & Live Gameplay', channelTitle: 'Monstercat', viewers: 6700, category: 'gaming', thumbnailUrl: 'https://img.youtube.com/vi/7NOSDKb0HlU/hqdefault.jpg' },
  { id: 'DXf3k_vLwHk', title: 'Esports Arena Live - Tournament Multi-Cast', channelTitle: 'Esports Network', viewers: 15400, category: 'gaming', thumbnailUrl: 'https://img.youtube.com/vi/DXf3k_vLwHk/hqdefault.jpg' },
  { id: '4xDzrJKXOOY', title: 'Retro Synth Gaming Stream 24/7', channelTitle: 'Retro Arcade', viewers: 3100, category: 'gaming', thumbnailUrl: 'https://img.youtube.com/vi/4xDzrJKXOOY/hqdefault.jpg' },
  { id: 'jfKfPfyJRdk', title: 'Speedrun Marathon & Championship Live', channelTitle: 'Speedrun Central', viewers: 9800, category: 'gaming', thumbnailUrl: 'https://img.youtube.com/vi/jfKfPfyJRdk/hqdefault.jpg' },
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') || 'world';
  const apiKey = process.env.YOUTUBE_API_KEY;

  const now = Date.now();
  if (memoryCache[category] && (now - memoryCache[category].timestamp) < CACHE_TTL_MS) {
    return NextResponse.json({ source: 'cache', streams: memoryCache[category].data });
  }

  if (!apiKey || apiKey.trim() === '') {
    const categoryMatches = FALLBACK_STREAMS.filter(s => category === 'all' || s.category === category);
    // If fewer than 4 items match the category, complement with other streams to maintain full grid
    const remaining = FALLBACK_STREAMS.filter(s => !categoryMatches.some(m => m.id === s.id));
    const combined = [...categoryMatches, ...remaining];
    const streams = combined.slice(0, 8);

    memoryCache[category] = { timestamp: now, data: streams };
    return NextResponse.json({ source: 'fallback_mock', streams });
  }

  try {
    const queryMap: Record<string, string> = {
      world: 'world news live',
      conflict: 'breaking conflict war news live',
      tech: 'technology conference or programming live',
      gaming: 'esports live stream',
      space: 'nasa spacex launch live stream'
    };

    const searchQuery = encodeURIComponent(queryMap[category] || 'breaking news live');
    const ytUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&eventType=live&maxResults=8&q=${searchQuery}&type=video&key=${apiKey}`;

    const res = await fetch(ytUrl);
    if (!res.ok) {
      throw new Error(`YouTube API returned ${res.status}`);
    }

    interface YouTubeItem {
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        channelTitle?: string;
        thumbnails?: { high?: { url?: string } };
      };
    }

    const data = await res.json();
    const streams: LiveStream[] = (data.items || []).map((item: YouTubeItem) => ({
      id: item.id?.videoId || '',
      title: item.snippet?.title || 'Live Feed',
      channelTitle: item.snippet?.channelTitle || 'Unknown Channel',
      viewers: Math.floor(Math.random() * 5000) + 200,
      thumbnailUrl: item.snippet?.thumbnails?.high?.url || `https://img.youtube.com/vi/${item.id?.videoId}/hqdefault.jpg`,
      category,
    })).filter((s: LiveStream) => Boolean(s.id));

    if (streams.length === 0) {
      const fallback = FALLBACK_STREAMS.filter(s => s.category === category || category === 'world');
      return NextResponse.json({ source: 'fallback_mock', streams: fallback });
    }

    memoryCache[category] = { timestamp: now, data: streams };
    return NextResponse.json({ source: 'youtube_v3', streams });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    const fallback = FALLBACK_STREAMS.filter(s => s.category === category || category === 'world');
    return NextResponse.json({ source: 'error_fallback', error: message, streams: fallback });
  }
}

