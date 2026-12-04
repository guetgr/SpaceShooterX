"use strict";
// Méthodes de GameScene — tirs animés des petits mobs (données : data/mob-shots.js). Même mécanique que l'orbe des satellites : tête vers l'avant, additif, collision en cercle sur la tête.
mixin(GameScene, {
  // habille le tir `b` du mob `e` (tiré dans la direction `ang`) ; renvoie false si ce mob garde son ancien tir
  mobShotSkin(b, e, ang){
    const c = MOB_SHOT[e.enemyType]; if (!c) return false;
    b.setTexture('ms_' + e.enemyType, 0).setScale(c.sc).setOrigin(c.head[0]/64, c.head[1]/128).setRotation(ang - Math.PI/2).setBlendMode(Phaser.BlendModes.ADD);
    const r = c.r / c.sc; b.body.setCircle(r, c.head[0] - r, c.head[1] - r); b.play('ms_' + e.enemyType); b._impact = e.enemyType;
    return true;
  },
  // éclat de lumière à la bouche du mob qui tire
  mobMuzzle(e){
    const c = MOB_SHOT[e.enemyType]; if (!c) return;
    this.acFx('msMz_' + e.enemyType, 'msMz_' + e.enemyType, e.x, e.y + 22, c.mz, { depth:7 });
  },
});
