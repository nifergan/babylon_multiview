# 🛰️ BABYLON MULTILIVE // DUAL TACTICAL STREAMING (YOUTUBE & TWITCH)

> Dashboard tactique de surveillance multi-flux **YouTube Live & Twitch** inspiré de l'interface du film ***Babylon A.D.***

![Next.js](https://img.shields.io/badge/Next.js-16%2B-black.svg)
![React](https://img.shields.io/badge/React-19-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue.svg)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-cyan.svg)
![Twitch & YouTube](https://img.shields.io/badge/Streams-YouTube%20%2B%20Twitch-purple.svg)

---

## ⚡ Nouveautés & Moteur Hybride YouTube + Twitch

- **Affichage Ultra-Net (Crisp Cyber HUD) :** Le filtre cathodique / CRT a été intégralement retiré pour offrir une netteté d'image maximale sans trame gênante.
- **Playlist 100% Fonctionnelle en France 🇫🇷 :** Remplacement des flux instables par des directs permanents vérifiés et libres d'accès en France (France 24 Direct 24/7, OTP LoL, Solary, Starbase SpaceX 4K, Lofi Girl France, ARTE, Samuel Étienne).
- **Moteur Hybride Twitch & YouTube avec Sélecteur de Plateforme :**
  - Boutons de filtre instantanés dans la barre supérieure : **`TOUS`**, **`YOUTUBE`**, **`TWITCH`**.
  - Vous pouvez observer des flux YouTube et Twitch côte-à-côte dans la même mosaïque !
  - Badges distinctifs tactiques : `[🔴 YOUTUBE]` et `[🟣 TWITCH]`.
- **Injection Multi-Plateforme (`+ ADD TARGET`) :**
  - Collez un lien YouTube (`https://youtube.com/watch?v=...`) OU un lien Twitch (`https://twitch.tv/otplol_` ou simplement `otplol_`) pour déployer instantanément le flux en direct.

---

## 🚀 Démarrage Rapide

### 1. Prérequis
- **Node.js 20+** (requis par Next.js 16, ex: Node 20 ou Node 22).
- **npm** (inclus avec Node.js).
- Un navigateur web (Chrome, Firefox, Edge, Brave).

---

### 2. Lancement en 1 Clic

**Sous Linux / WSL2 / macOS :**
```bash
./start.sh
```

**Sous Windows :**
Double-cliquez sur `start.bat` (ou lancez `start.bat` dans un terminal).

**Ou manuellement :**
```bash
npm install
npm run dev
```

Ouvrez votre navigateur sur :  
👉 **[http://localhost:3000](http://localhost:3000)**

---

## 🎮 Guide Tactique de l'Opérateur

### 1. Le Sélecteur de Plateforme
Dans la barre d'outils supérieure :
- **`TOUS`** : Affiche un mix tactique des flux YouTube et Twitch dans la même grille.
- **`YOUTUBE`** : Filtre uniquement les directs YouTube (France 24, webcams 4K, Starbase SpaceX, Lofi Girl).
- **`TWITCH`** : Filtre uniquement les directs Twitch (OTP LoL, Solary, Kameto, Gotaga, ARTE, NASA TV).

---

### 2. Le « Hot-Swap » : Permuter un flux en 1 clic
- **Cliquez sur n'importe quel moniteur passif (ou sur une miniature du bandeau inférieur)** : il devient instantanément le flux Master Focus !
- L'ancien flux Master bascule automatiquement en moniteur secondaire, sans coupure ni rechargement des autres lecteurs.

---

### 3. Les Raccourcis Clavier Tactiques ⌨️

| Touche | Action | Description |
| :---: | :--- | :--- |
| <kbd>1</kbd> | **Promouvoir Moniteur 01** | Échange instantanément le Moniteur 01 avec le Master Focus |
| <kbd>2</kbd> | **Promouvoir Moniteur 02** | Échange instantanément le Moniteur 02 avec le Master Focus |
| <kbd>3</kbd> | **Promouvoir Moniteur 03** | Échange instantanément le Moniteur 03 avec le Master Focus |
| <kbd>M</kbd> | **Coupe-son Général (Mute)** | Coupe ou réactive le son du flux principal |
| <kbd>R</kbd> | **Actualiser les Flux** | Force une synchronisation avec les transpondeurs |
| <kbd>L</kbd> | **Changer de Disposition** | Alterne entre `1+3 MOSAIC`, `QUAD 2x2` et `FULL HERO` |
| <kbd>?</kbd> | **Aide Mémoire** | Affiche le rappel des touches en surimpression |

---

### 4. Les Secteurs d'Observation (Catégories)
Dans le panneau latéral gauche :
- **WORLD INTEL** : France 24 Direct, Times Square NYC 4K, Tokyo Shinjuku, ARTE France.
- **CONFLICT // DEFENSE** : Analyses géopolitiques internationales, Sky News, DW News.
- **TECH // CYBER** : Lofi Girl (Lyon, France), Synthwave Radio, Monstercat 24/7.
- **GAMING // ESPORTS** : OTP LoL, Solary Direct, Kameto, Gotaga Arena, Esports Arena.
- **SPACE // ORBITAL** : Starbase SpaceX Boca Chica (NASASpaceflight 4K), NASA TV, LabPadre.

---

### 5. Ingestion d'une Cible Personnalisée (`+ ADD TARGET`)
1. Cliquez sur le bouton rouge **`+ ADD TARGET`**.
2. Choisissez la plateforme (**YouTube** ou **Twitch**).
3. Entrez l'URL ou l'identifiant (ex: `https://twitch.tv/otplol_` ou `h3MuIUNCCzI`).
4. Cliquez sur **DÉPLOYER LA CIBLE** : le flux s'affiche immédiatement dans la mosaïque !

---

## 🛠️ Commandes Utiles

| Commande | Action |
| :--- | :--- |
| `npm run dev` | Lance le serveur de développement (`0.0.0.0:3000`) |
| `npm run build` | Compile l'application pour la production |
| `npm start` | Lance le serveur de production optimisé |
| `npm test` | Exécute la suite de tests automatisés (YouTube + Twitch) |
| `npm run lint` | Lance l'analyseur de code ESLint (0 erreur, 0 avertissement) |
