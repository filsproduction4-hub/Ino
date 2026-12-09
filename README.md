# Ino — Boutique de Perruques en Ligne

Application e-commerce complète propulsée par React, Vite, Tailwind CSS et Firebase (Firestore & Google Auth).

## Administrateur
- Compte administrateur configuré : `tanetysibali@gmail.com`

## Installation locale
```bash
npm install
npm run dev
```

## Déploiement sur GitHub & Netlify
1. **Dépôt GitHub** : Poussez tous les fichiers du projet (y compris `netlify.toml`, `.npmrc`, `public/_redirects`, `firebase-applet-config.json` et `src/assets/images/`).
2. **Configuration Netlify** :
   - **Build command** : `npm run build`
   - **Publish directory** : `dist`
   - Les redirections SPA et la version Node (`22`) sont configurées automatiquement dans `netlify.toml`.
3. **Domaine autorisé Firebase (indispensable pour la connexion Google / Admin)** :
   - Ouvrez la console Firebase > **Authentication** > **Settings** > **Authorized domains**.
   - Ajoutez votre domaine Netlify (ex. `votre-boutique.netlify.app` ainsi que votre nom de domaine personnalisé).
4. **Règles Firestore** :
   - Déployez `firestore.rules` sur votre projet Firebase (`firebase deploy --only firestore:rules` si vous utilisez Firebase CLI).
