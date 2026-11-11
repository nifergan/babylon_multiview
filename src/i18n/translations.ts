export type CategoryId =
  | 'world'
  | 'conflict'
  | 'economy'
  | 'tech'
  | 'space'
  | 'culture'
  | 'gaming'
  | 'music'
  | 'sports';

export type PlatformFilter = 'all' | 'youtube' | 'twitch';

export type CountryFilter =
  | 'ALL'
  | 'FR'
  | 'US'
  | 'UK'
  | 'DE'
  | 'JP'
  | 'IN'
  | 'QA'
  | 'IL'
  | 'GLOBAL';

export type Language = 'fr' | 'en';

export interface Translations {
  appTitle: string;
  tickerTag: string;
  tickerIntro: string;
  tickerCycle: string;
  tickerContinuous: string;
  syncIn: string;
  syncPaused: string;
  srcLabel: string;
  categoriesTitle: string;
  windowInfo: string;
  telemetry: {
    layout: string;
    autoSync: string;
    syncInterval: string;
    window: string;
    lastHour: string;
    platform: string;
    bookmarks: string;
    networkStatus: string;
  };
  buttons: {
    favorites: string;
    soloHover: string;
    autoNext: string;
    next: string;
    addFeed: string;
    refresh: string;
    refreshing: string;
    mute: string;
    muted: string;
    help: string;
    cinemaMode: string;
    history: string;
  };
  filmstrip: {
    title: string;
    searchPlaceholder: string;
    scrollAuto: string;
    scrollFixed: string;
    clickToEnlarge: string;
    sub: string;
    focus: string;
  };
  platforms: Record<PlatformFilter, string>;
  countries: Record<CountryFilter, string>;
  categories: Record<CategoryId, { label: string; sublabel: string }>;
  modals: {
    add: {
      title: string;
      platformLabel: string;
      urlLabel: string;
      titleLabel: string;
      channelLabel: string;
      cancel: string;
      submit: string;
      invalidUrl: string;
    };
    help: {
      title: string;
      desc: string;
      mon1: string;
      mon2: string;
      mon3: string;
      nextVid: string;
      cycleMon: string;
      zen: string;
      hist: string;
      mute: string;
      refresh: string;
      pauseSync: string;
      autoNextToggle: string;
      scrollToggle: string;
      layoutToggle: string;
      close: string;
    };
    history: {
      title: string;
      empty: string;
      clear: string;
      watchedAt: string;
      close: string;
    };
  };
  player: {
    mainFocus: string;
    monitor: string;
    promoteToFocus: string;
    views: string;
    verifying: string;
    verifyingShield: string;
    reelBadge: string;
    geoBlocked: string;
  };
  notifications: {
    autoNextNotice: (title: string) => string;
    manualSkipNotice: (title: string) => string;
  };
}

export const translations: Record<Language, Translations> = {
  fr: {
    appTitle: 'MULTIVIEW PRO',
    tickerTag: 'ACTU EN DIRECT',
    tickerIntro: 'DERNIÈRES VIDÉOS & REPORTAGES PARUS DANS L\'HEURE',
    tickerCycle: 'CYCLE ACTUALISATION : TOUTES LES 5 MINUTES',
    tickerContinuous: 'STUDIO MULTI-FLUX • VEILLE CONTINUE EN DIRECT',
    syncIn: 'SYNC DANS',
    syncPaused: 'EN PAUSE',
    srcLabel: 'SRC',
    categoriesTitle: 'SECTEURS D\'ACTUALITÉ',
    windowInfo: '1H ROLL',
    telemetry: {
      layout: 'DISPOSITION',
      autoSync: 'CYCLE AUTO-SYNC',
      syncInterval: '5 MINUTES',
      window: 'FENÊTRE INFO',
      lastHour: 'DERNIÈRE 1H',
      platform: 'PLATEFORME',
      bookmarks: 'FAVORIS ÉPINGLÉS',
      networkStatus: 'FLUX ACTIFS EN LIGNE',
    },
    buttons: {
      favorites: 'Favoris',
      soloHover: 'Solo Survol',
      autoNext: 'Auto-Next',
      next: 'Suivant',
      addFeed: '+ Cible',
      refresh: 'Actualiser',
      refreshing: 'Sync...',
      mute: 'Son',
      muted: 'Muet',
      help: 'Raccourcis clavier',
      cinemaMode: 'Mode Cinéma',
      history: 'Historique',
    },
    filmstrip: {
      title: 'VIDÉOS RÉCENTES',
      searchPlaceholder: 'Filtrer (titre, chaîne, sujet)...',
      scrollAuto: 'DÉFILEMENT : AUTO (SURVOL = PAUSE)',
      scrollFixed: 'DÉFILEMENT : FIXE',
      clickToEnlarge: 'CLIQUEZ POUR AFFICHER EN GRAND',
      sub: 'SUB',
      focus: 'FOCUS',
    },
    platforms: {
      all: 'TOUS',
      youtube: 'YOUTUBE',
      twitch: 'TWITCH',
    },
    countries: {
      ALL: 'TOUS PAYS',
      FR: 'FRANCE',
      IL: 'ISRAËL',
      US: 'USA',
      UK: 'UK',
      DE: 'ALLEMAGNE',
      JP: 'ASIE',
      QA: 'MOYEN-ORIENT',
      IN: 'INDE',
      GLOBAL: 'INTERNATIONAL',
    },
    categories: {
      world: {
        label: 'Actualités Monde',
        sublabel: 'France 24, Le Monde, BBC & Reuters',
      },
      conflict: {
        label: 'Défense & Géopolitique',
        sublabel: 'Sky News, DW, Armée FR & Analyses',
      },
      economy: {
        label: 'Économie & Marchés',
        sublabel: 'BFM Business, Bloomberg & CNBC',
      },
      tech: {
        label: 'Tech & Innovation',
        sublabel: 'IA, Cyber, Sciences & Underscore',
      },
      space: {
        label: 'Espace & Science',
        sublabel: 'Starbase SpaceX, NASA & Découverte',
      },
      culture: {
        label: 'Culture & Documentaires',
        sublabel: 'ARTE, Grands reportages & Société',
      },
      gaming: {
        label: 'Gaming & Esports',
        sublabel: 'Solary, Gotaga, ZeratoR & OTP',
      },
      music: {
        label: 'Musique & Sessions Live',
        sublabel: 'Cercle, NPR Tiny Desk & Lofi',
      },
      sports: {
        label: 'Sports & Compétitions',
        sublabel: 'L\'Équipe, Red Bull & Formule 1',
      },
    },
    modals: {
      add: {
        title: 'INJECTER UN FLUX VIDÉO OU LIVE',
        platformLabel: 'Plateforme cible',
        urlLabel: 'URL ou identifiant de la vidéo / chaîne',
        titleLabel: 'Titre du reportage / Vidéo (Optionnel)',
        channelLabel: 'Nom de la chaîne / Rédaction (Optionnel)',
        cancel: 'ANNULER',
        submit: 'DÉPLOYER LA CIBLE',
        invalidUrl: 'Veuillez entrer une URL valide (YouTube ou Twitch) ou un identifiant de chaîne/vidéo.',
      },
      help: {
        title: 'RACCOURCIS CLAVIER (AZERTY & QWERTY)',
        desc: 'Les raccourcis fonctionnent automatiquement avec la disposition AZERTY française (touches &, é, ") et QWERTY, ainsi qu\'avec les touches de navigation universelles.',
        mon1: 'Promouvoir Moniteur 01 en Focus',
        mon2: 'Promouvoir Moniteur 02 en Focus',
        mon3: 'Promouvoir Moniteur 03 en Focus',
        nextVid: 'Vidéo Suivante (Enchaînement immédiat)',
        cycleMon: 'Parcourir / Permuter les Moniteurs',
        zen: 'Mode Cinéma / Épuré (Zen View)',
        hist: 'Historique de visionnage',
        mute: 'Couper / Rétablir le Son Master',
        refresh: 'Actualiser les Flux Immédiatement',
        pauseSync: 'Pause / Reprendre l\'Actualisation 5 Min',
        autoNextToggle: 'Activer / Couper l\'Enchaînement Auto',
        scrollToggle: 'Activer / Figer le Défilement du Filmstrip',
        layoutToggle: 'Changer la Disposition (1+3 / Quad / Hero)',
        close: 'FERMER',
      },
      history: {
        title: 'HISTORIQUE DE VISIONNAGE RÉCENT',
        empty: 'Aucune vidéo dans l\'historique de visionnage pour le moment.',
        clear: 'Effacer',
        watchedAt: 'Vu à',
        close: 'FERMER',
      },
    },
    player: {
      mainFocus: 'DIRECT PRINCIPAL',
      monitor: 'MONITEUR',
      promoteToFocus: 'METTRE EN FOCUS',
      views: 'vues',
      verifying: 'CONTRÔLE DU FLUX...',
      verifyingShield: 'VÉRIFICATION DU DIRECT EN COURS',
      reelBadge: 'REEL • SUIVANT AUTO',
      geoBlocked: 'VIDÉO NON DISPONIBLE DANS CETTE RÉGION • REMPLACEMENT IMMÉDIAT',
    },
    notifications: {
      autoNextNotice: (title: string) => `FIN DE VIDÉO • ENCHAÎNEMENT SUIVANT : ${title}`,
      manualSkipNotice: (title: string) => `PASSAGE MANUEL • VIDÉO SUIVANTE : ${title}`,
    },
  },
  en: {
    appTitle: 'MULTIVIEW PRO',
    tickerTag: 'LIVE NEWS',
    tickerIntro: 'LATEST VIDEOS & REPORTS FROM THE PAST HOUR',
    tickerCycle: 'REFRESH CYCLE: EVERY 5 MINUTES',
    tickerContinuous: 'MULTIVIEW STUDIO • CONTINUOUS LIVE MONITORING',
    syncIn: 'SYNC IN',
    syncPaused: 'PAUSED',
    srcLabel: 'SRC',
    categoriesTitle: 'NEWS CATEGORIES',
    windowInfo: '1H ROLL',
    telemetry: {
      layout: 'LAYOUT',
      autoSync: 'AUTO-SYNC CYCLE',
      syncInterval: '5 MINUTES',
      window: 'TIME WINDOW',
      lastHour: 'LAST 1 HOUR',
      platform: 'PLATFORM',
      bookmarks: 'BOOKMARKED FEEDS',
      networkStatus: 'ACTIVE FEEDS ONLINE',
    },
    buttons: {
      favorites: 'Favorites',
      soloHover: 'Solo Hover',
      autoNext: 'Auto-Next',
      next: 'Next',
      addFeed: '+ Feed',
      refresh: 'Refresh',
      refreshing: 'Syncing...',
      mute: 'Audio',
      muted: 'Muted',
      help: 'Keyboard Shortcuts',
      cinemaMode: 'Cinema Mode',
      history: 'History',
    },
    filmstrip: {
      title: 'RECENT VIDEOS',
      searchPlaceholder: 'Filter (title, channel, topic)...',
      scrollAuto: 'SCROLL: AUTO (HOVER = PAUSE)',
      scrollFixed: 'SCROLL: FIXED',
      clickToEnlarge: 'CLICK TO EXPAND TO MASTER',
      sub: 'SUB',
      focus: 'FOCUS',
    },
    platforms: {
      all: 'ALL',
      youtube: 'YOUTUBE',
      twitch: 'TWITCH',
    },
    countries: {
      ALL: 'ALL COUNTRIES',
      FR: 'FRANCE',
      IL: 'ISRAEL',
      US: 'USA',
      UK: 'UK',
      DE: 'GERMANY',
      JP: 'ASIA',
      QA: 'MIDDLE EAST',
      IN: 'INDIA',
      GLOBAL: 'GLOBAL',
    },
    categories: {
      world: {
        label: 'World News',
        sublabel: 'France 24, Le Monde, BBC & Reuters',
      },
      conflict: {
        label: 'Defense & Geopolitics',
        sublabel: 'Sky News, DW, French Military & Intel',
      },
      economy: {
        label: 'Economy & Markets',
        sublabel: 'BFM Business, Bloomberg & CNBC',
      },
      tech: {
        label: 'Tech & Innovation',
        sublabel: 'AI, Cyber, Science & Underscore',
      },
      space: {
        label: 'Space & Science',
        sublabel: 'Starbase SpaceX, NASA & Exploration',
      },
      culture: {
        label: 'Culture & Documentaries',
        sublabel: 'ARTE, Investigative Reports & Society',
      },
      gaming: {
        label: 'Gaming & Esports',
        sublabel: 'Solary, Gotaga, ZeratoR & OTP',
      },
      music: {
        label: 'Music & Live Sessions',
        sublabel: 'Cercle, NPR Tiny Desk & Lofi Live',
      },
      sports: {
        label: 'Sports & Competitions',
        sublabel: 'L\'Équipe, Red Bull & Formula 1',
      },
    },
    modals: {
      add: {
        title: 'INJECT VIDEO FEED OR LIVE STREAM',
        platformLabel: 'Target Platform',
        urlLabel: 'Video / Channel URL or ID',
        titleLabel: 'Report / Video Title (Optional)',
        channelLabel: 'Channel / News Desk Name (Optional)',
        cancel: 'CANCEL',
        submit: 'DEPLOY STREAM',
        invalidUrl: 'Please enter a valid URL (YouTube or Twitch) or channel/video ID.',
      },
      help: {
        title: 'KEYBOARD SHORTCUTS (AZERTY & QWERTY)',
        desc: 'Shortcuts work natively with French AZERTY physical keys (&, é, ") and QWERTY, as well as universal navigation keys.',
        mon1: 'Promote Monitor 01 to Focus',
        mon2: 'Promote Monitor 02 to Focus',
        mon3: 'Promote Monitor 03 to Focus',
        nextVid: 'Next Video (Instant Skip)',
        cycleMon: 'Cycle / Swap Secondary Monitors',
        zen: 'Cinema / Clean View (Zen View)',
        hist: 'Watch History',
        mute: 'Mute / Unmute Master Audio',
        refresh: 'Refresh Feeds Immediately',
        pauseSync: 'Pause / Resume 5-Min Sync',
        autoNextToggle: 'Toggle Auto-Next Conveyor',
        scrollToggle: 'Toggle Filmstrip Auto-Scroll',
        layoutToggle: 'Cycle Layout (1+3 / Quad / Hero)',
        close: 'CLOSE',
      },
      history: {
        title: 'RECENT WATCH HISTORY',
        empty: 'No videos in watch history yet.',
        clear: 'Clear',
        watchedAt: 'Watched at',
        close: 'CLOSE',
      },
    },
    player: {
      mainFocus: 'MAIN FOCUS',
      monitor: 'MONITOR',
      promoteToFocus: 'PROMOTE TO FOCUS',
      views: 'views',
      verifying: 'VERIFYING STREAM...',
      verifyingShield: 'PRE-FLIGHT FEED VERIFICATION',
      reelBadge: 'REEL • AUTO-NEXT',
      geoBlocked: 'VIDEO RESTRICTED IN THIS REGION • AUTO REPLACING',
    },
    notifications: {
      autoNextNotice: (title: string) => `VIDEO ENDED • ADVANCING TO NEXT: ${title}`,
      manualSkipNotice: (title: string) => `MANUAL SKIP • NEXT VIDEO: ${title}`,
    },
  },
};
