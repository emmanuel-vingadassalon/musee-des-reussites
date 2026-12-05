# Musée des réussites de l'Humanité (2006 – 2046)

> Réalisé en une nuit à la Nuit de l'Info 2026 (3-4 décembre) par une équipe de 3 étudiants de BTS SIO du lycée Turgot. Code généré avec l'assistant de code Claude Code (IA).

Projet de l'équipe « 404 Sommeil Not Found Turgot » (BTS SIO, lycée Turgot) pour la Nuit de l'Info 2026, sujet 2026.

Site en ligne : https://emmanuel-vingadassalon.github.io/musee-des-reussites/

## Ce que fait le site

- Visite guidée de 22 œuvres, de la plus ancienne à la plus récente (boutons ou flèches du clavier).
- Quatre salles : Soigner, Explorer, Préserver, Comprendre.
- Une frise de 2006 à 2046. Après la ligne « Aujourd'hui, 2026 », les œuvres sont des fictions : les souvenirs du futur.
- Images libres de Wikimedia Commons, copiées sur le site, avec l'auteur et la licence sous chaque image.

## Modifier le contenu

1. Modifier `data.json` (œuvres et salles) ou les textes légaux dans `src/`.
2. Lancer `python3 build.py`. Le script vérifie les données (salle connue, image présente, crédit rempli, mots à éviter) puis régénère toutes les pages.
3. Voir le résultat : `python3 -m http.server`, puis http://localhost:8000.
4. Si `style.css` ou `app.js` a changé, augmenter `V` dans `build.py` avant l'étape 2 (le cache de GitHub Pages garde les anciens fichiers environ 10 minutes).

Ne pas modifier à la main les pages HTML générées (`index.html`, `salles/`, `oeuvres/`, pages légales, `404.html`) : `build.py` les écrase.

Une œuvre dans `data.json` :

```json
{
  "id": "curiosity", "salle": "espace", "annee": 2012, "futur": false,
  "titre": "Curiosity se pose sur Mars",
  "texte": "…",
  "image": "img/curiosity.webp", "largeur": 960, "hauteur": 890,
  "alt": "Description de l'image pour les lecteurs d'écran",
  "credit": "Auteur, licence", "source": "https://commons.wikimedia.org/wiki/File:…"
}
```

Une œuvre sans image garde `"image": ""`. Pour une image : WebP de 960 px de large dans `img/`, et un JPEG 1200 × 630 du même nom dans `og/` pour l'aperçu de partage.

## Choix techniques

- **Pages statiques générées** : le texte est dans le HTML dès le départ. Les moteurs de recherche, les agents IA, les lecteurs d'écran et les aperçus des réseaux sociaux le lisent sans JavaScript.
- **Un seul petit script** (`app.js`) : mesure d'audience, flèches du clavier, bouton de refus. Le site fonctionne sans lui.
- **Content Security Policy** dans chaque page : le navigateur refuse tout script et toute ressource venant d'un autre site, sauf le compteur GoatCounter.
- **Vie privée** : aucun cookie, police système, images copiées sur le site, mesure d'audience GoatCounter sans cookie et sans suivi des visiteurs. Détails dans `confidentialite.html`.
- **Accessibilité** : HTML sémantique, lien « Aller au contenu », focus visible, textes alternatifs, contrastes élevés, mode sombre automatique.

## Fichiers

| Fichier | Rôle |
|---|---|
| `data.json` | Les salles et les œuvres |
| `src/` | Textes des mentions légales et de la confidentialité |
| `build.py` | Génère les pages, `sitemap.xml` et `llms.txt` |
| `style.css`, `app.js` | Style et seul script du site |
| `img/`, `og/` | Images des œuvres et images de partage |
| `icon.svg`, `apple-touch-icon.png` | Icônes du site |
