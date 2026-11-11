# 🌐 MULTIVIEW PRO • UNIVERSAL MULTI-STREAM STUDIO

> Professional multi-screen live audiovisual observation dashboard.  
> **Live Media Engine:** Continuous streams of the **latest breaking news and live broadcasts** from **YouTube** and **Twitch**, **bilingual English & French** with automatic browser language detection and an instant language switcher, **9 streamlined thematic categories**, **real-time self-healing for embed-restricted videos**, **rigorous auto-advance upon true video completion**, **compact unified UI controls**, and **universal AZERTY & QWERTY keyboard support**.

![Next.js](https://img.shields.io/badge/Next.js-16%2B-black.svg)
![React](https://img.shields.io/badge/React-19-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue.svg)
![Languages](https://img.shields.io/badge/Languages-English%20%7C%20Français-blue.svg)
![Platforms](https://img.shields.io/badge/Platforms-YouTube%20%7C%20Twitch-purple.svg)
![Typography](https://img.shields.io/badge/Typography-IBM%20Plex%20Sans-blue.svg)
![Keyboard](https://img.shields.io/badge/Keyboard-AZERTY%20%26%20QWERTY-green.svg)

<p align="center">
  <img src="screenshot.jpg" alt="MULTIVIEW PRO Interface" width="100%">
</p>

---

## ⚡ Key Features & Recent Enhancements

1. **Total Playback Stability & Elimination of Unwanted Video Skipping:**
   - **Strict IFrame Isolation (`event.source === iframe.contentWindow`):** Playback states, ad events, and errors from secondary monitors can no longer bleed into the main player. Each viewport operates in complete isolation.
   - **No Premature 15-Second Cutoffs:** Auto-advance strictly requires that recorded videos reach within 3.5 seconds of their actual total duration (`played >= dur - 3.5s`), preventing pre-roll ads from prematurely terminating a 10-minute report.
   - **24/7 Live Stream Protection (`isLive`):** Continuous live news channels never end and never trigger auto-advance, running uninterrupted.
   - **Main Stream Immunity & Ad-Block Tolerance:** Once playback starts, ad-blocker script blocks (uBlock, Brave) can never discard the video. Stale blocked IDs in local storage are automatically cleared on startup.

2. **Native Twitch 24/7 Engine & Verified Streams:**
   - **100% Functional Twitch Embeds:** Automatic dynamic configuration of Twitch's `parent` parameter (`window.location.hostname`, `localhost`, `127.0.0.1`), eliminating black screens.
   - **24/7 Twitch Streams Across All Categories:** Top live streams for News & Politics (**Samuel Étienne**, **Jean Massiet**, **HasanAbi**, **The Majority Report**), Tech (**Monstercat**), Space (**NASA TV Live**), Gaming & Esports (**OTP LoL**, **Solary**, **Kamet0**, **ESL CS**), and Music (**Lofi Girl Live**).
   - **Dual-Platform Filtering:** Dedicated view tabs (`ALL`, `YOUTUBE`, `TWITCH`) with automatic category backfilling to keep all screens populated.

3. **Instant Startup with No Blocking Control Overlay:**
   - Videos start immediately with native playback.
   - **Persistent Verification (`multiview_verified_ids`):** Once a stream is verified, its status is saved to local storage so it starts instantly without reverification.
   - Success status codes (`errorCode: 0`) are never confused with errors.

4. **YouTube Shorts / Reels Loop Detection & Seamless Auto-Advance:**
   - Detects the endless looping behavior of YouTube Shorts (< 60s) when reaching the end or looping back to second zero, advancing automatically to the next stream without user intervention.
   - Dedicated visual badge: `⚡ REEL • AUTO-NEXT`.

5. **Custom Studio Favicon & Clean UI:**
   - High-definition favicon icons (`favicon.png`, `icon.png`, `favicon.ico`) for browser tabs and bookmarks.
   - Clean titles with strictly zero double slashes (`//`) in category names, badges, or headers. Title is strictly unified as **MULTIVIEW PRO**.

6. **Full English / French Internationalization:**
   - Automatic browser language detection (`navigator.language`) on initial load.
   - Instant header toggle button (`EN` / `FR`) to switch the entire UI (categories, controls, modals, shortcuts, tooltips).
   - Saved in local storage (`multiview_lang`).

7. **Unified UI Controls & Next.js Indicator Removal:**
   - All header buttons standardized to `h-7` (28px) with `whitespace-nowrap` to prevent awkward wrapping on narrower displays.
   - Next.js development indicator disabled (`devIndicators: false`) and hidden via CSS for a clean studio experience.

8. **Instant Country & Regional Switching:**
   - Selecting a country tab (**FRANCE 🇫🇷**, **ISRAEL 🇮🇱**, **USA 🇺🇸**, **UK 🇬🇧**, **GERMANY 🇩🇪**, **GLOBAL 🌍**) immediately updates the active focus and secondary monitors with that nation's top broadcasts.
   - Full Israeli channel support: **i24NEWS Français**, **i24NEWS English**, **Kan 11 (כאן)**, **N12 News (חדשות 12)**, and **ILTV**.

9. **9 Thematic Sectors:**
   - 🌍 **World News**: France 24, Le Monde, BBC News, CBS, Reuters, Al Jazeera, Samuel Étienne, HasanAbi.
   - 🛡️ **Defense & Geopolitics**: Sky News, DW News, French Armed Forces, Euronews, The Majority Report.
   - 📈 **Economy & Markets**: BFM Business, Bloomberg TV, CNBC.
   - 💻 **Tech & Innovation**: HugoDécrypte, Science Étonnante, Underscore_, Monstercat 24/7.
   - 🚀 **Space & Science**: SpaceX Starbase, NASA Spaceflight, NASA TV Live 24/7.
   - 🎬 **Culture & Documentaries**: ARTE, investigative reporting & society.
   - 🎮 **Gaming & Esports**: Solary, Gotaga, ZeratoR, OTP LoL, Kamet0, ESL CS Pro.
   - 🎵 **Music & Live Sessions**: Cercle, NPR Tiny Desk, Lofi Girl Live 24/7.
   - 🏆 **Sports & Competitions**: L'Équipe, Red Bull Action Sports, Formula 1 Paddock.

---

## 🚀 Quickstart

### 1. Prerequisites
- **Node.js 20+** or **Docker**

### 2. Local Launch
```bash
# On Linux / macOS:
./start.sh

# On Windows:
start.bat
```
The studio will be available at: **[http://localhost:3000](http://localhost:3000)**

### 3. Docker Launch
```bash
docker compose up --build
```

---

## 🎮 Universal Keyboard Shortcuts

| Key | Action | Description |
| :---: | :--- | :--- |
| <kbd>1</kbd> or <kbd>&amp;</kbd> | **Promote Monitor 01** | Promotes 1st secondary monitor to master focus |
| <kbd>2</kbd> or <kbd>é</kbd> | **Promote Monitor 02** | Promotes 2nd secondary monitor to master focus |
| <kbd>3</kbd> or <kbd>&quot;</kbd> | **Promote Monitor 03** | Promotes 3rd secondary monitor to master focus |
| <kbd>➡</kbd> or <kbd>Space</kbd> or <kbd>K</kbd> | **Next Stream** | Immediately advances to the next stream in queue |
| <kbd>Tab</kbd> / <kbd>⬆</kbd> / <kbd>⬇</kbd> | **Cycle Monitors** | Cycles secondary monitors into the main view |
| <kbd>N</kbd> | **Auto-Advance Toggle** | Enables or disables automatic advance upon video completion |
| <kbd>Z</kbd> | **Zen / Cinema Mode** | Displays borderless fullscreen studio layout |
| <kbd>H</kbd> | **History** | Opens watch history panel |
| <kbd>S</kbd> | **Filmstrip Scroll** | Toggles infinite ticker marquee vs. static view |
| <kbd>P</kbd> | **Pause Sync** | Pauses or resumes the 5-minute background refresh |
| <kbd>M</kbd> | **Mute / Unmute** | Controls audio on the focused stream |
| <kbd>R</kbd> | **Refresh** | Forces an immediate feed refresh |
| <kbd>L</kbd> | **Layout Toggle** | Toggles between `1+3 Asymmetric`, `Quad 2x2`, and `Hero` |
| <kbd>?</kbd> | **Help Panel** | Opens the keyboard shortcut reference panel |

---

## 🧪 Verification & Test Suite

Multiview Pro includes a 13-point specification test suite validating store state, auto-advance mechanics, AZERTY/QWERTY key mapping, regional filtering, Short loop detection, and iframe isolation:

```bash
npm test
```

Production build verification:
```bash
npm run build
```

---

## 📄 License

MIT License. Designed and engineered for high-performance live audiovisual monitoring.
