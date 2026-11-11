# 📐 ARCHITECTURE TECHNIQUE // BABYLON MULTILIVE

> Document de référence de l'architecture logicielle, des flux de données et des protocoles de communication de l'application **Babylon Multilive**.

---

## 1. Vue d'Ensemble & Principes Directeurs

L'architecture de Babylon Multilive est conçue autour de 4 impératifs majeurs :
1. **Zéro Scroll & Cadre Tactique Fixe (100vw / 100vh)** : L'application fonctionne comme un terminal d'observation militaire OSD sans ascenseur global de page.
2. **Hot-Swap sans Rechargement DOM** : Permuter un flux vidéo secondaire vers l'écran principal ne doit **jamais** provoquer la destruction ni le rechargement des iframes des autres flux.
3. **Sécurité Audio (Audio Safety)** : Un seul flux (le Hero Focus) a le droit d'émettre du son à un instant T. Tous les flux secondaires sont physiquement et logiciellement bridés en mode silencieux (`muted`).
4. **Économie de Bande Passante & Quotas** :
   - Flux secondaires bridés en basse résolution (`144p` / `tiny`).
   - Route API d'ingestion protégée par un cache in-memory avec TTL horodaté.
   - Mode de repli (Fallback Mock) autonome en cas d'absence de clé API externe.

---

## 2. Diagramme d'Architecture des Composants

Le schéma ci-dessous illustre la hiérarchie des composants React et leur liaison avec le bus d'état Zustand :

```mermaid
graph TD
    subgraph UI_Shell [UI Shell - Next.js App Router]
        Layout["RootLayout (app/layout.tsx)<br/>- CRT Overlay Layer<br/>- Global Dark Canvas"]
        Page["BabylonMultiviewPage (app/page.tsx)<br/>- Hotkey Listener<br/>- Clock Synchronizer"]
        Header["Header & Ticker<br/>- Telemetry Ticker<br/>- Layout Selector<br/>- Master Audio Slider"]
        Sidebar["Left Sidebar<br/>- Category Selector<br/>- Telemetry Widget"]
        Grid["Observation Grid (1+3 / Quad / Hero)"]
        Filmstrip["Bottom Filmstrip<br/>- Discovered Buffer Tape<br/>- Quick Promotion"]
        Modal["Custom Target Ingest Modal"]
    end

    subgraph State_Management [Bus d'Événements Zustand]
        Store["useMultiviewStore (store/useMultiviewStore.ts)<br/>- activeCategory<br/>- focusedStreamId<br/>- secondaryStreamIds (3 items)<br/>- tapeStreamIds<br/>- volume & isMuted<br/>- layoutMode"]
    end

    subgraph Video_Players [Composants Lecteurs Tactiques]
        FocusPlayer["TacticalPlayer (Focus / Master)<br/>- Resolution: 1080p<br/>- Audio: Active / Unmuted<br/>- Key: stream.id"]
        SecPlayer1["TacticalPlayer (Monitor 01)<br/>- Resolution: 144p<br/>- Audio: Muted<br/>- Key: stream.id"]
        SecPlayer2["TacticalPlayer (Monitor 02)<br/>- Resolution: 144p<br/>- Audio: Muted<br/>- Key: stream.id"]
        SecPlayer3["TacticalPlayer (Monitor 03)<br/>- Resolution: 144p<br/>- Audio: Muted<br/>- Key: stream.id"]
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

## 3. Flux de Données & Ingestion API avec Cache

La route `/api/streams` protège les quotas de l'API YouTube Data v3 grâce à une couche de cache in-memory et un basculement résilient sans coupure :

```mermaid
sequenceDiagram
    autonumber
    actor User as Opérateur / Client
    participant Page as Frontend (page.tsx)
    participant API as Route API (/api/streams)
    participant Cache as In-Memory Cache (TTL: 120s)
    participant YouTube as YouTube Data API v3
    participant Fallback as Matrice de Secours (24/7 Lives)

    User->>Page: Sélectionne un Secteur (ex: 'world')
    Page->>API: GET /api/streams?category=world
    API->>Cache: Vérifie si entrée existe et âge < 120s

    alt Cache HIT (Entrée valide en mémoire)
        Cache-->>API: Données en cache
        API-->>Page: 200 OK { source: 'cache', streams: [...] }
    else Cache MISS (Pas de cache ou expiré)
        alt Clé YOUTUBE_API_KEY présente
            API->>YouTube: Requête v3 Search (live, maxResults: 8)
            alt Réponse YouTube 200 OK
                YouTube-->>API: Données des flux en direct
                API->>Cache: Sauvegarde { timestamp, data }
                API-->>Page: 200 OK { source: 'youtube_v3', streams: [...] }
            else Erreur YouTube (Quota dépassé ou réseau)
                API->>Fallback: Récupère flux de secours pour la catégorie
                API-->>Page: 200 OK { source: 'error_fallback', streams: [...] }
            end
        else Aucune clé API (Mode Résilient par défaut)
            API->>Fallback: Récupère flux vérifiés (Euronews, NASA, etc.)
            API->>Cache: Sauvegarde { timestamp, data }
            API-->>Page: 200 OK { source: 'fallback_mock', streams: [...] }
        end
    end

    Page->>Page: useMultiviewStore.setStreams(streams)
    Note over Page: Répartition instantanée :<br/>Index 0 -> Focus<br/>Index 1..3 -> Secondaires<br/>Index 4..n -> Filmstrip Tape
```

---

## 4. Algorithme de Hot-Swap sans Rechargement de DOM

L'une des exigences fondamentales de la spécification est :
> *"Un clic sur une miniature promeut le flux au centre sans reconstruire le DOM des autres lecteurs."*

### Pourquoi les iframes redémarrent-elles habituellement ?
Dans les navigateurs web, lorsqu'un élément `<iframe>` est déplacé à un autre endroit de l'arbre DOM, le navigateur détruit son contexte d'exécution et recharge complètement l'URL embarquée.

### La Solution Implémentée dans Babylon Multilive :
1. **Conteneurs Dédiés avec Clés d'Identité Stables** :
   - Chaque lecteur `TacticalPlayer` utilise l'identifiant unique du flux comme clé React (`key={stream.id}`).
   - Lorsque le flux du Moniteur 01 est promu au Focus :
     - Le flux du Moniteur 01 devient le `focusedStream`.
     - L'ancien `focusedStream` prend la position du Moniteur 01.
     - **Les Moniteurs 02 et 03 conservent exactement leurs clés et leurs positions DOM** : React ne touche pas à leurs éléments, et leurs lecteurs continuent de tourner en direct sans la moindre interruption d'une milliseconde.
2. **Conservation de l'Intégrité de la File (File Tape / Filmstrip)** :
   - Lorsqu'un flux est promu depuis le ruban inférieur (`tapeStreamIds`), le flux secondaire qui est éjecté de la mosaïque (le 4ème) est automatiquement réinjecté en tête du ruban inférieur (`tapeStreamIds`). **Aucun flux n'est perdu lors des permutations.**

```typescript
// Algorithme de permutation du store (src/store/useMultiviewStore.ts)
promoteToFocus: (newFocusId) =>
  set((state) => {
    if (state.focusedStreamId === newFocusId) return state;

    const previousFocus = state.focusedStreamId;
    const filteredSecondaries = state.secondaryStreamIds.filter((id) => id !== newFocusId);
    const filteredTape = state.tapeStreamIds.filter((id) => id !== newFocusId);

    // L'ancien Focus prend la première place disponible des secondaires
    const candidateSecondaries = previousFocus
      ? [previousFocus, ...filteredSecondaries]
      : filteredSecondaries;

    // Strictement 3 secondaires maintenus
    const nextSecondaries = candidateSecondaries.slice(0, 3);
    const pushedOut = candidateSecondaries.slice(3);

    // Les éléments sortants sont préservés dans le ruban
    const nextTape = pushedOut.length > 0
      ? [...pushedOut, ...filteredTape.filter((id) => !pushedOut.includes(id))]
      : filteredTape;

    return {
      focusedStreamId: newFocusId,
      secondaryStreamIds: nextSecondaries,
      tapeStreamIds: nextTape,
    };
  });
```

---

## 5. Protocole IFrame & Découplage Audio / Qualité

La communication avec les lecteurs vidéo YouTube s'effectue via l'API HTML5 `postMessage` avec protocole JSON :

```mermaid
sequenceDiagram
    participant Player as TacticalPlayer (React)
    participant Iframe as IFrame YouTube (contentWindow)

    Note over Player,Iframe: Initialisation Embed (enablejsapi=1)

    alt isFocus === true (Master Feed)
        Player->>Iframe: postMessage { func: 'setPlaybackQuality', args: ['highres'] }
        alt isMuted === false
            Player->>Iframe: postMessage { func: 'unMute', args: [] }
            Player->>Iframe: postMessage { func: 'setVolume', args: [volume] }
        else isMuted === true
            Player->>Iframe: postMessage { func: 'mute', args: [] }
        end
    else isFocus === false (Passive Monitor)
        Player->>Iframe: postMessage { func: 'setPlaybackQuality', args: ['tiny'] }
        Player->>Iframe: postMessage { func: 'mute', args: [] }
    end
```

### Avantages Majeurs :
- **Bande passante divisée par 4** : Les 3 flux secondaires tournent en résolution `tiny` (144p/240p), limitant drastiquement la consommation réseau et l'utilisation du GPU.
- **Audio Safety Absolu** : Même si un flux secondaire tente d'émettre un son, l'Iframe est forcée en `mute=1` à l'initialisation et maintenue en sourdine via `postMessage`.

---

## 6. Structure Complète du Code Source

```
multilive/
├── .env.example                 # Modèle de variables d'environnement
├── .env.local                   # Clé YouTube et TTL de cache
├── AGENTS.md                    # Règles spécifiques à l'agent Next.js
├── ARCHITECTURE.md              # Documentation technique d'architecture (ce fichier)
├── README.md                    # Guide utilisateur et d'exécution rapide
├── eslint.config.mjs            # Configuration ESLint Next.js 16
├── next.config.ts               # Configuration du compilateur Turbopack
├── package.json                 # Scripts (-H 0.0.0.0 -p 3000) et dépendances
├── tsconfig.json                # Configuration TypeScript strict (alias @/*)
├── scripts/
│   └── verify-spec.mjs          # Suite de validation automatisée des 5 critères
└── src/
    ├── types/
    │   └── stream.ts            # Interfaces TypeScript (LiveStream, CategoryId)
    ├── store/
    │   └── useMultiviewStore.ts # Store Zustand découplé (Audio, Layout, Swap)
    ├── components/
    │   └── TacticalPlayer.tsx   # Lecteur YouTube avec OSD Babylon et postMessage
    └── app/
        ├── api/
        │   └── streams/
        │       └── route.ts     # Ingestion YouTube v3 avec Cache TTL 120s & Fallback
        ├── globals.css          # Esthétique Babylon A.D. (Scanlines, CRT, Ticker)
        ├── layout.tsx           # Layout racine avec calque CRT semi-transparent
        └── page.tsx             # Shell de commande, raccourcis clavier et mosaïque
```

---

## 7. Validation des Critères de la Spécification

La conformité avec la spécification a été validée via la suite de tests automatisée `npm test` :

| Test | Assertion Validée | Fichier Responsable |
| :---: | :--- | :--- |
| **01** | Initialisation de l'état du store, volume à 75%, catégorie 'world' | [`useMultiviewStore.ts`](src/store/useMultiviewStore.ts) |
| **02** | Répartition exacte : 1 Focus, 3 Secondaires, N Ruban | [`useMultiviewStore.ts`](src/store/useMultiviewStore.ts) |
| **03** | Hot-Swap instantané secondaire <-> Hero sans perte de position | [`useMultiviewStore.ts`](src/store/useMultiviewStore.ts) |
| **04** | Promotion depuis le ruban avec conservation des flux éjectés | [`useMultiviewStore.ts`](src/store/useMultiviewStore.ts) |
| **05** | Audio Safety : Mute/Unmute et niveau de volume unifié | [`TacticalPlayer.tsx`](src/components/TacticalPlayer.tsx) |

