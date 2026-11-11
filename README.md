# 🛰️ BABYLON MULTILIVE // TACTICAL VIDEO RECON DASHBOARD

> Dashboard tactique de surveillance multi-flux YouTube Live inspiré de l'interface d'observation du film ***Babylon A.D.***

![License](https://img.shields.io/badge/license-MIT-red.svg)
![Next.js](https://img.shields.io/badge/Next.js-16%2B-black.svg)
![React](https://img.shields.io/badge/React-19-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue.svg)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-cyan.svg)

---

## ⚡ Démarrage Rapide (En 3 minutes chrono)

L'application est **prête à l'emploi immédiatement** (« Zero-Config »). Vous n'avez même pas besoin de clé API YouTube pour commencer : un catalogue de flux mondiaux 24/7 (NASA, Euronews, Sky News, Lofi, webcams Tokyo, esports) est déjà intégré en direct.

### 1. Prérequis

Assurez-vous d'avoir installé sur votre machine :
- **Node.js** (version 20 ou supérieure requise par Next.js 16, ex: Node 20 ou 22).
  *Pour vérifier : tapez `node -v` dans un terminal. Si vous utilisez NVM, tapez `nvm use 22 || nvm use 20`.*
- **npm** (inclus automatiquement avec Node.js).
- Un navigateur web moderne (Chrome, Firefox, Edge, Brave, etc.).

> **Note utilisateurs Windows / WSL2 :** Le projet fonctionne sous WSL2 (Ubuntu) ou directement sous Windows / macOS / Linux.

---

### 2. Installation & Lancement

Vous pouvez lancer l'application en une seule commande via nos scripts automatiques :

**Sous Linux / WSL2 / macOS :**
```bash
./start.sh
```

**Sous Windows :**
Double-cliquez sur `start.bat` (ou lancez `start.bat` dans un terminal).

**Ou manuellement :**
```bash
# 1. Installer les dépendances
npm install

# 2. Lancer le serveur de développement
npm run dev
```

C'est tout ! Ouvrez votre navigateur sur :
👉 **[http://localhost:3000](http://localhost:3000)** (ou `http://127.0.0.1:3000`)

---

## 🎮 Guide d'Utilisation de l'Interface

L'application reproduit l'ergonomie d'un centre de commandement tactique :

### 1. La Mosaïque Vidéo Asymétrique (1 + 3)
- **Le Grand Écran Principal (Master Focus)** :
  - Flux haute résolution (`1080p`), son actif synchronisé avec la jauge de volume.
  - OSD tactique rouge avec voyant clignotant `FEED // MASTER FOCUS`.
- **Les 3 Écrans Secondaires (Passive Monitors)** :
  - Flux tournant en basse résolution bridée (`144p`) pour préserver votre bande passante et votre processeur.
  - **Strictement silencieux** (`muted`) en permanence.
- **Le Ruban Inférieur (Filmstrip)** :
  - Bande défilante de miniatures des flux découverts et en attente dans la mémoire tampon.

---

### 2. Le « Hot-Swap » : Permuter un flux en 1 clic
- **Cliquez sur n'importe quel flux secondaire ou sur une miniature du bandeau inférieur** : il prend immédiatement la place de l'écran principal !
- **L'ancien écran principal bascule automatiquement en secondaire**, sans coupure ni rechargement des autres flux.

---

### 3. Les Raccourcis Clavier Tactiques ⌨️

Contrôlez toute votre station d'observation au clavier comme un opérateur :

| Touche | Action | Description |
| :---: | :--- | :--- |
| <kbd>1</kbd> | **Promouvoir Moniteur 01** | Échange instantanément le premier flux secondaire avec le Hero |
| <kbd>2</kbd> | **Promouvoir Moniteur 02** | Échange instantanément le second flux secondaire avec le Hero |
| <kbd>3</kbd> | **Promouvoir Moniteur 03** | Échange instantanément le troisième flux secondaire avec le Hero |
| <kbd>M</kbd> | **Coupe-son Général (Mute)** | Coupe ou réactive le son du flux principal |
| <kbd>R</kbd> | **Actualiser les Flux** | Force une synchronisation avec les transpondeurs |
| <kbd>L</kbd> | **Changer de Disposition** | Alterne entre `1+3 MOSAIC`, `QUAD 2x2` et `FULL HERO` |
| <kbd>C</kbd> | **Effet Scanlines CRT** | Active ou désactive le filtre d'écran terminal cathodique |
| <kbd>?</kbd> | **Aide Mémoire** | Ouvre l'aide des raccourcis en surimpression |

---

### 4. Changer de Secteur (Catégories)
Dans le panneau latéral gauche, cliquez sur le secteur souhaité :
- **WORLD INTEL** : Webcams du monde en continu (New York Times Square, Tokyo Shinjuku, Venise, etc.).
- **CONFLICT // DEFENSE** : Chaînes de crise et d'actualité géopolitique (Sky News, DW News, etc.).
- **TECH // CYBER** : Radios synthwave, programmation, hackathons et cyber-veille.
- **GAMING // ESPORTS** : Tournois d'esports et simulations compétitives 24/7.
- **SPACE // ORBITAL** : Télémétrie en direct de l'ISS (NASA) et flux SpaceX Starbase.

---

### 5. Ajouter son Propre Flux YouTube en Direct (`+ ADD TARGET`)
Vous souhaitez surveiller un flux spécifique ?
1. Cliquez sur le bouton rouge **`+ ADD TARGET`** dans la barre supérieure.
2. Collez l'URL de votre vidéo YouTube (ou l'identifiant à 11 caractères).
   *Exemple : `https://www.youtube.com/watch?v=jfKfPfyJRdk` ou simplement `jfKfPfyJRdk`.*
3. Validez : le flux est immédiatement injecté dans la grille d'observation !

---

## 🔑 (Optionnel) Configurer une Clé API YouTube

Par défaut, l'application fonctionne à 100% sans clé grâce aux flux de secours intégrés.  
Si vous désirez rechercher automatiquement de vrais lives dynamiques sur YouTube par mot-clé :

1. Ouvrez le fichier `.env.local` à la racine du projet.
2. Renseignez votre clé API YouTube Data v3 (gratuite sur Google Cloud Console) :
   ```env
   YOUTUBE_API_KEY="AIzaSyYourPersonalApiKeyHere..."
   NEXT_PUBLIC_APP_TITLE="BABYLON TACTICAL MULTIVIEW"
   CACHE_TTL_SECONDS=120
   ```
3. Sauvegardez et relancez `npm run dev`.

> **Protection des Quotas :** L'application intègre un cache mémoire intelligent avec TTL de 120 secondes. Même si vous cliquez plusieurs fois sur une catégorie, aucune requête superflue n'est envoyée à l'API YouTube, évitant tout épuisement de votre quota journalier.

---

## 🛠️ Commandes Utiles

| Commande | Action |
| :--- | :--- |
| `npm run dev` | Lance le serveur de développement avec rechargement à chaud (écoute sur `0.0.0.0:3000`) |
| `npm run build` | Compile l'application pour la production (vérifie les types TypeScript et ESLint) |
| `npm start` | Lance le serveur de production optimisé |
| `npm test` | Exécute la suite de tests automatisés validant les 5 critères de la spécification |
| `npm run lint` | Lance l'analyseur de code ESLint |

---

## ❓ Dépannage & FAQ

#### 1. Le son ne démarre pas automatiquement au chargement de la page ?
> C'est une sécurité normale intégrée dans tous les navigateurs modernes (Chrome, Firefox, Safari) : le navigateur bloque le son tant que l'utilisateur n'a pas interagi avec la page. Cliquez une fois sur la page ou sur le bouton de volume en haut pour activer le son.

#### 2. Comment accéder au dashboard depuis l'hôte Windows quand le projet tourne sous WSL2 ?
> Le serveur est préconfiguré pour écouter sur `0.0.0.0`. Vous pouvez donc simplement ouvrir `http://localhost:3000` directement dans votre navigateur Windows Chrome/Edge habituel !

#### 3. Erreur de version de Node.js ?
> Next.js 16 nécessite Node 18.18+ ou Node 20+. Si vous avez plusieurs versions installées avec `nvm`, activez Node 20 ou 22 :
> ```bash
> nvm use 22 || nvm use 20
> ```

---

## 📄 Licence & Crédits
- Design inspiré de l'univers cyberpunk et de l'interface tactique du film *Babylon A.D.* (2008).
- Développé sous architecture moderne **Next.js 16 App Router**, **Zustand**, **Tailwind CSS v4** et **Lucide Icons**.
