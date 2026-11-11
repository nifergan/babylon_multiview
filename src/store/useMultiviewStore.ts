import { create } from 'zustand';
import { LiveStream, CategoryId, PlatformFilter, CountryFilter } from '@/types/stream';
import { Language } from '@/i18n/translations';

export type LayoutMode = 'asymmetric' | 'quad' | 'hero';

export interface WatchHistoryEntry {
  stream: LiveStream;
  watchedAt: string;
}

interface MultiviewStore {
  language: Language;
  activeCategory: CategoryId;
  activePlatform: PlatformFilter;
  activeCountry: CountryFilter;
  allStreams: LiveStream[];
  focusedStreamId: string | null;
  secondaryStreamIds: string[];
  tapeStreamIds: string[];
  bookmarkedIds: string[];
  watchHistory: WatchHistoryEntry[];
  unavailableStreamIds: string[];
  verifiedStreamIds: string[];
  isLoading: boolean;
  error: string | null;
  volume: number;
  isMuted: boolean;
  layoutMode: LayoutMode;
  audioHoverPreview: boolean;

  setLanguage: (language: Language) => void;
  setCategory: (category: CategoryId) => void;
  setPlatform: (platform: PlatformFilter) => void;
  setCountry: (country: CountryFilter) => void;
  setStreams: (streams: LiveStream[]) => void;
  promoteToFocus: (streamId: string) => void;
  advanceToNextStream: () => LiveStream | null;
  removeUnavailableStream: (streamId: string) => void;
  markStreamVerified: (streamId: string) => void;
  markStreamBlocked: (streamId: string) => void;
  setBlockedStreamIds: (ids: string[]) => void;
  setVerifiedStreamIds: (ids: string[]) => void;
  toggleBookmark: (streamId: string) => void;
  setBookmarks: (ids: string[]) => void;
  clearHistory: () => void;
  toggleMute: () => void;
  setVolume: (volume: number) => void;
  setLayoutMode: (mode: LayoutMode) => void;
  toggleAudioHoverPreview: () => void;
  addCustomStream: (stream: LiveStream) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

const formatNowTime = () => {
  const now = new Date();
  return now.toTimeString().substring(0, 8);
};

export const useMultiviewStore = create<MultiviewStore>((set, get) => ({
  language: 'fr',
  activeCategory: 'world',
  activePlatform: 'all',
  activeCountry: 'ALL',
  allStreams: [],
  focusedStreamId: null,
  secondaryStreamIds: [],
  tapeStreamIds: [],
  bookmarkedIds: [],
  watchHistory: [],
  unavailableStreamIds: [],
  verifiedStreamIds: [],
  isLoading: false,
  error: null,
  volume: 75,
  isMuted: false,
  layoutMode: 'asymmetric',
  audioHoverPreview: false,

  setLanguage: (language) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('multiview_lang', language);
      } catch {
        // Ignore quota error
      }
    }
    set({ language });
  },

  setCategory: (category) =>
    set((state) => {
      if (state.activeCategory === category) return state;
      // When explicitly switching category, reset focus so the new category's top stream is shown
      return { activeCategory: category, focusedStreamId: null, secondaryStreamIds: [] };
    }),

  setPlatform: (platform) =>
    set((state) => {
      if (state.activePlatform === platform) return state;
      return { activePlatform: platform, focusedStreamId: null, secondaryStreamIds: [] };
    }),

  setCountry: (country) =>
    set((state) => {
      if (state.activeCountry === country) return state;
      // When explicitly switching country, reset focus and secondaries
      // so the new country's top streams immediately take over the screens!
      return { activeCountry: country, focusedStreamId: null, secondaryStreamIds: [] };
    }),

  setStreams: (streams) => {
    if (!streams.length) return;

    set((state) => {
      // Filter out any known unavailable streams (e.g. embed-blocked AFP or 404 videos)
      const sanitized = streams.filter((s) => !state.unavailableStreamIds.includes(s.id));
      const usableStreams = sanitized.length > 0 ? sanitized : streams;

      // 1. Determine if we should keep the currently playing video (focusedStreamId)
      const currentFocusId = state.focusedStreamId;
      const currentFocusStream = state.allStreams.find((s) => s.id === currentFocusId);

      // Check if current focused stream is valid (must match selected country if specified)
      const matchesCountry = state.activeCountry === 'ALL' || currentFocusStream?.country === state.activeCountry;
      const hasValidCurrentFocus = Boolean(
        currentFocusId &&
          matchesCountry &&
          !state.unavailableStreamIds.includes(currentFocusId) &&
          (usableStreams.some((s) => s.id === currentFocusId) || currentFocusStream)
      );

      // Prioritize verified streams for primary slots
      const isVerified = (id: string) => {
        const str = usableStreams.find((s) => s.id === id);
        return Boolean(str?.verified || state.verifiedStreamIds.includes(id));
      };

      const sortedUsable = [...usableStreams].sort((a, b) => {
        const aV = isVerified(a.id) ? 1 : 0;
        const bV = isVerified(b.id) ? 1 : 0;
        return bV - aV;
      });

      const nextFocusId = hasValidCurrentFocus
        ? currentFocusId!
        : sortedUsable[0]?.id || usableStreams[0]?.id || null;

      // 2. Ensure allStreams contains the currently focused stream and any active secondaries
      const combinedAllStreams = [...usableStreams];
      if (currentFocusStream && !combinedAllStreams.some((s) => s.id === currentFocusStream.id)) {
        combinedAllStreams.push(currentFocusStream);
      }

      for (const secId of state.secondaryStreamIds) {
        const secStream = state.allStreams.find((s) => s.id === secId);
        if (secStream && !combinedAllStreams.some((s) => s.id === secStream.id)) {
          combinedAllStreams.push(secStream);
        }
      }

      // 3. Determine secondaryStreamIds:
      // Preserve existing secondary monitors if already populated AND matching the selected country
      const existingSecondaries = state.secondaryStreamIds.filter(
        (id) =>
          id !== nextFocusId &&
          !state.unavailableStreamIds.includes(id) &&
          (state.activeCountry === 'ALL' || state.allStreams.find((s) => s.id === id)?.country === state.activeCountry)
      );
      const candidateNewIds = sortedUsable
        .map((s) => s.id)
        .filter((id) => id !== nextFocusId && !existingSecondaries.includes(id));

      let nextSecondaries: string[] = [];
      if (existingSecondaries.length === 3) {
        nextSecondaries = existingSecondaries;
      } else {
        nextSecondaries = [...existingSecondaries, ...candidateNewIds].slice(0, 3);
      }

      // 4. Determine tapeStreamIds (the filmstrip queue):
      // All other streams from combinedAllStreams that are not in focus and not in secondaries
      const activeIds = new Set([nextFocusId, ...nextSecondaries]);
      const nextTape = combinedAllStreams
        .map((s) => s.id)
        .filter((id) => !activeIds.has(id) && !state.unavailableStreamIds.includes(id));

      // 5. Watch history: only update when focus actually changes or on first load
      const focusStreamObj = combinedAllStreams.find((s) => s.id === nextFocusId);
      const isNewFocus =
        focusStreamObj &&
        (!state.watchHistory.length || state.watchHistory[0]?.stream.id !== nextFocusId);
      const nextHistory = isNewFocus
        ? [
            { stream: focusStreamObj, watchedAt: formatNowTime() },
            ...state.watchHistory.filter((h) => h.stream.id !== nextFocusId),
          ].slice(0, 25)
        : state.watchHistory;

      return {
        allStreams: combinedAllStreams,
        focusedStreamId: nextFocusId,
        secondaryStreamIds: nextSecondaries,
        tapeStreamIds: nextTape,
        watchHistory: nextHistory,
      };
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

      const targetStream = state.allStreams.find((s) => s.id === newFocusId);
      const nextHistory = targetStream
        ? [
            { stream: targetStream, watchedAt: formatNowTime() },
            ...state.watchHistory.filter((h) => h.stream.id !== newFocusId),
          ].slice(0, 25)
        : state.watchHistory;

      return {
        focusedStreamId: newFocusId,
        secondaryStreamIds: nextSecondaries,
        tapeStreamIds: nextTape,
        watchHistory: nextHistory,
      };
    }),

  advanceToNextStream: () => {
    const state = get();
    const { focusedStreamId, secondaryStreamIds, tapeStreamIds, allStreams } = state;

    // Pick next stream from secondary[0] or tape[0]
    const nextFocusId = secondaryStreamIds[0] || tapeStreamIds[0] || null;
    if (!nextFocusId || nextFocusId === focusedStreamId) return null;

    // Rotate queue like a continuous conveyor belt:
    // - secondary[0] becomes the new Master Focus
    // - remaining secondaries + tape[0] fill the 3 secondary monitors
    // - finished focusedStreamId goes to the END of tapeStreamIds so we never ping-pong back to it immediately
    const remainingSecondaries = secondaryStreamIds.slice(1);
    const remainingTape = secondaryStreamIds.length > 0 ? [...tapeStreamIds] : tapeStreamIds.slice(1);

    if (remainingSecondaries.length < 3 && remainingTape.length > 0) {
      const pullFromTape = remainingTape.shift()!;
      remainingSecondaries.push(pullFromTape);
    }

    if (focusedStreamId && !remainingTape.includes(focusedStreamId) && !remainingSecondaries.includes(focusedStreamId)) {
      remainingTape.push(focusedStreamId);
    }

    const nextStreamObj = allStreams.find((s) => s.id === nextFocusId) || null;
    const nextHistory = nextStreamObj
      ? [
          { stream: nextStreamObj, watchedAt: formatNowTime() },
          ...state.watchHistory.filter((h) => h.stream.id !== nextFocusId),
        ].slice(0, 25)
      : state.watchHistory;

    set({
      focusedStreamId: nextFocusId,
      secondaryStreamIds: remainingSecondaries,
      tapeStreamIds: remainingTape,
      watchHistory: nextHistory,
    });

    return nextStreamObj;
  },

  removeUnavailableStream: (streamId: string) => {
    const state = get();
    // Protect verified streams and active focus stream from accidental blacklisting
    if (state.verifiedStreamIds.includes(streamId) || state.focusedStreamId === streamId) {
      return;
    }
    const nextUnavailable = [...new Set([...state.unavailableStreamIds, streamId])];

    const isSecondary = state.secondaryStreamIds.includes(streamId);

    const filteredAll = state.allStreams.filter((s) => s.id !== streamId);
    const filteredTape = state.tapeStreamIds.filter((id) => id !== streamId);
    const nextSecondaries = state.secondaryStreamIds.filter((id) => id !== streamId);

    // If a secondary monitor failed, immediately pull a replacement from the tape
    if (isSecondary && filteredTape.length > 0) {
      const pull = filteredTape.shift()!;
      nextSecondaries.push(pull);
    }

    set({
      allStreams: filteredAll,
      secondaryStreamIds: nextSecondaries,
      tapeStreamIds: filteredTape,
      unavailableStreamIds: nextUnavailable,
    });
  },

  markStreamVerified: (streamId: string) => {
    set((state) => {
      if (state.verifiedStreamIds.includes(streamId)) return state;
      const nextVerified = [...state.verifiedStreamIds, streamId];
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('multiview_verified_ids', JSON.stringify(nextVerified));
        } catch {
          // Ignore quota error
        }
      }
      return { verifiedStreamIds: nextVerified };
    });
  },

  markStreamBlocked: (streamId: string) => {
    get().removeUnavailableStream(streamId);
  },

  setBlockedStreamIds: (ids: string[]) =>
    set((state) => ({
      unavailableStreamIds: [...new Set([...state.unavailableStreamIds, ...ids])].filter(
        (id) => !state.verifiedStreamIds.includes(id)
      ),
    })),

  setVerifiedStreamIds: (ids: string[]) =>
    set((state) => {
      const nextVerified = [...new Set([...state.verifiedStreamIds, ...ids])];
      return {
        verifiedStreamIds: nextVerified,
        unavailableStreamIds: state.unavailableStreamIds.filter((id) => !nextVerified.includes(id)),
      };
    }),

  toggleBookmark: (streamId) =>
    set((state) => {
      const exists = state.bookmarkedIds.includes(streamId);
      const next = exists
        ? state.bookmarkedIds.filter((id) => id !== streamId)
        : [...state.bookmarkedIds, streamId];
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('multilive_bookmarks', JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
      }
      return { bookmarkedIds: next };
    }),

  setBookmarks: (ids) => set({ bookmarkedIds: ids }),
  clearHistory: () => set({ watchHistory: [] }),

  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  setVolume: (volume) => set({ volume }),
  setLayoutMode: (layoutMode) => set({ layoutMode }),
  toggleAudioHoverPreview: () => set((state) => ({ audioHoverPreview: !state.audioHoverPreview })),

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

      const nextHistory = [
        { stream: customStream, watchedAt: formatNowTime() },
        ...state.watchHistory.filter((h) => h.stream.id !== customStream.id),
      ].slice(0, 25);

      return {
        allStreams: updatedAll,
        focusedStreamId: customStream.id,
        secondaryStreamIds: nextSecondaries,
        watchHistory: nextHistory,
      };
    }),

  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
}));
