// Mesure d'audience GoatCounter : une image invisible qui envoie seulement l'adresse de la page vue.
// Pas de cookie, pas de script externe. Rien n'est envoyé si le visiteur a refusé (page Confidentialité)
// ou si son navigateur demande de ne pas être suivi.
const AUDIENCE = ''; // à remplir avec le code GoatCounter, ex. 'https://musee-reussites.goatcounter.com/count'

function audienceRefusee() {
  try { return localStorage.getItem('sans-audience') === 'oui'; } catch { return false; }
}
function signalNePasSuivre() {
  return navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
}
if (AUDIENCE && !audienceRefusee() && !signalNePasSuivre()) {
  new Image().src = AUDIENCE + '?p=' + encodeURIComponent(location.pathname + location.search);
}

// Liens de partage : de simples liens, sans script des réseaux sociaux. Rien n'est envoyé tant qu'on ne clique pas.
function partage(titre) {
  const url = encodeURIComponent(location.href), texte = encodeURIComponent(titre);
  const liens = [
    ['Bluesky', `https://bsky.app/intent/compose?text=${texte}%20${url}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${url}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${url}`],
  ];
  return '<p class="partage">Partager sur ' + liens.map(([nom, href]) =>
    `<a href="${href}" target="_blank" rel="noopener noreferrer">${nom}<span class="masque"> (nouvel onglet)</span></a>`
  ).join(', ') + '.</p>';
}

// Lit data.json une seule fois.
const musee = fetch('data.json').then(r => r.json());

// Ouvert en double-cliquant sur le fichier, le navigateur bloque fetch : on le dit clairement.
musee.catch(() => {
  if (document.querySelector('main.texte')) return; // pages légales : pas besoin des œuvres
  document.querySelector('main').innerHTML =
    '<p>Impossible de charger data.json. Lancez un serveur local : <code>python3 -m http.server</code></p>';
});

// Échappe le texte avant de l'insérer en HTML, pour qu'un caractère spécial ne casse pas la page.
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function param(nom) {
  return new URLSearchParams(location.search).get(nom);
}

// Ordre de la visite guidée : toutes les œuvres, de la plus ancienne à la plus récente.
async function parcours() {
  const { oeuvres } = await musee;
  return [...oeuvres].sort((a, b) => a.annee - b.annee);
}

// Frise chronologique (œuvres déjà triées par année), avec un repère « aujourd'hui » avant le futur.
// salles vide = on n'affiche pas le nom de la salle (page d'une salle).
function frise(oeuvres, salles) {
  const nomSalle = id => salles.find(s => s.id === id)?.nom ?? '';
  let repere = false;
  return '<ol class="frise">' + oeuvres.map(o => {
    let html = '';
    if (o.futur && !repere) {
      repere = true;
      html += '<li class="aujourdhui">Aujourd\'hui, 2026. La suite est faite de souvenirs du futur.</li>';
    }
    return html + `<li${o.futur ? ' class="futur"' : ''}>
      <span class="annee">${o.annee}</span>
      <a href="oeuvre.html?id=${esc(o.id)}">${esc(o.titre)}</a>
      ${salles.length ? `<span class="salle">Salle ${esc(nomSalle(o.salle))}</span>` : ''}
    </li>`;
  }).join('') + '</ol>';
}
