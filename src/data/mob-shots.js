"use strict";
// Tirs animés des petits mobs (tourelle, tank, bombardier, shooter, élite, charo, sniper), dans la direction artistique des nouveaux mobs : de la LUMIÈRE additive à la couleur du mob.
// Fabriqués par sprite-factory/tools/mobshots.py (fx-factory) ; une feuille de tir 64x128 (8 images, tête en bas = le tir descend), un éclat de départ 128x128 (6 images), un impact 96x96 (8 images).
// head = point de la tête du projectile dans l'image, sc = échelle, r = rayon de collision en pixels du jeu, mz / im = échelles de l'éclat de départ et de l'impact.
const MOB_SHOT = {
  turret:  { head:[32, 94], sc:0.6,  r:4,   mz:0.45, im:0.5  },      // orbe de braise
  tank:    { head:[32, 88], sc:0.6,  r:5,   mz:0.5,  im:0.55 },      // scie d'acier qui tourne
  bomber:  { head:[32, 98], sc:0.5,  r:3.5, mz:0.45, im:0.5  },      // comète de feu
  shooter: { head:[32, 88], sc:0.55, r:4,   mz:0.4,  im:0.45 },      // shuriken de cristal
  elite:   { head:[32, 90], sc:0.6,  r:4,   mz:0.45, im:0.5  },      // croissant doré
  charo:   { head:[32, 92], sc:0.6,  r:4,   mz:0.45, im:0.5  },      // spirale magenta
  sniper:  { head:[32, 104], sc:0.6, r:3.5, mz:0.4,  im:0.5  },      // hélice
  drone:   { head:[32, 100], sc:0.6, r:4,   mz:0.4,  im:0.5  },      // éclair électrique
  spider:  { head:[32, 94], sc:0.65, r:5,   mz:0.45, im:0.55 },      // filet de soie lancé
  bomb:    { head:[32, 90], sc:0.6,  r:6,   mz:0.45, im:1.7  },      // bombe du bombardier (boule de lave) : im = taille de la grosse explosion
};
const MOB_SHOT_TEX = [];       // textures à charger (BootScene) : tir `ms_<mob>`, éclat `msMz_<mob>`, impact `msIm_<mob>`
Object.keys(MOB_SHOT).forEach(m=>{
  MOB_SHOT_TEX.push({ key:'ms_' + m, src:asset('sprites/ms_' + m + '.webp'), fw:64, fh:128, n:8 }, { key:'msMz_' + m, src:asset('sprites/ms_' + m + '_mz.webp'), fw:128, fh:128, n:6 }, { key:'msIm_' + m, src:asset('sprites/ms_' + m + '_im.webp'), fw:96, fh:96, n:8 });
});
