# SYSTEM ARCHITECTURE • MULTIVIEW PRO

This document outlines the complete architectural design, technology stack, data lifecycle, non-destructive synchronization mechanisms, and real-time self-healing protocols of **Multiview Pro**.

---

## 1. Overview & Core Principles

```
+-----------------------------------------------------------------------------------+
|                        TOP TICKER (Continuous Rolling 1h Dispatch)                |
+-----------------------------------+-----------------------------------------------+
| NAVIGATION (9 THEMATIC SECTORS)   |              OBSERVATION MATRIX               |
| - World News                      |  +--------------------+  +------------------+ |
| - Defense & Geopolitics           |  | MONITOR 01 (Sub)   |  |                  | |
| - Economy & Markets               |  +--------------------+  |                  | |
| - Tech & Innovation               |  | MONITOR 02 (Sub)   |  |  MASTER          | |
| - Space & Science                 |  +--------------------+  |  FOCUS           | |
| - Culture & Documentaries         |  | MONITOR 03 (Sub)   |  |  (Primary)       | |
| - Gaming & Esports                |  +--------------------+  |                  | |
| - Music & Live Sessions           |                          +------------------+ |
| - Sports & Competitions           |                                               |
| - Platform & Country Filters      |                                               |
| - Bookmarks & Watch History       |                                               |
+-----------------------------------+-----------------------------------------------+
| BOTTOM FILMSTRIP (16:9 Thumbnails, infinite marquee, hover-to-pause & search)     |
+-----------------------------------------------------------------------------------+
```

### Core Principles:
1. **Global Zero-Scroll Layout**: The application strictly fits within `100vw` and `100vh`, providing a multi-monitor broadcast control room experience without parasitic scrollbars.
2. **Optimized Dual-Platform Support**: Targeted, high-performance integration of **YouTube** and **Twitch** (with automatic dynamic `parent=...` parameter configuration for Twitch across any hostname, and complete elimination of legacy Dailymotion and raw HLS).
3. **Once-Verified Persistent Cache**: Once a stream is verified or played successfully, its status is recorded in persistent local storage (`multiview_verified_ids`). It starts instantly without blocking control overlays.
4. **Non-Destructive Auto-Replacement**: Only streams with genuine embed restrictions (YouTube error codes 100, 101, 150) that fail *before* playback begins are replaced. No working stream is ever discarded due to ad-blockers or transient network hiccups.
5. **Shorts / Reels Loop Detection**: Endlessly looping vertical shorts (< 60s) are detected when reaching completion (`curr >= dur - 1.2s`) or looping back to zero (`curr < 2.0s` after playing 80%), auto-advancing to the next stream.
6. **Instant Country & Regional Switching**: Clicking a country tab (`setCountry`) immediately updates the active focus and secondary viewports to broadcast that country's top streams (France, Israel, USA, UK, Germany, etc.).
7. **Zero-Jump Background Sync**: During automatic 5-minute news refreshes, the video currently playing on the master focus monitor remains active and is never interrupted.
8. **Real-Time Self-Healing**: Automated detection of restricted videos with immediate, seamless replacement from the tape queue without user interruption. Active and verified streams benefit from complete immunity against accidental removal.
9. **Universal Keyboard Ergonomics**: Native support for AZERTY physical keys (`&`, `é`, `"`) and QWERTY (`1`, `2`, `3`), combined with generic navigation keys (<kbd>Arrow Right</kbd>, <kbd>Space</kbd>, <kbd>Tab</kbd>, <kbd>Arrows Up/Down</kbd>).
10. **16:9 Uncropped Thumbnails & Hover-to-Pause**: The bottom filmstrip displays complete 16:9 previews with zero clipping, pausing marquee animation on mouse hover.
11. **High-Legibility Typography & High-Res Favicon**: Powered by **IBM Plex Sans** and custom studio icons.

---

## 2. Error Detection & Secure Self-Healing Protocol

```mermaid
flowchart TD
    A["StreamPlayer Component"] -->|Strict IFrame Isolation| B["Message Filter"]
    B -->|Fatal codes 100/101/150 before start only| C["removeUnavailableStream"]
    C --> D{"Stream in Focus or Verified?"}
    D -->|Yes : Total Immunity| E["Preserve & Continue Playing"]
    D -->|No : Secondary replacement| F["Replace Secondary Monitor via Queue Tape"]
```

In [`src/components/StreamPlayer.tsx`](file:///home/karl/git/multilive/src/components/StreamPlayer.tsx) and [`src/store/useMultiviewStore.ts`](file:///home/karl/git/multilive/src/store/useMultiviewStore.ts):
1. **Strict IFrame Isolation (`event.source === iframe.contentWindow`)**: Each player listens exclusively to postMessages emitted by its own iframe. Secondary monitor events or errors can never leak into the master focus player.
2. **Ad-Blocker False Positive Protection**: Only fatal YouTube embed codes (100, 101, 150) arriving **before** playback begins are treated as unplayable. Once a stream has started (`hasActuallyStartedRef === true`), ad-blocker script blocks (such as uBlock Origin or Brave Shields blocking telemetry/ad URLs) can never discard the video.
3. **Master Focus Immunity**: An active stream on the primary focus viewport is protected from accidental deletion.

---

## 3. Genuine Video Completion & Queue Conveyor Belt

To prevent premature cutoffs:
1. **Absolute Protection for 24/7 Live Streams (`isLive === true`)**: Continuous live news streams never end and never trigger auto-advance, running uninterrupted.
2. **Genuine VOD Completion**:
   ```typescript
   const isGenuineEnd =
     hasActuallyStartedRef.current &&
     dur > 10 &&
     played >= dur - 3.5;
   ```
   Auto-advance triggers only when playback has genuinely reached within 3.5 seconds of the video's total duration, preventing pre-roll ads (at 15 seconds) from terminating long videos.
3. **Short / Reel Format (duration <= 60s only)**: Loop detection (`played >= dur * 0.8 && curr < 2.0`) is strictly scoped to short videos to prevent looping without affecting standard long videos.
4. **Queue Conveyor Belt Rotation (`advanceToNextStream`)**:
   - The first secondary monitor moves to master focus.
   - The finished video is appended to the end of the filmstrip tape to prevent immediate re-triggering.
   - The freed secondary monitor slot is filled by the next stream from the tape queue.

---

## 4. Dual-Platform Data Pipeline (YouTube & Twitch)

```mermaid
flowchart LR
    subgraph Sources ["Media Sources"]
        Y["YouTube Atom RSS Feeds"]
        T["Twitch 24/7 Live Streams"]
    end

    subgraph ApiRoute ["API Route (/api/streams)"]
        P["Category & Country Filter"]
        C["5-Minute Memory Cache"]
        M["Verified Backup Matrix"]
    end

    subgraph Studio ["Frontend Studio"]
        Z["Zustand Store with Zero-Jump Sync"]
        V["Universal StreamPlayer"]
    end

    Y --> P
    T --> P
    P --> C
    C --> M
    M --> Z
    Z --> V
```

1. **YouTube**: Aggregates official XML Atom feeds from 20+ verified international news and media organizations without requiring an API key.
2. **Twitch**: Direct IFrame Player integration with automatic dynamic parent parameter configuration (`localhost`, local IP, or active domain) and verified 24/7 live channels across all thematic sectors (news, political debates, tech, space, esports, music, sports).

---

## 5. Keyboard Navigation & AZERTY/QWERTY Ergonomics

The global keyboard listener in [`src/app/page.tsx`](file:///home/karl/git/multilive/src/app/page.tsx) handles physical key codes independently of keyboard layout:
- **Physical Keys 1, 2, 3**: `e.code === 'Digit1'` (mapping to `&` on AZERTY, `1` on QWERTY), `Digit2` (`é`), `Digit3` (`"`).
- **Generic Navigation**: <kbd>Arrow Right ➡</kbd> or <kbd>Space</kbd> or <kbd>K</kbd> for next stream, <kbd>Tab</kbd> / <kbd>Arrows Up/Down</kbd> to cycle monitors.
- **Studio Shortcuts**:
  - <kbd>M</kbd>: Mute / Unmute audio.
  - <kbd>R</kbd>: Force immediate stream refresh.
  - <kbd>P</kbd>: Pause or resume the 5-minute auto-sync timer.
  - <kbd>N</kbd>: Toggle auto-advance on/off.
  - <kbd>Z</kbd>: Zen / Cinema borderless fullscreen mode.
  - <kbd>H</kbd>: Watch history drawer.
  - <kbd>S</kbd>: Toggle filmstrip marquee scroll vs. static view.
  - <kbd>L</kbd>: Toggle display layouts (`1+3 Asymmetric`, `Quad 2x2`, `Hero`).
