# Musée des réussites de l'Humanité (2006 – 2046)

Projet de l'équipe « 404 Sommeil Not Found Turgot » pour la Nuit de l'Info 2026 (sujet 2026).

Site en ligne : https://emmanuel-vingadassalon.github.io/musee-des-reussites/

## Lancer en local

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000. Un double-clic sur `index.html` ne suffit pas : le navigateur bloque la lecture de `data.json`.

## Ajouter une œuvre

Copier un bloc dans `data.json`, puis changer `id` (unique, sans espace), `salle`, `annee`, `titre`, `texte`.
Mettre `"futur": true` pour un souvenir du futur (après 2026).
Pour une image : la placer dans `img/`, puis remplir `image` et `alt` (description de l'image pour les lecteurs d'écran).

## Fichiers

- `index.html` : accueil et frise chronologique
- `salle.html` : une salle
- `oeuvre.html` : une œuvre et la visite guidée
- `app.js` : chargement des données et frise
- `style.css` : apparence
