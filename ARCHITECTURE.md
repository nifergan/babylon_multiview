# 📐 ARCHITECTURE TECHNIQUE // BABYLON MULTILIVE (YOUTUBE & TWITCH)

> Document de référence de l'architecture logicielle, des protocoles de communication et du moteur hybride **YouTube Live & Twitch** de l'application **Babylon Multilive**.

---

## 1. Vue d'Ensemble & Principes Directeurs

1. **Affichage Tactique Haute Précision (Crisp Clear OSD)** : Interface sombre à haute lisibilité sans filtre CRT dégradant, avec cadre 100vw / 100vh sans ascenseur global.
2. **Moteur Hybride Multi-Plateforme (YouTube & Twitch)** :
   - Support natif des embeds **YouTube IFrame API** et **Twitch Interactive Player**.
   - Sélecteur de plateforme à la volée (`TOUS`, `YOUTUBE`, `TWITCH`) sans interruption de lecture.
3. **Hot-Swap sans Rechargement de DOM** : Permuter un flux secondaire vers le Hero s'effectue sans détruire ni reconstruire les éléments DOM des autres lecteurs.
4. **Sécurité Audio (Audio Safety)** : Seul le flux Master Focus émet du son ; tous les lecteurs secondaires restent strictement en silencieux (`muted`).
5. **Résilience & Disponibilité France 🇫🇷** : Matrice de repli permanente basée sur des flux 100% compatibles et libres de droits d'intégration en France (France 24, OTP LoL, Solary, SpaceX Starbase, Lofi Girl, ARTE).

---

## 2. Diagramme d'Architecture des Composants

```mermaid
graph TD
    subgraph UI_Shell [UI Shell - Next.js App Router]
        Layout["RootLayout (app/layout.tsx)<br/>- Global Dark Canvas"]
        Page["BabylonMultiviewPage (app/page.tsx)<br/>- Hotkey Listener<br/>- Platform Switcher (All / YT / Twitch)"]
        Header["Header & Ticker<br/>- Dual Platform Ticker<br/>- Layout Selector<br/>- Master Audio Slider"]
        Sidebar["Left Sidebar<br/>- Category Selector (World, Conflict, Tech, Gaming, Space)"]
        Grid["Observation Grid (1+3 / Quad / Hero)"]
        Filmstrip["Bottom Filmstrip<br/>- YouTube & Twitch Thumbnails<br/>- Quick Promotion"]
        Modal["Custom Target Ingest Modal<br/>- Auto-detection YouTube & Twitch"]
    end

    subgraph State_Management [Bus d'Événements Zustand]
        Store["useMultiviewStore (store/useMultiviewStore.ts)<br/>- activeCategory<br/>- activePlatform (all / youtube / twitch)<br/>- focusedStreamId<br/>- secondaryStreamIds (3 items)<br/>- tapeStreamIds<br/>- volume & isMuted<br/>- layoutMode"]
    end

    subgraph Video_Players [Composants Lecteurs Tactiques Multi-Plateforme]
        FocusPlayer["TacticalPlayer (Focus / Master)<br/>- YouTube or Twitch Embed<br/>- Audio: Active / Unmuted<br/>- Key: stream.id"]
        SecPlayer1["TacticalPlayer (Monitor 01)<br/>- Audio: Muted<br/>- Key: stream.id"]
        SecPlayer2["TacticalPlayer (Monitor 02)<br/>- Audio: Muted<br/>- Key: stream.id"]
        SecPlayer3["TacticalPlayer (Monitor 03)<br/>- Audio: Muted<br/>- Key: stream.id"]
    end

    Layout --> Page
    Page --> Header
    Page --> Sidebar
    Page --> Grid
    Page --> Filmstrip
    Page --> Modal

    Grid --> FocusPlayer
    Grid --> SecPlayer1
    Grid --> SecPlayer2
    Grid --> SecPlayer3

    Page <-->|Actions & Selectors| Store
    FocusPlayer <-->|Audio & Volume Sync| Store
    SecPlayer1 -->|promoteToFocus| Store
    SecPlayer2 -->|promoteToFocus| Store
    SecPlayer3 -->|promoteToFocus| Store
    Filmstrip -->|promoteToFocus| Store
    Modal -->|addCustomStream| Store
```

---

## 3. Protocoles d'Intégration Vidéo : YouTube & Twitch

### A. Intégration YouTube IFrame API
- **URL :** `https://www.youtube.com/embed/{videoId}?enablejsapi=1&autoplay=1&mute={0|1}&controls={0|1}&origin={origin}`
- **Contrôle via `postMessage` :**
  - Secondaires : `setPlaybackQuality('tiny')` et `mute`.
  - Focus : `setPlaybackQuality('highres')`, `unMute`, `setVolume(volume)`.

### B. Intégration Twitch Interactive Player
- **URL :** `https://player.twitch.tv/?channel={channel}&parent={hostname}&parent=localhost&parent=127.0.0.1&autoplay=true&muted={true|false}&controls={true|false}`
- **Gestion des parents :** Le paramètre `parent` est dynamiquement dérivé de `window.location.hostname` (avec fallback sur `localhost` et `127.0.0.1`) pour garantir un affichage sans blocage de sécurité Twitch CSP.

---

## 4. Algorithme de Hot-Swap sans Rechargement de DOM

Lorsque l'opérateur clique sur un moniteur passif :
1. Le composant `TacticalPlayer` conserve son identifiant unique comme clé React (`key={stream.id}`).
2. React procède à une réconciliation fine sans reconstruire les autres composants enfants dont les clés n'ont pas changé.
3. Les flux secondaires non concernés par la permutation poursuivent leur lecture continue en temps réel.
4. L'élément secondaire sortant est préservé dans la file `tapeStreamIds` du bandeau inférieur.

---

## 5. Matrice des Flux Français & Internationaux

| Catégorie | Plateforme | Chaîne / Identifiant | Description |
| :---: | :---: | :--- | :--- |
| **World** | YouTube | `h3MuIUNCCzI` | France 24 Français en Direct 24/7 |
| **World** | Twitch | `artefr` | ARTE France en Direct (Culture & Docs) |
| **World** | YouTube | `w_Ma8oQLmSM` | EarthCam Times Square NYC 4K |
| **Conflict** | YouTube | `h3MuIUNCCzI` | France 24 - Crises & Géopolitique |
| **Conflict** | YouTube | `9M02Pnctz_U` | Sky News Live - Veille Stratégique |
| **Conflict** | Twitch | `eslcs_fr` | ESL CS France - Tournois & Opérations |
| **Tech** | YouTube | `jfKfPfyJRdk` | Lofi Girl France (Lyon) - Code & Chill Radio |
| **Tech** | YouTube | `4xDzrJKXOOY` | Synthwave Cyber Radio 24/7 |
| **Tech** | Twitch | `monstercat` | Monstercat EDM & Tech Waves |
| **Gaming** | Twitch | `otplol_` | OTP LoL - League of Legends France |
| **Gaming** | Twitch | `solary` | Solary Direct 24/7 Multi-Gaming France |
| **Gaming** | Twitch | `kamet0` | Karmine Corp / Kameto en Direct |
| **Space** | YouTube | `mhJRzQsLZGg` | Starbase Boca Chica Live - SpaceX Starship |
| **Space** | Twitch | `nasa` | NASA TV Live - Télémétrie Orbitale ISS |
