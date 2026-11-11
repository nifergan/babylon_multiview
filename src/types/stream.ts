export type StreamPlatform = 'youtube' | 'twitch';

export interface LiveStream {
  id: string; // YouTube Video ID or Twitch Channel Name
  title: string;
  channelTitle: string;
  viewers: number;
  thumbnailUrl: string;
  category: string;
  platform: StreamPlatform;
}

export type CategoryId = 'world' | 'conflict' | 'tech' | 'gaming' | 'space';
export type PlatformFilter = 'all' | 'youtube' | 'twitch';
