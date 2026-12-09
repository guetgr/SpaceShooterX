"use strict";
// Intro du studio (petit logo animé au lancement d'un jeu, style Supercell) : Sakura entre en scène, « ding dong », une petite voix dit « Sakura »,
// le nom du studio apparaît lettre par lettre. Posée PAR-DESSUS l'écran de chargement du jeu (qui continue dessous), ~3,2 s, puis disparaît.
// Utilisation : studioIntro({ game:'ssx'|'drawing', perso:'A1', anim:'<url du WebP animé an-*.webp>', voice:'<url ou data: du wav>', mute:false })
// Fichier autonome : aucun autre script. Nom du studio PROVISOIRE (STUDIO / SUB).
(function () {
  var STUDIO = 'SAKURA', SUB = 'GAMES';
  var DUR = 3200;                 // durée visible avant le fondu de sortie (ms) ; le fondu dure 0,4 s
  var VOICE_RATE = [1.3, 1.5];    // lecture accélérée : voix plus aiguë, intonation qui monte

  var THEME = {
    drawing: { ink: '#7a3d55', glow: '#ffb3c9', mark: '#e27d9b', stroke: '#6b3348', hint: '#7a6a5e', bg: '#f7f1e3', font: 'Caveat,"Segoe Print","Bradley Hand",cursive', ls: '.04em', shadow: 'none' },
    ssx:     { ink: '#4a2a38', glow: '#ffb02e', mark: '#fff',    stroke: 'transparent', hint: '#7f9488', bg: '#0c0f0c', font: '"Courier New",monospace', ls: '.16em', shadow: '0 0 10px #ffc21a,0 0 26px rgba(255,194,26,.5)' }
  };

  var CSS = [
    '#si{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.5vmin;overflow:hidden;background:var(--bg);touch-action:none;animation:siOut .4s ease-in ' + (DUR / 1000 - 0.4).toFixed(2) + 's forwards}',
    '@keyframes siOut{to{opacity:0;visibility:hidden}}',
    '#si *{box-sizing:border-box;margin:0}',
    '#si.wait,#si.wait *,#si.wait *::before,#si.wait::after{animation-play-state:paused!important}',
    '#si.wait .char,#si.wait .mark,#si.wait .swash{visibility:hidden}',
    '#si .amb{position:absolute;inset:0;overflow:hidden;pointer-events:none}',
    '#si .char,#si .mark,#si .swash{position:relative;z-index:1}',
    '#si .char{width:calc(min(54vmin,340px)*var(--k,1));aspect-ratio:var(--ar,3/4)}',
    '#si[data-game=ssx] .char{filter:drop-shadow(0 0 14px rgba(255,194,26,.3))}',
    '#si .char::before{content:"";position:absolute;inset:-14%;border-radius:50%;background:radial-gradient(circle,var(--glow) 0%,transparent 66%);opacity:0;z-index:-1;animation:siHalo 1.4s ease-out .15s both}',
    '@keyframes siHalo{0%{opacity:0;transform:scale(.5)}35%{opacity:.6}100%{opacity:.28;transform:scale(1.12)}}',
    '#si .img{position:absolute;inset:0;transform-origin:50% 100%;filter:drop-shadow(0 6px 14px rgba(0,0,0,.28))}',
    // Vraie animation : WebP animé 24 i/s (images générées par le modèle vidéo Wan 2.2 sur la couleur de fond de l'intro), jouée une fois
    // arrivée très simple (fondu + petite montée) : AUCUNE déformation de l'image, tout le mouvement vient de la vraie animation
    '#si .img{animation:siIn .35s ease-out both}',
    '@keyframes siIn{from{opacity:0;transform:translateY(5%)}to{opacity:1;transform:none}}',
    '#si .anim{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}',
    '#si .mark{display:flex;flex-direction:column;align-items:center;gap:.5vmin;font-weight:800;text-align:center}',
    '#si .name{display:flex;gap:.06em;font-family:var(--font);letter-spacing:var(--ls);text-shadow:var(--shadow);font-size:min(10vmin,58px);line-height:1;color:var(--mark);-webkit-text-stroke:2px var(--stroke);paint-order:stroke fill}',
    '#si .name span{display:inline-block;animation:siRise .4s cubic-bezier(.2,1.4,.4,1) calc(.8s + var(--i)*.045s) backwards}',
    '@keyframes siRise{from{opacity:0;transform:translateY(20px) scale(.7)}to{opacity:1;transform:none}}',
    '#si .sub{font-family:system-ui,sans-serif;font-size:min(2.8vmin,14px);letter-spacing:.5em;padding-left:.5em;color:var(--hint);font-weight:700;animation:siFade .4s ease-out 1.2s backwards}',
    '@keyframes siFade{from{opacity:0}to{opacity:1}}',
    '#si .swash{width:min(40vmin,240px);height:12px;overflow:visible}',
    '#si .swash path{fill:none;stroke:var(--mark);stroke-width:4;stroke-linecap:round;stroke-dasharray:300;animation:siDraw .45s ease-out 1.2s backwards}',
    '@keyframes siDraw{from{stroke-dashoffset:300}to{stroke-dashoffset:0}}',
    '#si[data-game=ssx] .swash{display:none}',
    // décor : pétales (Drawing), engrenages et lignes de balayage (SSX)
    '#si .pt{position:absolute;top:-6%;left:var(--x);width:var(--s);height:calc(var(--s)*1.3);background:radial-gradient(circle at 30% 30%,#fff4f8 0%,#f7a8c2 70%,#e27d9b 100%);border-radius:70% 0 70% 0;opacity:0;animation:siFall var(--d) linear var(--dl) forwards}',
    '@keyframes siFall{0%{opacity:0;transform:translate(0,0) rotate(0)}12%{opacity:.95}100%{opacity:.8;transform:translate(var(--dx),112vh) rotate(var(--r))}}',
    '#si .gb{position:absolute;opacity:0}',
    '#si .gb svg{width:100%;height:100%;display:block}',
    '#si .g1{left:-9%;top:-12%;width:44vmin;height:44vmin;animation:siGbIn .6s ease-out .1s forwards,siSpin 16s linear infinite}',
    '#si .g2{right:-11%;bottom:-16%;width:54vmin;height:54vmin;animation:siGbIn .6s ease-out .2s forwards,siSpinR 20s linear infinite}',
    '@keyframes siGbIn{to{opacity:.3}}',
    '@keyframes siSpin{to{transform:rotate(360deg)}}',
    '@keyframes siSpinR{to{transform:rotate(-360deg)}}',
    '#si[data-game=ssx]::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(255,255,255,.035) 0,rgba(255,255,255,.035) 1px,transparent 1px,transparent 4px)}',
    // étincelles
    '#si .spk{position:absolute;width:7vmin;max-width:42px;height:7vmin;max-height:42px;margin:-3.5vmin 0 0 -3.5vmin;pointer-events:none;animation:siSpk .55s ease-out forwards;filter:drop-shadow(0 0 6px #fff)}',
    '@keyframes siSpk{0%{transform:scale(0) rotate(0)}45%{transform:scale(1.25) rotate(60deg)}100%{transform:scale(0) rotate(120deg)}}',
    '#si .sp{position:absolute;width:6px;height:6px;border-radius:50%;background:#ffb02e;box-shadow:0 0 8px #ff7a2b;pointer-events:none;animation:siSp .45s ease-out forwards}',
    '@keyframes siSp{from{transform:translate(0,0) scale(1);opacity:1}to{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}'
  ].join('');

  function gearSvg(teeth, rOut, rIn, fill, stroke) {
    var pts = [], n = teeth * 4;
    for (var i = 0; i < n; i++) { var a = (i / n) * Math.PI * 2, r = (i % 4 < 2) ? rOut : rIn; pts.push((50 + Math.cos(a) * r).toFixed(1) + ',' + (50 + Math.sin(a) * r).toFixed(1)); }
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="' + pts.join(' ') + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.4" stroke-linejoin="round"/><circle cx="50" cy="50" r="' + (rIn * .42).toFixed(1) + '" fill="#0b0e0d" stroke="' + stroke + '" stroke-width="2"/></svg>';
  }

  // ---------- sons : cloches synthétisées + la petite voix (échec silencieux si le navigateur refuse le son) ----------
  function sound(voiceUrl) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    var ac, master;
    try { ac = new AC(); master = ac.createGain(); master.gain.value = .6; master.connect(ac.destination); } catch (e) { return; }
    function bell(t, f, v, dur) {
      [[1, 1], [2.76, .45], [5.4, .2], [8.93, .1]].forEach(function (p) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * p[0];
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * p[1], t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur / Math.pow(p[0], .35));
        o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .1);
      });
    }
    function voiceNow(b, t) {
      var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6800; lp.Q.value = .5; lp.connect(master);
      var n = Math.round(ac.sampleRate * .22), room = ac.createBuffer(2, n, ac.sampleRate);
      for (var c = 0; c < 2; c++) { var d = room.getChannelData(c); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
      var rv = ac.createConvolver(); rv.buffer = room; var rvG = ac.createGain(); rvG.gain.value = .16; lp.connect(rv); rv.connect(rvG); rvG.connect(master);
      var dry = ac.createGain(); dry.gain.value = .95; dry.connect(lp);
      var wet = ac.createGain(); wet.gain.value = .28; var dl = ac.createDelay(.05); dl.delayTime.value = .011; dl.connect(wet); wet.connect(lp);
      var lfo = ac.createOscillator(), lfoG = ac.createGain(); lfo.frequency.value = 5.5; lfoG.gain.value = 12; lfo.connect(lfoG);
      [[0, dry], [9, dl]].forEach(function (p) {
        var s = ac.createBufferSource(); s.buffer = b; s.detune.value = p[0]; lfoG.connect(s.detune);
        s.playbackRate.setValueAtTime(VOICE_RATE[0], t); s.playbackRate.linearRampToValueAtTime(VOICE_RATE[1], t + b.duration / VOICE_RATE[0]);
        s.connect(p[1]); s.start(t);
      });
      lfo.start(t); lfo.stop(t + b.duration / VOICE_RATE[0] + .1);
    }
    if (ac.state === 'suspended') ac.resume().catch(function () {});
    var t = ac.currentTime + .05;
    bell(t + .2, 1318.5, .32, 1.0);      // ding
    bell(t + .52, 1046.5, .34, 1.3);     // dong
    if (voiceUrl) {
      fetch(voiceUrl).then(function (r) { return r.arrayBuffer(); })
        .then(function (buf) { return new Promise(function (ok, ko) { ac.decodeAudioData(buf, ok, ko); }); })
        .then(function (b) { var tt = t + .8, now = ac.currentTime; if (tt > now - .15) voiceNow(b, Math.max(tt, now + .02)); })   // trop en retard : on ne la dit pas
        .catch(function () { /* pas de voix */ });
    }
    setTimeout(function () { try { ac.close(); } catch (e) {} }, DUR + 3500);
  }

  window.studioIntro = function (o) {
    o = o || {};
    if (document.getElementById('si')) return;
    var game = THEME[o.game] ? o.game : 'drawing', th = THEME[game], perso = o.perso === 'A2' ? 'A2' : 'A1';
    var st = document.createElement('style'); st.id = 'si-css'; st.textContent = CSS + [
      '#si[id] .char{width:min(72vmin,470px)!important;aspect-ratio:960/928!important;filter:none!important}',
      '#si[id] .char::before{display:none!important}',
      '#si[id] .img{filter:none!important}',
      '#si[id]::after{z-index:3}',
      '#si[id] .anim{-webkit-mask-image:linear-gradient(to right,transparent,#000 2%,#000 98%,transparent),linear-gradient(to bottom,transparent,#000 2%,#000 92%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent,#000 2%,#000 98%,transparent),linear-gradient(to bottom,transparent,#000 2%,#000 92%,transparent);mask-composite:intersect}'
    ].join(''); document.head.appendChild(st);
    var el = document.createElement('div'); el.id = 'si'; el.setAttribute('aria-hidden', 'true');
    el.dataset.game = game; el.dataset.perso = perso;
    el.style.cssText = '--bg:' + th.bg + ';--ink:' + th.ink + ';--glow:' + th.glow + ';--mark:' + th.mark + ';--stroke:' + th.stroke + ';--hint:' + th.hint + ';--font:' + th.font + ';--ls:' + th.ls + ';--shadow:' + th.shadow;
    var amb = '';
    if (game === 'drawing') {
      for (var i = 0; i < 18; i++) {
        amb += '<i class="pt" style="--x:' + (Math.random() * 100).toFixed(0) + '%;--s:' + (1.6 + Math.random() * 1.8).toFixed(1) + 'vmin;--d:' + (1.5 + Math.random() * 1.2).toFixed(1) + 's;--dl:' + (Math.random() * .7).toFixed(2) + 's;--dx:' + (-8 + Math.random() * 16).toFixed(0) + 'vw;--r:' + (180 + Math.random() * 360).toFixed(0) + 'deg"></i>';
      }
    } else {
      amb = '<div class="gb g1">' + gearSvg(12, 46, 38, '#3a2a14', '#ffb02e') + '</div><div class="gb g2">' + gearSvg(16, 46, 39, '#2a2418', '#ff7a2b') + '</div>';
    }
    el.innerHTML = '<div class="amb">' + amb + '</div>' +
      '<div class="char"><div class="img"><img class="anim" alt=""></div></div>' +
      '<div class="mark"><div class="name">' + STUDIO.split('').map(function (c, i) { return '<span style="--i:' + i + '">' + c + '</span>'; }).join('') + '</div><div class="sub">' + SUB + '</div></div>' +
      '<svg class="swash" viewBox="0 0 260 14" preserveAspectRatio="none"><path d="M4 8 Q40 -2 80 8 T160 8 T256 6"/></svg>';
    var chr = el.querySelector('.char');
    function spark(x, y) {
      var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '-12 -12 24 24'); s.setAttribute('class', 'spk'); s.style.left = x + '%'; s.style.top = y + '%';
      s.innerHTML = '<path d="M0 -11 L2.6 -2.6 L11 0 L2.6 2.6 L0 11 L-2.6 2.6 L-11 0 L-2.6 -2.6Z" fill="#fff" stroke="#ffb7cc" stroke-width="1"/>';
      chr.appendChild(s); setTimeout(function () { s.remove(); }, 650);
    }
    function sparks(x, y, n) {
      for (var i = 0; i < n; i++) {
        var e = document.createElement('i'); e.className = 'sp'; e.style.left = x + '%'; e.style.top = y + '%';
        var a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 36; e.style.setProperty('--dx', Math.cos(a) * r + 'px'); e.style.setProperty('--dy', Math.sin(a) * r - 8 + 'px');
        chr.appendChild(e); setTimeout(function (n) { n.remove(); }.bind(null, e), 550);
      }
    }
    // le fond de l'intro couvre l'écran tout de suite (animations en pause) ; tout démarre quand l'image animée est lue
    el.className = 'wait';
    function start() {
      el.className = '';
      if (typeof o.onStart === 'function') o.onStart();   // le jeu peut commencer ses téléchargements
      if (im.naturalWidth > 0) { var ar = im.naturalWidth / im.naturalHeight; el.style.setProperty('--ar', ar.toFixed(4)); el.style.setProperty('--k', (ar / 0.75).toFixed(4)); }   // animation plus large que 3/4 : le cadre s'adapte
      el.querySelector('.anim').src = o.anim;                          // l'animation démarre ici, à la première image
      if (!o.mute) sound(o.voice);
      setTimeout(function () { spark(78, 28); }, 250); setTimeout(function () { spark(24, 40); }, 560);   // aux deux sons
      if (game === 'ssx') { setTimeout(function () { sparks(102, 80, 9); }, 1080); setTimeout(function () { sparks(102, 80, 9); }, 1500); }
      setTimeout(function () { el.remove(); st.remove(); if (typeof o.onEnd === 'function') o.onEnd(); }, DUR + 150);
    }
    // l'image animée est lue avant de partir (sinon le perso apparaîtrait en retard) ; attente maximale : o.wait (1,5 s par défaut)
    var go = false, run = function () { if (!go) { go = true; start(); } };
    (function put() { if (document.body) document.body.appendChild(el); else setTimeout(put, 10); })();
    var im = new Image(); im.onload = im.onerror = run; im.src = o.anim;
    setTimeout(run, o.wait || 1500);
  };
})();

