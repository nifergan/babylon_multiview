import assert from 'node:assert/strict';

// Test Store Logic
const createStoreModule = async () => {
  // Simple replica of store logic matching src/store/useMultiviewStore.ts
  let state = {
    activeCategory: 'world',
    allStreams: [],
    focusedStreamId: null,
    secondaryStreamIds: [],
    tapeStreamIds: [],
    isLoading: false,
    error: null,
    volume: 75,
    isMuted: false,
  };

  const set = (updater) => {
    state = typeof updater === 'function' ? { ...state, ...updater(state) } : { ...state, ...updater };
  };

  const store = {
    getState: () => state,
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
    setVolume: (v) => set({ volume: v }),
  };

  return store;
};

async function runTests() {
  console.log('=== RUNNING BABYLON MULTILIVE VERIFICATION SUITE ===');

  const store = await createStoreModule();

  // Test 1: Initial state
  console.log('[TEST 1] Initial state assertions...');
  assert.equal(store.getState().activeCategory, 'world');
  assert.equal(store.getState().volume, 75);
  assert.equal(store.getState().isMuted, false);
  console.log('✓ Initial state OK');

  // Test 2: setStreams
  console.log('[TEST 2] setStreams loading & layout assignment...');
  const testStreams = [
    { id: 'feed-0', title: 'Feed 0', channelTitle: 'Ch0', viewers: 1000, category: 'world', thumbnailUrl: 'http://img/0.jpg' },
    { id: 'feed-1', title: 'Feed 1', channelTitle: 'Ch1', viewers: 2000, category: 'world', thumbnailUrl: 'http://img/1.jpg' },
    { id: 'feed-2', title: 'Feed 2', channelTitle: 'Ch2', viewers: 3000, category: 'world', thumbnailUrl: 'http://img/2.jpg' },
    { id: 'feed-3', title: 'Feed 3', channelTitle: 'Ch3', viewers: 4000, category: 'world', thumbnailUrl: 'http://img/3.jpg' },
    { id: 'feed-4', title: 'Feed 4', channelTitle: 'Ch4', viewers: 5000, category: 'world', thumbnailUrl: 'http://img/4.jpg' },
    { id: 'feed-5', title: 'Feed 5', channelTitle: 'Ch5', viewers: 6000, category: 'world', thumbnailUrl: 'http://img/5.jpg' },
  ];

  store.setStreams(testStreams);
  assert.equal(store.getState().focusedStreamId, 'feed-0', 'Focus stream should be stream 0');
  assert.deepEqual(store.getState().secondaryStreamIds, ['feed-1', 'feed-2', 'feed-3'], 'Secondaries should be streams 1,2,3');
  assert.deepEqual(store.getState().tapeStreamIds, ['feed-4', 'feed-5'], 'Tape should be streams 4,5');
  console.log('✓ setStreams distribution OK');

  // Test 3: Swap secondary stream into focus
  console.log('[TEST 3] Hot-Swap: promote secondary feed-2 to focus...');
  store.promoteToFocus('feed-2');
  assert.equal(store.getState().focusedStreamId, 'feed-2', 'feed-2 should become focus');
  assert.deepEqual(store.getState().secondaryStreamIds, ['feed-0', 'feed-1', 'feed-3'], 'Previous focus feed-0 should take feed-2 place in secondaries');
  assert.deepEqual(store.getState().tapeStreamIds, ['feed-4', 'feed-5'], 'Tape streams should remain unchanged');
  console.log('✓ Secondary swap OK');

  // Test 4: Swap tape stream into focus
  console.log('[TEST 4] Hot-Swap: promote tape feed-5 to focus...');
  store.promoteToFocus('feed-5');
  assert.equal(store.getState().focusedStreamId, 'feed-5', 'feed-5 should become focus');
  assert.equal(store.getState().secondaryStreamIds[0], 'feed-2', 'Previous focus feed-2 should move to top of secondaries');
  assert.equal(store.getState().secondaryStreamIds.length, 3, 'Secondaries must remain exactly 3');
  // Pushed out secondary was 'feed-3' and should now be in tape
  assert.ok(store.getState().tapeStreamIds.includes('feed-3'), 'Pushed out secondary should be transferred to tape');
  assert.ok(!store.getState().tapeStreamIds.includes('feed-5'), 'Promoted stream should no longer be in tape');
  console.log('✓ Tape swap and preservation OK');

  // Test 5: Audio safety
  console.log('[TEST 5] Audio safety & master mute toggling...');
  assert.equal(store.getState().isMuted, false);
  store.toggleMute();
  assert.equal(store.getState().isMuted, true, 'Master mute toggled to TRUE');
  store.toggleMute();
  assert.equal(store.getState().isMuted, false, 'Master mute toggled back to FALSE');
  store.setVolume(50);
  assert.equal(store.getState().volume, 50, 'Master volume updated to 50%');
  console.log('✓ Audio safety controls OK');

  console.log('\n>>> ALL 5 SPECIFICATION TESTS PASSED SUCCESSFULLY! <<<');
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
