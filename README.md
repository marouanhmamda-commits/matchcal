# MatchCal — Calendrier des matchs de foot

Application **Android installable** (PWA) pour suivre le calendrier des matchs de football
de **toutes les compétitions**, **jusqu’à la fin de la saison**. Style moderne, sombre et épuré.

- 📅 Calendrier complet jusqu’à la fin de saison (date de fin récupérée automatiquement)
- 🏆 Toutes les compétitions (Premier League, La Liga, Serie A, Bundesliga, Ligue 1, C1/C2/C3, Mondial, Euro, Brésil, MLS…)
- ⭐ Onglet « Favoris » : suivez vos équipes et voyez tous leurs matchs
- 🔎 Recherche de compétitions et d’équipes
- 📱 S’installe comme une vraie app sur l’écran d’accueil Android (icône, plein écran, hors-ligne pour le shell)

---

## 🚀 Installer sur Android (depuis l’aperçu)

1. Ouvrez l’**URL de l’aperçu** (affichée dans votre interface Arena) dans **Chrome** sur votre téléphone Android.
2. Touchez le menu `⋮` → **« Ajouter à l’écran d’accueil »** (ou « Installer l’application »).
3. L’app MatchCal apparaît sur l’accueil et se lance en plein écran, comme une appli native.

> Astuce : vous pouvez aussi ouvrir la même URL sur un ordinateur pour tester, ou l’installer sur Chrome/Edge desktop.

---

## 🔑 Activer le calendrier complet (token gratuit)

Sans token, l’app fonctionne en **mode démo** : elle affiche le **prochain match** de chaque
compétition suivie (via TheSportsDB, sans clé). Pour le **calendrier complet de toutes les
compétitions jusqu’à la fin de saison**, ajoutez un token **football-data.org** (gratuit, sans carte) :

1. Créez un compte gratuit : https://www.football-data.org/client/register
2. Récupérez votre token dans votre compte.
3. Dans MatchCal → ⚙️ Réglages → collez le token, puis **Actualiser**.
4. C’est tout : le calendrier complet se charge pour les compétitions suivies.

Le token reste stocké sur votre téléphone (aucun serveur tiers ne le reçoit hors du proxy de l’app).

---

## 🌐 URL publique immédiate (sans compte)

Le dossier contient un serveur Node prêt à exposer. Pour obtenir une **URL https publique**
installable sur un téléphone sans créer de compte, on peut ouvrir un tunnel (ex. cloudflared) :
```bash
./cloudflared tunnel --url http://localhost:3000
# => https://xxxx.trycloudflare.com
```
Ouvrez cette URL dans **Chrome Android** → « Ajouter à l'écran d'accueil ». ⚠️ Tunnel sans
compte = sans garantie de disponibilité (meurt avec la session). Pour une appli permanente, déployez.

---

## 🚀 Déployer (Option B — hébergeur gratuit, URL permanente)

Le projet est un seul serveur Node **zéro dépendance**. Fichiers de config fournis :
`render.yaml` (Render), `railway.json` (Railway), `fly.toml` (Fly.io), `Dockerfile`, `Procfile`.

**Render (le plus simple) :**
1. Créez un dépôt GitHub et poussez le dossier `matchcal`.
2. Sur Render → « New » → « Blueprint » → sélectionnez le dépôt.
3. (Optionnel) Ajoutez la variable `FD_TOKEN` (token football-data.org gratuit) dans l'onglet Environment.
4. Deploy. L'URL obtenue est publique et permanente → installez-la sur Android.

**Railway :** New Project → Deploy from GitHub repo (le `railway.json` est lu automatiquement).
**Fly.io :** `fly launch` puis `fly deploy` (utilise `fly.toml`).
**Docker :** n'importe quel hébergeur acceptant un Dockerfile (`docker build -t matchcal . && docker run -p 3000:3000 matchcal`).

---

## 📦 Obtenir un vrai APK (Android natif, sans Android Studio)

L'appli est une PWA : sur Android elle s'installe nativement (icône, plein écran, splash,
hors-ligne) sans aucun fichier `.apk`. Si vous voulez **vraiment un `.apk`** (pour le Play Store
ou un partage par fichier), utilisez **PWABuilder** — gratuit, en 2 minutes, aucun SDK requis :

1. Déployez l'appli (Option B) pour obtenir une **URL https publique et permanente**.
2. Allez sur https://www.pwabuilder.com, collez l'URL, cliquez « Build ».
3. Téléchargez le package Android (TWA) → `matchcal.aab` / `matchcal.apk` signé.
4. Installez le `.apk` sur le téléphone, ou publiez l'`.aab` sur le Play Store.

> Note : cet environnement ne dispose pas du SDK Android/Gradle, donc l'`.apk` ne peut pas être
> compilé ici. PWABuilder le génère à partir de l'URL déployée — c'est la méthode standard et la
> plus rapide.

---

## 💻 Lancer en local

```bash
cd matchcal
node server.js          # nécessite Node >= 18
# ouvrez http://localhost:3000
```

Le serveur sert à la fois les fichiers statiques (l’appli) et un **proxy API same-origin**
(`/api/fd`, `/api/tsdb`). Ce proxy est indispensable car football-data.org n’autorise les
appels navigateur que depuis `localhost` (CORS). Le proxy lève cette restriction et met en cache
les réponses pour respecter les quotas (10 req/min en gratuit).

Variable d’environnement optionnelle : `FD_TOKEN` (token football-data.org côté serveur, si vous
préférez ne pas le saisir dans l’appli).

---

## ☁️ Déployer (pour une appli persistante)

L’appli = un seul petit serveur Node, **zéro dépendance**. Hébergez le dossier `matchcal` sur
Render, Railway, Fly.io, Koyeb, ou tout hébergeur Node :

- `build` : aucun (`npm install` inutile)
- `start` : `node server.js`
- Le serveur écoute sur `process.env.PORT` (avec fallback `3000`).

Une fois déployé, ouvrez l’URL de production dans Chrome Android et installez-la. Elle fonctionnera
alors en permanence, indépendamment de cette session Arena.

---

## 🧱 Architecture

```
matchcal/
├── server.js              # serveur Node (statique + proxy /api/fd, /api/tsdb)
├── public/
│   ├── index.html         # interface (mobile-first)
│   ├── styles.css         # thème sombre « classe » (encre + émeraude + or)
│   ├── app.js             # logique, état, rendu, favoris, modales
│   ├── data.js            # couche données (football-data.org + TheSportsDB)
│   ├── sw.js              # service worker (cache du shell, installable)
│   ├── manifest.webmanifest
│   └── icons/             # icônes PWA (générées par make_icons.py)
├── make_icons.py          # générateur d’icônes (Pillow)
└── package.json
```

## 📊 Sources de données

- **football-data.org** (v4) — calendriers complets, saisons, badges. Nécessite un token gratuit.
- **TheSportsDB** — repli sans clé (prochain match par compétition).

## 📝 Notes

- Interface en français. Fuseau horaire = celui du téléphone (affichage automatique).
- Les données live nécessitent un réseau ; le shell de l’appli est utilisable hors-ligne une fois installée.
- Les compétitions hors offre gratuite football-data.org renvoient une erreur 403 silencieuse (ignorée).
