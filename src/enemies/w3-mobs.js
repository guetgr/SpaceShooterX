"use strict";
// Méthodes de GameScene — les 6 mobs du MONDE 3 (types 'w3araignee', 'w3radie', 'w3huissier', 'w3forfait' (+ ses options 'w3forfaitMini'), 'w3embaumeur', 'w3porte').
// Reprise fidèle de la planche « 6 mobs animés » validée par Bio le 07/12 (sprite-factory/assets/images/mobw3anim/planche_mobs_validee.html) :
//   vol animé (32 images), geste de tir (16 images) puis tir au sommet du geste, tirs violets (une forme par mob), halos et lumières additives, moteurs et réacteurs,
//   éclair blanc quand il est touché, fumée et étincelles sous 55 % de vie, onde de soin de l'embaumeur, bouclier bleu en forme de cercueil du porte-cercueil (clignote quand il encaisse),
//   destruction en éclats dessinés par l'usine dans les boules de feu.
// Le mob est un vrai ennemi du jeu (corps physique, PV, tirs du joueur, XP, bestiaire) ; son dessin est la planche (feuille w3_anim_<id>) et tous ses effets sont peints sur la couche du monde 3 (world/w3-layer.js).
(function(){
  const { TAU, rnd, clamp, img, ok, glow, puff, fire } = W3FX;
  const SHOT_F = 64, SHOT_CY = 40, SHOT_K = 0.8;              // tirs : cases de 64 px, centre du projectile à 40 px (sa traînée monte au-dessus), dessinés à 80 % de la planche
  // les 6 formes de tir de la planche (drawShot), au point (0, 0), au temps t
  function drawShot(c, k, t, ph){
    if (k === 'soie'){ glow(c, 0, 0, 20, '215,150,255'); c.strokeStyle = 'rgba(235,215,255,.8)'; c.lineWidth = 1.2; for (let i = -2; i <= 2; i++){ c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(i*5 + Math.sin(t*9 + i)*3, -10, i*7, -22 - Math.abs(i)*2); c.stroke(); } c.fillStyle = '#f2e6ff'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); }
    if (k === 'tampon'){ glow(c, 0, 0, 22, '150,60,255'); c.rotate(t*8); c.strokeStyle = '#c58bff'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.stroke(); c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.stroke(); for (let i = 0; i < 8; i++){ c.rotate(TAU/8); c.fillStyle = '#e2c6ff'; c.fillRect(8, -1.5, 3, 3); } }
    if (k === 'cire'){ glow(c, 0, 0, 16, '190,60,230'); c.fillStyle = '#b44ee8'; c.beginPath(); c.moveTo(0, -12); c.quadraticCurveTo(7, -1, 5, 4); c.arc(0, 3, 5.4, 0, Math.PI); c.quadraticCurveTo(-7, -1, 0, -12); c.fill(); c.fillStyle = '#f0c8ff'; c.beginPath(); c.arc(-1.5, 3, 1.8, 0, TAU); c.fill(); }
    if (k === 'etiquette'){ glow(c, 0, 0, 20, '120,80,255'); c.rotate(t*11 + ph); const g = c.createLinearGradient(-8, -8, 8, 8); g.addColorStop(0, '#e4d8ff'); g.addColorStop(1, '#6a3fe0'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -11); c.lineTo(6, 0); c.lineTo(0, 11); c.lineTo(-6, 0); c.closePath(); c.fill(); }
    if (k === 'fiole'){ for (let i = 1; i < 5; i++) glow(c, Math.sin(t*12 + i)*3, -i*9, 12 - i, '240,130,255', 0.6 - i*0.1); glow(c, 0, 0, 18, '255,90,230'); c.fillStyle = '#ffd6fb'; c.beginPath(); c.ellipse(0, 0, 3.5, 9, 0, 0, TAU); c.fill(); }
    if (k === 'petit'){ glow(c, 0, 0, 13, '175,110,255'); c.fillStyle = '#efe0ff'; c.fillRect(-1.5, -6, 3, 11); }
  }
  const SHOT_R = { soie:5, tampon:7, cire:5, etiquette:6, fiole:5, petit:3 };     // rayon de collision (px du jeu)

  mixin(GameScene, {
    // feuilles animées des 6 tirs (8 images sur un tour d'animation), faites une fois par partie
    w3MobTextures(){
      Object.keys(SHOT_R).forEach(k=>{
        const key = 'w3s_' + k; if (this.textures.exists(key)) return;
        const cv = document.createElement('canvas'); cv.width = SHOT_F*8; cv.height = SHOT_F; const c = cv.getContext('2d');
        for (let i = 0; i < 8; i++){ c.save(); c.translate(i*SHOT_F + SHOT_F/2, SHOT_CY); c.scale(SHOT_K, SHOT_K); drawShot(c, k, i/8*(TAU/8), 0); c.restore(); }
        const tex = this.textures.addCanvas(key, cv); for (let i = 0; i < 8; i++) tex.add(i, 0, i*SHOT_F, 0, SHOT_F, SHOT_F);
        if (!this.anims.exists(key)) this.anims.create({ key, frames:this.anims.generateFrameNumbers(key, { start:0, end:7 }), frameRate:10, repeat:-1 });
      });
    },

    /* ---------- apparition (enemies/spawning.js) ---------- */
    w3MobInit(e, x, st, hpScale, speedScale){
      const M = W3_MOBS[e.enemyType], S = M.size*W3_MOB_K;
      this.w3on = true; this.w3MobTextures();
      e.hp = st.hp*hpScale; e.maxHp = e.hp; e.scoreValue = st.score; e.contactDamage = st.dmg;
      e.setScale(S/110); e.setFrame(0);
      const m = e._w3 = { M, S, kk:W3_MOB_K*(M.mini ? M.size/M.mini : 1), t:rnd(0, 10), atk:-1, next:1.6, fired:0, recoil:0, hit:0, shHit:0, pulse:-1, healT:2.4, lastHp:e.hp, lastSh:0, f:-1, mat:1 };
      if (M.shield){ e.shieldHp = (st.shield || 0)*hpScale; e.shieldMaxHp = e.shieldHp; e.shieldRegenDelay = 0; m.lastSh = e.shieldHp; }
      if (M.move === 'walk'){            // l'araignée se matérialise n'importe où dans le haut de l'écran, puis marche vers toi
        const vx = this.visibleXRange(50), vy = this.visibleYRange(0);
        e.x = rnd(vx.min, vx.max); e.y = vy.min + rnd(70, Math.max(90, (vy.max - vy.min)*0.4)); e.body.reset(e.x, e.y);
        m.mat = 0; e.setAlpha(0); e.body.velocity.set(0, 0);
      } else {
        e.body.velocity.y = enemyVy(st, speedScale); e.baseX = x; m.vy0 = e.body.velocity.y;
        if (M.move === 'hover') e.stopY = Phaser.Math.Between(120, 220);
      }
    },
    // l'arrivée d'un boss du monde 3 (bosses/w3.js) : les mobs encore présents s'en vont (sans tirer), le combat du boss se fait sans mobs normaux
    w3MobsLeave(){ this.enemies.children.iterate(e=>{ if (e && e.active && e._w3 && !e.isBossPart){ e._w3.leave = true; if (e._w3.atk >= 0) e._w3.atk = -1; } }); },
    w3MobPos(e, gx, gy){ const m = e._w3, k = m.S/400; return [e.x + (gx - 200)*k, e.y + (gy - 200)*k - m.recoil]; },

    /* ---------- à chaque image (enemies/ai.js) ---------- */
    w3MobUpdate(e, delta){
      const m = e._w3, M = m.M, dt = delta/1000, pl = this.player, kk = m.kk; m.t += dt;
      if (e.hp < m.lastHp - 1e-6) m.hit = 1; m.lastHp = e.hp;                                       // éclair blanc quand il est touché
      if (M.shield){
        const sh = e.shieldHp || 0; if (sh < m.lastSh - 1e-6) m.shHit = 1; m.lastSh = sh;          // le bouclier clignote quand il encaisse
        const mul = this.alertLevel >= 5 ? 1.6 : 1;                                                  // il se recharge comme celui du shieldedGrunt
        if (sh < e.shieldMaxHp){ if (e.shieldRegenDelay > 0) e.shieldRegenDelay -= delta*mul; else e.shieldHp = Math.min(e.shieldMaxHp, sh + (e.shieldMaxHp/3)*mul*dt); }
      }
      // déplacement
      if (m.leave){                // un boss arrive : il cesse le combat et file vers le bas de l'écran
        if (m.mat < 1){ m.mat = 1; }
        e.body.velocity.x *= Math.pow(0.1, dt); e.body.velocity.y = Math.min(420, Math.max(60, e.body.velocity.y) + 700*dt);
      } else if (M.move === 'walk'){
        if (m.mat < 1){ m.mat = Math.min(1, m.mat + dt/0.6); e.setAlpha(m.mat); }
        else { const tx = pl && pl.active ? pl.x : e.x; e.body.velocity.x = clamp((tx - e.x)*0.6, -42, 42) + Math.cos(m.t*0.8)*36; e.body.velocity.y = 65 + Math.sin(m.t*1.6)*12; }
      } else if (M.move === 'zigzag'){
        e.x = e.baseX + Math.sin(m.t*3)*95*kk;
      } else {
        if (m.stay == null && e.y >= e.stopY && e.body.velocity.y !== 0){ e.body.velocity.y = 0; m.by = e.y; m.stay = rnd(4, 5.5); }
        if (m.stay > 0 && m.by != null){ e.x = e.baseX + Math.sin(m.t*0.7)*80*kk; e.y = m.by + Math.sin(m.t*1.1)*16*kk;
          if ((m.stay -= dt) <= 0) e.body.velocity.y = Math.max(110, m.vy0*2); }          // après quelques salves, il repart vers le bas et quitte l'écran (le centre ne se remplit pas)
      }
      if (M.ghost){ const ph = (m.t % 4) > 3.1; if (ph !== !!e.phased){ e.phased = ph; } e.setAlpha(ph ? 0.28 : 1); }      // « radié » : presque invisible, les tirs le traversent
      if (M.heal){ m.healT -= dt; if (m.healT <= 0){ m.healT = 3; m.pulse = 0; this.w3MobHeal(e); } }
      if (m.pulse >= 0){ m.pulse += dt*1.3; if (m.pulse > 1) m.pulse = -1; }
      m.recoil *= Math.pow(0.002, dt); m.hit = Math.max(0, m.hit - dt*6); m.shHit = Math.max(0, m.shHit - dt*2.2);
      // geste de tir, puis tir au sommet du geste
      const vy = this.visibleYRange(0), onScreen = e.y > vy.min + 20 && e.y < vy.max - 60, petit = M.shot === 'petit';
      if (m.atk < 0){ m.next -= dt; if (m.next <= 0 && !m.leave && onScreen && m.mat >= 1 && pl && pl.active){ m.atk = 0; m.fired = 0; } }
      else {
        m.atk += dt/(petit ? 0.6 : 1.05);
        const shots = petit ? 3 : 2, th = 0.38 + m.fired*(petit ? 0.14 : 0.2);
        if (m.fired < shots && m.atk >= th){ m.fired++; this.w3MobVolley(e); m.recoil = (petit ? 9 : 6)*kk; }
        if (m.atk >= 1){ m.atk = -1; m.next = this.rollFireCd(1400, 2400, 40)/1000; }
      }
      const f = m.atk >= 0 ? 32 + Math.min(15, Math.floor(m.atk*16)) : Math.floor(m.t*(M.ghost ? 14 : 18)) % 32;
      if (f !== m.f){ m.f = f; e.setFrame(f); }
      e.setOrigin(0.5, 0.5 + m.recoil/m.S);                                                          // recul du tir
      if (e.hp < e.maxHp*0.55 && Math.random() < dt*14 && this.w3fx) this.w3fx.smoke.push({ x:e.x + rnd(-25, 25)*kk, y:e.y + rnd(-20, 15)*kk, r:5*kk, a:0.55 });
    },
    w3MobVolley(e){
      const m = e._w3, M = m.M, pl = this.player; if (!pl || !pl.active) return;
      try { sfx.enemyShot({ pan:this.panOf(e.x) }); } catch(err){ /* ignore */ }
      const key = 'w3s_' + M.shot, petit = M.shot === 'petit', r = SHOT_R[M.shot];
      if (m.gunOff == null) m.gunOff = Math.floor(Math.random()*M.guns.length);
      const [gx, gy] = M.guns[(m.fired + m.gunOff) % M.guns.length], [x, y] = this.w3MobPos(e, gx, gy);      // un canon par tir, à tour de rôle
      if (this.w3fx) this.w3fx.fx.push({ x, y, r:26*m.kk, a:1, col:M.col });                         // éclair de départ
      if (this._bLoad > BULLET_CAP) return;
      const b = this.enemyBullets.create(x, y, key, 0); b.setDepth(4); b.setOrigin(0.5, SHOT_CY/SHOT_F); b.damage = this.waveDamage(e, 7); b.play(key);
      b.body.setCircle(r, SHOT_F/2 - r, SHOT_CY - r);
      b.body.velocity.set((pl.x - x)*0.25, this.eSpd(petit ? 330 : 210));
    },
    // onde de soin de l'embaumeur : lui et les ennemis proches reprennent 20 % de leur vie
    w3MobHeal(e){
      const R = 100;                                                     // portée de l'onde (son anneau dessiné va jusque-là)
      this.enemies.children.iterate(o=>{ if (!o || !o.active || o.enemyType === 'boss' || !o.maxHp) return; if (Phaser.Math.Distance.Between(e.x, e.y, o.x, o.y) <= R) o.hp = Math.min(o.maxHp, o.hp + o.maxHp*0.2); });
      if (e._w3) e._w3.lastHp = e.hp;
    },

    /* ---------- mort (combat/damage.js killEnemy) : éclats dans les boules de feu ; le forfait lâche ses deux options ---------- */
    w3MobDeath(e){
      const m = e._w3; if (!m) return; const M = m.M, L = this.w3fx || (this.w3on ? this.w3Layer() : null); if (!L) return;
      const S = m.S, kc = S/220, q = m.kk*1.4, many = L.booms.length > 8;
      const shards = (W3_SHARDS[M.id] || []).map(([cx, cy], i)=>{ const ox = (cx - 110)*kc, oy = (cy - 110)*kc, a = Math.atan2(oy, ox) + rnd(-0.5, 0.5), sp = rnd(35, 150)*q;
        return { i, cx, cy, x:e.x + ox, y:e.y + oy, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp - rnd(0, 30)*q, r:0, vr:rnd(-5, 5), life:rnd(1.2, 2.2), trail:[] }; });
      const sparks = Array.from({ length:many ? 20 : 70 }, ()=>{ const a = rnd(0, TAU), v = rnd(60, 300)*q; return { x:e.x, y:e.y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, a:rnd(0.5, 1.2), r:rnd(2.5, 7)*q }; });
      const booms = Array.from({ length:7 }, (_, i)=>({ dx:i ? rnd(-0.32, 0.32)*S : 0, dy:i ? rnd(-0.26, 0.26)*S : 0, at:i ? rnd(0.04, 0.5) : 0, s:i ? rnd(0.35, 0.7)*S : S*1.15, d:rnd(0.4, 0.65) }));
      L.booms.push({ id:M.id, x:e.x, y:e.y, S, q, d:0, shards, sparks, booms });
      if (M.split && this.running){
        [-1, 1].forEach(s=>{ const c = this.spawnOneEnemy(M.split, e.x + s*22); if (!c) return; c.x = e.x + s*22; c.y = e.y; c.body.reset(c.x, c.y); c.baseX = c.x; c.body.velocity.y = 70; if (c._w3) c._w3.t = s > 0 ? Math.PI : 0; });
      }
    },

    /* ---------- dessin de tous les mobs du monde 3 sur la couche (world/w3-layer.js) ---------- */
    w3MobsDraw(c, dt){
      const L = this.w3fx;
      this.enemies.children.iterate(e=>{ if (e && e.active && e._w3) this.w3MobPaint(c, e); });
      L.smoke.forEach(s=>{ s.y -= 26*dt; s.r += 16*dt; s.a -= dt*0.5; }); L.smoke = L.smoke.filter(s=> s.a > 0);
      const P = puff(); L.smoke.forEach(s=>{ c.globalAlpha = Math.max(0, s.a); c.drawImage(P, s.x - s.r*1.5, s.y - s.r*1.5, s.r*3, s.r*3); }); c.globalAlpha = 1;
      L.booms.forEach(b=> this.w3BoomPaint(c, b, dt)); L.booms = L.booms.filter(b=> b.d <= 2.4);
      L.fx.forEach(f=>{ f.a -= dt*4; glow(c, f.x, f.y, f.r*(1.4 - f.a*0.4), f.col, f.a, true); }); L.fx = L.fx.filter(f=> f.a > 0);
    },
    w3MobPaint(c, e){
      const m = e._w3, M = m.M, t = m.t, kk = m.kk, S = m.S, y = e.y - m.recoil, alpha = e.alpha, pos = (gx, gy)=> this.w3MobPos(e, gx, gy);
      glow(c, e.x, y, S*0.62, M.col, 0.16*alpha);
      if (M.engines) M.engines.forEach(([gx, gy])=>{ const down = m.atk >= 0 ? Math.sin(Math.min(1, m.atk)*Math.PI)*62 : 0, [x, yy] = pos(gx, gy + down), fl = 0.85 + 0.15*Math.sin(t*40 + gx);
        for (let i = 1; i <= 4; i++) glow(c, x, yy - i*11*fl*kk, (20 - i*3)*kk, '140,70,255', 0.75 - i*0.13); });
      if (M.thrusters) M.thrusters.forEach(([gx, gy], i)=>{ const [x, yy] = pos(gx, gy), fl = 0.8 + 0.2*Math.sin(t*22 + i*2), dir = i < 2 ? (i ? 1 : -1) : 0;
        for (let j = 1; j <= 3; j++) glow(c, x + dir*j*7*kk, yy - (i < 2 ? 0 : -j*3*kk), (15 - j*3)*kk, '165,80,255', (0.7 - j*0.17)*fl); });
      M.lights.forEach(([gx, gy, r], i)=>{ const [x, yy] = pos(gx, gy), p = M.ghost ? (Math.sin(t*7 + i*2.1) > -0.2 ? 1 : 0.2) : 0.6 + 0.4*Math.sin(t*4 + i*1.3); glow(c, x, yy, r*(S/400)*2.4, M.col, p*0.75*alpha, r > 20); });
      if (M.thrusters) M.thrusters.forEach(([gx, gy], i)=>{ const [x, yy] = pos(gx, gy); glow(c, x, yy, 17*kk, '185,110,255', 0.75 + 0.25*Math.sin(t*22 + i*2), true); });
      if (M.engines) M.engines.forEach(([gx, gy])=>{ const down = m.atk >= 0 ? Math.sin(Math.min(1, m.atk)*Math.PI)*62 : 0, [x, yy] = pos(gx, gy + down); glow(c, x, yy, 27*kk, '165,95,255', 0.45 + 0.2*Math.sin(t*9 + gx), true); });
      if (m.atk >= 0 && m.atk < 0.45) M.guns.forEach(([gx, gy])=>{ const [x, yy] = pos(gx, gy); glow(c, x, yy, (8 + m.atk*55)*kk, M.col, m.atk*2, true); });           // charge
      if (m.hit > 0){ const sh = img('w3_anim_' + M.id); if (ok(sh)){ const f = m.f < 0 ? 0 : m.f; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = m.hit*0.6*alpha; c.drawImage(sh, (f % 8)*110, Math.floor(f/8)*110, 110, 110, e.x - S/2 + rnd(-3, 3)*kk, y - S/2, S, S); c.restore(); } }
      if (e.hp < e.maxHp*0.55){ for (let i = 0; i < 2; i++){ const gx = e.x + (i ? 22 : -18)*kk, gy = y + (i ? -12 : 14)*kk; glow(c, gx, gy, (13 + 4*Math.sin(t*25 + i))*kk, '255,140,50', 0.85);
        if (Math.random() < 0.3){ c.strokeStyle = '#ffd9a0'; c.lineWidth = 1; c.beginPath(); c.moveTo(gx, y); c.lineTo(e.x + rnd(-40, 40)*kk, y + rnd(-30, 30)*kk); c.stroke(); } } }
      if (m.pulse >= 0){ c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++){ c.strokeStyle = 'rgba(215,110,255,' + (1 - m.pulse)*(0.8 - i*0.25) + ')'; c.lineWidth = (3 + i*5)*kk; c.beginPath(); c.arc(e.x, y, (25 + m.pulse*130)*kk*1.3, 0, TAU); c.stroke(); } c.restore(); glow(c, e.x, y, 90*kk*1.3, '215,90,255', (1 - m.pulse)*0.8); }
      if (M.shield && (e.shieldHp || 0) > 0){
        const cy = y + S*0.56, w = S*0.2, h = S*0.25, blink = m.shHit > 0 ? (Math.sin(t*45) > 0 ? 1 : 0.15) : 0.55, x = e.x;
        const path = ()=>{ c.beginPath(); c.moveTo(x - w*0.55, cy + h); c.lineTo(x - w, cy + h*0.42); c.lineTo(x - w*0.52, cy - h); c.lineTo(x + w*0.52, cy - h); c.lineTo(x + w, cy + h*0.42); c.lineTo(x + w*0.55, cy + h); c.closePath(); };   // forme de cercueil : épaules larges du côté du joueur
        c.save(); path(); const g = c.createLinearGradient(x - w, cy - h, x + w, cy + h); g.addColorStop(0, 'rgba(90,190,255,' + 0.38*blink + ')'); g.addColorStop(0.5, 'rgba(160,225,255,' + 0.12*blink + ')'); g.addColorStop(1, 'rgba(40,120,255,' + 0.42*blink + ')'); c.fillStyle = g; c.fill();
        c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(90,180,255,' + 0.35*blink + ')'; c.lineWidth = 8*kk; c.stroke(); c.strokeStyle = 'rgba(200,240,255,' + blink + ')'; c.lineWidth = 2*kk; c.stroke();
        c.beginPath(); c.moveTo(x, cy - h*0.6); c.lineTo(x, cy + h*0.65); c.moveTo(x - w*0.45, cy + h*0.25); c.lineTo(x + w*0.45, cy + h*0.25); c.stroke(); c.restore();
      }
    },
    w3BoomPaint(c, b, dt){
      b.d += dt; const d = b.d, S = b.S, q = b.q, sh = img('w3_shards_' + b.id), kc = S/220;
      if (d < 0.8 && Math.random() < dt*30 && this.w3fx.smoke.length < 80) this.w3fx.smoke.push({ x:b.x + rnd(-35, 35)*q, y:b.y + rnd(-30, 30)*q, r:9*q, a:0.5 });
      if (d < 0.9) glow(c, b.x, b.y, (60 + d*150)*q, '255,140,60', 1 - d/0.9);
      if (d < 0.6){ c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(220,180,255,' + (0.6 - d) + ')'; c.lineWidth = 5*(1 - d/0.6) + 1; c.beginPath(); c.arc(b.x, b.y, (20 + d*260)*q, 0, TAU); c.stroke(); c.restore(); }
      b.shards.forEach(s=>{ s.x += s.vx*dt; s.y += s.vy*dt; s.vx *= Math.pow(0.55, dt); s.vy += 45*q*dt; s.r += s.vr*dt; const a = clamp((s.life - d)/0.5, 0, 1); if (!a) return;
        s.trail.push([s.x, s.y]); if (s.trail.length > 7) s.trail.shift(); s.trail.forEach(([x, y], j)=> glow(c, x, y, (4 + j*1.6)*q, j > 4 ? '255,150,50' : '150,80,70', a*j/11));
        if (ok(sh)){ c.save(); c.globalAlpha = a; c.translate(s.x, s.y); c.rotate(s.r); c.drawImage(sh, s.i*110, 0, 110, 110, -s.cx*kc, -s.cy*kc, 220*kc, 220*kc); c.restore(); } });
      b.booms.forEach(o=> fire(c, b.x + o.dx, b.y + o.dy, o.s, (d - o.at)/o.d));           // boules de feu : la cassure se fait DANS le feu
      if (d < 0.22) glow(c, b.x, b.y, S*0.8, '255,235,200', 1 - d/0.22, true);              // éclair blanc au moment de la rupture
      b.sparks.forEach(p=>{ p.x += p.vx*dt; p.y += p.vy*dt; p.vx *= 0.97; p.vy *= 0.97; p.a -= dt*0.8; if (p.a > 0) glow(c, p.x, p.y, p.r, '255,200,120', p.a); });
    },
  });
})();
