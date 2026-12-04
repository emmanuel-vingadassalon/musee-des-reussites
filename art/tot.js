// Chargé avant le premier affichage (script bloquant, quelques octets) : la page s'affiche
// tout de suite en mode 3D. Sans lui, l'accueil change de place quand le module arrive,
// ce qui fait « sauter » la page (décalage de mise en page, CLS).
// Mêmes conditions que musee3d.js, plus le support des modules qui le chargent.
if (CSS.supports('transform-style', 'preserve-3d') && 'noModule' in HTMLScriptElement.prototype) {
  document.documentElement.classList.add('js', 'en-3d');
}
