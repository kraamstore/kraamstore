/* =====================================================================
 * KRAAM STORE Admin — inti: API (turbo2), cache SWR, router, sesi, UI dasar
 * ===================================================================== */
(function () {
  'use strict';
  var CFG = window.KRAAM_CONFIG || {};
  var ikon = window.KraamIkon.ikon;
  var SKRIP = document.currentScript || document.querySelector('script[src*="admin-inti.js"]');
  var BASE = new URL('../../', SKRIP.src).href;
  var K = window.KA = { BASE: BASE, CFG: CFG, ikon: ikon, BUTUH: '2.0.0' };   // BUTUH = versi backend minimal

  /* ---------------- utilitas ---------------- */
  K.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  K.$ = function (s, el) { return (el || document).querySelector(s); };
  K.$$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  K.angka = function (n) { return new Intl.NumberFormat('id-ID').format(Math.round(Number(n) || 0)); };
  K.rupiah = function (n) { return 'Rp' + K.angka(n); };
  K.debounce = function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; };
  K.tgl = function (iso, jam) {
    if (!iso) return '-'; var d = new Date(iso); if (isNaN(d)) return '-';
    return new Intl.DateTimeFormat('id-ID', jam ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  };
  K.hariLalu = function (iso) { if (!iso) return null; var t = new Date(iso).getTime(); return isNaN(t) ? null : Math.max(0, Math.floor((Date.now() - t) / 864e5)); };
  K.relatif = function (iso) { var h = K.hariLalu(iso); return h === null ? 'belum pernah' : h === 0 ? 'hari ini' : h + ' hari lalu'; };
  K.media = function (path) { if (!path) return ''; return /^https?:\/\//.test(path) ? path : BASE + String(path).replace(/^\/+/, ''); };
  K.img = function (path, alt, attr) {
    if (!path) return '<span class="thumb-kosong">' + ikon('image') + '</span>';
    return '<img src="' + K.esc(K.media(path)) + '" data-path="' + K.esc(path) + '" alt="' + K.esc(alt || '') + '" loading="lazy" decoding="async" ' + (attr || '') + '>';
  };
  // Gambar yang baru diunggah belum ter-deploy di Pages → ambil dari raw.githubusercontent
  document.addEventListener('error', function (e) {
    var img = e.target; if (img.tagName !== 'IMG' || img.dataset.cadangan) return;
    img.dataset.cadangan = '1';
    var p = img.getAttribute('data-path');
    if (p && K.S && K.S.rawBase && !/^https?:/.test(p)) img.src = K.S.rawBase + p;
  }, true);
  // Dibuka sebagai aplikasi (terpasang di HP): sesi disimpan di localStorage agar tidak login ulang tiap aplikasi ditutup.
  // Batas 6 jam tetap ditentukan server. Di tab browser biasa tetap sessionStorage.
  K.APP = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  var gudang = function (lokal) { return lokal || K.APP ? localStorage : sessionStorage; };
  K.simpan = {
    get: function (k, def, lokal) { try { var v = gudang(lokal).getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set: function (k, v, lokal) { try { gudang(lokal).setItem(k, JSON.stringify(v)); } catch (e) { } },
    del: function (k, lokal) { try { gudang(lokal).removeItem(k); } catch (e) { } }
  };
  function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  K.hashData = hashData;

  /* ---------------- toast & bilah muat ---------------- */
  K.toast = function (pesan, jenis) {
    var w = K.$('.toast-wadah'); if (!w) { w = document.createElement('div'); w.className = 'toast-wadah'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'polite'); document.body.appendChild(w); }
    var t = document.createElement('div'); t.className = 'toast toast-' + (jenis || 'sukses');
    t.innerHTML = ikon({ galat: 'alert', info: 'info', peringatan: 'alert' }[jenis] || 'check') + '<span>' + K.esc(pesan) + '</span>';
    w.appendChild(t);
    setTimeout(function () { t.classList.add('keluar'); setTimeout(function () { t.remove(); }, 300); }, jenis === 'galat' ? 5000 : 2800);
  };
  var Muat = { n: 0, el: null,
    mulai: function () { if (!this.el) { this.el = document.createElement('div'); this.el.className = 'bilah-muat'; document.body.appendChild(this.el); } this.n++; this.el.classList.add('aktif'); },
    selesai: function () { this.n = Math.max(0, this.n - 1); if (!this.n && this.el) this.el.classList.remove('aktif'); } };

  /* ---------------- modal ---------------- */
  K.modal = function (o) {
    return new Promise(function (selesai) {
      var d = document.createElement('dialog'); d.className = 'modal' + (o.lebar ? ' modal-lebar' : '') + (o.laci ? ' modal-laci' : '');
      d.innerHTML = '<form method="dialog" class="modal-isi" novalidate><div class="modal-kepala"><h2>' + K.esc(o.judul || '') + '</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div>' +
        '<div class="modal-badan">' + (o.html || '') + '</div>' +
        (o.tombol === false ? '' : '<div class="modal-kaki">' + (o.batal === false ? '' : '<button type="button" class="btn btn-garis" data-tutup>' + K.esc(o.teksBatal || 'Batal') + '</button>') +
          '<button type="submit" class="btn ' + (o.bahaya ? 'btn-bahaya' : o.aksen ? 'btn-aksen' : 'btn-primer') + '" value="ok">' + K.esc(o.teksOk || 'Simpan') + '</button></div>') + '</form>';
      document.body.appendChild(d);
      var form = d.querySelector('form'), selesaiSekali = false;
      var tutup = function (hasil) { if (selesaiSekali) return; selesaiSekali = true; d.close(); d.remove(); selesai(hasil); };
      d.addEventListener('click', function (e) { if (e.target.closest('[data-tutup]') || e.target === d) tutup(null); });
      d.addEventListener('cancel', function (e) { e.preventDefault(); tutup(null); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!o.saatOk) return tutup(true);
        var tombol = form.querySelector('[type=submit]'); tombol.disabled = true; tombol.classList.add('memuat');
        Promise.resolve(o.saatOk(form, d)).then(function (h) {
          tombol.disabled = false; tombol.classList.remove('memuat');
          if (h !== false) tutup(h === undefined ? true : h);
        }, function (er) {
          tombol.disabled = false; tombol.classList.remove('memuat');
          K.tampilGalatForm(form, er);
        });
      });
      if (o.saatBuka) o.saatBuka(form, d);
      d.showModal();
      var f = form.querySelector('[autofocus], .modal-badan input:not([type=hidden]), .modal-badan select, .modal-badan textarea'); if (f) f.focus();
    });
  };
  K.konfirmasi = function (judul, pesan, o) {
    o = o || {};
    return K.modal({ judul: judul, html: '<p class="teks-modal">' + pesan + '</p>', teksOk: o.teksOk || 'Ya, lanjutkan', bahaya: o.bahaya, aksen: o.aksen });
  };
  K.tampilGalatForm = function (form, er) {
    K.$$('.galat-field', form).forEach(function (x) { x.remove(); });
    K.$$('[aria-invalid]', form).forEach(function (x) { x.removeAttribute('aria-invalid'); });
    var pertama = null;
    if (er && er.fields) Object.keys(er.fields).forEach(function (k) {
      var inp = form.querySelector('[name="' + k + '"]') || form.querySelector('[data-field="' + k + '"]');
      if (!inp || typeof er.fields[k] !== 'string') return;
      inp.setAttribute('aria-invalid', 'true');
      var p = document.createElement('p'); p.className = 'galat-field'; p.id = 'galat-' + k; p.textContent = er.fields[k];
      var w = inp.closest('.field') || inp.parentNode; w.appendChild(p);
      inp.setAttribute('aria-describedby', p.id);
      if (!pertama) pertama = inp;
    });
    if (pertama) { pertama.focus({ preventScroll: true }); pertama.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    K.toast((er && er.message) || 'Terjadi kesalahan.', 'galat');
  };

  /* ---------------- API (pola gas-scale-turbo2) ---------------- */
  var BACA = { 'auth.boot': 1, 'dash.data': 1, 'statistik.ringkasan': 1, 'draf.paket': 1, 'publikasi.riwayat': 1, 'integrasi.status': 1, batch: 1 };
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);
  K.ApiError = ApiError;
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  var API = K.API = {
    token: K.simpan.get('kraam_token', ''),
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this;
      if (!CFG.GAS_URL) return Promise.reject(new ApiError('CONFIG', 'GAS_URL belum diisi di assets/js/config.js.'));
      var req = { action: action, token: this.token, payload: Object.assign({}, payload || {}) };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru);
        if (K.cekBackend) K.cekBackend(res.v);
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login' && !o.sudahUlang) {
            return Sesi.loginUlang().then(function () { o.sudahUlang = true; return self.panggil(action, payload, o); });
          }
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action]) Data.setelahTulis();
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action];
      return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Anyone".'); } })
        .then(function (res) {
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi.');
        });
    },
    hangatkan: function () { if (!CFG.GAS_URL) return; try { fetch(CFG.GAS_URL + '?w=admin', { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
  };

  /* ---------------- Data: cache SWR + dedupe + epoch ---------------- */
  var Data = K.Data = {
    c: {}, inflight: {}, epoch: 0, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    _jaringan: function (a, p, k, latar, fresh) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var payload = Object.assign({}, p || {}); if (fresh) payload._fresh = true;
      var pr = API.panggil(a, payload, { diam: latar }).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        if (latar && lama && lama.h !== h) Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    setelahTulis: function () { this.epoch++; var c = this.c; Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; }); },
    prefetch: function (daftar) { var self = this; var f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); }; if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900); },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; }
  };
  K.Q = function (a, p, o) { return Data.ambil(a, p, o); };
  K.T = function (a, p, o) { return API.panggil(a, p, o); };

  /* ---------------- Sesi ---------------- */
  var Sesi = K.Sesi = {
    simpanToken: function (t) { API.token = t; K.simpan.set('kraam_token', t); K.simpan.set('kraam_admin', Date.now() + 6 * 3600e3, true); K.simpan.set('kraam_pemilik', 1, true); },
    terapkanBoot: function (b) { K.S = b; K.simpan.set('kraam_boot', b); },
    hapus: function () {
      API.token = ''; K.S = null; Data.hapusSemua();
      ['kraam_token', 'kraam_boot'].forEach(function (k) { K.simpan.del(k); });
      K.simpan.del('kraam_admin', true); K.simpan.del('kraam_pratinjau', true);
    },
    masuk: function (password) {
      Data.hapusSemua();
      return K.T('auth.login', { password: password }, { lengkap: true, sesudah: [['auth.boot', {}], ['dash.data', {}]] }).then(function (res) {
        Sesi.simpanToken(res.data.token);
        var boot = res.sesudah && res.sesudah[0], dash = res.sesudah && res.sesudah[1];
        if (dash && dash.ok) Data.c[Data.kunci('dash.data', {})] = { d: dash.data, t: Date.now(), h: hashData(dash.data) };
        if (boot && boot.ok) { Sesi.terapkanBoot(boot.data); return boot.data; }
        return K.T('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return b; });
      });
    },
    keluar: function () { var t = API.token; Sesi.hapus(); if (t && CFG.GAS_URL) fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'auth.logout', token: t, payload: {} }) }).catch(function () { }); location.hash = ''; K.app.tampilLogin(); },
    _ulang: null,
    loginUlang: function () {
      if (this._ulang) return this._ulang;
      var self = this;
      this._ulang = K.modal({
        judul: 'Sesi berakhir', teksOk: 'Masuk lagi', batal: false,
        html: '<p class="teks-modal">Sesi login Anda habis. Masukkan password lagi — isian yang sedang Anda kerjakan tidak hilang.</p><div class="field"><label for="pw-ulang">Password</label><input id="pw-ulang" name="password" type="password" autocomplete="current-password" required></div>',
        saatOk: function (f) {
          return K.T('auth.login', { password: f.password.value }).then(function (d) { self.simpanToken(d.token); return true; }, function (er) { throw new ApiError(er.code, er.message, { password: er.message }); });
        }
      }).then(function (ok) { self._ulang = null; if (!ok) { Sesi.keluar(); throw new ApiError('AUTH_REQUIRED', 'Sesi berakhir.'); } });
      return this._ulang;
    }
  };

  /* ---------------- Router (hash) ---------------- */
  var Halaman = K.Halaman = {};
  var Router = K.Router = {
    seq: 0, saatIni: null, penjaga: null, hashLalu: '',
    daftar: function (id, def) { Halaman[id] = def; },
    urai: function () {
      var h = location.hash.replace(/^#\/?/, ''), bag = h.split('?'), jalur = bag[0].split('/').filter(String);
      var q = {}; new URLSearchParams(bag[1] || '').forEach(function (v, k) { q[k] = v; });
      return { id: jalur[0] || 'dashboard', param: jalur.slice(1), q: q };
    },
    tampilkan: function () {
      var self = this, r = this.urai(), def = Halaman[r.id] || Halaman.dashboard;
      if (this.penjaga && location.hash !== this.hashLalu) {
        if (!this.penjaga()) { history.replaceState(null, '', this.hashLalu || '#/dashboard'); return; }
      }
      this.penjaga = null;
      this.hashLalu = location.hash;
      var seq = ++this.seq, isi = K.$('#isi');
      this.saatIni = r;
      K.app.tandaiMenu(r.id);
      document.title = (def.judul || 'Admin') + ' — KRAAM STORE Admin';
      K.$('#judul-hal').textContent = def.judul || '';
      var wadah = document.createElement('div'); wadah.className = 'isi-hal';
      var skel = setTimeout(function () { if (seq === self.seq) isi.classList.add('memuat-ulang'); }, 90);
      var ctx = { el: wadah, q: r.q, param: r.param, basi: function () { return seq !== self.seq; },
        nanti: function (fn) { requestAnimationFrame(function () { if (seq === self.seq) fn(); }); } };
      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        clearTimeout(skel); if (ctx.basi()) return;
        isi.classList.remove('memuat-ulang');
        isi.replaceChildren(wadah);
        if (!self._diam) { window.scrollTo(0, 0); var h1 = K.$('#judul-hal'); if (h1) h1.focus({ preventScroll: true }); }
        if (ctx._setelah) ctx._setelah.forEach(function (fn) { fn(); });
      }, function (er) {
        clearTimeout(skel); if (ctx.basi()) return; isi.classList.remove('memuat-ulang');
        isi.innerHTML = '<div class="kosong"><div class="kosong-ilus">' + ikon('alert') + '</div><h2>Gagal memuat</h2><p>' + K.esc(er.message || er) + '</p><button class="btn btn-primer" onclick="KA.Router.muatUlang()">' + ikon('refresh') + ' Coba lagi</button></div>';
      });
    },
    muatUlang: function () { this.tampilkan(); },
    segarkanDiam: K.debounce(function () {
      var y = window.scrollY; Router._diam = true;
      if (Router.penjaga && !(Router.penjaga.bolehSegar && Router.penjaga(true))) { Router._diam = false; return; }   // jangan menimpa form yang sedang diisi
      Router.tampilkan(); setTimeout(function () { window.scrollTo(0, y); Router._diam = false; }, 30);
    }, 120)
  };
  K.setelahRender = function (ctx, fn) { (ctx._setelah = ctx._setelah || []).push(fn); };
  window.addEventListener('hashchange', function () { if (K.S) Router.tampilkan(); });
  window.addEventListener('beforeunload', function (e) { if (Router.penjaga && !Router.penjaga(true)) { e.preventDefault(); e.returnValue = ''; } });

  // Prefetch per niat: kursor/jari mendekati tautan menu
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
      if (!d || !d.muat || Date.now() - (niat[id] || 0) < 30000) return;
      niat[id] = Date.now(); Data.prefetch(d.muat({}));
    }, { passive: true });
  });

  /* ---------------- status publikasi (dipakai banyak halaman) ---------------- */
  K.tandaiBerubah = function () { if (K.S) { K.S.status.adaPerubahan = true; K.S.status.terakhirDiubah = new Date().toISOString(); K.simpan.set('kraam_boot', K.S); K.app.gambarStatus(); } };
  K.ganti = function (arr, item) { var i = arr.findIndex(function (x) { return x.id === item.id; }); if (i > -1) arr[i] = item; else arr.push(item); K.simpan.set('kraam_boot', K.S); };
  K.buang = function (arr, id) { var i = arr.findIndex(function (x) { return x.id === id; }); if (i > -1) arr.splice(i, 1); K.simpan.set('kraam_boot', K.S); };
})();
