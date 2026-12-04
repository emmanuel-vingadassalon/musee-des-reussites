// Fiche d'une œuvre : l'œuvre générative, son bouton pause, l'audioguide et le son (s'il existe).
import { monter } from './galerie.js?v=9';
import { quandVoix, lire, arreter, parle } from './voix.js?v=9';

const canvas = document.querySelector('canvas[data-oeuvre]');
const btnSon = document.getElementById('son');
const btnEcouter = document.getElementById('ecouter');

if (canvas) {
  monter(canvas, { bouton: document.querySelector('.pause-oeuvre') }).then(({ piece }) => {
    if (!piece.son) return;
    let audio = null;
    btnSon.hidden = false;
    btnSon.addEventListener('click', () => { audio ||= new AudioContext(); piece.son(audio); });
  }).catch(() => { canvas.closest('figure').hidden = true; });
}

if (btnEcouter) {
  quandVoix(ok => { btnEcouter.hidden = !ok; });
  btnEcouter.addEventListener('click', async () => {
    if (parle()) { arreter(); btnEcouter.textContent = 'Écouter le cartel'; return; }
    btnEcouter.textContent = 'Arrêter la lecture';
    await lire([...document.querySelectorAll('.fiche h1, .fiche .cartel, .fiche .texte')].map(x => x.textContent).join(' '));
    btnEcouter.textContent = 'Écouter le cartel';
  });
}
