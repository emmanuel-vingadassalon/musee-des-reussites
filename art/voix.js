// Audioguide : lecture à voix haute des cartels avec la synthèse vocale du navigateur.
// Seules les voix françaises installées sur l'appareil (localService) sont utilisées :
// les voix « en ligne » de certains navigateurs enverraient le texte lu à un serveur externe.

let voix = null;
let enCours = null;
const abonnes = [];

function choisir() {
  const fr = speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith('fr') && v.localService);
  voix = fr.find(v => v.default) || fr.find(v => /fr-FR/i.test(v.lang)) || fr[0] || null;
  abonnes.forEach(f => f(Boolean(voix)));
}

if ('speechSynthesis' in window) {
  choisir();
  speechSynthesis.addEventListener('voiceschanged', choisir);
}

// Appelle f(true/false) dès que l'on sait si une voix française locale existe.
export function quandVoix(f) { abonnes.push(f); f(Boolean(voix)); }

export const parle = () => 'speechSynthesis' in window && speechSynthesis.speaking;

export function arreter() { if ('speechSynthesis' in window) speechSynthesis.cancel(); }

// Lit le texte ; la promesse se termine à la fin de la lecture (ou tout de suite sans voix).
export function lire(texte) {
  return new Promise(fin => {
    if (!voix) return fin(false);
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texte);
    enCours = u; // garder une référence : sinon certains navigateurs perdent l'événement « end »
    u.voice = voix;
    u.lang = voix.lang;
    // Filet de sécurité : si la fin de lecture n'est jamais signalée, la visite guidée continue quand même.
    const secours = setTimeout(() => fin(false), texte.length * 90 + 3000);
    u.onend = () => { clearTimeout(secours); fin(true); };
    u.onerror = () => { clearTimeout(secours); fin(false); };
    speechSynthesis.speak(u);
  });
}
