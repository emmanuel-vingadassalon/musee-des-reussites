// Seul script du site. Les pages fonctionnent sans lui : il ajoute la mesure d'audience,
// la visite au clavier et le bouton de refus de la page Confidentialité.

// Mesure d'audience GoatCounter : une image invisible qui envoie seulement l'adresse de la page vue.
// Pas de cookie, pas de script externe. Rien n'est envoyé si le visiteur a refusé (page Confidentialité)
// ou si son navigateur demande de ne pas être suivi.
const AUDIENCE = 'https://musee-reussites.goatcounter.com/count';

function audienceRefusee() {
  try { return localStorage.getItem('sans-audience') === 'oui'; } catch { return false; }
}
function signalNePasSuivre() {
  return navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
}
if (!audienceRefusee() && !signalNePasSuivre()) {
  new Image().src = AUDIENCE + '?p=' + encodeURIComponent(location.pathname);
}

// Visite guidée au clavier : flèche gauche = œuvre précédente, flèche droite = suivante.
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const rel = { ArrowLeft: 'prev', ArrowRight: 'next' }[e.key];
  const lien = rel && document.querySelector(`a[rel="${rel}"]`);
  if (lien) location.href = lien.href;
});

// Page Confidentialité : afficher l'état de la mesure d'audience et permettre de la refuser.
const bouton = document.getElementById('refus');
if (bouton) {
  const etat = document.getElementById('etat-audience');
  const afficher = () => {
    const refus = audienceRefusee();
    etat.textContent = signalNePasSuivre()
      ? 'Votre navigateur demande de ne pas être suivi : vos visites ne sont pas comptées.'
      : refus ? 'Vos visites ne sont pas comptées.' : 'Vos visites sont comptées de façon anonyme.';
    bouton.textContent = refus ? 'Accepter à nouveau la mesure d\'audience' : 'Ne plus compter mes visites';
  };
  bouton.addEventListener('click', () => {
    try {
      if (audienceRefusee()) localStorage.removeItem('sans-audience');
      else localStorage.setItem('sans-audience', 'oui');
    } catch {}
    afficher();
  });
  bouton.hidden = false;
  afficher();
}
