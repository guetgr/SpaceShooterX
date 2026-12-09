"use strict";
// Méthodes de GameScene — les boss du MONDE 3 (`finalBoss` : 'greffier' | 'coffre' | 'ossuaire' | 'balance' | 'orgue' pour les ordres 1 à 5, 'faucheuse3' pour l'ordre final).
// Reprise fidèle des planches validées par Bio (ATLAS public/demos) : ssx-monde3.html (les 5 boss : pièces animées, gestes de tir, usure progressive, explosion en chaîne puis éclats)
// et ssx-monde3-faucheuse.html (La Faucheuse : 3 phases, faux / bras / crâne articulés qui CASSENT sous tes tirs avec réaction et attaques perdues ou changées, croissants, plongeon, sonnée, explosion).
// Comme les boss du monde 2 (bosses/w2.js) : état dans `this.w3b`, tout est dessiné sur UNE toile à l'échelle de la page de la planche (largeur 440 ou 480, `U` = pixels du jeu par unité de page).
// Ici les vrais tirs du joueur remplacent les tirs simulés de la planche : un tir touche s'il tombe sur le dessin (masque), et les pièces de La Faucheuse ont leur propre résistance.
// Pendant le combat de La Faucheuse, de petits mobs arrivent par petits groupes pour gagner de l'XP (comme l'échauffement des boss finaux des mondes 1 et 2).
(function(){
  const { TAU, rnd, clamp, img, ok, glowB:glow, puffB, fire } = W3FX;
  const ENTER_T = 2.2, FIVE_Y = 215, REAPER_Y = 300;      // hauteur de repos (planches : 192 et 205), plus bas pour que le haut du dessin (crâne de La Faucheuse) reste sous la barre du haut, l'ordre et la jauge du boss
  const V = '178,110,255', O = '255,150,60', C = '90,200,255', M = '255,90,220';
  const pic = n=> img('w3_' + n);
  // tiroirs du Greffier (côté gauche, le droit est son miroir) : x, y, largeur, hauteur ; tuyaux de l'Orgue : x, largeur
  const DRAWERS = [[87,158,45,31],[87,189,47,27],[84,216,55,29],[87,245,55,25],[93,270,53,21]];
  const PIPES = [[28,18],[55,14],[115,16],[131,11],[163,10],[173,10],[183,10],[193,13],[206,11],[217,10],[227,11],[258,11],[269,16],[330,14],[352,18]];
  const SHOT_R = { orbe:6, lance:11, feuille:8, verrou:6, cristal:7, crane:8, poids:7, oeil:8, note:8 };
  // nuage toxique de L'Ossuaire : quelques boules vertes fondues, pré-calculées une fois
  let TOX = null;
  const toxPuff = ()=> TOX || (TOX = (()=>{ const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    for (let i = 0; i < 12; i++){ const x = 32 + rnd(-12, 12), y = 32 + rnd(-12, 12), r = rnd(10, 19), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(150,255,95,.5)'); q.addColorStop(0.6, 'rgba(95,200,60,.25)'); q.addColorStop(1, 'rgba(80,170,50,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
    return c; })());
  const G = '130,255,90';
  const GAS_WARN = 1.4, GAS_OUT = 4.2, GAS_FADE = 1.2, GAS_HW = 52;      // L'Ossuaire : annonce, gaz, dissipation (s), demi-largeur du couloir d'air pur
  const maskOf = (im, w, h)=>{ const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently:true }); g.drawImage(im, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };

  /* ======================= les 5 boss d'ordre (classe Scene de la planche) ======================= */
  class Five {
    constructor(c, id, W, H){ this.c = c; this.id = id; this.W = W; this.H = H; this.k0 = 0.74; this.reset(); }
    reset(){ this.t = 0; this.hp = 1; this.dead = -1; this.broken = false; this.chain = []; this.shots = []; this.fx = []; this.smoke = []; this.jobs = []; this.next = 1; this.k = 0; this.hit = 0; this.kick = 0;
      this.spin = 0; this.spinV = 0.35; this.drawer = Array(10).fill(0); this.tilt = 0; this.pipe = PIPES.map(()=> 0); this.key = -1; this.charge = 0; this.gas = null; this.x = this.W/2; this.y = -260; this.px = this.W/2; this.py = this.H - 80; this.done = false; }
    get m(){ return W3_BOSS_META[this.id]; }
    base(){ return pic(this.id === 'balance' ? 'boss_balance_base' : 'boss_' + this.id); }
    pt(x, y){ const m = this.m, s = this.k0; return [this.x + (x - m.w/2)*s, this.y + (y - m.h/2)*s]; }   // point du dessin -> page
    shot(x, y, vx, vy, kind, r){ this.shots.push({ x, y, vx, vy, kind:kind || 'orbe', r:r || 6, a:0 }); }
    aimShot(x, y, v, kind, r){ const a = Math.atan2(this.py - y, this.px - x); this.shot(x, y, Math.cos(a)*v, Math.sin(a)*v, kind, r); }
    later(d, f){ this.jobs.push({ d, f }); }
    flash(x, y, r, col){ this.fx.push({ x, y, r, col:col || V, a:1 }); }
    attack(){
      const id = this.id, a = this.k++ % (id === 'ossuaire' ? 3 : 2); if (!(id === 'ossuaire' && a === 2)) this.onShot && this.onShot();
      if (id === 'greffier'){
        if (!a) for (let i = 0; i < 10; i++) this.later(i*0.13, ()=>{ const side = i % 2, n = Math.floor(i/2); this.drawer[side*5 + n] = 1;
          const d = DRAWERS[n], mx = d[0] + d[2]/2, [x, y] = this.pt(side ? 400 - mx : mx, d[1] + d[3]/2); this.flash(x, y, 26, '255,240,210');
          for (let j = 0; j < 2; j++) this.shot(x, y, (side ? 1 : -1)*rnd(25, 95), rnd(60, 150) + j*30, 'feuille', 8); });
        else { this.charge = 0.001; this.later(0.95, ()=>{ for (let i = 0; i < 4; i++) this.later(i*0.14, ()=>{ const [x, y] = this.pt(200, 356); this.shot(x, y, 0, 300, 'lance', 11); this.flash(x, y, 46); this.kick = 1; }); }); }
      }
      if (id === 'coffre'){
        if (!a){ this.spinV = 1; this.winding = true; this.later(1.2, ()=>{ this.winding = false; this.spinV = 0; this.kick = 1; const [x, y] = this.pt(200, 170), gap = rnd(0.9, 2.2); this.flash(x, y, 150);
          for (let i = 0; i < 36; i++){ const g = i/36*TAU; if (Math.abs(g - gap) < 0.3) continue; this.shot(x + Math.cos(g)*55, y + Math.sin(g)*55, Math.cos(g)*110, Math.sin(g)*110, 'verrou', 6); } this.later(0.5, ()=> this.spinV = -0.35); }); }
        else for (let i = 0; i < 6; i++) this.later(i*0.18, ()=>{ [144, 254].forEach(cx=>{ const [x, y] = this.pt(cx, 325); this.aimShot(x, y, 250, 'cristal', 7); this.flash(x, y, 30); }); this.kick = 0.6; });
      }
      if (id === 'ossuaire'){
        const N = [[117,178],[281,178],[122,268],[278,268],[200,163]];
        if (a === 2) this.vent();
        else if (!a) N.forEach(([nx, ny], i)=> this.later(i*0.28, ()=>{ const [x, y] = this.pt(nx, ny); this.flash(x, y, 55); for (let j = -1; j <= 1; j++){ const g = Math.PI/2 + j*0.25 + (nx - 200)/400; this.shot(x, y, Math.cos(g)*140, Math.sin(g)*140, 'crane', 8); } this.kick = 0.5; }));
        else for (let i = 0; i < 40; i++) this.later(i*0.055, ()=>{ const [x, y] = this.pt(200, 265), g = i*0.5; this.shot(x, y, Math.cos(g)*115, Math.sin(g)*115); this.charge = 1; });
      }
      if (id === 'balance'){
        if (!a) for (let s = 0; s < 4; s++) this.later(s*0.6, ()=>{ const side = s % 2; this.tilt = side ? 1 : -1; this.later(0.34, ()=>{ const p = this.pan(side); this.flash(p[0], p[1], 46, O);
          for (let j = -2; j <= 2; j++){ const g = Math.atan2(this.py - p[1], this.px - p[0]) + j*0.16; this.shot(p[0], p[1], Math.cos(g)*170, Math.sin(g)*170, 'poids', 7); } this.kick = 0.5; }); });
        else { this.charge = 0.001; this.later(0.8, ()=>{ for (let i = 0; i < 7; i++) this.later(i*0.1, ()=>{ const [x, y] = this.pt(203, 172); this.aimShot(x, y, 270, 'oeil', 8); this.flash(x, y, 38); }); }); }
      }
      if (id === 'orgue'){
        if (!a) for (let i = 0; i < 22; i++) this.later(i*0.1, ()=>{ const n = [4,6,8,10,5,7,9,3,11,2,12][i % 11]; this.pipe[n] = 1; this.key = (n*2) % 14; const [x, y] = this.pt(PIPES[n][0] + PIPES[n][1]/2, 180); this.flash(x, y, 22); this.shot(x, y, (n - 7)*14, 135, 'note', 8); });
        else for (let w = 0; w < 5; w++) this.later(w*0.42, ()=>{ this.pipe = this.pipe.map(()=> 1); this.kick = 0.8; this.key = w*3; const gap = 90 + w*55, y = this.pt(200, 215)[1]; for (let x = 14; x < this.W; x += 29) if (Math.abs(x - gap) > 42) this.shot(x, y, 0, 140, 'orbe', 5); });
      }
    }
    // L'Ossuaire EXPULSE SON GAZ : annonce (évents verts qui fuient, couloir d'air pur marqué en pointillés), puis un rideau toxique descend sur toute la largeur
    // sauf ce couloir. Dedans sans bouclier = poison (règle commune, world/w3-layer.js) ; le couloir reste sûr.
    vent(){ const W = this.W, gap = clamp(this.px + (Math.random() < 0.5 ? -1 : 1)*rnd(90, 170), W*0.16, W*0.84);      // le couloir s'ouvre à côté du joueur, jamais sous lui : il doit bouger
      this.gas = { t:0, gap, hw:GAS_HW, front:this.y + 70, puffs:[], leak:[] }; }
    gasStep(dt){ const g = this.gas, W = this.W; g.t += dt; const out = g.t - GAS_WARN, life = GAS_OUT + GAS_FADE;
      if (out < 0){ if (Math.random() < dt*30){ const v = [[16,86],[384,86],[16,250],[384,250],[126,324],[274,324]][Math.floor(rnd(0, 6))], [x, y] = this.pt(v[0], v[1]); g.leak.push({ x, y, vx:rnd(-20, 20), vy:rnd(10, 40), r:rnd(5, 9), a:0.8 }); }
        this.kick = Math.max(this.kick, 0.25*Math.sin(g.t*30)); }
      else { if (out < 0.05) this.kick = 1;
        g.front = Math.min(this.H + 80, g.front + 330*dt);
        if (out < GAS_OUT) for (let i = 0; i < 5; i++){ const u = rnd(0.05, 0.95), [hx, hy] = this.pt(u*400, rnd(250, 330)), x = out < 0.6 ? hx : rnd(0, W);      // il sort de la coque, puis le rideau s'étale sur toute la largeur
          if (Math.abs(x - g.gap) < g.hw + 10) continue; g.puffs.push({ x, y:out < 0.6 ? hy : hy + rnd(0, 60), vx:(x - this.x)*0.5 + rnd(-15, 15), vy:rnd(140, 240), r:rnd(18, 32), a:rnd(0.45, 0.75), rot:rnd(0, TAU) }); } }
      g.leak.forEach(q=>{ q.x += q.vx*dt; q.y += q.vy*dt; q.r += 14*dt; q.a -= dt*0.9; }); g.leak = g.leak.filter(q=> q.a > 0);
      g.puffs.forEach(q=>{ q.x += q.vx*dt; q.y += q.vy*dt; q.vx *= Math.pow(0.4, dt); q.vy = Math.max(45, q.vy*Math.pow(0.6, dt)); q.r += 18*dt; q.rot += dt*0.5; const d = Math.abs(q.x - g.gap) - g.hw; if (d < q.r*0.5) q.x += (q.x < g.gap ? -1 : 1)*60*dt; });
      g.puffs = g.puffs.filter(q=> q.y < this.H + 60);
      if (out > life) this.gas = null; }
    gasK(){ const g = this.gas; if (!g) return 0; const out = g.t - GAS_WARN; return out < 0 ? 0 : out < GAS_OUT ? Math.min(1, out/0.3) : Math.max(0, 1 - (out - GAS_OUT)/GAS_FADE); }
    gasHit(px, py){ const g = this.gas; return !!g && this.gasK() > 0.35 && py < g.front && py > this.y + 40 && Math.abs(px - g.gap) > g.hw; }
    gasDraw(){ const g = this.gas, c = this.c, W = this.W, k = this.gasK(), L = g.gap - g.hw, R = g.gap + g.hw, P = toxPuff(), top = this.y + 40;      // le voile commence sous la coque (le boss reste net)
      g.leak.forEach(q=>{ c.globalAlpha = q.a; c.drawImage(P, q.x - q.r, q.y - q.r, q.r*2, q.r*2); }); c.globalAlpha = 1;
      if (k > 0){ c.save(); c.beginPath(); c.rect(-10, top, L + 10, g.front - top); c.rect(R, top, W + 10 - R, g.front - top); c.clip();
        const f = c.createLinearGradient(0, top, 0, g.front), h = Math.max(1, g.front - top), e = Math.min(0.45, 70/h);
        f.addColorStop(0, 'rgba(100,210,60,0)'); f.addColorStop(e, 'rgba(100,210,60,' + 0.26*k + ')'); f.addColorStop(1 - e, 'rgba(100,210,60,' + 0.26*k + ')'); f.addColorStop(1, 'rgba(100,210,60,0)');
        c.fillStyle = f; c.fillRect(-10, top, W + 20, h);
        g.puffs.forEach(q=>{ c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.globalAlpha = q.a*k; c.drawImage(P, -q.r, -q.r, q.r*2, q.r*2); c.restore(); }); c.restore(); }
      // le couloir d'air pur : annoncé avant le gaz (pointillés qui clignotent, flèches), puis bordé tant que le gaz est là
      const warn = g.t < GAS_WARN, a = warn ? 0.45 + 0.45*Math.sin(g.t*14) : 0.6*Math.max(k, 0.2);
      const cl = c.createLinearGradient(L, 0, R, 0); cl.addColorStop(0, 'rgba(200,245,255,0)'); cl.addColorStop(0.5, 'rgba(200,245,255,' + 0.12*a + ')'); cl.addColorStop(1, 'rgba(200,245,255,0)');
      c.fillStyle = cl; c.fillRect(L, this.y + 40, R - L, this.H); c.strokeStyle = 'rgba(210,250,255,' + a + ')'; c.lineWidth = 1.5; c.setLineDash([10, 8]); c.lineDashOffset = -g.t*40;
      [L, R].forEach(x=>{ c.beginPath(); c.moveTo(x, this.y + 40); c.lineTo(x, this.H); c.stroke(); }); c.setLineDash([]);
      if (warn) for (let i = 0; i < 3; i++){ const y = this.y + 120 + ((g.t*90 + i*60) % 180); c.strokeStyle = 'rgba(210,250,255,' + a + ')'; c.lineWidth = 2; c.beginPath(); c.moveTo(g.gap - 9, y - 6); c.lineTo(g.gap, y + 3); c.lineTo(g.gap + 9, y - 6); c.stroke(); } }
    pan(side){ const P = [[96,123,97,262],[310,123,307,232]][side], d = (side ? 1 : -1)*this.tilt;            // d > 0 : ce plateau descend
      const py = 247 + d*24 + Math.sin(this.t*2 + side*2)*3, px = P[2] + Math.sin(this.t*2.4 + side*1.9)*(5 + Math.abs(this.tilt)*6);
      return [...this.pt(px, py), px, py]; }
    explode(){ if (this.dead >= 0) return; this.dead = 0; this.gas = null; this.broken = false; this.chain = []; this.jobs = []; this.hp = 0; this.shots = []; }
    breakUp(){
      this.broken = true; this.onBreak && this.onBreak();
      this.shards = this.m.e.map(e=>{ const [x, y] = this.pt(e[5], e[6]), a = Math.atan2(y - this.y, x - this.x) + rnd(-0.5, 0.5), v = rnd(35, 170); return { e, x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v - rnd(0, 30), r:0, vr:rnd(-3, 3), life:rnd(1.6, 3), trail:[] }; });
      this.sparks = Array.from({ length:150 }, ()=>{ const a = rnd(0, TAU), v = rnd(60, 420); return { x:this.x + rnd(-40, 40), y:this.y + rnd(-40, 40), vx:Math.cos(a)*v, vy:Math.sin(a)*v, a:rnd(0.5, 1.4), r:rnd(2.5, 8) }; });
      this.booms = Array.from({ length:12 }, (_, i)=>({ dx:i ? rnd(-110, 110) : 0, dy:i ? rnd(-90, 90) : 0, at:i ? rnd(0.03, 0.8) : 0, s:i ? rnd(90, 190) : 360, d:rnd(0.45, 0.7) }));
    }
    // mode : 'enter' (il descend à sa place, ne tire pas) ou 'play'
    step(dt, mode){
      const c = this.c, m = this.m; this.t += dt; const t = this.t, alive = this.dead < 0;
      if (alive){
        if (mode === 'enter'){ this.x = this.W/2; }
        else {
          this.x = this.W/2 + Math.sin(t*0.5)*45; this.y = FIVE_Y + Math.sin(t*1.2)*9;
          if ((this.next -= dt) <= 0){ this.attack(); this.next = 3.6; }
          this.jobs.forEach(j=> j.d -= dt); const due = this.jobs.filter(j=> j.d <= 0); this.jobs = this.jobs.filter(j=> j.d > 0); due.forEach(j=> j.f());
        }
      }
      this.kick = Math.max(0, this.kick - dt*3.5); this.hit = Math.max(0, this.hit - dt*7);
      this.drawer = this.drawer.map(v=> Math.max(0, v - dt*1.5)); this.pipe = this.pipe.map(v=> Math.max(0, v - dt*2.6));
      if (this.id === 'coffre'){ if (this.winding) this.spinV = Math.min(10, this.spinV + dt*9); this.spin += this.spinV*dt; }
      this.tilt *= Math.pow(0.45, dt);
      if (this.charge > 0){ this.charge += dt; if (this.charge > 1.7) this.charge = 0; }
      if (alive && this.hp < 0.66 && Math.random() < dt*(this.hp < 0.33 ? 26 : 11)) this.smoke.push({ x:this.x + rnd(-95, 95), y:this.y + rnd(-70, 60), r:7, a:0.8 });
      this.smoke.forEach(s=>{ s.y -= 30*dt; s.r += 20*dt; s.a -= dt*0.6; }); this.smoke = this.smoke.filter(s=> s.a > 0);
      if (alive && this.gas) this.gasStep(dt);
      if (alive) this.boss();
      if (this.gas) this.gasDraw();
      const P = puffB(); this.smoke.forEach(s=>{ c.globalAlpha = Math.max(0, s.a); c.drawImage(P, s.x - s.r*1.5, s.y - s.r*1.5, s.r*3, s.r*3); }); c.globalAlpha = 1;
      if (this.dead >= 0) this.death(dt);
      this.fx.forEach(f=>{ f.a -= dt*3.2; glow(c, f.x, f.y, f.r*(1.4 - f.a*0.4), f.col, f.a); }); this.fx = this.fx.filter(f=> f.a > 0);
      this.shots.forEach(s=> this.drawShot(s, dt)); this.shots = this.shots.filter(s=> !s.gone && s.y < this.H + 30 && s.y > -40 && s.x > -30 && s.x < this.W + 30);
    }
    boss(){
      const c = this.c, m = this.m, t = this.t, k = this.k0, id = this.id, base = this.base(); if (!ok(base)) return;
      const shake = this.hp < 0.33 ? rnd(-1.6, 1.6) : 0, back = Math.sin(this.kick*Math.PI)*10, x0 = this.x, y0 = this.y;
      this.x += shake; this.y -= back;
      glow(c, this.x, this.y, 190, V, 0.13 + this.kick*0.2);
      c.save(); c.translate(this.x - m.w/2*k, this.y - m.h/2*k); c.scale(k, k); c.imageSmoothingQuality = 'high';
      const pulse = (i, s)=> 0.5 + 0.4*Math.sin(t*(s || 4) + i*1.7);
      (id === 'coffre' ? [[128,18],[272,18],[72,40],[328,40]] : m.th).forEach(([x, y], i)=>{ const f = 1 + 0.35*Math.sin(t*37 + i*2) + this.kick; glow(c, x, y - 3*f, 20*f, V, 0.85); glow(c, x, y - 15*f, 13*f, M, 0.5); });   // propulseurs, derrière la coque
      c.drawImage(base, 0, 0);
      if (id === 'ossuaire'){ const s = pic('boss_ossuaire_tour'); if (ok(s)){ const f = Math.floor(t*6) % 24; c.drawImage(s, (f % 6)*m.w, Math.floor(f/6)*m.h, m.w, m.h, 0, 0, m.w, m.h); } }
      if (id === 'greffier'){
        for (let side = 0; side < 2; side++) DRAWERS.forEach(([x, y, w, h], n)=>{ const o = Math.sin(Math.min(1, this.drawer[side*5 + n])*Math.PI/2); if (o < 0.02) return; const X = side ? 400 - x - w : x, dx = (side ? 1 : -1)*24*o;
          c.fillStyle = '#0d0912'; c.fillRect(X, y, w, h); glow(c, X + w/2, y + h/2, 30, V, 0.9*o); c.fillStyle = '#efe6cf'; for (let j = 0; j < 3; j++) c.fillRect(X + 6 + j*3, y + 5 + j*5, w - 18, 3);
          c.fillStyle = '#0007'; c.fillRect(X + dx + 3, y + 7, w, h); c.drawImage(base, X, y, w, h, X + dx, y + 4*o, w, h); });
        const q = this.charge;
        glow(c, 200, 105, 34 + (q > 0 ? Math.min(1, q)*30 : 0), C, q > 0 ? 0.9 : 0.25 + 0.15*Math.sin(t*5));
        if (q > 0){ const u = Math.min(1, q/0.95), y = 105 + u*251; glow(c, 200, y, 18 + u*18, V, 1); for (let j = 1; j < 5; j++) glow(c, 200, y - j*20, 15 - j*2, V, 0.6); glow(c, 200, 356, 12 + u*34, M, u); }
        [[132,36],[266,36],[146,100],[254,100],[161,273],[237,273]].forEach(([x, y], i)=> glow(c, x, y, i < 4 ? 15 : 12, V, pulse(i)));
      }
      if (id === 'coffre'){
        c.save(); c.beginPath(); c.arc(200, 170, 74, 0, TAU); c.clip(); c.fillStyle = '#161221'; c.fillRect(120, 90, 160, 160); c.translate(200, 170); c.rotate(this.spin); c.drawImage(base, -200, -170); c.restore();
        c.strokeStyle = '#05040888'; c.lineWidth = 2; c.beginPath(); c.arc(200, 170, 75, 0, TAU); c.stroke();
        glow(c, 200, 170, 20 + Math.min(34, Math.abs(this.spinV)*4), V, 0.3 + Math.abs(this.spinV)/12);
        [[84,52],[316,52],[46,106],[354,106],[46,228],[354,228],[90,294],[310,294]].forEach(([x, y], i)=> glow(c, x, y, 19, V, 0.35 + 0.65*Math.max(0, Math.sin(t*(3 + Math.abs(this.spinV)) - i*0.8))));
        [[144,310],[254,310]].forEach(([x, y], i)=> glow(c, x, y, 28 + this.kick*16, M, pulse(i, 6)));
        [[158,83],[242,83],[158,258],[242,258]].forEach(([x, y], i)=> glow(c, x, y, 9, M, pulse(i, 7)));
      }
      if (id === 'ossuaire'){
        const sw = 0.30*Math.sin(Math.floor(t*6) % 24/24*TAU);          // les lumières suivent la rotation
        [[117,178],[281,178],[122,268],[278,268],[200,163],[200,265]].forEach(([x, y], i)=>{ const nx = (x - 200)/160, ny = (y - 162)/160, nz = Math.sqrt(Math.max(0, 1 - nx*nx - ny*ny)), X = 200 + (nx*Math.cos(sw) + nz*Math.sin(sw))*160;
          glow(c, X, y, i === 5 ? 34 + (this.charge > 0 ? 26 : 0) : 26, V, pulse(i, 3)); if (i < 5){ glow(c, X - 6, y - 4, 5, M, pulse(i, 8)); glow(c, X + 6, y - 4, 5, M, pulse(i, 8)); } });
        const vg = this.gas ? (this.gas.t < GAS_WARN ? 0.6 + 0.4*Math.sin(this.gas.t*18) : this.gasK()) : 0;          // les évents virent au vert quand il va cracher son gaz
        [[16,86],[384,86],[16,250],[384,250],[126,324],[274,324]].forEach(([x, y], i)=>{ glow(c, x, y, 17 + this.kick*12, V, pulse(i, 5)*(1 - vg)); if (vg > 0) glow(c, x, y, 22 + vg*14, G, vg); });
      }
      if (id === 'balance'){
        for (let side = 0; side < 2; side++){ const P = [[96,123,97,262],[310,123,307,232]][side], p = this.pan(side), px = p[2], py = p[3], rx = side ? 27 : 30, layer = pic('boss_pan' + side);
          [-rx + 4, rx - 4].forEach(off=>{ c.strokeStyle = '#0d0b10'; c.lineWidth = 3; c.beginPath(); c.moveTo(P[0], P[1]); c.lineTo(px + off, py - 6); c.stroke(); c.strokeStyle = '#8c8272'; c.lineWidth = 1.4; c.setLineDash([3, 3]); c.stroke(); c.setLineDash([]); });
          if (ok(layer)) c.drawImage(layer, px - P[2], py - P[3]);
          glow(c, px, py, 30 + Math.abs(this.tilt)*16, O, 0.2 + 0.5*Math.max(0, (side ? 1 : -1)*this.tilt)); }
        const a = Math.atan2(this.py - this.y, this.px - this.x), q = this.charge;
        c.save(); c.beginPath(); c.arc(203, 172, 19, 0, TAU); c.clip(); c.drawImage(base, Math.cos(a)*6, (Math.sin(a) - 0.8)*6); c.restore();
        glow(c, 203, 172, 24 + (q > 0 ? Math.min(1, q)*36 : 0), V, q > 0 ? 1 : 0.35);
        [[203,68],[31,172],[369,172],[167,240],[238,240]].forEach(([x, y], i)=> glow(c, x, y, i ? 22 : 30, V, pulse(i)));
      }
      if (id === 'orgue'){
        PIPES.forEach(([x, w], n)=>{ const v = this.pipe[n], lift = Math.sin(Math.min(1, v)*Math.PI)*15 + Math.sin(t*2.2 + n*0.9)*1.6; if (Math.abs(lift) < 0.5) return; const bottom = 172;
          c.drawImage(base, x, 0, w, bottom, x, -lift, w, bottom + lift); if (v > 0){ glow(c, x + w/2, bottom + 6, 16, V, v); glow(c, x + w/2, 14 - lift, 12, O, v*0.8); } });
        const key = this.jobs.length ? this.key : Math.floor(t*6) % 14;
        c.fillStyle = '#d7a8ff'; c.fillRect(161 + key*5.6, 225, 4.6, 13); glow(c, 163 + key*5.6, 231, 14, V, 1);
        [[90,235],[310,235],[150,182],[250,182],[120,170],[280,170]].forEach(([x, y], i)=> glow(c, x, y, i < 2 ? 18 : 14 + 3*Math.sin(t*11 + i), i < 2 ? V : M, pulse(i, 5)));
      }
      // usure progressive, étincelles, puis éclat blanc quand il est touché
      const wear = pic('boss_' + id + '_dmg'), d = clamp((0.75 - this.hp)/0.55, 0, 1);
      if (d > 0 && ok(wear)){ c.globalAlpha = d; c.drawImage(wear, 0, 0); c.globalAlpha = 1;
        for (let i = 0; i < 6; i++) if (Math.sin(t*13 + i*9) > 0.72) glow(c, m.w*(0.25 + (i*0.37) % 0.55), m.h*(0.2 + (i*0.29) % 0.6), 14, i % 2 ? O : '140,220,255', d); }
      if (this.hit > 0){ c.globalCompositeOperation = 'lighter'; c.globalAlpha = this.hit*0.22; c.drawImage(base, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      c.restore();
      this.x = x0; this.y = y0;
    }
    death(dt){
      const c = this.c, m = this.m, k = this.k0, id = this.id; this.dead += dt; const d = this.dead;
      if (d < 1.3){            // explosions en chaîne : le boss tremble et brûle
        const x = this.x + rnd(-4, 4) - m.w/2*k, y = this.y + rnd(-4, 4) - m.h/2*k, base = pic('boss_' + id), wear = pic('boss_' + id + '_dmg');
        if (ok(base)) c.drawImage(base, x, y, m.w*k, m.h*k); if (ok(wear)) c.drawImage(wear, x, y, m.w*k, m.h*k);
        if (this.chain.length < d*11) this.chain.push({ x:rnd(-100, 100), y:rnd(-85, 85), at:d, s:rnd(55, 120) });
        this.chain.forEach(b=> fire(c, this.x + b.x, this.y + b.y, b.s, (d - b.at)/0.45)); return; }
      if (!this.broken) this.breakUp();
      const u = d - 1.3, at = pic('boss_' + id + '_eclats');
      glow(c, this.x, this.y, 100 + u*220, O, 1 - u/1.1);
      if (u < 0.7){ c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(220,180,255,' + (0.7 - u) + ')'; c.lineWidth = 8*(1 - u/0.7) + 1; c.beginPath(); c.arc(this.x, this.y, 30 + u*380, 0, TAU); c.stroke(); c.restore(); }
      this.shards.forEach(s=>{ s.x += s.vx*dt; s.y += s.vy*dt; s.vx *= Math.pow(0.6, dt); s.vy += 40*dt; s.r += s.vr*dt; const a = clamp((s.life - u)/0.6, 0, 1); if (!a) return;
        s.trail.push([s.x, s.y]); if (s.trail.length > 8) s.trail.shift(); s.trail.forEach(([x, y], j)=> glow(c, x, y, 5 + j*2.2, j > 5 ? '255,150,50' : '150,80,70', a*j/13));
        if (ok(at)){ const [sx, w, h, ox, oy, cx, cy] = s.e; c.save(); c.globalAlpha = a; c.translate(s.x, s.y); c.rotate(s.r); c.drawImage(at, sx, 0, w, h, (ox - cx)*k, (oy - cy)*k, w*k, h*k); c.restore(); } });
      this.booms.forEach(b=> fire(c, this.x + b.dx, this.y + b.dy, b.s, (u - b.at)/b.d));
      glow(c, this.x, this.y, 260, '255,235,200', 1 - u/0.25);
      this.sparks.forEach(p=>{ p.x += p.vx*dt; p.y += p.vy*dt; p.vx *= 0.97; p.vy *= 0.97; p.a -= dt*0.65; glow(c, p.x, p.y, p.r, '255,200,120', p.a); });
      if (u > 3) this.done = true;
    }
    drawShot(s, dt){
      const c = this.c; s.a += dt; s.x += s.vx*dt; s.y += s.vy*dt; const r = s.r;
      if (s.kind === 'orbe'){ glow(c, s.x, s.y, r*2.6, V, 0.95); return; }
      if (s.kind === 'lance'){ for (let j = 0; j < 5; j++) glow(c, s.x, s.y - j*12, r*2.8 - j*4, V, 1 - j*0.17); glow(c, s.x, s.y, r, '255,255,255', 1); return; }
      glow(c, s.x, s.y, r*2.4, s.kind === 'cristal' ? M : V, 0.65);
      c.save(); c.translate(s.x, s.y);
      if (s.kind === 'feuille'){ c.rotate(Math.sin(s.a*6 + s.x)*0.6); c.scale(Math.cos(s.a*4 + s.y*0.02)*0.35 + 0.65, 1); c.fillStyle = '#efe7d2'; c.fillRect(-7, -9, 14, 18); c.fillStyle = '#7a4fc0'; for (let i = 0; i < 4; i++) c.fillRect(-5, -6 + i*4, i === 3 ? 6 : 10, 1.5); }
      else if (s.kind === 'verrou'){ c.rotate(Math.atan2(s.vy, s.vx)); c.fillStyle = '#e5d6ff'; c.fillRect(-8, -3, 14, 6); c.fillStyle = '#8a56e0'; c.fillRect(4, -5, 5, 10); }
      else if (s.kind === 'cristal' || s.kind === 'oeil'){ c.rotate(Math.atan2(s.vy, s.vx)); c.fillStyle = '#f4e6ff'; c.beginPath(); c.moveTo(11, 0); c.lineTo(0, -4); c.lineTo(-9, 0); c.lineTo(0, 4); c.fill(); }
      else if (s.kind === 'crane'){ c.fillStyle = '#e9dcff'; c.beginPath(); c.arc(0, -1, 7, 0, TAU); c.fill(); c.fillRect(-4, 3, 8, 5); c.fillStyle = '#4a1f80'; c.beginPath(); c.arc(-2.8, -1, 2, 0, TAU); c.arc(2.8, -1, 2, 0, TAU); c.fill(); c.fillRect(-1, 5, 1, 3); c.fillRect(2, 5, 1, 3); }
      else if (s.kind === 'poids'){ c.rotate(s.a*5); c.fillStyle = '#f1d9a0'; c.beginPath(); for (let i = 0; i < 6; i++){ const a = i/6*TAU; c[i ? 'lineTo' : 'moveTo'](Math.cos(a)*7, Math.sin(a)*7); } c.fill(); c.strokeStyle = '#8a56e0'; c.lineWidth = 2.5; c.stroke(); }
      else if (s.kind === 'note'){ c.rotate(Math.sin(s.a*7)*0.25); c.fillStyle = '#f1e2ff'; c.strokeStyle = '#f1e2ff'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(-3, 6, 5.5, 4, -0.4, 0, TAU); c.fill(); c.beginPath(); c.moveTo(2, 5); c.lineTo(2, -11); c.quadraticCurveTo(10, -8, 8, 0); c.stroke(); }
      c.restore();
    }
    // le point (page) est-il sur le dessin ? (masque de l'image du boss)
    solid(px, py){ const m = this.m; if (!this.mask){ const b = pic('boss_' + this.id); if (!ok(b)) return false; this.mask = maskOf(b, m.w, m.h); }
      const sx = Math.round((px - this.x)/this.k0 + m.w/2), sy = Math.round((py - this.y)/this.k0 + m.h/2); return sx >= 0 && sy >= 0 && sx < m.w && sy < m.h && this.mask[(sy*m.w + sx)*4 + 3] > 120; }
  }

  /* ======================= La Faucheuse (classe Reaper de la planche) ======================= */
  const PH = [ { col:'190,170,255' }, { col:'255,80,220' }, { col:'255,55,75' } ];
  const K = 0.39, SIDE = { armL:-1, scyL:-1, armR:1, scyR:1, crest:-1 };
  const PART_R = { armL:70, armR:70, scyL:95, scyR:95, crest:60 };          // rayon (dessin) autour du centre de la pièce où un tir l'abîme
  class Reaper {
    constructor(c, W, H){ this.c = c; this.W = W; this.H = H; this.reset(); }
    reset(){ this.t = 0; this.hp = 1; this.ph = 1; this.dead = -1; this.broken = {}; this.chain = []; this.shots = []; this.fx = []; this.mz = []; this.smoke = []; this.debris = []; this.sparks = []; this.waves = []; this.jobs = [];
      this.hit = 0; this.state = 'sweep'; this.st = 0; this.fireCd = 1.2; this.diveCd = 3.5; this.n = 0; this.x = this.W/2; this.y = -300; this.px = this.W/2; this.py = this.H - 80; this.sway = 0; this.diveX = this.W/2;
      this.slash = { L:9, R:9 }; this.flinch = 0; this.flinchSide = 0; this.shift = -1; this.tilt = 0; this.shake = 0; this.trail = []; this.done = false; this.partHp = { armL:1, armR:1, scyL:1, scyR:1, crest:1 }; this.masks = {}; }
    get m(){ return W3_FAU_META[this.ph - 1]; }
    get homeY(){ return REAPER_Y; }
    get diveY(){ return Math.min(this.H - 280, this.py - 185); }       // il plonge jusqu'au-dessus du vaisseau (planche : 470 pour un vaisseau à 655)
    pt(x, y){ return [this.x + (x - this.m.w/2)*K, this.y + (y - this.m.h/2)*K]; }
    has(p){ if (this.broken[p]) return false; if (p === 'scyL') return !this.broken.armL; if (p === 'scyR') return !this.broken.armR; return true; }
    later(d, f){ this.jobs.push({ d, f }); }
    flash(x, y, r, col){ this.fx.push({ x, y, r, col:col || V, a:1 }); }
    burst(x, y, n, col, sp){ for (let i = 0; i < n; i++){ const a = rnd(0, TAU), v = rnd(30, sp || 260); this.sparks.push({ x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, a:rnd(0.4, 1.1), r:rnd(2, 6), col }); } }
    ring(x, y, col){ this.waves.push({ x, y, u:0, col }); }
    shoot(x, y, ang, v, o){ this.shots.push(Object.assign({ x, y, vx:Math.cos(ang)*v, vy:Math.sin(ang)*v, a:0, ph:this.ph, trail:[] }, o)); }
    // ---------- casse : la pièce part, le boss réagit ----------
    breakPart(p){
      if (this.dead >= 0 || !this.has(p)) return;
      const pieces = p === 'armL' ? ['armL', 'scyL'] : p === 'armR' ? ['armR', 'scyR'] : [p], g = this.m.g[p], [jx, jy] = this.pt(g.j[0], g.j[1]), [cx, cy] = this.pt(g.c[0], g.c[1]), s = SIDE[p];
      pieces.filter(q=> this.has(q)).forEach(q=>{ const gq = this.m.g[q], [x, y] = this.pt(gq.c[0], gq.c[1]);
        this.debris.push({ q, ph:this.ph, ox:gq.c[0], oy:gq.c[1], x, y, vx:s*rnd(45, 90), vy:rnd(-70, -20), r:0, vr:s*rnd(1.5, 3), a:3.2 }); });
      this.broken[p] = true; this.onBreak && this.onBreak(p);
      this.burst(jx, jy, 60, O, 330); this.burst(cx, cy, 25, PH[this.ph - 1].col); this.flash(jx, jy, 95, O); this.ring(jx, jy, '255,190,140');
      for (let i = 0; i < 5; i++) this.later(i*0.09, ()=>{ const [x, y] = this.pt(g.j[0] + rnd(-30, 30), g.j[1] + rnd(-30, 30)); this.chain.push({ x, y, u:0, s:rnd(45, 80) }); });
      // réaction : elle est projetée du côté opposé, hurle, penche, puis riposte avec ce qu'il lui reste
      this.jobs = this.jobs.filter(j=> !j.atk); this.flinch = 1.3; this.flinchSide = s; this.shake = 1; this.state = 'sweep'; this.y = this.homeY; this.trail = []; this.fireCd = 2.1;
      this.later(0.75, ()=>{ if (this.dead >= 0) return; const [x, y] = this.pt(this.m.w/2, this.m.h*0.13); this.ring(x, y, PH[this.ph - 1].col); this.flash(x, y, 120, PH[this.ph - 1].col);
        for (let i = 0; i < 13; i++) this.shoot(x, y + 30, Math.PI*(0.12 + i*0.063), 135, {}); });
    }
    // ---------- phases : convulsion, éclat, nouvelle forme ----------
    startShift(to){ if (this.dead >= 0 || this.shift >= 0) return; this.shift = 0; this.to = to; this.jobs = []; this.shots = []; this.state = 'sweep'; this.trail = []; this.y = this.homeY; this.masks = {}; this.onShift && this.onShift(to); }
    attack(){
      const t = this.t; this.n++; this.onShot && this.onShot();
      const mouth = ()=> this.pt(this.m.w/2, this.m.h*0.62);
      const arms = ['L', 'R'].filter(s=> this.has('scy' + s));
      if (this.n % 3 === 0 && arms.length){                       // grand coup de faux : un croissant tournoyant par faux restante
        arms.forEach(s=>{ this.slash[s] = 0; });
        this.jobs.push({ d:0.45, atk:true, f:()=> arms.forEach(s=>{ if (!this.has('scy' + s)) return; const g = this.m.g['scy' + s], [x, y] = this.pt(g.c[0], g.c[1]), sg = s === 'L' ? -1 : 1;
          this.shoot(x, y, Math.PI/2 + sg*-0.45, 165, { big:true, side:sg }); this.muzzle(x, y, 150); }) });
        if (arms.length === 1) this.later(0.7, ()=>{ const s = arms[0]; if (!this.has('scy' + s)) return; this.slash[s] = 0; this.jobs.push({ d:0.45, atk:true, f:()=>{ const [x, y] = mouth(); this.shoot(x, y, Math.atan2(this.py - 25 - y, this.px - x), 190, { big:true, side:s === 'L' ? -1 : 1 }); this.muzzle(x, y, 130); } }); });
        this.fireCd = 1.9; return;
      }
      if (this.broken.crest && this.n % 3 === 1){                 // crâne fendu : ses yeux tirent n'importe comment
        for (let i = 0; i < 18; i++) this.jobs.push({ d:i*0.06, atk:true, f:()=>{ const [x, y] = this.pt(this.m.w/2 + rnd(-14, 14), this.m.h*0.14); this.shoot(x, y, Math.PI/2 + Math.sin(i*0.9)*0.9 + rnd(-0.15, 0.15), 230, {}); this.flash(x, y, 22, PH[this.ph - 1].col); } });
        this.fireCd = 1.6; return;
      }
      const s = this.n % 2 ? 'L' : 'R'; if (this.has('scy' + s)) this.slash[s] = 0; else if (this.has('scy' + (s === 'L' ? 'R' : 'L'))) this.slash[s === 'L' ? 'R' : 'L'] = 0;
      this.jobs.push({ d:0.32, atk:true, f:()=>{ const [x, y] = mouth(), count = (this.ph >= 3 ? 7 : 5), center = Math.PI/2 + Math.sin(t/0.6)*0.55;
        for (let i = 0; i < count; i++){ const a = center + (i - (count - 1)/2)*0.17; if ((!this.has('scyL') && Math.cos(a) < -0.12) || (!this.has('scyR') && Math.cos(a) > 0.12)) continue; this.shoot(x, y, a, 205, {}); }
        this.muzzle(x, y, 120); } });
      // faux perdue : le moignon crache de l'énergie de ce côté-là
      ['L', 'R'].forEach(side=>{ if (this.has('scy' + side)) return; const p = this.broken['arm' + side] ? 'arm' + side : 'scy' + side;
        for (let i = 0; i < 4; i++) this.jobs.push({ d:0.2 + i*0.13, atk:true, f:()=>{ const g = this.m.g[p], [x, y] = this.pt(g.j[0], g.j[1]); this.shoot(x, y, Math.atan2(this.py - 25 - y, this.px - x) + rnd(-0.25, 0.25), 180, { orb:true }); this.flash(x, y, 34, O); } }); });
      this.fireCd = this.ph === 3 ? 0.85 : 1.15;
    }
    muzzle(x, y, size){ this.mz.push({ x, y, size, u:0, ph:this.ph }); }
    ai(dt){
      this.st += dt; const cx = this.W/2;
      if (this.shift >= 0){
        this.shift += dt; const to = this.to;
        this.x += (cx - this.x)*dt*4;
        if (this.shift < 1.1 && Math.random() < dt*30){ const [x, y] = this.pt(rnd(0, this.m.w), rnd(0, this.m.h)); this.flash(x, y, rnd(20, 50), PH[to - 1].col); this.burst(x, y, 5, PH[to - 1].col); }
        if (this.ph !== to && this.shift >= 1.1){ this.ph = to; this.masks = {}; this.ring(this.x, this.y, PH[to - 1].col); this.later(0.18, ()=> this.ring(this.x, this.y, '255,255,255')); this.burst(this.x, this.y, 110, PH[to - 1].col, 480); this.flash(this.x, this.y, 260, '255,235,255'); }
        if (this.shift >= 2){ this.shift = -1; this.fireCd = 0.5; this.n = 2; }
        return;
      }
      if (this.flinch > 0){ this.x += this.flinchSide*-110*dt*Math.max(0, this.flinch - 0.6); this.x = clamp(this.x, cx - 90, cx + 90); return; }
      if (this.state === 'sweep'){
        this.sway += dt; const tx = cx + Math.sin(this.sway)*(this.ph === 3 ? 100 : 80);
        this.x += (tx - this.x)*Math.min(1, dt*4); this.y += (this.homeY + Math.sin(this.sway*2.1)*8 - this.y)*Math.min(1, dt*5);
        if ((this.fireCd -= dt) <= 0) this.attack();
        if (this.ph >= 2 && (this.diveCd -= dt) <= 0){ this.state = 'warn'; this.st = 0; this.diveX = this.px; this.jobs = this.jobs.filter(j=> !j.atk); }
      } else if (this.state === 'warn'){
        if (this.st < 0.6) this.diveX = clamp(this.px, 90, this.W - 90); this.x += (this.diveX - this.x)*dt*3 + rnd(-1.5, 1.5);
        if (this.st >= 1){ this.state = 'dive'; this.st = 0; }
      } else if (this.state === 'dive'){
        this.x += (this.diveX - this.x)*dt*8; this.y += 950*dt; this.trail.push([this.x, this.y]); if (this.trail.length > 6) this.trail.shift();
        if (this.y >= this.diveY){ this.y = this.diveY; this.state = 'groggy'; this.st = 0; this.trail = []; this.ring(this.x, this.y + 110, PH[this.ph - 1].col); this.shake = 0.8; this.onLand && this.onLand(); }
      } else if (this.state === 'groggy'){
        if (this.st >= (this.ph >= 3 ? 1.4 : 2)){ this.state = 'return'; this.st = 0; }
      } else {
        this.y -= 240*dt; if (this.y <= this.homeY){ this.y = this.homeY; this.state = 'sweep'; this.diveCd = this.ph >= 3 ? 4 : 6; }
      }
    }
    // casses et phases au fil du combat (vie perdue sous les vrais tirs) ; une pièce peut aussi casser avant, si tu la vises (partHp)
    progress(){
      if (this.dead >= 0 || this.shift >= 0) return;
      const th = this.th || [84, 66, 50, 33, 18], v = this.hp*100;       // paliers (W3_BOSSES.faucheuse3.thresh, réglables dans l'éditeur)
      if (v < th[0] && !this.broken.scyR && this.has('scyR')) this.breakPart('scyR');
      else if (this.ph === 1 && v < th[1]) this.startShift(2);
      else if (v < th[2] && !this.broken.armL) this.breakPart('armL');
      else if (this.ph === 2 && v < th[3]) this.startShift(3);
      else if (v < th[4] && !this.broken.crest) this.breakPart('crest');
      else for (const p of ['scyR', 'armL', 'crest', 'scyL', 'armR']) if (this.partHp[p] <= 0 && this.has(p)){ this.breakPart(p); break; }
    }
    step(dt, mode){
      const c = this.c; this.t += dt; const t = this.t, alive = this.dead < 0;
      this.jobs.forEach(j=> j.d -= dt); const due = this.jobs.filter(j=> j.d <= 0); this.jobs = this.jobs.filter(j=> j.d > 0); due.forEach(j=> j.f());
      if (alive){ if (mode === 'enter'){ this.x = this.W/2; } else { this.ai(dt); this.progress(); } }
      this.hit = Math.max(0, this.hit - dt*7); this.flinch = Math.max(0, this.flinch - dt); this.shake = Math.max(0, this.shake - dt*1.6);
      this.slash.L += dt; this.slash.R += dt;
      c.save(); c.translate(rnd(-1, 1)*this.shake*7, rnd(-1, 1)*this.shake*7);
      if (alive && this.state === 'warn'){ c.fillStyle = 'rgba(255,40,60,' + (0.16 + 0.1*Math.sin(t*28)) + ')'; c.fillRect(this.diveX - 65, 0, 130, this.H); }      // couloir du plongeon annoncé en rouge
      if (alive){
        if (this.hp < 0.66 && Math.random() < dt*(this.hp < 0.33 ? 20 : 8)) this.smoke.push({ x:this.x + rnd(-80, 80), y:this.y + rnd(-90, 80), r:7, a:0.8 });
        Object.keys(this.broken).forEach(p=>{ if (Math.random() < dt*16){ const g2 = this.m.g[p], [x, y] = this.pt(g2.j[0], g2.j[1]); this.smoke.push({ x:x + rnd(-6, 6), y:y + rnd(-6, 6), r:6, a:0.95 }); } });
      }
      this.smoke.forEach(s=>{ s.y -= 34*dt; s.r += 20*dt; s.a -= dt*0.65; }); this.smoke = this.smoke.filter(s=> s.a > 0);
      if (alive) this.draw();
      const P = puffB(); this.smoke.forEach(s=>{ c.globalAlpha = Math.max(0, s.a); c.drawImage(P, s.x - s.r*1.5, s.y - s.r*1.5, s.r*3, s.r*3); }); c.globalAlpha = 1;
      this.debris.forEach(d=>{ d.x += d.vx*dt; d.y += d.vy*dt; d.vy += 150*dt; d.r += d.vr*dt; d.a -= dt;              // pièces cassées qui tombent
        const im = pic('fau' + d.ph + '_' + d.q); if (Math.random() < dt*22) this.smoke.push({ x:d.x + rnd(-8, 8), y:d.y + rnd(-8, 8), r:5, a:0.7 });
        glow(c, d.x, d.y, 30, O, 0.35*Math.min(1, d.a));
        if (ok(im)){ c.save(); c.imageSmoothingEnabled = false; c.globalAlpha = clamp(d.a, 0, 1); c.translate(d.x, d.y); c.rotate(d.r); c.scale(K, K); c.drawImage(im, -d.ox, -d.oy); c.restore(); } });
      this.debris = this.debris.filter(d=> d.a > 0 && d.y < this.H + 120);
      if (this.dead >= 0) this.death(dt);
      this.chain.forEach(b=>{ b.u += dt*2.2; fire(c, b.x, b.y, b.s, b.u); }); this.chain = this.chain.filter(b=> b.u < 1);
      this.waves.forEach(w=>{ w.u += dt*1.5; if (w.u >= 1) return; c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(' + w.col + ',' + (1 - w.u)*0.8 + ')'; c.lineWidth = 9*(1 - w.u) + 1; c.beginPath(); c.arc(w.x, w.y, 20 + w.u*330, 0, TAU); c.stroke(); c.restore(); });
      this.waves = this.waves.filter(w=> w.u < 1);
      this.fx.forEach(f=>{ f.a -= dt*3.2; glow(c, f.x, f.y, f.r*(1.4 - f.a*0.4), f.col, f.a); }); this.fx = this.fx.filter(f=> f.a > 0);
      this.sparks.forEach(p=>{ p.x += p.vx*dt; p.y += p.vy*dt; p.vx *= 0.97; p.vy = p.vy*0.97 + 60*dt; p.a -= dt*0.9; glow(c, p.x, p.y, p.r, p.col, p.a); }); this.sparks = this.sparks.filter(p=> p.a > 0);
      this.drawShots(dt);
      c.restore();
    }
    draw(){
      const c = this.c, m = this.m, t = this.t, ph = this.ph, col = PH[ph - 1].col, gro = this.state === 'groggy', dive = this.state === 'dive', warn = this.state === 'warn', sh = this.shift;
      const part = n=> pic('fau' + ph + '_' + n); if (!ok(part('body'))) return;
      const speed = [1.7, 2.4, 3.6][ph - 1];
      const pose = side=>{       // pose des membres (radians)
        let arm = Math.sin(t*speed + (side === 'L' ? 0 : 1.3))*0.07, blade = Math.sin(t*speed - 0.9 + (side === 'L' ? 0 : 1.3))*0.09;
        const u = this.slash[side];
        if (u < 0.95){      // armé (la faux se lève), coup sec, retour
          if (u < 0.32){ const k = u/0.32; arm += 0.3*k*k; blade += 0.36*k*k; }
          else if (u < 0.46){ const k = (u - 0.32)/0.14; arm += 0.3 - 0.52*k; blade += 0.36 - 0.72*k; }
          else { const k = (u - 0.46)/0.49, e = 1 - Math.pow(1 - k, 2); arm += -0.22*(1 - e); blade += -0.36*(1 - e); }
        }
        if (warn){ const k = Math.min(1, this.st*1.5); arm += 0.34*k; blade += 0.3*k; }
        if (dive){ arm = -0.24; blade = -0.3; }
        if (gro){ arm = -0.18 + Math.sin(t*3 + (side === 'L' ? 0 : 2))*0.03; blade = -0.2; }
        if (this.flinch > 0){ const k = Math.min(1, this.flinch); arm += Math.sin(t*31 + (side === 'L' ? 0 : 2))*0.2*k; blade += Math.sin(t*23 + (side === 'L' ? 1 : 3))*0.26*k; }
        if (sh >= 0){ const k = Math.sin(clamp(sh/2, 0, 1)*Math.PI); arm += (sh < 1.1 ? -0.25 : 0.4)*k + Math.sin(t*40)*0.05; blade += (sh < 1.1 ? -0.3 : 0.35)*k; }
        return { arm, blade };
      };
      // elle penche du côté où il lui manque quelque chose
      const lean = (this.broken.armL ? -0.1 : 0) + (this.broken.armR ? 0.1 : 0) + (this.broken.scyL && !this.broken.armL ? -0.05 : 0) + (this.broken.scyR && !this.broken.armR ? 0.05 : 0)
        + (this.broken.crest ? Math.sin(t*7)*0.04 : 0) + (this.flinch > 0 ? this.flinchSide*-0.22*Math.min(1, this.flinch) : 0) + (gro ? Math.sin(t*4)*0.07 : 0);
      this.tilt += (lean - this.tilt)*0.2;
      c.save(); c.imageSmoothingEnabled = false;
      this.trail.forEach(([x, y], i)=>{ c.globalAlpha = i*0.08; c.drawImage(part('body'), x - m.w*K/2, y - m.h*K/2, m.w*K, m.h*K); c.globalAlpha = 1; });
      c.restore();
      glow(c, this.x, this.y, 230, col, 0.1 + (warn ? 0.22 : 0) + (sh >= 0 ? 0.4 : 0));
      const jit = (this.broken.crest ? 1.6 : ph === 3 ? 1.1 : 0) + (sh >= 0 && sh < 1.1 ? sh*5 : 0) + (this.flinch > 0.7 ? 5 : 0);
      const breathe = 1 + Math.sin(t*speed*1.3)*0.012, grow = sh >= 1.1 ? 1 + 0.28*Math.max(0, 1 - (sh - 1.1)*1.8) : 1;
      c.save(); c.imageSmoothingEnabled = false; c.translate(this.x + rnd(-jit, jit), this.y + rnd(-jit, jit)); c.rotate(this.tilt); c.scale(K*grow, K*grow*breathe); c.translate(-m.w/2, -m.h/2);
      [[0.45, 0.1], [0.55, 0.1]].forEach(([x, y], i)=>{ const f = (1 + 0.3*Math.sin(t*37 + i*2))*(dive ? 2.6 : 1)*(gro ? 0.3 : 1); glow(c, m.w*x, m.h*y - 15*f, 40*f, col, 0.55); });     // réacteurs
      const layer = (name)=>{ c.drawImage(part(name), 0, 0); if (this.hit > 0 || warn || sh >= 0){ c.globalCompositeOperation = 'lighter'; c.globalAlpha = sh >= 0 ? clamp(sh/1.1, 0, 1)*(sh < 1.1 ? 0.8 : Math.max(0, 1.9 - sh)) : warn ? 0.14 + 0.12*Math.sin(t*28) : this.hit*0.2; c.drawImage(part(name), 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } };
      const stump = n=>{ const s = pic('fau' + ph + '_moignon_' + n); if (!ok(s)) return; c.drawImage(s, 0, 0); const g = m.g[n]; glow(c, g.j[0], g.j[1], 34 + 14*Math.sin(t*13), O, 0.6 + 0.35*Math.sin(t*17)); if (Math.sin(t*29 + g.j[0]) > 0.55) glow(c, g.j[0] + rnd(-18, 18), g.j[1] + rnd(-18, 18), 16, '150,225,255', 1); };
      const rot = (p, a)=>{ c.translate(p[0], p[1]); c.rotate(a); c.translate(-p[0], -p[1]); };
      ['L', 'R'].forEach(side=>{          // bras (avec leur faux au bout) derrière le corps
        if (this.broken['arm' + side]) return;
        const s = side === 'L' ? 1 : -1, q = pose(side), ga = m.g['arm' + side], gs = m.g['scy' + side];
        c.save(); rot(ga.j, q.arm*s);
        layer('arm' + side);
        if (this.broken['scy' + side]) stump('scy' + side);
        else { c.save(); rot(gs.j, q.blade*s); const u = this.slash[side];
          if (u > 0.32 && u < 0.62) for (let i = 3; i > 0; i--){ c.save(); rot(gs.j, i*0.14*s); c.globalAlpha = 0.26 - i*0.06; c.globalCompositeOperation = 'lighter'; c.drawImage(part('scy' + side), 0, 0); c.restore(); }
          layer('scy' + side);
          const q2 = (t*0.8 + (side === 'L' ? 0 : 0.5)) % 1;
          glow(c, gs.t[0], gs.t[1] - 4, 18 + (u < 0.62 ? 34 : 0) + (q2 < 0.12 ? 26 : 0), col, 0.35 + (u < 0.62 ? 0.6 : 0));
          glow(c, gs.o[0] + (side === 'L' ? 8 : -8), gs.o[1] + (q2 - 0.5)*m.h*0.22, 18, '255,255,255', Math.sin(q2*Math.PI)*0.55);
          c.restore(); }
        glow(c, side === 'L' ? m.w*0.31 : m.w*0.69, m.h*0.5, 22 + (this.slash[side] < 0.5 ? 26 : 0), col, 0.3 + (this.slash[side] < 0.5 ? 0.6 : 0));
        c.restore();
      });
      layer('body');
      ['armL', 'armR'].forEach(n=>{ if (this.broken[n]) stump(n); });
      if (!this.broken.crest){ c.save(); rot(m.g.crest.j, clamp((this.px - this.x)/900, -0.1, 0.1)); layer('crest'); c.restore(); } else stump('crest');      // la tête suit le joueur
      const beat = Math.pow(Math.max(0, Math.sin(t*speed*2.4)), 6), charge = (this.slash.L < 0.35 || this.slash.R < 0.35 || warn) ? 1 : 0;      // coeur, yeux, lame centrale
      glow(c, m.w*0.5, m.h*0.32, 46 + beat*36 + (warn ? this.st*80 : 0) + (ph - 1)*12, col, 0.4 + beat*0.4 + (warn ? 0.5 : 0));
      [-13, 13].forEach(dx=>{ const wild = this.broken.crest; glow(c, m.w*0.5 + dx, m.h*0.15, 13 + (wild ? 9 : 0), wild && Math.sin(t*25 + dx) > 0 ? '255,255,255' : col === PH[0].col ? '255,120,255' : col, gro ? 0.2 : 0.9); });
      for (let i = 0; i < 7; i++){ const u = (t*1.7 + i/7) % 1; glow(c, m.w*0.515, m.h*(0.6 + u*0.38), 14 + charge*16, col, (1 - u)*(gro ? 0.2 : 0.65)); }
      glow(c, m.w*0.515, m.h*0.98, 24 + charge*40, col, 0.45 + charge*0.5);
      if (ph === 3) for (let i = 0; i < 8; i++){ const x = [0.2,0.8,0.12,0.88,0.34,0.66,0.42,0.58][i], y = [0.32,0.32,0.45,0.45,0.52,0.52,0.14,0.14][i], u = (t*2.1 + i*0.31) % 1; glow(c, m.w*x, m.h*y - u*46, 22*(1 - u) + 6, i % 2 ? O : col, (1 - u)*0.75); }
      c.restore();
      if (gro) for (let i = 0; i < 4; i++){ const a = t*3.5 + i*TAU/4; glow(c, this.x + Math.cos(a)*60, this.y - m.h*K/2 - 2 + Math.sin(a)*13, 11, '255,225,130', 1); }      // étoiles : elle est sonnée
    }
    drawShots(dt){
      const c = this.c;
      this.shots.forEach(s=>{
        s.a += dt; if (s.big) s.vx -= s.side*75*dt; s.x += s.vx*dt; s.y += s.vy*dt;
        const col = PH[s.ph - 1].col, sc = 0.74*[1, 1.12, 1.25][s.ph - 1];
        if (s.orb){ glow(c, s.x, s.y, 17, O, 0.95); glow(c, s.x, s.y, 9, col, 1); return; }
        s.trail.push([s.x, s.y]); if (s.trail.length > 7) s.trail.shift();
        s.trail.forEach(([x, y], i)=> glow(c, x, y, (s.big ? 28 : 12)*(i + 1)/7, col, 0.07*i));
        glow(c, s.x, s.y, s.big ? 52 : 22, s.big && s.ph === 1 ? V : col, s.big ? 0.3 : 0.55);
        c.save(); c.translate(s.x, s.y); c.imageSmoothingEnabled = false;
        if (s.big){ const cr = pic('fau_cr'); c.rotate(s.a*9*s.side);
          if (ok(cr)){ const k = 2.1*[1, 1.1, 1.2][s.ph - 1], draw = ()=> c.drawImage(cr, (s.ph - 1)*54, 0, 54, 39, -27*k, -19.5*k, 54*k, 39*k); draw(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35; draw(); } }
        else { const sheet = pic('fau_tir' + s.ph); c.rotate(Math.atan2(s.vy, s.vx) - Math.PI/2); if (ok(sheet)) c.drawImage(sheet, (Math.floor(s.a*16) % 8)*64, 0, 64, 128, -32*sc, -96*sc, 64*sc, 128*sc); }
        c.restore();
      });
      this.shots = this.shots.filter(s=> !s.gone && s.y < this.H + 40 && s.y > -80 && s.x > -50 && s.x < this.W + 50);
      this.mz.forEach(m=>{ m.u += dt*3.5; const s = pic('fau_tir' + m.ph + '_mz'); if (m.u < 1 && ok(s)) c.drawImage(s, Math.floor(m.u*6)*128, 0, 128, 128, m.x - m.size/2, m.y - m.size/2, m.size, m.size); });
      this.mz = this.mz.filter(m=> m.u < 1);
    }
    explode(){ if (this.dead >= 0) return; this.dead = 0; this.exploded = false; this.jobs = []; this.hp = 0; this.shift = -1; this.boomN = 0; this.shots = []; }
    death(dt){
      const c = this.c, m = this.m; this.dead += dt; const d = this.dead;
      if (d < 1.8){
        const x = this.x, y = this.y; this.x += rnd(-5, 5); this.y += rnd(-5, 5); this.flinch = 0.9; this.draw(); this.x = x; this.y = y;
        if (this.boomN < d*13){ this.boomN++; this.chain.push({ x:this.x + rnd(-110, 110), y:this.y + rnd(-130, 130), u:0, s:rnd(60, 130) }); }
        glow(c, this.x, this.y, 40 + d*100, V, d/1.8); return; }
      if (!this.exploded){ this.exploded = true; this.onBreak && this.onBreak('all');
        this.shards = m.e.filter(e=> e[7] === 'body' || this.has(e[7])).map(e=>{ const [x, y] = this.pt(e[5], e[6]), a = Math.atan2(y - this.y, x - this.x) + rnd(-0.5, 0.5), v = rnd(40, 200); return { e, x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v - rnd(0, 30), r:0, vr:rnd(-3, 3), life:rnd(1.8, 3.2), trail:[] }; });
        this.burst(this.x, this.y, 200, '230,190,255', 480); this.ring(this.x, this.y, '220,180,255'); this.later(0.25, ()=> this.ring(this.x, this.y, '255,255,255')); this.shake = 1;
        for (let i = 0; i < 15; i++) this.chain.push({ x:this.x + (i ? rnd(-130, 130) : 0), y:this.y + (i ? rnd(-110, 110) : 0), u:i ? -rnd(0, 1.8) : 0, s:i ? rnd(90, 200) : 420 }); }
      const u = d - 1.8, at = pic('fau' + this.ph + '_eclats');
      glow(c, this.x, this.y, 120 + u*250, V, 1 - u/1.4);
      this.shards.forEach(s=>{ s.x += s.vx*dt; s.y += s.vy*dt; s.vx *= Math.pow(0.6, dt); s.vy += 40*dt; s.r += s.vr*dt; const a = clamp((s.life - u)/0.6, 0, 1); if (!a) return;
        s.trail.push([s.x, s.y]); if (s.trail.length > 8) s.trail.shift(); s.trail.forEach(([x, y], j)=> glow(c, x, y, 5 + j*2.2, j > 5 ? '255,150,50' : '150,80,70', a*j/13));
        if (ok(at)){ const [sx, w, h, ox, oy, cx, cy] = s.e; c.save(); c.imageSmoothingEnabled = false; c.globalAlpha = a; c.translate(s.x, s.y); c.rotate(s.r); c.drawImage(at, sx, 0, w, h, (ox - cx)*K, (oy - cy)*K, w*K, h*K); c.restore(); } });
      glow(c, this.x, this.y, 320, '255,235,255', 1 - u/0.3);
      if (u > 3.3) this.done = true;
    }
    // masque du corps (phase en cours) : point de la page -> le tir touche-t-il ?
    bodyMask(){ const k = 'body' + this.ph; if (!this.masks[k]){ const b = pic('fau' + this.ph + '_body'); if (!ok(b)) return null; this.masks[k] = maskOf(b, this.m.w, this.m.h); } return this.masks[k]; }
    local(px, py){ const s = Math.cos(-this.tilt), n = Math.sin(-this.tilt), dx = px - this.x, dy = py - this.y; return [(dx*s - dy*n)/K + this.m.w/2, (dx*n + dy*s)/K + this.m.h/2]; }
    solid(px, py){ const msk = this.bodyMask(); if (!msk) return false; const [sx, sy] = this.local(px, py).map(Math.round), w = this.m.w, h = this.m.h; return (sx >= 0 && sy >= 0 && sx < w && sy < h && msk[(sy*w + sx)*4 + 3] > 120) || !!this.partAt(px, py); }      // le corps, ou une pièce encore là (bras, faux, crâne)
    // pièce touchée (si le tir tombe près du centre d'une pièce encore là)
    partAt(px, py){ const [sx, sy] = this.local(px, py), g = this.m.g; let best = null, bd = 1e9;
      for (const p of ['scyL', 'scyR', 'armL', 'armR', 'crest']){ if (!this.has(p)) continue; const d = Math.hypot(sx - g[p].c[0], sy - g[p].c[1]); if (d < PART_R[p]*(this.ph > 1 ? 1.25 : 1) && d < bd){ bd = d; best = p; } }
      return best; }
  }

  mixin(GameScene, {
    /* ---------- création ---------- */
    w3bStart(id){
      if (this.w3b) return; const cfg = W3_BOSSES[id]; if (!cfg) return;
      const reaper = !!cfg.reaper, PW = reaper ? 480 : 440;
      const vx = this.visibleXRange(0), vy = this.visibleYRange(0), U = (vx.max - vx.min)/PW, H = (vy.max - vy.min)/U;
      const cv = document.createElement('canvas'); cv.width = Math.round(PW*U); cv.height = Math.round(H*U); const c = cv.getContext('2d');
      const st = reaper ? new Reaper(c, PW, H) : new Five(c, id, PW, H); st.th = cfg.thresh;
      const w = this.w3b = { id, cfg, st, cv, c, U, PW, H, hp:cfg.hp, max:cfg.hp, mode:'enter', t:0, ox:vx.min, oy:vy.min, dead:false, hitT:0, key:'w3bcv' + (this._w3bN = (this._w3bN || 0) + 1), lastStage:0 };
      w.tex = this.textures.addCanvas(w.key, cv); w.im = this.add.image(vx.min, vy.min, w.key).setOrigin(0, 0).setDepth(5);
      const lab = document.getElementById('bossLabel'), fill = document.getElementById('bossHpFill');
      if (lab) lab.textContent = W3_TXT.boss[id] || ''; if (fill){ fill.style.width = '100%'; fill.className = 'boss-hp-fill'; }
      const wrap = document.getElementById('boss-hp-wrap'); if (wrap) wrap.classList.add('w3');      // jauge fine en haut, sous l'ordre de mission (comme les planches) : elle ne passe plus sur le dessin ; le nom s'affiche dans l'ordre (game/level.js levelProgress)
      this.w3MobsLeave();           // pendant un boss du monde 3 : aucun mob normal (les derniers s'en vont, enemies/w3-mobs.js)
      st.onShot = ()=> this.w3bSfx('enemyShot');
      st.onBreak = (p)=>{ if (p === 'all') return; this.cameras.main.shake(320, 0.014); this.w3bSfx(cfg.sfx + 'Wound'); try { sfx.boomSmall(); } catch(e){ /* ignore */ } };
      st.onShift = ()=>{ this.cameras.main.shake(600, 0.01); this.w3bSfx(cfg.sfx + 'Roar'); const f = document.getElementById('bossHpFill'); if (f) f.className = 'boss-hp-fill p' + Math.min(3, st.to || 2); };
      st.onLand = ()=>{ this.cameras.main.shake(260, 0.012); try { sfx.boomSmall(); } catch(e){ /* ignore */ } };
      this.w3bSfx(cfg.sfx + 'Roar');
    },
    w3bSfx(name){ try { if (name && sfx[name]) sfx[name]({ pan:0 }); } catch(e){ /* ignore */ } },
    w3bW(px, py){ const w = this.w3b; return [w.ox + px*w.U, w.oy + py*w.U]; },
    w3bP(wx, wy){ const w = this.w3b; return [(wx - w.ox)/w.U, (wy - w.oy)/w.U]; },

    /* ---------- dégâts reçus : vrais tirs du joueur (masque du dessin) ---------- */
    w3bHits(){
      const w = this.w3b, st = w.st;
      const test = (list, missile)=>{ list.children.iterate(b=>{
        if (!b || !b.active || b._tH === w) return; const [px, py] = this.w3bP(b.x, b.y); if (!st.solid(px, py)) return;
        const keep = (b.pierceLeft || 0) > 0; if (missile) this.explodeFx(b.x, b.y, 50);
        this.w3bDamage(b.x, b.y, (b.damage || (missile ? 20 : 10)), px, py);
        if (keep){ b.pierceLeft--; b._tH = w; } else if (b.active) b.destroy();
      }); };
      test(this.playerBullets, false); test(this.missiles, true);
    },
    w3bDamage(x, y, d, px, py){
      const w = this.w3b, st = w.st; if (w.dead || st.dead >= 0) return;
      if (w.hitT <= 0){ st.hit = 1; w.hitT = 0.07; this.w3bSfx(w.cfg.sfx + 'Hit'); }
      this.spawnHitParticles(x, y, 3);
      if (w.mode === 'enter' || (st.shift != null && st.shift >= 0)) return;          // en approche ou pendant sa mue : intouchable
      if (st.state === 'groggy') d *= 1.5;                                             // sonnée : elle encaisse plus
      if (w.cfg.reaper){ const p = st.partAt(px, py); if (p) st.partHp[p] -= d/(w.max*0.07); }      // une pièce visée finit par casser (~7 % de sa vie)
      w.hp = Math.max(0, w.hp - d); st.hp = w.hp/w.max;
      if (!w.cfg.reaper){ const th = w.cfg.thresh, ns = st.hp*100 < th[1] ? 2 : st.hp*100 < th[0] ? 1 : 0; if (ns > w.lastStage){ w.lastStage = ns; this.cameras.main.shake(300, 0.012); this.w3bSfx(w.cfg.sfx + 'Wound'); const f = document.getElementById('bossHpFill'); if (f) f.className = 'boss-hp-fill p' + (ns + 1); } }
      if (w.hp <= 0) this.w3bDie();
    },

    /* ---------- dégâts infligés au joueur ---------- */
    w3bCollide(){
      const w = this.w3b, st = w.st, pl = this.player; if (!pl || !pl.active || w.mode !== 'play' || st.dead >= 0) return;
      const [ppx, ppy] = this.w3bP(pl.x, pl.y), D = w.cfg.dmg, hurt = k=> this.damagePlayer(D[k] || 8);
      for (const s of st.shots){ if (s.gone) continue; const R = (w.cfg.reaper ? (s.big ? 24 : s.orb ? 9 : 7) : (SHOT_R[s.kind] || 6)*0.9) + 8;
        if ((ppx - s.x)**2 + (ppy - s.y)**2 < R*R){ hurt(w.cfg.reaper ? (s.big ? 'big' : s.orb ? 'orb' : 'tir') : s.kind); s.gone = true; } }
      if (st.solid(ppx, ppy)) hurt(w.cfg.reaper && st.state === 'dive' ? 'dive' : 'contact');
    },

    /* ---------- à chaque image (world/w3-layer.js) ---------- */
    w3bUpdate(delta){
      const w = this.w3b; if (!w) return; const st = w.st, pl = this.player, dt = Math.min(0.05, delta/1000);
      if (pl){ [st.px, st.py] = this.w3bP(pl.x, pl.y); }
      w.hitT = Math.max(0, w.hitT - dt);
      if (w.mode === 'enter'){ w.t += dt; const k = Math.min(1, w.t/ENTER_T), y1 = w.cfg.reaper ? REAPER_Y : FIVE_Y; st.y = -260 + (y1 + 260)*(1 - Math.pow(1 - k, 3)); this.cameras.main.shake(40, 0.002);
        if (k >= 1){ w.mode = 'play'; this.cameras.main.shake(200, 0.006); const wrap = document.getElementById('boss-hp-wrap'); if (wrap) wrap.classList.add('show'); } }
      const c = w.c; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w.cv.width, w.cv.height); c.setTransform(w.U, 0, 0, w.U, 0, 0);
      st.step(dt, w.mode);
      if (w.mode === 'play' && !w.dead){ this.w3bHits(); this.w3bCollide(); if (st.gasHit && st.gasHit(st.px, st.py)) this.w3PoisonExpose(); }
      if (w.mode === 'enter') this.w3bHits();
      if (st.dead >= 0 && !w.burst && (w.cfg.reaper ? st.exploded : st.broken === true)) this.w3bBurst();      // l'instant où la carcasse éclate
      const fill = document.getElementById('bossHpFill'); if (fill && w.mode === 'play') fill.style.width = Math.max(0, w.hp/w.max*100) + '%';
      w.tex.refresh();
      if (st.done){ this.w3bCleanup(); this.w3b = null; }
    },
    /* ---------- mort : chaîne d'explosions, puis le boss éclate ---------- */
    w3bDie(){
      this.levelBossDown();
      const w = this.w3b; if (w.dead) return; w.dead = true; w.st.explode();
      this.enemyBullets.children.iterate(b=>{ if (b) b.destroy(); });
      const wrap = document.getElementById('boss-hp-wrap'); if (wrap) wrap.classList.remove('show');
      this.startSlowmo && this.startSlowmo(1500, 0.5); this.juiceStop && this.juiceStop('bossKill'); this.w3bSfx(w.cfg.sfx + 'Roar');
    },
    w3bBurst(){        // l'instant où il éclate : flash, secousse, pluie de composants, puis la victoire
      const w = this.w3b; if (w.burst) return; w.burst = true; bestiaryBossKill(this, w.id);
      const [cx, cy] = this.w3bW(w.st.x, w.st.y);
      this.cameras.main.flash(700, 255, 255, 255, false); this.cameras.main.shake(1100, 0.016); this.w3bSfx(w.cfg.sfx + 'Boom');
      this.composantShower(cx, cy, COMP.miniBossBig); this.score += w.cfg.killScore;
      this.time.delayedCall(2600, ()=>{ if (this.running) this.levelWin(); });
    },
    w3bCleanup(){ const w = this.w3b; if (!w) return; const wrap = document.getElementById('boss-hp-wrap'); if (wrap) wrap.classList.remove('w3'); try { w.im.destroy(); this.textures.remove(w.key); } catch(e){ /* ignore */ } },
  });
})();
