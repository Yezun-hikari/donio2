(function () {
  'use strict';

  var CM = 96 / 2.54, TAU = Math.PI * 2;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  var seite = $('#seite');
  var meldung = $('.meldung');

  /* Fester Zufall, damit eine Grube nach dem Drehen des Handys gleich aussieht */
  function wuerfel(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mische(a, b, t) { return a + (b - a) * t; }
  function klasseKurz(el, name, ms) {
    el.classList.remove(name);
    void el.offsetWidth;
    el.classList.add(name);
    clearTimeout(el['_' + name]);
    el['_' + name] = setTimeout(function () { el.classList.remove(name); }, ms);
  }

  /* ---------- Luft: Kruemel und Regen auf einem Canvas ueber der Seite ---------- */
  var luft = $('.luft'), lc = luft.getContext('2d');
  var kruemel = [], tropfen = [], regnet = false, laeuft = false, letzte = 0, lb = 0, lh = 0, ld = 1;

  function luftMass() {
    ld = Math.min(devicePixelRatio || 1, 1.5);
    lb = innerWidth; lh = innerHeight;
    luft.width = lb * ld; luft.height = lh * ld;
    if (regnet) regenAnlegen();
  }
  function regenAnlegen() {
    tropfen = [];
    for (var i = 0, n = Math.min(420, Math.round(lb * lh / 2400)); i < n; i++) {
      tropfen.push({ x: Math.random() * lb * 1.2, y: Math.random() * lh, l: 14 + Math.random() * 26, v: 900 + Math.random() * 700 });
    }
  }
  var farben = { lehm: ['#c79f68', '#a97f4c', '#e0c08c', '#8a6236'], boden: ['#8a6249', '#6a4632', '#a98062', '#4c3022'] };

  function krume(x, y, art, kraft, inEimer) {
    var w = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, v = (160 + Math.random() * 420) * kraft, r = 2.5 + Math.random() * Math.random() * 13;
    var f = farben[art] || farben.boden, form = [];
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * TAU, q = r * (0.6 + Math.random() * 0.6);
      form.push(Math.cos(a) * q, Math.sin(a) * q);
    }
    kruemel.push({
      x: x, y: y + scrollY, vx: Math.cos(w) * v, vy: Math.sin(w) * v, d: Math.random() * 6, vd: (Math.random() - 0.5) * 18,
      t: 0, form: form, farbe: f[Math.random() * f.length | 0], ziel: inEimer, sx: x, sy: y, h: 120 + Math.random() * 120
    });
  }
  var wolken = {};
  function wolke(farbe) {
    if (!wolken[farbe]) {
      var c = document.createElement('canvas'), x;
      c.width = c.height = 64; x = c.getContext('2d');
      var v = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      v.addColorStop(0, farbe); v.addColorStop(0.45, farbe + 'aa'); v.addColorStop(1, farbe + '00');
      x.fillStyle = v; x.fillRect(0, 0, 64, 64);
      wolken[farbe] = c;
    }
    return wolken[farbe];
  }
  function staub(x, y, art, r) {
    kruemel.push({ x: x, y: y + scrollY, vx: (Math.random() - 0.5) * 90, vy: -30 - Math.random() * 50, t: 0, staub: r, farbe: (farben[art] || farben.boden)[0] });
  }
  function luftStart() {
    if (!laeuft) { laeuft = true; letzte = performance.now(); requestAnimationFrame(luftBild); }
  }
  function regenMalen(dt) {
    lc.strokeStyle = 'rgba(205,222,235,.62)';
    lc.lineWidth = 2;
    lc.beginPath();
    tropfen.forEach(function (t) {
      t.y += t.v * dt; t.x -= t.v * dt * 0.16;
      if (t.y > lh) { t.y = -t.l; t.x = Math.random() * lb * 1.2; }
      lc.moveTo(t.x, t.y); lc.lineTo(t.x - t.l * 0.16, t.y + t.l);
    });
    lc.stroke();
  }
  function luftBild(jetzt) {
    var dt = Math.min(0.04, (jetzt - letzte) / 1000);
    letzte = jetzt;
    lc.setTransform(ld, 0, 0, ld, 0, 0);
    lc.clearRect(0, 0, lb, lh);
    var ziel = eimerMitte();
    kruemel = kruemel.filter(function (k) {
      k.t += dt;
      var x, y;
      if (k.staub) {
        if (k.t > 0.9) return false;
        k.x += k.vx * dt; k.y += k.vy * dt;
        var sr = k.staub * (0.8 + k.t * 1.4);
        lc.globalAlpha = 0.6 * (1 - k.t / 0.9);
        lc.drawImage(wolke(k.farbe), k.x - sr, k.y - scrollY - sr, sr * 2, sr * 2);
        lc.globalAlpha = 1;
        return true;
      }
      if (k.ziel) {
        var p = k.t / 0.62;
        if (p >= 1) { if (k.ziel === 2) klasseKurz(eimer, 'plumps', 220); return false; }
        x = mische(k.sx, ziel.x, p);
        y = mische(k.sy, ziel.y, p) - Math.sin(p * Math.PI) * k.h;
      } else {
        k.vy += 1700 * dt; k.x += k.vx * dt; k.y += k.vy * dt;
        x = k.x; y = k.y - scrollY;
        if (y > lh + 30 || k.t > 3) return false;
      }
      k.d += k.vd * dt;
      lc.save(); lc.translate(x, y); lc.rotate(k.d);
      lc.fillStyle = k.farbe; lc.beginPath();
      for (var i = 0; i < k.form.length; i += 2) lc.lineTo(k.form[i], k.form[i + 1]);
      lc.fill(); lc.restore();
      return true;
    });
    if (regnet) regenMalen(dt);
    if (kruemel.length || regnet) requestAnimationFrame(luftBild);
    else { laeuft = false; lc.clearRect(0, 0, lb, lh); }
  }
  function spritzen(x, y, art, n, kraft) {
    if (ruhig.matches) return;
    for (var i = 0; i < n; i++) krume(x, y, art, kraft, 0);
    krume(x, y, art, 1, 2); krume(x, y, art, 1, 1); krume(x, y, art, 1, 1);
    staub(x, y, art, 34);
    luftStart();
  }

  /* ---------- Eimer ---------- */
  var eimer = $('.eimer'), zahl = $('.zahl', eimer), vollSchild = $('.voll', eimer), eimerText = $('.ansage-eimer');
  var VOLL = 25, imEimer = 0, geleert = 0;
  try { geleert = parseInt(localStorage.getItem('donio2-eimer'), 10) || 0; } catch (e) { /* im Sandkasten gesperrt */ }

  function eimerMitte() {
    var r = eimer.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.4 };
  }
  function eimerZeigen() {
    var voll = imEimer >= VOLL;
    zahl.textContent = imEimer;
    eimer.style.setProperty('--voll', Math.min(1, imEimer / VOLL));
    vollSchild.textContent = voll ? 'Eimer voll.' : (geleert && !imEimer ? 'Geleert: ' + geleert : '');
    eimerText.textContent = (voll ? 'Eimer voll. Ausleeren. ' : 'Eimer: ' + imEimer + ' von ' + VOLL + ' Schlägen. ') + 'Geleert: ' + geleert;
  }
  /* Auf dem Handy taucht der Eimer weg, sobald gerade nichts zu graben ist */
  var amLoch = 0, eimerUhr = 0;
  function eimerDa(ms) {
    eimer.classList.add('da');
    clearTimeout(eimerUhr);
    eimerUhr = setTimeout(function () { eimer.classList.toggle('da', amLoch > 0); }, ms);
  }
  function zaehlen() {
    eimerDa(imEimer + 1 >= VOLL ? 5000 : 2200);
    imEimer++;
    eimerZeigen();
    if (imEimer === VOLL) meldung.textContent = 'Eimer voll.';
  }
  eimer.addEventListener('click', function () {
    eimerDa(2600);
    if (imEimer < VOLL) { if (!ruhig.matches) klasseKurz(eimer, 'plumps', 220); return; }
    geleert++;
    try { localStorage.setItem('donio2-eimer', geleert); } catch (e) { /* egal */ }
    if (!ruhig.matches) {
      klasseKurz(eimer, 'kippt', 820);
      var m = eimerMitte();
      setTimeout(function () {
        for (var i = 0; i < 46; i++) { krume(m.x - 50, m.y - 20, 'lehm', 0.5, 0); }
        luftStart();
      }, 260);
    }
    imEimer = 0;
    setTimeout(eimerZeigen, ruhig.matches ? 0 : 300);
  });
  eimer.hidden = false;
  eimerZeigen();

  /* ---------- Spitzhacke ---------- */
  var hacke = $('.hacke'), hackeWeg = 0, maus = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function hackeAn(x, y) {
    var b = hacke.offsetWidth || 190;
    hacke.style.left = (x - b * 0.02) + 'px';
    hacke.style.top = (y - b * 1.125 * 0.26) + 'px';
  }
  function hackeSchlag(x, y) {
    hacke.hidden = false;
    hackeAn(x, y);
    clearTimeout(hackeWeg);
    if (!ruhig.matches) {
      hacke.animate([
        { transform: 'rotate(34deg)' }, { transform: 'rotate(-9deg)', offset: 0.28 },
        { transform: 'rotate(-5deg)', offset: 0.45 }, { transform: 'rotate(17deg)', offset: 0.8 }, { transform: 'rotate(12deg)' }
      ], { duration: 300, easing: 'ease-out', fill: 'forwards' });
    }
    if (!maus) hackeWeg = setTimeout(function () { hacke.hidden = true; }, 750);
  }

  /* ---------- Gruben ---------- */
  var KACHEL = 640, bilder = {};
  function ladeBild(name) {
    if (!bilder[name]) {
      bilder[name] = new Promise(function (ok) {
        var i = new Image();
        i.onload = function () { ok(i); };
        i.onerror = function () { ok(null); };
        i.src = 'assets/img/' + name + '.webp';
      });
    }
    return bilder[name];
  }
  function leinwand(b, h) { var c = document.createElement('canvas'); c.width = b; c.height = h; return c; }
  function zug(ctx, p, f, dx, dy) {
    f = f || 1; dx = dx || 0; dy = dy || 0;
    ctx.beginPath();
    p.punkte.forEach(function (q) { ctx.lineTo(p.x + q[0] * f + dx, p.y + q[1] * f + dy); });
    ctx.closePath();
  }

  function rau(p, f, zack, samen) {
    var z = wuerfel(samen), aus = [];
    p.punkte.forEach(function (a, i) {
      var b = p.punkte[(i + 1) % p.punkte.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 11));
      for (var k = 0; k < n; k++) aus.push([mische(a[0], b[0], k / n) * f + (z() - 0.5) * 2 * zack, mische(a[1], b[1], k / n) * f + (z() - 0.5) * 2 * zack]);
    });
    return { x: p.x, y: p.y, punkte: aus };
  }

  function Grube(el) {
    var ich = this;
    this.el = el;
    this.schicht = el.parentElement;
    this.art = this.schicht.dataset.erde;
    this.ton = this.schicht.dataset.ton;
    this.noetig = +el.dataset.schlaege;
    this.samen = +el.dataset.samen;
    this.treffer = [];
    this.offen = false;
    this.knopf = $('.drauf', el);
    this.inhalt = $('.inhalt', el);
    this.knopf.hidden = false;
    this.c = leinwand(1, 1);
    this.c.setAttribute('aria-hidden', 'true');
    el.insertBefore(this.c, this.knopf);
    this.erde = leinwand(1, 1);

    ladeBild(this.art).then(function (bild) {
      ich.bild = bild;
      new ResizeObserver(function () { ich.aufbauen(); }).observe(el);
    });
    var nah = false;
    function naehe(an) { an = an && !ich.offen; if (an !== nah) { nah = an; amLoch += an ? 1 : -1; eimer.classList.toggle('da', amLoch > 0); } }
    this.fertig = function (leise) { if (nah) { nah = false; amLoch--; eimerDa(leise ? 0 : 2200); } };
    new IntersectionObserver(function (e) { naehe(e[e.length - 1].isIntersecting); }, { rootMargin: '-86% 0px 0px 0px' }).observe(el);
    this.c.addEventListener('click', function (e) {
      if (ich.offen) return;
      e.gezaehlt = true;
      var r = ich.c.getBoundingClientRect();
      ich.schlag((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    this.knopf.addEventListener('click', function () {
      var z = wuerfel(ich.samen * 7 + ich.treffer.length), w = ich.treffer.length * 2.4, q = 0.12 + 0.3 * Math.sqrt(ich.treffer.length / ich.noetig);
      ich.schlag(0.5 + Math.cos(w) * q * 0.95 + z() * 0.04, 0.5 + Math.sin(w) * q * 0.9);
    });
    if (maus) {
      this.c.addEventListener('pointermove', function (e) {
        if (ich.offen || e.pointerType !== 'mouse') return;
        hacke.hidden = false;
        hackeAn(e.clientX, e.clientY);
      });
      this.c.addEventListener('pointerleave', function () { hacke.hidden = true; });
    }
  }

  Grube.prototype.aufbauen = function () {
    var b = this.el.clientWidth, h = this.el.clientHeight;
    if (!b || !h || (b === this.b && h === this.h)) return;
    this.b = b; this.h = h;
    this.d = Math.min(devicePixelRatio || 1, b > 700 ? 1.5 : 2);
    [this.c, this.erde].forEach(function (c) { c.width = Math.round(b * this.d); c.height = Math.round(h * this.d); }, this);
    var ctx = this.erde.getContext('2d');
    ctx.setTransform(this.d, 0, 0, this.d, 0, 0);

    /* gleiche Kachel, gleiche Lage wie der Hintergrund der Schicht: die Kante ist unsichtbar */
    var a = this.el.getBoundingClientRect(), s = this.schicht.getBoundingClientRect();
    var ox = a.left - s.left, oy = a.top - s.top;
    if (this.bild) {
      for (var x = -(((ox % KACHEL) + KACHEL) % KACHEL); x < b; x += KACHEL) {
        for (var y = -(((oy % KACHEL) + KACHEL) % KACHEL); y < h; y += KACHEL) ctx.drawImage(this.bild, x, y, KACHEL, KACHEL);
      }
      ctx.globalCompositeOperation = 'multiply';
    }
    ctx.fillStyle = this.ton;
    ctx.fillRect(0, 0, b, h);
    ctx.globalCompositeOperation = 'source-over';

    /* Oeffnung, die am Ende stehen bleibt */
    var z = wuerfel(this.samen), ph = [z() * 6, z() * 6, z() * 6], n = 90, p = [], kopf = this.schicht.classList.contains('kopf');
    for (var i = 0; i < n; i++) {
      var w = i / n * TAU, c = Math.cos(w), si = Math.sin(w), e = 0.66;
      var k = 0.93 + 0.035 * Math.sin(3 * w + ph[0]) + 0.03 * Math.sin(7 * w + ph[1]) + 0.02 * Math.sin(17 * w + ph[2]) + (z() - 0.5) * 0.045;
      p.push([Math.sign(c) * Math.pow(Math.abs(c), e) * b / 2 * k * (kopf ? 1.02 : 0.97), Math.sign(si) * Math.pow(Math.abs(si), e) * h / 2 * k * 0.97]);
    }
    this.loch = { x: b / 2, y: h / 2, punkte: p };

    if (this.offen) this.stanzen(this.loch, 0.035);
    else {
      this.risse(b / 2, h * 0.5, Math.min(b, h) * 0.12, z, 7);
      this.treffer.forEach(function (t) { this.brocken(t); }, this);
    }
    this.zeigen();
    this.el.classList.add('bereit');
  };

  Grube.prototype.imLoch = function (x, y) {
    var p = this.loch, ctx = this.erde.getContext('2d'), innen;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); zug(ctx, p); innen = ctx.isPointInPath(x, y); ctx.restore();
    return innen;
  };

  Grube.prototype.risse = function (x, y, r, z, n) {
    var ctx = this.erde.getContext('2d');
    ctx.globalCompositeOperation = 'source-atop';
    ctx.lineJoin = 'round';
    for (var i = 0; i < n; i++) {
      var w = i / n * TAU + z() * 0.8, l = r * (0.9 + z() * 1.3), px = x + Math.cos(w) * r * 0.8, py = y + Math.sin(w) * r * 0.8, weg = [[px, py]];
      for (var s = 0; s < 4; s++) { w += (z() - 0.5) * 1.1; px += Math.cos(w) * l / 4; py += Math.sin(w) * l / 4; weg.push([px, py]); }
      [['rgba(255,232,190,.4)', 1.5, 1.6], ['rgba(30,14,5,.85)', 0, 0]].forEach(function (f) {
        for (var q = 1; q < weg.length; q++) {
          ctx.strokeStyle = f[0]; ctx.lineWidth = (5 - q) * 0.85;
          ctx.beginPath(); ctx.moveTo(weg[q - 1][0] + f[1], weg[q - 1][1] + f[2]); ctx.lineTo(weg[q][0] + f[1], weg[q][1] + f[2]); ctx.stroke();
        }
      });
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  /* Bruchkante faerben und Loch ausstanzen */
  Grube.prototype.stanzen = function (p, rand) {
    var ctx = this.erde.getContext('2d'), f = 1 + rand;
    ctx.globalCompositeOperation = 'source-atop';
    ctx.lineJoin = 'round';
    /* aussen lockere, hellere Erde, innen feuchte dunkle Bruchflaeche, jede Lage eigen gezackt */
    var aussen = rau(p, f + rand * 0.85, 5, this.samen + 1), innen = rau(p, f, 4, this.samen + 2);
    ctx.save();
    ctx.shadowColor = 'rgba(20,8,2,.55)'; ctx.shadowBlur = 16 * this.d;
    ctx.fillStyle = 'rgba(255,224,176,.13)'; zug(ctx, aussen, 1, 0, 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(30,12,3,.42)'; zug(ctx, innen, 1, 0, -2); ctx.fill();
    ctx.fillStyle = 'rgba(20,7,1,.4)'; zug(ctx, rau(p, 1 + rand * 0.45, 3, this.samen + 3)); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000'; zug(ctx, p); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  };

  Grube.prototype.brocken = function (t) {
    var z = wuerfel(t.s), r = Math.sqrt(this.b * this.h / this.noetig) * 0.5 * (0.85 + z() * 0.4), n = 11 + (z() * 5 | 0), p = [], dreh = z() * TAU, laeng = 0.78 + z() * 0.2;
    for (var i = 0; i < n; i++) {
      var w = i / n * TAU + z() * 0.25, q = r * (0.68 + z() * 0.5), x = Math.cos(w) * q, y = Math.sin(w) * q * laeng;
      p.push([x * Math.cos(dreh) - y * Math.sin(dreh), x * Math.sin(dreh) + y * Math.cos(dreh)]);
    }
    var px = t.x * this.b, py = t.y * this.h;
    this.risse(px, py, r, z, 5);
    this.stanzen(rau({ x: px, y: py, punkte: p }, 1, 3.5, t.s + 9), 0.14);
  };

  Grube.prototype.zeigen = function (ziel) {
    var ctx = (ziel || this.c).getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!ziel) ctx.clearRect(0, 0, this.c.width, this.c.height);
    ctx.save();
    ctx.shadowColor = 'rgba(8,3,0,.85)'; ctx.shadowBlur = 20 * this.d; ctx.shadowOffsetY = 9 * this.d; ctx.shadowOffsetX = 3 * this.d;
    ctx.drawImage(this.erde, 0, 0);
    ctx.restore();
  };

  /* Trifft jemand ein schon offenes Stueck, geht der Schlag an die naechste feste Stelle */
  Grube.prototype.festeStelle = function (x, y) {
    var r = 0.46 / Math.sqrt(this.noetig), t = this.treffer, bx = x, by = y, best = 1e9;
    x = Math.max(0.12, Math.min(0.88, x)); y = Math.max(0.12, Math.min(0.88, y));
    function frei(a, b) { return !t.some(function (q) { return Math.hypot(q.x - a, q.y - b) < r; }); }
    if (frei(x, y)) return [x, y];
    for (var i = 0; i < 12; i++) for (var j = 0; j < 12; j++) {
      var a = 0.13 + i * 0.067, b = 0.13 + j * 0.067, d = Math.hypot(a - x, b - y);
      if (d < best && frei(a, b)) { best = d; bx = a; by = b; }
    }
    return [bx, by];
  };

  /* daneben: der Schlag sass neben der Grube, dort ist schon eine Delle. Hier bricht trotzdem etwas weg. */
  Grube.prototype.schlag = function (x, y, daneben) {
    if (this.offen) return;
    var p = this.festeStelle(x, y), r = this.c.getBoundingClientRect();
    var sx = r.left + p[0] * r.width, sy = r.top + p[1] * r.height;
    var t = { x: p[0], y: p[1], s: this.samen * 100 + this.treffer.length };
    this.treffer.push(t);
    this.schicht.classList.add('angefangen');
    this.el.classList.add('angehauen');
    if (!daneben) { zaehlen(); hackeSchlag(sx, sy); }
    if (this.treffer.length >= this.noetig) { this.einbrechen(); return; }
    if (!this.b) return; /* Textur laedt noch, aufbauen() holt die Treffer nach */
    this.brocken(t);
    this.zeigen();
    spritzen(sx, sy, this.art, 15, 1);
    if (!ruhig.matches) klasseKurz(this.el, 'zuckt', 120);
  };

  Grube.prototype.einbrechen = function (leise) {
    if (this.offen) return;
    var ich = this, b = this.b, h = this.h, d = this.d, hatteFokus = document.activeElement === this.knopf;
    var sanft = ruhig.matches || leise || !b, teile = [];
    this.offen = true;
    this.fertig(leise);
    this.schicht.classList.add('angefangen');
    if (hatteFokus) this.inhalt.focus({ preventScroll: true });
    if (!leise) meldung.textContent = 'Freigelegt.';
    if (maus) hacke.hidden = true;
    if (!b) { this.el.classList.add('offen', 'gefallen'); return; }

    if (!sanft) {
      /* Rest in Schollen zerlegen, die ins Loch kippen */
      var z = wuerfel(this.samen + 3), keime = [], i, j;
      for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) keime.push([(i + 0.15 + z() * 0.7) / 4 * b, (j + 0.15 + z() * 0.7) / 4 * h]);
      teile = keime.map(function (k) {
        var zelle = [[0, 0], [b, 0], [b, h], [0, h]];
        keime.forEach(function (o) {
          if (o === k) return;
          var mx = (k[0] + o[0]) / 2, my = (k[1] + o[1]) / 2, nx = o[0] - k[0], ny = o[1] - k[1], neu = [];
          zelle.forEach(function (p1, q) {
            var p2 = zelle[(q + 1) % zelle.length], a = (p1[0] - mx) * nx + (p1[1] - my) * ny, c = (p2[0] - mx) * nx + (p2[1] - my) * ny;
            if (a <= 0) neu.push(p1);
            if (a * c < 0) { var s = a / (a - c); neu.push([mische(p1[0], p2[0], s), mische(p1[1], p2[1], s)]); }
          });
          zelle = neu;
        });
        var x0 = Math.min.apply(0, zelle.map(function (p) { return p[0]; })), x1 = Math.max.apply(0, zelle.map(function (p) { return p[0]; }));
        var y0 = Math.min.apply(0, zelle.map(function (p) { return p[1]; })), y1 = Math.max.apply(0, zelle.map(function (p) { return p[1]; }));
        var c = leinwand(Math.max(1, (x1 - x0) * d), Math.max(1, (y1 - y0) * d)), cx = c.getContext('2d');
        cx.setTransform(d, 0, 0, d, -x0 * d, -y0 * d);
        cx.beginPath(); zelle.forEach(function (p) { cx.lineTo(p[0], p[1]); }); cx.clip();
        zug(cx, ich.loch); cx.clip();
        cx.drawImage(ich.erde, 0, 0, b, h);
        return { c: c, b: x1 - x0, h: y1 - y0, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (z() - 0.5) * 2.4, warte: z() * 0.16, vx: (z() - 0.5) * 60 };
      });
    }
    this.stanzen(this.loch, 0.035);
    this.el.classList.add('offen');
    if (sanft) { this.zeigen(); this.el.classList.add('gefallen'); return; }

    var rahmen = leinwand(this.c.width, this.c.height);
    this.zeigen(rahmen);
    klasseKurz(this.schicht, 'bebt', 420);
    var r = this.c.getBoundingClientRect();
    for (var n = 0; n < 70; n++) krume(r.left + (0.1 + Math.random() * 0.8) * r.width, r.top + (0.1 + Math.random() * 0.75) * r.height, this.art, 0.9, 0);
    for (n = 0; n < 12; n++) staub(r.left + Math.random() * r.width, r.top + (0.2 + Math.random() * 0.8) * r.height, this.art, 50 + Math.random() * 60);
    luftStart();
    var start = performance.now(), ctx = this.c.getContext('2d');
    (function bild(jetzt) {
      var t = Math.max(0, (jetzt - start) / 1000);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ich.c.width, ich.c.height);
      teile.forEach(function (k) {
        var q = Math.max(0, t - k.warte), f = Math.max(0, 1 - q * 0.75);
        if (f <= 0) return;
        ctx.setTransform(d * f, 0, 0, d * f, (k.x + k.vx * q) * d, (k.y + 950 * q * q) * d);
        ctx.rotate(k.w * q);
        ctx.globalAlpha = Math.min(1, f * 2.4);
        ctx.drawImage(k.c, -k.b / 2, -k.h / 2, k.b, k.h);
      });
      ctx.globalAlpha = 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(rahmen, 0, 0);
      if (t < 1.1) requestAnimationFrame(bild);
      else { ich.zeigen(); ich.el.classList.add('gefallen'); }
    })(start);
  };

  var gruben = $$('.grube').map(function (el) { return new Grube(el); });
  var alles = $('.alles');
  alles.hidden = false;
  alles.addEventListener('click', function () {
    gruben.forEach(function (g) { g.einbrechen(true); });
    alles.style.visibility = 'hidden';
    meldung.textContent = 'Alles freigelegt.';
  });

  /* Auch sonst gibt die Erde nach: kleine Delle. Neben einer geschlossenen Grube zaehlt der Schlag fuer sie mit. */
  var dellen = [], druck = [0, 0], KEINE_ERDE = 'a,button,img:not(.foto):not(.haufen),.brett,.bretter,.zettel,.formular,.schild,.rechner,.himmel,.klebe,.pfosten,.bretterwand,footer';
  seite.addEventListener('pointerdown', function (e) { druck = [e.clientX, e.clientY]; });
  /* schnelle Klicks sollen keinen Text markieren */
  seite.addEventListener('mousedown', function (e) { if (e.detail > 1 && e.target.closest('[data-erde]') && !e.target.closest('p,h1,h2,li,a,code')) e.preventDefault(); });
  function stelle(e, s) {
    var g = gruben.filter(function (g) { return g.schicht === s; })[0];
    if (!g) return null;
    var r = g.el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    var dx = Math.max(0, -x, x - r.width), dy = Math.max(0, -y, y - r.height);
    return { g: g, x: x, y: y, r: r, weg: Math.hypot(dx, dy) };
  }
  seite.addEventListener('click', function (e) {
    var s = e.target.closest('[data-erde]');
    if (!s || !e.detail || e.target.closest(KEINE_ERDE) || Math.hypot(e.clientX - druck[0], e.clientY - druck[1]) > 12) return;
    var r = s.getBoundingClientRect(), kopf = s.classList.contains('kopf'), o = stelle(e, s);
    if (kopf && e.clientY - r.top < 150) return;
    if (e.gezaehlt || (o && o.g.offen && o.g.loch && o.g.imLoch(o.x, o.y))) return;
    var c = leinwand(184, 160), ctx = c.getContext('2d'), z = Math.random, p = { x: 92, y: 80, punkte: [] };
    for (var i = 0; i < 12; i++) { var w = i / 12 * TAU, q = 34 + z() * 22; p.punkte.push([Math.cos(w) * q, Math.sin(w) * q * 0.78]); }
    ctx.fillStyle = 'rgba(255,226,180,.35)'; zug(ctx, p, 1.03, 1, 5); ctx.fill();
    ctx.fillStyle = 'rgba(26,11,3,.62)'; zug(ctx, p); ctx.fill();
    ctx.fillStyle = 'rgba(12,5,1,.5)'; zug(ctx, p, 0.72, 0, -6); ctx.fill();
    c.className = 'delle';
    c.style.left = (e.clientX - r.left) + 'px'; c.style.top = (e.clientY - r.top) + 'px';
    s.append(c);
    dellen.push(c);
    if (dellen.length > 40) dellen.shift().remove();
    zaehlen();
    hackeSchlag(e.clientX, e.clientY);
    if (maus) hackeWeg = setTimeout(function () { hacke.hidden = true; }, 450);
    spritzen(e.clientX, e.clientY, s.dataset.erde, 9, 0.8);
    if (o && !o.g.offen && (kopf || o.weg < 160)) o.g.schlag(o.x / o.r.width, o.y / o.r.height, true);
  });

  /* ---------- LAN-Kabel ---------- */
  var NS = 'http://www.w3.org/2000/svg', strecken = [], tafel = [], gesamt = 0, gelegt = 0, legt = false;
  var stecker = document.createElementNS(NS, 'svg');
  stecker.setAttribute('class', 'stecker'); stecker.setAttribute('viewBox', '0 0 34 54'); stecker.setAttribute('aria-hidden', 'true');
  stecker.innerHTML = '<path d="M10 0h14l3 14H7Z" fill="#17529f"/><path d="M4 12h26v34H4Z" fill="#e9eef2" stroke="#8d989f" stroke-width="2"/><path d="M8 34v11M12 34v11M16 34v11M20 34v11M24 34v11" stroke="#c99a2c" stroke-width="2.4"/><path d="M11 6h12v18H11Z" fill="#c4ced5" stroke="#8d989f" stroke-width="1.5"/>';
  seite.append(stecker);

  function kabelBauen() {
    stecker.remove();
    var s = seite.getBoundingClientRect(), dick = innerWidth < 800 ? 9 : 13;
    var p = $$('.k').map(function (k) {
      var an = k.dataset.an && $(k.dataset.an), r = (an || k).getBoundingClientRect(), xy = (k.dataset.xy || '0 0').split(' ');
      return { x: r.left - s.left + r.width * xy[0], y: r.top - s.top + r.height * xy[1], vorn: k.dataset.k === 'vorn' };
    }).sort(function (a, b) { return a.y - b.y; });
    strecken.forEach(function (t) { t.svg.remove(); });
    strecken = []; tafel = []; gesamt = 0;
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i], b = p[i + 1], v = p[i - 1] || a, n = p[i + 2] || { x: b.x, y: b.y + 200 };
      var dy = b.y - a.y, k = Math.min(1, 260 / Math.max(60, dy)) * 0.8;
      var ax = (b.x - v.x) * 0.2 * k, bx = (n.x - a.x) * 0.2 * k;
      var hy = Math.max(dy * 0.42, Math.min(80, Math.abs(b.x - a.x) * 0.22));
      var d = 'M' + a.x + ' ' + a.y + 'C' + (a.x + ax) + ' ' + (a.y + hy) + ' ' + (b.x - bx) + ' ' + (b.y - hy) + ' ' + b.x + ' ' + b.y;
      var x0 = Math.min(a.x, b.x) - 60, y0 = a.y - 20, br = Math.abs(a.x - b.x) + 120, ho = dy + 40;
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'kabel ' + (b.vorn ? 'vorn' : 'hinten'));
      svg.setAttribute('viewBox', x0 + ' ' + y0 + ' ' + br + ' ' + ho);
      svg.setAttribute('width', br); svg.setAttribute('height', ho); svg.setAttribute('aria-hidden', 'true');
      svg.style.left = x0 + 'px'; svg.style.top = y0 + 'px'; svg.style.width = br + 'px'; svg.style.height = ho + 'px';
      var wege = [['rgba(10,4,0,.42)', dick, 5, 7], ['#0f3d80', dick, 0, 0], ['#2377de', dick * 0.66, -0.6, -0.4], ['#8dbcf5', dick * 0.16, -dick * 0.16, 0]].map(function (f) {
        var w = document.createElementNS(NS, 'path');
        w.setAttribute('d', d); w.setAttribute('stroke', f[0]); w.setAttribute('stroke-width', f[1]);
        w.setAttribute('transform', 'translate(' + f[2] + ' ' + f[3] + ')');
        svg.append(w);
        return w;
      });
      seite.append(svg);
      var l = wege[1].getTotalLength();
      wege.forEach(function (w) { w.setAttribute('stroke-dasharray', l + 2 + ' ' + (l + 40)); });
      for (var q = 0; q < 12; q++) tafel.push([wege[1].getPointAtLength(l * q / 12).y, gesamt + l * q / 12]);
      strecken.push({ vorn: b.vorn, svg: svg, wege: wege, l: l, ab: gesamt, stand: -1 });
      gesamt += l;
    }
    seite.append(stecker);
    tafel.push([p[p.length - 1].y, gesamt]);
    kabelZiehen(true);
  }
  function kabelZiel() {
    if (ruhig.matches) return gesamt;
    var ende = tafel[tafel.length - 1][0], y = scrollY + innerHeight * 0.64;
    if (y >= ende || scrollY + innerHeight > document.documentElement.scrollHeight - 40) return gesamt;
    for (var i = 1; i < tafel.length; i++) if (tafel[i][0] > y) {
      var a = tafel[i - 1], b = tafel[i];
      return mische(a[1], b[1], Math.max(0, (y - a[0]) / Math.max(1, b[0] - a[0])));
    }
    return gesamt;
  }
  function kabelZiehen(sofort) {
    if (!tafel.length) return;
    var ziel = Math.max(kabelZiel(), 0), diff = ziel - gelegt;
    gelegt = sofort === true || ruhig.matches || Math.abs(diff) < 1 || Math.abs(diff) > 5000 ? ziel : gelegt + diff * 0.16;
    var spitze = null;
    strecken.forEach(function (t) {
      var s = Math.max(0, Math.min(t.l, gelegt - t.ab));
      if (gelegt >= t.ab && gelegt <= t.ab + t.l) spitze = [t, s];
      if (s === t.stand) return;
      t.stand = s;
      t.svg.style.visibility = s ? 'visible' : 'hidden';
      t.wege.forEach(function (w) { w.setAttribute('stroke-dashoffset', t.l - s); });
    });
    if (spitze) {
      var w = spitze[0].wege[1], p = w.getPointAtLength(spitze[1]), v = w.getPointAtLength(Math.max(0, spitze[1] - 12));
      if (spitze[1] < 2) { v = p; p = w.getPointAtLength(14); }
      var ende = gelegt >= gesamt - 1;
      stecker.style.zIndex = spitze[0].vorn ? 6 : 1;
      stecker.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) rotate(' + (ende ? 0 : Math.atan2(p.y - v.y, p.x - v.x) * 180 / Math.PI - 90) + 'deg)';
      document.documentElement.classList.toggle('steckt', ende);
    }
    if (gelegt !== ziel) requestAnimationFrame(kabelZiehen); else legt = false;
  }
  function kabelAnstossen() { if (!legt) { legt = true; requestAnimationFrame(kabelZiehen); } }

  /* ---------- Regen ---------- */
  var wasser = $('.wasser'), pumpe = $('.pumpe'), regenKnopf = $('.regen-an'), pegel = 0, zielPegel = 0, steigt = false, pegelZeit = 0;
  regenKnopf.hidden = false;
  function pegelZeigen() {
    var hoehe = innerHeight * 0.46;
    wasser.style.transform = 'translateY(' + (pegel ? (1 - pegel) * hoehe : hoehe + 40) + 'px)';
    document.documentElement.style.setProperty('--pegel', Math.max(0, pegel * hoehe - 34) + 'px');
    pumpe.style.transform = 'translateY(' + -Math.max(0, pegel * hoehe - 30) + 'px)';
    eimer.style.transform = ruhig.matches ? 'translateY(' + -Math.max(0, pegel * hoehe - 34) + 'px)' : '';
  }
  function pegelBild(jetzt) {
    var dt = Math.min(0.05, (jetzt - pegelZeit) / 1000);
    pegelZeit = jetzt;
    if (zielPegel > pegel) pegel = Math.min(zielPegel, pegel + dt / 14);
    else pegel = Math.max(zielPegel, pegel - dt / 1.3);
    pegelZeigen();
    if (pegel !== zielPegel) requestAnimationFrame(pegelBild);
    else { steigt = false; if (!pegel) { wasser.hidden = true; document.documentElement.classList.remove('schwimmt'); } }
  }
  function regen(an) {
    regnet = an;
    regenKnopf.textContent = an ? 'Regen aus' : 'Regen an';
    regenKnopf.setAttribute('aria-pressed', String(an));
    document.documentElement.classList.toggle('regnet', an);
    if (an) {
      wasser.hidden = false; pumpe.hidden = false;
      document.documentElement.classList.add('schwimmt');
      regenAnlegen();
      zielPegel = 1;
    } else {
      if (document.activeElement === pumpe) regenKnopf.focus({ preventScroll: true });
      pumpe.hidden = true;
      zielPegel = 0;
      meldung.textContent = 'Wasser ist weg.';
    }
    if (ruhig.matches) {
      pegel = zielPegel; pegelZeigen(); wasser.hidden = !an;
      lc.setTransform(ld, 0, 0, ld, 0, 0); lc.clearRect(0, 0, lb, lh);
      if (an) regenMalen(0); else tropfen = [];
      return;
    }
    if (an) { pegel = Math.max(pegel, 0.12); luftStart(); }
    if (!steigt) { steigt = true; pegelZeit = performance.now(); requestAnimationFrame(pegelBild); }
  }
  regenKnopf.addEventListener('click', function () { regen(!regnet); });
  pumpe.addEventListener('click', function () { regen(false); });

  /* ---------- Bauamt ---------- */
  var fragen = $('.fragen'), stempel = $$('.stempel li'), formular = $('.formular'), telefon = $('.b-telefon'), nr = 0;
  fragen.hidden = false;
  fragen.addEventListener('click', function () {
    if (nr >= stempel.length) {
      nr = 0;
      if (!ruhig.matches) klasseKurz(formular, 'weg', 400);
      setTimeout(function () { stempel.forEach(function (li) { li.classList.remove('da', 'neu'); }); }, ruhig.matches ? 0 : 230);
      return;
    }
    if (!ruhig.matches) klasseKurz(telefon, 'klingelt', 400);
    stempel[nr].classList.add('da', 'neu');
    nr++;
  });

  /* ---------- Glocke ---------- */
  var glocke = $('.glocke');
  glocke.disabled = false;
  glocke.addEventListener('click', function () {
    meldung.textContent = 'Glocke ist weg.';
    if (ruhig.matches) { glocke.style.visibility = 'hidden'; return; }
    glocke.classList.add('ab');
  });

  /* ---------- Licht im Bunker ---------- */
  var bunker = $('.bunker'), kegel = $('.kegel'), licht = $('.licht'), schilder = $$('.pfosten li');
  licht.hidden = false;
  licht.addEventListener('click', function () {
    var an = bunker.classList.toggle('hell');
    licht.textContent = an ? 'Licht aus' : 'Licht an';
    licht.setAttribute('aria-pressed', String(an));
  });
  var lampe = null, lampeWartet = false;
  function leuchten() {
    lampeWartet = false;
    var r = kegel.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    var x = lampe ? lampe[0] : innerWidth * 0.5, y = lampe ? lampe[1] : innerHeight * 0.45;
    kegel.style.setProperty('--x', x - r.left + 'px');
    kegel.style.setProperty('--y', y - r.top + 'px');
  }
  function lampeAnstossen() { if (!lampeWartet) { lampeWartet = true; requestAnimationFrame(leuchten); } }
  ['pointermove', 'pointerdown'].forEach(function (n) {
    addEventListener(n, function (e) { if (!e.clientX && !e.clientY) return; lampe = [e.clientX, e.clientY]; lampeAnstossen(); }, { passive: true });
  });
  bunker.addEventListener('focusin', function (e) {
    if (!e.target.matches(':focus-visible')) return;
    var r = e.target.getBoundingClientRect();
    lampe = [r.left + r.width / 2, r.top + r.height / 2];
    lampeAnstossen();
  });

  /* ---------- Bin ich live? ---------- */
  var live = $('.live'), antwort = $('.antwort');
  function deutsch(dauer) {
    var worte = {
      year: ['Jahr', 'Jahren'], month: ['Monat', 'Monaten'], week: ['Woche', 'Wochen'], day: ['Tag', 'Tagen'],
      hour: ['Stunde', 'Stunden'], minute: ['Minute', 'Minuten'], second: ['Sekunde', 'Sekunden']
    }, teile = [];
    dauer.replace(/(\d+)\s+(year|month|week|day|hour|minute|second)s?/g, function (_, n, e) { teile.push(n + ' ' + worte[e][n === '1' ? 0 : 1]); });
    return teile.slice(0, 2).join(' und ');
  }
  function sagen(text, link) {
    antwort.textContent = text + ' ';
    if (!link) return;
    var a = document.createElement('a');
    a.href = 'https://www.twitch.tv/donio2'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = link;
    antwort.append(a);
  }
  antwort.textContent = '';
  live.hidden = false;
  live.addEventListener('click', function () {
    if (live.getAttribute('aria-disabled') === 'true') return;
    live.setAttribute('aria-disabled', 'true');
    sagen('Moment.');
    var stop = new AbortController(), uhr = setTimeout(function () { stop.abort(); }, 8000);
    fetch('https://decapi.me/twitch/uptime/donio2', { signal: stop.signal, referrerPolicy: 'no-referrer' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (t) {
        var seit = deutsch(t);
        if (/offline/i.test(t)) sagen('Nein, gerade offline.');
        else if (seit) sagen('Ja, seit ' + seit + '.', 'Zum Stream');
        else throw new Error('unbekannte Antwort');
      })
      .catch(function () { sagen('Das ließ sich gerade nicht prüfen.', 'Auf Twitch nachsehen'); })
      .finally(function () { clearTimeout(uhr); live.removeAttribute('aria-disabled'); });
  });

  /* ---------- Serveradresse ---------- */
  var kopie = $('[data-copy]'), kopiert = $('.kopiert');
  kopie.hidden = false;
  kopie.addEventListener('click', function () {
    (navigator.clipboard ? navigator.clipboard.writeText(kopie.dataset.copy) : Promise.reject()).then(function () {
      kopiert.textContent = 'Kopiert.';
    }, function () {
      getSelection().selectAllChildren($('#addr'));
      kopiert.textContent = 'Kopieren ging nicht. Die Adresse ist jetzt markiert.';
    });
  });

  /* ---------- Tiefe, Scrollen, Groesse ---------- */
  var tiefe = $('.tiefe'), wartet = false;
  tiefe.hidden = false;
  function beimScrollen() {
    wartet = false;
    tiefe.textContent = 'Du bist ' + Math.round((scrollY + innerHeight) / CM) + ' cm tief.';
    kabelAnstossen();
    if (!maus) lampe = null;
    leuchten();
  }
  addEventListener('scroll', function () { if (!wartet) { wartet = true; requestAnimationFrame(beimScrollen); } }, { passive: true });
  addEventListener('resize', function () { luftMass(); if (regnet && ruhig.matches) regenMalen(0); if (regnet) pegelZeigen(); });
  var alt = '', messen = 0;
  new ResizeObserver(function () {
    var neu = seite.offsetWidth + 'x' + seite.offsetHeight;
    if (neu === alt) return;
    alt = neu;
    clearTimeout(messen);
    messen = setTimeout(kabelBauen, 60);
  }).observe(seite);
  luftMass();
  beimScrollen();
})();
