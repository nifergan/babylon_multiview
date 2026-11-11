export interface LiveStream {
  id: string;
  title: string;
  channelTitle: string;
  viewers: number;
  thumbnailUrl: string;
  category: string;
}

export type CategoryId = 'world' | 'conflict' | 'tech' | 'gaming' | 'space';

