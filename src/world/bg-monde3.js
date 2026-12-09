"use strict";
// Méthodes de GameScene — fonds du MONDE 3, LE CIMETIERE DES CONTRATS (même mécanique que world/bg-monde.js : conteneurs derrière / devant les étoiles, `w.update` à chaque image).
// Reprise de la planche « fonds du monde 3 » validée par Bio : deux bandes de décor (118 px) sur les bords, le combat au milieu ; les grands décors de l'usine défilent à moitié hors de l'écran,
// assombris (luminosité 0,62) ; au loin, tombes / toiles / cercueils plus sombres (0,4) et plus lents ; un effet propre à chaque niveau.
// 'registre' (REGISTRE DES DEPARTS : tableaux des départs, classeurs, vieilles toiles, poussière) · 'archives' (ARCHIVES SCELLEES : caveaux givrés, classeurs, neige fine, givre sur les bords)
// · 'fosse' (FOSSE COMMUNE : épaves, tombes ; la flaque de pourriture du fond est dans world/w3-layer.js, elle empoisonne) · 'audit' (AUDIT DE FIN DE VIE : arches de scanners, tableaux, rayon de scan sur les bords)
// · 'cortege' (CORTEGE FUNEBRE : arches funéraires, cercueils, lueurs de cierges) · 'mausolee' (combat de La Faucheuse : mausolées, cimetière, brume violette).
const WBG3_TOMBS = ['w3_decor_tombes_1', 'w3_decor_tombes_2'];
const WBG3 = {
  registre:{ bg:['#0b0918', '#1d1338'], near:['w3_bg_tableau_1', 'w3_bg_tableau_2', 'w3_bg_classeurs_1', 'w3_bg_classeurs_2'], far:['w3_decor_toile_1', 'w3_decor_toile_3', ...WBG3_TOMBS], fx:'dust' },
  archives:{ bg:['#060c18', '#13253c'], near:['w3_bg_caveau_1', 'w3_bg_classeurs_1', 'w3_bg_classeurs_2'], far:WBG3_TOMBS, fx:'snow' },
  fosse:   { bg:['#08080a', '#15140f'], near:['w3_bg_epaves_1', 'w3_bg_epaves_2', 'w3_decor_tombes_1', 'w3_decor_tombes_2'], far:WBG3_TOMBS, fx:'rot' },        // la vase et ses spores sont dessinées par world/w3-layer.js (contact = poison)
  audit:   { bg:['#0d0718', '#25123c'], near:['w3_bg_scanner_1', 'w3_bg_scanner_2', 'w3_bg_tableau_1'], far:WBG3_TOMBS, fx:'scan' },
  cortege: { bg:['#0b0611', '#22132f'], near:['w3_bg_arche_1', 'w3_bg_arche_2', 'w3_decor_cercueil_1', 'w3_decor_cercueil_2', 'w3_decor_cercueil_3'], far:WBG3_TOMBS, fx:'candles' },
  mausolee:{ bg:['#040207', '#1a0a1d'], near:['w3_bg_mausolee_1', 'w3_bg_mausolee_2'], far:[...WBG3_TOMBS, 'w3_decor_cercueil_1', 'w3_decor_cercueil_3'], fx:'mist' },
};
const WBG3_SIDE = 118;     // largeur des bandes de décor ; entre les deux, le combat

mixin(GameScene, {
  // décor assombri une fois (texture canvas par image, largeur et luminosité) : le décor reste derrière le combat
  wbg3Shade(name, w, k){
    const key = name + '_s' + w + '_' + Math.round(k*100); if (this.textures.exists(key)) return key;
    if (!this.textures.exists(name)) return null;
    const im = this.textures.get(name).getSourceImage(), h = Math.max(1, Math.round(w*im.height/im.width)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    if ('filter' in g){ g.filter = 'brightness(' + k + ') saturate(.75)'; g.drawImage(im, 0, 0, w, h); }
    else { g.drawImage(im, 0, 0, w, h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,' + (1 - k) + ')'; g.fillRect(0, 0, w, h); }
    this.textures.addCanvas(key, c); return key;
  },
  wbg3Tex(key, w, h, paint){ if (!this.textures.exists(key)){ const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); this.textures.addCanvas(key, c); } return key; },
  wbg3Build(w, L){
    const W = GAME_W, H = GAME_H, S = WBG3_SIDE, rnd = (a, b)=> a + Math.random()*(b - a), pick = a=> a[Math.floor(Math.random()*a.length)], P = (x, y)=> [x - W/2, y - H/2];
    w.back.add(this.wbgGradient('wbg3Grad_' + L.bg.join(''), L.bg[0], L.bg[1]));
    // au loin : tombes / toiles / cercueils, sombres et lents
    const far = Array.from({ length:11 }, (_, i)=>{ const o = { x:i % 2 ? rnd(W - S + 10, W - 10) : rnd(10, S - 10), y:rnd(-60, H), w:Math.round(rnd(46, 70)), n:pick(L.far), r:rnd(-0.4, 0.4) };
      o.im = this.add.image(0, 0, '__DEFAULT').setAlpha(0.55).setRotation(o.r); w.front.add(o.im); this.wbg3Far(o); return o; });
    // brume violette derrière les grands décors
    const fogv = L.fx === 'mist' ? this.wbg3Tex('wbg3FogV', 128, 128, (g)=>{ const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(150,90,220,.55)'); r.addColorStop(1, 'rgba(150,90,220,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }) : null;
    const nfx = L.fx === 'snow' ? 60 : L.fx === 'dust' ? 30 : L.fx === 'candles' ? 10 : L.fx === 'mist' ? 6 : 14;
    const mkfx = (init, o)=>{ const side = Math.random() < 0.5; return Object.assign(o || {}, { x:side ? rnd(0, S) : rnd(W - S, W), y:init ? rnd(0, H) : -20, v:rnd(14, 40), ph:rnd(0, 6.28), s:rnd(1, 2.4) }); };
    const fx = Array.from({ length:nfx }, ()=> mkfx(true));
    if (fogv) fx.forEach(f=>{ f.im = this.add.image(0, 0, fogv).setAlpha(0.5); w.front.add(f.im); });
    // près : les grands décors de l'usine, à moitié hors de l'écran côté bord
    const mk = (side, y, o)=>{ const n = pick(L.near), big = n.indexOf('w3_bg_') === 0; return Object.assign(o || {}, { side, y, n, w:Math.round(big ? rnd(170, 210) : rnd(96, 120)) }); };
    const near = Array.from({ length:6 }, (_, i)=>{ const o = mk(i % 2, i*150 - 120); o.im = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0.5); w.front.add(o.im); this.wbg3Near(o); return o; });
    // effets fins par-dessus les décors (neige + givre des bords, poussière, spores, cierges, rayon de scan)
    const dots = this.add.graphics(); w.front.add(dots);
    let frost = null; if (L.fx === 'snow'){ frost = this.add.image(0, 0, this.wbg3Tex('wbg3Froste', W, H, (g)=>{ const r = g.createRadialGradient(W/2, H/2, H*0.36, W/2, H/2, H*0.7); r.addColorStop(0, 'rgba(200,235,255,0)'); r.addColorStop(1, 'rgba(210,240,255,.28)'); g.fillStyle = r; g.fillRect(0, 0, W, H); })); w.front.add(frost); }
    const glowK = L.fx === 'candles' ? this.wbg3Tex('wbg3Candle', 64, 64, (g)=>{ const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,230,170,.9)'); r.addColorStop(0.3, 'rgba(255,160,70,.45)'); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }) : null;
    if (glowK) fx.forEach(f=>{ f.im = this.add.image(0, 0, glowK).setDisplaySize(32, 32); w.front.add(f.im); });
    let t = 0;
    w.update = (dt, boost)=>{
      t += dt; const sp = 42*boost;
      far.forEach(f=>{ f.y += 16*boost*dt; if (f.y > H + 60){ f.y = -70; f.n = pick(L.far); this.wbg3Far(f); } f.im.setPosition(...P(f.x, f.y)); });
      near.forEach(o=>{ o.y += sp*dt; if (o.y > H + 160){ mk(o.side, Math.min(...near.map(q=> q.y)) - rnd(120, 170), o); this.wbg3Near(o); }
        const iw = o.iw || 1, vis = Math.min(S + 10, iw*0.68), x = o.side ? W - vis : vis - iw; o.im.setPosition(...P(x, o.y)); });
      fx.forEach(f=>{ f.y += f.v*boost*dt; f.ph += dt; if (f.y > H + 20) mkfx(false, f); });
      dots.clear();
      if (L.fx === 'mist') fx.forEach(f=>{ const s = 150 + Math.sin(f.ph)*20; f.im.setPosition(...P(f.x, f.y)).setDisplaySize(s, s); });
      if (L.fx === 'snow') fx.forEach(f=>{ dots.fillStyle(0xf0faff, 0.85); dots.fillRect(f.x + Math.sin(f.ph)*6 - W/2, f.y - H/2, f.s, f.s); });
      if (L.fx === 'dust') fx.forEach(f=>{ dots.fillStyle(0xd2beff, 0.25 + 0.2*Math.sin(f.ph*2)); dots.fillRect(f.x + Math.sin(f.ph)*10 - W/2, f.y - H/2, 1.5, 1.5); });
      if (L.fx === 'candles') fx.forEach(f=>{ f.im.setPosition(...P(f.x, f.y)).setAlpha(0.55 + 0.3*Math.sin(f.ph*7)); });
      if (L.fx === 'scan'){ const y = (t*160) % (H + 200) - 100 - H/2; dots.fillStyle(0xbe78ff, 0.35); dots.fillRect(-W/2, y, S, 2); dots.fillRect(W/2 - S, y, S, 2);
        dots.fillStyle(0xbe78ff, 0.08); dots.fillRect(-W/2, y - 30, S, 30); dots.fillRect(W/2 - S, y - 30, S, 30); }
    };
  },
  wbg3Far(o){ const k = this.wbg3Shade(o.n, o.w, 0.4); if (k) o.im.setTexture(k); o.im.setVisible(!!k); },
  wbg3Near(o){ const k = this.wbg3Shade(o.n, o.w, 0.62); if (k){ o.im.setTexture(k); o.iw = this.textures.get(k).getSourceImage().width; } o.im.setVisible(!!k); },
  wbgBuild_registre(w){ this.wbg3Build(w, WBG3.registre); },
  wbgBuild_archives(w){ this.wbg3Build(w, WBG3.archives); },
  wbgBuild_fosse(w){ this.wbg3Build(w, WBG3.fosse); },
  wbgBuild_audit(w){ this.wbg3Build(w, WBG3.audit); },
  wbgBuild_cortege(w){ this.wbg3Build(w, WBG3.cortege); },
  wbgBuild_mausolee(w){ this.wbg3Build(w, WBG3.mausolee); },
});
