#!/usr/bin/env python3
"""Génère toutes les pages du musée en HTML statique, à partir de data.json et des textes de src/.

Lancer :  python3 build.py   puis   python3 -m http.server   pour voir le site.

Pourquoi des pages statiques plutôt que du JavaScript qui lit data.json dans le navigateur :
le texte est dans le HTML dès le départ. Les moteurs de recherche, les agents IA, les lecteurs
d'écran et les aperçus de partage (Bluesky, LinkedIn, Facebook) le lisent sans exécuter de JS.
"""
import datetime
import html
import json
import pathlib
import re
import urllib.parse

ICI = pathlib.Path(__file__).parent
SITE = 'https://emmanuel-vingadassalon.github.io/musee-des-reussites/'
RACINE_404 = '/musee-des-reussites/'  # la page 404 peut s'afficher à n'importe quelle adresse
V = '5'  # version de style.css et app.js : l'augmenter quand ils changent (cache de GitHub Pages)
NOM = "Musée des réussites de l'Humanité"
EQUIPE = '404 Sommeil Not Found Turgot'
MOTS_INTERDITS = re.compile(r'\b(simples?|vraie?s?)\b', re.I)  # voir « les 20 signes » dans CONTEXTE.md
CSP = ("default-src 'none'; script-src 'self'; style-src 'self'; "
       "img-src 'self' https://musee-reussites.goatcounter.com; base-uri 'none'; form-action 'none'")

e = html.escape
data = json.loads((ICI / 'data.json').read_text(encoding='utf-8'))
salles = {s['id']: s for s in data['salles']}
oeuvres = sorted(data['oeuvres'], key=lambda o: o['annee'])  # ordre de la visite guidée


def verifier():
    """Arrête la génération si data.json contient une erreur."""
    ids = [o['id'] for o in oeuvres]
    assert len(ids) == len(set(ids)), 'deux œuvres ont le même id'
    for o in oeuvres:
        assert re.fullmatch(r'[a-z0-9-]+', o['id']), f"id invalide : {o['id']}"
        assert o['salle'] in salles, f"{o['id']} : salle inconnue {o['salle']}"
        assert 2006 <= o['annee'] <= 2046, f"{o['id']} : année hors du musée"
        assert o['futur'] == (o['annee'] > 2026), f"{o['id']} : « futur » ne correspond pas à l'année"
        assert o['titre'] and o['texte'], f"{o['id']} : titre ou texte vide"
        if o['image']:
            assert (ICI / o['image']).is_file(), f"{o['id']} : image absente {o['image']}"
            for champ in ('alt', 'credit', 'source', 'largeur', 'hauteur'):
                assert o.get(champ), f"{o['id']} : {champ} manquant pour l'image"


def resume(texte, limite=158):
    """Description pour les moteurs de recherche : coupée à un mot entier, sous 160 caractères."""
    if len(texte) <= limite:
        return texte
    return texte[:limite].rsplit(' ', 1)[0].rstrip(',;:') + '…'


def partage(url, titre):
    """Liens de partage ordinaires : rien n'est envoyé aux réseaux tant qu'on ne clique pas."""
    q = urllib.parse.quote
    liens = [('Bluesky', f'https://bsky.app/intent/compose?text={q(titre + " " + url)}'),
             ('LinkedIn', f'https://www.linkedin.com/sharing/share-offsite/?url={q(url)}'),
             ('Facebook', f'https://www.facebook.com/sharer/sharer.php?u={q(url)}')]
    return '<p class="partage">Partager sur ' + ', '.join(
        f'<a href="{e(h)}" target="_blank" rel="noopener noreferrer">{n}<span class="masque"> (nouvel onglet)</span></a>'
        for n, h in liens) + '.</p>'


def frise(liste, r, avec_salle):
    """Frise chronologique, avec un repère « aujourd'hui » avant le premier souvenir du futur."""
    lignes, repere = [], False
    for o in liste:
        if o['futur'] and not repere:
            repere = True
            lignes.append('<li class="aujourdhui">Aujourd\'hui, 2026. La suite est faite de souvenirs du futur.</li>')
        salle = f'<span class="salle">Salle {e(salles[o["salle"]]["nom"])}</span>' if avec_salle else ''
        classe = ' class="futur"' if o['futur'] else ''
        lignes.append(f'<li{classe}><span class="annee">{o["annee"]}</span> '
                      f'<a href="{r}oeuvres/{o["id"]}.html">{e(o["titre"])}</a>{salle}</li>')
    return '<ol class="frise">\n' + '\n'.join(lignes) + '\n</ol>'


def page(chemin, titre, description, corps, image=None, image_alt=None, jsonld=None, classe='', type_og='website'):
    """Page complète : en-tête commun (SEO, partage, sécurité), contenu, pied de page."""
    est_404 = chemin == '404.html'
    r = RACINE_404 if est_404 else '../' * chemin.count('/')
    url = SITE if chemin == 'index.html' else SITE + chemin
    titre_complet = NOM if chemin == 'index.html' else f'{titre} · Musée des réussites'
    og = SITE + (image or 'og/musee.jpg')
    tete = [
        f'<meta http-equiv="Content-Security-Policy" content="{CSP}">',
        '<meta name="referrer" content="strict-origin-when-cross-origin">',
        f'<title>{e(titre_complet)}</title>',
        f'<meta name="description" content="{e(description)}">',
        '<meta name="robots" content="noindex">' if est_404 else f'<link rel="canonical" href="{url}">',
        f'<link rel="icon" href="{r}icon.svg" type="image/svg+xml">',
        f'<link rel="apple-touch-icon" href="{r}apple-touch-icon.png">',
        '<meta name="theme-color" content="#f7f8fa" media="(prefers-color-scheme: light)">',
        '<meta name="theme-color" content="#121418" media="(prefers-color-scheme: dark)">',
        f'<meta property="og:type" content="{type_og}">',
        f'<meta property="og:site_name" content="{e(NOM)}">',
        '<meta property="og:locale" content="fr_FR">',
        f'<meta property="og:title" content="{e(titre)}">',
        f'<meta property="og:description" content="{e(description)}">',
        f'<meta property="og:url" content="{url}">',
        f'<meta property="og:image" content="{og}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{e(image_alt or NOM)}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<link rel="stylesheet" href="{r}style.css?v={V}">',
        f'<script src="{r}app.js?v={V}" defer></script>',
    ]
    if jsonld:
        # Données structurées schema.org. « </ » est échappé pour ne jamais fermer la balise script.
        tete.append('<script type="application/ld+json">'
                    + json.dumps({'@context': 'https://schema.org', **jsonld}, ensure_ascii=False).replace('</', '<\\/')
                    + '</script>')
    accueil = r or './'
    return f'''<!doctype html>
<!-- Page générée par build.py à partir de data.json et src/ : ne pas la modifier à la main. -->
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{chr(10).join(tete)}
</head>
<body>
<a class="saut" href="#contenu">Aller au contenu</a>
<header class="bandeau"><a class="logo" href="{accueil}">Musée des réussites <span>2006 – 2046</span></a></header>
<main id="contenu"{f' class="{classe}"' if classe else ''}>
{corps}
</main>
<footer>Nuit de l'Info 2026, équipe {EQUIPE}. <a href="{r}mentions-legales.html">Mentions légales</a>, <a href="{r}confidentialite.html">Confidentialité</a>, <a href="https://github.com/emmanuel-vingadassalon/musee-des-reussites">code source</a>.</footer>
</body>
</html>
'''


def generer():
    verifier()
    pages = {}
    site_ld = {'@type': 'WebSite', 'name': NOM, 'url': SITE, 'inLanguage': 'fr'}
    liens_salles = lambda r: ', '.join(f'<a href="{r}salles/{s["id"]}.html">{e(s["nom"])}</a>' for s in salles.values())

    # Accueil
    desc = (f"Quarante ans d'inventions, de découvertes et d'aventures humaines, de 2006 à 2046 : "
            f"une visite guidée en {len(oeuvres)} œuvres et {len(salles)} salles, ouverte à tous.")
    pages['index.html'] = page('index.html', NOM, desc, f'''<h1>{NOM}</h1>
<p class="accroche">De 2006 à 2046 : quarante ans d'inventions, de découvertes et d'aventures humaines. Les vingt dernières années, nous les avons vues en revenant du futur.</p>
<p><a class="bouton" href="oeuvres/{oeuvres[0]["id"]}.html">Commencer la visite guidée</a></p>
<p>Ou choisissez une salle : {liens_salles('')}.</p>
<h2 id="frise">La frise, de 2006 à 2046</h2>
{frise(oeuvres, '', True)}
{partage(SITE, "Le musée des réussites de l'Humanité, de 2006 à 2046")}''',
        jsonld={**site_ld, 'description': desc, 'publisher': {'@type': 'Organization', 'name': f'Équipe {EQUIPE}'}})

    # Salles
    for s in salles.values():
        liste = [o for o in oeuvres if o['salle'] == s['id']]
        chemin, url = f'salles/{s["id"]}.html', f'{SITE}salles/{s["id"]}.html'
        desc = resume(f"Salle {s['nom']} du {NOM} : {s['intro']} {len(liste)} œuvres, "
                      f"de {liste[0]['annee']} à {liste[-1]['annee']}.")
        autres = ', '.join(f'<a href="{x["id"]}.html">{e(x["nom"])}</a>' for x in salles.values() if x is not s)
        pages[chemin] = page(chemin, f"Salle {s['nom']}", desc, f'''<h1>Salle {e(s["nom"])}</h1>
<p class="intro">{e(s["intro"])}</p>
{frise(liste, '../', False)}
<p>Autres salles : {autres}. <a href="../">Retour à l'accueil</a>.</p>
{partage(url, f"Salle {s['nom']}, au Musée des réussites de l'Humanité")}''',
            jsonld={'@type': 'CollectionPage', 'name': f"Salle {s['nom']}", 'url': url, 'description': desc,
                    'isPartOf': site_ld})

    # Œuvres, dans l'ordre de la visite guidée
    for i, o in enumerate(oeuvres):
        prev = oeuvres[i - 1] if i else None
        next_ = oeuvres[i + 1] if i + 1 < len(oeuvres) else None
        chemin, url = f'oeuvres/{o["id"]}.html', f'{SITE}oeuvres/{o["id"]}.html'
        s = salles[o['salle']]
        figure = (f'<figure><img src="../{o["image"]}" alt="{e(o["alt"])}" width="{o["largeur"]}" height="{o["hauteur"]}" decoding="async">'
                  f'<figcaption>Image : <a href="{e(o["source"])}">{e(o["credit"])}</a>, via Wikimedia Commons.</figcaption></figure>'
                  if o['image'] else '')
        futur = ' <span class="futur-mention">Souvenir du futur.</span>' if o['futur'] else ''
        lien_prev = (f'<a rel="prev" href="{prev["id"]}.html">Précédent : {e(prev["titre"])}</a>'
                     if prev else '<span></span>')
        lien_next = (f'<a rel="next" href="{next_["id"]}.html">Suivant : {e(next_["titre"])}</a>'
                     if next_ else '<a href="../">Fin de la visite</a>')
        og = f'og/{o["id"]}.jpg' if o['image'] else None
        ld = {'@type': 'CreativeWork', 'name': o['titre'], 'description': o['texte'], 'url': url, 'inLanguage': 'fr',
              'temporalCoverage': str(o['annee']), 'isPartOf': site_ld}
        if o['futur']:
            ld['genre'] = 'Fiction prospective'
        if o['image']:
            ld['image'] = SITE + o['image']
        pages[chemin] = page(chemin, o['titre'], resume(f"{o['annee']}. {o['texte']}"), f'''<article>
<h1>{e(o["titre"])}</h1>
<p class="cartel">{o["annee"]}, salle <a href="../salles/{s["id"]}.html">{e(s["nom"])}</a>.{futur}</p>
{figure}
<p>{e(o["texte"])}</p>
{partage(url, f"{o['titre']}, au Musée des réussites de l'Humanité")}
</article>
<nav class="visite" aria-label="Visite guidée">
{lien_prev}
<span>Œuvre {i + 1} sur {len(oeuvres)}</span>
{lien_next}
</nav>''', image=og, image_alt=o['alt'] if o['image'] else None, jsonld=ld, type_og='article')

    # Pages de texte (contenu dans src/)
    for chemin, titre, desc in [
        ('mentions-legales.html', 'Mentions légales',
         "Éditeur, directeur de la publication, hébergeur et propriété intellectuelle du Musée des réussites de l'Humanité."),
        ('confidentialite.html', 'Confidentialité et traceurs',
         "Aucun cookie, une mesure d'audience anonyme que vous pouvez refuser : tout ce que le Musée des réussites fait de vos données."),
    ]:
        pages[chemin] = page(chemin, titre, desc, (ICI / 'src' / chemin).read_text(encoding='utf-8').strip(), classe='texte')

    pages['404.html'] = page('404.html', 'Page introuvable', "Cette page n'existe pas au Musée des réussites.", f'''<h1>Cette salle n'existe pas</h1>
<p class="accroche">La page demandée est introuvable. Elle a peut-être été déplacée.</p>
<p><a class="bouton" href="{RACINE_404}oeuvres/{oeuvres[0]["id"]}.html">Commencer la visite guidée</a></p>
<p>Ou choisissez une salle : {liens_salles(RACINE_404)}. <a href="{RACINE_404}">Retour à l'accueil</a>.</p>''')

    # Vérifie le vocabulaire sur le texte visible de toutes les pages.
    for chemin, contenu in pages.items():
        visible = re.sub(r'<[^>]+>', ' ', contenu.split('<body>')[1])
        mot = MOTS_INTERDITS.search(visible)
        assert not mot, f'{chemin} : mot à éviter « {mot.group()} »'

    # Écrit les pages ; supprime celles des œuvres ou salles retirées de data.json.
    for dossier in ('salles', 'oeuvres'):
        for vieux in (ICI / dossier).glob('*.html'):
            if f'{dossier}/{vieux.name}' not in pages:
                vieux.unlink()
    for chemin, contenu in pages.items():
        (ICI / chemin).parent.mkdir(exist_ok=True)
        (ICI / chemin).write_text(contenu, encoding='utf-8')

    # Plan du site pour les moteurs de recherche, et résumé pour les agents IA (llms.txt).
    jour = datetime.date.today().isoformat()
    urls = [SITE if c == 'index.html' else SITE + c for c in pages if c != '404.html']
    (ICI / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + ''.join(f'<url><loc>{u}</loc><lastmod>{jour}</lastmod></url>\n' for u in urls) + '</urlset>\n', encoding='utf-8')
    (ICI / 'llms.txt').write_text(
        f'# {NOM}\n\n> Musée en ligne des inventions, découvertes et aventures humaines de 2006 à 2046. '
        f"Les œuvres d'après 2026 sont des fictions (« souvenirs du futur »). Projet étudiant de l'équipe {EQUIPE} "
        "(BTS SIO, lycée Turgot), Nuit de l'Info 2026.\n\n## Salles\n\n"
        + ''.join(f'- [{s["nom"]}]({SITE}salles/{s["id"]}.html) : {s["intro"]}\n' for s in salles.values())
        + '\n## Œuvres, dans l\'ordre de la visite\n\n'
        + ''.join(f'- [{o["annee"]}, {o["titre"]}]({SITE}oeuvres/{o["id"]}.html){" (fiction)" if o["futur"] else ""}\n' for o in oeuvres)
        + f'\n## Informations\n\n- [Mentions légales]({SITE}mentions-legales.html)\n- [Confidentialité]({SITE}confidentialite.html)\n'
        '- [Code source](https://github.com/emmanuel-vingadassalon/musee-des-reussites)\n', encoding='utf-8')
    print(f'{len(pages)} pages générées, {len(urls)} adresses dans sitemap.xml.')


if __name__ == '__main__':
    generer()
