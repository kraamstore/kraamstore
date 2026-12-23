/* =====================================================================
 * KRAAM STORE Admin — kerangka aplikasi, login, publikasi, komponen bersama
 * ===================================================================== */
(function () {
  'use strict';
  var K = window.KA, ikon = K.ikon, esc = K.esc, $ = K.$, $$ = K.$$;
  var root = document.getElementById('app');

  var MENU = [
    { id: 'dashboard', label: 'Dashboard', ikon: 'dash' },
    { id: 'produk', label: 'Produk', ikon: 'box' },
    { id: 'kategori', label: 'Kategori & Merek', ikon: 'layers' },
    { id: 'banner', label: 'Banner', ikon: 'image' },
    { id: 'tampilan', label: 'Tampilan', ikon: 'palette' },
    { id: 'seo', label: 'SEO & Sistem', ikon: 'globe' },
    { id: 'impor', label: 'Impor', ikon: 'upload' },
    { id: 'statistik', label: 'Statistik', ikon: 'chart' },
    { id: 'publikasi', label: 'Publikasi', ikon: 'send' }
  ];

  var app = K.app = {
    tampilLogin: function (pesan) {
      document.body.className = 'hal-login';
      root.innerHTML = '<main class="login-wadah"><div class="login-kartu"><div class="login-logo"><span class="logo-tanda">' + ikon('controller') + '</span><div><b>KRAAM STORE</b><small>Admin Katalog</small></div></div>' +
        '<h1>Masuk Admin</h1>' + (K.CFG.GAS_URL ? '' : '<p class="peringatan-kotak">' + ikon('alert') + ' GAS_URL belum diisi di <code>assets/js/config.js</code>. Lihat panduan instalasi.</p>') +
        '<form id="form-login" novalidate><div class="field"><label for="pw">Password</label><div class="input-ikon"><input id="pw" name="password" type="password" autocomplete="current-password" required autofocus><button type="button" class="ikon-btn kecil" data-lihat-pw aria-label="Tampilkan password">' + ikon('eye') + '</button></div></div>' +
        '<p class="login-galat" role="alert">' + esc(pesan || '') + '</p><button class="btn btn-primer lebar" type="submit">' + ikon('lock') + ' Masuk</button></form>' +
        '<p class="login-catatan">Lupa password? Jalankan <code>aturUlangPasswordAdmin()</code> di editor Apps Script.</p><button type="button" class="tombol-pasang" data-pasang-admin' + (K.APP ? ' hidden' : '') + '>' + ikon('download') + '<span>Pasang Admin di HP</span></button></div></main>';
      K.API.hangatkan();
      var f = $('#form-login');
      $('[data-lihat-pw]').addEventListener('click', function () { var i = $('#pw'); i.type = i.type === 'password' ? 'text' : 'password'; this.innerHTML = ikon(i.type === 'password' ? 'eye' : 'eyeOff'); });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var b = f.querySelector('[type=submit]'), g = $('.login-galat');
        if (!f.password.value) { g.textContent = 'Masukkan password.'; return; }
        b.disabled = true; b.classList.add('memuat'); g.textContent = '';
        K.Sesi.masuk(f.password.value).then(function () { if (!location.hash) location.hash = '#/dashboard'; app.tampilShell(); }, function (er) {
          b.disabled = false; b.classList.remove('memuat'); g.textContent = er.message; f.password.select();
        });
      });
    },
    tampilShell: function () {
      document.body.className = 'hal-admin';
      root.innerHTML = '<a class="lompat" href="#isi">Lewati ke konten</a>' +
        '<aside class="sisi" id="sisi" aria-label="Menu admin"><div class="sisi-logo"><span class="logo-tanda">' + ikon('controller') + '</span><div><b>' + esc(K.S.pengaturan.nama_situs) + '</b><small>Admin Katalog</small></div></div>' +
        '<nav class="sisi-nav">' + MENU.map(function (m) { return '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ikon(m.ikon) + '<span>' + m.label + '</span></a>'; }).join('') + '</nav>' +
        '<div class="sisi-bawah"><a href="' + esc(K.BASE) + '" target="_blank" rel="noopener">' + ikon('external') + '<span>Lihat situs</span></a><button type="button" class="tombol-pasang" data-pasang-admin' + (K.APP ? ' hidden' : '') + '>' + ikon('download') + '<span>Pasang Admin di HP</span></button><button type="button" data-keluar>' + ikon('logout') + '<span>Keluar</span></button></div></aside>' +
        '<div class="sisi-latar" data-tutup-sisi></div>' +
        '<div class="utama"><header class="atas"><button class="ikon-btn hanya-hp" data-buka-sisi aria-label="Buka menu">' + ikon('menu') + '</button><h1 id="judul-hal" tabindex="-1"></h1>' +
        '<div class="atas-aksi"><span class="status-pil" id="status-pil"></span><button class="btn btn-garis" data-pratinjau>' + ikon('eye') + '<span class="sembunyi-hp">Pratinjau</span></button><button class="btn btn-aksen" data-publikasi>' + ikon('send') + '<span class="sembunyi-hp">Publikasikan</span></button></div></header>' +
        '<div id="bilah-info" role="status"></div><main id="isi" tabindex="-1"></main></div>';
      app.gambarStatus();
      app.gambarBilah(); K.Tayang.mulai();
      K.Router.tampilkan();
      // ambil lebih dulu saat idle
      K.Data.prefetch([['dash.data', {}], ['publikasi.riwayat', {}], ['integrasi.status', {}]]);
    },
    tandaiMenu: function (id) { $$('[data-menu]').forEach(function (a) { var on = a.getAttribute('data-menu') === id; a.classList.toggle('aktif', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); tutupSisi(); },
    gambarStatus: function () {
      var el = $('#status-pil'); if (!el || !K.S) return;
      var s = K.S.status || {}, t = K.Tayang.info().keadaan;
      el.className = 'status-pil ' + (t === 'macet' ? 'pil-merah' : s.adaPerubahan || t === 'tunggu' ? 'pil-kuning' : 'pil-hijau');
      el.innerHTML = '<i></i>' + (t === 'macet' ? 'Belum tayang di Vercel' : t === 'tunggu' ? 'Menunggu Vercel…' : s.adaPerubahan ? 'Draf belum tayang' : 'Sudah tayang');
      el.setAttribute('aria-label', el.textContent);
      el.title = s.terakhirDipublikasikan ? 'Terakhir terbit ' + K.tgl(s.terakhirDipublikasikan, true) : 'Belum pernah dipublikasikan';
    },
    /* Peringatan menetap di atas halaman: backend lama atau berkas admin lama di browser. */
    bilah: {},
    gambarBilah: function () {
      var w = $('#bilah-info'); if (!w) return;
      var h = '';
      if (app.bilah.backend) h += '<div class="bilah-galat">' + ikon('alert') + '<div><b>Apps Script masih versi lama (' + esc(app.bilah.backend) + ', butuh ' + K.BUTUH + ').</b> Pengaturan baru tidak akan tersimpan. Tempel berkas <code>.gs</code> yang baru, lalu <b>Deploy › Kelola deployment › ✏ › Versi baru › Deploy</b>. Menyimpan dengan Ctrl+S saja tidak cukup.</div></div>';
      if (app.bilah.admin) h += '<div class="bilah-baru">' + ikon('refresh') + '<div>Dashboard ini sudah diperbarui, tetapi browser Anda masih memakai versi lama.</div><button type="button" class="btn btn-primer kecil" data-muat-admin>Muat ulang</button></div>';
      w.innerHTML = h;
    }
  };
  function angkaVersi(v) { return String(v || '0').split('.').reduce(function (a, x) { return a * 1000 + (parseInt(x, 10) || 0); }, 0); }
  K.cekBackend = function (v) {
    var lama = v === 'lama' || !v || angkaVersi(v) < angkaVersi(K.BUTUH), nilai = lama ? (v === 'lama' || !v ? '1.x' : v) : '';
    if (app.bilah.backend === nilai) return;
    if (v === 'lama' && app.bilah.backend) return;
    app.bilah.backend = nilai; app.gambarBilah();
  };

  /* ---------------- pemantau tayang: mencocokkan versi terbit dengan yang benar-benar dilayani Vercel ---------------- */
  var BATAS_TAYANG = 5 * 60000;
  var Tayang = K.Tayang = {
    target: K.simpan.get('kraam_tayang', null), hidup: null, jam: 0,
    ambil: function () {
      var baca = function (n) { return fetch(K.BASE + 'data/' + n + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
      return baca('tayang.json').catch(function () { return baca('versi.json'); }).then(function (d) {
        Tayang.hidup = d;
        var cap = document.documentElement.getAttribute('data-cap-admin');
        if (cap && d.admin && d.admin !== cap && !app.bilah.admin) { app.bilah.admin = true; app.gambarBilah(); }
        return d;
      });
    },
    sampai: function () { var t = this.target, h = this.hidup; return !!(t && h && (h.v > t.v || (h.v === t.v && (!t.waktu || !h.waktu || h.waktu >= t.waktu)))); },
    info: function () {
      if (!this.target || this.sampai()) return { keadaan: 'tayang' };
      return { keadaan: Date.now() - this.target.mulai > BATAS_TAYANG ? 'macet' : 'tunggu', detik: Math.round((Date.now() - this.target.mulai) / 1000) };
    },
    html: function () {
      var i = this.info(), t = this.target;
      if (i.keadaan === 'tunggu') return '<p class="tayang tunggu"><span class="pemutar"></span> Terkirim. Menunggu Vercel memasang versi ' + t.v + '… ' + i.detik + ' detik</p>';
      if (i.keadaan === 'macet') return '<div class="tayang macet">' + ikon('alert') + '<div><b>Versi ' + t.v + ' sudah di GitHub, tetapi situs masih melayani versi ' + esc((this.hidup || {}).v || '?') + '.</b><br>Buka Vercel › Deployments. Status <b>Error</b>: buka log-nya. Tidak ada deployment baru: cek apakah batas 100 deployment per hari sudah habis, dan apakah repo di Vercel sama dengan di Integrasi GitHub.</div></div>';
      return t ? '<p class="tayang beres">' + ikon('check') + ' Versi ' + t.v + ' sudah tayang di situs.</p>' : '';
    },
    gambar: function () { app.gambarStatus(); $$('[data-tayang]').forEach(function (el) { el.innerHTML = Tayang.html(); }); },
    pantau: function (v, waktu, mulai) { this.target = { v: Number(v), waktu: waktu || '', mulai: mulai || Date.now() }; K.simpan.set('kraam_tayang', this.target); this.putar(); },
    putar: function () {
      clearTimeout(this.jam);
      var self = this;
      this.ambil().catch(function () { }).then(function () {
        self.gambar();
        if (!self.target || !K.S) return;
        if (self.sampai()) { if (!self.target.beres) { self.target.beres = true; K.simpan.set('kraam_tayang', self.target); if (Date.now() - self.target.mulai > 3000) K.toast('Versi ' + self.target.v + ' sudah tayang di situs'); } return; }
        self.jam = setTimeout(function () { self.putar(); }, self.info().keadaan === 'macet' ? 30000 : 5000);
      });
    },
    mulai: function () {
      var s = K.S.status || {}, self = this;
      if (s.versiPublik && (!this.target || s.versiPublik > this.target.v)) this.target = { v: s.versiPublik, waktu: '', mulai: new Date(s.terakhirDipublikasikan).getTime() || Date.now() };
      this.putar();
      clearInterval(this.berkala); this.berkala = setInterval(function () { if (K.S && document.visibilityState === 'visible') self.ambil().catch(function () { }).then(function () { self.gambar(); }); }, 120000);
    }
  };
  function tutupSisi() { document.body.classList.remove('sisi-buka'); }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-buka-sisi]')) document.body.classList.add('sisi-buka');
    if (e.target.closest('[data-tutup-sisi]')) tutupSisi();
    if (e.target.closest('[data-keluar]')) K.konfirmasi('Keluar?', 'Anda akan keluar dari dashboard admin.', { teksOk: 'Keluar' }).then(function (ok) { if (ok) K.Sesi.keluar(); });
    if (e.target.closest('[data-pratinjau]')) bukaPratinjau();
    if (e.target.closest('[data-publikasi]')) alurPublikasi();
    if (e.target.closest('[data-muat-admin]')) location.reload();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') tutupSisi(); });

  K.siapkanPratinjau = function () { K.simpan.set('kraam_pratinjau', { token: K.API.token, exp: Date.now() + 3600e3 }, true); };
  function bukaPratinjau(jalur) {
    K.siapkanPratinjau();
    window.open(K.BASE + (jalur || '') + (jalur && jalur.indexOf('?') > -1 ? '&' : '?') + 'pratinjau=1', '_blank', 'noopener');
  }
  K.bukaPratinjau = bukaPratinjau;

  /* ---------------- publikasi ---------------- */
  K.analisisTerbit = function () {
    var S = K.S, kat = {}, mer = {}, aktif = 0, lewat = [];
    S.kategori.forEach(function (k) { kat[k.id] = k; }); S.merek.forEach(function (m) { mer[m.id] = m; });
    var domain = String(S.pengaturan.domain_affiliate || '').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(String);
    var linkOk = function (u) { var m = String(u || '').match(/^https:\/\/([^\/?#:]+)/i); if (!m) return false; var h = m[1].toLowerCase(); return domain.some(function (d) { return h === d || h.slice(-(d.length + 1)) === '.' + d; }); };
    S.produk.forEach(function (p) {
      if (p.status !== 'aktif') return;
      var a = [];
      if (!p.foto || !p.foto.length) a.push('tanpa foto');
      if (!linkOk(p.link_affiliate)) a.push('link affiliate tidak valid');
      if (!kat[p.kategori_id]) a.push('kategori tidak ada'); else if (!kat[p.kategori_id].aktif) a.push('kategori nonaktif');
      if (!mer[p.merek_id]) a.push('merek tidak ada'); else if (!mer[p.merek_id].aktif) a.push('merek nonaktif');
      if (a.length) lewat.push({ id: p.id, nama: p.nama, alasan: a.join(', ') }); else aktif++;
    });
    return { terbit: aktif, lewat: lewat };
  };
  function daftarPeringatan(list) {
    if (!list.length) return '';
    return '<div class="kotak-peringatan"><p>' + ikon('alert') + ' <b>' + list.length + ' produk dilewati</b></p><ul>' + list.slice(0, 30).map(function (w) {
      return '<li><a href="#/produk/' + esc(w.id) + '" data-tutup>' + esc(w.nama) + '</a> — ' + esc(w.alasan) + '</li>';
    }).join('') + '</ul></div>';
  }
  /* Koneksi putus saat menunggu tidak berarti publikasi gagal: tanyakan status terakhir ke server. */
  function publikasikan() {
    var sebelum = (K.S.status || {}).versiPublik || 0;
    return K.T('publikasikan', {}, { batasMs: 330000 }).catch(function (er) {
      if (er.code !== 'JARINGAN') throw er;
      return K.API.panggil('auth.boot', { _fresh: true }, { diam: true }).then(function (b) {
        if (!(b.status.versiPublik > sebelum)) throw er;
        return { v: b.status.versiPublik, jumlah: K.analisisTerbit().terbit, peringatan: [], status: b.status };
      }, function () { throw er; });
    });
  }
  function alurPublikasi(o) {
    o = o || {};
    if (!K.S.status.githubSiap) {
      K.konfirmasi('Integrasi GitHub belum diatur', 'Atur repo dan token GitHub dulu di menu <b>SEO &amp; Sistem › Integrasi GitHub</b>.', { teksOk: 'Buka pengaturan' }).then(function (ok) { if (ok) location.hash = '#/seo'; });
      return;
    }
    var an = K.analisisTerbit();
    K.modal({
      judul: 'Publikasikan perubahan?', teksOk: 'Publikasikan Sekarang', aksen: true,
      html: '<p class="teks-modal">Semua isi draf akan tampil di situs publik dalam ±1–2 menit, termasuk perubahan produk dan banner yang masih draf.</p><div class="ringkas-terbit"><div><b>' + an.terbit + '</b><span>produk akan terbit</span></div><div><b>' + K.S.banner.filter(function (b) { return b.aktif; }).length + '</b><span>banner aktif</span></div><div><b>' + an.lewat.length + '</b><span>produk dilewati</span></div></div>' + daftarPeringatan(an.lewat),
      saatOk: function (form) {
        var badan = form.querySelector('.modal-badan');
        badan.innerHTML = '<ol class="langkah-terbit"><li class="jalan">Memvalidasi data</li><li>Membuat berkas katalog</li><li>Mengirim ke GitHub</li></ol>';
        var langkah = $$('li', badan), i = 0;
        var t = setInterval(function () { if (i < langkah.length - 1) { langkah[i].className = 'selesai'; langkah[++i].className = 'jalan'; } }, 1200);
        return publikasikan().then(function (h) {
          clearInterval(t); langkah.forEach(function (l) { l.className = 'selesai'; });
          K.S.status = h.status;
          K.S.produk.forEach(function (p) { if (p.status === 'aktif') p.pernah_terbit = true; });
          K.simpan.set('kraam_boot', K.S);
          Tayang.pantau(h.v, h.waktu);
          form.querySelector('h2').textContent = 'Publikasi';
          badan.innerHTML = '<div class="hasil-terbit">' + ikon('check') + '<h3>Versi ' + esc(h.v) + ' terkirim</h3><p>' + h.jumlah + ' produk terbit. Jendela ini boleh ditutup, statusnya tetap terlihat di kanan atas.</p></div><div data-tayang>' + Tayang.html() + '</div>' + daftarPeringatan(h.peringatan || []);
          var kaki = form.querySelector('.modal-kaki'); kaki.innerHTML = '<a class="btn btn-garis" href="' + esc(K.BASE) + '" target="_blank" rel="noopener">' + ikon('external') + ' Buka situs</a><button type="button" class="btn btn-primer" data-tutup>Selesai</button>';
          K.toast('Terkirim ke GitHub');
          if (K.Router.saatIni && (K.Router.saatIni.id === 'publikasi' || K.Router.saatIni.id === 'dashboard')) K.Router.segarkanDiam();
          return false;   // biarkan modal terbuka menampilkan hasil
        }, function (er) {
          clearInterval(t);
          badan.innerHTML = '<div class="hasil-terbit gagal">' + ikon('alert') + '<h3>Publikasi gagal</h3><p>' + esc(er.message) + '</p></div>';
          throw er;
        });
      },
      saatBuka: function (form) { if (o.langsung) form.requestSubmit(); }
    });
  }
  K.alurPublikasi = alurPublikasi;

  /* ---------------- komponen bersama ---------------- */
  K.kosong = function (judul, teks, tombol, ik) {
    return '<div class="kosong"><div class="kosong-ilus">' + ikon(ik || 'box') + '</div><h2>' + esc(judul) + '</h2><p>' + esc(teks) + '</p>' + (tombol || '') + '</div>';
  };
  K.skelTabel = function (n) { var r = ''; for (var i = 0; i < (n || 6); i++) r += '<div class="skel skel-baris"></div>'; return '<div class="kartu-panel">' + r + '</div>'; };
  K.tren = function (v) {
    if (v === null || v === undefined) return '<span class="tren baru">baru</span>';
    if (v === 0) return '<span class="tren datar">0%</span>';
    return '<span class="tren ' + (v > 0 ? 'naik' : 'turun') + '">' + (v > 0 ? '+' : '') + String(v).replace('.', ',') + '%</span>';
  };
  K.sakelar = function (nama, on, label, attr) {
    return '<label class="sakelar"><input type="checkbox" name="' + esc(nama) + '"' + (on ? ' checked' : '') + ' ' + (attr || '') + '><span class="sakelar-trek"></span>' + (label ? '<span>' + label + '</span>' : '') + '</label>';
  };
  K.statusBadge = function (s) { return '<span class="badge badge-' + s + '">' + ({ aktif: 'Aktif', sembunyi: 'Sembunyi', arsip: 'Arsip' }[s] || s) + '</span>'; };

  /* Grafik garis SVG (tanpa pustaka) */
  K.grafikGaris = function (seri, o) {
    o = o || {}; var W = 720, H = o.tinggi || 220, pl = 36, pr = 12, pt = 14, pb = 26;
    var nilai = seri.map(function (s) { return s.v; }), maks = Math.max(4, Math.max.apply(null, nilai.concat([0])));
    var langkah = Math.pow(10, Math.floor(Math.log10(maks))), atas = Math.ceil(maks / langkah) * langkah;
    var x = function (i) { return pl + (seri.length < 2 ? 0 : i * (W - pl - pr) / (seri.length - 1)); };
    var y = function (v) { return pt + (H - pt - pb) * (1 - v / atas); };
    var garis = seri.map(function (s, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(s.v).toFixed(1); }).join(' ');
    var area = garis + ' L' + x(seri.length - 1).toFixed(1) + ' ' + (H - pb) + ' L' + pl + ' ' + (H - pb) + 'Z';
    var grid = [0, 0.5, 1].map(function (f) { var v = Math.round(atas * f); return '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g-grid"/><text x="' + (pl - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" class="g-teks">' + K.angka(v) + '</text>'; }).join('');
    var lbl = seri.map(function (s, i) { return (i === 0 || i === seri.length - 1 || i % Math.ceil(seri.length / 5) === 0) ? '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle" class="g-teks">' + esc(s.l) + '</text>' : ''; }).join('');
    var titik = seri.map(function (s, i) { return '<g class="g-titik"><rect x="' + (x(i) - (W - pl - pr) / seri.length / 2) + '" y="' + pt + '" width="' + ((W - pl - pr) / seri.length) + '" height="' + (H - pt - pb) + '" fill="transparent"/><circle cx="' + x(i) + '" cy="' + y(s.v) + '" r="4"/><title>' + esc(s.l) + ': ' + K.angka(s.v) + ' ' + (o.satuan || 'klik') + '</title></g>'; }).join('');
    var id = 'gr' + Math.random().toString(36).slice(2, 7);
    return '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik') + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--primer)" stop-opacity=".45"/><stop offset="1" stop-color="var(--primer)" stop-opacity="0"/></linearGradient></defs>' +
      grid + '<path d="' + area + '" fill="url(#' + id + ')"/><path d="' + garis + '" class="g-garis"/>' + lbl + titik + '</svg>';
  };
  /* Donat SVG */
  K.donat = function (data, o) {
    o = o || {}; var total = data.reduce(function (a, d) { return a + d.v; }, 0);
    var warna = ['#8B5CF6', '#A3E635', '#EC4899', '#22D3EE', '#F59E0B', '#A1A1AA'];
    if (!total) return '<p class="catatan">Belum ada data.</p>';
    var r = 40, kel = 2 * Math.PI * r, off = 0;
    var bagian = data.slice(0, 6).map(function (d, i) { var p = d.v / total, seg = '<circle r="' + r + '" cx="60" cy="60" fill="none" stroke="' + warna[i] + '" stroke-width="18" stroke-dasharray="' + (p * kel).toFixed(2) + ' ' + kel.toFixed(2) + '" stroke-dashoffset="' + (-off * kel).toFixed(2) + '" transform="rotate(-90 60 60)"><title>' + esc(d.l) + ': ' + K.angka(d.v) + '</title></circle>'; off += p; return seg; }).join('');
    return '<div class="donat"><svg viewBox="0 0 120 120" role="img" aria-label="' + esc(o.label || '') + '">' + bagian + '<text x="60" y="58" text-anchor="middle" class="d-angka">' + K.angka(total) + '</text><text x="60" y="74" text-anchor="middle" class="d-sub">klik</text></svg><ul>' +
      data.slice(0, 6).map(function (d, i) { return '<li><i style="background:' + warna[i] + '"></i>' + esc(d.l) + '<b>' + Math.round(d.v / total * 100) + '%</b></li>'; }).join('') + '</ul></div>';
  };

  /* Daftar yang bisa diurutkan (seret dengan pointer + tombol naik/turun untuk keyboard) */
  K.bisaUrut = function (wadah, saatUbah) {
    var seret = null, placeholder = null;
    wadah.addEventListener('pointerdown', function (e) {
      var h = e.target.closest('[data-pegangan]'); if (!h) return;
      seret = h.closest('[data-urut-id]'); if (!seret) return;
      e.preventDefault(); h.setPointerCapture(e.pointerId);
      seret.classList.add('diseret');
    });
    wadah.addEventListener('pointermove', function (e) {
      if (!seret) return;
      var target = document.elementFromPoint(e.clientX, e.clientY);
      var item = target && target.closest('[data-urut-id]');
      if (!item || item === seret || item.parentNode !== seret.parentNode) return;
      var r = item.getBoundingClientRect(), sesudah = e.clientY > r.top + r.height / 2;
      item.parentNode.insertBefore(seret, sesudah ? item.nextSibling : item);
    });
    var selesai = function () { if (!seret) return; seret.classList.remove('diseret'); seret = null; saatUbah(urutan()); };
    wadah.addEventListener('pointerup', selesai); wadah.addEventListener('pointercancel', selesai);
    wadah.addEventListener('click', function (e) {
      var b = e.target.closest('[data-geser]'); if (!b) return;
      var item = b.closest('[data-urut-id]'), arah = b.getAttribute('data-geser');
      var sibling = arah === 'naik' ? item.previousElementSibling : item.nextElementSibling;
      if (!sibling || !sibling.hasAttribute('data-urut-id')) return;
      if (arah === 'naik') item.parentNode.insertBefore(item, sibling); else item.parentNode.insertBefore(sibling, item);
      b.focus(); saatUbah(urutan());
    });
    function urutan() { return $$('[data-urut-id]', wadah).map(function (x) { return x.getAttribute('data-urut-id'); }); }
  };
  K.tombolUrut = function () { return '<span class="urut-aksi"><button type="button" class="ikon-btn kecil pegangan" data-pegangan aria-label="Seret untuk mengurutkan">' + ikon('drag') + '</button><button type="button" class="ikon-btn kecil" data-geser="naik" aria-label="Naikkan">' + ikon('chevD', 'putar180') + '</button><button type="button" class="ikon-btn kecil" data-geser="turun" aria-label="Turunkan">' + ikon('chevD') + '</button></span>'; };

  /* ---------------- pemrosesan & unggah gambar ---------------- */
  var dukungWebp = (function () { try { return document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp') === 0; } catch (e) { return false; } })();
  function muatBitmap(blob) {
    if (window.createImageBitmap) return createImageBitmap(blob);
    return new Promise(function (ok, gagal) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { gagal(new Error('Gambar tidak bisa dibaca.')); }; i.src = URL.createObjectURL(blob); });
  }
  function keKanvas(bmp, maks) {
    var w = bmp.width, h = bmp.height, s = Math.min(1, maks / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height); return c;
  }
  function adaTransparan(c) {
    var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = 0;
    for (var i = 3; i < d.length; i += 4 * 7) if (d[i] < 250) { n++; if (n > 40) return true; }
    return false;
  }
  function keBlob(c, transparan) {
    var mime = dukungWebp ? 'image/webp' : (transparan ? 'image/png' : 'image/jpeg');
    return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, mime, 0.82); });
  }
  function keB64(blob) { return new Promise(function (ok, gagal) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.onerror = gagal; r.readAsDataURL(blob); }); }
  var _hapusLatar = null;
  function hapusLatar(blob) {
    if (!_hapusLatar) _hapusLatar = import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm');
    return _hapusLatar.then(function (m) { return (m.removeBackground || m.default)(blob); });
  }
  /** Mengompres, (opsional) menghapus latar, lalu mengunggah. Hasil: { u, t, transparan } */
  K.unggahGambar = function (file, o) {
    o = o || {};
    if (!/^image\/(png|jpe?g|webp|gif|avif)$/.test(file.type)) return Promise.reject(new Error('Format tidak didukung. Gunakan JPG, PNG, atau WebP.'));
    if (file.size > 15 * 1024 * 1024) return Promise.reject(new Error('Berkas terlalu besar (maks. 15 MB).'));
    var sumber = Promise.resolve(file);
    if (o.hapusLatar) sumber = hapusLatar(file).catch(function () { K.toast('Hapus latar gagal dimuat. Foto diunggah apa adanya.', 'peringatan'); return file; });
    return sumber.then(muatBitmap).then(function (bmp) {
      var besar = keKanvas(bmp, o.maks || 800), kecil = keKanvas(bmp, o.kecil || 400);
      var tr = o.hapusLatar || (file.type !== 'image/jpeg' && adaTransparan(besar));
      return Promise.all([keBlob(besar, tr), o.kecil === false ? null : keBlob(kecil, tr)]).then(function (b) {
        if (b[0].size > 1000000) throw new Error('Hasil kompresi masih > 1 MB. Gunakan gambar lebih kecil.');
        return Promise.all([keB64(b[0]), b[1] ? keB64(b[1]) : null]).then(function (s) {
          var files = [{ mime: b[0].type, b64: s[0], akhiran: o.kecil === false ? '' : '800' }];
          if (s[1]) files.push({ mime: b[1].type, b64: s[1], akhiran: '400' });
          return K.T('media.unggah', { jenis: o.jenis || 'produk', nama: o.nama || '', files: files }, { batasMs: 120000 }).then(function (r) {
            if (r.rawBase) K.S.rawBase = r.rawBase;
            return { u: r.paths[0], t: r.paths[1] || r.paths[0], transparan: !!tr, pratinjau: URL.createObjectURL(b[1] || b[0]) };
          });
        });
      });
    });
  };
  /** Unggah satu berkas tanpa ubah ukuran untuk logo/favicon (SVG dibiarkan). */
  K.unggahLogo = function (file, jenis, maks) {
    if (file.type === 'image/svg+xml') {
      if (file.size > 200000) return Promise.reject(new Error('SVG maks. 200 KB.'));
      return keB64(file).then(function (b64) { return K.T('media.unggah', { jenis: jenis, nama: jenis, files: [{ mime: 'image/svg+xml', b64: b64 }] }); }).then(function (r) { return r.paths[0]; });
    }
    return K.unggahGambar(file, { jenis: jenis, nama: jenis, maks: maks || 512, kecil: false }).then(function (r) { return r.u; });
  };

  /* ---------------- pasang admin sebagai aplikasi ---------------- */
  var acaraPasang = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); acaraPasang = e; });
  window.addEventListener('appinstalled', function () { acaraPasang = null; K.toast('Aplikasi Admin terpasang'); });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-pasang-admin]')) return;
    tutupSisi();
    if (acaraPasang) { var a = acaraPasang; acaraPasang = null; a.prompt(); return; }
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    K.modal({ judul: 'Pasang Admin di HP', batal: false, teksOk: 'Mengerti', html: '<ol class="langkah-pasang">' + (ios
      ? '<li>Buka halaman admin ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b>.</li>'
      : '<li>Buka halaman admin ini di <b>Chrome</b> pada HP.</li><li>Ketuk <b>titik tiga</b> di kanan atas.</li><li>Pilih <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>.</li>') + '</ol>' });
  });

  /* ---------------- boot ---------------- */
  function mulai() {
    var token = K.API.token, boot = K.simpan.get('kraam_boot', null);
    if (token && boot) {
      K.Sesi.terapkanBoot(boot);
      if (!location.hash) location.hash = '#/dashboard';
      app.tampilShell();   // 0 menunggu (F5)
      K.API.panggil('auth.boot', { _fresh: true }, { diam: true, sudahUlang: true }).then(function (b) {
        if (K.hashData(b) !== K.hashData(K.S)) { K.Sesi.terapkanBoot(b); app.gambarStatus(); K.Router.segarkanDiam(); Tayang.mulai(); }
      }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') { K.Sesi.hapus(); app.tampilLogin('Sesi berakhir. Silakan masuk lagi.'); } });
    } else app.tampilLogin();
  }
  document.addEventListener('DOMContentLoaded', mulai);
})();
