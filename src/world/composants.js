"use strict";
// Méthodes de GameScene — composants ◆ : lâchés par les machines détruites, ramassés à l'aimant, comptés dans le HUD (règles : data/composants.js).
mixin(GameScene, {
  // un composant posé dans le monde : UN SEUL format, petit (plus de gros composants : on en gagnait trop) ; sprite = un engrenage rouillé (compGearS, 20 px, à la taille d'affichage), qui tourne doucement ; l'icône ◆ de l'interface (ui_frag.png) est le même engrenage en 24 px
  spawnComposantAt(x, y, _kind, vy){
    const c = this.comps.create(x, y, 'compGearS');
    c.setDepth(3); c.spin = Math.random() < 0.5 ? 1 : -1; c.setAngle(Math.random()*360);
    c.compValue = COMP.smallValue; c.ph = Math.random()*6.2832;
    c.body.velocity.y = vy === undefined ? 30 : vy;
  },

  // un ennemi (pas un boss) vient de mourir : un lourd lâche plusieurs composants, les autres parfois un seul. Rien dans le tutoriel.
  composantDrop(enemy){
    if (this.tuto) return;
    const n = COMP.heavyTypes.indexOf(enemy.enemyType) >= 0 ? COMP.heavySmall : (Math.random() < COMP.dropChance ? 1 : 0);
    for (let i=0;i<n;i++) this.spawnComposantAt(enemy.x + Phaser.Math.Between(-16,16), enemy.y + Phaser.Math.Between(-16,16), 'compS');
  },

  // pluie de gros composants (boss, Trésorin) : dispersés autour du point, ils descendent vers la camionnette comme la pluie de cristaux des boss
  composantShower(x, y, n){      // pluie de n petits composants
    for (let i=0;i<n;i++) this.spawnComposantAt(x + Phaser.Math.Between(-70, 70), y + Phaser.Math.Between(-30, 40), 'compS', Phaser.Math.Between(60, 120));
  },

  onCollectComposant(player, c){
    if (!c.active) return;
    this.runComposants += c.compValue || COMP.smallValue;
    this.spawnGemBurst(c.x, c.y, 'gemL');
    c.destroy();
    sfx.gem();
  },

  // aimant : même règle que les cristaux (portée, tempête magnétique, collecte auto) ; à la victoire (levelWin), tout est aspiré
  updateComposants(time, delta){
    const storm = this.elapsed < (this._magnetUntil||0) || this._compVacuum;
    this.comps.children.iterate(c=>{
      if (!c) return;
      c.angle += c.spin*delta*0.05;
      if (storm || Phaser.Math.Distance.Between(c.x, c.y, this.player.x, this.player.y) < this.stats.magnetRadius) this.juiceMagnet(c, delta, storm);
    });
  },

  // valeur des composants encore à l'écran (crédités à la victoire)
  composantsOnScreenValue(){
    let v = 0; this.comps.children.iterate(c=>{ if (c && c.active) v += c.compValue || COMP.smallValue; }); return v;
  },
});
