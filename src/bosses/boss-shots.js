"use strict";
// Méthodes de GameScene — tirs animés des anciens boss (données : data/boss-shots.js).
mixin(GameScene, {
  // le boss à qui appartient un tir : le boss actif le plus proche du point de départ (les tirs de double boss, de têtes d'hydre, de miroirs du Prisme...)
  bossShotOwner(x, y){
    let best = null, bd = 1e12;
    (this.bosses || []).forEach(b=>{ if (b && b.active){ const d = (b.x - x)*(b.x - x) + (b.y - y)*(b.y - y); if (d < bd){ bd = d; best = b; } } });
    return best || this.currentBoss || null;
  },
  // habille le tir `b` (déjà créé par bossShot) avec le tir animé du boss et de sa phase ; renvoie false si ce boss garde son ancien tir
  bossShotSkin(b, x, y, ang, o){
    const owner = this.bossShotOwner(x, y), id = BOSS_SHOT_OF_TEX[o.tex] || (owner && owner.bossId), c = BOSS_SHOT[id]; if (!c) return false;
    const phase = Math.max(1, Math.min(3, (o.frame !== undefined && BOSS_SHOT_OF_TEX[o.tex]) ? o.frame + 1 : ((owner && owner.phase) || 1))), sc = c.sc*BOSS_SHOT_PHASE_SC[phase - 1], key = 'msb_' + id + '_p' + phase;
    b.clearTint(); b.setTexture(key, 0).setScale(sc).setOrigin(c.head[0]/64, c.head[1]/128).setRotation(ang - Math.PI/2).setBlendMode(Phaser.BlendModes.ADD);
    const r = c.r*(1 + 0.1*(phase - 1))/sc; b.body.setCircle(r, c.head[0] - r, c.head[1] - r); b.play(key); b._skin = true; b._impactKey = 'msbIm_' + id + '_p' + phase; b._impactSc = c.im;
    if (this.time.now - (this._bMzT || 0) > 140){ this._bMzT = this.time.now; this.acFx('msbMz_' + id + '_p' + phase, 'msbMz_' + id + '_p' + phase, x, y, c.mz, { depth:7 }); }      // éclat de départ (une fois par salve)
    return true;
  },
});
