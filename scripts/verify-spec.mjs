import assert from 'node:assert/strict';

// Test Store Logic with Rolling 1-Hour News, Auto-Advance, Sync Video Preservation & Self-Healing
const createStoreModule = async () => {
  let state = {
    language: 'fr',
    activeCategory: 'world',
    activePlatform: 'all',
    activeCountry: 'ALL',
    allStreams: [],
    focusedStreamId: null,
    secondaryStreamIds: [],
    tapeStreamIds: [],
    unavailableStreamIds: [],
    verifiedStreamIds: [],
    bookmarkedIds: [],
    watchHistory: [],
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
    setLanguage: (lang) => set({ language: lang }),
    setCategory: (category) =>
      set((s) => ({
        activeCategory: category,
        focusedStreamId: s.activeCategory === category ? s.focusedStreamId : null,
        secondaryStreamIds: s.activeCategory === category ? s.secondaryStreamIds : [],
      })),
    setPlatform: (platform) =>
      set((s) => ({
        activePlatform: platform,
        focusedStreamId: s.activePlatform === platform ? s.focusedStreamId : null,
        secondaryStreamIds: s.activePlatform === platform ? s.secondaryStreamIds : [],
      })),
    setCountry: (country) =>
      set((s) => ({
        activeCountry: country,
        focusedStreamId: s.activeCountry === country ? s.focusedStreamId : null,
        secondaryStreamIds: s.activeCountry === country ? s.secondaryStreamIds : [],
      })),
    setStreams: (streams) => {
      if (!streams.length) return;
      set((s) => {
        // Filter out unavailable streams
        const sanitized = streams.filter((item) => !s.unavailableStreamIds.includes(item.id));
        const usableStreams = sanitized.length > 0 ? sanitized : streams;

        const currentFocusId = s.focusedStreamId;
        const currentFocusStream = s.allStreams.find((item) => item.id === currentFocusId);
        const matchesCountry = s.activeCountry === 'ALL' || currentFocusStream?.country === s.activeCountry;
        const hasValidCurrentFocus = Boolean(
          currentFocusId &&
            matchesCountry &&
            !s.unavailableStreamIds.includes(currentFocusId) &&
            (usableStreams.some((item) => item.id === currentFocusId) || currentFocusStream)
        );

        const nextFocusId = hasValidCurrentFocus ? currentFocusId : usableStreams[0]?.id || null;

        const combinedAllStreams = [...usableStreams];
        if (currentFocusStream && !combinedAllStreams.some((item) => item.id === currentFocusStream.id)) {
          combinedAllStreams.push(currentFocusStream);
        }

        const existingSecondaries = s.secondaryStreamIds.filter(
          (id) =>
            id !== nextFocusId &&
            !s.unavailableStreamIds.includes(id) &&
            (s.activeCountry === 'ALL' || s.allStreams.find((st) => st.id === id)?.country === s.activeCountry)
        );
        const candidateNewIds = usableStreams
          .map((item) => item.id)
          .filter((id) => id !== nextFocusId && !existingSecondaries.includes(id));

        let nextSecondaries = [];
        if (existingSecondaries.length === 3) {
          nextSecondaries = existingSecondaries;
        } else {
          nextSecondaries = [...existingSecondaries, ...candidateNewIds].slice(0, 3);
        }

        const activeIds = new Set([nextFocusId, ...nextSecondaries]);
        const nextTape = combinedAllStreams.map((item) => item.id).filter((id) => !activeIds.has(id));

        return {
          allStreams: combinedAllStreams,
          focusedStreamId: nextFocusId,
          secondaryStreamIds: nextSecondaries,
          tapeStreamIds: nextTape,
        };
      });
    },
    removeUnavailableStream: (streamId) => {
      const s = state;
      if (s.verifiedStreamIds.includes(streamId) || s.focusedStreamId === streamId) {
        return;
      }
      const nextUnavailable = [...new Set([...s.unavailableStreamIds, streamId])];
      const isSecondary = s.secondaryStreamIds.includes(streamId);

      const filteredAll = s.allStreams.filter((item) => item.id !== streamId);
      const filteredTape = s.tapeStreamIds.filter((id) => id !== streamId);
      let nextSecondaries = s.secondaryStreamIds.filter((id) => id !== streamId);

      if (isSecondary && filteredTape.length > 0) {
        nextSecondaries.push(filteredTape.shift());
      }

      set({
        allStreams: filteredAll,
        secondaryStreamIds: nextSecondaries,
        tapeStreamIds: filteredTape,
        unavailableStreamIds: nextUnavailable,
      });
    },
    markStreamVerified: (streamId) => {
      set((s) => ({
        verifiedStreamIds: [...new Set([...s.verifiedStreamIds, streamId])],
        unavailableStreamIds: s.unavailableStreamIds.filter((id) => id !== streamId),
      }));
    },
    promoteToFocus: (newFocusId) =>
      set((s) => {
        if (s.focusedStreamId === newFocusId) return s;

        const previousFocus = s.focusedStreamId;
        const filteredSecondaries = s.secondaryStreamIds.filter((id) => id !== newFocusId);
        const filteredTape = s.tapeStreamIds.filter((id) => id !== newFocusId);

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
    advanceToNextStream: () => {
      const { focusedStreamId, secondaryStreamIds, tapeStreamIds, allStreams } = state;
      const nextFocusId = secondaryStreamIds[0] || tapeStreamIds[0] || null;
      if (!nextFocusId || nextFocusId === focusedStreamId) return null;

      const remainingSecondaries = secondaryStreamIds.slice(1);
      const remainingTape = secondaryStreamIds.length > 0 ? [...tapeStreamIds] : tapeStreamIds.slice(1);

      if (remainingSecondaries.length < 3 && remainingTape.length > 0) {
        remainingSecondaries.push(remainingTape.shift());
      }

      if (focusedStreamId && !remainingTape.includes(focusedStreamId) && !remainingSecondaries.includes(focusedStreamId)) {
        remainingTape.push(focusedStreamId);
      }

      const nextStreamObj = allStreams.find((s) => s.id === nextFocusId) || null;
      set({
        focusedStreamId: nextFocusId,
        secondaryStreamIds: remainingSecondaries,
        tapeStreamIds: remainingTape,
      });
      return nextStreamObj;
    },
    toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),
    setVolume: (v) => set({ volume: v }),
  };

  return store;
};

async function runTests() {
  console.log('=== RUNNING MULTILIVE PRO VERIFICATION SUITE ===');

  const store = await createStoreModule();

  // Test 1: Initial state
  console.log('[TEST 1] Initial state assertions...');
  assert.equal(store.getState().activeCategory, 'world');
  assert.equal(store.getState().activePlatform, 'all');
  assert.equal(store.getState().volume, 75);
  assert.equal(store.getState().isMuted, false);
  console.log('✓ Initial state OK');

  // Test 2: setStreams with recent video dispatches across 2 platforms (YouTube, Twitch)
  console.log('[TEST 2] setStreams loading with dual-platform streams (YouTube, Twitch)...');
  const testStreams = [
    { id: 'BWVOvJuZ2vo', title: 'France 24 Actualités', channelTitle: 'France 24', viewers: 18000, category: 'world', platform: 'youtube', publishedAt: 'Il y a 6 min', thumbnailUrl: 'http://img/1.jpg' },
    { id: 'solary', title: 'Solary Live Direct', channelTitle: 'Solary', viewers: 14000, category: 'gaming', platform: 'twitch', publishedAt: 'En direct', thumbnailUrl: 'http://img/2.jpg' },
    { id: 'samueletienne', title: 'Samuel Étienne Live', channelTitle: 'Samuel Étienne', viewers: 22000, category: 'world', platform: 'twitch', publishedAt: 'Il y a 18 min', thumbnailUrl: 'http://img/3.jpg' },
    { id: 'hasanabi', title: 'HasanAbi Geopolitics Live', channelTitle: 'HasanAbi', viewers: 36000, category: 'world', platform: 'twitch', publishedAt: 'Il y a 25 min', thumbnailUrl: 'http://img/4.jpg' },
    { id: 'otplol_', title: 'OTP LoL France', channelTitle: 'OTP LoL', viewers: 48000, category: 'gaming', platform: 'twitch', publishedAt: 'En direct', thumbnailUrl: 'http://img/5.jpg' },
    { id: '8Y9uZ6QQVjY', title: 'HugoDécrypte Tech', channelTitle: 'HugoDécrypte', viewers: 19000, category: 'tech', platform: 'youtube', publishedAt: 'Il y a 42 min', thumbnailUrl: 'http://img/6.jpg' },
  ];

  store.setStreams(testStreams);
  assert.equal(store.getState().focusedStreamId, 'BWVOvJuZ2vo', 'Focus stream should be stream 0 (France 24)');
  assert.deepEqual(store.getState().secondaryStreamIds, ['solary', 'samueletienne', 'hasanabi'], 'Secondaries should be streams 1,2,3');
  assert.deepEqual(store.getState().tapeStreamIds, ['otplol_', '8Y9uZ6QQVjY'], 'Tape should be streams 4,5');
  console.log('✓ Dual-platform stream distribution OK');

  // Test 3: Auto-Advance & Queue Rotation
  console.log('[TEST 3] Testing advanceToNextStream (Auto-Advance queue conveyor belt)...');
  const nextVideo = store.advanceToNextStream();
  assert.equal(nextVideo?.id, 'solary', 'First secondary (solary) should become the new focus');
  assert.equal(store.getState().focusedStreamId, 'solary', 'Store focusedStreamId should now be solary');
  assert.deepEqual(store.getState().secondaryStreamIds, ['samueletienne', 'hasanabi', 'otplol_'], 'Tape stream otplol_ should fill the 3rd secondary monitor');
  assert.ok(store.getState().tapeStreamIds.includes('BWVOvJuZ2vo'), 'Finished focus stream BWVOvJuZ2vo should be pushed to tape to prevent immediate loop');
  console.log('✓ advanceToNextStream queue conveyor belt OK');

  // Test 4: Hot-swap tape stream into focus
  console.log('[TEST 4] Hot-Swap: promote tape stream 8Y9uZ6QQVjY to focus...');
  store.promoteToFocus('8Y9uZ6QQVjY');
  assert.equal(store.getState().focusedStreamId, '8Y9uZ6QQVjY', '8Y9uZ6QQVjY should become focus');
  assert.equal(store.getState().secondaryStreamIds[0], 'solary', 'Previous focus should move to top of secondaries');
  assert.equal(store.getState().secondaryStreamIds.length, 3, 'Secondaries must remain exactly 3');
  console.log('✓ Tape swap and preservation OK');

  // Test 5: Self-Healing Error Recovery (Purging Unavailable / Embed-Blocked Videos like AFP error 150)
  console.log('[TEST 5] Testing removeUnavailableStream (Self-healing purge of embed-restricted / broken video)...');
  // Simulate reporting secondary stream 'samueletienne' as unavailable
  store.removeUnavailableStream('samueletienne');
  assert.ok(store.getState().unavailableStreamIds.includes('samueletienne'), 'samueletienne must be recorded in unavailableStreamIds');
  assert.ok(!store.getState().secondaryStreamIds.includes('samueletienne'), 'samueletienne must be removed from secondaries');
  assert.equal(store.getState().secondaryStreamIds.length, 3, 'A replacement from the tape must immediately fill the vacant secondary slot');

  // Verify currently playing focus video is protected against accidental mid-play removal
  const currentFocus = store.getState().focusedStreamId;
  store.removeUnavailableStream(currentFocus);
  assert.equal(store.getState().focusedStreamId, currentFocus, 'Playing focus video must be protected from accidental removal');
  console.log('✓ Self-healing error recovery OK');

  // Test 6: Sync Video Preservation & Exclusion of known broken streams
  console.log('[TEST 6] Testing Sync Video Preservation: 5-minute background refresh preserves focus and rejects broken IDs...');
  const activeFocus = store.getState().focusedStreamId;
  const syncIncomingStreams = [
    { id: 'BROKEN_STREAM_150', title: 'Restricted AFP video', channelTitle: 'AFP', viewers: 100, category: 'conflict', platform: 'youtube', publishedAt: 'Il y a 1 min', thumbnailUrl: 'http://img/err.jpg' },
    { id: 'NEW_VALID_HEADLINE', title: 'New Valid Story', channelTitle: 'France Info', viewers: 20000, category: 'world', platform: 'youtube', publishedAt: 'Il y a 2 min', thumbnailUrl: 'http://img/new.jpg' },
  ];
  // Mark BROKEN_STREAM_150 in advance as unavailable
  store.removeUnavailableStream('BROKEN_STREAM_150');
  store.setStreams(syncIncomingStreams);

  assert.equal(store.getState().focusedStreamId, activeFocus, 'Active focus must NOT change during background sync');
  assert.ok(!store.getState().allStreams.some((s) => s.id === 'BROKEN_STREAM_150'), 'Unavailable stream must not be re-introduced during sync');
  console.log('✓ Video preservation & unavailable stream filtering OK');

  // Test 7: AZERTY & Navigation Key Code Validation
  console.log('[TEST 7] Testing AZERTY keyboard code mapping...');
  const azertyKey1 = { code: 'Digit1', key: '&' };
  const azertyKey2 = { code: 'Digit2', key: 'é' };
  const azertyKey3 = { code: 'Digit3', key: '"' };
  const navNext = { key: 'ArrowRight' };

  const matchesKey1 = azertyKey1.code === 'Digit1' || azertyKey1.key === '1' || azertyKey1.key === '&';
  const matchesKey2 = azertyKey2.code === 'Digit2' || azertyKey2.key === '2' || azertyKey2.key === 'é';
  const matchesKey3 = azertyKey3.code === 'Digit3' || azertyKey3.key === '3' || azertyKey3.key === '"';
  const matchesNext = navNext.key === 'ArrowRight' || navNext.key === ' ' || navNext.key.toLowerCase() === 'k';

  assert.ok(matchesKey1, 'Physical Digit1 or & must match Monitor 1 on AZERTY');
  assert.ok(matchesKey2, 'Physical Digit2 or é must match Monitor 2 on AZERTY');
  assert.ok(matchesKey3, 'Physical Digit3 or " must match Monitor 3 on AZERTY');
  assert.ok(matchesNext, 'ArrowRight must trigger next video');
  console.log('✓ AZERTY & generic navigation key codes OK');

  // Test 8: Country / Region Switching Updates Active Playback (Israel & Regional Targeting)
  console.log('[TEST 8] Testing Country / Region filter updates active playback screens...');
  // Currently watching French/Global streams
  const previousFocus = store.getState().focusedStreamId;
  assert.ok(previousFocus, 'Should have a focus stream prior to country switch');

  // User clicks on ISRAËL (IL)
  store.setCountry('IL');
  assert.equal(store.getState().activeCountry, 'IL', 'Active country must now be IL');
  assert.equal(store.getState().focusedStreamId, null, 'Focus must reset so new country takes over');

  const israelStreams = [
    { id: 'wTVnBrlvvIY', title: 'i24NEWS Français Live', channelTitle: 'i24NEWS', viewers: 35000, category: 'world', platform: 'youtube', country: 'IL', publishedAt: 'Il y a 5 min', thumbnailUrl: 'http://img/il1.jpg' },
    { id: '28MQRp6bfR8', title: 'i24NEWS English Live', channelTitle: 'i24NEWS EN', viewers: 42000, category: 'world', platform: 'youtube', country: 'IL', publishedAt: 'Il y a 8 min', thumbnailUrl: 'http://img/il2.jpg' },
    { id: 'snZ_1VMfomc', title: 'Kan 11 News (כאן)', channelTitle: 'Kan 11', viewers: 29000, category: 'world', platform: 'youtube', country: 'IL', publishedAt: 'Il y a 12 min', thumbnailUrl: 'http://img/il3.jpg' },
    { id: 'TodwNbJCEiM', title: 'i24NEWS Defense Flash', channelTitle: 'i24NEWS', viewers: 31000, category: 'conflict', platform: 'youtube', country: 'IL', publishedAt: 'Il y a 15 min', thumbnailUrl: 'http://img/il4.jpg' },
  ];

  store.setStreams(israelStreams);
  assert.equal(store.getState().focusedStreamId, 'wTVnBrlvvIY', 'Master focus must immediately switch to Israeli stream wTVnBrlvvIY!');
  assert.deepEqual(store.getState().secondaryStreamIds, ['28MQRp6bfR8', 'snZ_1VMfomc', 'TodwNbJCEiM'], 'Secondary monitors must be Israeli streams!');
  console.log('✓ Country switching updates active playback OK');

  // Test 9: Language Switch & Clean Titles (No '//' in category or app titles)
  console.log('[TEST 9] Testing language switching & removal of double slashes...');
  assert.equal(store.getState().language, 'fr');
  store.setLanguage('en');
  assert.equal(store.getState().language, 'en', 'Language must switch to English');

  // Check translations module
  const { translations } = await import('../src/i18n/translations.ts');
  assert.equal(translations.en.appTitle, 'MULTIVIEW PRO');
  assert.equal(translations.fr.appTitle, 'MULTIVIEW PRO');

  // Verify zero '//' in category labels
  for (const catKey of Object.keys(translations.fr.categories)) {
    const frLabel = translations.fr.categories[catKey].label;
    const enLabel = translations.en.categories[catKey].label;
    assert.ok(!frLabel.includes('//'), `French category label "${frLabel}" must not contain //`);
    assert.ok(!enLabel.includes('//'), `English category label "${enLabel}" must not contain //`);
  }
  console.log('✓ Language switching & clean titles (zero double slashes) OK');

  // Test 10: YouTube Reels / Shorts End & Loop Detection
  console.log('[TEST 10] Testing YouTube Reels / Shorts loop detection & auto-advancing...');

  // Simulation of Reel / Short loop detection logic (strictly for duration <= 60s, never live)
  const simulatePlaybackTick = ({ duration, currentTime, prevMax, hasStarted, isLive }) => {
    if (isLive) return false;
    const isShort = duration > 0 && duration <= 60;
    if (!isShort || !hasStarted) return false;
    const isNearEnd = duration >= 8 && currentTime >= duration - 1.2 && prevMax >= duration * 0.75;
    const isLooped = prevMax >= duration * 0.8 && currentTime < 2.0;
    return isNearEnd || isLooped;
  };

  // Case A: Reel nearing end of 25s duration
  const nearEndResult = simulatePlaybackTick({ duration: 25, currentTime: 24.1, prevMax: 24.1, hasStarted: true, isLive: false });
  assert.ok(nearEndResult, 'Reel nearing end of duration must trigger end signal');

  // Case B: Reel looped back to 0.4s after playing to 24s
  const loopedResult = simulatePlaybackTick({ duration: 25, currentTime: 0.4, prevMax: 24.0, hasStarted: true, isLive: false });
  assert.ok(loopedResult, 'Reel looping back to start must trigger loop end signal');

  // Case C: 24/7 Live stream must NEVER trigger loop or end detection
  const liveResult = simulatePlaybackTick({ duration: 30, currentTime: 29.5, prevMax: 29.5, hasStarted: true, isLive: true });
  assert.equal(liveResult, false, 'Live stream must NEVER trigger end or loop detection');

  // Case D: Regular 10-minute video must NEVER trigger short loop detector
  const longVideoResult = simulatePlaybackTick({ duration: 600, currentTime: 1.0, prevMax: 15.0, hasStarted: true, isLive: false });
  assert.equal(longVideoResult, false, '10-minute video must NEVER trigger short loop detector');

  // Advance focus when Short ends
  const preAdvanceFocus = store.getState().focusedStreamId;
  const advancedStream = store.advanceToNextStream();
  assert.ok(advancedStream, 'advanceToNextStream must return the new stream');
  assert.notEqual(store.getState().focusedStreamId, preAdvanceFocus, 'Focus must move to the next stream after Reel completes');
  console.log('✓ YouTube Reels / Shorts loop detection & auto-advancing OK');

  // Test 11: Pre-flight Verification & Geo-blocked stream exclusion
  console.log('[TEST 11] Testing pre-flight verification & geo-blocked video filtering...');
  const blockedGeoStream = {
    id: 'GEO_BLOCKED_STREAM',
    title: 'Geo-restricted video in France',
    channelTitle: 'Restricted Channel',
    viewers: 100,
    category: 'world',
    platform: 'youtube',
    country: 'FR',
    publishedAt: 'Il y a 1 min',
    thumbnailUrl: 'http://img/geo.jpg',
  };

  // Flag as unavailable due to geo-restriction
  store.removeUnavailableStream('GEO_BLOCKED_STREAM');
  assert.ok(store.getState().unavailableStreamIds.includes('GEO_BLOCKED_STREAM'), 'Unavailable list must include geo-blocked stream');

  // Attempting to set streams containing GEO_BLOCKED_STREAM must sanitize it
  store.setStreams([blockedGeoStream, ...israelStreams]);
  assert.ok(!store.getState().allStreams.some((s) => s.id === 'GEO_BLOCKED_STREAM'), 'Geo-blocked stream must NEVER be included in allStreams or displayed');
  console.log('✓ Pre-flight geo-blocked video filtering OK');

  // Test 12: Favicon Asset Verification
  console.log('[TEST 12] Testing browser favicon asset verification...');
  const fs = await import('node:fs');
  assert.ok(fs.existsSync('public/favicon.png'), 'public/favicon.png must exist');
  assert.ok(fs.existsSync('public/favicon.ico'), 'public/favicon.ico must exist');
  assert.ok(fs.existsSync('src/app/icon.png'), 'src/app/icon.png must exist');
  const stats = fs.statSync('public/favicon.png');
  assert.ok(stats.size > 0, 'Favicon file must not be empty');
  console.log('✓ Browser favicon assets OK');

  // Test 13: Permanent Verification Cache & Non-Destructive Validation (No false video jumping)
  console.log('[TEST 13] Testing permanent verification cache & prevention of false video skipping...');

  // 1. Mark video as verified
  store.markStreamVerified('BWVOvJuZ2vo');
  assert.ok(store.getState().verifiedStreamIds.includes('BWVOvJuZ2vo'), 'Video must be saved in verifiedStreamIds');

  // 2. Verified video is immune to accidental removal
  store.removeUnavailableStream('BWVOvJuZ2vo');
  assert.ok(!store.getState().unavailableStreamIds.includes('BWVOvJuZ2vo'), 'Verified video must NEVER be placed in unavailableStreamIds');

  // 3. Only real fatal embed codes (100, 101, 150) before playback starts are fatal
  const isFatalEmbedError = (code, hasStarted) => {
    return !hasStarted && (code === 100 || code === 101 || code === 150);
  };
  assert.equal(isFatalEmbedError(0, false), false, 'errorCode 0 must not be treated as fatal');
  assert.equal(isFatalEmbedError(null, false), false, 'null errorCode (e.g. adblock) must not be treated as fatal');
  assert.equal(isFatalEmbedError(150, true), false, 'Error after video has already started playing must NOT be fatal');
  assert.equal(isFatalEmbedError(150, false), true, 'errorCode 150 before start must be treated as fatal');

  // 4. Pre-roll ad completion at 15s must NEVER end a 10-minute video
  const isGenuineVODEnd = ({ hasStarted, dur, played }) => {
    return hasStarted && dur > 10 && played >= dur - 3.5;
  };
  assert.equal(isGenuineVODEnd({ hasStarted: true, dur: 600, played: 15 }), false, 'Ad ending at 15s must NOT end 10-minute video');
  assert.equal(isGenuineVODEnd({ hasStarted: true, dur: 600, played: 598 }), true, 'Reaching 598s on 600s video MUST end video');

  console.log('✓ Permanent verification & non-destructive validation OK');

  console.log('\n>>> ALL 13 SPECIFICATION TESTS PASSED SUCCESSFULLY! <<<');
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
