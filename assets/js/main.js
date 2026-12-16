// Lejátszók betöltése kattintásra (adatvédelem + gyorsabb oldal)
document.addEventListener('click', function (e) {
  var btn = e.target.closest('.embed button');
  if (!btn) return;
  var box = btn.closest('.embed');
  var f = document.createElement('iframe');
  f.src = box.dataset.src;
  f.title = box.dataset.title || 'Lejátszó';
  f.loading = 'lazy';
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.setAttribute('allowfullscreen', '');
  if (box.dataset.height) f.style.height = box.dataset.height + 'px';
  box.innerHTML = '';
  box.appendChild(f);
  box.classList.add('is-loaded');
});

// Lapozható zine: széles képernyőn kinyitható könyv 3D-ben forduló lapokkal (kattintás a jobb/bal lapra, nyilak, húzás);
// telefonon és JS nélkül oldalra húzható sor, az oldalpárok egyben, a gombok egy oldalpárt léptetnek.
(function () {
  var gyok = document.querySelectorAll('[data-lapozo]');
  if (!gyok.length) return;
  var szeles = matchMedia('(min-width: 48rem)');
  var vezerlok = [];
  gyok.forEach(function (root) {
    var szalag = root.querySelector('.lapozo-szalag');
    var elemek = [].slice.call(szalag.querySelectorAll('.lap'));
    // a könyv lapjai: az oldalpár (par) két lap, bal és jobb fele ugyanabból a képből
    var lapok = [];
    elemek.forEach(function (f) { var i = f.querySelector('img');
      if (f.getAttribute('data-fel') === 'par') { lapok.push({ img: i, fel: 'bal' }); lapok.push({ img: i, fel: 'jobb' }); }
      else lapok.push({ img: i, fel: 'egesz' }); });
    var elozo = root.querySelector('.lapozo-elozo'), kov = root.querySelector('.lapozo-kovetkezo'), szam = root.querySelector('.lapozo-szam');
    var N = lapok.length, L = Math.ceil(N / 2), nezet = 0;
    // a könyv: L levél, a j. levél eleje a 2j., hátulja a 2j+1. lap
    var konyv = document.createElement('div'); konyv.className = 'konyv';
    var levelek = [];
    function oldal(lap, hol) {
      var d = document.createElement('div'); d.className = 'oldal ' + hol + ' ' + (lap ? lap.fel : 'ures');
      if (lap) { var k = document.createElement('img'); k.alt = lap.fel === 'jobb' ? '' : lap.img.alt; k.setAttribute('data-src', lap.img.getAttribute('src')); k.decoding = 'async'; d.appendChild(k); }
      return d;
    }
    for (var j = 0; j < L; j++) {
      var lv = document.createElement('div'); lv.className = 'level';
      lv.appendChild(oldal(lapok[2 * j], 'elo')); lv.appendChild(oldal(lapok[2 * j + 1], 'hat'));
      konyv.appendChild(lv); levelek.push(lv);
    }
    root.insertBefore(konyv, szalag.nextSibling);
    function tolt() { for (var j = Math.max(0, nezet - 2); j < Math.min(L, nezet + 3); j++) levelek[j].querySelectorAll('img[data-src]').forEach(function (k) { k.src = k.getAttribute('data-src'); k.removeAttribute('data-src'); }); }
    function rajzol() {
      levelek.forEach(function (lv, j) { lv.classList.toggle('forditva', j < nezet); lv.style.zIndex = j < nezet ? j + 1 : 1000 - j; });
      konyv.classList.toggle('csak-elol', nezet === 0); konyv.classList.toggle('csak-hatul', nezet === L);
      szam.textContent = felirat(nezet);
      elozo.disabled = nezet === 0; kov.disabled = nezet === L; tolt();
    }
    function lapoz(d) {
      var uj = Math.max(0, Math.min(L, nezet + d)); if (uj === nezet) return;
      var lv = levelek[d > 0 ? nezet : uj]; lv.classList.add('forog');
      setTimeout(function () { lv.classList.remove('forog'); rajzol(); }, 950);
      nezet = uj; rajzol(); lv.style.zIndex = '';
    }
    // lapsor (telefon): melyik lap van középen, gombokkal egy lapot léptet
    // lapsor: az i. elem az i. nézet (0 = borító, utolsó = hátlap), így a könyvvel oda-vissza ugyanott áll
    function lapIndex() { var x = szalag.scrollLeft + szalag.clientWidth / 2, best = 0, bd = 1e9;
      elemek.forEach(function (f, i) { var c = f.offsetLeft - szalag.offsetLeft + f.offsetWidth / 2, d = Math.abs(c - x); if (d < bd) { bd = d; best = i; } });
      return best; }
    function felirat(v) { return v === 0 ? '1 / ' + N : v >= L ? N + ' / ' + N : (2 * v) + '–' + (2 * v + 1) + ' / ' + N; }
    function sorSzam() { var i = lapIndex(); szam.textContent = felirat(i); elozo.disabled = i === 0; kov.disabled = i >= elemek.length - 1; }
    function sorUgrik(i, sima) { var f = elemek[Math.max(0, Math.min(elemek.length - 1, i))]; szalag.scrollTo({ left: f.offsetLeft - szalag.offsetLeft - (szalag.clientWidth - f.offsetWidth) / 2, behavior: sima && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); }
    function sorLep(d) { sorUgrik(lapIndex() + d, true); }
    szalag.addEventListener('scroll', function () { if (!szeles.matches) sorSzam(); }, { passive: true });
    elozo.addEventListener('click', function () { szeles.matches ? lapoz(-1) : sorLep(-1); });
    kov.addEventListener('click', function () { szeles.matches ? lapoz(1) : sorLep(1); });
    // könyv: kattintás a jobb/bal felére, húzás, nyilak
    var x0 = null, huzott = false;
    konyv.addEventListener('pointerdown', function (e) { x0 = e.clientX; huzott = false; });
    konyv.addEventListener('pointerup', function (e) { if (x0 === null) return; var dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { huzott = true; lapoz(dx < 0 ? 1 : -1); } });
    konyv.addEventListener('click', function (e) { if (huzott) return; var r = konyv.getBoundingClientRect(); lapoz(e.clientX > r.left + r.width / 2 ? 1 : -1); });
    vezerlok.push({ root: root, lep: function (d) { szeles.matches ? lapoz(d) : sorLep(d); } });
    function mod() {
      root.classList.toggle('konyv-mod', szeles.matches);
      if (szeles.matches) { nezet = Math.min(L, lapIndex()); rajzol(); }
      else { sorUgrik(nezet, false); sorSzam(); }
    }
    (szeles.addEventListener ? szeles.addEventListener('change', mod) : szeles.addListener(mod));
    mod();
  });
  // nyilak: csak egy zine lapoz, a képernyő közepéhez legközelebbi (a Zine oldalon kettő is látszhat egyszerre)
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    var best = null, bd = Infinity;
    vezerlok.forEach(function (v) {
      var r = v.root.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      var d = Math.abs((r.top + r.bottom) / 2 - innerHeight / 2); if (d < bd) { bd = d; best = v; }
    });
    if (!best) return;
    best.lep(e.key === 'ArrowRight' ? 1 : -1); e.preventDefault();
  });
})();

/* Sorokba rendezett galéria (gallery.html, „sorok”): a sormagasságot az alapérték körül (−20% … +15%) úgy választja,
   hogy az utolsó sor a lehető legjobban kitöltődjön. Ha legalább 80%-ig kitöltődik, az utolsó sor is a teljes szélességre nyúlik
   („kitolt”). Szkript nélkül a CSS-elrendezés marad, csak az utolsó sor lehet rövidebb. */
(function () {
  var galeriak = document.querySelectorAll('.gallery.sorok');
  if (!galeriak.length) return;
  function utolsoSor(g) {
    var f = g.querySelectorAll(':scope > figure');
    if (!f.length) return 1;
    var top = f[f.length - 1].offsetTop, w = 0, n = 0;
    for (var i = f.length - 1; i >= 0 && f[i].offsetTop === top; i--) { w += f[i].offsetWidth; n++; }
    return (w + (n - 1) * parseFloat(getComputedStyle(g).columnGap || 0)) / g.clientWidth;
  }
  function igazit(g) {
    g.classList.remove('kitolt');
    g.classList.add('meres');
    g.style.removeProperty('--sor-mag');
    var alap = parseFloat(getComputedStyle(g).getPropertyValue('--sor-mag')) || 0;
    if (!alap) {
      var p = document.createElement('div');
      p.style.cssText = 'position:absolute;visibility:hidden;height:var(--sor-mag)';
      g.appendChild(p); alap = p.offsetHeight; g.removeChild(p);
    }
    if (!alap) { g.classList.remove('meres'); return; }
    var legjobb = alap, legjobbArany = -1;
    for (var k = 0; k <= 35; k++) {
      var m = alap * (0.8 + k * 0.01);
      g.style.setProperty('--sor-mag', m + 'px');
      var a = utolsoSor(g) - Math.abs(m - alap) / alap * 0.2;
      if (a > legjobbArany) { legjobbArany = a; legjobb = m; }
    }
    g.style.setProperty('--sor-mag', legjobb + 'px');
    if (utolsoSor(g) >= 0.8) g.classList.add('kitolt');
    g.classList.remove('meres');
    // a kép alatt álló felirat ne lógjon túl a galéria jobb szélén: ott inkább új sorba törik
    [].forEach.call(g.querySelectorAll(':scope > figure > figcaption'), function (f) {
      f.style.maxWidth = '';
      var hely = g.getBoundingClientRect().right - f.parentNode.getBoundingClientRect().left;
      if (f.offsetWidth > hely) f.style.maxWidth = Math.floor(hely) + 'px';
    });
  }
  function mind() { [].forEach.call(galeriak, igazit); }
  mind();
  var idozito, szel = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === szel) return;
    szel = window.innerWidth;
    clearTimeout(idozito); idozito = setTimeout(mind, 150);
  });
})();

/* Képek nagyban (figure.html, „nagyit” link): kattintásra a kép az egész képernyőn, fehéren, alatta a felirata.
   Nyilakkal (vagy a kép bal/jobb felére kattintva, telefonon húzással) az ugyanabban a galériában lévő előző/következő kép;
   Esc, a ×, vagy a képen kívül kattintva bezárul. */
(function () {
  var linkek = document.querySelectorAll('a.nagyit');
  if (!linkek.length || typeof HTMLDialogElement !== 'function') return;
  var en = document.documentElement.lang === 'en';
  var d = document.createElement('dialog');
  d.className = 'nagykep';
  d.setAttribute('aria-label', en ? 'Image' : 'Kép');
  d.innerHTML = '<button type="button" class="nagykep-zar" aria-label="' + (en ? 'Close' : 'Bezár') + '">×</button>' +
    '<figure><img alt=""><figcaption class="meta"></figcaption></figure>';
  document.body.appendChild(d);
  var kep = d.querySelector('img'), felirat = d.querySelector('figcaption'), sor = [], i = 0;
  function mutat(n) {
    i = (n + sor.length) % sor.length;
    var a = sor[i], k = a.querySelector('img'), fc = a.closest('figure').querySelector('figcaption');
    kep.src = a.href; kep.alt = k ? k.alt : '';
    felirat.innerHTML = fc ? fc.innerHTML : '';
    felirat.hidden = !fc;
  }
  [].forEach.call(linkek, function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      var g = a.closest('.gallery') || document;
      sor = [].slice.call(g.querySelectorAll('a.nagyit'));
      mutat(sor.indexOf(a));
      d.showModal();
    });
  });
  d.addEventListener('close', function () { kep.removeAttribute('src'); [].forEach.call(d.querySelectorAll('.uszo'), function (a) { document.body.appendChild(a); }); });
  d.querySelector('.nagykep-zar').addEventListener('click', function () { d.close(); });
  d.addEventListener('click', function (e) {
    if (e.target === kep) {
      if (sor.length < 2) return;
      var r = kep.getBoundingClientRect();
      mutat(i + (e.clientX < r.left + r.width / 2 ? -1 : 1));
    } else if (!e.target.closest('figcaption')) d.close();
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { mutat(i + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { mutat(i - 1); e.preventDefault(); }
  });
  var x0 = null;
  d.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  d.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50 && sor.length > 1) mutat(i + (dx < 0 ? 1 : -1));
  });
})();

// Kurzor: a lógó kéz kattintható dolog fölé érve átfordul a karmos, mutató kézzé (és vissza), a mutató hegy közben a helyén marad.
// Csak egérrel; csökkentett mozgás beállításnál, vagy ha a kép nem tölt be, a CSS két álló kurzora marad.
(function () {
  var sajat = document.currentScript || document.querySelector('script[data-kez]');
  var src = sajat && sajat.dataset.kez;
  if (!src || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var KOCKAK = 31, IDO = 170; // ennyi képkocka, és ennyi ezredmásodperc egy teljes átfordulásig
  var KATT = 'a[href], button:not(:disabled), .uszo, .kuk-test, summary, label, .konyv .level, .nagykep figure, .nagykep img';
  var kep = new Image();
  kep.onload = function () {
    var gyoker = document.documentElement, kez = document.createElement('div');
    kez.className = 'kez'; kez.hidden = true; kez.setAttribute('aria-hidden', 'true');
    kez.style.backgroundImage = 'url("' + src + '")';
    document.body.appendChild(kez);
    var x = 0, y = 0, allas = 0, cel = 0, fut = 0, honnan = 0, kezdet = 0;
    function rajzol() {
      kez.style.backgroundPositionX = -112 * Math.round(allas * (KOCKAK - 1)) + 'px';
    }
    function lep(most) {
      // azonnal indul, és lágyan érkezik; félúton visszafordulva onnan folytatja, ahol tart
      var t = Math.min(1, Math.max(0, most - kezdet) / (IDO * (0.4 + 0.6 * Math.abs(cel - honnan))));
      allas = honnan + (cel - honnan) * (1 - (1 - t) * (1 - t));
      rajzol();
      fut = t < 1 ? requestAnimationFrame(lep) : 0;
    }
    function elrejt() { kez.hidden = true; gyoker.classList.remove('kezes'); }
    function nez(elem) {
      // szövegmezőben és beágyazott lejátszó fölött a böngésző saját kurzora látszik
      if (!elem || !elem.closest || elem.closest('input, textarea, iframe')) { elrejt(); return; }
      // a megnyitott nagy kép (dialog) minden fölött van: a kéz is oda kerül
      var hova = document.querySelector('dialog[open]') || document.body;
      if (kez.parentNode !== hova) hova.appendChild(kez);
      var k = elem.closest(KATT) && !elem.closest('.nagykep figcaption') ? 1 : 0;
      if (kez.hidden) { allas = cel = k; rajzol(); kez.hidden = false; gyoker.classList.add('kezes'); }
      else if (k !== cel) { cel = k; honnan = allas; kezdet = performance.now(); if (!fut) fut = requestAnimationFrame(lep); }
    }
    function mozog(e) {
      if (e.pointerType !== 'mouse') { elrejt(); return; }
      x = e.clientX; y = e.clientY;
      kez.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      nez(e.target);
    }
    addEventListener('pointermove', mozog, { passive: true });
    addEventListener('pointerover', mozog, { passive: true });
    addEventListener('pointerdown', mozog, { passive: true });
    gyoker.addEventListener('pointerleave', elrejt);
    addEventListener('blur', elrejt);
    // görgetéskor vagy kattintás után más kerülhet az álló egér alá
    function ujra() { if (!kez.hidden) nez(document.elementFromPoint(x, y)); }
    addEventListener('scroll', ujra, { passive: true });
    addEventListener('click', function () { requestAnimationFrame(ujra); });
  };
  // a tartalom után töltődik; addig a CSS álló kurzora látszik
  if (document.readyState === 'complete') kep.src = src; else addEventListener('load', function () { kep.src = src; });
})();

// Beúszó firka: néha egy rajz bemászik a képernyő egyik széléről, kanyarogva átmegy a szemközti oldalig, és kimegy.
// Lentről fölfelé, balról jobbra (és fordítva) tart, de útközben össze-vissza kanyarog. Végig pörög; ha elkapják (rákattintanak), egy időre begyorsul a pörgése.
// Egyszerre egy van; háttérben lévő lapon megáll; csökkentett mozgás beállításnál nem jön.
(function () {
  var tar = document.getElementById('uszok');
  if (!tar || !tar.content || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var ELSO = [6, 14], SZUNET = [10, 20], SEBESSEG = [85, 150], PORGES = 750; // másodperc, másodperc, képpont/másodperc, ezredmásodperc
  var rajzok = [].slice.call(tar.content.querySelectorAll('.uszo:not(.allat)')), allatok = [].slice.call(tar.content.querySelectorAll('.allat')), kukk = tar.content.querySelector('.kukkolo'), utolso = -1, uton = 0, ora = 0;
  function kozott(a, b) { return a + Math.random() * (b - a); }
  // kanyargós út a szemközti oldalig: véletlen pontok, köztük néha egy kis visszafordulás, sima görbével (Catmull–Rom) összekötve
  function utvonal(sz, m, ra) {
    var fugg = Math.random() < 0.5, hossz = fugg ? m : sz, kereszt = fugg ? sz : m, vissza = Math.random() < 0.5;
    var db = Math.max(4, Math.round(hossz / 230)), p = [], i, j, t, ut = [];
    var c = kozott(0.15, 0.85);
    for (i = 0; i <= db; i++) {
      var h = -ra + (hossz + 2 * ra) * i / db;
      if (i > 0 && i < db) {
        h += kozott(-0.75, 0.75) * hossz / db;
        c = Math.min(0.94, Math.max(0.06, c + kozott(0.12, 0.45) * (Math.random() < 0.5 ? -1 : 1)));
      }
      p.push([vissza ? hossz - h : h, c * kereszt]);
    }
    function pont(k) { return p[Math.min(db, Math.max(0, k))]; }
    for (i = 0; i < db; i++) for (j = 0; j < 40; j++) {
      t = j / 40;
      var q = [0, 1].map(function (n) {
        var a = pont(i - 1)[n], b = pont(i)[n], d = pont(i + 1)[n], e = pont(i + 2)[n];
        return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
      });
      ut.push(fugg ? [q[1], q[0]] : q);
    }
    ut.push(fugg ? [p[db][1], p[db][0]] : p[db]);
    var tav = [0];
    for (i = 1; i < ut.length; i++) tav.push(tav[i - 1] + Math.hypot(ut[i][0] - ut[i - 1][0], ut[i][1] - ut[i - 1][1]));
    return { ut: ut, tav: tav, hossz: tav[tav.length - 1] };
  }
  // pixeles állatok a képernyő alján, mindegyik a maga módján; a mozgásuk a valódi állatokéból van:
  // a macska besétál, láthatatlan polcokon ugrál, mosakszik, megfordul, dagaszt, aztán cipónak lefekszik, és ott marad (kattintásra a füle, a farka vagy a fél szeme mozdul), időnként pedig valódi kenyérré válik;
  // a mókus rövid rohamokban szökdel, megdermed, csapkod a farkával, felágaskodik, rágcsál, ás, néha visszafut, olykor a farkát propellerként pörgetve felszáll;
  // a vombat kacsázva cammog, legel, egy karóhoz dörgöli a farát, ülve vakarózik, futtában bukfencezik, átlósan rohangál, hanyatt hempereg, hátat fordítva rázza a farát, vagy összegömbölyödve gurul;
  // a varjú fékezve leszáll, lépked, csipeget, leveleket forgat, meghajolva károg, a csőrét törli, rád néz, szemüvegben olvas, aztán elrepül;
  // a széncinege hullámozva repül, leszáll egy kézzel írt szó tetejére, énekel, fejjel lefelé lóg róla, lent szökdel, magot tör, néha ordít egyet (görgetéskor a szóról felröppen);
  // a boszorkány hullámozva átrepül, szikrákat húz, néha megáll és rád mosolyog, vagy a seprűn állva táncol; a juhász besétál, leül a sarokba, furulyázik, néha iszogat is, aztán kimegy, amerről jött.
  // Egyszerre egy van úton; kattintásra szaltóznak, dupla kattintásra a képernyőn maradnak és ott kóborolnak, újabb duplára hazamennek.
  function allat(nev) {
    var n = -1; if (nev) allatok.forEach(function (a, k) { if (a.dataset.faj === nev) n = k; });
    if (n < 0) {
      // előbb olyan jön, aki még nincs a képernyőn; ha már mind ott van, jöhet a második, harmadik is
      var mas = allatok.filter(function (a, k) { return 'a' + k !== utolso; }), uj = mas.filter(function (a) { return !document.querySelector('body .allat[data-faj=' + a.dataset.faj + ']'); });
      uj = uj.length ? uj : mas; n = allatok.indexOf(uj[Math.floor(Math.random() * uj.length)]);
    }
    utolso = 'a' + n;
    if (allatok[n].dataset.faj === 'cinke') agat(function (ag) { jar(n, nev, ag); }); else jar(n, nev);
  }
  // minden mozgó alak az álló dolgok előtt van: ha egy kép nagyban nyitva van (dialog), az alak is oda kerül
  function elore(e) {
    var hova = document.querySelector('dialog[open]') || document.body;
    if (e.parentNode !== hova) hova.appendChild(e);
  }
  function nemzar(e) { e.stopPropagation(); } // az alakra kattintva a nyitott kép nem záródik be
  // keres egy látható kézzel írt szót, és azon egy pontot, ahol a tinta teteje van: oda lehet leszállni
  function agat(kesz) {
    var sz = document.documentElement.clientWidth;
    var jo = [].filter.call(document.querySelectorAll('.iras .k'), function (b) {
      var r = b.getBoundingClientRect(); return r.width > 40 && r.top > 60 && r.bottom < innerHeight - 40 && r.left > 30 && r.right < sz - 30;
    });
    var b = jo[Math.floor(Math.random() * jo.length)], cim = b && /url\(["']?([^"')]+)/.exec(b.style.getPropertyValue('--m'));
    if (!cim) { kesz(); return; }
    var kep = new Image();
    kep.onerror = function () { kesz(); };
    kep.onload = function () {
      var v = document.createElement('canvas'), W = v.width = kep.naturalWidth, H = v.height = kep.naturalHeight, c = v.getContext('2d');
      c.drawImage(kep, 0, 0);
      var r = b.getBoundingClientRect(), n = r.width / W, fel = Math.max(2, Math.round(4 / n));
      for (var q = 0; q < 14; q++) {
        var kx = Math.floor(kozott(0.08, 0.92) * (W - 2 * fel)), p = c.getImageData(kx, 0, 2 * fel, H).data, y = 3;
        while (y < p.length && p[y] < 110) y += 4;
        y = Math.floor(y / 4 / (2 * fel));
        if (y < H * 0.5) {
          var a = p.length - 1; while (a > 0 && p[a] < 110) a -= 4;
          kesz({ x: r.left + (kx + fel) * n, y: r.top + y * n, alja: r.top + (Math.floor(a / 4 / (2 * fel)) + 1) * n }); return;
        }
      }
      kesz();
    };
    kep.src = cim[1];
  }
  // véletlen sorrend; ha „elso” igaz, az első elem a helyén marad
  function kever(t, elso) {
    for (var c = t.length - 1; c > (elso ? 1 : 0); c--) { var m = Math.floor(kozott(elso ? 1 : 0, c + 1)), x = t[c]; t[c] = t[m]; t[m] = x; }
    return t;
  }
  function jar(n, nev, ag) {
    elindult(); var el = document.importNode(allatok[n], true), faj = el.dataset.faj, kep = el.querySelector('b'), db = +el.style.getPropertyValue('--n');
    document.body.appendChild(el);
    var w = el.offsetWidth, ma = el.offsetHeight, sz = document.documentElement.clientWidth, balra = Math.random() < 0.5;
    // szakaszok: meddig tart (ms), honnan hová (út a bejárattól mérve), milyen magasan, mely kockák váltják egymást hány ms-onként, hány szökkenés
    var sor = [], hely = -w, mag = 0, gurul = false;
    function megy(hova, seb, kockak, valt, szokk, magas) {
      var tav = Math.abs(hova - hely), m2 = magas || 0;
      sor.push({ d: Math.max(60, Math.hypot(tav, m2 - mag) / seb * 1000), a: hely, b: hova, m: mag, n: m2, k: kockak, v: valt, sz: szokk || 0, g: gurul }); hely = hova; mag = m2; return sor[sor.length - 1];
    }
    function all(ms, kockak, valt) { sor.push({ d: ms, a: hely, b: hely, m: mag, n: mag, k: kockak, v: valt || 1000, sz: 0 }); return sor[sor.length - 1]; }
    var J = [0, 1, 2, 3];
    function keretben(x) { return Math.max(4, Math.min(sz - w - 4, x)); }
    // a macska ugrása: lelapul, fölfelé előbb riszálja a farát, aztán ívben átrepül
    function ugrik(hova, magasra) {
      var fel = magasra > mag, k = Math.abs(magasra - mag); all(320, [17]); if (fel) all(kozott(450, 900), [17, 18], 85);
      var u = megy(hova, kozott(380, 450), fel ? [19, 19, 20] : [19, 20, 20], 1, 1, magasra); u.v = u.d / 3 + 1; u.h = fel ? Math.max(30, k * 0.4) : 24; all(150, [17]);
    }
    // Maradó mód (dupla kattintás után): az alak addig kóborol a képernyőn, amíg újabb dupla kattintás útnak nem indítja; a szélekről visszapattan.
    // otthon: miket csinál ilyenkor; fold: hogyan ér földet, ha a levegőben kapták el; haza(merre): hogyan megy ki
    var marad = false, irany = 1, otthon = [], fold = null, haza = null, elozoTett = null;
    function merre() { var t = sz - w; return (irany = hely < t * 0.3 ? 1 : hely > t * 0.7 ? -1 : Math.random() < 0.65 ? irany : -irany); }
    function kint(d) { return d > 0 ? sz + 10 : -w - 10; }
    // vízszintesen megy ekkora utat, a képernyő szélén megfordul
    function setal(tav, seb, kockak, valt, disz) {
      for (var q = 0; tav > 4 && q < 16; q++) {
        if (irany > 0 ? hely >= sz - w - 1 : hely <= 1) irany = -irany;
        var s = Math.min(tav, irany > 0 ? sz - w - hely : hely), r = megy(hely + irany * s, seb, kockak, valt, 0, mag);
        if (disz) disz(r, s); tav -= s;
      }
    }
    // átlósan megy, mind a négy szélről visszapattanva; legalább o.min utat tesz meg, aztán lefelé veszi az irányt (o.lebeg: a levegőben marad)
    function pattog(o) {
      var fx = sz - w, fy = innerHeight - ma - 8 - (o.lebeg ? 24 : 0), al = o.lebeg ? fy * 0.15 : 0, a = kozott(o.szog[0], o.szog[1]) / 57.3, ut = 0;
      var vx = Math.cos(a) * merre(), vy = Math.sin(a) * (mag > fy * kozott(0.3, 0.8) ? -1 : 1);
      for (var q = 0; q < 40; q++) {
        if (ut >= o.min) { if (o.lebeg || mag <= 0) break; vy = -Math.abs(vy); }
        var tx = Math.max(0, ((vx > 0 ? fx : 0) - hely) / vx), ty = Math.max(0, ((vy > 0 ? fy : al) - mag) / vy), t = Math.min(tx, ty), vege = o.lebeg && o.min - ut < t;
        if (vege) t = o.min - ut;
        if (t > 2) { var m0 = mag, r = megy(hely + vx * t, o.seb, o.k, o.v, 0, Math.max(0, mag + vy * t)); if (o.disz) o.disz(r, t, ut, (mag - m0) / (Math.abs(vx) * t)); }
        ut += Math.max(t, 0.5); if (vege) break;
        irany = vx > 0 ? 1 : -1; if (tx <= ty) { vx = -vx; irany = -irany; } if (ty <= tx) vy = -vy;
      }
    }
    if (faj === 'mokus') {
      // kockák: 0 összehúzódik, 1 elrugaszkodik, 2 kinyúlik, 3 mellső lábra érkezik, 4 ül, 5–6 farkcsapás, 7 felágaskodik, 8–9 rágcsál, 10–11 ás, 12–14 propeller
      var repul = nev || Math.random() < 0.6, P = [12, 13, 14, 13], lepes = Math.min(66, sz * 0.14);
      // n szökkenés egy lendületből (negatív: visszafelé); közben kicsit följebb vagy lejjebb kerül, ettől cikázik
      function szokken(n) { megy(hely + n * lepes, kozott(270, 350), [0], 100, Math.abs(n), kozott(0, 26)).ug = kozott(11, 15); }
      function farkcsapas() { all(kozott(120, 400), [4]); all(490, [5, 6, 5, 6, 5, 6, 4], 70); if (Math.random() < 0.5) { all(260, [4]); all(280, [5, 6], 70); } all(kozott(100, 350), [4]); }
      var tettek = [farkcsapas, function () {
        // felágaskodik, és hirtelen hátranéz
        all(90, [4]); all(kozott(500, 1000), [7]); all(kozott(350, 700), [7]).f = -1; all(kozott(250, 500), [7]); all(80, [4]);
      }, function () {
        // rágcsál: gyors harapások, közben meg-megáll
        for (var h = Math.round(kozott(2, 4)); h > 0; h--) { all(kozott(500, 900), [8, 9], 75); all(kozott(150, 380), [8]); } all(200, [4]);
      }, function () {
        // elás valamit: kapar, megpaskolja a földet, körülnéz, nem látta-e valaki
        all(kozott(900, 1300), [10, 11], 70).rog = true; all(220, [10]); all(660, [11, 10], 165); all(140, [4]); all(420, [4]).f = -1; all(280, [5, 6], 70);
      }];
      var propeller = function (min) { pattog({ szog: [25, 60], seb: 210, k: P, v: 45, min: min }); all(110, [0]); all(300, [4]); };
      otthon = tettek.concat([1, 1, 1].map(function () { return function () { merre(); setal(Math.ceil(kozott(1, 8)) * lepes, 310, [0], 100, function (r, s) { r.sz = Math.max(1, Math.round(s / lepes)); r.ug = 13; }); }; }), function () { all(450, [4, 4, 14], 150); all(350, P, 45); propeller(kozott(0.6, 1.6) * sz); });
      fold = function () { if (mag > 50) propeller(0); else megy(hely, 260, [2], 100); };
      haza = function (d) { var cel = kint(d); megy(cel, 310, [0], 100, Math.max(1, Math.round(Math.abs(cel - hely) / lepes))).ug = 13; };
      kever(tettek);
      while (hely < sz) {
        if (repul && hely > sz * 0.12 && hely < sz * 0.6) {
          repul = false;
          var magasra = kozott(0.18, 0.45) * innerHeight;
          all(450, [4, 4, 14], 150); all(350, P, 45);
          megy(hely + kozott(40, 120), 170, P, 45, 0, magasra); all(kozott(300, 800), P, 45);
          megy(hely + kozott(0.12, 0.25) * sz, 210, P, 45, 2, magasra * 0.8); megy(hely + 60, 190, P, 45, 0, 0); all(110, [0]); all(300, [4]);
        } else if (hely > 2.5 * lepes && Math.random() < 0.28) { szokken(-Math.ceil(kozott(0, 2))); all(kozott(90, 320), [4]); }
        szokken(Math.ceil(kozott(0, 4)));
        if (hely > 0 && hely < sz - w) { if (tettek.length && (nev || Math.random() < 0.75)) tettek.pop()(); else all(kozott(80, 420), [4]); }
      }
    } else if (faj === 'boszorkany') {
      var tancol = nev || Math.random() < 0.5;
      mag = innerHeight * kozott(0.35, 0.75);
      var mosolyog = function () { var r = all(kozott(2600, 3800), [2, 2, 2, 2, 3, 3, 2, 2, 3], 200); r.hu = 16; r.all = true; };
      var tancos = function () { var r = all(kozott(6200, 8500), [4, 5, 4, 5, 6, 7, 6, 7, 8, 4, 8, 5, 9, 5, 9, 5, 4, 8, 4, 8, 6, 6], 210); r.hu = 16; r.all = r.zene = true; };
      var kering = function () { pattog({ lebeg: true, szog: [10, 40], seb: 200, k: [0, 1], v: 110, min: kozott(0.5, 1.6) * sz, disz: function (r) { r.hu = 16; } }); };
      otthon = [kering, function () { kering(); }, function () { kering(); mosolyog(); }, tancos, mosolyog];
      haza = function (d) { megy(kint(d), 200, [0, 1], 110, 0, innerHeight * kozott(0.3, 0.8)).hu = 16; };
      for (var z = 1; z <= 4; z++) { megy(z === 4 ? sz + 10 : sz * z / 4, 200, [0, 1], 110, 0, innerHeight * kozott(0.3, 0.8)); sor[sor.length - 1].hu = 16;
        // félúton néha megáll a levegőben, a nézőre néz és mosolyog
        if (z === (tancol ? 1 : 2) && (nev || !tancol && Math.random() < 0.7)) mosolyog();
        // vagy föláll a seprűnyélre, és táncol egyet (4–9: karok, csípő, lábrúgás, pördülés)
        if (z === 2 && tancol) tancos(); }
    } else if (faj === 'juhasz') {
      megy(kozott(14, 40), 38, [0, 1, 2, 3], 190); all(500, [1]); all(350, [4]);
      function furulya(a, b) { all(kozott(a, b), [5, 6, 5, 5, 6, 6], 260).zene = true; }
      otthon = [0, 1].map(function () { return function () { merre(); setal(kozott(60, 320), 38, J, 190); }; }).concat(function () {
        all(500, [1]); all(350, [4]); furulya(4000, 9000);
        if (Math.random() < 0.4) { korty(); all(800, [9, 10, 9, 9], 130); all(500, [4]); all(400, [12]).bil = 5; merre(); setal(kozott(80, 240), 30, [11, 12, 13, 14], 230, function (r) { r.bil = 5; }); } else { all(400, [4]); all(400, [1]); }
      });
      haza = function (d) { all(300, [1]); megy(kint(d), 46, J, 157); };
      // az üveg: 7 fogja, 8 iszik, 9 elégedett, 10 csuklik; 11–14 dülöngélve, kipirulva megy
      var korty = function () { all(500, [7]); all(kozott(1100, 1700), [8]); all(kozott(500, 900), [9]); };
      if (nev || Math.random() < 0.55) {
        // közben még furulyázik
        furulya(5000, 8000); korty(); korty(); all(800, [9, 10, 9, 9], 130); furulya(4000, 7000); korty(); all(1500, [9, 9, 9, 10, 9, 9, 10, 9], 130);
        all(500, [4]); all(700, [12]).bil = 5; var itt = hely;
        megy(itt - w * 0.35, 30, [11, 12, 13, 14], 230).bil = 5; var bot = megy(itt - w * 0.15, 46, [11, 12, 13, 14], 150); bot.bil = 7; bot.f = -1; all(650, [12]).bil = 4;
        megy(-w, 32, [11, 12, 13, 14], 230).bil = 5;
      } else { furulya(16000, 26000); all(400, [4]); all(400, [1]); megy(-w, 38, [0, 1, 2, 3], 190); }
    } else if (faj === 'cinke') {
      // kockák: 0 ül, 1 rád néz, 2 énekel, 3 csipeget, 4–5 szárnycsapás, 6 csukott szárnnyal siklik, 7–8 a lábával lefogott magot kalapálja, 9–10 fejjel lefelé lóg, 11 szárnyrántás, 12 ordít
      function szarny(hova, seb, magasra) { var r = megy(hova, seb, [4, 5, 4, 5, 4, 5, 6, 6, 6], 55, 0, magasra); r.hull = 10; return r; }
      var repked = function (min) { pattog({ szog: [15, 52], seb: 290, k: [4, 5, 4, 5, 4, 5, 6, 6, 6], v: 55, min: min, disz: function (r) { r.hull = 10; } }); all(90, [11]); all(120, [0]); };
      mag = innerHeight * kozott(0.45, 0.85);
      if (ag) {
        szarny((balra ? sz - ag.x : ag.x) - w * 0.57, 290, innerHeight - 6 - ag.y);
        all(260, [0]); all(kozott(500, 900), [1]); all(1700, [2, 2, 0, 2, 2, 0, 0, 0], 105).zene = true;
        all(300, [0]).f = -1; all(400, [1]); all(kozott(900, 1700), [2, 0, 2, 2, 0, 0], 105).zene = true; all(250, [0]);
        if (ag.alja && innerHeight - ag.alja > ma + 20) {
          // átlibben a szó aljára, és fejjel lefelé lógva nézelődik
          megy(hely + 6, 120, [4, 5], 50, 0, innerHeight - ma - 2 - ag.alja); all(kozott(500, 900), [9]); all(kozott(500, 1000), [10]); all(350, [9]).f = -1; all(400, [9]);
        }
        sor.forEach(function (r) { r.ag = true; });
      }
      szarny(Math.min(sz * (sz < 600 ? 0.3 : 0.8), hely + kozott(0.1, 0.25) * sz), 270, 0);
      all(90, [11]); all(120, [0]); all(80, [11]);
      function szokdel(n) { while (n-- > 0) { if (marad) setal(kozott(10, 17), 110, [0], 200, function (r) { r.sz = 1; r.h = 7; }); else megy(hely + kozott(10, 17), 110, [0], 200, 1).h = 7; all(kozott(40, 130), [0]); } }
      var ct = [function () { for (var q = 0; q < 2; q++) { all(kozott(300, 600), [3, 3, 0], 100); all(kozott(90, 260), [0]).f = Math.random() < 0.5 ? -1 : 1; } },
        function () { for (var q = Math.round(kozott(2, 4)); q > 0; q--) { all(kozott(330, 620), [7, 8], 75); all(kozott(160, 380), [7]); } all(200, [0]); }, // lefogja a magot, és sorozatban kalapálja
        function () { all(kozott(160, 300), [0]).f = -1; all(kozott(160, 300), [0]); all(80, [11]); all(kozott(400, 700), [1]); }
      ], uvolt = function () { all(700, [1]); var o = all(2600, [12]); o.ordit = o.raz = 1; all(900, [1]); all(80, [11]); };
      otthon = ct.concat(uvolt, function () { merre(); szokdel(Math.round(kozott(3, 8))); }, function () { repked(kozott(0.4, 1.8) * sz); }, function () { repked(kozott(0.4, 1.8) * sz); }, function () { all(kozott(1500, 2600), [2, 2, 0, 2, 2, 0, 0, 0], 105).zene = true; });
      fold = function () { repked(0); };
      haza = function (d) { all(80, [11]); szarny(kint(d), 330, innerHeight * kozott(0.4, 0.9)); };
      kever(ct.concat(nev || Math.random() < 0.45 ? uvolt : [])).forEach(function (t) { if (hely > sz - w * 2.5) return; szokdel(Math.round(kozott(1, 3))); t(); });
      if (hely < sz - w * 2.5) szokdel(2);
      all(kozott(500, 900), [1]); all(120, [0]); szarny(sz + w, 330, innerHeight * kozott(0.4, 0.9));
    } else if (faj === 'varju') {
      // kockák: 0 áll, 1–4 lépked, 5 csipeget, 6 levelet forgat, 7–8 károg, 9 szárnyrántás, 10–11 repül, 12 fékez, 13–15 rád néz, pislog, félrebillenti a fejét, 16 a csőrét törli, 17–20 szemüvegben olvas
      var le = kozott(0.12, 0.45) * sz;
      mag = innerHeight * kozott(0.45, 0.8);
      function seta(n) { if (marad) setal(n * 22, 50, [1, 2, 3, 4], 110); else megy(hely + n * 22, 50, [1, 2, 3, 4], 110); } // a varjú lépked; csak óvatosan vagy sietve szökken
      function szokell(tav, n, h) { var d = function (r) { r.sz = n; r.h = h; }; if (marad) setal(tav, 95, [0], 200, d); else d(megy(hely + tav, 95, [0], 200)); }
      function rant() { all(110, [9]); all(130, [0]); all(90, [9]); }
      megy(le - 35, 270, [10, 11], 120, 0, 34); megy(le, 130, [12], 100, 0, 0); all(160, [0]); rant(); all(kozott(400, 800), [0]);
      var kt = [function () {
        all(350, [0]); all(320, [0]).sz = 1; sor[sor.length - 1].h = 26; // felugrik, szembefordul, és belenéz a néző szemébe
        all(kozott(1100, 1700), [13]); all(160, [14]); all(kozott(900, 1500), [15]); all(140, [14]); all(500, [13]);
      }, function () { seta(2); for (var q = 0; q < 3; q++) { all(kozott(240, 420), [5, 5, 0], 120); all(kozott(150, 500), [0]); } },
      function () { seta(1); for (var q = 0; q < 2; q++) { all(240, [5]); all(420, [6]); all(180, [5]); } all(400, [0]); all(300, [0]).f = -1; },
      function () { all(300, [0]); for (var q = Math.round(kozott(2, 4)); q > 0; q--) { all(190, [8]); all(330, [7]); all(130, [8]); } all(350, [0]); }, // károg: minden kiáltásnál meghajol, a farka legyez
      function () { all(780, [16, 5, 16, 16], 130); all(300, [0]); rant(); },
      function () { szokell(34, 2, 8); rant(); all(kozott(500, 900), [0]).f = -1; all(200, [0]); szokell(20, 1, 9); },
      function () {
        // a szárnya alól szemüveget és könyvet vesz elő, és olvas: 17 balra, 18 jobbra néz, 19 lapoz, 20 fölpillant
        all(750, [16, 5, 16], 190); all(700, [20]);
        for (var q = Math.round(kozott(3, 5)); q > 0; q--) { all(kozott(1500, 2600), [17, 18], 480); all(280, [19]); } all(900, [20]); all(1000, [17, 18], 480); all(500, [20]); all(260, [13]);
      }
      ], koroz = function (min) { all(90, [9]); pattog({ szog: [15, 42], seb: 300, k: [10, 11], v: 120, min: min }); all(130, [12]); all(160, [0]); rant(); };
      otthon = kt.concat(function () { merre(); seta(Math.round(kozott(2, 8))); }, function () { koroz(kozott(0.5, 1.8) * sz); }, function () { koroz(kozott(0.5, 1.8) * sz); });
      fold = function () { koroz(0); };
      haza = function (d) { all(160, [5]); all(90, [9]); megy(kint(d), 300, [10, 11], 110, 0, innerHeight * kozott(0.4, 0.8)); };
      kever(kt.slice()).slice(0, nev ? 7 : Math.round(kozott(3, 5))).forEach(function (t) { if (hely > sz - w * 1.4) return; t(); seta(Math.round(sz < 600 ? 1 : kozott(1, 4))); all(kozott(200, 700), [0]); });
      all(160, [5]); all(90, [9]); megy(Math.max(sz + w, hely + 200), 300, [10, 11], 110, 0, innerHeight * kozott(0.4, 0.8));
    } else if (faj === 'macska') {
      // kockák: 0–3 jár, 4 ül, 5–6 mosakszik, 7–8 dagaszt, 9 cipó, 10 alszik, 11 fél szemmel kinéz, 12 fülrándítás, 13 farkcsapás, 14 fölemeli a fejét, 17–18 lelapul és riszál, 19 felugrik, 20 leugrik
      megy(kozott(0.15, 0.4) * (sz - w), 75, J, 80); all(kozott(400, 900), [4]);
      function mosdik() { for (var q = 0; q < 2; q++) { all(kozott(800, 1300), [5, 6], 210); all(kozott(250, 600), [4]); } }
      var stal = function () { merre(); setal(kozott(50, 240), 75, J, 80); }, folfele = function () {
        if (mag > 0.45 * innerHeight) { lefele(); return; }
        for (var q = Math.round(kozott(0.6, 2.4)); q > 0; q--) { var d = merre(); ugrik(keretben(hely + d * kozott(60, 130)), Math.min(mag + kozott(0.12, 0.22) * innerHeight, innerHeight - ma - 60)); setal(kozott(14, 60), 75, J, 80); all(kozott(400, 1000), [4]); }
      }, lefele = function () { if (!mag) { stal(); return; } ugrik(keretben(hely + merre() * kozott(50, 120)), mag < 0.3 * innerHeight ? 0 : mag * 0.45); all(300, [1]); };
      // rohangál, és a képernyő széléről visszafordul; vagy szundít egyet, és közben néha kenyérré sül
      otthon = [stal, folfele, function () { folfele(); }, lefele, mosdik, function () { all(250, [17, 18], 85); merre(); setal(kozott(0.7, 1.7) * sz, 260, [19, 20], 130, function (r, s) { r.sz = Math.max(1, Math.round(s / 68)); r.h = 7; }); all(500, [4]); }, function () {
        all(kozott(1500, 2600), [7, 8], 340); all(300, [1]); all(700, [9]); all(kozott(4000, 7000), [10, 10, 10, 10, 12, 10, 10, 10, 13, 10, 10], 300);
        if (Math.random() < 0.5) { all(2400, [21, 22, 23, 24, 25], 480); all(1000, [15]); all(420, [26]); all(kozott(4000, 8000), [16]); all(300, [26]); all(600, [15]); all(1600, [25, 24, 23, 22, 21], 320); }
        all(500, [10]); all(900, [14]); all(300, [1]);
      }];
      haza = function (d) { if (mag) ugrik(keretben(hely + d * kozott(50, 110)), 0); megy(kint(d), 75, J, 80); };
      if (nev || Math.random() < 0.4) mosdik();
      if (nev || Math.random() < 0.75) {
        // láthatatlan polcokon ugrál egyre följebb
        for (var ir = 1, h = Math.round(kozott(1.6, 3.4)); h > 0; h--) {
          ir = hely > sz - w - 80 ? -1 : hely < 80 ? 1 : Math.random() < 0.4 ? -ir : ir;
          ugrik(keretben(hely + ir * kozott(60, 130)), Math.min(mag + kozott(0.12, 0.2) * innerHeight, innerHeight - ma - 110));
          megy(keretben(hely + ir * kozott(18, 50)), 75, J, 80, 0, mag); all(kozott(500, 1200), [4]);
        }
        if (Math.random() < 0.6) mosdik(); all(400, [4]).f = -1;
      }
      // fönt alszik el, vagy leugrál, és lent keres helyet
      if (mag && Math.random() < 0.5) var agy = hely;
      else { while (mag) ugrik(keretben(hely + (hely > (sz - w) / 2 ? -1 : 1) * kozott(50, 110)), mag < 0.3 * innerHeight ? 0 : mag * 0.45); agy = keretben(kozott(0.22, 0.72) * (sz - w)); }
      megy(keretben(agy + 26), 75, J, 80, 0, mag); megy(agy, 50, J, 120, 0, mag); all(260, [1]); megy(keretben(agy + 14), 50, J, 120, 0, mag); // megfordul a helyén
      all(kozott(2300, 3800), [7, 8], 340); all(300, [1]); all(900, [9]); all(220, [10]); all(700, [9]); all(60, [10]).cipo = true;
    } else {
      // vombat. Kockák: 0–3 cammog, 4 gömb, 5–6 legel, 7–9 a farát dörgöli egy karóhoz, 10–11 ülve vakarózik, 12–13 vágtázik, 14 előbújik a karó, 15–17 szemből: néz, pislog, rágcsál, 18–19 hátulról a farát rázza, 20–21 hanyatt hempereg
      function szembe(ragcsal) { all(250, [1]); all(kozott(900, 1500), [15]); all(150, [16]); if (ragcsal) all(kozott(1200, 2000), [17, 15], 190); all(kozott(600, 1100), [15]); all(150, [16]); all(350, [15]); all(250, [1]); }
      function cammog(tav) { var d = function (r) { r.bil = 1; }; if (marad) setal(tav, kozott(30, 39), J, 190, d); else d(megy(hely + tav, kozott(30, 39), J, 190)); }
      function vagta(hova, magasra) { var r, d, m0 = mag, h0 = hely; r = megy(hova, 290, [12, 13], 105, 1, magasra || 0); d = Math.hypot(hova - h0, mag - m0); r.sz = Math.max(2, Math.round(d / 58)); r.h = 6; r.lejt = Math.max(-38, Math.min(38, Math.atan2(mag - m0, Math.abs(hova - h0)) * 57.3)); return r; }
      function bukfenc(d) { var r = megy(Math.max(0, Math.min(hely + 92 * (d || 1), sz - w)), 190, [13, 4, 4, 4, 4, 13], 100, 1); r.v = r.d / 6 + 1; r.h = 16; r.buk = 1; } // futtában átfordul a vállán
      cammog(kozott(0.1, 0.22) * sz + w);
      var vt = [function () {
        // megáll, hátratolat, és hosszan vakarja a farát; közben egy kicsit elmereng
        all(500, [1]); all(170, [14]); all(kozott(1800, 2600), [7, 8, 9, 8], 125).raz = 1; all(650, [7]); all(kozott(1300, 2100), [8, 9], 105).raz = 1; all(800, [7]); all(170, [14]);
      }, function () { all(kozott(1500, 2400), [5, 6, 5, 5], 230); cammog(22); all(kozott(900, 1600), [5, 6], 240); szembe(true); },
      function () { all(300, [1]); all(kozott(1300, 1900), [10, 11], 85); all(500, [10]); all(700, [10, 11], 85); all(300, [1]); },
      function () { all(250, [1]); vagta(hely + Math.max(40, Math.min(kozott(0.1, 0.18) * sz, sz - w - hely - 190))); bukfenc(); if (Math.random() < 0.6) bukfenc(); all(700, [1]); },
      function () {
        // átlósan rohangál a képernyőn, föl-le, aztán lent kifújja magát
        all(250, [1]); all(350, [13]);
        for (var q = 0, n = Math.round(kozott(3, 5)), fent = innerHeight - ma - 70, ter = sz - w; q < 16 && (q < n || mag > 0); q++) {
          var jobb = hely < ter * 0.35 || (hely < ter * 0.65 && Math.random() < 0.5), cel = jobb ? hely + kozott(0.6, 1) * (ter - hely) : hely * kozott(0, 0.4), d = Math.abs(cel - hely);
          var m2 = mag + (q >= n - 1 || mag > fent * 0.6 ? -1 : 1) * d * kozott(0.35, 0.75);
          vagta(cel, m2 < 45 && (q || m2 < 0) ? 0 : Math.min(fent, m2));
        }
        all(900, [1]);
      },
      function () { all(250, [1]); all(kozott(1300, 1900), [18, 19], 150); all(450, [18]); all(kozott(700, 1100), [19, 18], 95); all(300, [1]); }, // hátat fordít, és rázza a farát
      function () {
        // hanyatt hempereg, égnek álló lábakkal, aztán fölkel, és lerázza a port
        all(250, [1]); all(130, [4]); all(kozott(2400, 3600), [20, 21], 210).bil = 4; all(130, [4]); all(220, [1]); var por = all(600, [1, 0], 55); por.raz = por.rog = 1; all(500, [1]);
      },
      function () { gurul = true; megy(Math.max(hely + 40, Math.min(hely + kozott(0.2, 0.32) * sz, sz - w)), 210, [4], 1000, 3); gurul = false; all(900, [1]); }
      ], gurulas = function (min) { all(120, [4]); pattog({ szog: [25, 58], seb: 310, k: [4], v: 1000, min: min, disz: function (r, t, ut) { r.g = true; r.f0 = ut / 30 * 57.3; } }); all(180, [4]); all(600, [1]); };
      // otthon: gurul és vágtázik átlósan, a szélekről visszapattanva; közben minden más is, amit útközben szokott
      otthon = [0, 1].map(function () { return function () { all(200, [1]); gurulas(kozott(0.8, 2.4) * sz); }; }).concat(vt[0], vt[1], vt[2], vt[5], vt[6], function () { szembe(true); }, function () { merre(); cammog(kozott(40, 200)); }, function () {
        all(250, [1]); all(300, [13]); pattog({ szog: [18, 38], seb: 290, k: [12, 13], v: 105, min: kozott(0.7, 1.8) * sz, disz: function (r, t, ut, mer) { r.sz = Math.max(1, Math.round(t / 58)); r.h = 6; r.lejt = Math.atan(mer) * 57.3; } }); all(900, [1]);
      }, function () { all(250, [1]); var d = merre(); vagta(keretben(hely + d * kozott(0.08, 0.2) * sz)); bukfenc(d); if (Math.random() < 0.6) bukfenc(merre()); all(700, [1]); });
      fold = function () { gurulas(0); };
      haza = function (d) { all(300, [1]); vagta(kint(d)); };
      kever(vt.slice(), nev || Math.random() < 0.5).slice(0, nev ? 8 : Math.round(kozott(2, 3.4))).forEach(function (t, q) { if (hely > sz - w) return; t(); cammog(kozott(20, sz < 600 ? 50 : 110)); if (!q && hely < sz - w) { szembe(); cammog(kozott(20, 60)); } });
      cammog(Math.max(60, sz + 10 - hely));
    }
    var i = 0, ido = 0, elozo = 0, nez = 1, gorg = scrollY, hol = [0, 0];
    // szálló hangjegyek és szikrák: mindegyiknek kora, helye és útja van
    var szallok = [], kovi = 0;
    function szall(mi, hx, hy, vx, vy, elet, esik) {
      var j = document.importNode(tar.content.querySelector(mi), true); document.body.appendChild(j); if (esik) j.classList.add('rog'); else if (mi === '.hang' && faj === 'cinke') { j.style.width = '12px'; j.style.height = '16px'; }
      szallok.push({ el: j, x: hx, y: hy, vx: vx, vy: vy, kor: 0, elet: elet, e: esik || 0 });
    }
    // AAAAAA: a cinke mellől indulnak a betűk, mindegyik nagyobb az előzőnél; arra, amerre több a hely, és sosem lógnak ki a képernyőről
    var ord = null;
    function ordit(t, bal, jobb, talp) {
      var jobbra = sz - jobb > bal, hossz = (jobbra ? sz - jobb : bal) - 22;
      if (!ord) {
        ord = document.importNode(tar.content.querySelector('.orditas'), true); document.body.appendChild(ord);
        if (!jobbra) ord.classList.add('balra');
      }
      elore(ord); ord.style.fontSize = '100px'; ord.style.fontSize = Math.min(150, innerHeight * 0.3, 100 * hossz / ord.offsetWidth) + 'px';
      var n = 1 + Math.floor(t * 10), r1 = Math.sin(t * 190), r2 = Math.cos(t * 230);
      [].forEach.call(ord.children, function (b, q) { b.style.visibility = q < n ? '' : 'hidden'; b.style.translate = (r1 * (q + 1) * 0.7) + 'px ' + (r2 * (q + 1) * (q % 2 ? -0.6 : 0.6)) + 'px'; });
      ord.style.transform = 'translate3d(' + (jobbra ? jobb + 8 : bal - 8 - ord.offsetWidth) + 'px,' + (talp - ord.offsetHeight) + 'px,0)';
    }
    function szallit(d) {
      szallok = szallok.filter(function (a) {
        a.kor += d; if (a.kor > a.elet) { a.el.remove(); return false; }
        elore(a.el); var k = a.kor / 1000; a.el.style.opacity = a.kor > a.elet * 0.75 ? 0.45 : 1;
        a.el.style.transform = 'translate3d(' + (a.x + a.vx * k + (a.e ? 0 : 5 * Math.sin(k * 4))) + 'px,' + (a.y + a.vy * k + a.e * k * k) + 'px,0)'; return true;
      });
    }
    el.addEventListener('click', nemzar);
    // a lefeküdt macska: nem kell hozzá képkockánkénti rajzolás; a lap aljához rögzítve marad, amíg el nem lapoznak, és kattintásra épp csak megrezdül
    var alszik = false, mozdul = 0, sorra = 0, kenyer = false;
    function kocka0(k) { kep.style.backgroundPosition = k * 100 / (db - 1) + '% 0'; if (feny) feny.style.backgroundPosition = kep.style.backgroundPosition; }
    // a maradók fénye: az első kattintáskor kerül az állat mögé (addig a képe sem töltődik le), és minden mozdulatát követi
    var feny = null;
    function fenyt() { if (feny) return; feny = document.createElement('span'); feny.className = 'feny'; feny.style.backgroundPosition = kep.style.backgroundPosition; el.insertBefore(feny, kep); feny.getBoundingClientRect(); }
    function mozdit(t, mod) { return !kep.animate ? [] : [kep, feny].filter(Boolean).map(function (a) { return a.animate(t, mod); }); }
    function cipo() {
      var b = el.getBoundingClientRect(); alszik = true; kocka0(10);
      el.style.transform = 'scaleX(' + (balra ? -nez : nez) + ')'; el.style.top = 'auto'; el.style.bottom = 4 + hol[1] + 'px'; el.style.left = 100 * b.left / sz + '%'; el.style.willChange = 'auto';
      setTimeout(kenyerre, nev ? 2500 : kozott(5000, 11000));
      megallt();
    }
    function lejatsz(t, vege) {
      (function tovabb() { if (!t.length) { mozdul = 0; kocka0(vege); return; } kocka0(t.shift()); mozdul = setTimeout(tovabb, t.shift()); })();
    }
    function rezdul() {
      if (mozdul) return;
      if (kenyer) { kenyer = false; lejatsz([26, 90, 15, 150, 24, 90, 22, 90, 14, 1100], 10); return; }
      lejatsz([[12, 110, 10, 90, 12, 110], [13, 170, 10, 150, 13, 170], [11, 1100], [14, 900, 10, 220, 14, 700]][sorra++ % 4].slice(), 10);
    }
    // olyan tökéletes cipó, hogy időnként tényleg kenyérré válik: árnyalatról árnyalatra megpirul (21–25, 15), behúzza a fülét (26), és kenyér (16), aztán lassan vissza
    function kenyerre() {
      if (!alszik) return;
      if (!kenyer && !mozdul) { kenyer = true; lejatsz([21, 480, 22, 480, 23, 480, 24, 480, 25, 480, 15, 1100, 26, 420], 16); }
      setTimeout(vissza, kozott(9000, 15000));
    }
    function vissza() {
      if (!alszik) return;
      if (kenyer && !mozdul) { kenyer = false; lejatsz([26, 300, 15, 600, 25, 320, 24, 320, 23, 320, 22, 320, 21, 320], 10); }
      setTimeout(kenyerre, kozott(22000, 45000));
    }
    // Egy kattintás: szaltó. Gyors dupla kattintás: kapcsoló a maradó mód és az útra kelés között.
    // Aki marad, halvány szivárványfényt kap (.marad), és a képernyőn kóborol; közben jöhet a következő, így lassan benépesül.
    var DUPLA = 400, GUGGOL = 260; // ezredmásodperc: ennyin belül dupla a kattintás, és ennyit guggol a szaltó előtt (addig kiderül, jön-e a második)
    var elozoKatt = 0, keszul = 0, guggol = [], szaltoban = false, kapcsol = false;
    function szalto() {
      keszul = 0; szaltoban = true; folall();
      for (var t = [], q = 0; q <= 24; q++) t.push({ transform: 'translateY(' + -60 * Math.sin(Math.PI * q / 24) + 'px) rotate(' + 360 * (1 - Math.pow(1 - q / 24, 2)) + 'deg)' });
      function leer() { szaltoban = false; if (kapcsol) { kapcsol = false; valt(); } else if (alszik) rezdul(); }
      var m = mozdit(t, PORGES); if (m.length) m[0].onfinish = leer; else leer();
    }
    function folall() { guggol.forEach(function (a) { a.cancel(); }); guggol = []; }
    function valt() { if (marad) tovabbmegy(); else ottmarad(); }
    function ujra() { sor = []; i = 0; ido = 0; hely = hol[0]; mag = hol[1]; }
    var NEZ = { macska: 4, mokus: 4, vombat: 15, varju: 13, boszorkany: 2, juhasz: 4, cinke: 1 }, LEPES = { mokus: [1, 2], varju: [1, 2, 3, 4], cinke: [4, 5], boszorkany: [0, 1] };
    function ottmarad() {
      marad = true; fenyt(); el.classList.add('marad'); ujra(); irany = nez;
      if (alszik) {
        // az alvó macskát fölébreszti
        alszik = false; clearTimeout(mozdul); mozdul = 0; ['left', 'top', 'bottom', 'willChange'].forEach(function (t) { el.style[t] = ''; });
        if (kenyer) { kenyer = false; all(90, [26]); all(150, [15]); all(180, [24, 22], 90); } all(900, [14]); all(250, [1]); elozo = 0; requestAnimationFrame(lep);
      } else { all(700, [NEZ[faj]]); if (mag > 2 && fold) fold(); megallt(); }
    }
    // a következő teendő maradó módban; ha közben átméretezték az ablakot, beljebb jön
    function kerul() {
      var u = document.documentElement.clientWidth, t; sor = []; i = 0;
      if (u !== sz) { if (balra) hely += u - sz; sz = u; }
      if (hely < 0 || hely > sz - w) megy(keretben(hely), 160, LEPES[faj] || J, 110, 0, mag);
      do { t = otthon[Math.floor(Math.random() * otthon.length)]; } while (t === elozoTett);
      elozoTett = t; t(); all(kozott(300, 1700), [NEZ[faj]]);
    }
    function tovabbmegy() {
      marad = false; el.classList.remove('marad'); ujra(); elindult();
      if (mag > 2 && fold) fold(); haza(hely > (sz - w) / 2 ? 1 : -1);
    }
    el.addEventListener('mousedown', function (e) { e.preventDefault(); }); // dupla kattintásra ne jelölődjön ki szöveg
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation(); if (e.button) return;
      var most = e.timeStamp || performance.now(), dupla = most - elozoKatt < DUPLA; elozoKatt = dupla ? 0 : most;
      if (dupla) {
        if (szaltoban) { kapcsol = !kapcsol; return; } // majd ha földet ért
        clearTimeout(keszul); keszul = 0; folall(); valt();
      } else if (!keszul && !szaltoban) {
        fenyt(); guggol = mozdit([{ transform: 'none' }, { transform: 'translateY(' + ma * 0.07 + 'px) scale(1.06, .86)' }], { duration: 110, fill: 'forwards', easing: 'ease-out' });
        keszul = setTimeout(szalto, GUGGOL);
      }
    });
    function lep(most) {
      var d = elozo ? Math.min(50, most - elozo) : 0; elozo = most;
      if (!keszul && !szaltoban) ido += d; // kattintás után a szaltó végéig nem megy tovább
      while (i < sor.length && ido >= sor[i].d) { ido -= sor[i].d; i++; }
      if (i >= sor.length && marad) kerul();
      if (i < sor.length && sor[i].ag && Math.abs(scrollY - gorg) > 4) {
        // elgörgették alóla a szót: felröppen, és onnan megy tovább, ahol éppen van
        while (sor[i].ag) i++;
        ido = 0; sor[i].a = hol[0]; sor[i].m = hol[1];
      }
      elore(el); szallit(d);
      if (i >= sor.length) { el.remove(); if (ord) ord.remove(); szallok.forEach(function (a) { a.el.remove(); }); megallt(); return; }
      if (sor[i].cipo) { cipo(); return; }
      var r = sor[i], t = ido / r.d, x = r.a + (r.b - r.a) * t, y = r.m + (r.n - r.m) * t;
      hol = [x, y];
      if (r.b !== r.a) nez = r.b > r.a ? 1 : -1;
      var kocka = r.k[Math.floor(ido / r.v) % r.k.length];
      if (r.ug) {
        // szökkenés: a talajon lassabb, a levegőben gyorsabb; a kocka az ugrás íve szerint vált, nem az óra szerint
        var u = r.sz * t, h = u % 1; kocka = h < 0.12 ? 0 : h < 0.34 ? 1 : h < 0.64 ? 2 : h < 0.86 ? 3 : 0;
        x = r.a + (r.b - r.a) * (Math.floor(u) + h - 0.08 * Math.sin(2 * Math.PI * h)) / r.sz; y += r.ug * Math.max(0, Math.sin(Math.PI * (h - 0.1) / 0.8));
      } else if (r.sz) y += (r.h || 13) * Math.abs(Math.sin(Math.PI * r.sz * t));
      if (r.hu) y += r.hu * Math.sin(x / 45) + (r.all ? 5 * Math.sin(ido / 260) : 0);
      if (r.lejt) y += w * 0.3 * Math.abs(Math.sin(r.lejt / 57.3)) * Math.max(0, 1 - y / 60); // ferdén futva a fara ne süllyedjen a földbe
      if (r.raz) { x += 1.5 * Math.sin(ido / 40); }
      if (r.g) y -= 4;
      if (r.hull) y += r.hull * Math.sin(2 * Math.PI * ido / 495) * Math.min(1, 5 * t, 5 * (1 - t));
      kovi -= d;
      if ((r.zene || r.rog || (r.hu && !r.all)) && !keszul && !szaltoban && kovi <= 0) {
        var kx = balra ? sz - w - x : x, ky = innerHeight - ma - 4 - y, jobbra = (balra ? -nez : nez) > 0; // a fúvóka, illetve a seprű vége
        if (r.zene) { szall('.hang', kx + (jobbra ? w * 0.8 : w * 0.2 - (faj === 'cinke' ? 12 : 15)), ky + ma * 0.4, (jobbra ? 1 : -1) * kozott(8, 22), -kozott(26, 40), 2600); kovi = kozott(450, 1100); }
        else if (r.rog) { szall('.szikra', kx + w * (jobbra ? 0.62 : 0.34), ky + ma * 0.9, (jobbra ? -1 : 1) * kozott(30, 110), -kozott(60, 130), 480, 260); kovi = 60; }
        else { szall('.szikra', kx + (jobbra ? 4 : w - 9), ky + ma * kozott(0.76, 0.88), 0, kozott(12, 30), 900); kovi = 110; }
      }
      if (r.ordit) { var bx = balra ? sz - w - x : x; ordit(t, bx, bx + w, innerHeight - 4 - y); } else if (ord) { ord.remove(); ord = null; }
      kocka0(kocka);
      el.style.transform = 'translate3d(' + (balra ? sz - w - x : x) + 'px,' + (innerHeight - ma - 4 - y) + 'px,0) scaleX(' + (balra ? -nez : nez) * (r.f || 1) + ') rotate(' + ((r.g ? (r.f0 || 0) + t * Math.hypot(r.b - r.a, r.n - r.m) / 30 * 57.3 : 0) + (r.buk ? 360 * r.buk * t : 0) - (r.lejt || 0) - (r.hu ? 9 * Math.cos(x / 45) : 0) + (r.bil ? 1.8 * r.bil * Math.sin(ido * Math.PI / (r.bil > 1 ? 620 : 380)) : 0)) + 'deg)';
      requestAnimationFrame(lep);
    }
    el.style.transform = 'translate3d(-200vw,0,0)';
    requestAnimationFrame(lep);
  }
  // a kukkoló gyíkember: fejjel lefelé belóg a szeméig, körbeles, aztán egészen leereszkedik, és többször egymás után: távcsővel nézelődik, feljegyez valamit,
  // és azt mondja: „mmm...” (közben néha dollárjellé válik a szeme). A végén visszabújik; elkapva egy füstpamacsban tűnik el. Szándékosan szaggatott, tizedmásodpercenként lép.
  function kukucs() {
    elindult(); var el = document.importNode(kukk, true), test = el.querySelector('.kuk-test'), szem = el.querySelectorAll('.kuk-szem');
    var szo = el.querySelector('.kuk-szo'), betu = szo.querySelectorAll('path'), fust = el.querySelector('.kuk-puff');
    document.body.appendChild(el);
    var sz = document.documentElement.clientWidth, w = el.offsetWidth, m = test.offsetHeight, p = w / 40, sav = 34 * p;
    var x = kozott(0.04, 0.96) * (sz - w), dol = kozott(-5, 5);
    if (x + w + sav > sz) el.classList.add('bal');
    if (x - sav < 0 && x + w + sav > sz) { x = 8; el.classList.remove('bal'); }
    var oldal = el.classList.contains('bal') ? 1 : -1; // merre vannak a betűk (a feje lefelé van, ezért fordított)
    // egy kör: távcső, jegyzetelés, mmm...; a körök száma és a dolláros körök véletlenek
    var KOR = 6.8, KEZD = 2.3, korok = Math.floor(kozott(2, 5)), vege = KEZD + korok * KOR, penz = [];
    for (var q = 0; q < korok; q++) penz.push(Math.random() < 0.4);
    if (kert && penz.indexOf(true) < 0) penz[0] = true;
    var ido = 0, elozo = 0, kint = 0, puff = 0;
    test.addEventListener('click', nemzar);
    test.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation(); if (puff) return;
      puff = ido || 1; el.style.transform = 'translate3d(' + x + 'px,0,0)';
      fust.style.top = Math.max(0.3, kint) * m * 0.55 + 'px'; el.classList.add('puff');
    });
    function lep(most) {
      ido += elozo ? Math.min(60, most - elozo) : 0; elozo = most; elore(el);
      if (puff) {
        var fk = Math.floor((ido - puff) / 85);
        if (fk > 5) { el.remove(); megallt(); return; }
        fust.style.backgroundPosition = fk * 20 + '% 0';
        requestAnimationFrame(lep); return;
      }
      var t = Math.floor(ido / 100) / 10, be, kocka = 0, nx = 0, ny = 0, pupilla = true, fej = 0, db = 0;
      // mennyire lóg be: előbb csak a szeméig, aztán egészen
      be = t < 0.5 ? 0.43 * t / 0.5 : t < 1.9 ? 0.43 : t < 2.2 ? 0.43 + 0.57 * (t - 1.9) / 0.3 : 1;
      if (t >= vege) { be = 1 - (t - vege) / 0.3; if (be <= 0) { el.remove(); megallt(); return; } }
      kint = be;
      if (t < KEZD) nx = t < 0.7 ? 0 : t < 1.2 ? -2 : t < 1.7 ? 2 : 0;
      else if (t < vege) {
        var kor = Math.floor((t - KEZD) / KOR), u = (t - KEZD) % KOR, dollar = penz[kor];
        if (u < 2.4) { // távcső: középre, egyik oldalra, másik oldalra
          pupilla = false; fej = u < 0.7 ? 0 : u < 1.5 ? -7 : 7; kocka = 4 + (Math.floor(u * 3) % 2);
        } else if (u < 2.7) nx = 0;
        else if (u < 4.3) { // jegyzetel, közben egyszer felnéz
          var fel = u > 3.4 && u < 3.8; ny = fel ? 0 : 1; nx = fel ? 0 : oldal; kocka = fel ? 6 : 6 + (Math.floor(u * 10) % 2);
        } else { // mmm...
          db = u < 4.5 ? 0 : Math.min(betu.length, Math.floor((u - 4.5) / 0.2) + 1); nx = oldal;
          var jar = db > 0 && db <= 3 && Math.floor(u * 10) % 2, nyelv = !dollar && u > 5.9 && u < 6.4;
          kocka = dollar ? (jar ? 9 : 8) : nyelv ? 2 + (Math.floor(u * 8) % 2) : jar ? 1 : 0; pupilla = !dollar;
          if (u > 6.5) db = 0;
        }
      }
      test.style.backgroundPosition = kocka * 100 / 9 + '% 0';
      for (var i = 0; i < 2; i++) { szem[i].style.visibility = pupilla ? '' : 'hidden'; szem[i].style.translate = nx * p + 'px ' + ny * p + 'px'; }
      for (i = 0; i < betu.length; i++) betu[i].classList.toggle('ki', i < db);
      el.style.transform = 'translate3d(' + x + 'px,' + (be - 1) * m + 'px,0) rotate(' + (dol + fej + (Math.floor(t * 5) % 2 ? 1 : -1)) + 'deg)';
      requestAnimationFrame(lep);
    }
    el.style.transform = 'translate3d(0,-200vh,0)';
    requestAnimationFrame(lep);
  }
  // csak akkor indul új látogató, ha épp senki sincs úton; akit elkaptak és ott maradt, az nem számít
  function kovetkezo(h) { clearTimeout(ora); ora = setTimeout(indul, kozott(h[0], h[1]) * 1000); }
  function elindult() { uton++; clearTimeout(ora); }
  function megallt() { uton = Math.max(0, uton - 1); if (!uton) kovetkezo(SZUNET); }
  function indul() {
    if (document.hidden || document.querySelector('dialog[open]')) { kovetkezo(ELSO); return; }
    // körülbelül minden hetedik a kukkoló, a többi kétharmada pixeles alak, egyharmada firka
    var dobas = Math.random();
    if (kukk && utolso !== 'kukkolo' && dobas < 0.14) { utolso = 'kukkolo'; kukucs(); return; }
    if (allatok.length && dobas < 0.72) { allat(); return; }
    firka();
  }
  function firka(nev) {
    // minden negyedik a banán
    var n = -1, ban = rajzok.findIndex(function (a) { return a.classList.contains('banan'); });
    if (ban >= 0 && (nev === 'banan' || (!nev && utolso !== ban && Math.random() < 0.25))) n = ban;
    else do { n = Math.floor(Math.random() * rajzok.length); } while ((n === utolso || n === ban) && rajzok.length > 2);
    utolso = n;
    elindult(); var el = document.importNode(rajzok[n], true);
    document.body.appendChild(el);
    var w = el.offsetWidth, ma = el.offsetHeight, ra = Math.hypot(w, ma) / 2 + 10;
    var u = utvonal(document.documentElement.clientWidth, innerHeight, ra);
    // menet közben végig pörög: a firkák lassabban, a banán úgy, mint egy bumeráng; kattintásra csak a pörgése gyorsul be, aztán lassan visszaáll
    var bumerang = el.classList.contains('banan'), alap = bumerang ? kozott(560, 680) : kozott(70, 130); // fok másodpercenként
    var v = kozott(SEBESSEG[0], SEBESSEG[1]) * (bumerang ? 1.7 : 1), s = 0, i = 0, elozo = 0, szog = kozott(0, 360), lendulet = 0, irany = Math.random() < 0.5 ? -1 : 1;
    el.addEventListener('click', nemzar);
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); lendulet = Math.min(2400, lendulet + 1100); });
    function lep(most) {
      var d = elozo ? Math.min(50, most - elozo) : 0; elozo = most;
      s += v * d / 1000; lendulet *= Math.exp(-d / 1400); szog = (szog + irany * (alap + lendulet) * d / 1000) % 360;
      if (s >= u.hossz) { el.remove(); megallt(); return; }
      elore(el);
      while (u.tav[i + 1] < s) i++;
      var f = (s - u.tav[i]) / ((u.tav[i + 1] - u.tav[i]) || 1), a = u.ut[i], b = u.ut[i + 1];
      el.style.transform = 'translate3d(' + (a[0] + (b[0] - a[0]) * f - w / 2) + 'px,' + (a[1] + (b[1] - a[1]) * f - ma / 2) + 'px,0) rotate(' + szog + 'deg)';
      requestAnimationFrame(lep);
    }
    el.style.transform = 'translate3d(-200vw,0,0)';
    requestAnimationFrame(lep);
  }
  // a cím végére írt ?jon=<név> (macska, mokus, vombat, varju, boszorkany, juhasz, cinke, kukkolo, firka, banan) rögtön behívja az egyiket
  var kert = (/[?&]jon=([a-z]+)/.exec(location.search) || [])[1];
  if (kert) setTimeout(function () {
    if (kert === 'kukkolo') kukucs(); else if (kert === 'firka' || kert === 'banan') firka(kert); else allat(kert);
  }, 600); else kovetkezo(ELSO);
})();
