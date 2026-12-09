"use strict";
// Méthodes de GameScene — usure des mobs refaits du monde 2 (data/mob-v2.js : grunt, diver, turret, tank, mine, bomber, kamikaze).
// Chaque état est un VRAI dessin animé (planche m_<type>_dmg, une ligne par état : abîmé, très abîmé, en feu), validé par Bio le 04/12/2026.
// Sous 70 %, 45 % puis 20 % de sa vie (comme les mobs du monde 1), le mob passe au vol abîmé suivant, à la même image : le vol ne s'arrête jamais.
// Une autre animation en cours (charge du kamikaze…) n'est pas touchée.
const MOB_WEAR = { states:[0.7, 0.45, 0.2] };            // fraction de vie sous laquelle on passe à l'état suivant

mixin(GameScene, {
  /* appelé à chaque image par updateEnemyBehavior pour les types de MOB_V2 */
  mobWearUpdate(e){
    if (!e.maxHp || e.hp <= 0) return;
    const f = e.hp/e.maxHp, st = f > MOB_WEAR.states[0] ? 0 : f > MOB_WEAR.states[1] ? 1 : f > MOB_WEAR.states[2] ? 2 : 3;
    if (st > (e._wst || 0)){
      e._wst = st;
      this.spawnHitParticles(e.x, e.y, 2 + st);
      sfx.plBreak({ pan:this.panOf(e.x) });
    }
    if (!e._wst) return;
    const t = e.enemyType, cur = e.anims.currentAnim, want = 'm_' + t + '_d' + e._wst + 'A';
    if (!cur || cur.key === want || (cur.key !== 'm_' + t + '_flyA' && cur.key.indexOf('m_' + t + '_d') !== 0)) return;
    const i = e.anims.currentFrame ? Math.max(0, cur.frames.indexOf(e.anims.currentFrame)) : 0;
    e.play({ key:want, startFrame:i });
  },
});
