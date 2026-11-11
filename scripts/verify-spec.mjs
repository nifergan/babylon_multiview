import assert from 'node:assert/strict';

// Test Store Logic with YouTube & Twitch Multi-Platform Support
const createStoreModule = async () => {
  let state = {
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
  };

  const set = (updater) => {
    state = typeof updater === 'function' ? { ...state, ...updater(state) } : { ...state, ...updater };
  };

  const store = {
    getState: () => state,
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
    setVolume: (v) => set({ volume: v }),
  };

  return store;
};

async function runTests() {
  console.log('=== RUNNING BABYLON MULTILIVE VERIFICATION SUITE (FRANCE + TWITCH DUAL ENGINE) ===');

  const store = await createStoreModule();

  // Test 1: Initial state
  console.log('[TEST 1] Initial state assertions...');
  assert.equal(store.getState().activeCategory, 'world');
  assert.equal(store.getState().activePlatform, 'all');
  assert.equal(store.getState().volume, 75);
  assert.equal(store.getState().isMuted, false);
  console.log('✓ Initial state OK');

  // Test 2: setStreams with both YouTube and Twitch
  console.log('[TEST 2] setStreams loading & layout assignment with YouTube & Twitch...');
  const testStreams = [
    { id: 'h3MuIUNCCzI', title: 'France 24 Français', channelTitle: 'France 24', viewers: 18000, category: 'world', platform: 'youtube', thumbnailUrl: 'http://img/1.jpg' },
    { id: 'otplol_', title: 'OTP LoL France', channelTitle: 'OTP LoL', viewers: 42000, category: 'gaming', platform: 'twitch', thumbnailUrl: 'http://img/2.jpg' },
    { id: 'solary', title: 'Solary 24/7', channelTitle: 'Solary', viewers: 15000, category: 'gaming', platform: 'twitch', thumbnailUrl: 'http://img/3.jpg' },
    { id: 'mhJRzQsLZGg', title: 'Starbase Boca Chica Live', channelTitle: 'NASASpaceflight', viewers: 16000, category: 'space', platform: 'youtube', thumbnailUrl: 'http://img/4.jpg' },
    { id: 'jfKfPfyJRdk', title: 'Lofi Girl France', channelTitle: 'Lofi Girl', viewers: 35000, category: 'tech', platform: 'youtube', thumbnailUrl: 'http://img/5.jpg' },
    { id: 'artefr', title: 'ARTE France Direct', channelTitle: 'ARTEfr', viewers: 9000, category: 'world', platform: 'twitch', thumbnailUrl: 'http://img/6.jpg' },
  ];

  store.setStreams(testStreams);
  assert.equal(store.getState().focusedStreamId, 'h3MuIUNCCzI', 'Focus stream should be stream 0 (France 24)');
  assert.deepEqual(store.getState().secondaryStreamIds, ['otplol_', 'solary', 'mhJRzQsLZGg'], 'Secondaries should be streams 1,2,3');
  assert.deepEqual(store.getState().tapeStreamIds, ['jfKfPfyJRdk', 'artefr'], 'Tape should be streams 4,5');
  console.log('✓ setStreams distribution OK');

  // Test 3: Swap Twitch stream into focus
  console.log('[TEST 3] Hot-Swap: promote Twitch feed otplol_ to focus...');
  store.promoteToFocus('otplol_');
  assert.equal(store.getState().focusedStreamId, 'otplol_', 'otplol_ (Twitch) should become focus');
  assert.deepEqual(store.getState().secondaryStreamIds, ['h3MuIUNCCzI', 'solary', 'mhJRzQsLZGg'], 'Previous focus France 24 should take first place in secondaries');
  assert.deepEqual(store.getState().tapeStreamIds, ['jfKfPfyJRdk', 'artefr'], 'Tape streams should remain unchanged');
  console.log('✓ Twitch hot-swap OK');

  // Test 4: Swap tape stream into focus
  console.log('[TEST 4] Hot-Swap: promote tape feed artefr to focus...');
  store.promoteToFocus('artefr');
  assert.equal(store.getState().focusedStreamId, 'artefr', 'artefr should become focus');
  assert.equal(store.getState().secondaryStreamIds[0], 'otplol_', 'Previous focus otplol_ should move to top of secondaries');
  assert.equal(store.getState().secondaryStreamIds.length, 3, 'Secondaries must remain exactly 3');
  assert.ok(store.getState().tapeStreamIds.includes('mhJRzQsLZGg'), 'Pushed out secondary should be transferred to tape');
  assert.ok(!store.getState().tapeStreamIds.includes('artefr'), 'Promoted stream should no longer be in tape');
  console.log('✓ Tape swap and preservation OK');

  // Test 5: Audio safety
  console.log('[TEST 5] Audio safety & master mute toggling...');
  assert.equal(store.getState().isMuted, false);
  store.toggleMute();
  assert.equal(store.getState().isMuted, true, 'Master mute toggled to TRUE');
  store.toggleMute();
  assert.equal(store.getState().isMuted, false, 'Master mute toggled back to FALSE');
  store.setVolume(60);
  assert.equal(store.getState().volume, 60, 'Master volume updated to 60%');
  console.log('✓ Audio safety controls OK');

  console.log('\n>>> ALL 5 SPECIFICATION TESTS PASSED SUCCESSFULLY! <<<');
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
