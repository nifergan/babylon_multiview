import { create } from 'zustand';
import { LiveStream, CategoryId, PlatformFilter } from '@/types/stream';

export type LayoutMode = 'asymmetric' | 'quad' | 'hero';

interface MultiviewStore {
  activeCategory: CategoryId;
  activePlatform: PlatformFilter;
  allStreams: LiveStream[];
  focusedStreamId: string | null;
  secondaryStreamIds: string[];
  tapeStreamIds: string[];
  isLoading: boolean;
  error: string | null;
  volume: number;
  isMuted: boolean;
  layoutMode: LayoutMode;

  setCategory: (category: CategoryId) => void;
  setPlatform: (platform: PlatformFilter) => void;
  setStreams: (streams: LiveStream[]) => void;
  promoteToFocus: (streamId: string) => void;
  toggleMute: () => void;
  setVolume: (volume: number) => void;
  setLayoutMode: (mode: LayoutMode) => void;
  addCustomStream: (stream: LiveStream) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useMultiviewStore = create<MultiviewStore>((set) => ({
  activeCategory: 'world',
  activePlatform: 'all',
  allStreams: [],
  focusedStreamId: null,
  secondaryStreamIds: [],
  tapeStreamIds: [],
  isLoading: false,
  error: null,
  volume: 75,
  isMuted: false,
  layoutMode: 'asymmetric',

  setCategory: (category) => set({ activeCategory: category }),
  setPlatform: (platform) => set({ activePlatform: platform }),

  setStreams: (streams) => {
    if (!streams.length) return;
    set({
      allStreams: streams,
      focusedStreamId: streams[0]?.id || null,
      secondaryStreamIds: streams.slice(1, 4).map((s) => s.id),
      tapeStreamIds: streams.slice(4).map((s) => s.id),
    });
  },

  promoteToFocus: (newFocusId) =>
    set((state) => {
      if (state.focusedStreamId === newFocusId) return state;

      const previousFocus = state.focusedStreamId;
      const filteredSecondaries = state.secondaryStreamIds.filter((id) => id !== newFocusId);
      const filteredTape = state.tapeStreamIds.filter((id) => id !== newFocusId);

      const candidateSecondaries = previousFocus
        ? [previousFocus, ...filteredSecondaries]
        : filteredSecondaries;

      const nextSecondaries = candidateSecondaries.slice(0, 3);
      const pushedOut = candidateSecondaries.slice(3);

      const nextTape = pushedOut.length > 0
        ? [...pushedOut, ...filteredTape.filter((id) => !pushedOut.includes(id))]
        : filteredTape;

      return {
        focusedStreamId: newFocusId,
        secondaryStreamIds: nextSecondaries,
        tapeStreamIds: nextTape,
      };
    }),

  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  setVolume: (volume) => set({ volume }),
  setLayoutMode: (layoutMode) => set({ layoutMode }),

  addCustomStream: (customStream) =>
    set((state) => {
      const existing = state.allStreams.find((s) => s.id === customStream.id);
      const updatedAll = existing
        ? state.allStreams
        : [customStream, ...state.allStreams];

      const previousFocus = state.focusedStreamId;
      const nextSecondaries = previousFocus
        ? [previousFocus, ...state.secondaryStreamIds.filter((id) => id !== customStream.id)].slice(0, 3)
        : state.secondaryStreamIds;

      return {
        allStreams: updatedAll,
        focusedStreamId: customStream.id,
        secondaryStreamIds: nextSecondaries,
      };
    }),

  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
}));
