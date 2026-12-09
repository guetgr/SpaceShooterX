"use strict";
// Méthodes de GameScene — les 5 événements du MONDE 3, un par ordre (validés par Bio le 05/12, planche « monde 3 », sprite-factory/assets/images/mobw3anim/planche_ssx-monde3_boss15.html) :
//   'toile'    TOILE MORTELLE : des toiles d'araignée descendent ; dedans tu avances au ralenti ; tes tirs les déchirent et libèrent les composants ◆ pris dedans.
//   'froid'    CHAMBRE FROIDE : givre et cristaux sur les bords (le centre reste dégagé), neige, stalactites ; tout glisse, le vaisseau ET les mobs (la glisse de la TEMPETE DE GLACE du jeu, plus forte ; traces de givre sous les mobs).
//   'puanteur' PUANTEUR DE LA FOSSE : une puanteur verte remplit la fosse, sauf un chemin d'air pur qui se décale doucement ; ton BOUCLIER l'arrête (alvéoles) ; sans bouclier, elle EMPOISONNE (vie rouge, voir plus bas).
//   'tampons'  TAMPONS DE RESILIATION : un cercle rouge s'ouvre puis un tampon « RÉSILIÉ » (texte écrit par le jeu, W3_TXT.stamp) s'écrase ; il fait mal s'il t'écrase.
//   'cortege'  LE CORTEGE : des rangées de cercueils (décor de l'usine) avec leurs cierges ; une seule brèche par rangée : tes tirs ne passent que par elle.
// Déclarés dans data/events.js (off : jamais tirés au hasard, seulement par la timeline d'un niveau), réglages dans data/event-params.js. Dessin sur la couche du monde 3 (world/w3-layer.js).
(function(){
  const { TAU, rnd, clamp, img, ok, glow } = W3FX;
  const pre = (w, h, f)=>{ const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); f(cv.getContext('2d'), cv.width, cv.height); return cv; };
  let GAS = null, FOG = null, CANDLE = null;
  const gasTex = ()=> GAS || (GAS = pre(128, 128, c=>{ const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(140,255,90,1)'); r.addColorStop(1, 'rgba(90,200,60,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }));
  const fogTex = ()=> FOG || (FOG = pre(256, 256, c=>{ const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(235,248,255,1)'); g.addColorStop(0.6, 'rgba(235,248,255,.35)'); g.addColorStop(1, 'rgba(235,248,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }));
  const candleTex = ()=> CANDLE || (CANDLE = pre(32, 32, c=>{ const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(0.25, 'rgba(255,170,70,.8)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }));
  // givre sur les BORDS seulement (le centre reste dégagé), cristaux qui poussent des bords, stalactites du haut : faits une fois à la taille de la zone visible
  const frostTex = (W, H)=> pre(W, H, c=>{ const g = c.createRadialGradient(W/2, H/2, H*0.34, W/2, H/2, H*0.66); g.addColorStop(0, 'rgba(210,240,255,0)'); g.addColorStop(1, 'rgba(220,245,255,.5)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(235,248,255,.4)'; c.lineWidth = 1;
    for (let i = 0; i < 30; i++){ const side = i % 4; let x = side === 0 ? rnd(0, 50) : side === 1 ? rnd(W - 50, W) : rnd(0, W), y = side < 2 ? rnd(70, H) : (side === 2 ? rnd(70, 110) : rnd(H - 60, H));
      c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++){ x += (Math.random() - 0.5)*40; y += (Math.random() - 0.5)*40; c.lineTo(x, y); } c.stroke(); } });
  const crystTex = (W, H)=> pre(W, H, c=>{ c.strokeStyle = 'rgba(240,250,255,.75)'; c.lineCap = 'round';
    const fern = (x, y, a, len)=>{ const x2 = x + Math.cos(a)*len, y2 = y + Math.sin(a)*len; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
      for (let k = 1; k <= 4; k++){ const t = k/5, bx = x + (x2 - x)*t, by = y + (y2 - y)*t, bl = len*0.32*(1 - t*0.6); c.lineWidth = 0.9; [1.05, -1.05].forEach(o=>{ c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + o)*bl, by + Math.sin(a + o)*bl); c.stroke(); }); } };
    for (let i = 0; i < 26; i++){ fern(0, rnd(70, H), rnd(-0.6, 0.6), rnd(12, 26)); fern(W, rnd(70, H), Math.PI + rnd(-0.6, 0.6), rnd(12, 26)); }
    for (let i = 0; i < 18; i++) fern(rnd(0, W), H, -Math.PI/2 + rnd(-0.6, 0.6), rnd(12, 24)); });
  const icicleTex = W=> pre(W, 50, c=>{ for (let x = 0; x < W; x += rnd(10, 22)){ const h = rnd(10, 46), w = rnd(5, 10); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(220,245,255,.95)'); g.addColorStop(1, 'rgba(160,215,255,.2)');
    c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w, 0); c.lineTo(x + w*0.45, h); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x + 1, 0, 1.5, h*0.6); } });
  const toxTex = (W, H)=> pre(W, H, c=>{ const g = c.createLinearGradient(0, H, 0, H*0.45); g.addColorStop(0, 'rgba(110,220,70,.45)'); g.addColorStop(1, 'rgba(110,220,70,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
  const gearImg = sc=>{ try { return sc.textures.get('compGearS').getSourceImage(); } catch(e){ return null; } };      // le composant ◆ du jeu (engrenage)

  const FX = {
    toile:{
      init(s){ Object.assign(s, { webs:[], cd:0.3, shreds:[], gears:[] }); },
      step(sc, s, dt, V, live){ const p = sc.player; let caught = null;
        s.cd -= dt; if (live && s.cd <= 0){ s.cd = evParam(sc, 'toile', 'every'); const r = rnd(78, 100), x = rnd(V.x0 + 80, V.x1 - 80);
          s.webs.push({ x, y:V.y0 - 110, r, hp:evParam(sc, 'toile', 'webHp'), vy:52, a:1, rot:rnd(0, TAU), wob:0, sp:rnd(0, TAU), k:s.webs.length,
            gin:Array.from({ length:2 + Math.floor(rnd(0, 2)) }, ()=>({ ang:rnd(0, TAU), d:rnd(0.35, 0.8) })),
            anc:[{ x:V.x0, dy:rnd(-60, 40) }, { x:V.x1, dy:rnd(-60, 40) }, { x:x + rnd(-60, 60), dy:-400 }],
            dew:Array.from({ length:14 }, ()=>({ ang:rnd(0, TAU), d:rnd(0.2, 0.95), ph:rnd(0, TAU) })) }); }
        s.webs.forEach(w=>{ w.y += w.vy*dt; w.wob = Math.max(0, w.wob - dt*2.5); w.sp += dt*0.7; if (w.hp <= 0) w.a -= dt*1.8;
          if (w.hp > 0 && p && p.active && Math.hypot(p.x - w.x, p.y - w.y) < w.r*0.9) caught = w;
          if (w.hp > 0) sc.playerBullets.children.iterate(b=>{ if (!b || !b.active || w.hp <= 0 || Math.hypot(b.x - w.x, b.y - w.y) >= w.r) return; const bx = b.x, by = b.y; b.destroy(); w.hp--; w.wob = 1;
            for (let k = 0; k < 3; k++) s.shreds.push({ x:bx, y:by, vx:rnd(-60, 60), vy:rnd(-40, 60), r:rnd(0, TAU), a:1 });
            if (w.hp <= 0) w.gin.forEach(g=> sc.spawnComposantAt(w.x + Math.cos(g.ang + w.rot)*w.r*g.d, w.y + Math.sin(g.ang + w.rot)*w.r*g.d, 'compS', rnd(-30, 10))); }); });   // la toile déchirée lâche ses composants ◆ (de vrais composants, ramassés à l'aimant)
        sc._w3Slow = caught && live ? 0.25 : 1; s.caught = caught;      // la toile ne ralentit plus une fois l'événement fini (les dernières toiles s'en vont)
        s.shreds.forEach(q=>{ q.x += q.vx*dt; q.y += q.vy*dt; q.vy += 60*dt; q.r += dt*4; q.a -= dt*1.4; }); s.shreds = s.shreds.filter(q=> q.a > 0);
        s.webs = s.webs.filter(w=> w.y < V.y1 + 140 && w.a > 0);
        return s.webs.length > 0 || s.shreds.length > 0; },
      under(sc, s, c, t){ const G = gearImg(sc), SP = img('w3_mob_araignee');
        s.webs.forEach(w=>{ const al = Math.max(0, w.a), scl = 1 + Math.sin(w.sp*9)*w.wob*0.06;
          c.save(); c.globalAlpha = al*0.55; c.strokeStyle = '#e9e0ff'; c.lineWidth = 1.2;               // fils d'ancrage jusqu'aux bords de l'écran
          w.anc.forEach(a=>{ const ty = w.y + a.dy, ex = w.x + (a.x - w.x)*0.25, ey = w.y + (ty - w.y)*0.25; c.beginPath(); c.moveTo(ex, ey); c.quadraticCurveTo((ex + a.x)/2, (ey + ty)/2 + 26, a.x, ty); c.stroke(); });
          c.translate(w.x, w.y); c.scale(scl, scl); c.rotate(w.rot); c.globalAlpha = al*(w.hp > 0 ? 0.95 : 0.4);
          const wi = img('w3_decor_toile_' + (w.k % 3 + 1)); if (ok(wi)){ const d = w.r*2.3; c.drawImage(wi, -d/2, -d/2, d, d); }
          w.dew.forEach(d=>{ const tw = 0.5 + 0.5*Math.sin(t*4 + d.ph); c.fillStyle = 'rgba(255,255,255,' + tw*0.9 + ')'; const x = Math.cos(d.ang)*w.r*d.d, y = Math.sin(d.ang)*w.r*d.d; c.fillRect(x - 1, y - 1, 2 + tw, 2 + tw); });   // rosée qui scintille
          if (w.hp > 0 && G) w.gin.forEach(g=>{ c.save(); c.translate(Math.cos(g.ang)*w.r*g.d, Math.sin(g.ang)*w.r*g.d); c.rotate(Math.sin(t*2 + g.ang)*0.3); c.globalAlpha = al; c.drawImage(G, -9, -9, 18, 18); c.restore(); });   // composants ◆ pris dans la toile
          c.rotate(-w.rot);
          if (w.hp > 0 && ok(SP)){ const sw = 42, sx = Math.cos(w.sp)*8, sy = Math.sin(w.sp*1.3)*6; c.globalAlpha = 1; c.drawImage(SP, sx - sw/2, sy - sw/2, sw, sw*SP.naturalHeight/SP.naturalWidth); }
          c.restore(); }); },
      over(sc, s, c, t){ const p = sc.player;
        if (s.caught && p){ c.strokeStyle = 'rgba(240,232,255,.8)'; c.lineWidth = 1.2;                         // fils collants entre la toile et le vaisseau
          for (let k = 0; k < 4; k++){ const ox = (k - 1.5)*9; c.beginPath(); c.moveTo(p.x + ox, p.y); c.quadraticCurveTo((p.x + s.caught.x)/2 + Math.sin(t*3 + k)*12, (p.y + s.caught.y)/2, s.caught.x + ox*0.5, s.caught.y); c.stroke(); } }
        s.shreds.forEach(q=>{ c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.strokeStyle = 'rgba(240,232,255,' + q.a + ')'; c.lineWidth = 1; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.stroke(); c.restore(); }); },
      end(sc){ sc._w3Slow = 1; },
    },
    froid:{
      init(s, sc, V){ const W = V.x1 - V.x0, H = V.y1 - V.y0;
        Object.assign(s, { W, H, snow:Array.from({ length:80 }, ()=>({ x:rnd(0, W), y:rnd(0, H), v:rnd(30, 90), d:rnd(-25, 10), s:rnd(1, 2.6) })),
          shards:Array.from({ length:10 }, (_, i)=>({ x:i % 2 ? rnd(0, 60) : rnd(W - 60, W), y:rnd(0, H), v:rnd(120, 200), l:rnd(6, 12) })),
          fogs:Array.from({ length:6 }, (_, i)=>({ x:i % 2 ? rnd(-60, 20) : rnd(W - 20, W + 60), y:120 + i*95, vy:rnd(6, 14), s:rnd(0.9, 1.4) })), trail:[], puffs:[], k:0,
          frost:frostTex(W, H), cryst:crystTex(W, H), ice:icicleTex(W) });
        s.ownIce = !sc._ice; if (s.ownIce) sc._ice = { veil:null, slide:evParam(sc, 'froid', 'slide') }; s.skids = []; },      // la glisse de la TEMPETE DE GLACE du jeu (game/loop.js, events/types.js) : même objet qu'elle ({ veil, slide }), sinon les ennemis glissent vers NaN
      step(sc, s, dt, V, live){ const p = sc.player;
        s.k = live ? Math.min(1, s.k + dt/4) : Math.max(0, s.k - dt/1.5);
        s.snow.forEach(f=>{ f.y += f.v*dt; f.x += f.d*dt; if (f.y > s.H){ f.y = 0; f.x = rnd(0, s.W); } });
        s.shards.forEach((f, i)=>{ f.y += f.v*dt; if (f.y > s.H){ f.y = rnd(-40, 0); f.x = i % 2 ? rnd(0, 60) : rnd(s.W - 60, s.W); } });
        s.fogs.forEach(f=>{ f.y += f.vy*dt; if (f.y > s.H + 80) f.y = 40; });
        if (p && p.active && live){ s.trail.push({ x:p.x - 7, y:p.y + 18, a:0.7 }, { x:p.x + 7, y:p.y + 18, a:0.7 }); if (Math.random() < dt*14) s.puffs.push({ x:p.x + rnd(-6, 6), y:p.y + 22, r:3, a:0.55 }); }
        s.trail.forEach(q=> q.a -= dt*0.7); s.trail = s.trail.filter(q=> q.a > 0);
        if (live) sc.enemies.children.iterate(e=>{ if (e && e.active && isFinite(e.x) && Math.abs(e._ivx || 0) > 20 && Math.random() < dt*30) s.skids.push({ x:e.x + rnd(-10, 10), y:e.y + rnd(4, 18), w:clamp((e._ivx || 0)*0.25, -26, 26), a:1 }); });   // les mobs glissent : traces de givre sous eux
        s.skids.forEach(q=> q.a -= dt*0.9); s.skids = s.skids.filter(q=> q.a > 0);
        s.puffs.forEach(q=>{ q.y += 40*dt; q.r += 14*dt; q.a -= dt*0.8; }); s.puffs = s.puffs.filter(q=> q.a > 0);
        return s.k > 0; },
      under(sc, s, c, t, V){ const F = fogTex();
        s.fogs.forEach(f=>{ c.globalAlpha = 0.22*s.k; c.drawImage(F, V.x0 + f.x - 80*f.s, V.y0 + f.y - 70*f.s, 160*f.s, 140*f.s); }); c.globalAlpha = 1;
        s.trail.forEach(q=>{ c.fillStyle = 'rgba(200,240,255,' + q.a*0.55 + ')'; c.fillRect(q.x - 2, q.y, 4, 3); });
        c.lineWidth = 2.5; s.skids.forEach(q=>{ c.strokeStyle = 'rgba(225,248,255,' + q.a*0.9 + ')'; c.beginPath(); c.moveTo(q.x - q.w, q.y); c.lineTo(q.x + q.w, q.y + 2); c.stroke(); }); },
      over(sc, s, c, t, V){ const p = sc.player, k = s.k, x0 = V.x0, y0 = V.y0;
        c.globalAlpha = k; c.drawImage(s.frost, x0, y0, V.x1 - x0, V.y1 - y0); c.drawImage(s.cryst, x0, y0, V.x1 - x0, V.y1 - y0); c.globalAlpha = 1;
        s.puffs.forEach(q=>{ c.fillStyle = 'rgba(235,248,255,' + q.a + ')'; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.fill(); });   // buée des réacteurs
        if (p && p.active && k > 0.05) for (let i = 0; i < 6; i++){ const a = t*1.5 + i, r = 20 + Math.sin(t*3 + i)*4; c.fillStyle = 'rgba(230,248,255,' + 0.8*k + ')'; c.fillRect(p.x + Math.cos(a)*r, p.y + Math.sin(a)*r, 2, 2); }   // givre sur la coque
        c.globalAlpha = k; c.strokeStyle = 'rgba(225,245,255,.8)'; c.lineWidth = 1.5; s.shards.forEach(f=>{ c.beginPath(); c.moveTo(x0 + f.x, y0 + f.y); c.lineTo(x0 + f.x, y0 + f.y + f.l); c.stroke(); });
        c.fillStyle = 'rgba(245,252,255,.9)'; s.snow.forEach(f=> c.fillRect(x0 + f.x, y0 + f.y, f.s, f.s));
        c.drawImage(s.ice, x0, y0, V.x1 - x0, 50); c.globalAlpha = 1; },
      end(sc, s){ if (s.ownIce){ sc._ice = null; sc._iceVx = 0; } },
    },
    puanteur:{
      // un CHEMIN d'air pur traverse la fosse de haut en bas et se décale doucement : dedans, pas de gaz ; dehors, le gaz empoisonne (sans bouclier).
      // Le poison (vie rouge) suit la règle commune du monde 3 : world/w3-layer.js w3PoisonStep.
      init(s, sc, V){ Object.assign(s, { gas:[], specks:[], rip:[], air:[], k:0, lane:(V.x0 + V.x1)/2, tox:toxTex(V.x1 - V.x0, V.y1 - V.y0) }); },
      step(sc, s, dt, V, live){ const p = sc.player, W = V.x1 - V.x0, xs = [70, 200, 330].map(x=> V.x0 + x/400*W);
        s.k = live ? Math.min(1, s.k + dt/1.5) : Math.max(0, s.k - dt/1.5);
        s.t = (s.t || 0) + dt; s.hw = evParam(sc, 'puanteur', 'lane')/2;
        s.lane = V.x0 + W*(0.5 + 0.27*Math.sin(s.t*0.22) + 0.06*Math.sin(s.t*0.61 + 1));          // le chemin se décale doucement (25 px/s au plus)
        const shield = (sc.shield || 0) > 0 || (sc.odShield || 0) > 0 || sc.odActive > 0; s.shield = shield;
        if (live) xs.forEach(ex=>{ if (Math.random() < dt*5) s.gas.push({ x:ex + rnd(-25, 25), y:V.y1 + 20, r:rnd(30, 55), vy:-rnd(45, 75), ph:rnd(0, TAU), a:rnd(0.2, 0.34), rot:rnd(0, TAU) }); });
        if (live && Math.random() < dt*30) s.specks.push({ x:rnd(V.x0, V.x1), y:V.y1, vy:-rnd(30, 90), ph:rnd(0, TAU), a:rnd(0.4, 0.9) });
        if (live && Math.random() < dt*10) s.air.push({ dx:rnd(-1, 1), y:V.y1, vy:-rnd(60, 120), a:rnd(0.5, 1) });       // bulles d'air pur qui montent dans le chemin
        const inLane = p && p.active && Math.abs(p.x - s.lane) < s.hw;
        let inGas = false;
        s.gas.forEach(g=>{ g.y += g.vy*dt; g.ph += dt; g.x += Math.sin(g.ph*1.3)*22*dt; g.r += 6*dt; g.rot += dt*0.4;
          if (p && p.active && !inLane && Math.hypot(g.x - p.x, g.y - p.y) < g.r*0.7 + 24){ inGas = true; if (shield && Math.random() < dt*5) s.rip.push({ ang:Math.atan2(g.y - p.y, g.x - p.x), a:1 }); } });
        if (live && p && p.active && !inLane && s.k > 0.6) inGas = true;          // hors du chemin, toute la fosse est dans le gaz
        s.inGas = inGas;
        if (inGas && live) sc.w3PoisonExpose();
        s.specks.forEach(q=>{ q.y += q.vy*dt; q.ph += dt*3; q.x += Math.sin(q.ph)*12*dt; });
        s.air.forEach(q=>{ q.y += q.vy*dt; q.a -= dt*0.25; });
        s.gas = s.gas.filter(g=> g.y > V.y0 - 90); s.specks = s.specks.filter(q=> q.y > V.y0 - 10); s.air = s.air.filter(q=> q.y > V.y0 && q.a > 0);
        s.rip.forEach(r=> r.a -= dt*2.2); s.rip = s.rip.filter(r=> r.a > 0);
        return s.k > 0 || s.gas.length > 0; },
      under(sc, s, c, t, V){ const W = V.x1 - V.x0, H = V.y1 - V.y0, G = gasTex(), L = s.lane, hw = s.hw || 50;
        c.save(); c.beginPath(); c.rect(V.x0 - 80, V.y0 - 100, L - hw - V.x0 + 80, H + 200); c.rect(L + hw, V.y0 - 100, V.x1 + 80 - L - hw, H + 200); c.clip();   // le gaz s'arrête au bord du chemin
        c.globalAlpha = s.k; c.drawImage(s.tox, V.x0, V.y0, W, H);
        c.fillStyle = 'rgba(90,190,60,' + 0.22*s.k + ')'; c.fillRect(V.x0, V.y0, W, H);                // la fosse entière baigne dans le gaz
        s.gas.forEach(g=>{ c.save(); c.translate(g.x, g.y); c.rotate(g.rot); c.globalAlpha = g.a; c.drawImage(G, -g.r, -g.r*0.8, g.r*2, g.r*1.6); c.restore(); }); c.globalAlpha = 1;
        s.specks.forEach(q=>{ c.fillStyle = 'rgba(170,255,120,' + q.a + ')'; c.fillRect(q.x, q.y, 2, 2); });
        c.restore();
        [70, 200, 330].forEach((ex, k)=>{ const tb = img('w3_decor_tombes_' + (k % 2 + 1)); if (ok(tb)){ const w = 74, h = w*tb.naturalHeight/tb.naturalWidth; c.globalAlpha = 0.9*s.k; c.drawImage(tb, V.x0 + ex/400*W - w/2, V.y1 - h*0.75, w, h); } });   // les tombes de la fosse
        // le chemin d'air pur : bande claire, bords en pointillés, bulles qui montent
        const g = c.createLinearGradient(L - hw, 0, L + hw, 0); g.addColorStop(0, 'rgba(200,245,255,0)'); g.addColorStop(0.5, 'rgba(200,245,255,' + 0.10*s.k + ')'); g.addColorStop(1, 'rgba(200,245,255,0)');
        c.globalAlpha = 1; c.fillStyle = g; c.fillRect(L - hw, V.y0, hw*2, H);
        c.strokeStyle = 'rgba(210,250,255,' + 0.55*s.k + ')'; c.lineWidth = 1.5; c.setLineDash([10, 8]); c.lineDashOffset = -t*30;
        [L - hw, L + hw].forEach(x=>{ c.beginPath(); c.moveTo(x, V.y0); c.lineTo(x, V.y1); c.stroke(); }); c.setLineDash([]);
        s.air.forEach(q=>{ c.strokeStyle = 'rgba(220,250,255,' + q.a*0.8*s.k + ')'; c.lineWidth = 1; c.beginPath(); c.arc(L + q.dx*hw*0.7, q.y, 2.5, 0, TAU); c.stroke(); }); },
      over(sc, s, c, t){ const p = sc.player; if (!p || !p.active || !s.inGas) return;
        if (s.shield){ const g = c.createRadialGradient(p.x, p.y, 20, p.x, p.y, 34); g.addColorStop(0, 'rgba(120,210,255,0)'); g.addColorStop(1, 'rgba(140,225,255,.35)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 34, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(170,235,255,.9)'; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, 34, 0, TAU); c.stroke();
          s.rip.forEach(r=>{ for (let k = -2; k <= 2; k++){ const a = r.ang + k*0.22, hx = p.x + Math.cos(a)*34, hy = p.y + Math.sin(a)*34; c.strokeStyle = 'rgba(190,245,255,' + r.a*(1 - Math.abs(k)*0.3) + ')'; c.beginPath();
            for (let v = 0; v <= 6; v++){ const va = v/6*TAU, x = hx + Math.cos(va)*5, y = hy + Math.sin(va)*5; v ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } }); }   // l'impact dessine des alvéoles sur le bouclier
      },      // sans bouclier : le halo vert du poison est dessiné par la règle commune (world/w3-layer.js)
    },
    tampons:{
      init(s){ Object.assign(s, { st:[], cd:0.2, ink:[] }); },
      step(sc, s, dt, V, live){ const p = sc.player;
        s.cd -= dt; if (live && s.cd <= 0 && p){ s.cd = evParam(sc, 'tampons', 'every'); const near = Math.random() < 0.6;
          s.st.push({ x:clamp(near ? p.x + rnd(-80, 80) : rnd(V.x0 + 40, V.x1 - 40), V.x0 + 50, V.x1 - 50), y:clamp(near ? p.y + rnd(-110, 40) : rnd(V.y0 + 140, V.y1 - 80), V.y0 + 130, V.y1 - 60), t:0, rot:rnd(-0.25, 0.25) }); }
        s.st.forEach(o=>{ o.t += dt; if (!o.hit && o.t > 0.9){ o.hit = true; sc.cameras.main.shake(150, 0.006); s.ink.push({ x:o.x, y:o.y, rot:o.rot, a:1 });
          try { sfx.boomSmall(); } catch(e){ /* ignore */ }
          if (p && p.active && Math.hypot(p.x - o.x, p.y - o.y) < 62) sc.damagePlayer(evParam(sc, 'tampons', 'damage')); } });       // le tampon fait des dégâts s'il t'écrase
        s.st = s.st.filter(o=> o.t < 1.05); s.ink.forEach(i=> i.a -= dt*0.6); s.ink = s.ink.filter(i=> i.a > 0);
        return s.st.length > 0 || s.ink.length > 0; },
      under(sc, s, c){ const stamp = (x, y, rot, scl, a)=>{ c.save(); c.translate(x, y); c.rotate(rot); c.scale(scl, scl); c.globalAlpha = a; c.strokeStyle = '#ff3b3b'; c.lineWidth = 4; c.strokeRect(-62, -24, 124, 48);
          c.fillStyle = '#ff3b3b'; c.font = "800 26px 'Segoe UI', Roboto, Arial, sans-serif"; c.textAlign = 'center'; c.fillText(W3_TXT.stamp, 0, 9); c.restore(); };
        s.ink.forEach(i=> stamp(i.x, i.y, i.rot, 1, i.a*0.7));
        s.st.forEach(o=>{ if (o.t < 0.9){ const k = o.t/0.9; c.strokeStyle = 'rgba(255,60,60,' + (0.4 + 0.5*k) + ')'; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.arc(o.x, o.y, 56*k + 8, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(255,40,40,' + 0.12*k + ')'; c.fill(); }
          else stamp(o.x, o.y, o.rot, 1 + (1.05 - o.t)*6, 1); }); },
      over(){},
    },
    cortege:{
      init(s){ Object.assign(s, { rows:[], cd:0.2, spark:[] }); },
      step(sc, s, dt, V, live){
        s.cd -= dt; if (live && s.cd <= 0){ s.cd = evParam(sc, 'cortege', 'every'); const n = 7, gap = Math.floor(rnd(0, n - 1)); s.rows.push({ y:V.y0 - 60, gap, n, ph:rnd(0, TAU) }); }
        const W = V.x1 - V.x0;
        s.rows.forEach(r=>{ r.y += 62*dt; r.ph += dt*2.2; const cw = W/r.n;
          sc.playerBullets.children.iterate(b=>{ if (!b || !b.active || Math.abs(b.y - r.y) > 24) return; const i = Math.floor((b.x - V.x0)/cw); if (i !== r.gap && i !== r.gap + 1){ s.spark.push({ x:b.x, y:r.y + 20, a:1 }); b.destroy(); } }); });   // tes tirs ne passent que par la brèche
        s.rows = s.rows.filter(r=> r.y < V.y1 + 80); s.spark.forEach(q=> q.a -= dt*4); s.spark = s.spark.filter(q=> q.a > 0);
        return s.rows.length > 0; },
      under(sc, s, c, t, V){ const W = V.x1 - V.x0, CA = candleTex();
        s.rows.forEach(r=>{ const cw = W/r.n;
          for (let i = 0; i < r.n; i++){ if (i === r.gap || i === r.gap + 1) continue; const x = V.x0 + i*cw + cw/2, y = r.y + Math.sin(r.ph + i*0.9)*3, cf = img('w3_decor_cercueil_' + (i % 3 + 1));   // marche funèbre : les cercueils se balancent
            for (let k = 1; k <= 3; k++){ const cy = y - 26 - k*20; c.globalAlpha = 0.5/k; c.drawImage(CA, x - 9, cy - 9, 18, 18); } c.globalAlpha = 1;   // cierges du cortège qui suit
            if (ok(cf)){ const h = 58, w = h*cf.naturalWidth/cf.naturalHeight; c.drawImage(cf, x - w/2, y - h/2, w, h); }
            c.drawImage(CA, x - 14, y - 40, 28, 28); } }); },
      over(sc, s, c){ s.spark.forEach(q=>{ c.fillStyle = 'rgba(255,220,150,' + q.a + ')'; c.beginPath(); c.arc(q.x, q.y, 3 + (1 - q.a)*5, 0, TAU); c.fill(); }); },
    },
  };
  const VIEW = sc=>{ const vx = sc.visibleXRange(0), vy = sc.visibleYRange(0); return { x0:vx.min, x1:vx.max, y0:vy.min, y1:vy.max }; };

  mixin(GameScene, {
    // départ / fin (data/events.js) ; l'événement continue de se dessiner après sa fin, le temps que ses objets sortent de l'écran
    w3EvStart(kind){
      if (this.w3ev) this.w3EvFinish();
      this.w3on = true; const s = {}, V = VIEW(this); FX[kind].init(s, this, V);
      this.w3ev = { kind, s, t:0, live:true };
    },
    w3EvEnd(kind){ const ev = this.w3ev; if (!ev || ev.kind !== kind) return; ev.live = false; if (kind === 'toile') this._w3Slow = 1; },
    w3EvFinish(){ const ev = this.w3ev; if (!ev) return; const f = FX[ev.kind]; if (f.end) f.end(this, ev.s); this.w3ev = null; this._w3Slow = 1; },
    w3EventStep(dt){
      const ev = this.w3ev; ev.t += dt; ev.V = VIEW(this);
      const busy = FX[ev.kind].step(this, ev.s, dt, ev.V, ev.live && this.running);
      if (!ev.live && !busy) this.w3EvFinish();
    },
    w3EventUnder(c){ const ev = this.w3ev; FX[ev.kind].under(this, ev.s, c, ev.t, ev.V); },
    w3EventOver(c){ const ev = this.w3ev; if (ev) FX[ev.kind].over(this, ev.s, c, ev.t, ev.V); },
  });
})();
