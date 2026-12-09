"use strict";
// MONDE 3 — couche d'effets dessinée sur UNE toile (texture `w3fxN`, profondeur 4.5 : au-dessus des mobs, sous les tirs du joueur et le vaisseau).
// Elle porte, comme sur les planches validées : halos et lumières des mobs, fumée, explosions en éclats, et les 5 événements du monde 3.
// La toile couvre la zone visible (unités du monde, 1 px = 1 unité) ; elle suit le dézoom de la caméra. Elle n'existe que dans le monde 3 (ou si un mob du monde 3 apparaît).
// W3FX : outils de dessin communs aux mobs, aux événements et aux boss du monde 3 (halos pré-calculés en lumière additive, fumée, boules de feu de l'usine).
const W3_ROT_H = 40;       // hauteur moyenne de la flaque de pourriture de la fosse (w3-l3), au-dessus du bas de l'écran
const W3FX = (function(){
  const TAU = Math.PI*2, rnd = (a, b)=> a + Math.random()*(b - a), clamp = (v, a, b)=> Math.max(a, Math.min(b, v));
  const IM = {};
  const img = n=>{ if (!IM[n]){ const i = new Image(); i.src = asset('sprites/' + n + '.webp'); IM[n] = i; } return IM[n]; };
  const ok = i=> !!(i && i.complete && i.naturalWidth > 0);
  // halo « en volume » des mobs (cœur blanc, corps coloré, voile large)
  const HC = {};
  const halo = col=>{ if (HC[col]) return HC[col]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.1, 'rgba(' + col + ',.85)'); r.addColorStop(0.35, 'rgba(' + col + ',.32)'); r.addColorStop(0.7, 'rgba(' + col + ',.08)'); r.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return HC[col] = c; };
  const glow = (c, x, y, r, col, a, flare)=>{ if (a == null) a = 1; if (a <= 0 || r <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); const h = halo(col);
    c.drawImage(h, x - r, y - r, r*2, r*2); if (flare){ c.drawImage(h, x - r*2.2, y - r*0.16, r*4.4, r*0.32); c.drawImage(h, x - r*0.1, y - r*1.4, r*0.2, r*2.8); } c.restore(); };
  // halo des boss (planches des boss : dégradé plus serré)
  const HB = {};
  const haloB = col=> HB[col] || (HB[col] = (()=>{ const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(0.18, 'rgb(' + col + ')'); g.addColorStop(0.5, 'rgba(' + col + ',.28)'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })());
  const glowB = (c, x, y, r, col, a)=>{ if (a <= 0 || r <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); c.imageSmoothingEnabled = true; c.drawImage(haloB(col), x - r, y - r, r*2, r*2); c.restore(); };
  const mkPuff = (rgb, a)=>{ const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    for (let i = 0; i < 14; i++){ const x = 32 + rnd(-13, 13), y = 32 + rnd(-13, 13), r = rnd(9, 18), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); q.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); } return c; };
  let PUFF = null, PUFFB = null;
  const puff = ()=> PUFF || (PUFF = mkPuff('92,80,108', 0.38));            // fumée des mobs
  const puffB = ()=> PUFFB || (PUFFB = mkPuff('80,68,95', 0.37));          // fumée des boss
  // boule de feu de l'usine (w3_boom_fire : images carrées côte à côte), u = avancement 0..1
  const fire = (c, x, y, size, u, a)=>{ const f = img('w3_boom_fire'); if (!ok(f) || u < 0 || u >= 1) return; const fh = f.naturalHeight, n = Math.round(f.naturalWidth/fh), k = Math.floor(u*n);
    if (a != null && a < 1){ c.save(); c.globalAlpha = a; } c.drawImage(f, k*fh, 0, fh, fh, x - size/2, y - size/2, size, size); if (a != null && a < 1) c.restore(); };
  return { TAU, rnd, clamp, img, ok, halo, glow, glowB, puff, puffB, fire };
})();

mixin(GameScene, {
  // remise à zéro au début de chaque niveau (game/level.js levelInit) : la couche ne se rallume (w3on) qu'à l'arrivée d'un mob ou d'un événement du monde 3
  w3Reset(){
    if (this.w3fx){ try { this.w3fx.im.destroy(); this.textures.remove(this.w3fx.key); } catch(e){ /* ignore */ } }
    if (this.w3b && this.w3bCleanup) this.w3bCleanup();
    this.w3fx = null; this.w3b = null; this.w3ev = null; this.w3rot = null;
    this._w3Tox = false; this._w3ToxOn = false; this.poisonT = 0;
    if (this.poison){ this.poison = 0; this.updatePoisonHud(); }      // vie rouge : effacée au changement de niveau
    this.w3on = !!(this.lvDef && this.lvDef.bg === 'fosse');          // la fosse (w3-l3) a sa flaque de pourriture dès le départ ; sinon la couche s'allume au premier mob ou événement du monde 3
  },

  // toile à la taille de la zone visible (agrandie si le dézoom l'élargit)
  w3Layer(){
    const vx = this.visibleXRange(0), vy = this.visibleYRange(0), w = Math.ceil(vx.max - vx.min) + 2, h = Math.ceil(vy.max - vy.min) + 2;
    let L = this.w3fx;
    if (!L){
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const key = 'w3fx' + (this._w3N = (this._w3N || 0) + 1);
      L = this.w3fx = { cv, ctx:cv.getContext('2d'), key, ox:vx.min, oy:vy.min, w, h, mobs:[], booms:[], fx:[], smoke:[], t:0 };
      L.tex = this.textures.addCanvas(key, cv); L.im = this.add.image(vx.min, vy.min, key).setOrigin(0, 0).setDepth(4.5);
    } else if (w > L.w || h > L.h){            // le dézoom agrandit la zone : toile un peu plus grande (elle ne rétrécit jamais, le dézoom est progressif)
      const old = L.key, cv = document.createElement('canvas'); cv.width = L.w = Math.ceil(w*1.12); cv.height = L.h = Math.ceil(h*1.12);
      L.cv = cv; L.ctx = cv.getContext('2d'); L.key = 'w3fx' + (this._w3N = (this._w3N || 0) + 1); L.tex = this.textures.addCanvas(L.key, cv); L.im.setTexture(L.key);
      try { this.textures.remove(old); } catch(e){ /* ignore */ }
    }
    L.ox = vx.min; L.oy = vy.min; L.im.setPosition(vx.min, vy.min);
    return L;
  },

  // à chaque image (game/loop.js) : mobs, explosions et événement du monde 3 dessinés sur la couche ; le boss a sa propre toile (bosses/w3.js)
  w3Update(delta){
    const dt = Math.min(0.05, delta/1000);
    if (this.w3b) this.w3bUpdate(delta);
    if (this.w3on){
      const L = this.w3Layer(), c = L.ctx; L.t += dt;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, L.w, L.h); c.setTransform(1, 0, 0, 1, -L.ox, -L.oy);
      if (this.lvDef && this.lvDef.bg === 'fosse') this.w3RotStep(c, dt);
      if (this.w3ev){ this.w3EventStep(dt); if (this.w3ev) this.w3EventUnder(c, dt); }
      this.w3MobsDraw(c, dt);
      if (this.w3ev) this.w3EventOver(c, dt);
      if (this._w3Tox) this.w3PoisonHalo(c, L.t);
      L.tex.refresh();
    }
    this.w3PoisonStep(dt);
  },

  /* ---------- POISON du monde 3 : une seule règle pour la puanteur (events/w3-events.js), la flaque de pourriture de la fosse et le gaz de L'Ossuaire (bosses/w3.js) ----------
     Chaque source appelle w3PoisonExpose() pendant l'image où le joueur est dedans. Le bouclier (ou l'overdrive) arrête le poison.
     Exposé : la vie « mangée » passe en ROUGE en fin de barre (this.poison, ui/hud.js updatePoisonHud) ; hors de toute source elle redescend (la vie revient).
     Au bout de `hold` s d'affilée exposé, ou si le rouge atteint la vie restante, le rouge devient une vraie perte. Réglages : événement « puanteur » (data/event-params.js). */
  w3PoisonExpose(){ if (!((this.shield || 0) > 0 || (this.odShield || 0) > 0 || this.odActive > 0)) this._w3Tox = true; },
  w3PoisonStep(dt){
    const tox = this._w3Tox && this.running && !this.introActive; this._w3Tox = false; this._w3ToxOn = tox;
    if (!tox && !this.poison) return;
    this.poisonT = tox ? (this.poisonT || 0) + dt : 0;
    if (tox) this.poison = (this.poison || 0) + evParam(this, 'puanteur', 'poison')*this.enemyDmgMul()*(1 - this.stats.armorPct)*dt;      // comme un coup : difficulté de l'ordre et blindage comptés dès qu'elle est mangée
    else this.poison = Math.max(0, this.poison - evParam(this, 'puanteur', 'recover')*dt);
    if (tox && this.poison > 0 && (this.poisonT >= evParam(this, 'puanteur', 'hold') || this.poison >= this.hp) && !(this.hitCooldown > 0) && !(this.dodgeInvuln > 0)){
      const d = this.poison; this.poison = 0; this.poisonT = 0; this.damagePlayer(d, { exact:true }); }
    this.updatePoisonHud();
  },
  w3PoisonHalo(c, t){ const p = this.player; if (!p || !p.active) return;      // halo vert qui palpite autour du vaisseau empoisonné
    c.fillStyle = 'rgba(120,255,80,' + (0.2 + 0.1*Math.sin(t*10)) + ')'; c.beginPath(); c.arc(p.x, p.y, 22, 0, W3FX.TAU); c.fill(); },

  /* ---------- FLAQUE DE POURRITURE au fond de la fosse (w3-l3) : une bande de vase verte en bas de la zone visible, surface qui ondule, bulles qui crèvent, spores.
     Le contact suit exactement la surface dessinée : le bas du vaisseau sous la surface = poison (règle commune ci-dessus). */
  w3RotSurface(x, t, y1){ return y1 - (W3_ROT_H + 6*Math.sin(x*0.035 + t*1.4) + 4*Math.sin(x*0.09 - t*2.1)); },
  w3RotStep(c, dt){
    const { rnd, TAU } = W3FX, vx = this.visibleXRange(0), y1 = this.visibleYRange(0).max, R = this.w3rot || (this.w3rot = { t:0, bub:[], spo:[] }); R.t += dt;
    const t = R.t, S = x=> this.w3RotSurface(x, t, y1), p = this.player;
    if (p && p.active && !this.introActive && p.y + p.displayHeight*0.3 > S(p.x)) this.w3PoisonExpose();
    if (Math.random() < dt*9){ const x = rnd(vx.min, vx.max); R.bub.push({ x, d:rnd(4, 26), r:0, max:rnd(2.5, 5), pop:-1 }); }
    if (Math.random() < dt*14){ const x = rnd(vx.min, vx.max); R.spo.push({ x, y:S(x), vy:-rnd(10, 26), ph:rnd(0, TAU), a:rnd(0.5, 0.9) }); }
    // lueur au-dessus de la vase
    const top = y1 - W3_ROT_H - 34, g = c.createLinearGradient(0, top, 0, y1); g.addColorStop(0, 'rgba(110,210,60,0)'); g.addColorStop(0.55, 'rgba(110,210,60,.14)'); g.addColorStop(1, 'rgba(110,210,60,.2)');
    c.fillStyle = g; c.fillRect(vx.min, top, vx.max - vx.min, y1 - top);
    // la vase
    const path = ()=>{ c.beginPath(); for (let x = vx.min - 8; x <= vx.max + 8; x += 6) x === vx.min - 8 ? c.moveTo(x, S(x)) : c.lineTo(x, S(x)); };
    const b = c.createLinearGradient(0, y1 - W3_ROT_H - 10, 0, y1); b.addColorStop(0, 'rgba(74,128,34,.92)'); b.addColorStop(0.35, 'rgba(46,78,22,.95)'); b.addColorStop(1, 'rgba(22,34,12,.97)');
    path(); c.lineTo(vx.max + 8, y1 + 4); c.lineTo(vx.min - 8, y1 + 4); c.closePath(); c.fillStyle = b; c.fill();
    c.fillStyle = 'rgba(20,30,10,.55)';                        // plaques de croûte qui dérivent
    for (let i = 0; i < 7; i++){ const x = vx.min + ((i*67 + t*9) % (vx.max - vx.min + 60)) - 30, y = S(x) + 9 + (i % 3)*7; c.fillRect(Math.round(x), Math.round(y), 14 + (i % 4)*5, 3); }
    path(); c.strokeStyle = 'rgba(170,255,90,.85)'; c.lineWidth = 2; c.stroke();                                       // surface lumineuse : la limite du poison
    path(); c.strokeStyle = 'rgba(210,255,150,.35)'; c.lineWidth = 1; c.setLineDash([3, 9]); c.lineDashOffset = -t*14; c.translate(0, -3); c.stroke(); c.translate(0, 3); c.setLineDash([]);
    // bulles qui gonflent puis crèvent, spores qui montent un peu au-dessus
    R.bub.forEach(q=>{ const y = S(q.x) + q.d*0.4; if (q.pop < 0){ q.r += dt*3; if (q.r >= q.max) q.pop = 0; c.strokeStyle = 'rgba(190,255,120,.8)'; c.lineWidth = 1.2; c.beginPath(); c.arc(q.x, y, q.r, 0, TAU); c.stroke(); }
      else { q.pop += dt*4; c.strokeStyle = 'rgba(200,255,140,' + (1 - q.pop) + ')'; c.lineWidth = 1; c.beginPath(); c.arc(q.x, y, q.max + q.pop*6, 0, TAU); c.stroke(); } });
    R.bub = R.bub.filter(q=> q.pop < 1);
    R.spo.forEach(q=>{ q.y += q.vy*dt; q.ph += dt*3; q.a -= dt*0.45; c.fillStyle = 'rgba(170,255,110,' + Math.max(0, q.a) + ')'; c.fillRect(Math.round(q.x + Math.sin(q.ph)*3), Math.round(q.y), 2, 2); });
    R.spo = R.spo.filter(q=> q.a > 0);
  },
});
