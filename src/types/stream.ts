export type StreamPlatform = 'youtube' | 'twitch';
export type StreamCountry = 'FR' | 'US' | 'UK' | 'DE' | 'JP' | 'IN' | 'QA' | 'IL' | 'GLOBAL';

export interface LiveStream {
  id: string; // YouTube Video ID or Twitch Channel Name
  title: string;
  channelTitle: string;
  viewers: number; // Viewers or Views count
  thumbnailUrl: string;
  category: string;
  platform: StreamPlatform;
  country?: StreamCountry;
  publishedAt?: string; // ISO string or relative time label (e.g. "Il y a 12 min")
  isLive?: boolean;
  isShort?: boolean;
  verified?: boolean;
}

export type CategoryId =
  | 'world'
  | 'conflict'
  | 'economy'
  | 'tech'
  | 'space'
  | 'culture'
  | 'gaming'
  | 'music'
  | 'sports';

export type StreamCategory = CategoryId | 'all';
export type PlatformFilter = 'all' | 'youtube' | 'twitch';
export type CountryFilter = 'ALL' | StreamCountry;
