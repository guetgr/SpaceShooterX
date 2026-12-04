"use strict";
// Surcharge de la R&D et de l'atelier (règles : data/rd.js, rdSurCap / rdPriceAt ; validée par Bio le 04/12/2026) : ce que les deux écrans partagent
// (fiches de la R&D, ui/rd-ui.js ; lignes de l'atelier, home/garage.js).
//  - rdLvText(v)  : étiquette de niveau, « NIV 5 / 8 », ou « SURCHARGE NIV 12 / 16 » quand la fiche est en surcharge ;
//  - rdSurAttr(v) : classe et intensité (--k, de 0 à 1 selon les niveaux de surcharge achetés) d'une fiche en surcharge ;
//  - rdZapStart() : éclairs jaunes autour des fiches en surcharge visibles : des arcs brisés qui courent sur le bord, redessinés une dizaine de fois
//    par seconde, plus nombreux quand la surcharge monte. La boucle s'arrête seule quand aucune fiche en surcharge n'est à l'écran ; sans animation si
//    le système demande de réduire les mouvements.

function rdSurK(v){ return v.sur > v.cap ? Math.max(0, Math.min(1, (v.level - v.cap)/(v.sur - v.cap))) : 0; }
function rdLvText(v){ return v.inSur ? '<i class="sur-tag">SURCHARGE</i>NIV ' + v.level + ' / ' + v.sur : 'NIV ' + v.level + ' / ' + v.cap; }
function rdSurAttr(v){ return v.inSur ? { cls:' is-sur', style:' style="--k:' + rdSurK(v).toFixed(2) + '"' } : { cls:'', style:'' }; }

let rdZapTimer = null;
function rdZapStart(){
  if (rdZapTimer || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  rdZapTick();
}
function rdZapTick(){
  const els = Array.from(document.querySelectorAll('.is-sur')).filter(el=> el.offsetParent !== null);
  if (!els.length){ rdZapTimer = null; return; }
  els.forEach(rdZapDraw);
  rdZapTimer = setTimeout(rdZapTick, 70 + Math.random()*60);
}

// un arc : points le long du bord (rectangle W × H parcouru dans le sens des aiguilles), décalés vers l'extérieur et secoués de ±amp px
function rdZapArc(W, H, t0, len, amp){
  const P = 2*(W + H), at = t=>{ t = ((t % P) + P) % P; if (t < W) return [t, 0, 0, -1]; t -= W; if (t < H) return [W, t, 1, 0]; t -= H; if (t < W) return [W - t, H, 0, 1]; t -= W; return [0, H - t, -1, 0]; };
  const n = Math.max(4, Math.round(len/7)), pts = [];
  for (let i = 0; i <= n; i++){ const [x, y, nx, ny] = at(t0 + len*i/n), j = (i === 0 || i === n) ? 0 : (Math.random()*2 - 1)*amp; pts.push([x + nx*(j + 1.5), y + ny*(j + 1.5)]); }
  return pts;
}
const rdZapPath = pts=> 'M' + pts.map(p=> p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');

function rdZapDraw(el){
  let svg = el.querySelector(':scope > .sur-zap');
  if (!svg){ svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'sur-zap'); svg.setAttribute('aria-hidden', 'true'); el.prepend(svg); }
  const cs = getComputedStyle(el), k = parseFloat(cs.getPropertyValue('--k')) || 0, W = parseFloat(cs.width), H = parseFloat(cs.height), P = 2*(W + H), M = 7;      // tailles propres à la fiche (avant tout zoom) ; M = marge du dessin autour d'elle
  const count = 1 + Math.round(k*3) + (Math.random() < 0.35 ? 1 : 0);
  let d = '';
  for (let i = 0; i < count; i++){
    const pts = rdZapArc(W, H, Math.random()*P, 22 + Math.random()*(30 + 50*k), 2 + 2.5*k).map(p=> [p[0] + M, p[1] + M]);
    d += rdZapPath(pts);
    if (Math.random() < 0.3 + 0.4*k){                                                                  // une petite branche qui part du milieu de l'arc
      const a = pts[(pts.length/2) | 0], b = [a[0] + (Math.random()*2 - 1)*10, a[1] + (Math.random()*2 - 1)*10];
      d += rdZapPath([a, [(a[0] + b[0])/2 + (Math.random()*2 - 1)*3, (a[1] + b[1])/2 + (Math.random()*2 - 1)*3], b]);
    }
  }
  svg.innerHTML = Math.random() < 0.12 ? '' : '<path class="o" d="' + d + '"/><path class="c" d="' + d + '"/>';      // de temps en temps, un trou : le courant crépite
}
