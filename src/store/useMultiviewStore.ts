import { create } from 'zustand';
import { LiveStream, CategoryId } from '@/types/stream';

interface MultiviewStore {
  activeCategory: CategoryId;
  allStreams: LiveStream[];
  focusedStreamId: string | null;
  secondaryStreamIds: string[];
  tapeStreamIds: string[];
  isLoading: boolean;
  error: string | null;
  volume: number;
  isMuted: boolean;

  setCategory: (category: CategoryId) => void;
  setStreams: (streams: LiveStream[]) => void;
  promoteToFocus: (streamId: string) => void;
  toggleMute: () => void;
  setVolume: (volume: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useMultiviewStore = create<MultiviewStore>((set) => ({
  activeCategory: 'world',
  allStreams: [],
  focusedStreamId: null,
  secondaryStreamIds: [],
  tapeStreamIds: [],
  isLoading: false,
  error: null,
  volume: 75,
  isMuted: false,

  setCategory: (category) => set({ activeCategory: category }),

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
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
}));
