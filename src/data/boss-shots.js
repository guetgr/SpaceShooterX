"use strict";
// Tirs animés des anciens boss (Dreadnought, Faucheuse, Ruche, Prisme, Kraken, Éclipse, Hydre), dans la direction artistique des nouveaux mobs : de la LUMIÈRE additive à la couleur du boss, qui change à chaque PHASE (1, 2, 3).
// Fabriqués par sprite-factory/tools/bossshots.py (fx-factory), formes choisies par Bio. Par boss et par phase : tir `msb_<boss>_p<k>` (64x128, 8 images, tête en bas), éclat de départ `msbMz_…` (128x128, 6 images), impact `msbIm_…` (96x96, 8 images).
// head = point de la tête dans l'image, sc = échelle (x BOSS_SHOT_PHASE_SC selon la phase), r = rayon de collision (pixels du jeu), mz / im = échelles de l'éclat et de l'impact.
const BOSS_SHOT = {
  dread:     { head:[32, 98], sc:0.6,  r:5, mz:0.6, im:0.7  },      // obus-comète
  faucheuse: { head:[32, 90], sc:0.7,  r:8, mz:0.6, im:0.7  },      // faux (croissant)
  ruche:     { head:[32, 90], sc:0.6,  r:6, mz:0.6, im:0.7  },      // goutte d'acide
  prisme:    { head:[32, 92], sc:0.6,  r:7, mz:0.6, im:0.7  },      // spirale
  kraken:    { head:[32, 90], sc:0.65, r:8, mz:0.6, im:0.7  },      // encre
  eclipse:   { head:[32, 106], sc:0.6, r:5, mz:0.6, im:0.7  },      // étoile
  hydre:     { head:[32, 98], sc:0.55, r:6, mz:0.6, im:0.7  },      // crachat
};
const BOSS_SHOT_PHASE_SC = [1, 1.12, 1.25];
const BOSS_SHOT_OF_TEX = { fauCr:'faucheuse', ruSpore:'ruche', prSpiral:'prisme', ecOrb:'eclipse', hyVenom:'hydre', bpInk:'kraken' };      // ancien tir -> boss
const BOSS_SHOT_TEX = [];
Object.keys(BOSS_SHOT).forEach(b=>[1, 2, 3].forEach(p=>{
  const f = 'sprites/msb_' + b + '_p' + p;
  BOSS_SHOT_TEX.push({ key:'msb_' + b + '_p' + p, src:asset(f + '.webp'), fw:64, fh:128, n:8 }, { key:'msbMz_' + b + '_p' + p, src:asset(f + '_mz.webp'), fw:128, fh:128, n:6 }, { key:'msbIm_' + b + '_p' + p, src:asset(f + '_im.webp'), fw:96, fh:96, n:8 });
}));
