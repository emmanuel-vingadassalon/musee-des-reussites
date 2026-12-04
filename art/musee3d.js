// Le musée en 3D : un couloir du temps, de 2006 à 2046, que l'on visite de nuit.
//
// Construit en CSS 3D, sans bibliothèque : les murs sont des <div> placés dans l'espace avec
// transform, et la « caméra » est une transformation appliquée à tout le monde (.monde).
// Pourquoi pas WebGL : ici chaque œuvre reste un élément HTML (titre, lien, canvas avec texte
// alternatif). Le musée se visite donc au clavier et au lecteur d'écran, et le texte reste net.
//
// Unités : pixels CSS. L'axe z part de l'entrée (z = 0) et diminue quand on avance dans le temps.

import { monter } from './galerie.js?v=9';
import { quandVoix, lire, arreter, parle } from './voix.js?v=9';

const L = 1000;            // largeur du couloir
const S = 560;             // longueur d'une travée (une œuvre par travée)
const SOL = 260;           // hauteur du sol sous l'œil du visiteur
const PLAFOND = -380;      // hauteur du plafond au-dessus de l'œil
const H = SOL - PLAFOND;
const AUJOURDHUI = 2026;
const LARGEUR_OEUVRE = 780, HAUTEUR_OEUVRE = 360; // tableau + cartel, voir style.css

const racine = document.documentElement;
const $ = id => document.getElementById(id);
const vue = $('vue'), monde = $('monde'), panneau = $('panneau');
const reduit = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

if (vue && CSS.supports('transform-style', 'preserve-3d')) demarrer();

function demarrer() {
  racine.classList.add('js', 'en-3d');

  // ---- Plan du musée : une travée d'entrée, une par œuvre, le seuil d'aujourd'hui, le fond. ----
  const travees = [{ type: 'entree', annee: 2006 }];
  const oeuvres = [...document.querySelectorAll('.oeuvres > li')].map((li, i) => {
    const o = {
      li, i, id: li.id,
      annee: Number(li.dataset.annee), salle: li.dataset.salle, futur: li.dataset.futur === '1',
      canvas: li.querySelector('canvas'), lien: li.querySelector('.voir'),
      modele: li.querySelector('template'), cote: i % 2 ? 1 : -1, ctrl: null,
    };
    if (o.futur && !travees.some(t => t.type === 'seuil')) travees.push({ type: 'seuil', annee: AUJOURDHUI });
    o.k = travees.length;
    travees.push({ type: 'oeuvre', annee: o.annee, salle: o.salle, futur: o.futur });
    return o;
  });
  travees.push({ type: 'fin', annee: 2046, futur: true });
  const zDe = k => -(k + 0.5) * S;
  const Z_DEPART = 420, Z_FIN = zDe(travees.length - 1) + 160;

  // ---- Construction du décor (purement visuel : caché aux lecteurs d'écran). ----
  const decor = document.createElement('div');
  decor.setAttribute('aria-hidden', 'true');
  decor.className = 'decor';
  const plan = (classe, w, h, transform, parent, texte) => {
    const d = document.createElement('div');
    d.className = classe;
    Object.assign(d.style, { width: w + 'px', height: h + 'px', left: -w / 2 + 'px', top: -h / 2 + 'px', transform });
    if (texte) d.textContent = texte;
    parent.append(d);
    return d;
  };
  const yMur = (SOL + PLAFOND) / 2;
  let anneePrecedente = 0;
  travees.forEach((t, k) => {
    const el = document.createElement('div');
    el.className = ['travee', t.type, t.futur ? 'futur' : 'present', t.salle || ''].join(' ');
    el.style.transform = `translateZ(${zDe(k)}px)`;
    t.el = el;
    t.z = zDe(k);
    plan('mur', S, H, `translate3d(${-L / 2}px, ${yMur}px, 0) rotateY(90deg)`, el);
    plan('mur', S, H, `translate3d(${L / 2}px, ${yMur}px, 0) rotateY(-90deg)`, el);
    const annee = t.type === 'oeuvre' && t.annee !== anneePrecedente ? String(t.annee) : t.type === 'seuil' ? String(AUJOURDHUI) : '';
    if (t.type === 'oeuvre') anneePrecedente = t.annee;
    plan('sol', L, S, `translate3d(0, ${SOL}px, 0) rotateX(90deg)`, el, annee);
    if (!t.futur) plan('plafond', L, S, `translate3d(0, ${PLAFOND}px, 0) rotateX(-90deg)`, el);
    if (t.type === 'seuil') {
      plan('arche', L, H, `translate3d(0, ${yMur}px, ${S / 2}px)`, el, "Aujourd'hui");
      plan('arche-texte', L, 120, `translate3d(0, ${SOL - 60}px, ${-S / 2 + 2}px)`, el,
        'Au-delà, le musée est encore en plans : ses œuvres sont des souvenirs du futur.');
    }
    decor.append(el);
  });
  monde.prepend(decor);

  // Fond du couloir : un mur face au visiteur, après 2046.
  const fin = $('fin');
  Object.assign(fin.style, { width: L + 'px', height: H + 'px', left: -L / 2 + 'px', top: -H / 2 + 'px',
    transform: `translate3d(0, ${yMur}px, ${zDe(travees.length - 1) - S / 2}px)` });

  // Œuvres : accrochées en alternance à gauche et à droite, chacune au milieu de sa travée.
  for (const o of oeuvres) {
    o.z = zDe(o.k);
    o.x = o.cote * (L / 2 - 2);
    o.li.style.transform = `translate3d(${o.x}px, -20px, ${o.z}px) rotateY(${-o.cote * 90}deg)`;
  }

  // ---- Caméra ----
  const cam = { x: 0, y: 0, z: Z_DEPART, yaw: 0, pitch: 0 };
  const cible = { ...cam };
  const regard = { yaw: 0, pitch: 0 };   // petit mouvement de tête qui suit la souris
  let P = 700, actuel = -1, image = 0, tPrec = 0;

  function dimensionner() {
    const r = vue.getBoundingClientRect();
    P = 0.5 * Math.max(r.width, r.height * 0.9); // champ de vision : 90° sur la plus grande dimension
    vue.style.perspective = P + 'px';
    if (actuel >= 0) viser(oeuvres[actuel]);
    bouger();
  }

  function bouger() { if (!image) { tPrec = performance.now(); image = requestAnimationFrame(boucle); } }

  function boucle(t) {
    const dt = Math.min(0.05, (t - tPrec) / 1000);
    tPrec = t;
    const k = reduit.matches ? 1 : 1 - Math.exp(-dt * 3.4); // approche amortie, sans à-coup
    let reste = 0;
    for (const p of ['x', 'y', 'z', 'yaw', 'pitch']) {
      const but = cible[p] + (regard[p] || 0);
      const d = but - cam[p];
      cam[p] += d * k;
      reste = Math.max(reste, Math.abs(d) * (p === 'yaw' || p === 'pitch' ? 600 : 1));
    }
    appliquer();
    image = reste > 0.2 ? requestAnimationFrame(boucle) : 0;
  }

  let anneeAffichee = 0;
  // N'écrit une propriété CSS que si sa valeur change : chaque écriture coûte un recalcul de style.
  const ecrire = (el, prop, val) => {
    const cle = '_' + prop;
    if (el[cle] === val) return;
    el[cle] = val;
    if (prop.startsWith('--')) el.style.setProperty(prop, val); else el.style[prop] = val;
  };
  const brume = devant => (1 - clamp((Math.abs(devant) - 1500) / 3200, 0, 1)).toFixed(2);
  function appliquer() {
    monde.style.transform = `translateZ(${P}px) rotateX(${cam.pitch}rad) rotateY(${cam.yaw}rad) translate3d(${-cam.x}px, ${-cam.y}px, ${-cam.z}px)`;
    // Brume : ce qui est loin se fond dans la nuit. Le décor très loin ou derrière n'est pas affiché du tout.
    for (const t of travees) {
      const devant = cam.z - t.z;
      const loin = devant > 5600 || devant < -1500;
      ecrire(t.el, 'display', loin ? 'none' : '');
      if (!loin) ecrire(t.el, '--brume', brume(devant));
    }
    for (const o of oeuvres) {
      // Seulement l'opacité : une œuvre lointaine reste dans la page pour le clavier et les lecteurs d'écran.
      ecrire(o.li, 'opacity', brume(cam.z - o.z));
      // Les souvenirs du futur sont en esquisse grise et prennent leurs couleurs quand on s'approche.
      if (o.futur) {
        const gris = clamp((Math.hypot(o.x - cam.x, o.z - cam.z) - 600) / 1300, 0, 1);
        ecrire(o.canvas, 'filter', `grayscale(${(Math.round(gris * 20) / 20).toFixed(2)})`);
      }
    }
    const annee = actuel >= 0 ? oeuvres[actuel].annee : anneeEn(cam.z - 380);
    if (annee !== anneeAffichee) afficherAnnee(annee);
  }

  // ---- Le temps : correspondance entre la position dans le couloir et l'année. ----
  const noeuds = [[Z_DEPART, 2006], ...travees.map(t => [t.z, t.annee])];
  function anneeEn(z) {
    if (z >= noeuds[0][0]) return noeuds[0][1];
    for (let k = 1; k < noeuds.length; k++) {
      if (z >= noeuds[k][0]) {
        const [z0, a0] = noeuds[k - 1], [z1, a1] = noeuds[k];
        return Math.round(a0 + (a1 - a0) * (z0 - z) / (z0 - z1));
      }
    }
    return 2046;
  }
  function zDeAnnee(a) {
    for (let k = 1; k < noeuds.length; k++) {
      if (noeuds[k][1] >= a) {
        const [z0, a0] = noeuds[k - 1], [z1, a1] = noeuds[k];
        return a1 === a0 ? z1 : z0 + (z1 - z0) * (a - a0) / (a1 - a0);
      }
    }
    return Z_FIN;
  }
  const curseur = $('curseur'), sortieAnnee = $('annee'), sortieEcart = $('ecart');
  let glisse = false;
  function ecart(a) {
    const n = a - AUJOURDHUI;
    if (n === 0) return "aujourd'hui";
    const ans = Math.abs(n) === 1 ? '1 an' : `${Math.abs(n)} ans`;
    return n < 0 ? `il y a ${ans}` : `dans ${ans}, souvenir du futur`;
  }
  function afficherAnnee(a) {
    anneeAffichee = a;
    sortieAnnee.textContent = a;
    sortieEcart.textContent = ecart(a);
    racine.dataset.epoque = a > AUJOURDHUI ? 'futur' : 'present';
    if (!glisse && document.activeElement !== curseur) curseur.value = a;
    curseur.setAttribute('aria-valuetext', `${a}, ${ecart(a)}`);
  }
  curseur.addEventListener('pointerdown', () => { glisse = true; });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { glisse = false; });
  curseur.addEventListener('input', () => {
    arreterVisite();
    if (actuel >= 0) quitter(false);
    entrer();
    cible.z = clamp(zDeAnnee(Number(curseur.value)) + 420, Z_FIN, Z_DEPART);
    bouger();
  });

  // ---- Se déplacer ----
  function entrer() { racine.classList.add('entre'); }
  function marcher(dz) {
    entrer();
    arreterVisite();
    if (actuel >= 0) quitter(false);
    cible.z = clamp(cible.z - dz, Z_FIN, Z_DEPART);
    bouger();
  }

  const en3d = () => racine.classList.contains('en-3d');
  addEventListener('wheel', e => {
    if (!en3d() || e.ctrlKey || (e.target instanceof Node && panneau.contains(e.target))) return;
    const accueil = e.target instanceof Element && e.target.closest('.accueil');
    if (accueil && !racine.classList.contains('entre') && accueil.scrollHeight > accueil.clientHeight) return;
    marcher((e.deltaMode === 1 ? 40 : 1) * (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * 1.3);
  }, { passive: true });

  let doigt = null;
  vue.addEventListener('touchstart', e => { doigt = en3d() ? e.touches[0].clientY : null; }, { passive: true });
  vue.addEventListener('touchmove', e => {
    const y = e.touches[0].clientY;
    if (doigt !== null) marcher((doigt - y) * 3);
    doigt = y;
  }, { passive: true });
  vue.addEventListener('touchend', () => { doigt = null; });

  vue.addEventListener('pointermove', e => {
    if (reduit.matches || e.pointerType !== 'mouse') return;
    const mx = e.clientX / innerWidth - 0.5, my = e.clientY / innerHeight - 0.5;
    const force = actuel >= 0 ? 0.3 : 1;
    regard.yaw = mx * 0.28 * force;
    regard.pitch = -my * 0.12 * force;
    bouger();
  });

  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || !en3d()) return;
    const cible_ = e.target instanceof Element ? e.target : document.body;
    if (cible_.closest('input, textarea, select, summary')) return;
    if (panneau.contains(cible_) && e.key !== 'Escape') return;
    switch (e.key) {
      case 'ArrowUp': marcher(150); break;
      case 'ArrowDown': marcher(-150); break;
      case 'ArrowRight': voisine(1, true); break;
      case 'ArrowLeft': voisine(-1, true); break;
      case 'Escape': if (actuel < 0 && !enVisite()) return; arreterVisite(); quitter(true); break;
      default: return;
    }
    e.preventDefault();
  });

  // ---- Regarder une œuvre de près ----
  const titre = $('panneau-titre'), notice = $('notice'), fiche = $('fiche'), position = $('position');
  const btnPrec = $('prec'), btnSuiv = $('suiv'), btnSon = $('son'), btnEcouter = $('ecouter');

  function viser(o) {
    // Distance pour que le tableau et son cartel tiennent dans la partie libre de l'écran.
    const r = vue.getBoundingClientRect(), p = panneau.getBoundingClientRect();
    const cote = innerWidth >= 900;
    const libreL = r.width - (cote ? p.width : 0), libreH = r.height - (cote ? 0 : p.height);
    const d = clamp(Math.max(LARGEUR_OEUVRE * P / (0.9 * libreL), HAUTEUR_OEUVRE * P / (0.8 * libreH)), 260, L - 60);
    cible.yaw = o.cote * Math.PI / 2;
    cible.pitch = 0;
    cible.x = o.cote * (L / 2 - d);
    cible.z = o.z;
    cible.y = -20;
    // Décentrage de l'objectif : l'œuvre se place au milieu de la partie libre (à gauche du panneau, ou au-dessus).
    centrer(cote ? libreL / 2 / r.width * 100 : 50, cote ? 44 : libreH / 2 / r.height * 100);
  }

  function centrer(x, y) {
    vue.style.perspectiveOrigin = `${x}% ${y}%`;
    monde.style.left = x + '%';
    monde.style.top = y + '%';
  }

  function regarder(i, { visite = false, focus = false } = {}) {
    if (!visite) arreterVisite();
    const o = oeuvres[clamp(i, 0, oeuvres.length - 1)];
    entrer();
    if (actuel >= 0 && actuel !== o.i) oeuvres[actuel].ctrl?.qualite(1);
    actuel = o.i;
    racine.classList.add('regard');
    titre.textContent = o.lien.textContent;
    notice.replaceChildren(o.modele.content.cloneNode(true));
    fiche.href = o.lien.getAttribute('href');
    position.textContent = `Œuvre ${o.i + 1} sur ${oeuvres.length}`;
    btnPrec.disabled = o.i === 0;
    btnSuiv.disabled = o.i === oeuvres.length - 1;
    btnSon.hidden = !o.ctrl?.piece?.son;
    panneau.hidden = false;
    viser(o);
    o.ctrl?.qualite(netteteProche()); // plus de détails vue de près
    monterProches();
    history.replaceState(null, '', '#' + o.id);
    if (!visite && parle()) arreter();
    btnEcouter.textContent = 'Écouter le cartel';
    choisirAnimees();
    bouger();
    if (focus) titre.focus({ preventScroll: true });
  }

  let retourFocus = false;
  const enVisite = () => racine.classList.contains('en-visite');
  function quitter(rendreFocus) {
    if (actuel < 0) return;
    const o = oeuvres[actuel];
    o.ctrl?.qualite(1);
    actuel = -1;
    racine.classList.remove('regard');
    panneau.hidden = true;
    arreter();
    Object.assign(cible, { x: 0, y: 0, yaw: 0, pitch: 0, z: clamp(o.z + 520, Z_FIN, Z_DEPART) });
    centrer(50, 50);
    history.replaceState(null, '', location.pathname + location.search);
    choisirAnimees();
    bouger();
    if (rendreFocus) {
      retourFocus = true; // le focus rendu au lien ne doit pas rouvrir l'œuvre
      o.lien.focus({ preventScroll: true });
      retourFocus = false;
    }
  }

  // Œuvre suivante ou précédente ; dans le couloir, la plus proche devant (ou derrière) soi.
  function voisine(sens, focus) {
    let i = actuel;
    if (i < 0) {
      const devant = oeuvres.filter(o => sens > 0 ? o.z < cam.z - 100 : o.z > cam.z + 100);
      if (!devant.length) return;
      i = sens > 0 ? devant[0].i : devant.at(-1).i;
    } else i += sens;
    if (i < 0 || i >= oeuvres.length) return;
    regarder(i);
    if (focus) oeuvres[i].lien.focus({ preventScroll: true });
  }

  for (const o of oeuvres) {
    o.lien.addEventListener('click', e => {
      // En liste, ou avec Ctrl/Cmd/Maj : le lien ouvre normalement la fiche de l'œuvre.
      if (!en3d() || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      regarder(o.i, { focus: true });
    });
    o.lien.addEventListener('focus', () => { if (en3d() && !retourFocus && !enVisite() && actuel !== o.i) regarder(o.i); });
    o.canvas.addEventListener('click', () => { if (en3d()) regarder(o.i); });
  }
  vue.addEventListener('click', e => { if (e.target === vue || e.target.closest('.decor')) quitter(false); });
  btnPrec.addEventListener('click', () => regarder(actuel - 1, { focus: true }));
  btnSuiv.addEventListener('click', () => regarder(actuel + 1, { focus: true }));
  $('retour').addEventListener('click', () => quitter(true));
  $('recommencer').addEventListener('click', () => { quitter(false); cible.z = Z_DEPART - 300; bouger(); $('curseur').focus(); });

  // ---- Audioguide et visite guidée ----
  const btnVisite = $('visite');
  let visiteEnCours = 0;
  const texteDe = o => {
    const n = o.modele.content;
    return `${o.lien.textContent}. ${n.querySelector('.date').textContent} ${n.querySelector('.texte').textContent}`;
  };
  const attendre = ms => new Promise(r => setTimeout(r, ms));

  quandVoix(ok => { btnEcouter.hidden = !ok; });
  btnEcouter.addEventListener('click', async () => {
    if (parle()) { arreter(); btnEcouter.textContent = 'Écouter le cartel'; return; }
    btnEcouter.textContent = 'Arrêter la lecture';
    await lire(texteDe(oeuvres[actuel]));
    btnEcouter.textContent = 'Écouter le cartel';
  });

  let audio = null;
  btnSon.addEventListener('click', () => {
    audio ||= new AudioContext();
    oeuvres[actuel]?.ctrl?.piece?.son?.(audio);
  });

  async function visiteGuidee(depart) {
    const jeton = ++visiteEnCours;
    racine.classList.add('en-visite');
    btnVisite.textContent = 'Arrêter la visite guidée';
    btnVisite.setAttribute('aria-pressed', 'true');
    for (let i = depart; i < oeuvres.length; i++) {
      regarder(i, { visite: true });
      await attendre(reduit.matches ? 400 : 1800); // le temps d'arriver devant l'œuvre
      if (jeton !== visiteEnCours) return;
      const lu = await lire(texteDe(oeuvres[i]));
      if (!lu) await attendre(Math.max(7000, texteDe(oeuvres[i]).length * 55)); // sans voix : le temps de lire
      if (jeton !== visiteEnCours) return;
      await attendre(900);
      if (jeton !== visiteEnCours) return;
    }
    arreterVisite();
  }
  function arreterVisite() {
    if (!racine.classList.contains('en-visite')) return;
    visiteEnCours++;
    arreter();
    racine.classList.remove('en-visite');
    btnVisite.textContent = 'Visite guidée';
    btnVisite.setAttribute('aria-pressed', 'false');
  }
  btnVisite.addEventListener('click', () => {
    if (racine.classList.contains('en-visite')) arreterVisite();
    else visiteGuidee(actuel >= 0 && actuel < oeuvres.length - 1 ? actuel : 0);
  });
  $('commencer').addEventListener('click', () => visiteGuidee(0));
  $('explorer').addEventListener('click', () => { entrer(); cible.z = zDe(1) + 900; bouger(); $('curseur').focus(); });

  // ---- Montage des œuvres : seulement celles proches du visiteur, une par tâche. ----
  // Chaque œuvre charge son module et prépare son dessin : en les étalant, le chargement de la page
  // ne bloque jamais le navigateur, et le téléphone ne garde en mémoire que les toiles utiles.
  let montageEnCours = false, toutMonter = false;
  async function monterProches() {
    if (montageEnCours) return;
    montageEnCours = true;
    for (;;) {
      const restantes = oeuvres.filter(o => !o.monte && (toutMonter || Math.abs(o.z - cam.z) < 3400 || o.i === actuel));
      if (!restantes.length) break;
      const o = restantes.reduce((a, b) => (Math.abs(a.z - cam.z) <= Math.abs(b.z - cam.z) ? a : b));
      o.monte = true;
      try {
        o.ctrl = await monter(o.canvas, { externe: true });
        if (toutEnPause) o.ctrl.pause(true);
        if (o.i === actuel) { btnSon.hidden = !o.ctrl.piece.son; o.ctrl.qualite(netteteProche()); }
      } catch (err) {
        o.li.classList.add('sans-oeuvre');
        console.warn('Œuvre non chargée :', o.id, err);
      }
      await new Promise(r => setTimeout(r, 0)); // rendre la main au navigateur entre deux œuvres
    }
    montageEnCours = false;
    choisirAnimees();
  }
  const netteteProche = () => Math.min(2, 3 / Math.min(devicePixelRatio || 1, 2));

  // ---- Animation des œuvres : seulement les plus proches dans le champ de vision. ----
  let toutEnPause = false;
  function choisirAnimees() {
    const fx = Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
    const vues = oeuvres
      .map(o => {
        const dx = o.x - cam.x, dz = o.z - cam.z, d = Math.hypot(dx, dz) || 1;
        return { o, d, face: (dx * fx + dz * fz) / d };
      })
      .filter(v => v.face > 0.35 && v.d < 2800)
      .sort((a, b) => a.d - b.d)
      .slice(0, actuel >= 0 ? 1 : 3)
      .map(v => v.o);
    for (const o of oeuvres) o.ctrl?.animer(vues.includes(o));
  }
  setInterval(() => { if (!document.hidden) { choisirAnimees(); monterProches(); } }, 400);

  const boutonsPause = [$('pause-tout'), $('pause-panneau')];
  for (const b of boutonsPause) b.addEventListener('click', () => {
    toutEnPause = !toutEnPause;
    for (const o of oeuvres) o.ctrl?.pause(toutEnPause);
    for (const x of boutonsPause) {
      x.textContent = toutEnPause ? 'Animer les œuvres' : 'Arrêter les animations';
      x.setAttribute('aria-pressed', String(toutEnPause));
    }
  });
  $('arret-visite').addEventListener('click', () => { arreterVisite(); titre.focus({ preventScroll: true }); });

  // Vue en liste, sans 3D (même contenu, pour qui préfère lire).
  const btnListe = $('liste');
  btnListe.addEventListener('click', () => {
    const liste = racine.classList.toggle('en-liste');
    racine.classList.toggle('en-3d', !liste);
    btnListe.textContent = liste ? 'Revenir au musée en 3D' : 'Afficher en liste';
    if (liste) { arreterVisite(); quitter(false); toutMonter = true; monterProches(); }
    else dimensionner();
  });

  $('liste-accueil').addEventListener('click', () => { btnListe.click(); $('titre').scrollIntoView(); });

  addEventListener('hashchange', () => {
    const i = oeuvres.findIndex(o => '#' + o.id === location.hash);
    const an = /^#(\d{4})$/.exec(location.hash);
    if (i >= 0 && i !== actuel) regarder(i);
    else if (an) { quitter(false); entrer(); cible.z = clamp(zDeAnnee(Number(an[1])) + 420, Z_FIN, Z_DEPART); bouger(); }
  });

  // ---- Lancement ----
  new ResizeObserver(dimensionner).observe(vue);
  dimensionner();
  const depart = oeuvres.findIndex(o => '#' + o.id === location.hash);
  const anneeDemandee = /^#(\d{4})$/.exec(location.hash); // lien direct vers une année : index.html#2015
  if (depart >= 0) {
    regarder(depart);
    Object.assign(cam, cible);
  } else if (anneeDemandee) {
    entrer();
    cible.z = cam.z = clamp(zDeAnnee(Number(anneeDemandee[1])) + 420, Z_FIN, Z_DEPART);
  }
  appliquer();
  racine.classList.add('pret');

  monterProches();
}
