/* =====================================================================
 * KRAAM STORE — situs publik (vanilla JS, tanpa framework)
 * Data dibaca dari JSON statis di GitHub Pages, di-cache per versi di localStorage,
 * tampil seketika dari cache lalu diperbarui diam-diam bila ada versi baru.
 * ===================================================================== */
(function () {
  'use strict';

  var CFG = window.KRAAM_CONFIG || {};
  var ikon = window.KraamIkon.ikon;
  var SKRIP = document.currentScript || document.querySelector('script[src*="assets/js/site.js"]');
  var BASE = new URL('../../', SKRIP.src).href;
  var HAL = document.body.getAttribute('data-page') || 'beranda';
  var Q = new URLSearchParams(location.search);
  var PRATINJAU = Q.get('pratinjau') === '1';
  var REDUKSI = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HALUS = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var D = null;            // { v, situs, katalog, detail? , rawBase }
  var PETA = {};           // indeks bantu
  var app = document.getElementById('app');
  var STUDIO = true;       // gaya aktif: Studio (terang) atau Neon (gelap)
  var ST = {};             // pengaturan gaya Studio yang sudah dilengkapi nilai bawaan
  var BINGKAI = false; try { BINGKAI = PRATINJAU && window.parent !== window && window.parent.location.origin === location.origin; } catch (e) { }
  var CAP = document.documentElement.getAttribute('data-cap') || '';   // cap versi data yang ditanam saat build

  /* ---------------- utilitas ---------------- */
  var Simpan = {
    get: function (k, def, sesi) { try { var v = (sesi ? sessionStorage : localStorage).getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set: function (k, v, sesi) { try { (sesi ? sessionStorage : localStorage).setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k, sesi) { try { (sesi ? sessionStorage : localStorage).removeItem(k); } catch (e) { } }
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rupiah(n) { return 'Rp' + new Intl.NumberFormat('id-ID').format(Math.round(Number(n) || 0)); }
  function normal(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function hariLalu(ms) { if (!ms) return null; return Math.max(0, Math.floor((Date.now() - ms) / 864e5)); }
  function fetchJSON(url, opt) {
    return fetch(url, opt || {}).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function toast(pesan, jenis) {
    var w = $('.toast-wadah') || (function () { var d = document.createElement('div'); d.className = 'toast-wadah'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite'); document.body.appendChild(d); return d; })();
    var t = document.createElement('div');
    t.className = 'toast toast-' + (jenis || 'sukses');
    t.innerHTML = ikon(jenis === 'galat' ? 'alert' : 'check') + '<span>' + esc(pesan) + '</span>';
    w.appendChild(t);
    setTimeout(function () { t.classList.add('keluar'); setTimeout(function () { t.remove(); }, 300); }, 2600);
  }

  /* ---------------- URL & media ---------------- */
  function tautan(jalur, param) {
    var u = new URL(jalur, BASE);
    if (param) Object.keys(param).forEach(function (k) { if (param[k] !== '' && param[k] != null) u.searchParams.set(k, param[k]); });
    if (PRATINJAU) u.searchParams.set('pratinjau', '1');
    return u.pathname + u.search;
  }
  function tautanProduk(p) { return PRATINJAU ? tautan('p/', { s: p.s }) : tautan('p/' + encodeURIComponent(p.s) + '/'); }
  function tautanAbsolut(p) {
    var situs = (D && D.situs.pengaturan.situs_url) || BASE;
    return new URL('p/' + encodeURIComponent(p.s) + '/', situs).href;
  }
  function media(path) {
    if (!path) return '';
    if (/^https?:\/\//.test(path)) return path;
    return BASE + path.replace(/^\/+/, '');
  }
  // Gambar baru yang belum ter-deploy (pratinjau) dicoba dari raw.githubusercontent.
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (img.tagName !== 'IMG') return;
    var p = img.getAttribute('data-path'), w = img.closest('.media-gambar');
    if (!img.dataset.cadangan && p && D && D.rawBase && !/^https?:/.test(p)) { img.dataset.cadangan = '1'; img.src = D.rawBase + p; return; }
    // Browser bisa menyimpan "404" dari saat foto belum terpasang. Coba sekali lagi lewat alamat yang belum pernah tersimpan.
    if (!img.dataset.ulang && p && !/^https?:/.test(p)) {
      img.dataset.ulang = '1';
      var segar = '?v=' + encodeURIComponent((D && (D.cap || D.v)) || Date.now()), sumber = img.parentNode && img.parentNode.tagName === 'PICTURE' ? $('source', img.parentNode) : null;
      if (sumber) sumber.srcset = sumber.srcset.split('?')[0] + segar;
      img.src = media(p) + segar; return;
    }
    if (w) w.classList.add('gagal');
  }, true);
  function gambar(path, alt, kelas, atribut) {
    if (!path) return '<div class="media-kosong">' + ikon('image') + '</div>';
    return '<img class="' + (kelas || '') + '" src="' + esc(media(path)) + '" data-path="' + esc(path) + '" alt="' + esc(alt || '') + '" loading="lazy" decoding="async" ' + (atribut || '') + '>';
  }

  /* ---------------- data ---------------- */
  function indeks() {
    PETA = { kat: {}, mer: {}, katSlug: {}, merSlug: {}, produk: {} };
    D.situs.kategori.forEach(function (k) { PETA.kat[k.id] = k; PETA.katSlug[k.s] = k; });
    D.situs.merek.forEach(function (m) { PETA.mer[m.id] = m; PETA.merSlug[m.s] = m; });
    D.katalog.produk.forEach(function (p) {
      PETA.produk[p.id] = p;
      p._cari = normal([p.n, p.r, p.tg, (PETA.mer[p.m] || {}).n, (PETA.kat[p.k] || {}).n].join(' '));
    });
  }
  function muatPratinjau() {
    var simpan = Simpan.get('kraam_pratinjau', null);
    if (!simpan || !simpan.token || simpan.exp < Date.now() || !CFG.GAS_URL) return Promise.reject(new Error('PRATINJAU'));
    return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'draf.paket', token: simpan.token, payload: {} }) })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (!r.ok) throw new Error(r.error && r.error.message); var p = r.data; return { v: p.v, situs: p.situs, katalog: p.katalog, detail: p.detail, rawBase: p.rawBase }; });
  }
  function cap(ver) { return ver.v + '-' + String(ver.waktu || '').replace(/[^0-9]/g, ''); }
  function muatPublik(paksa) {
    return fetchJSON(BASE + 'data/versi.json?t=' + Date.now(), { cache: 'no-store' }).then(function (ver) {
      // Cap = versi + waktu terbit. Nomor versi saja tidak cukup: nomor yang sama bisa terbit dua kali dengan isi berbeda.
      var lama = Simpan.get('kraam_data', null), c = cap(ver);
      if (!paksa && lama && lama.cap === c && lama.situs && lama.katalog) return null;
      return Promise.all([
        fetchJSON(BASE + 'data/situs.json?v=' + encodeURIComponent(c)),
        fetchJSON(BASE + 'data/katalog.json?v=' + encodeURIComponent(c))
      ]).then(function (h) {
        var baru = { v: ver.v, cap: c, situs: h[0], katalog: h[1] };
        Simpan.set('kraam_data', baru);
        return baru;
      });
    });
  }
  function muatDetail(id) {
    if (D.detail) return Promise.resolve(D.detail[id] || null);
    var inline = $('#data-produk');
    if (inline) { try { var o = JSON.parse(inline.textContent); if (o && o.id === id) return Promise.resolve(o.detail); } catch (e) { } }
    var milik = D;
    return fetchJSON(BASE + 'data/detail.json?v=' + encodeURIComponent(D.cap || D.v)).then(function (all) { milik.detail = all; return all[id] || null; });
  }

  /* ---------------- aturan harga & waktu ---------------- */
  function diskonAktif(p, now) {
    if (!(p.hc > p.h)) return false;
    now = now || Date.now();
    if (p.pm && now < p.pm) return false;
    if (p.ps && now >= p.ps) return false;
    return true;
  }
  function harga(p) { return diskonAktif(p) ? p.h : (p.hc > p.h ? p.hc : p.h); }  // di luar periode promo tampil harga normal
  function persen(p) { return diskonAktif(p) ? Math.floor((p.hc - p.h) / p.hc * 100) : 0; }
  function badge(p) {
    var ps = persen(p);
    if (ps > 0) return { t: 'PROMO -' + ps + '%', k: 'promo' };
    if (p.l) return { t: p.l, k: p.l.toLowerCase() };
    if (p.d && Date.now() - p.d <= 14 * 864e5) return { t: 'BARU', k: 'baru' };
    return null;
  }
  function bannerAktif(b) { var n = Date.now(); return (!b.mulai || n >= b.mulai) && (!b.selesai || n < b.selesai); }
  function produkTampil() { return D.katalog.produk; }

  /* ---------------- favorit ---------------- */
  var Fav = {
    memori: null,
    daftar: function () { if (this.memori) return this.memori; var v = Simpan.get('kraam_favorit', []); return Array.isArray(v) ? v : []; },
    simpan: function (arr) { arr = arr.slice(0, 100); if (!Simpan.set('kraam_favorit', arr)) { if (!this.memori) toast('Favorit hanya tersimpan selama halaman ini terbuka (penyimpanan browser diblokir).', 'info'); this.memori = arr; } },
    ada: function (id) { return this.daftar().indexOf(id) > -1; },
    tukar: function (id) {
      var a = this.daftar(), i = a.indexOf(id);
      if (i > -1) a.splice(i, 1); else { if (a.length >= 100) { toast('Favorit maksimal 100 produk.', 'galat'); return false; } a.unshift(id); }
      this.simpan(a); this.segarkanUI(); return i === -1;
    },
    bersihkan: function () { var a = this.daftar(), b = a.filter(function (id) { return PETA.produk[id]; }); if (b.length !== a.length) this.simpan(b); },
    segarkanUI: function () {
      var n = this.daftar().filter(function (id) { return PETA.produk[id]; }).length;
      $$('.jumlah-fav').forEach(function (el) { el.textContent = n; el.hidden = !n; });
      $$('[data-fav]').forEach(function (b) { var on = Fav.ada(b.getAttribute('data-fav')); b.classList.toggle('aktif', on); b.setAttribute('aria-pressed', on); var t = $('[data-fav-teks]', b); if (t) t.textContent = on ? 'Tersimpan' : 'Simpan'; });
    }
  };

  /* ---------------- statistik (beacon) ---------------- */
  var Lacak = {
    adminAktif: function () { return PRATINJAU || Simpan.get('kraam_admin', 0) > Date.now(); },
    sesi: function () { var s = Simpan.get('kraam_sesi', '', true); if (!s) { s = Math.random().toString(36).slice(2, 12); Simpan.set('kraam_sesi', s, true); } return s; },
    perangkat: function () { var kasar = matchMedia('(pointer: coarse)').matches; return kasar ? (innerWidth >= 768 ? 'tablet' : 'mobile') : 'desktop'; },
    sumber: function () {
      var s = Simpan.get('kraam_sumber', '', true);
      if (s) return s;
      s = Q.get('src') || Q.get('utm_source') || '';
      if (!s && document.referrer) { try { var h = new URL(document.referrer).hostname; if (h !== location.hostname) s = h.replace(/^www\.|^m\.|^l\.|^lm\./, '').split('.')[0]; } catch (e) { } }
      s = (s || 'langsung').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30) || 'langsung';
      Simpan.set('kraam_sumber', s, true);
      return s;
    },
    kirim: function (action, payload) {
      if (!CFG.GAS_URL || this.adminAktif()) return;
      var body = JSON.stringify({ action: action, payload: payload });
      try { if (navigator.sendBeacon && navigator.sendBeacon(CFG.GAS_URL, body)) return; } catch (e) { }
      try { fetch(CFG.GAS_URL, { method: 'POST', body: body, keepalive: true, mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' } }); } catch (e) { }
    },
    klik: function (id) {
      var peta = Simpan.get('kraam_klik', {}, true), n = Date.now();
      if (peta[id] && n - peta[id] < 30000) return;
      peta[id] = n; Simpan.set('kraam_klik', peta, true);
      this.kirim('klik', { id: id, hal: HAL, src: this.sumber(), dev: this.perangkat(), sesi: this.sesi() });
    },
    lihat: function (id) {
      var sudah = Simpan.get('kraam_lihat_terkirim', [], true), antre = Simpan.get('kraam_lihat_antre', [], true);
      if (sudah.indexOf(id) > -1 || antre.indexOf(id) > -1) return;
      antre.push(id); Simpan.set('kraam_lihat_antre', antre, true);
    },
    kurasLihat: function () {
      var antre = Simpan.get('kraam_lihat_antre', [], true);
      if (!antre.length) return;
      Simpan.set('kraam_lihat_terkirim', Simpan.get('kraam_lihat_terkirim', [], true).concat(antre).slice(-300), true);
      Simpan.del('kraam_lihat_antre', true);
      this.kirim('lihat', { ids: antre.slice(0, 50), hal: HAL, src: this.sumber(), dev: this.perangkat(), sesi: this.sesi() });
    }
  };
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') Lacak.kurasLihat(); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-beli]');
    if (a) Lacak.klik(a.getAttribute('data-beli'));
    var f = e.target.closest('[data-fav]');
    if (f) { e.preventDefault(); e.stopPropagation(); var on = Fav.tukar(f.getAttribute('data-fav')); if (on !== false) toast(on ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit'); if (HAL === 'favorit' && !on) renderHalaman(); }
  });
  function saatAktif(fn) { if (document.prerendering) document.addEventListener('prerenderingchange', fn, { once: true }); else fn(); }

  /* ---------------- tema ---------------- */
  function hexKeRgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function lumi(h) { return hexKeRgb(h).map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }).reduce(function (a, c, i) { return a + c * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function gelapkan(h, f) { return '#' + hexKeRgb(h).map(function (x) { return ('0' + Math.round(x * f).toString(16)).slice(-2); }).join(''); }
  function isiPrimer(h) { var f = 1; while ((1.05 / (lumi(gelapkan(h, f)) + 0.05)) < 4.6 && f > 0.3) f -= 0.04; return gelapkan(h, f); }
  var STUDIO_BAWAAN = { palet: 'navy', primer: '#243B5A', aksen: '#F9CDA9', latar: '#F9F5F1', font_judul: 'Plus Jakarta Sans', font_isi: 'Inter', sudut: 20, hero: 'penuh', hero_otomatis: true, kategori: 'kotak', cincin: true, nav: 'melayang' };
  var KEUNGGULAN_BAWAAN = [{ ikon: 'medal', teks: 'Gear Pilihan' }, { ikon: 'tag', teks: 'Harga Dicek Berkala' }, { ikon: 'bag', teks: 'Beli Langsung di Shopee' }];
  var JUDUL_BAWAAN = { unggulan: 'Pilihan Teratas', terbaru: 'Terbaru', terpopuler: 'Terpopuler', promo: 'Promo Spesial', merek: 'Merek', serupa: 'Produk Serupa' };
  function judulSeksi(id) { return (D.situs.pengaturan.judul_seksi || {})[id] || JUDUL_BAWAAN[id]; }
  function terapkanTema(st) {
    var r = document.documentElement.style, el = document.documentElement;
    var warna = function (v, d) { return /^#[0-9a-f]{6}$/i.test(v) ? v : d; };
    STUDIO = st.gaya !== 'neon';
    ST = Object.assign({}, STUDIO_BAWAAN, st.studio || {});
    var primer = STUDIO ? warna(ST.primer, STUDIO_BAWAAN.primer) : warna(st.warna_primer, '#8B5CF6');
    var aksen = STUDIO ? warna(ST.aksen, STUDIO_BAWAAN.aksen) : warna(st.warna_aksen, '#A3E635');
    var latar = STUDIO ? warna(ST.latar, STUDIO_BAWAAN.latar) : '#0A0A12';
    var fj = STUDIO ? ST.font_judul : (st.font_judul || 'Sora'), fi = STUDIO ? ST.font_isi : (st.font_isi || 'Inter');
    el.setAttribute('data-gaya', STUDIO ? 'studio' : 'neon');
    el.setAttribute('data-hero', ST.hero); el.setAttribute('data-kat', ST.kategori); el.setAttribute('data-nav', ST.nav);
    el.classList.toggle('tanpa-cincin', ST.cincin === false);
    if (STUDIO) {
      r.setProperty('--latar', latar);
      r.setProperty('--sudut', (Number(ST.sudut) >= 0 ? Number(ST.sudut) : 20) + 'px');
      r.setProperty('--teks-di-aksen', lumi(aksen) > 0.32 ? '#1B2536' : '#FFFFFF');
    } else ['--latar', '--sudut', '--teks-di-aksen'].forEach(function (k) { r.removeProperty(k); });
    $$('meta[name="theme-color"]').forEach(function (m) { m.content = latar; });
    $$('meta[name="color-scheme"]').forEach(function (m) { m.content = STUDIO ? 'light' : 'dark'; });
    r.setProperty('--primer', primer);
    r.setProperty('--primer-isi', isiPrimer(primer));
    r.setProperty('--primer-rgb', hexKeRgb(primer).join(','));
    r.setProperty('--aksen', aksen);
    r.setProperty('--aksen-rgb', hexKeRgb(aksen).join(','));
    r.setProperty('--font-judul', '"' + fj + '", ' + (STUDIO ? '"Plus Jakarta Sans"' : '"Sora"') + ', system-ui, sans-serif');
    r.setProperty('--font-isi', '"' + fi + '", "Inter", system-ui, sans-serif');
    var gk = st.gaya_kartu || {};
    document.documentElement.classList.toggle('kartu-45', gk.rasio === '4:5');
    document.documentElement.classList.toggle('tanpa-rating', gk.tampilRating === false);
    document.documentElement.classList.toggle('tanpa-ringkas', gk.tampilRingkasan === false);
    document.documentElement.classList.toggle('tanpa-tilt', gk.efekTilt === false);
    document.documentElement.classList.toggle('tanpa-merek', gk.tampilMerek === undefined ? STUDIO : gk.tampilMerek === false);
    document.documentElement.classList.toggle('tanpa-beli', gk.tampilTombolBeli === false);
    document.documentElement.setAttribute('data-latar', st.latar || 'gradasi');
    if (st.latar === 'gambar' && st.latar_url) r.setProperty('--latar-url', 'url("' + media(st.latar_url).replace(/"/g, '') + '")');
    // Tautan font diganti bila pilihannya berubah (dulu hanya dipasang sekali sehingga font baru tidak muncul).
    var fonts = [fj, fi].filter(function (f, i, a) { return f && a.indexOf(f) === i && f !== 'Inter' && f !== (STUDIO ? 'Plus Jakarta Sans' : 'Sora'); });
    if (!STUDIO) fonts.push('Sora');
    var href = fonts.length ? 'https://fonts.googleapis.com/css2?' + fonts.map(function (f) { return 'family=' + encodeURIComponent(f).replace(/%20/g, '+') + (f === 'Rajdhani' ? ':wght@400;600;700' : ':wght@400;600;700;800'); }).join('&') + '&display=swap' : '';
    var l = $('#font-tema');
    if (l && l.getAttribute('href') !== href) { l.remove(); l = null; }
    if (href && !l) { l = document.createElement('link'); l.id = 'font-tema'; l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }
    var ic = $('link[rel="icon"]');
    if (ic && st.nama_situs !== undefined) { if (!ic.dataset.asal) ic.dataset.asal = ic.getAttribute('href'); var tuju = st.favicon_url ? media(st.favicon_url) : ic.dataset.asal; if (ic.getAttribute('href') !== tuju) { ic.removeAttribute('type'); ic.href = tuju; } }
    if (!PRATINJAU) Simpan.set('kraam_tema', { gaya: STUDIO ? 'studio' : 'neon', p: st.warna_primer, a: st.warna_aksen, s: ST, l: st.latar, fj: st.font_judul, fi: st.font_isi });
  }
  (function temaAwal() { var t = Simpan.get('kraam_tema', null); if (t && t.gaya && !CAP) terapkanTema({ gaya: t.gaya, warna_primer: t.p, warna_aksen: t.a, studio: t.s, latar: t.l === 'gambar' ? 'polos' : t.l, font_judul: t.fj, font_isi: t.fi }); })();

  /* ---------------- kerangka (header, nav, footer) ---------------- */
  var MENU = [
    { id: 'beranda', label: 'Beranda', ikon: 'home', url: '' },
    { id: 'kategori', label: 'Kategori', ikon: 'grid', url: 'kategori/' },
    { id: 'katalog', label: 'Katalog', ikon: 'bag', url: 'katalog/', tengah: true },
    { id: 'promo', label: 'Promo', ikon: 'tag', url: 'promo/' },
    { id: 'favorit', label: 'Favorit', ikon: 'heart', url: 'favorit/' }
  ];
  function logo(st) {
    var gb = st.logo_url ? '<img src="' + esc(media(st.logo_url)) + '" alt="" class="logo-img">' : '<span class="logo-tanda">' + ikon('controller') + '</span>';
    return '<a class="logo" href="' + tautan('') + '" aria-label="' + esc(st.nama_situs) + ' — Beranda">' + gb +
      '<span class="logo-teks"><b>' + esc(st.nama_situs) + '</b>' + (st.slogan ? '<small>' + esc(st.slogan) + '</small>' : '') + '</span></a>';
  }
  function kotakCari(nilai, id) {
    return '<form class="cari" role="search" action="' + tautan('katalog/') + '" data-cari>' +
      '<label class="sr" for="' + id + '">Cari produk</label>' + ikon('search') +
      '<input id="' + id + '" name="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="' + esc(D.situs.pengaturan.teks_cari || 'Cari keyboard, mouse, headset…') + '" value="' + esc(nilai || '') + '">' +
      (PRATINJAU ? '<input type="hidden" name="pratinjau" value="1">' : '') + '</form>';
  }
  function kerangka(isi, opsi) {
    opsi = opsi || {};
    var st = D.situs.pengaturan;
    var navDesk = MENU.map(function (m) { return '<a href="' + tautan(m.url) + '"' + (m.id === HAL ? ' aria-current="page"' : '') + '>' + m.label + '</a>'; }).join('');
    var navBawah = MENU.map(function (m) {
      return '<a class="nb-item' + (m.tengah ? ' nb-tengah' : '') + (m.id === HAL ? ' aktif' : '') + '" href="' + tautan(m.url) + '"' + (m.id === HAL ? ' aria-current="page"' : '') + '>' +
        '<span class="nb-ikon">' + ikon(m.ikon) + (m.id === 'favorit' ? '<span class="jumlah-fav" hidden>0</span>' : '') + '</span><span class="nb-label">' + m.label + '</span></a>';
    }).join('');
    var sos = (st.sosmed || []).map(function (s) { return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener" aria-label="' + esc(s.jenis) + '">' + ikon(s.jenis === 'x' ? 'x_' : s.jenis) + '</a>'; }).join('');
    var kat = D.situs.kategori.map(function (k) { return '<a href="' + tautan('katalog/', { kategori: k.s }) + '">' + ikon(k.i) + esc(k.n) + '</a>'; }).join('');
    var tombolFilter = '<button class="btn-filter" data-buka-filter aria-label="Filter">' + ikon('sliders') + '<span class="jumlah-filter" hidden></span></button>';
    if (STUDIO && !opsi.tombolFilter) tombolFilter = '<a class="btn-filter" href="' + tautan('katalog/', { filter: 1 }) + '" aria-label="Filter produk">' + ikon('sliders') + '</a>';
    // Bilah atas ala aplikasi (HP, gaya Studio): kembali · judul · aksi
    var bilah = STUDIO && opsi.judul !== undefined ? '<div class="bilah-app wadah"><a class="ikon-btn" href="' + tautan('') + '" data-kembali aria-label="Kembali">' + ikon('chevL') + '</a><span class="bilah-judul">' + esc(opsi.judul) + '</span><span class="bilah-aksi">' + (opsi.aksi || '<a class="ikon-btn" href="' + tautan('katalog/', { cari: 1 }) + '" aria-label="Cari">' + ikon('search') + '</a>') + '</span></div>' : '';
    document.body.classList.toggle('tanpa-nav', !!(STUDIO && opsi.tanpaNav));
    app.innerHTML =
      (PRATINJAU && !BINGKAI ? '<div class="pita-pratinjau" role="note">' + ikon('eye') + ' MODE PRATINJAU — belum dipublikasikan</div>' : '') +
      '<a class="lompat" href="#isi">Lewati ke konten</a>' +
      '<header class="kepala' + (bilah ? ' ada-bilah' : '') + '">' + bilah + '<div class="kepala-dalam wadah">' +
        '<button class="ikon-btn hanya-hp" data-laci aria-label="Buka menu" aria-expanded="false" aria-controls="laci">' + ikon('menu') + '</button>' +
        logo(st) +
        '<nav class="nav-desk" aria-label="Utama">' + navDesk + '</nav>' +
        '<div class="kepala-kanan">' + '<div class="hanya-desk cari-desk">' + kotakCari(HAL === 'katalog' ? Q.get('q') : '', 'cari-desk') + '</div>' +
          (STUDIO && opsi.cariHp && !bilah ? '<button class="ikon-btn hanya-hp tombol-cari" data-buka-cari aria-label="Cari" aria-controls="cari-hp" aria-expanded="' + document.body.classList.contains('cari-buka') + '">' + ikon('search') + ikon('x') + '</button>' : '') +
          '<a class="ikon-btn fav-btn" href="' + tautan('favorit/') + '" aria-label="Favorit">' + ikon('heart') + '<span class="jumlah-fav" hidden>0</span></a></div>' +
      '</div>' + (opsi.cariHp ? '<div class="wadah cari-hp hanya-hp">' + kotakCari(HAL === 'katalog' ? Q.get('q') : '', 'cari-hp') + (opsi.tombolFilter || STUDIO ? tombolFilter : '') + '</div>' : '') + '</header>' +
      '<div class="laci" id="laci" hidden><div class="laci-latar" data-tutup-laci></div><aside class="laci-panel" aria-label="Menu">' +
        '<div class="laci-atas">' + logo(st) + '<button class="ikon-btn" data-tutup-laci aria-label="Tutup menu">' + ikon('x') + '</button></div>' +
        '<nav class="laci-nav">' + MENU.map(function (m) { return '<a href="' + tautan(m.url) + '">' + ikon(m.ikon) + m.label + '</a>'; }).join('') + '</nav>' +
        (kat ? '<p class="laci-judul">Kategori</p><nav class="laci-nav laci-kat">' + kat + '</nav>' : '') +
        (sos ? '<p class="laci-judul">Ikuti kami</p><div class="sosmed">' + sos + '</div>' : '') +
        (Simpan.get('kraam_pemilik', 0) ? '<nav class="laci-nav laci-admin"><a href="' + BASE + 'admin/">' + ikon('lock') + 'Menu Admin</a></nav>' : '') +   // hanya di HP yang pernah login admin
        '<button type="button" class="laci-pasang" data-pasang hidden>' + ikon('download') + 'Pasang Aplikasi</button>' +
        '<p class="laci-catatan">' + esc(st.teks_pengungkapan) + '</p>' +
      '</aside></div>' +
      '<main id="isi" tabindex="-1">' + isi + '</main>' +
      '<footer class="kaki"><div class="wadah kaki-dalam">' +
        '<div class="kaki-merek">' + logo(st) + '<p>' + esc(st.seo_deskripsi || '') + '</p>' + (sos ? '<div class="sosmed">' + sos + '</div>' : '') + '</div>' +
        '<nav class="kaki-nav" aria-label="Tautan bawah"><p>Jelajahi</p>' + MENU.map(function (m) { return '<a href="' + tautan(m.url) + '">' + m.label + '</a>'; }).join('') + '</nav>' +
        '<div class="kaki-ungkap"><p>' + ikon('info') + esc(st.teks_pengungkapan) + '</p><small>© ' + new Date().getFullYear() + ' ' + esc(st.nama_situs) + '. Harga & stok mengikuti Shopee.</small></div>' +
      '</div></footer>' +
      (STUDIO && opsi.tanpaNav ? '' : '<nav class="nav-bawah hanya-hp" aria-label="Navigasi bawah">' + navBawah + '</nav>');
    Fav.segarkanUI();
    pasangPil();
    segarkanPasang();
  }

  /* Pasang ke layar utama HP. Tombol di laci hanya muncul bila perangkatnya bisa dan aplikasinya belum terpasang. */
  var acaraPasang = null;
  var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function sudahApp() { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; }
  function segarkanPasang() {
    var b = $('[data-pasang]'); if (b) b.hidden = PRATINJAU || sudahApp() || !(acaraPasang || IOS);
    if (IOS && !PRATINJAU) ikonApple();
  }
  /* iPhone tidak membaca ikon dari manifest dan hanya menerima PNG: logo toko digambar ulang ke PNG di browser. */
  function ikonApple() {
    var l = $('link[rel=apple-touch-icon]'), url = D && D.situs.pengaturan.logo_url; if (!l || !url || l.dataset.logo === url) return;
    l.dataset.logo = url;
    var im = new Image();
    im.onload = function () {
      try {
        var c = document.createElement('canvas'), x = c.getContext('2d'), s = 136 / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
        c.width = c.height = 180; x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--latar').trim() || '#0A0A12'; x.fillRect(0, 0, 180, 180);
        x.drawImage(im, (180 - w) / 2, (180 - h) / 2, w, h); l.href = c.toDataURL('image/png');
      } catch (e) { }
    };
    im.src = media(url);
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); acaraPasang = e; segarkanPasang(); });
  window.addEventListener('appinstalled', function () { acaraPasang = null; segarkanPasang(); toast('Aplikasi terpasang'); });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-pasang]')) return;
    tutupLaci();
    if (acaraPasang) { var a = acaraPasang; acaraPasang = null; a.prompt(); segarkanPasang(); return; }
    var d = document.createElement('dialog'); d.className = 'lembar lembar-kecil';
    d.innerHTML = '<div class="lembar-isi"><div class="lembar-kepala"><h2>Pasang di iPhone</h2><button class="ikon-btn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div>' +
      '<div class="lembar-badan"><ol class="langkah-pasang"><li>Buka web ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b>.</li></ol></div></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (ev) { if (ev.target === d || ev.target.closest('[data-tutup]')) d.close(); });
    d.addEventListener('close', function () { d.remove(); });
    d.showModal();
  });
  if ('serviceWorker' in navigator && !PRATINJAU && document.querySelector('link[rel=manifest]')) window.addEventListener('load', function () {
    if (navigator.serviceWorker.controller) return;   // sudah terpasang; pembaruannya diperiksa browser sendiri
    setTimeout(function () { navigator.serviceWorker.register(BASE + 'sw.js', { updateViaCache: 'none' }).catch(function () { }); }, 4000);
  });

  /* Penanda tab aktif di menu bawah (gaya Studio). Tiap menu adalah halaman terpisah, jadi tab sebelumnya
   * diingat di sessionStorage dan perpindahannya diputar begitu halaman tujuan terlihat. */
  var pilGerak = null, pilSiap = false;
  function pasangPil() {
    var nav = $('.nav-bawah'), ke = MENU.map(function (m) { return m.id; }).indexOf(HAL);
    if (!STUDIO || !nav || ke < 0) return;
    var pil = document.createElement('span');
    pil.className = 'nb-pil'; pil.setAttribute('aria-hidden', 'true'); pil.style.gridColumn = (ke + 1) + ' / ' + (ke + 2);
    nav.insertBefore(pil, nav.firstChild);
    // Halaman yang masih disiapkan di latar (prerender) menunggu sampai benar-benar dibuka.
    if (document.prerendering) { if (!pilSiap) document.addEventListener('prerenderingchange', function () { gerakPil(ke); }, { once: true }); pilSiap = true; return; }
    gerakPil(ke);
  }
  function gerakPil(ke) {
    var pil = $('.nb-pil'); if (!pil) return;
    var lanjut = pilGerak && pilGerak.playState === 'running' ? pilGerak.currentTime : null;   // halaman digambar ulang di tengah gerakan
    var dari = lanjut === null ? Simpan.get('kraam_tab', -1, true) : gerakPil.dari;
    Simpan.set('kraam_tab', ke, true);
    var item = $$('.nb-item', pil.parentNode);
    if (REDUKSI || BINGKAI || dari === ke || !item[dari] || !pil.offsetWidth || !pil.animate) return;
    gerakPil.dari = dari;
    var x = item[dari].offsetLeft - item[ke].offsetLeft, t = function (geser, sx, sy) { return 'translateX(' + geser + 'px) scale(' + sx + ',' + sy + ')'; };
    pilGerak = pil.animate([
      { transform: t(x, 1, 1), easing: 'cubic-bezier(.5, 0, .8, .4)' },
      { transform: t(x, .22, .22), offset: .3, easing: 'cubic-bezier(.6, 0, .8, .6)' },
      { transform: t(x / 2, .8, .14), offset: .46, easing: 'cubic-bezier(.2, .4, .4, 1)' },
      { transform: t(0, .22, .22), offset: .62, easing: 'cubic-bezier(.2, .6, .4, 1)' },
      { transform: t(0, 1.07, 1.07), offset: .86, easing: 'ease-in-out' },
      { transform: t(0, 1, 1) }
    ], { duration: 640, delay: 80, fill: 'backwards' });
    if (lanjut !== null) pilGerak.currentTime = lanjut;
  }

  /* ---------------- komponen ---------------- */
  function kartu(p, i, opsi) {
    opsi = opsi || {};
    var b = badge(p), ps = persen(p), hc = diskonAktif(p) ? p.hc : 0;
    var mer = PETA.mer[p.m];
    var rating = p.rt !== '' && p.rt != null ? '<p class="kartu-rating">' + ikon('star', 'bintang') + '<b>' + String(p.rt).replace('.', ',') + '</b>' + (p.tj ? '<i class="kartu-terjual">· ' + esc(p.tj) + ' terjual</i>' : '') + ' <span>di Shopee</span></p>' : '';
    return '<article class="kartu reveal' + (opsi.geser ? ' kartu-geser' : '') + '" style="--i:' + (i % 8) + '" data-id="' + p.id + '">' +
      '<div class="kartu-media media-gambar' + (p.ft ? ' melayang' : '') + '">' + gambar(p.f, p.n, '', 'width="400" height="400"') + '<span class="kartu-glow" aria-hidden="true"></span></div>' +
      (b ? '<span class="badge badge-' + b.k + '">' + esc(b.t) + '</span>' : '') +
      (p.x ? '<span class="badge badge-sembunyi">TERSEMBUNYI</span>' : '') +
      '<button class="kartu-fav" type="button" data-fav="' + p.id + '" aria-pressed="false" aria-label="Simpan ' + esc(p.n) + ' ke favorit">' + ikon('heart') + '</button>' +
      '<div class="kartu-isi">' +
        (mer ? '<p class="kartu-merek">' + esc(mer.n) + '</p>' : '') +
        '<h3 class="kartu-nama"><a class="kartu-link" href="' + tautanProduk(p) + '">' + esc(p.n) + '</a></h3>' +
        (p.r ? '<p class="kartu-ringkas">' + esc(p.r) + '</p>' : '') + rating +
        '<div class="kartu-bawah"><div class="harga">' + (hc ? '<s>' + rupiah(hc) + '</s>' : '') + '<b>' + rupiah(harga(p)) + '</b></div>' +
        '<a class="btn-beli-bulat" href="' + esc(p.u) + '" target="_blank" rel="noopener sponsored nofollow" data-beli="' + p.id + '" aria-label="Beli ' + esc(p.n) + ' di Shopee">' + ikon('cart') + '</a></div>' +
      '</div>' + (ps ? '' : '') + '</article>';
  }
  function seksi(judul, isi, opsi) {
    opsi = opsi || {};
    return '<section class="seksi wadah' + (opsi.kelas ? ' ' + opsi.kelas : '') + '" aria-labelledby="sk-' + opsi.id + '">' +
      '<div class="seksi-kepala reveal"><h2 id="sk-' + opsi.id + '">' + judul + '</h2>' + (opsi.link ? '<a class="lihat-semua" href="' + opsi.link + '">Lihat Semua ' + ikon('arrowR') + '</a>' : '') + '</div>' + isi + '</section>';
  }
  function barisGeser(list) {
    return '<div class="geser" tabindex="0" aria-label="Daftar produk, geser untuk melihat lebih banyak"><div class="geser-jalur">' + list.map(function (p, i) { return kartu(p, i, { geser: true }); }).join('') + '</div></div>';
  }
  function grid(list) { return '<div class="grid-produk">' + list.map(function (p, i) { return kartu(p, i); }).join('') + '</div>'; }
  function kosong(judul, teks, tombol) {
    return '<div class="kosong reveal"><div class="kosong-ilus" aria-hidden="true">' + ikon('controller') + '<span>?</span></div><h2>' + esc(judul) + '</h2><p>' + esc(teks) + '</p>' + (tombol || '') + '</div>';
  }
  function kerangkaMuat() {
    var k = ''; for (var i = 0; i < 6; i++) k += '<div class="kartu kartu-skel"><div class="skel skel-media"></div><div class="skel skel-baris"></div><div class="skel skel-baris pendek"></div></div>';
    return '<div class="wadah muat-awal"><div class="skel skel-hero"></div><div class="grid-produk">' + k + '</div></div>';
  }

  /* ---------------- HALAMAN: beranda ---------------- */
  /* Tanpa banner hero, gaya Studio menyusun hero dari produk unggulan (bisa dimatikan di admin). */
  function heroOtomatis() {
    if (!STUDIO || ST.hero_otomatis === false) return [];
    return produkTampil().slice().sort(function (a, b) { return (b.l === 'UNGGULAN') - (a.l === 'UNGGULAN') || (b.l === 'BESTSELLER') - (a.l === 'BESTSELLER') || b.d - a.d; }).slice(0, 3)
      .map(function (p) { return { produk: p, lk: '', jd: p.n, js: '', sj: p.r || (PETA.mer[p.m] || {}).n || '', tt: '', url: 'p/' + encodeURIComponent(p.s) + '/', g: '' }; });
  }
  function hero(banners) {
    if (!banners.length) banners = heroOtomatis();
    if (!banners.length) return '';
    var st = D.situs.pengaturan;
    var unggul = produkTampil().filter(function (p) { return p.ft; }).slice(0, 3);
    if (STUDIO && !unggul.length) unggul = produkTampil().slice(0, 3);
    var slides = banners.map(function (b, i) {
      var link = b.produk ? tautanProduk(b.produk) : b.url ? (/^https?:/.test(b.url) ? esc(b.url) : tautan(b.url)) : tautan('katalog/');
      var luar = /^https?:/.test(b.url || '');
      var wakil = b.produk || unggul[i % Math.max(1, unggul.length)];
      var seni = b.g ? '<picture>' + (b.gm ? '<source media="(max-width: 640px)" srcset="' + esc(media(b.gm)) + '">' : '') + '<img src="' + esc(media(b.g)) + '" data-path="' + esc(b.g) + '" alt="" ' + (i ? 'loading="lazy"' : 'fetchpriority="high"') + '></picture>'
        : STUDIO ? (wakil ? '<div class="hero-produk media-gambar' + (wakil.ft ? ' bening' : '') + '"><img src="' + esc(media(wakil.fu || wakil.f)) + '" data-path="' + esc(wakil.fu || wakil.f) + '" alt=""></div>' : '')
        : '<div class="hero-kolase">' + unggul.map(function (p, j) { return '<img src="' + esc(media(p.fu || p.f)) + '" data-path="' + esc(p.fu || p.f) + '" alt="" style="--j:' + j + '">'; }).join('') + '</div>';
      return '<div class="hero-slide' + (b.g ? ' bergambar' : '') + (i % 2 ? ' ganjil' : '') + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' dari ' + banners.length + '">' +
        '<div class="hero-seni lapis" data-lapis="1.4">' + seni + '</div><div class="hero-redup"></div>' +
        '<div class="hero-teks lapis" data-lapis="0.6">' + (b.lk ? '<span class="hero-label">' + esc(b.lk) + ' ' + ikon('zap') + '</span>' : '') +
        '<h' + (i ? '2' : '1') + ' class="hero-judul"><span class="kata">' + esc(b.jd) + '</span>' + (b.js ? '<span class="kata sorot">' + esc(b.js) + '</span>' : '') + '</h' + (i ? '2' : '1') + '>' +
        (b.sj ? '<p class="hero-sub">' + esc(b.sj) + '</p>' : '') +
        '<a class="btn btn-aksen magnet" href="' + link + '"' + (luar ? ' target="_blank" rel="noopener sponsored nofollow"' : '') + '>' + esc(b.tt || st.teks_tombol_hero || 'Lihat Produk') + ' ' + ikon('arrowR') + '</a></div></div>';
    }).join('');
    var dots = banners.length > 1 ? '<div class="hero-titik" role="tablist" aria-label="Pilih slide">' + banners.map(function (b, i) { return '<button role="tab" aria-label="Slide ' + (i + 1) + '"' + (i ? '' : ' aria-selected="true"') + ' data-ke="' + i + '"></button>'; }).join('') + '</div>' : '';
    return '<section class="hero wadah" aria-roledescription="carousel" aria-label="Promosi"><div class="hero-bingkai' + (STUDIO ? '' : ' spot') + '"><div class="hero-jalur" tabindex="0">' + slides + '</div>' + dots + '</div></section>';
  }
  function bannerPromo(b) {
    if (!b) return '';
    var st = D.situs.pengaturan, luar = /^https?:/.test(b.url || '');
    var link = b.url ? (luar ? esc(b.url) : tautan(b.url)) : tautan('promo/');
    return '<section class="wadah seksi"><a class="promo-banner' + (STUDIO ? '' : ' spot tilt') + ' reveal" href="' + link + '"' + (luar ? ' target="_blank" rel="noopener sponsored nofollow"' : '') + '>' +
      '<div class="promo-teks">' + (b.lk ? '<span class="promo-label">' + esc(b.lk) + '</span>' : '') + '<h2>' + esc(b.jd) + (b.js ? ' <em>' + esc(b.js) + '</em>' : '') + '</h2>' + (b.sj ? '<p>' + esc(b.sj) + '</p>' : '') +
      '<span class="btn btn-primer">' + esc(b.tt || st.teks_tombol_promo || 'Lihat Promo') + ' ' + ikon('arrowR') + '</span></div>' +
      (b.g ? '<div class="promo-seni">' + gambar(b.g, '', '') + '</div>' : '') + '</a></section>';
  }
  function sorotAkhir(t) { var k = String(t).trim().split(' '); if (k.length < 2) return esc(t); var a = k.pop(); return esc(k.join(' ')) + ' <span class="sorot">' + esc(a) + '</span>'; }
  function renderBeranda() {
    var st = D.situs.pengaturan, semua = produkTampil();
    var banners = D.situs.banner.filter(bannerAktif);
    var hero_ = banners.filter(function (b) { return b.j === 'hero'; });
    var promoB = banners.filter(function (b) { return b.j === 'promo'; })[0];
    var unggulan = semua.filter(function (p) { return p.l === 'UNGGULAN' || p.l === 'BESTSELLER'; }).sort(function (a, b) { return (a.l === 'UNGGULAN' ? 0 : 1) - (b.l === 'UNGGULAN' ? 0 : 1) || a.o - b.o; }).slice(0, 10);
    var terbaru = semua.slice().sort(function (a, b) { return b.d - a.d; }).slice(0, 10);
    var populer = semua.filter(function (p) { return p.pop > 0; }).sort(function (a, b) { return b.pop - a.pop || b.d - a.d; }).slice(0, 10);
    if (populer.length < 10) { var ada = {}; populer.forEach(function (p) { ada[p.id] = 1; }); terbaru.forEach(function (p) { if (populer.length < 10 && !ada[p.id]) populer.push(p); }); }
    var promo = semua.filter(diskonAktif).sort(function (a, b) { return persen(b) - persen(a); }).slice(0, 10);
    var hitung = {}; semua.forEach(function (p) { hitung[p.k] = (hitung[p.k] || 0) + 1; });
    var kategori = D.situs.kategori.filter(function (k) { return hitung[k.id]; });
    var merek = D.situs.merek.filter(function (m) { return semua.some(function (p) { return p.m === m.id; }); });
    var blok = {
      hero: function () { return hero(hero_); },
      keunggulan: function () {
        var k = (st.keunggulan || KEUNGGULAN_BAWAAN).filter(function (x) { return x && x.teks; });
        if (!STUDIO || !k.length) return '';
        return '<section class="wadah seksi-unggul" aria-label="Keunggulan"><ul class="unggul-jalur" style="--n:' + k.length + '">' + k.map(function (x) { return '<li>' + ikon(x.ikon) + '<span>' + esc(x.teks) + '</span></li>'; }).join('') + '</ul></section>';
      },
      kategori: function () {
        if (!kategori.length) return '';
        return '<section class="wadah seksi-kat" aria-label="Kategori"><div class="kat-jalur">' + kategori.map(function (k, i) {
          return '<a class="kat-item reveal" style="--i:' + i + '" href="' + tautan('katalog/', { kategori: k.s }) + '"><span class="kat-lingkar kat-w' + (i % 4) + '">' + ikon(k.i) + '</span><span>' + esc(k.n) + '</span></a>';
        }).join('') + '</div></section>';
      },
      unggulan: function () { return unggulan.length ? seksi(esc(judulSeksi('unggulan')), barisGeser(unggulan), { id: 'unggulan', link: tautan('katalog/', { urut: 'populer' }) }) : ''; },
      promo_banner: function () { return bannerPromo(promoB); },
      terbaru: function () { return terbaru.length ? seksi(esc(judulSeksi('terbaru')), barisGeser(terbaru), { id: 'terbaru', link: tautan('katalog/', { urut: 'terbaru' }) }) : ''; },
      terpopuler: function () { return populer.length ? seksi(esc(judulSeksi('terpopuler')), barisGeser(populer), { id: 'populer', link: tautan('katalog/', { urut: 'populer' }) }) : ''; },
      promo: function () { return promo.length ? seksi(sorotAkhir(judulSeksi('promo')), barisGeser(promo), { id: 'promo', link: tautan('promo/') }) : ''; },
      merek: function () {
        if (!merek.length) return '';
        var item = merek.map(function (m) { return '<a class="merek-item" href="' + tautan('katalog/', { merek: m.s }) + '">' + (m.logo ? '<img src="' + esc(media(m.logo)) + '" alt="' + esc(m.n) + '" loading="lazy">' : '<span>' + esc(m.n) + '</span>') + '</a>'; }).join('');
        var marquee = merek.length > 4 && !REDUKSI;
        return seksi(esc(judulSeksi('merek')), '<div class="merek-wadah' + (marquee ? ' berjalan' : '') + '"><div class="merek-jalur">' + item + (marquee ? '<span class="merek-salinan" aria-hidden="true">' + item.replace(/href="/g, 'tabindex="-1" href="') + '</span>' : '') + '</div></div>', { id: 'merek' });
      }
    };
    var susunan = (st.susunan_beranda || []).slice();
    if (!susunan.some(function (s) { return s.id === 'keunggulan'; })) {   // data lama belum mengenal bagian ini → taruh setelah hero
      var ih = susunan.findIndex(function (s) { return s.id === 'hero'; });
      susunan.splice(ih + 1, 0, { id: 'keunggulan', tampil: true });
    }
    var isi = susunan.filter(function (s) { return s.tampil && blok[s.id]; }).map(function (s) { return blok[s.id](); }).join('');
    if (!semua.length) isi += '<div class="wadah">' + kosong('Katalog sedang disiapkan', 'Produk akan segera tampil di sini.', '') + '</div>';
    kerangka('<div class="latar-hias" aria-hidden="true"><span></span><span></span></div>' + isi, { cariHp: true });
    pasangHero();
  }

  /* ---------------- HALAMAN: katalog ---------------- */
  var KS = null; // state katalog
  function bacaState() {
    var q = new URLSearchParams(location.search);
    var kat = PETA.katSlug[q.get('kategori') || ''] ? q.get('kategori') : '';
    var mer = (q.get('merek') || '').split(',').filter(function (s) { return PETA.merSlug[s]; });
    var num = function (v) { var n = parseInt(String(v || '').replace(/[^\d]/g, ''), 10); return isNaN(n) ? '' : n; };
    var min = num(q.get('min')), maks = num(q.get('maks'));
    if (min !== '' && maks !== '' && min > maks) { var t = min; min = maks; maks = t; }
    var urut = ['relevan', 'terbaru', 'populer', 'termurah', 'termahal', 'diskon'].indexOf(q.get('urut')) > -1 ? q.get('urut') : '';
    var hal = Math.min(50, Math.max(1, parseInt(q.get('hal'), 10) || 1));
    return { q: (q.get('q') || '').slice(0, 80), kat: kat, mer: mer, min: min, maks: maks, promo: q.get('promo') === '1', urut: urut, hal: hal };
  }
  function tulisState(s, dorong) {
    var u = new URL(location.href);
    ['q', 'kategori', 'merek', 'min', 'maks', 'promo', 'urut', 'hal'].forEach(function (k) { u.searchParams.delete(k); });
    if (s.q) u.searchParams.set('q', s.q);
    if (s.kat) u.searchParams.set('kategori', s.kat);
    if (s.mer.length) u.searchParams.set('merek', s.mer.join(','));
    if (s.min !== '') u.searchParams.set('min', s.min);
    if (s.maks !== '') u.searchParams.set('maks', s.maks);
    if (s.promo) u.searchParams.set('promo', '1');
    if (s.urut) u.searchParams.set('urut', s.urut);
    if (s.hal > 1) u.searchParams.set('hal', s.hal);
    history[dorong ? 'pushState' : 'replaceState'](null, '', u.pathname + u.search);
  }
  function saring(s) {
    var token = normal(s.q).split(' ').filter(String);
    var katId = s.kat ? PETA.katSlug[s.kat].id : '';
    var merId = s.mer.map(function (x) { return PETA.merSlug[x].id; });
    var hasil = produkTampil().filter(function (p) {
      if (katId && p.k !== katId) return false;
      if (merId.length && merId.indexOf(p.m) === -1) return false;
      var h = harga(p);
      if (s.min !== '' && h < s.min) return false;
      if (s.maks !== '' && h > s.maks) return false;
      if (s.promo && !diskonAktif(p)) return false;
      for (var i = 0; i < token.length; i++) if (p._cari.indexOf(token[i]) === -1) return false;
      return true;
    });
    var urut = s.urut || (token.length ? 'relevan' : 'terbaru');
    var skor = function (p) { var n = normal(p.n), x = 0; token.forEach(function (t) { if (n.indexOf(t) === 0) x += 3; else if (n.indexOf(t) > -1) x += 2; else x += 1; }); return x; };
    var fn = {
      relevan: function (a, b) { return skor(b) - skor(a) || b.pop - a.pop; },
      terbaru: function (a, b) { return b.d - a.d; },
      populer: function (a, b) { return b.pop - a.pop || b.d - a.d; },
      termurah: function (a, b) { return harga(a) - harga(b); },
      termahal: function (a, b) { return harga(b) - harga(a); },
      diskon: function (a, b) { return persen(b) - persen(a) || harga(a) - harga(b); }
    }[urut];
    return hasil.sort(fn);
  }
  var PER_HAL = 24;
  function renderKatalog() {
    KS = bacaState();
    var judul = KS.kat ? PETA.katSlug[KS.kat].n : (HAL === 'promo' ? 'Promo' : 'Katalog');
    var ada = {}; produkTampil().forEach(function (p) { ada[p.k] = 1; });
    var chipKat = STUDIO ? '<div class="wadah"><div class="chip-kat" role="group" aria-label="Kategori"><button type="button" data-kat="">Semua</button>' + D.situs.kategori.filter(function (k) { return ada[k.id] || k.s === KS.kat; }).map(function (k) { return '<button type="button" data-kat="' + esc(k.s) + '">' + esc(k.n) + '</button>'; }).join('') + '</div></div>' : '';
    kerangka('<div class="wadah hal-kepala"><nav class="remah" aria-label="Breadcrumb"><a href="' + tautan('') + '">Beranda</a>' + ikon('chevR') + '<span data-judul-kat>' + esc(judul) + '</span></nav>' +
      '<h1 class="hal-judul" data-judul-kat>' + esc(judul) + '</h1></div>' + chipKat +
      '<div class="wadah katalog-alat"><div class="chip-aktif" aria-live="polite"></div>' +
        '<div class="katalog-baris"><p class="jumlah-hasil" aria-live="polite"></p>' +
        '<div class="urut-wadah"><button class="btn btn-garis hanya-desk" data-buka-filter>' + ikon('sliders') + ' Filter <span class="jumlah-filter" hidden></span></button>' +
        '<label class="sr" for="urut">Urutkan</label><select id="urut" class="pilih"><option value="">Otomatis</option><option value="relevan">Paling relevan</option><option value="terbaru">Terbaru</option><option value="populer">Terpopuler</option><option value="termurah">Harga terendah</option><option value="termahal">Harga tertinggi</option><option value="diskon">Diskon terbesar</option></select></div></div></div>' +
      '<div class="wadah"><div class="hasil-katalog"></div><div class="muat-lagi"></div></div>' + dialogFilter(), { cariHp: true, tombolFilter: true, judul: judul,
      aksi: '<button class="ikon-btn" data-buka-cari aria-label="Cari" aria-expanded="false">' + ikon('search') + '</button><button class="ikon-btn" data-buka-filter aria-label="Filter">' + ikon('sliders') + '<span class="jumlah-filter" hidden></span></button>' });
    document.body.classList.toggle('cari-buka', !!KS.q || Q.get('cari') === '1');
    $('#urut').value = KS.urut;
    $('#urut').addEventListener('change', function () { KS.urut = this.value; KS.hal = 1; tulisState(KS, true); gambarKatalog(); });
    var inp = $('#cari-hp'), inpD = $('#cari-desk');
    var ketik = debounce(function (v) { KS.q = v.slice(0, 80); KS.hal = 1; tulisState(KS, false); gambarKatalog(); }, 250);
    [inp, inpD].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', function () { var v = this.value; [inp, inpD].forEach(function (o) { if (o && o !== el) o.value = v; }); ketik(v); });
      el.form.addEventListener('submit', function (e) { e.preventDefault(); el.blur(); });
    });
    pasangFilter();
    gambarKatalog();
    // Tombol filter/cari dari halaman lain: buka sekali, lalu bersihkan alamatnya.
    if (Q.get('filter') === '1' || Q.get('cari') === '1') {
      var buka = Q.get('filter') === '1' ? '[data-buka-filter]' : '';
      Q.delete('filter'); Q.delete('cari');
      var u = new URL(location.href); u.searchParams.delete('filter'); u.searchParams.delete('cari'); history.replaceState(null, '', u.pathname + u.search);
      if (buka) { var tb = $(buka); if (tb) tb.click(); } else if (inp) inp.focus();
    }
  }
  function gambarKatalog() {
    var hasil = saring(KS), wadah = $('.hasil-katalog'), tampil = hasil.slice(0, KS.hal * PER_HAL);
    $('.jumlah-hasil').textContent = hasil.length + ' produk';
    var jd = KS.kat ? PETA.katSlug[KS.kat].n : 'Katalog';
    $$('[data-judul-kat], .bilah-judul').forEach(function (el) { el.textContent = jd; });
    document.title = jd + ' — ' + D.situs.pengaturan.nama_situs;
    $$('.chip-kat [data-kat]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-kat') === KS.kat); });
    var chips = [];
    if (KS.q) chips.push(['q', '"' + KS.q + '"']);
    if (KS.kat && !STUDIO) chips.push(['kat', PETA.katSlug[KS.kat].n]);
    KS.mer.forEach(function (m) { chips.push(['mer:' + m, PETA.merSlug[m].n]); });
    if (KS.min !== '' || KS.maks !== '') chips.push(['harga', (KS.min !== '' ? rupiah(KS.min) : 'Rp0') + ' – ' + (KS.maks !== '' ? rupiah(KS.maks) : '∞')]);
    if (KS.promo) chips.push(['promo', 'Hanya promo']);
    $('.chip-aktif').innerHTML = chips.map(function (c) { return '<button class="chip" data-hapus="' + esc(c[0]) + '">' + esc(c[1]) + ' ' + ikon('x') + '</button>'; }).join('') + (chips.length > 1 ? '<button class="chip-reset" data-hapus="semua">Hapus semua</button>' : '');
    var nf = (KS.kat ? 1 : 0) + KS.mer.length + (KS.min !== '' || KS.maks !== '' ? 1 : 0) + (KS.promo ? 1 : 0);
    $$('.jumlah-filter').forEach(function (el) { el.textContent = nf; el.hidden = !nf; });
    if (!hasil.length) {
      var saran = produkTampil().slice().sort(function (a, b) { return b.pop - a.pop || b.d - a.d; }).slice(0, 6);
      wadah.innerHTML = kosong('Produk tidak ditemukan', 'Coba kata kunci lain atau hapus filter.', '<button class="btn btn-aksen" data-hapus="semua">Hapus Filter</button>') +
        (saran.length ? '<h2 class="sub-judul">Mungkin kamu suka</h2>' + grid(saran) : '');
      $('.muat-lagi').innerHTML = '';
    } else {
      wadah.innerHTML = grid(tampil);
      $('.muat-lagi').innerHTML = hasil.length > tampil.length ? '<button class="btn btn-garis lebar" data-muat-lagi>Muat lebih banyak (' + (hasil.length - tampil.length) + ' lagi)</button>' : '';
    }
    Fav.segarkanUI();
    efek(wadah);
  }
  // Tombol kaca pembesar (HP): buka/tutup kolom pencarian di beranda dan katalog
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-buka-cari]'); if (!b) return;
    var on = document.body.classList.toggle('cari-buka'); b.setAttribute('aria-expanded', on);
    if (on && $('#cari-hp')) $('#cari-hp').focus();
  });
  document.addEventListener('click', function (e) {
    if (!KS) return;
    var ck = e.target.closest('.chip-kat [data-kat]');
    if (ck) { KS.kat = ck.getAttribute('data-kat'); KS.hal = 1; tulisState(KS, true); gambarKatalog(); }
    var h = e.target.closest('[data-hapus]');
    if (h) {
      var k = h.getAttribute('data-hapus');
      if (k === 'semua') KS = { q: '', kat: '', mer: [], min: '', maks: '', promo: false, urut: KS.urut, hal: 1 };
      else if (k === 'q') KS.q = '';
      else if (k === 'kat') KS.kat = '';
      else if (k === 'harga') { KS.min = ''; KS.maks = ''; }
      else if (k === 'promo') KS.promo = false;
      else if (k.indexOf('mer:') === 0) KS.mer = KS.mer.filter(function (m) { return m !== k.slice(4); });
      KS.hal = 1;
      $$('#cari-hp, #cari-desk').forEach(function (el) { el.value = KS.q; });
      tulisState(KS, true); gambarKatalog();
    }
    if (e.target.closest('[data-muat-lagi]')) { KS.hal++; tulisState(KS, false); var n = $$('.hasil-katalog .kartu').length; gambarKatalog(); var el = $$('.hasil-katalog .kartu')[n]; if (el) { var a = el.querySelector('a'); if (a) a.focus({ preventScroll: true }); } }
  });
  window.addEventListener('popstate', function () { if (KS && (HAL === 'katalog')) { KS = bacaState(); $$('#cari-hp, #cari-desk').forEach(function (el) { el.value = KS.q; }); var u = $('#urut'); if (u) u.value = KS.urut; gambarKatalog(); } });

  function dialogFilter() {
    var kat = D.situs.kategori.map(function (k) { return '<label class="pil"><input type="radio" name="f-kat" value="' + esc(k.s) + '"><span>' + esc(k.n) + '</span></label>'; }).join('');
    var mer = D.situs.merek.map(function (m) { return '<label class="cek"><input type="checkbox" name="f-mer" value="' + esc(m.s) + '"><span>' + esc(m.n) + '</span></label>'; }).join('');
    var cepat = [['', 500000, '< 500rb'], [500000, 1000000, '500rb–1jt'], [1000000, 3000000, '1–3jt'], [3000000, '', '> 3jt']];
    return '<dialog class="lembar" id="dlg-filter" aria-labelledby="judul-filter"><form method="dialog" class="lembar-isi">' +
      '<div class="lembar-pegangan" aria-hidden="true"></div><div class="lembar-kepala"><h2 id="judul-filter">Filter</h2><button class="ikon-btn" value="batal" aria-label="Tutup">' + ikon('x') + '</button></div>' +
      '<div class="lembar-badan"><fieldset><legend>Kategori</legend><div class="pil-wadah"><label class="pil"><input type="radio" name="f-kat" value="" checked><span>Semua</span></label>' + kat + '</div></fieldset>' +
      (mer ? '<fieldset><legend>Merek</legend><div class="cek-wadah">' + mer + '</div></fieldset>' : '') +
      '<fieldset><legend>Rentang Harga</legend><div class="harga-input"><label><span>Min</span><input inputmode="numeric" name="f-min" placeholder="Rp0" autocomplete="off"></label><span aria-hidden="true">—</span><label><span>Maks</span><input inputmode="numeric" name="f-maks" placeholder="Tanpa batas" autocomplete="off"></label></div>' +
      '<div class="pil-wadah">' + cepat.map(function (c) { return '<button type="button" class="pil-btn" data-cepat="' + c[0] + '|' + c[1] + '">' + c[2] + '</button>'; }).join('') + '</div></fieldset>' +
      '<label class="sakelar"><input type="checkbox" name="f-promo"><span class="sakelar-trek"></span><span>Hanya promo</span></label></div>' +
      '<div class="lembar-kaki"><button type="button" class="btn btn-hantu" data-reset-filter>Reset</button><button class="btn btn-aksen" value="terapkan" data-terapkan>Terapkan</button></div></form></dialog>';
  }
  var bukaFilter = null;   // selalu menunjuk dialog yang sedang tampil (dulu pendengar klik menumpuk tiap render ulang)
  document.addEventListener('click', function (e) { if (bukaFilter && e.target.closest('[data-buka-filter]')) bukaFilter(); });
  function pasangFilter() {
    var dlg = $('#dlg-filter'), f = dlg.querySelector('form');
    var angka = function (v) { var n = parseInt(String(v || '').replace(/[^\d]/g, ''), 10); return isNaN(n) ? '' : n; };
    var fmt = function (el) { var n = angka(el.value); el.value = n === '' ? '' : new Intl.NumberFormat('id-ID').format(n); };
    var draf = function () {
      var min = angka(f['f-min'].value), maks = angka(f['f-maks'].value);
      if (min !== '' && maks !== '' && min > maks) { var t = min; min = maks; maks = t; }
      return { q: KS.q, kat: f.querySelector('[name=f-kat]:checked').value, mer: $$('[name=f-mer]:checked', f).map(function (x) { return x.value; }), min: min, maks: maks, promo: f['f-promo'].checked, urut: KS.urut, hal: 1 };
    };
    var hitung = function () { $('[data-terapkan]', dlg).textContent = 'Terapkan (' + saring(draf()).length + ')'; };
    var isi = function () {
      $$('[name=f-kat]', f).forEach(function (x) { x.checked = x.value === KS.kat; });
      $$('[name=f-mer]', f).forEach(function (x) { x.checked = KS.mer.indexOf(x.value) > -1; });
      f['f-min'].value = KS.min === '' ? '' : KS.min; f['f-maks'].value = KS.maks === '' ? '' : KS.maks;
      fmt(f['f-min']); fmt(f['f-maks']); f['f-promo'].checked = KS.promo; hitung();
    };
    bukaFilter = function () { if (dlg.isConnected && !dlg.open) { isi(); dlg.showModal(); } };
    f.addEventListener('input', function (e) { if (e.target.name === 'f-min' || e.target.name === 'f-maks') fmt(e.target); hitung(); });
    f.addEventListener('click', function (e) {
      var c = e.target.closest('[data-cepat]');
      if (c) { var x = c.getAttribute('data-cepat').split('|'); f['f-min'].value = x[0]; f['f-maks'].value = x[1]; fmt(f['f-min']); fmt(f['f-maks']); hitung(); }
      if (e.target.closest('[data-reset-filter]')) { $$('[name=f-kat]', f)[0].checked = true; $$('[name=f-mer]', f).forEach(function (x) { x.checked = false; }); f['f-min'].value = ''; f['f-maks'].value = ''; f['f-promo'].checked = false; hitung(); }
    });
    dlg.addEventListener('close', function () {
      if (dlg.returnValue === 'terapkan') { KS = draf(); tulisState(KS, true); gambarKatalog(); window.scrollTo({ top: 0, behavior: REDUKSI ? 'auto' : 'smooth' }); }
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close('batal'); });
  }

  /* ---------------- HALAMAN: promo, kategori, favorit ---------------- */
  function renderPromo() {
    var list = produkTampil().filter(diskonAktif).sort(function (a, b) { return persen(b) - persen(a); });
    kerangka('<div class="wadah hal-kepala"><nav class="remah" aria-label="Breadcrumb"><a href="' + tautan('') + '">Beranda</a>' + ikon('chevR') + '<span>Promo</span></nav>' +
      '<div class="promo-kepala reveal spot"><span class="promo-label">' + ikon('zap') + ' DISKON AKTIF</span><h1 class="hal-judul">Promo <span class="sorot">Spesial</span></h1><p>' + list.length + ' produk sedang diskon. Harga final mengikuti Shopee.</p></div></div>' +
      '<div class="wadah">' + (list.length ? grid(list) : kosong('Belum ada promo', 'Pantau terus, promo baru akan muncul di sini.', '<a class="btn btn-aksen" href="' + tautan('katalog/') + '">Jelajahi Katalog</a>')) + '</div>', { judul: 'Promo' });
  }
  function renderKategori() {
    var hitung = {}; produkTampil().forEach(function (p) { hitung[p.k] = (hitung[p.k] || 0) + 1; });
    var isi = D.situs.kategori.map(function (k, i) {
      return '<a class="kat-ubin spot tilt reveal" style="--i:' + i + '" href="' + tautan('katalog/', { kategori: k.s }) + '"><span class="kat-lingkar kat-w' + (i % 4) + '">' + ikon(k.i) + '</span><b>' + esc(k.n) + '</b><small>' + (hitung[k.id] || 0) + ' produk</small></a>';
    }).join('');
    kerangka('<div class="wadah hal-kepala"><nav class="remah" aria-label="Breadcrumb"><a href="' + tautan('') + '">Beranda</a>' + ikon('chevR') + '<span>Kategori</span></nav><h1 class="hal-judul">Kategori</h1></div><div class="wadah"><div class="grid-kat">' + isi + '</div></div>', { judul: 'Kategori' });
  }
  function renderFavorit() {
    Fav.bersihkan();
    var list = Fav.daftar().map(function (id) { return PETA.produk[id]; }).filter(Boolean);
    kerangka('<div class="wadah hal-kepala"><nav class="remah" aria-label="Breadcrumb"><a href="' + tautan('') + '">Beranda</a>' + ikon('chevR') + '<span>Favorit</span></nav><h1 class="hal-judul">Favorit Saya <span class="hitung">' + list.length + '</span></h1><p class="catatan-kecil">Favorit tersimpan di perangkat ini.</p></div>' +
      '<div class="wadah">' + (list.length ? grid(list) : kosong('Belum ada favorit', 'Tekan ikon hati di produk untuk menyimpannya.', '<a class="btn btn-aksen" href="' + tautan('katalog/') + '">Jelajahi Katalog</a>')) + '</div>', { judul: 'Favorit' });
  }

  /* ---------------- HALAMAN: detail produk ---------------- */
  function markdown(s) {
    var baris = esc(s).split(/\n/), out = [], ul = false, para = [];
    var inline = function (t) { return t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>'); };
    var tutupPara = function () { if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; } };
    baris.forEach(function (b) {
      var m = b.match(/^\s*[-•]\s+(.*)$/);
      if (m) { tutupPara(); if (!ul) { out.push('<ul>'); ul = true; } out.push('<li>' + inline(m[1]) + '</li>'); return; }
      if (ul) { out.push('</ul>'); ul = false; }
      if (!b.trim()) tutupPara(); else para.push(b);
    });
    tutupPara(); if (ul) out.push('</ul>');
    return out.join('');
  }
  function cariProdukDariUrl() {
    var inline = $('#data-produk');
    if (inline) { try { var o = JSON.parse(inline.textContent); if (o && PETA.produk[o.id]) return PETA.produk[o.id]; } catch (e) { } }
    var slug = Q.get('s');
    if (!slug) { var jl = location.pathname; try { jl = decodeURIComponent(jl); } catch (e) { } var m = jl.match(/\/p\/([^\/]+)\/?$/); slug = m ? m[1] : ''; }
    var hasil = null;
    D.katalog.produk.forEach(function (p) { if (p.s === slug) hasil = p; });
    return { slug: slug, produk: hasil };
  }
  function renderDetail() {
    var cari = cariProdukDariUrl(), p = cari && cari.id ? cari : cari.produk;
    if (!p) {
      var slug = cari.slug;
      if (slug && !PRATINJAU) {   // slug lama → alihkan
        var urutan = RENDER_KE;   // data yang lebih baru bisa tiba lebih dulu; jangan menimpa halaman yang sudah benar
        return fetchJSON(BASE + 'data/detail.json?v=' + encodeURIComponent(D.cap || D.v)).then(function (all) {
          if (urutan !== RENDER_KE) return;
          var ke = null; Object.keys(all).forEach(function (id) { if ((all[id].sl || []).indexOf(slug) > -1 && PETA.produk[id]) ke = PETA.produk[id]; });
          if (ke) location.replace(tautanProduk(ke)); else renderTidakAda(slug);
        }).catch(function () { if (urutan === RENDER_KE) renderTidakAda(slug); });
      }
      return renderTidakAda(slug);
    }
    var mer = PETA.mer[p.m] || {}, kat = PETA.kat[p.k] || {};
    var hc = diskonAktif(p) ? p.hc : 0, ps = persen(p), b = badge(p), cek = hariLalu(p.cek);
    document.title = p.n + ' — ' + D.situs.pengaturan.nama_situs;
    kerangka('<div class="wadah detail-wadah"><nav class="remah" aria-label="Breadcrumb"><a href="' + tautan('') + '">Beranda</a>' + ikon('chevR') + '<a href="' + tautan('katalog/', { kategori: kat.s }) + '">' + esc(kat.n || 'Katalog') + '</a>' + ikon('chevR') + '<span aria-current="page">' + esc(p.n) + '</span></nav>' +
      '<div class="detail-grid"><div class="galeri" data-galeri><div class="galeri-utama spot"><div class="galeri-jalur" tabindex="0" aria-label="Foto produk"></div>' + (b ? '<span class="badge badge-' + b.k + '">' + esc(b.t) + '</span>' : '') + '<div class="galeri-titik"></div></div><div class="galeri-thumb" role="tablist" aria-label="Pilih foto"></div></div>' +
      '<div class="detail-info"><div class="detail-meta"><a class="detail-merek" href="' + tautan('katalog/', { merek: mer.s }) + '">' + esc(mer.n || '') + '</a>' +
        (p.rt !== '' && p.rt != null ? '<span class="kartu-rating">' + ikon('star', 'bintang') + '<b>' + String(p.rt).replace('.', ',') + '</b>' + (p.tj ? ' · ' + esc(p.tj) + ' terjual' : '') + ' di Shopee</span>' : '') + '</div>' +
        '<div class="detail-baris"><h1 class="detail-nama">' + esc(p.n) + '</h1>' + (p.r ? '<p class="detail-ringkas">' + esc(p.r) + '</p>' : '') +
        '<div class="detail-harga"><b>' + rupiah(harga(p)) + '</b>' + (hc ? '<s>' + rupiah(hc) + '</s><span class="chip-diskon">-' + ps + '%</span>' : '') + '</div></div>' +
        (hc && p.ps ? '<p class="promo-hitung">' + ikon('clock') + ' Promo berakhir ' + sisaWaktu(p.ps) + '</p>' : '') +
        '<p class="catatan-harga">' + ikon('info') + (cek !== null ? 'Harga dicek ' + (cek === 0 ? 'hari ini' : cek + ' hari lalu') + '. ' : '') + 'Harga final mengikuti Shopee.</p>' +
        '<div class="aksi-beli"><button class="ikon-btn ikon-garis" data-bagikan aria-label="Bagikan">' + ikon('share') + '</button>' +
        (STUDIO ? '<button class="btn btn-garis btn-simpan" data-fav="' + p.id + '" aria-pressed="false">' + ikon('heart') + '<span data-fav-teks>Simpan</span></button>'
          : '<button class="ikon-btn ikon-garis kartu-fav-detail" data-fav="' + p.id + '" aria-pressed="false" aria-label="Simpan ke favorit">' + ikon('heart') + '</button>') +
        '<a class="btn btn-aksen btn-beli magnet" href="' + esc(p.u) + '" target="_blank" rel="noopener sponsored nofollow" data-beli="' + p.id + '">' + ikon('bag') + '<span class="teks-beli">' + esc(D.situs.pengaturan.teks_tombol_beli || 'Beli di Shopee') + '</span>' + ikon('arrowR') + '</a></div>' +
        '<div class="detail-tab" data-tab-wadah><div class="tab-daftar" role="tablist" aria-label="Informasi produk"></div><div class="tab-isi"></div></div>' +
      '</div></div><div class="detail-serupa"></div></div>', { judul: '', tanpaNav: true,
      aksi: '<button class="ikon-btn" data-bagikan aria-label="Bagikan">' + ikon('share') + '</button><button class="ikon-btn kartu-fav-detail" data-fav="' + p.id + '" aria-pressed="false" aria-label="Simpan ke favorit">' + ikon('heart') + '</button>' });
    var tabWadah = $('[data-tab-wadah]');
    tabWadah.querySelector('.tab-isi').innerHTML = '<div class="skel skel-baris"></div><div class="skel skel-baris"></div><div class="skel skel-baris pendek"></div>';
    galeri([{ u: p.fu || p.f, t: p.f, transparan: p.ft }], p.n);
    var serupa = produkTampil().filter(function (x) { return x.k === p.k && x.id !== p.id; }).sort(function (a, b) { return b.pop - a.pop || b.d - a.d; }).slice(0, 8);
    if (serupa.length) $('.detail-serupa').innerHTML = seksi(esc(judulSeksi('serupa')), barisGeser(serupa), { id: 'serupa', link: tautan('katalog/', { kategori: kat.s }), kelas: 'tanpa-wadah' });
    saatAktif(function () { Lacak.lihat(p.id); });
    muatDetail(p.id).then(function (d) {
      d = d || { ds: '', sp: [], v: '', f: [] };
      if (d.f && d.f.length) galeri(d.f, p.n);
      var tabs = [];
      if (d.ds) tabs.push(['deskripsi', 'Deskripsi', '<div class="prosa">' + markdown(d.ds) + '</div>']);
      if (d.sp && d.sp.length) tabs.push(['spek', 'Spesifikasi', '<table class="tabel-spek"><caption class="sr">Spesifikasi ' + esc(p.n) + '</caption><tbody>' + d.sp.map(function (s) { return '<tr><th scope="row">' + esc(s.k) + '</th><td>' + esc(s.v) + '</td></tr>'; }).join('') + '</tbody></table>']);
      if (d.v) tabs.push(['video', 'Video', '<button class="video-fasad" data-video="' + esc(d.v) + '" aria-label="Putar video ' + esc(p.n) + '"><img src="https://i.ytimg.com/vi/' + esc(d.v) + '/hqdefault.jpg" alt="" loading="lazy"><span class="video-putar">' + ikon('play') + '</span></button>']);
      if (!tabs.length) { tabWadah.innerHTML = ''; return; }
      tabWadah.querySelector('.tab-daftar').innerHTML = tabs.map(function (t, i) { return '<button role="tab" id="tab-' + t[0] + '" aria-controls="panel-' + t[0] + '" aria-selected="' + (i === 0) + '" tabindex="' + (i ? -1 : 0) + '">' + t[1] + '</button>'; }).join('');
      tabWadah.querySelector('.tab-isi').innerHTML = tabs.map(function (t, i) { return '<div role="tabpanel" id="panel-' + t[0] + '" aria-labelledby="tab-' + t[0] + '"' + (i ? ' hidden' : '') + '>' + t[2] + '</div>'; }).join('');
      tabWadah.addEventListener('click', function (e) { var t = e.target.closest('[role=tab]'); if (t) pilihTab(tabWadah, t); });
      tabWadah.addEventListener('keydown', function (e) {
        var t = e.target.closest('[role=tab]'); if (!t || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
        var all = $$('[role=tab]', tabWadah), i = all.indexOf(t), n = all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length];
        pilihTab(tabWadah, n); n.focus();
      });
    }).catch(function () { tabWadah.querySelector('.tab-isi').innerHTML = '<p class="catatan-kecil">Detail belum bisa dimuat. Muat ulang halaman.</p>'; });
    efek(app);
  }
  function pilihTab(w, t) {
    $$('[role=tab]', w).forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    $$('[role=tabpanel]', w).forEach(function (pn) { pn.hidden = pn.id !== t.getAttribute('aria-controls'); });
  }
  function sisaWaktu(ms) {
    var d = ms - Date.now(); if (d <= 0) return 'hari ini';
    var hari = Math.floor(d / 864e5), jam = Math.floor(d % 864e5 / 36e5);
    return hari ? 'dalam ' + hari + ' hari' + (jam ? ' ' + jam + ' jam' : '') : 'dalam ' + Math.max(1, jam) + ' jam';
  }
  function galeri(foto, nama) {
    var g = $('[data-galeri]'); if (!g) return;
    var jalur = $('.galeri-jalur', g), thumb = $('.galeri-thumb', g), titik = $('.galeri-titik', g);
    jalur.innerHTML = foto.map(function (f, i) { return '<figure class="galeri-slide media-gambar' + (f.transparan ? ' melayang' : '') + '"><button class="galeri-zoom" data-zoom="' + i + '" aria-label="Perbesar foto ' + (i + 1) + '">' + gambar(f.u, nama + ' — foto ' + (i + 1), '', i ? '' : 'fetchpriority="high"') + '</button></figure>'; }).join('');
    thumb.innerHTML = foto.length > 1 ? foto.map(function (f, i) { return '<button role="tab" aria-selected="' + (i === 0) + '" aria-label="Foto ' + (i + 1) + '" data-ke="' + i + '">' + gambar(f.t || f.u, '', '') + '</button>'; }).join('') : '';
    titik.innerHTML = foto.length > 1 ? foto.map(function (f, i) { return '<span' + (i ? '' : ' class="aktif"') + '></span>'; }).join('') : '';
    var tandai = function (i) { $$('button', thumb).forEach(function (b, j) { b.setAttribute('aria-selected', j === i); }); $$('span', titik).forEach(function (s, j) { s.classList.toggle('aktif', j === i); }); };
    if (ioJalan) $$('.galeri-slide.melayang', jalur).forEach(function (el) { ioJalan.observe(el); });
    jalur.onscroll = debounce(function () { tandai(Math.round(jalur.scrollLeft / jalur.clientWidth)); }, 60);
    thumb.onclick = function (e) { var b = e.target.closest('[data-ke]'); if (!b) return; var i = +b.getAttribute('data-ke'); jalur.scrollTo({ left: i * jalur.clientWidth, behavior: REDUKSI ? 'auto' : 'smooth' }); tandai(i); };
    jalur.onclick = function (e) { var z = e.target.closest('[data-zoom]'); if (z) zoom(foto, +z.getAttribute('data-zoom'), nama); };
  }
  function zoom(foto, i, nama) {
    var d = document.createElement('dialog'); d.className = 'zoom';
    d.innerHTML = '<button class="ikon-btn zoom-tutup" aria-label="Tutup">' + ikon('x') + '</button>' + (foto.length > 1 ? '<button class="ikon-btn zoom-nav kiri" aria-label="Sebelumnya">' + ikon('chevL') + '</button><button class="ikon-btn zoom-nav kanan" aria-label="Berikutnya">' + ikon('chevR') + '</button>' : '') + '<img alt="">';
    document.body.appendChild(d);
    var img = $('img', d), set = function () { img.src = media(foto[i].u); img.setAttribute('data-path', foto[i].u); img.removeAttribute('data-cadangan'); img.removeAttribute('data-ulang'); img.alt = nama + ' — foto ' + (i + 1); };
    set();
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('.zoom-tutup')) d.close();
      if (e.target.closest('.kiri')) { i = (i + foto.length - 1) % foto.length; set(); }
      if (e.target.closest('.kanan')) { i = (i + 1) % foto.length; set(); }
    });
    d.addEventListener('close', function () { d.remove(); });
    d.showModal();
  }
  document.addEventListener('click', function (e) {
    var v = e.target.closest('[data-video]');
    if (v) {
      var id = v.getAttribute('data-video'); if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      f.title = 'Video produk'; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.className = 'video-bingkai';
      v.replaceWith(f);
    }
    if (e.target.closest('[data-bagikan]')) bagikan();
  });
  function bagikan() {
    var p = cariProdukDariUrl(); p = p && p.id ? p : p.produk; if (!p) return;
    var url = tautanAbsolut(p) + '?src=share', judul = p.n, teks = p.n + ' — ' + rupiah(harga(p));
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: judul, text: teks, url: url }).catch(function () { }); return; }
    var d = document.createElement('dialog'); d.className = 'lembar lembar-kecil';
    var en = encodeURIComponent;
    var opsi = [
      ['whatsapp', 'WhatsApp', 'https://wa.me/?text=' + en(teks + ' ' + url)],
      ['telegram', 'Telegram', 'https://t.me/share/url?url=' + en(url) + '&text=' + en(teks)],
      ['facebook', 'Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + en(url)],
      ['x_', 'X', 'https://x.com/intent/post?url=' + en(url) + '&text=' + en(teks)]
    ];
    d.innerHTML = '<div class="lembar-isi"><div class="lembar-kepala"><h2>Bagikan</h2><button class="ikon-btn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div><div class="bagi-grid">' +
      opsi.map(function (o) { return '<a href="' + o[2] + '" target="_blank" rel="noopener">' + ikon(o[0]) + o[1] + '</a>'; }).join('') + '<button data-salin>' + ikon('copy') + 'Salin link</button></div></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-tutup]')) d.close();
      if (e.target.closest('[data-salin]')) {
        var ok = function () { toast('Link disalin'); d.close(); };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, function () { prompt('Salin link:', url); });
        else { prompt('Salin link:', url); d.close(); }
      }
    });
    d.addEventListener('close', function () { d.remove(); });
    d.showModal();
  }
  function renderTidakAda(slug) {
    var mirip = [];
    if (slug) { var t = normal(slug.replace(/-/g, ' ')).split(' ')[0]; mirip = produkTampil().filter(function (p) { return t && p._cari.indexOf(t) > -1; }).slice(0, 8); }
    kerangka('<div class="wadah">' + kosong(slug ? 'Produk tidak tersedia' : 'Halaman tidak ditemukan', slug ? 'Produk ini sudah tidak dijual atau alamatnya berubah.' : 'Alamat yang kamu buka tidak ada.', '<a class="btn btn-aksen" href="' + tautan('') + '">Kembali ke Beranda</a>') +
      (mirip.length ? '<h2 class="sub-judul">Mungkin yang kamu cari</h2>' + grid(mirip) : '') + '</div>', { cariHp: true, judul: slug ? 'Produk' : 'Tidak ditemukan' });
    efek(app);
  }
  function render404() {
    var m = location.pathname.match(/\/p\/([^\/]+)\/?$/);
    if (m) { HAL = 'detail'; return renderDetail(); }
    kerangka('<div class="wadah"><div class="kosong reveal"><p class="angka-404">404</p><h1>Halaman tidak ditemukan</h1><p>Coba cari produk yang kamu mau.</p>' + kotakCari('', 'cari-404') + '<a class="btn btn-aksen" href="' + tautan('') + '">Kembali ke Beranda</a></div></div>');
  }

  /* ---------------- efek visual (vanilla, tanpa pustaka) ---------------- */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('masuk'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  // Deretan merek hanya berjalan saat terlihat; di luar layar ia tetap memaksa hitung ulang tiap bingkai
  var ioJalan = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('diam', !e.isIntersecting); }); }) : null;
  function efek(akar) {
    if (ioJalan) $$('.merek-wadah.berjalan, .galeri-slide.melayang, .hero-produk.bening', akar).forEach(function (el) { ioJalan.observe(el); });
    $$('.reveal:not(.masuk)', akar).forEach(function (el) { if (io && !REDUKSI && !BINGKAI) io.observe(el); else el.classList.add('masuk'); });
  }
  if (HALUS && !REDUKSI) {
    var tiltEl = null, raf = 0, px = 0, py = 0;
    document.addEventListener('pointermove', function (e) {
      var spot = e.target.closest('.kartu, .spot');
      if (spot) { var r = spot.getBoundingClientRect(); spot.style.setProperty('--mx', (e.clientX - r.left) + 'px'); spot.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
      var t = document.documentElement.classList.contains('tanpa-tilt') ? null : e.target.closest('.kartu:not(.kartu-skel), .tilt');
      if (tiltEl && tiltEl !== t) { tiltEl.style.transform = ''; tiltEl.classList.remove('miring'); }
      tiltEl = t;
      if (t) {
        var b = t.getBoundingClientRect(); px = (e.clientX - b.left) / b.width - 0.5; py = (e.clientY - b.top) / b.height - 0.5;
        if (!raf) raf = requestAnimationFrame(function () { raf = 0; if (!tiltEl) return; var maks = tiltEl.classList.contains('tilt') ? 4 : 8; tiltEl.classList.add('miring'); tiltEl.style.transform = 'perspective(900px) rotateX(' + (-py * maks).toFixed(2) + 'deg) rotateY(' + (px * maks).toFixed(2) + 'deg) translateY(-4px)'; });
      }
      var m = e.target.closest('.magnet');
      $$('.magnet.tarik').forEach(function (x) { if (x !== m) { x.style.transform = ''; x.classList.remove('tarik'); } });
      if (m) { var mb = m.getBoundingClientRect(); m.classList.add('tarik'); m.style.transform = 'translate(' + ((e.clientX - mb.left - mb.width / 2) * 0.18).toFixed(1) + 'px,' + ((e.clientY - mb.top - mb.height / 2) * 0.25).toFixed(1) + 'px)'; }
    }, { passive: true });
    document.addEventListener('pointerleave', function () { if (tiltEl) { tiltEl.style.transform = ''; tiltEl = null; } });
  }
  var heroTimer = 0;
  function pasangHero() {
    clearInterval(heroTimer);   // render ulang tidak meninggalkan pewaktu lama
    var h = $('.hero'); if (!h) return;
    var jalur = $('.hero-jalur', h), titik = $$('.hero-titik button', h), slide = $$('.hero-slide', h), n = slide.length, i = 0, jeda = false;
    if (n < 2) return pasangLapis(h);
    var posisi = function (k) { return slide[k].offsetLeft - slide[0].offsetLeft; };
    var dekat = function () { var x = jalur.scrollLeft, a = 0; if (x + jalur.clientWidth >= jalur.scrollWidth - 2) return n - 1; slide.forEach(function (s, k) { if (Math.abs(posisi(k) - x) < Math.abs(posisi(a) - x)) a = k; }); return a; };
    var tandai = function (k) { titik.forEach(function (b, j) { b.setAttribute('aria-selected', j === k); }); };
    var ke = function (k) { i = (k + n) % n; jalur.scrollTo({ left: posisi(i), behavior: REDUKSI ? 'auto' : 'smooth' }); tandai(i); };
    jalur.addEventListener('scroll', debounce(function () { i = dekat(); tandai(i); }, 80), { passive: true });
    titik.forEach(function (b) { b.addEventListener('click', function () { ke(+b.getAttribute('data-ke')); }); });
    if (!REDUKSI && !BINGKAI) {
      var jalan = function () { heroTimer = setInterval(function () { if (!jeda && document.visibilityState === 'visible' && h.getBoundingClientRect().bottom > 0) ke(i + 1); }, 5000); };
      ['pointerenter', 'focusin', 'touchstart'].forEach(function (ev) { h.addEventListener(ev, function () { jeda = true; }, { passive: true }); });
      ['pointerleave', 'focusout'].forEach(function (ev) { h.addEventListener(ev, function () { jeda = false; }); });
      h.addEventListener('touchend', function () { setTimeout(function () { jeda = false; }, 4000); }, { passive: true });
      jalan();
    }
    pasangLapis(h);
    jalur.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); ke(i + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); ke(i - 1); } });
  }
  function pasangLapis(h) {
    if (HALUS && !REDUKSI) {
      h.addEventListener('pointermove', function (e) {
        var r = h.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        $$('.lapis', h).forEach(function (l) { var f = +l.getAttribute('data-lapis') * 10; l.style.transform = 'translate3d(' + (-x * f).toFixed(1) + 'px,' + (-y * f).toFixed(1) + 'px,0)'; });
      });
      h.addEventListener('pointerleave', function () { $$('.lapis', h).forEach(function (l) { l.style.transform = ''; }); });
    }
  }
  // Menu bawah mengecil saat digulir ke bawah, kembali penuh saat digulir ke atas atau di puncak halaman
  var gulirAkhir = 0, gulirAntre = false;
  window.addEventListener('scroll', function () {
    if (gulirAntre) return; gulirAntre = true;
    requestAnimationFrame(function () {
      gulirAntre = false;
      var y = Math.max(0, window.scrollY);
      if (y < gulirAkhir) y = Math.min(y, Math.max(0, document.documentElement.scrollHeight - window.innerHeight));   // abaikan pantulan iOS di ujung halaman
      if (y > 40 && Math.abs(y - gulirAkhir) < 8) return;   // getaran kecil jari tidak dihitung
      var nb = $('.nav-bawah'); if (nb) nb.classList.toggle('kecil', y > 40 && y > gulirAkhir);   // kelas di menu saja, bukan di <html>, agar gaya seluruh halaman tidak dihitung ulang
      gulirAkhir = y;
    });
  }, { passive: true });
  // Tombol kembali: ke halaman sebelumnya bila masih di situs ini, selain itu ke beranda
  document.addEventListener('click', function (e) {
    var k = e.target.closest('[data-kembali]'); if (!k || e.ctrlKey || e.metaKey) return;
    var asal = ''; try { asal = new URL(document.referrer).origin; } catch (x) { }
    if (asal === location.origin && history.length > 1) { e.preventDefault(); history.back(); }
  });
  // Laci menu
  document.addEventListener('click', function (e) {
    var buka = e.target.closest('[data-laci]'), tutup = e.target.closest('[data-tutup-laci]');
    var laci = $('#laci');
    if (buka && laci) { laci.hidden = false; requestAnimationFrame(function () { laci.classList.add('buka'); }); buka.setAttribute('aria-expanded', 'true'); document.body.classList.add('kunci-gulir'); var t = $('.laci-panel a', laci); if (t) t.focus(); }
    if (tutup && laci) tutupLaci();
  });
  function tutupLaci() {
    var laci = $('#laci'); if (!laci || laci.hidden) return;
    laci.classList.remove('buka'); document.body.classList.remove('kunci-gulir');
    var b = $('[data-laci]'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); }
    setTimeout(function () { laci.hidden = true; }, 250);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') tutupLaci(); });
  // Kirim pencarian dari beranda/halaman lain → katalog
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-cari]'); if (!f || HAL === 'katalog') return;
    e.preventDefault();
    var q = (f.q.value || '').trim();
    location.href = tautan('katalog/', { q: q });
  });
  // Prefetch halaman saat kursor/jari mendekat (Chrome memakai Speculation Rules → prerender)
  function pasangPrefetch() {
    if (PRATINJAU) return;
    if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
      var s = document.createElement('script'); s.type = 'speculationrules';
      var dasar = new URL(BASE).pathname;
      // Di HP, Chrome memicu aturan ini setiap kali gulir berhenti. Prerender menggambar halaman utuh di latar dan
      // bersaing dengan guliran berikutnya, jadi di layar sentuh cukup prefetch (hanya mengunduh HTML).
      var aturan = {};
      aturan[HALUS ? 'prerender' : 'prefetch'] = [{ where: { and: [{ href_matches: dasar + '*' }, { not: { href_matches: dasar + 'admin/*' } }] }, eagerness: 'moderate' }];
      s.textContent = JSON.stringify(aturan);
      document.head.appendChild(s);
      return;
    }
    var sudah = {};
    var f = function (e) {
      var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank') return;
      var u = a.href; if (sudah[u] || u.indexOf(BASE) !== 0 || u.indexOf('/admin/') > -1) return;
      sudah[u] = 1; var l = document.createElement('link'); l.rel = 'prefetch'; l.href = u; document.head.appendChild(l);
    };
    document.addEventListener('pointerover', f, { passive: true });
    document.addEventListener('touchstart', f, { passive: true });
  }
  function pasangGA(id) {
    if (!id || !/^G-[A-Z0-9]+$/.test(id) || PRATINJAU || Lacak.adminAktif()) return;
    saatAktif(function () {
      var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id; document.head.appendChild(s);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date()); window.gtag('config', id);
    });
  }

  /* ---------------- boot ---------------- */
  var RENDER = { beranda: renderBeranda, katalog: renderKatalog, promo: renderPromo, kategori: renderKategori, favorit: renderFavorit, detail: renderDetail, '404': render404 };
  var RENDER_KE = 0;
  function renderHalaman() {
    RENDER_KE++;
    terapkanTema(D.situs.pengaturan);
    indeks();
    var st = D.situs.pengaturan;
    if (HAL === 'beranda') document.title = st.seo_judul || st.nama_situs;
    else if (HAL !== 'detail') document.title = ({ katalog: 'Katalog', promo: 'Promo', kategori: 'Kategori', favorit: 'Favorit', '404': 'Tidak ditemukan' }[HAL] || '') + ' — ' + st.nama_situs;
    var y = window.scrollY;
    (RENDER[HAL] || renderBeranda)();
    efek(app);
    Fav.segarkanUI();
    if (y) window.scrollTo(0, y);
  }
  function tampilGalat(pesan) {
    app.innerHTML = '<div class="wadah">' + kosong('Gagal memuat katalog', pesan || 'Periksa koneksi internet lalu coba lagi.', '<button class="btn btn-aksen" onclick="location.reload()">Coba Lagi</button>') + '</div>';
  }
  var CEK = 0;
  function segarkan(paksa) {   // cek versi baru saat halaman dibuka lagi (tab lama, tombol Back)
    if (PRATINJAU || !D || (!paksa && Date.now() - CEK < 20000)) return;
    CEK = Date.now();
    muatPublik(false).then(function (baru) {
      if (!baru || baru.cap === D.cap) return;
      var a = document.activeElement;
      if ((a && a.matches('input, textarea, select')) || $('dialog[open]')) { CEK = 0; return; }   // jangan mengganggu yang sedang mengetik
      D = baru; renderHalaman();
    }).catch(function () { });
  }
  /* Pratinjau langsung di admin: menerima pengaturan yang belum disimpan, hanya dari jendela induk di domain yang sama. */
  function dengarAdmin() {
    window.addEventListener('message', function (e) {
      if (e.source !== window.parent || e.origin !== location.origin || !e.data || e.data.jenis !== 'kraam-pratinjau') return;
      Object.assign(D.situs.pengaturan, e.data.pengaturan || {}); if (e.data.rawBase) D.rawBase = e.data.rawBase;
      renderHalaman();
    });
    window.parent.postMessage({ jenis: 'kraam-siap' }, location.origin);
  }
  function mulai() {
    Lacak.sumber();
    if (PRATINJAU) {
      app.innerHTML = kerangkaMuat();
      return muatPratinjau().then(function (d) { D = d; renderHalaman(); if (BINGKAI) dengarAdmin(); }).catch(function (e) {
        tampilGalat(e.message === 'PRATINJAU' ? 'Sesi pratinjau berakhir. Buka pratinjau lagi dari dashboard admin.' : 'Pratinjau gagal dimuat: ' + e.message);
      });
    }
    var cache = Simpan.get('kraam_data', null);
    // Cache lokal hanya dipakai bila capnya sama dengan yang ditanam di HTML. HTML selalu versi terbaru,
    // jadi pengunjung tidak lagi melihat tampilan lama sesaat (atau terus-menerus) setelah publikasi.
    if (cache && cache.situs && cache.katalog && (!CAP || cache.cap === CAP)) {
      D = cache; renderHalaman(); segarkan(true);
    } else {
      app.innerHTML = kerangkaMuat();
      muatPublik(true).then(function (baru) { D = baru; renderHalaman(); }).catch(function () {
        if (cache && cache.situs && cache.katalog) { D = cache; renderHalaman(); } else tampilGalat();
      });
    }
    pasangPrefetch();
    setTimeout(function () { if (D) pasangGA(D.situs.pengaturan.ga4_id); }, 0);
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted && D) { pilGerak = null; var ke = $$('.nb-item').findIndex(function (a) { return a.classList.contains('aktif'); }); if (ke > -1) gerakPil(ke); Fav.segarkanUI(); segarkan(); } });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') segarkan(); });
  mulai();
})();
