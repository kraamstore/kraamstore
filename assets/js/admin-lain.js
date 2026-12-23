/* =====================================================================
 * KRAAM STORE Admin — Kategori & Merek, Banner, Tampilan, SEO & Sistem,
 * Impor, Statistik, Publikasi
 * ===================================================================== */
(function () {
  'use strict';
  var K = window.KA, ikon = K.ikon, esc = K.esc, $ = K.$, $$ = K.$$;
  var HST = K.HST = K.HST || {};
  function galat(er) { K.toast(er.message, 'galat'); }

  /* =========================== KATEGORI & MEREK =========================== */
  K.Router.daftar('kategori', {
    judul: 'Kategori & Merek',
    render: function (ctx) {
      var tab = HST.kelompok = ctx.q.tab || HST.kelompok || 'kategori';
      var kat = tab === 'kategori', tabel = kat ? 'kategori' : 'merek', arr = K.S[tabel], kolom = kat ? 'kategori_id' : 'merek_id';
      var hitung = {}; K.S.produk.forEach(function (p) { hitung[p[kolom]] = (hitung[p[kolom]] || 0) + 1; });
      ctx.el.innerHTML = '<div class="tab-pil" role="tablist"><a role="tab" href="#/kategori?tab=kategori" aria-selected="' + kat + '">Kategori <span>' + K.S.kategori.length + '</span></a><a role="tab" href="#/kategori?tab=merek" aria-selected="' + !kat + '">Merek <span>' + K.S.merek.length + '</span></a></div>' +
        '<section class="kartu-panel"><div class="panel-kepala"><div><h2>' + (kat ? 'Kategori' : 'Merek') + '</h2><p class="catatan">Seret atau pakai tombol panah untuk mengatur urutan tampil di situs.</p></div><button class="btn btn-primer" data-tambah>' + ikon('plus') + ' Tambah ' + (kat ? 'Kategori' : 'Merek') + '</button></div>' +
        (arr.length ? '<ul class="daftar-urut">' + arr.map(function (x) {
          return '<li data-urut-id="' + x.id + '">' + K.tombolUrut() + '<span class="ikon-kelompok">' + (kat ? ikon(x.ikon) : (x.logo_url ? K.img(x.logo_url, '') : '<b>' + esc(x.nama.slice(0, 2)) + '</b>')) + '</span>' +
            '<div class="urut-isi"><b>' + esc(x.nama) + '</b><small>' + (hitung[x.id] || 0) + ' produk · /' + esc(x.slug) + '</small></div>' +
            K.sakelar('aktif', x.aktif, '<span class="sr">Aktif</span>', 'data-aktif="' + x.id + '"') +
            '<button class="ikon-btn kecil" data-edit="' + x.id + '" aria-label="Edit ' + esc(x.nama) + '">' + ikon('edit') + '</button><button class="ikon-btn kecil teks-merah" data-hapus="' + x.id + '" aria-label="Hapus ' + esc(x.nama) + '">' + ikon('trash') + '</button></li>';
        }).join('') + '</ul>' : K.kosong('Belum ada ' + tabel, 'Tambahkan ' + tabel + ' pertama.', '', 'layers')) + '</section>';
      var daftar = $('.daftar-urut', ctx.el);
      if (daftar) K.bisaUrut(daftar, K.debounce(function (ids) {
        K.T(tabel + '.urutkan', { ids: ids }).then(function (r) { r.data.forEach(function (x) { K.ganti(arr, x); }); arr.sort(function (a, b) { return ids.indexOf(a.id) - ids.indexOf(b.id); }); K.tandaiBerubah(); K.toast('Urutan disimpan'); }, galat);
      }, 500));
      ctx.el.addEventListener('change', function (e) {
        var id = e.target.getAttribute('data-aktif'); if (!id) return;
        var x = arr.find(function (a) { return a.id === id; });
        K.T(tabel + '.simpan', { data: Object.assign({}, x, { aktif: e.target.checked }), versi: x.versi }).then(function (r) { K.ganti(arr, r); K.tandaiBerubah(); K.toast(r.aktif ? 'Diaktifkan' : 'Dinonaktifkan — produknya tidak ikut terbit'); K.Router.segarkanDiam(); }, function (er) { e.target.checked = !e.target.checked; galat(er); });
      });
      ctx.el.addEventListener('click', function (e) {
        if (e.target.closest('[data-tambah]')) formKelompok(tabel, null);
        var ed = e.target.closest('[data-edit]'); if (ed) formKelompok(tabel, arr.find(function (a) { return a.id === ed.getAttribute('data-edit'); }));
        var h = e.target.closest('[data-hapus]'); if (h) hapusKelompok(tabel, arr.find(function (a) { return a.id === h.getAttribute('data-hapus'); }));
      });
    }
  });
  function formKelompok(tabel, x) {
    var kat = tabel === 'kategori', logo = x ? x.logo_url : '';
    K.modal({
      judul: (x ? 'Edit ' : 'Tambah ') + (kat ? 'Kategori' : 'Merek'),
      html: '<div class="field"><label for="k-nama">Nama</label><input id="k-nama" name="nama" maxlength="60" value="' + esc(x ? x.nama : '') + '" required></div>' +
        (kat ? '<fieldset class="field"><legend>Ikon</legend><div class="pilih-ikon">' + K.S.konstanta.ikonKategori.map(function (n) { return '<label title="' + n + '"><input type="radio" name="ikon" value="' + n + '"' + ((x ? x.ikon : 'aksesoris') === n ? ' checked' : '') + '><span>' + ikon(n) + '</span></label>'; }).join('') + '</div></fieldset>'
          : '<div class="field"><label>Logo (opsional)</label><div class="unggah-logo"><span class="logo-pratinjau">' + (logo ? K.img(logo, '') : ikon('image')) + '</span><label class="btn btn-garis kecil"><input type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" hidden data-logo>' + ikon('upload') + ' Pilih logo</label><button type="button" class="btn btn-hantu kecil" data-hapus-logo>Hapus</button></div><input type="hidden" name="logo_url" value="' + esc(logo) + '"></div>') +
        K.sakelar('aktif', x ? x.aktif : true, 'Aktif'),
      saatBuka: function (f) {
        var inp = f.querySelector('[data-logo]'); if (!inp) return;
        inp.addEventListener('change', function () {
          var file = inp.files[0]; if (!file) return;
          var tombol = f.querySelector('[type=submit]'); tombol.disabled = true;
          f.querySelector('.logo-pratinjau').innerHTML = '<span class="pemutar"></span>';
          K.unggahLogo(file, 'merek', 256).then(function (path) { f.logo_url.value = path; f.querySelector('.logo-pratinjau').innerHTML = K.img(path, ''); }, function (er) { f.querySelector('.logo-pratinjau').innerHTML = ikon('image'); galat(er); }).then(function () { tombol.disabled = false; });
        });
        f.querySelector('[data-hapus-logo]').addEventListener('click', function () { f.logo_url.value = ''; f.querySelector('.logo-pratinjau').innerHTML = ikon('image'); });
      },
      saatOk: function (f) {
        var d = { id: x ? x.id : '', nama: f.nama.value, aktif: f.aktif.checked };
        if (kat) d.ikon = (f.querySelector('[name=ikon]:checked') || {}).value; else d.logo_url = f.logo_url.value;
        return K.T(tabel + '.simpan', { data: d, versi: x ? x.versi : undefined }).then(function (r) { K.ganti(K.S[tabel], r); K.tandaiBerubah(); K.toast('Tersimpan'); K.Router.segarkanDiam(); });
      }
    });
  }
  function hapusKelompok(tabel, x) {
    K.konfirmasi('Hapus ' + x.nama + '?', 'Data ini akan dihapus permanen.', { bahaya: true, teksOk: 'Hapus' }).then(function (ok) {
      if (!ok) return;
      K.T(tabel + '.hapus', { id: x.id }).then(function () { K.buang(K.S[tabel], x.id); K.tandaiBerubah(); K.toast('Dihapus'); K.Router.segarkanDiam(); }, function (er) {
        if (er.code !== 'MASIH_DIPAKAI') return galat(er);
        var lain = K.S[tabel].filter(function (a) { return a.id !== x.id; });
        K.modal({
          judul: 'Masih dipakai ' + er.fields.jumlah + ' produk', teksOk: 'Pindahkan & hapus', bahaya: true,
          html: '<p class="teks-modal">Pindahkan produk berikut ke ' + tabel + ' lain sebelum menghapus <b>' + esc(x.nama) + '</b>:</p><ul class="daftar-ringkas">' + er.fields.produk.slice(0, 10).map(function (p) { return '<li>' + esc(p.nama) + '</li>'; }).join('') + (er.fields.jumlah > 10 ? '<li>… dan ' + (er.fields.jumlah - 10) + ' lainnya</li>' : '') + '</ul>' +
            '<div class="field"><label for="ke">Pindahkan ke</label><select id="ke" name="ke" class="pilih">' + lain.map(function (a) { return '<option value="' + a.id + '">' + esc(a.nama) + '</option>'; }).join('') + '</select></div>',
          saatOk: function (f) {
            if (!f.ke.value) throw new K.ApiError('VALIDATION', 'Pilih tujuan.', { ke: 'Pilih tujuan.' });
            return K.T(tabel + '.pindahkan', { dari: x.id, ke: f.ke.value }).then(function (r) {
              r.produk.forEach(function (p) { K.ganti(K.S.produk, p); });
              return K.T(tabel + '.hapus', { id: x.id });
            }).then(function () { K.buang(K.S[tabel], x.id); K.tandaiBerubah(); K.toast('Produk dipindahkan & ' + tabel + ' dihapus'); K.Router.segarkanDiam(); });
          }
        });
      });
    });
  }

  /* =========================== BANNER =========================== */
  function statusBanner(b) {
    if (!b.aktif) return ['Nonaktif', 'sembunyi'];
    var n = Date.now();
    if (b.mulai && new Date(b.mulai).getTime() > n) return ['Terjadwal', 'terjadwal'];
    if (b.selesai && new Date(b.selesai).getTime() <= n) return ['Berakhir', 'arsip'];
    return ['Tayang', 'aktif'];
  }
  K.Router.daftar('banner', {
    judul: 'Banner',
    render: function (ctx) {
      var arr = K.S.banner;
      ctx.el.innerHTML = '<section class="kartu-panel"><div class="panel-kepala"><div><h2>Banner</h2><p class="catatan">Hero tampil sebagai karusel di atas beranda; Promo tampil di tengah beranda (yang pertama aktif).</p></div><button class="btn btn-primer" data-tambah>' + ikon('plus') + ' Tambah Banner</button></div>' +
        (arr.length ? '<ul class="daftar-urut daftar-banner">' + arr.map(function (b) {
          var s = statusBanner(b);
          return '<li data-urut-id="' + b.id + '">' + K.tombolUrut() + '<span class="banner-thumb">' + (b.gambar_url ? K.img(b.gambar_url, '') : '<span class="banner-tanpa">' + esc(b.judul) + '</span>') + '</span>' +
            '<div class="urut-isi"><b>' + esc(b.judul) + (b.judul_sorot ? ' <span class="teks-aksen">' + esc(b.judul_sorot) + '</span>' : '') + '</b><small><span class="pil-jenis">' + (b.jenis === 'promo' ? 'Promo' : 'Hero') + '</span> ' + (b.mulai || b.selesai ? K.tgl(b.mulai) + ' – ' + K.tgl(b.selesai) : 'Tanpa jadwal') + '</small></div>' +
            '<span class="badge badge-' + s[1] + '">' + s[0] + '</span>' + K.sakelar('aktif', b.aktif, '<span class="sr">Aktif</span>', 'data-aktif="' + b.id + '"') +
            '<button class="ikon-btn kecil" data-edit="' + b.id + '" aria-label="Edit banner">' + ikon('edit') + '</button><button class="ikon-btn kecil teks-merah" data-hapus="' + b.id + '" aria-label="Hapus banner">' + ikon('trash') + '</button></li>';
        }).join('') + '</ul>' : K.kosong('Belum ada banner', 'Tanpa banner, hero diisi otomatis dari produk unggulan (gaya Studio, bisa dimatikan di menu Tampilan) atau disembunyikan (gaya Neon).', '', 'image')) + '</section>';
      var daftar = $('.daftar-urut', ctx.el);
      if (daftar) K.bisaUrut(daftar, K.debounce(function (ids) { K.T('banner.urutkan', { ids: ids }).then(function (r) { r.data.forEach(function (x) { K.ganti(arr, x); }); arr.sort(function (a, b) { return ids.indexOf(a.id) - ids.indexOf(b.id); }); K.tandaiBerubah(); K.toast('Urutan disimpan'); }, galat); }, 500));
      ctx.el.addEventListener('change', function (e) {
        var id = e.target.getAttribute('data-aktif'); if (!id) return;
        var b = arr.find(function (a) { return a.id === id; });
        K.T('banner.simpan', { data: Object.assign({}, b, { aktif: e.target.checked }), versi: b.versi }).then(function (r) { K.ganti(arr, r); K.tandaiBerubah(); K.Router.segarkanDiam(); }, function (er) { e.target.checked = !e.target.checked; galat(er); });
      });
      ctx.el.addEventListener('click', function (e) {
        if (e.target.closest('[data-tambah]')) formBanner(null);
        var ed = e.target.closest('[data-edit]'); if (ed) formBanner(arr.find(function (a) { return a.id === ed.getAttribute('data-edit'); }));
        var h = e.target.closest('[data-hapus]'); if (h) K.konfirmasi('Hapus banner?', 'Banner akan dihapus permanen.', { bahaya: true, teksOk: 'Hapus' }).then(function (ok) { if (ok) K.T('banner.hapus', { id: h.getAttribute('data-hapus') }).then(function () { K.buang(arr, h.getAttribute('data-hapus')); K.tandaiBerubah(); K.toast('Banner dihapus'); K.Router.segarkanDiam(); }, galat); });
      });
    }
  });
  function keLokal(iso) { if (!iso) return ''; var d = new Date(iso); if (isNaN(d)) return ''; var p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function formBanner(b) {
    b = b || { jenis: 'hero', aktif: true };
    var gambarField = function (nama, label, nilai) { return '<div class="field"><label>' + label + '</label><div class="unggah-banner" data-gb="' + nama + '"><span class="banner-pratinjau">' + (nilai ? K.img(nilai, '') : ikon('image')) + '</span><div><label class="btn btn-garis kecil"><input type="file" accept="image/png,image/jpeg,image/webp" hidden data-file="' + nama + '">' + ikon('upload') + ' Pilih gambar</label> <button type="button" class="btn btn-hantu kecil" data-kosongkan="' + nama + '">Hapus</button></div></div><input type="hidden" name="' + nama + '" value="' + esc(nilai || '') + '"></div>'; };
    K.modal({
      judul: (b.id ? 'Edit' : 'Tambah') + ' Banner', lebar: true,
      html: '<div class="segmen" role="radiogroup" aria-label="Jenis"><label><input type="radio" name="jenis" value="hero"' + (b.jenis !== 'promo' ? ' checked' : '') + '><span>Hero (karusel atas)</span></label><label><input type="radio" name="jenis" value="promo"' + (b.jenis === 'promo' ? ' checked' : '') + '><span>Promo (tengah)</span></label></div>' +
        '<div class="grid-field"><div class="field"><label for="b-lk">Label kecil</label><input id="b-lk" name="label_kecil" maxlength="40" value="' + esc(b.label_kecil || '') + '" placeholder="LEVEL UP"></div><div class="field"><label for="b-tt">Teks tombol</label><input id="b-tt" name="teks_tombol" maxlength="30" value="' + esc(b.teks_tombol || '') + '" placeholder="Lihat Produk"></div></div>' +
        '<div class="grid-field"><div class="field"><label for="b-jd">Judul <i>*</i></label><input id="b-jd" name="judul" maxlength="60" value="' + esc(b.judul || '') + '" placeholder="GEAR UP."></div><div class="field"><label for="b-js">Judul sorot (baris kedua)</label><input id="b-js" name="judul_sorot" maxlength="60" value="' + esc(b.judul_sorot || '') + '" placeholder="MAIN LEBIH JAGO."></div></div>' +
        '<div class="field"><label for="b-sj">Subjudul</label><input id="b-sj" name="subjudul" maxlength="160" value="' + esc(b.subjudul || '') + '"></div>' +
        '<div class="field"><label for="b-url">Link tujuan</label><input id="b-url" name="link_tujuan" value="' + esc(b.link_tujuan || '') + '" placeholder="katalog/?kategori=keyboard atau link affiliate"><p class="bantuan">Halaman internal: <code>katalog/</code>, <code>promo/</code>, <code>katalog/?kategori=slug</code>, <code>p/slug-produk/</code>.</p></div>' +
        '<div class="grid-field">' + gambarField('gambar_url', 'Gambar desktop (opsional)', b.gambar_url) + gambarField('gambar_mobile_url', 'Gambar HP (opsional)', b.gambar_mobile_url) + '</div>' +
        '<p class="bantuan">Tanpa gambar, banner hero menampilkan foto produk Anda secara otomatis.</p>' +
        '<div class="grid-field"><div class="field"><label for="b-m">Mulai tayang</label><input id="b-m" type="datetime-local" name="mulai" value="' + keLokal(b.mulai) + '"></div><div class="field"><label for="b-s">Selesai tayang</label><input id="b-s" type="datetime-local" name="selesai" value="' + keLokal(b.selesai) + '"></div></div>' +
        K.sakelar('aktif', b.aktif, 'Aktif'),
      saatBuka: function (f) {
        f.addEventListener('change', function (e) {
          var n = e.target.getAttribute('data-file'); if (!n || !e.target.files[0]) return;
          var w = f.querySelector('[data-gb="' + n + '"] .banner-pratinjau'), tombol = f.querySelector('[type=submit]');
          w.innerHTML = '<span class="pemutar"></span>'; tombol.disabled = true;
          K.unggahGambar(e.target.files[0], { jenis: 'banner', nama: f.judul.value || 'banner', maks: n === 'gambar_url' ? 1600 : 900, kecil: false }).then(function (r) { f[n].value = r.u; w.innerHTML = '<img src="' + r.pratinjau + '" alt="">'; }, function (er) { w.innerHTML = ikon('image'); galat(er); }).then(function () { tombol.disabled = false; });
        });
        f.addEventListener('click', function (e) { var n = e.target.getAttribute('data-kosongkan'); if (n) { f[n].value = ''; f.querySelector('[data-gb="' + n + '"] .banner-pratinjau').innerHTML = ikon('image'); } });
      },
      saatOk: function (f) {
        var lokalKeIso = function (v) { if (!v) return ''; var d = new Date(v); return isNaN(d) ? '' : d.toISOString(); };
        var d = { id: b.id || '', jenis: f.querySelector('[name=jenis]:checked').value, label_kecil: f.label_kecil.value, judul: f.judul.value, judul_sorot: f.judul_sorot.value, subjudul: f.subjudul.value, teks_tombol: f.teks_tombol.value, link_tujuan: f.link_tujuan.value.trim().replace(/^\//, ''), gambar_url: f.gambar_url.value, gambar_mobile_url: f.gambar_mobile_url.value, mulai: lokalKeIso(f.mulai.value), selesai: lokalKeIso(f.selesai.value), aktif: f.aktif.checked };
        return K.T('banner.simpan', { data: d, versi: b.versi }).then(function (r) { K.ganti(K.S.banner, r); K.tandaiBerubah(); K.toast('Banner tersimpan'); K.Router.segarkanDiam(); });
      }
    });
  }

  /* =========================== TAMPILAN =========================== */
  var PRESET = { 'purple-lime': ['Purple Lime', '#8B5CF6', '#A3E635'], 'neon-cyan': ['Neon Cyan', '#06B6D4', '#22D3EE'], crimson: ['Crimson', '#E11D48', '#FB923C'], stealth: ['Stealth', '#71717A', '#4ADE80'] };
  var PALET = { navy: ['Navy Krem', '#243B5A', '#F9CDA9', '#F9F5F1'], laut: ['Laut', '#0F4C5C', '#F7D08A', '#F3F7F7'], zaitun: ['Zaitun', '#3F5138', '#F2D6A2', '#F7F6EF'], terakota: ['Terakota', '#8A3B24', '#F6D5B8', '#FBF5F0'], plum: ['Plum', '#4B2E55', '#F5C9CF', '#FAF5F7'], arang: ['Arang', '#26282C', '#E9E2D6', '#F6F5F3'] };
  var STUDIO_BAWAAN = { palet: 'navy', primer: '#243B5A', aksen: '#F9CDA9', latar: '#F9F5F1', font_judul: 'Plus Jakarta Sans', font_isi: 'Inter', sudut: 20, hero: 'penuh', hero_otomatis: true, kategori: 'kotak', cincin: true, nav: 'melayang' };
  var UNGGUL_BAWAAN = [{ ikon: 'medal', teks: 'Gear Pilihan' }, { ikon: 'tag', teks: 'Harga Dicek Berkala' }, { ikon: 'bag', teks: 'Beli Langsung di Shopee' }];
  var IKON_UNGGUL = ['medal', 'leaf', 'truck', 'shield', 'gift', 'tag', 'bag', 'heart', 'star', 'zap', 'clock', 'check', 'layers', 'sparkle', 'headset', 'controller'];
  var NAMA_IKON = { medal: 'Medali', leaf: 'Daun', truck: 'Truk', shield: 'Perisai', gift: 'Kado', tag: 'Label harga', bag: 'Tas belanja', heart: 'Hati', star: 'Bintang', zap: 'Petir', clock: 'Jam', check: 'Centang', layers: 'Lapisan', sparkle: 'Kilau', headset: 'Headset', controller: 'Controller' };
  var JUDUL_BAWAAN = { unggulan: 'Pilihan Teratas', terbaru: 'Terbaru', terpopuler: 'Terpopuler', promo: 'Promo Spesial', merek: 'Merek', serupa: 'Produk Serupa' };
  var SEKSI = { hero: 'Hero / Banner atas', keunggulan: 'Kartu Keunggulan', kategori: 'Kategori', unggulan: 'Pilihan Teratas', promo_banner: 'Banner Promo', terbaru: 'Terbaru', terpopuler: 'Terpopuler', promo: 'Promo Spesial', merek: 'Merek' };
  var KUNCI_TAMPILAN = ['gaya', 'studio', 'keunggulan', 'judul_seksi', 'teks_cari', 'teks_tombol_beli', 'tema_preset', 'warna_primer', 'warna_aksen', 'font_judul', 'font_isi', 'latar', 'latar_url', 'nama_situs', 'slogan', 'logo_url', 'favicon_url', 'teks_tombol_hero', 'teks_tombol_promo', 'susunan_beranda', 'gaya_kartu'];
  function lumi(h) { return [1, 3, 5].map(function (i) { var x = parseInt(h.substr(i, 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }).reduce(function (a, c, i) { return a + c * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function kontras(a, b) { var l1 = lumi(a), l2 = lumi(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
  /** Melengkapi pengaturan lama (sebelum v2) dengan nilai bawaan. */
  function lengkapi(p) {
    var st = JSON.parse(JSON.stringify(p));
    st.gaya = st.gaya || 'studio';
    st.studio = Object.assign({}, STUDIO_BAWAAN, st.studio || {});
    st.keunggulan = (st.keunggulan || UNGGUL_BAWAAN).slice(0, 3);
    st.judul_seksi = Object.assign({}, JUDUL_BAWAAN, st.judul_seksi || {});
    st.teks_cari = st.teks_cari || 'Cari keyboard, mouse, headset…';
    st.teks_tombol_beli = st.teks_tombol_beli || 'Beli di Shopee';
    var ada = {}; st.susunan_beranda.forEach(function (s) { ada[s.id] = 1; });
    if (!ada.keunggulan) st.susunan_beranda.splice(st.susunan_beranda.findIndex(function (s) { return s.id === 'hero'; }) + 1, 0, { id: 'keunggulan', tampil: true });
    if (st.gaya_kartu.tampilMerek === undefined) st.gaya_kartu.tampilMerek = false;
    if (st.gaya_kartu.tampilTombolBeli === undefined) st.gaya_kartu.tampilTombolBeli = true;
    return st;
  }
  K.Router.daftar('tampilan', {
    judul: 'Tampilan',
    render: function (ctx) {
      var st = lengkapi(K.S.pengaturan), sd = st.studio, awal = '', unggah = 0, menyimpan = false;
      var pilihan = function (nama, label, nilai, opsi, bantuan) { return '<div class="field"><span class="label-field">' + label + '</span><div class="segmen" role="radiogroup" aria-label="' + label + '">' + opsi.map(function (o) { return '<label><input type="radio" name="' + nama + '" value="' + o[0] + '"' + (nilai === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div>' + (bantuan ? '<p class="bantuan">' + bantuan + '</p>' : '') + '</div>'; };
      var fontPilih = function (id, nama, label, nilai) { return '<div class="field"><label for="' + id + '">' + label + '</label><select id="' + id + '" name="' + nama + '" class="pilih">' + K.S.konstanta.fonts.map(function (f) { return '<option' + (nilai === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></div>'; };
      var warna = function (id, nama, label, nilai) { return '<div class="field" data-field="' + nama + '"><label for="' + id + '">' + label + '</label><div class="input-warna"><input type="color" id="' + id + '" name="' + nama + '" value="' + esc(nilai) + '"><input aria-label="Kode ' + label + '" data-hex="' + nama + '" value="' + esc(nilai) + '" maxlength="7"></div><p class="bantuan" data-kontras="' + nama + '"></p></div>'; };
      var teks = function (id, nama, label, nilai, maks, bantuan) { return '<div class="field"><label for="' + id + '">' + label + '</label><input id="' + id + '" name="' + nama + '" maxlength="' + maks + '" value="' + esc(nilai) + '">' + (bantuan ? '<p class="bantuan">' + bantuan + '</p>' : '') + '</div>'; };
      var ikonU = K.S.konstanta.ikonKeunggulan || IKON_UNGGUL;
      var barisU = [0, 1, 2].map(function (i) {
        var x = st.keunggulan[i] || { ikon: 'check', teks: '' };
        return '<div class="baris-unggul"><span class="ikon-kelompok" data-ikon-u="' + i + '">' + ikon(x.ikon) + '</span><select class="pilih" name="ku_ikon' + i + '" aria-label="Ikon kartu ' + (i + 1) + '">' + ikonU.map(function (n) { return '<option value="' + n + '"' + (x.ikon === n ? ' selected' : '') + '>' + esc(NAMA_IKON[n] || n) + '</option>'; }).join('') + '</select><input name="ku_teks' + i + '" maxlength="32" value="' + esc(x.teks) + '" placeholder="Kosong = kartu disembunyikan" aria-label="Teks kartu ' + (i + 1) + '"></div>';
      }).join('');
      ctx.el.innerHTML = '<form class="grid-tampilan" novalidate><div class="form-kiri">' +
        '<section class="kartu-panel"><h2>Gaya Tampilan</h2><p class="catatan">Kedua gaya menyimpan warna dan font masing-masing, jadi aman berpindah kapan saja.</p><div class="grid-gaya">' +
          [['studio', 'Studio', 'Terang, bersih, kartu membulat'], ['neon', 'Neon', 'Gelap, menyala (tampilan lama)']].map(function (g) { return '<label class="gaya-pilih gaya-' + g[0] + '"><input type="radio" name="gaya" value="' + g[0] + '"' + (st.gaya === g[0] ? ' checked' : '') + '><span><i aria-hidden="true"><u></u><u></u><u></u></i><b>' + g[1] + '</b><small>' + g[2] + '</small></span></label>'; }).join('') + '</div></section>' +
        '<section class="kartu-panel" data-hanya="studio" data-field="studio"><h2>Warna & Font Studio</h2><div class="grid-preset">' + Object.keys(PALET).map(function (k) { var p = PALET[k]; return '<label class="preset"><input type="radio" name="s_palet" value="' + k + '"' + (sd.palet === k ? ' checked' : '') + '><span><i style="background:' + p[1] + '"></i><i style="background:' + p[2] + '"></i><i style="background:' + p[3] + '"></i><b>' + p[0] + '</b></span></label>'; }).join('') + '</div>' +
          '<div class="grid-field tiga">' + warna('s-p', 's_primer', 'Warna utama', sd.primer) + warna('s-a', 's_aksen', 'Warna aksen', sd.aksen) + warna('s-l', 's_latar', 'Warna latar', sd.latar) + '</div>' +
          '<div class="grid-field">' + fontPilih('s-fj', 's_font_judul', 'Font judul', sd.font_judul) + fontPilih('s-fi', 's_font_isi', 'Font isi', sd.font_isi) + '</div></section>' +
        '<section class="kartu-panel" data-hanya="studio"><h2>Bentuk & Tata Letak Studio</h2>' +
          '<div class="field"><label for="s-r">Lengkung sudut kartu: <output data-sudut>' + sd.sudut + '</output> px</label><input id="s-r" type="range" name="s_sudut" min="0" max="32" step="2" value="' + sd.sudut + '"></div>' +
          '<div class="grid-field">' + pilihan('s_hero', 'Bentuk hero', sd.hero, [['penuh', 'Penuh'], ['kartu', 'Kartu berjajar']]) + pilihan('s_kategori', 'Ikon kategori', sd.kategori, [['kotak', 'Kotak'], ['bulat', 'Bulat']]) + '</div>' +
          pilihan('s_nav', 'Menu bawah (HP)', sd.nav, [['melayang', 'Melayang'], ['menempel', 'Menempel']]) +
          '<div class="tumpuk-sakelar">' + K.sakelar('s_hero_otomatis', sd.hero_otomatis, 'Isi hero dari produk unggulan bila tidak ada banner aktif') + K.sakelar('s_cincin', sd.cincin, 'Hiasan cincin di bawah foto produk (halaman detail)') + '</div></section>' +
        '<section class="kartu-panel" data-hanya="neon"><h2>Warna & Font Neon</h2><div class="grid-preset">' + Object.keys(PRESET).map(function (k) { var p = PRESET[k]; return '<label class="preset"><input type="radio" name="tema_preset" value="' + k + '"' + (st.tema_preset === k ? ' checked' : '') + '><span><i style="background:' + p[1] + '"></i><i style="background:' + p[2] + '"></i><b>' + p[0] + '</b></span></label>'; }).join('') + '</div>' +
          '<div class="grid-field">' + warna('t-p', 'warna_primer', 'Warna primer', st.warna_primer) + warna('t-a', 'warna_aksen', 'Warna aksen (tombol beli)', st.warna_aksen) + '</div>' +
          '<div class="grid-field">' + fontPilih('t-fj', 'font_judul', 'Font judul', st.font_judul) + fontPilih('t-fi', 'font_isi', 'Font isi', st.font_isi) + '</div></section>' +
        '<section class="kartu-panel"><h2>Latar Halaman</h2><div class="segmen" role="radiogroup" aria-label="Latar">' + [['gradasi', 'Gradasi halus'], ['polos', 'Warna polos'], ['gambar', 'Gambar']].map(function (l) { return '<label><input type="radio" name="latar" value="' + l[0] + '"' + (st.latar === l[0] ? ' checked' : '') + '><span>' + l[1] + '</span></label>'; }).join('') + '</div>' +
          '<div class="field" data-latar-gambar><label>Gambar latar</label><div class="unggah-logo"><span class="logo-pratinjau lebar">' + (st.latar_url ? K.img(st.latar_url, '') : ikon('image')) + '</span><label class="btn btn-garis kecil"><input type="file" accept="image/png,image/jpeg,image/webp" hidden data-up="latar_url">' + ikon('upload') + ' Pilih</label></div></div></section>' +
        '<section class="kartu-panel"><h2>Identitas & Teks</h2><div class="grid-field">' + teks('t-n', 'nama_situs', 'Nama situs', st.nama_situs, 40) + teks('t-s', 'slogan', 'Slogan', st.slogan, 60) + '</div>' +
          '<div class="grid-field"><div class="field"><label>Logo</label><div class="unggah-logo"><span class="logo-pratinjau">' + (st.logo_url ? K.img(st.logo_url, '') : ikon('controller')) + '</span><label class="btn btn-garis kecil"><input type="file" accept="image/png,image/svg+xml,image/webp" hidden data-up="logo_url">' + ikon('upload') + ' Pilih</label><button type="button" class="btn btn-hantu kecil" data-hapus-up="logo_url">Hapus</button></div></div>' +
          '<div class="field"><label>Favicon</label><div class="unggah-logo"><span class="logo-pratinjau kecil">' + (st.favicon_url ? K.img(st.favicon_url, '') : ikon('image')) + '</span><label class="btn btn-garis kecil"><input type="file" accept="image/png,image/svg+xml" hidden data-up="favicon_url">' + ikon('upload') + ' Pilih</label><button type="button" class="btn btn-hantu kecil" data-hapus-up="favicon_url">Hapus</button></div></div></div>' +
          '<div class="grid-field">' + teks('t-tb', 'teks_tombol_beli', 'Teks tombol beli', st.teks_tombol_beli, 24, 'Tampil di halaman produk. Paling rapi maks. 14 huruf.') + teks('t-tc', 'teks_cari', 'Teks kolom pencarian', st.teks_cari, 40) + '</div>' +
          '<div class="grid-field">' + teks('t-th', 'teks_tombol_hero', 'Teks tombol hero', st.teks_tombol_hero, 30) + teks('t-tp', 'teks_tombol_promo', 'Teks tombol promo', st.teks_tombol_promo, 30) + '</div></section>' +
        '<section class="kartu-panel" data-hanya="studio"><h2>Kartu Keunggulan</h2><p class="catatan">Tiga kartu kecil di bawah hero. Hanya tampil di laptop dan tablet, disembunyikan di HP. Tulis hanya hal yang benar tentang toko Anda. Ongkir dan garansi ditentukan penjual di Shopee.</p>' + barisU + '</section>' +
        '<section class="kartu-panel"><h2>Judul Bagian</h2><div class="grid-field tiga">' + Object.keys(JUDUL_BAWAAN).map(function (id) { return teks('j-' + id, 'j_' + id, JUDUL_BAWAAN[id], st.judul_seksi[id], 30); }).join('') + '</div></section>' +
        '<section class="kartu-panel"><h2>Susunan Beranda</h2><p class="catatan">Seret untuk mengubah urutan, sakelar untuk menampilkan/menyembunyikan. Bagian tanpa isi otomatis tersembunyi.</p><ul class="daftar-urut" data-susunan>' + st.susunan_beranda.map(function (s) { return '<li data-urut-id="' + s.id + '">' + K.tombolUrut() + '<div class="urut-isi"><b>' + esc(SEKSI[s.id] || s.id) + '</b></div>' + K.sakelar('seksi_' + s.id, s.tampil, '<span class="sr">Tampilkan ' + esc(SEKSI[s.id]) + '</span>', 'data-seksi="' + s.id + '"') + '</li>'; }).join('') + '</ul></section>' +
        '<section class="kartu-panel"><h2>Kartu Produk</h2><div class="segmen" role="radiogroup" aria-label="Rasio foto"><label><input type="radio" name="rasio" value="1:1"' + (st.gaya_kartu.rasio !== '4:5' ? ' checked' : '') + '><span>Foto 1:1</span></label><label><input type="radio" name="rasio" value="4:5"' + (st.gaya_kartu.rasio === '4:5' ? ' checked' : '') + '><span>Foto 4:5</span></label></div>' +
          '<div class="tumpuk-sakelar">' + K.sakelar('tampilRating', st.gaya_kartu.tampilRating, 'Tampilkan rating Shopee') + K.sakelar('tampilRingkasan', st.gaya_kartu.tampilRingkasan, 'Tampilkan ringkasan') + K.sakelar('tampilMerek', st.gaya_kartu.tampilMerek, 'Tampilkan merek') + K.sakelar('tampilTombolBeli', st.gaya_kartu.tampilTombolBeli, 'Tampilkan tombol keranjang di kartu') + K.sakelar('efekTilt', st.gaya_kartu.efekTilt, 'Efek tilt 2.5D (desktop)') + '</div></section>' +
        '</div><aside class="form-kanan"><div class="lengket"><section class="kartu-panel panel-pratinjau"><h2>Pratinjau langsung</h2><div class="segmen" role="radiogroup" aria-label="Halaman pratinjau"><label><input type="radio" name="_hal" value="beranda" checked><span>Beranda</span></label><label><input type="radio" name="_hal" value="katalog"><span>Katalog</span></label><label><input type="radio" name="_hal" value="detail"><span>Produk</span></label></div>' +
          '<div class="hp-asli"><iframe title="Pratinjau situs" data-bingkai></iframe><p class="hp-muat">' + '<span class="pemutar"></span> Memuat pratinjau…</p></div><p class="bantuan">Berubah saat Anda mengedit, sebelum disimpan.</p></section></div></aside>' +
        '<div class="kaki-form"><span class="catatan" data-info></span><button type="button" class="btn btn-garis" data-reset>Batalkan</button><button type="submit" class="btn btn-primer" value="draf">' + ikon('check') + ' Simpan draf</button><button type="submit" class="btn btn-aksen" value="tayang">' + ikon('send') + ' Simpan & tayangkan</button></div></form>';
      var f = $('form', ctx.el), bingkai = $('[data-bingkai]', f);
      var cek = function (n) { return f.querySelector('[name=' + n + ']:checked').value; };
      var baca = function () {
        st.gaya = cek('gaya');
        st.studio = { palet: (f.querySelector('[name=s_palet]:checked') || {}).value || 'kustom', primer: f.s_primer.value.toUpperCase(), aksen: f.s_aksen.value.toUpperCase(), latar: f.s_latar.value.toUpperCase(), font_judul: f.s_font_judul.value, font_isi: f.s_font_isi.value,
          sudut: Number(f.s_sudut.value), hero: cek('s_hero'), hero_otomatis: f.s_hero_otomatis.checked, kategori: cek('s_kategori'), cincin: f.s_cincin.checked, nav: cek('s_nav') };
        st.keunggulan = [0, 1, 2].map(function (i) { return { ikon: f['ku_ikon' + i].value, teks: f['ku_teks' + i].value.trim() }; }).filter(function (x) { return x.teks; });
        Object.keys(JUDUL_BAWAAN).forEach(function (id) { st.judul_seksi[id] = f['j_' + id].value.trim() || JUDUL_BAWAAN[id]; });
        st.teks_cari = f.teks_cari.value; st.teks_tombol_beli = f.teks_tombol_beli.value.trim();
        st.tema_preset = (f.querySelector('[name=tema_preset]:checked') || {}).value || st.tema_preset;
        st.warna_primer = f.warna_primer.value.toUpperCase(); st.warna_aksen = f.warna_aksen.value.toUpperCase();
        st.font_judul = f.font_judul.value; st.font_isi = f.font_isi.value; st.latar = cek('latar');
        st.nama_situs = f.nama_situs.value; st.slogan = f.slogan.value; st.teks_tombol_hero = f.teks_tombol_hero.value; st.teks_tombol_promo = f.teks_tombol_promo.value;
        st.susunan_beranda = $$('[data-susunan] [data-urut-id]', f).map(function (li) { var id = li.getAttribute('data-urut-id'); return { id: id, tampil: f.querySelector('[data-seksi="' + id + '"]').checked }; });
        st.gaya_kartu = { rasio: cek('rasio'), tampilRating: f.tampilRating.checked, tampilRingkasan: f.tampilRingkasan.checked, efekTilt: f.efekTilt.checked, tampilMerek: f.tampilMerek.checked, tampilTombolBeli: f.tampilTombolBeli.checked };
      };
      var ambil = function () { var o = {}; KUNCI_TAMPILAN.forEach(function (k) { o[k] = st[k]; }); return o; };
      var kirim = K.debounce(function () { if (bingkai.contentWindow) bingkai.contentWindow.postMessage({ jenis: 'kraam-pratinjau', pengaturan: JSON.parse(JSON.stringify(ambil())), rawBase: K.S.rawBase }, location.origin); }, 140);
      var nilaiKontras = function (nama, k, min, salah) { var ok = k >= min; $('[data-kontras=' + nama + ']', f).innerHTML = '<span class="' + (ok ? 'teks-hijau' : 'teks-merah') + '">' + (ok ? 'Kontras ' + k.toFixed(1).replace('.', ',') + ':1 ✓' : salah) + '</span>'; return ok; };
      var gambar = function () {
        var s = st.studio, sah;
        if (st.gaya === 'studio') {
          var a = nilaiKontras('s_primer', Math.min(kontras(s.primer, '#FFFFFF'), kontras(s.primer, s.latar)), 4.5, 'Terlalu terang. Pilih warna lebih gelap.');
          var terang = lumi(s.latar) >= 0.6; $('[data-kontras=s_latar]', f).innerHTML = terang ? '' : '<span class="teks-merah">Latar Studio harus terang.</span>';
          sah = a && terang;
        } else {
          var kp = nilaiKontras('warna_primer', kontras(st.warna_primer, '#0A0A12'), 3, 'Terlalu gelap (min. 3:1).'), ka = nilaiKontras('warna_aksen', kontras(st.warna_aksen, '#0A0A12'), 4.5, 'Terlalu gelap (min. 4,5:1).');
          sah = kp && ka;
        }
        $$('[data-hanya]', f).forEach(function (el) { el.hidden = el.getAttribute('data-hanya') !== st.gaya; });
        $('[data-latar-gambar]', f).hidden = st.latar !== 'gambar';
        $('[data-sudut]', f).textContent = s.sudut;
        [0, 1, 2].forEach(function (i) { $('[data-ikon-u="' + i + '"]', f).innerHTML = ikon(f['ku_ikon' + i].value); });
        var ubah = JSON.stringify(st) !== awal;
        $$('[type=submit]', f).forEach(function (b) { b.disabled = !sah || unggah > 0 || menyimpan; });
        $('[data-info]', f).textContent = unggah ? 'Mengunggah gambar… tunggu sebelum menyimpan' : ubah ? 'Ada perubahan belum disimpan' : K.S.status.adaPerubahan ? 'Tersimpan sebagai draf, belum tayang' : 'Belum ada perubahan';
        kirim();
      };
      baca(); awal = JSON.stringify(st);
      K.Router.penjaga = function (diam) { baca(); if (JSON.stringify(st) === awal && !unggah) return true; if (diam) return false; return confirm('Perubahan tampilan belum disimpan. Tinggalkan halaman ini?'); };
      K.Router.penjaga.bolehSegar = true;
      f.addEventListener('input', function (e) {
        var n = e.target.name, hx = e.target.getAttribute('data-hex');
        if (n === '_hal') return;
        if (hx) { var v = e.target.value.trim(); if (/^#[0-9a-f]{6}$/i.test(v)) f[hx].value = v; else return; }
        var w = hx || n;
        if (/^(warna_primer|warna_aksen|s_primer|s_aksen|s_latar)$/.test(w)) {
          if (!hx) f.querySelector('[data-hex="' + n + '"]').value = e.target.value.toUpperCase();
          if (w.indexOf('s_') === 0) $$('[name=s_palet]', f).forEach(function (x) { x.checked = false; });
        }
        if (n === 'tema_preset') { f.warna_primer.value = PRESET[e.target.value][1]; f.warna_aksen.value = PRESET[e.target.value][2]; }
        if (n === 's_palet') { var p = PALET[e.target.value]; f.s_primer.value = p[1]; f.s_aksen.value = p[2]; f.s_latar.value = p[3]; }
        if (n === 'tema_preset' || n === 's_palet') $$('[data-hex]', f).forEach(function (x) { x.value = f[x.getAttribute('data-hex')].value.toUpperCase(); });
        baca(); gambar();
      });
      f.addEventListener('change', function (e) {
        if (e.target.name === '_hal') return bukaBingkai();
        var k = e.target.getAttribute('data-up'), file = e.target.files && e.target.files[0]; if (!k || !file) { baca(); gambar(); return; }
        var w = e.target.closest('.unggah-logo').querySelector('.logo-pratinjau'), lama = w.innerHTML; w.innerHTML = '<span class="pemutar"></span>';
        unggah++; gambar();
        var pr = k === 'latar_url' ? K.unggahGambar(file, { jenis: 'brand', nama: 'latar', maks: 1920, kecil: false }).then(function (r) { return r.u; }) : K.unggahLogo(file, 'brand', k === 'favicon_url' ? 180 : 256);
        pr.then(function (path) { st[k] = path; w.innerHTML = K.img(path, ''); }, function (er) { w.innerHTML = lama; galat(er); }).then(function () { unggah--; e.target.value = ''; gambar(); });
      });
      f.addEventListener('click', function (e) {
        var h = e.target.getAttribute('data-hapus-up'); if (h) { st[h] = ''; e.target.closest('.unggah-logo').querySelector('.logo-pratinjau').innerHTML = ikon('image'); gambar(); }
        if (e.target.closest('[data-reset]')) { K.Router.penjaga = null; K.Router.muatUlang(); }
      });
      K.bisaUrut($('[data-susunan]', f), function () { baca(); gambar(); });
      f.addEventListener('submit', function (e) {
        e.preventDefault(); baca();
        if (unggah || menyimpan) return;
        var tayang = e.submitter && e.submitter.value === 'tayang', b = e.submitter || f.querySelector('[type=submit]');
        menyimpan = true; gambar(); b.classList.add('memuat');
        var nilai = ambil(), usai = function () { menyimpan = false; b.classList.remove('memuat'); gambar(); };
        K.T('pengaturan.simpan', { nilai: nilai }).then(function (r) {
          // Backend lama membuang kunci yang tidak dikenalnya tanpa pesan. Jangan sampai terlihat "tersimpan" padahal hilang.
          var hilang = KUNCI_TAMPILAN.filter(function (k) { return !(k in r); });
          if (hilang.length) { K.cekBackend('lama'); usai(); throw new K.ApiError('BACKEND_LAMA', 'Belum tersimpan semua: Apps Script masih versi lama. Lihat petunjuk di bagian atas halaman.'); }
          K.S.pengaturan = r; K.tandaiBerubah(); awal = JSON.stringify(st); usai();
          if (tayang) { K.alurPublikasi({ langsung: true }); return; }
          K.toast('Tersimpan sebagai draf. Belum tayang di situs.');
          K.Router.penjaga = null; K.Router.segarkanDiam();
        }).catch(function (er) { usai(); K.tampilGalatForm(f, er); });
      });
      /* ---- bingkai pratinjau: situs asli dengan data draf + pengaturan yang sedang diedit ---- */
      var bukaBingkai = function () {
        K.siapkanPratinjau();
        var p = K.S.produk.find(function (x) { return x.status === 'aktif' && x.foto && x.foto.length; }) || K.S.produk[0], h = cek('_hal');
        if (h === 'detail' && !p) { K.toast('Belum ada produk untuk ditampilkan.', 'info'); f.querySelector('[name=_hal][value=beranda]').checked = true; return; }
        bingkai.parentNode.classList.remove('siap');
        bingkai.src = K.BASE + (h === 'detail' ? 'p/?s=' + encodeURIComponent(p.slug) + '&pratinjau=1' : (h === 'katalog' ? 'katalog/' : '') + '?pratinjau=1');
      };
      var terima = function (e) {
        if (!bingkai.isConnected) return window.removeEventListener('message', terima);
        if (e.source === bingkai.contentWindow && e.origin === location.origin && e.data && e.data.jenis === 'kraam-siap') { bingkai.parentNode.classList.add('siap'); kirim(); }
      };
      K.setelahRender(ctx, function () { window.addEventListener('message', terima); bukaBingkai(); });
      gambar();
    }
  });

  /* =========================== SEO & SISTEM =========================== */
  var SOSMED = ['tiktok', 'instagram', 'youtube', 'facebook', 'x', 'whatsapp', 'telegram'];
  K.Router.daftar('seo', {
    judul: 'SEO & Sistem',
    muat: function () { return [['integrasi.status', {}]]; },
    render: function (ctx) {
      return K.Q('integrasi.status', {}).then(function (ig) {
        if (ctx.basi()) return;
        var st = K.S.pengaturan, sos = (st.sosmed || []).slice();
        ctx.el.innerHTML =
          '<form class="kartu-panel" data-form="seo" novalidate><h2>SEO Situs</h2><div class="grid-2"><div>' +
            '<div class="field"><label for="s-j">Judul situs <small class="hitung" data-hitung="seo_judul"></small></label><input id="s-j" name="seo_judul" maxlength="70" value="' + esc(st.seo_judul) + '"></div>' +
            '<div class="field"><label for="s-d">Deskripsi meta <small class="hitung" data-hitung="seo_deskripsi"></small></label><textarea id="s-d" name="seo_deskripsi" rows="3" maxlength="170">' + esc(st.seo_deskripsi) + '</textarea></div>' +
            '<div class="field"><label for="s-u">URL situs</label><input id="s-u" name="situs_url" value="' + esc(st.situs_url) + '" placeholder="' + esc(K.BASE) + '"><p class="bantuan">Alamat situs yang dibuka pengunjung, misalnya https://kraamstore.vercel.app/. Dipakai untuk link bagikan dan Google.</p></div>' +
            '<div class="field"><label for="s-g">ID Google Analytics 4</label><input id="s-g" name="ga4_id" value="' + esc(st.ga4_id) + '" placeholder="G-XXXXXXX"><p class="bantuan">Opsional, untuk data pengunjung lengkap.</p></div>' +
            '<div class="field"><label>Gambar OG default (1200×630)</label><div class="unggah-logo"><span class="logo-pratinjau lebar">' + (st.og_image_url ? K.img(st.og_image_url, '') : ikon('image')) + '</span><label class="btn btn-garis kecil"><input type="file" accept="image/png,image/jpeg,image/webp" hidden data-og>' + ikon('upload') + ' Pilih</label></div><input type="hidden" name="og_image_url" value="' + esc(st.og_image_url) + '"></div>' +
          '</div><div><p class="catatan">Pratinjau di Google</p><div class="pratinjau-google"><small data-pg-url>' + esc(st.situs_url || K.BASE) + '</small><b data-pg-judul></b><p data-pg-desk></p></div>' +
            '<p class="catatan">Pratinjau link di WhatsApp</p><div class="pratinjau-wa"><div class="wa-gambar">' + (st.og_image_url ? K.img(st.og_image_url, '') : ikon('image')) + '</div><b data-wa-judul></b><p data-wa-desk></p><small>' + esc((st.situs_url || K.BASE).replace(/^https?:\/\//, '').split('/')[0]) + '</small></div></div></div>' +
          '<div class="kaki-panel"><button class="btn btn-primer" type="submit">' + ikon('check') + ' Simpan SEO</button></div></form>' +
          '<form class="kartu-panel" data-form="sosmed" novalidate><h2>Tautan Sosial Media</h2><div data-sos></div><button type="button" class="btn btn-garis kecil" data-tambah-sos>' + ikon('plus') + ' Tambah tautan</button><div class="kaki-panel"><button class="btn btn-primer" type="submit">' + ikon('check') + ' Simpan Sosmed</button></div></form>' +
          '<form class="kartu-panel" data-form="umum" novalidate><h2>Pengaturan Umum</h2><div class="grid-field"><div class="field"><label for="u-z">Zona waktu statistik</label><select id="u-z" name="zona_waktu" class="pilih">' + K.S.konstanta.zona.map(function (z) { return '<option' + (st.zona_waktu === z ? ' selected' : '') + '>' + z + '</option>'; }).join('') + '</select></div>' +
            '<div class="field"><label for="u-b">Pengingat cek harga (hari)</label><input id="u-b" name="batas_hari_cek_harga" type="number" min="1" max="365" value="' + esc(st.batas_hari_cek_harga) + '"></div></div>' +
            '<div class="field"><label for="u-d">Domain link affiliate yang diizinkan</label><input id="u-d" name="domain_affiliate" value="' + esc(st.domain_affiliate) + '"><p class="bantuan">Pisahkan dengan koma. Link di luar daftar ini ditolak.</p></div>' +
            '<div class="field"><label for="u-p">Teks pengungkapan affiliate</label><textarea id="u-p" name="teks_pengungkapan" rows="2" maxlength="300">' + esc(st.teks_pengungkapan) + '</textarea></div>' +
          '<div class="kaki-panel"><button class="btn btn-primer" type="submit">' + ikon('check') + ' Simpan</button></div></form>' +
          '<form class="kartu-panel" data-form="github" novalidate><h2>' + ikon('github') + ' Integrasi GitHub</h2><p class="catatan">Dipakai untuk publikasi dan unggah gambar. Token disimpan di Script Properties dan tidak pernah dikirim ke browser.</p>' +
            '<div class="grid-field"><div class="field"><label for="g-r">Repo</label><input id="g-r" name="repo" value="' + esc(ig.repo) + '" placeholder="username/kraam-store"></div><div class="field"><label for="g-b">Branch</label><input id="g-b" name="branch" value="' + esc(ig.branch || 'main') + '"></div></div>' +
            '<div class="field"><label for="g-t">Token (fine-grained, Contents: Read and write)</label><input id="g-t" name="token" type="password" autocomplete="off" placeholder="' + (ig.token.ada ? 'Tersimpan: ' + esc(ig.token.tersamar) + ' — kosongkan bila tidak diubah' : 'github_pat_…') + '"></div>' +
            '<div class="kaki-panel"><span class="status-pil ' + (ig.token.ada && ig.repo ? 'pil-hijau' : 'pil-kuning') + '"><i></i>' + (ig.token.ada && ig.repo ? 'Terhubung' : 'Belum diatur') + '</span><button type="button" class="btn btn-garis" data-uji>' + ikon('refresh') + ' Uji koneksi</button>' + (ig.token.ada ? '<button type="button" class="btn btn-hantu teks-merah" data-hapus-token>Hapus token</button>' : '') + '<button class="btn btn-primer" type="submit">' + ikon('check') + ' Simpan</button></div></form>' +
          '<form class="kartu-panel" data-form="sandi" novalidate><h2>' + ikon('lock') + ' Keamanan</h2><div class="grid-field"><div class="field"><label for="p-l">Password lama</label><input id="p-l" name="lama" type="password" autocomplete="current-password"></div><div class="field"><label for="p-b">Password baru (min. 10, huruf + angka)</label><input id="p-b" name="baru" type="password" autocomplete="new-password"></div></div>' +
            '<div class="kaki-panel"><span class="catatan">Mengganti password akan mengeluarkan sesi di perangkat lain.</span><button class="btn btn-primer" type="submit">Ganti Password</button></div></form>' +
          '<section class="kartu-panel"><h2>' + ikon('trash') + ' Media tak terpakai</h2><p class="catatan">Pindai folder media/ di GitHub untuk gambar yang tidak dipakai produk, banner, merek, atau pengaturan.</p><div data-media></div><div class="kaki-panel"><button class="btn btn-garis" data-pindai>' + ikon('search') + ' Pindai</button></div></section>';
        var fs = $('[data-form=seo]', ctx.el);
        var gSeo = function () {
          $('[data-hitung=seo_judul]', fs).textContent = fs.seo_judul.value.length + '/70'; $('[data-hitung=seo_deskripsi]', fs).textContent = fs.seo_deskripsi.value.length + '/170';
          $('[data-pg-judul]', fs).textContent = fs.seo_judul.value || st.nama_situs; $('[data-pg-desk]', fs).textContent = fs.seo_deskripsi.value;
          $('[data-wa-judul]', fs).textContent = fs.seo_judul.value || st.nama_situs; $('[data-wa-desk]', fs).textContent = fs.seo_deskripsi.value;
        };
        gSeo(); fs.addEventListener('input', gSeo);
        $('[data-og]', fs).addEventListener('change', function () {
          var file = this.files[0]; if (!file) return; var w = fs.querySelector('.logo-pratinjau'), bs = fs.querySelector('[type=submit]'); bs.disabled = true; w.innerHTML = '<span class="pemutar"></span>';
          K.unggahGambar(file, { jenis: 'brand', nama: 'og', maks: 1200, kecil: false }).then(function (r) { fs.og_image_url.value = r.u; w.innerHTML = '<img src="' + r.pratinjau + '" alt="">'; fs.querySelector('.wa-gambar').innerHTML = '<img src="' + r.pratinjau + '" alt="">'; }, function (er) { w.innerHTML = ikon('image'); galat(er); }).then(function () { bs.disabled = false; });
        });
        var simpanSt = function (form, nilai, pesan) {
          var b = form.querySelector('[type=submit]'); b.disabled = true; b.classList.add('memuat');
          return K.T('pengaturan.simpan', { nilai: nilai }).then(function (r) { K.S.pengaturan = r; K.tandaiBerubah(); K.toast(pesan); }, function (er) { K.tampilGalatForm(form, er); }).then(function () { b.disabled = false; b.classList.remove('memuat'); });
        };
        fs.addEventListener('submit', function (e) { e.preventDefault(); simpanSt(fs, { seo_judul: fs.seo_judul.value, seo_deskripsi: fs.seo_deskripsi.value, situs_url: fs.situs_url.value.trim(), ga4_id: fs.ga4_id.value.trim(), og_image_url: fs.og_image_url.value }, 'SEO disimpan'); });
        var fo = $('[data-form=sosmed]', ctx.el);
        var gSos = function () { $('[data-sos]', fo).innerHTML = sos.map(function (s, i) { return '<div class="baris-sos"><select class="pilih" data-sos-j="' + i + '" aria-label="Jenis">' + SOSMED.map(function (j) { return '<option value="' + j + '"' + (s.jenis === j ? ' selected' : '') + '>' + j + '</option>'; }).join('') + '</select><input data-sos-u="' + i + '" value="' + esc(s.url) + '" placeholder="https://…" aria-label="URL ' + esc(s.jenis) + '"><button type="button" class="ikon-btn kecil" data-sos-h="' + i + '" aria-label="Hapus">' + ikon('x') + '</button></div>'; }).join('') || '<p class="catatan">Belum ada tautan.</p>'; };
        gSos();
        fo.addEventListener('input', function (e) { var j = e.target.getAttribute('data-sos-j'), u = e.target.getAttribute('data-sos-u'); if (j !== null) sos[+j].jenis = e.target.value; if (u !== null) sos[+u].url = e.target.value.trim(); });
        fo.addEventListener('click', function (e) { if (e.target.closest('[data-tambah-sos]')) { sos.push({ jenis: 'instagram', url: '' }); gSos(); } var h = e.target.closest('[data-sos-h]'); if (h) { sos.splice(+h.getAttribute('data-sos-h'), 1); gSos(); } });
        fo.addEventListener('submit', function (e) { e.preventDefault(); var bersih = sos.filter(function (s) { return s.url; }); if (bersih.some(function (s) { return !/^https:\/\//.test(s.url); })) return K.toast('Setiap tautan harus diawali https://', 'galat'); simpanSt(fo, { sosmed: bersih }, 'Sosmed disimpan'); });
        var fu = $('[data-form=umum]', ctx.el);
        fu.addEventListener('submit', function (e) { e.preventDefault(); simpanSt(fu, { zona_waktu: fu.zona_waktu.value, batas_hari_cek_harga: fu.batas_hari_cek_harga.value, domain_affiliate: fu.domain_affiliate.value, teks_pengungkapan: fu.teks_pengungkapan.value }, 'Pengaturan disimpan'); });
        var fg = $('[data-form=github]', ctx.el);
        var simpanGh = function (token) {
          var b = fg.querySelector('[type=submit]'); b.disabled = true; b.classList.add('memuat');
          return K.T('integrasi.simpan', { repo: fg.repo.value, branch: fg.branch.value, token: token }).then(function (r) { K.S.status.githubSiap = !!(r.token.ada && r.repo); K.S.rawBase = r.rawBase; K.Data.c[K.Data.kunci('integrasi.status', {})] = { d: r, t: Date.now(), h: 0 }; K.toast('Integrasi disimpan'); K.Router.segarkanDiam(); }, function (er) { K.tampilGalatForm(fg, er); }).then(function () { b.disabled = false; b.classList.remove('memuat'); });
        };
        fg.addEventListener('submit', function (e) { e.preventDefault(); simpanGh(fg.token.value.trim()); });
        fg.addEventListener('click', function (e) {
          if (e.target.closest('[data-uji]')) { var b = e.target.closest('[data-uji]'); b.disabled = true; K.T('integrasi.uji', {}).then(function (r) { K.toast('Terhubung ke ' + r.repo + (r.publik ? '' : ' (repo privat: gambar baru belum tampil di admin/pratinjau sampai dipublikasikan)'), r.publik ? 'sukses' : 'peringatan'); }, galat).then(function () { b.disabled = false; }); }
          if (e.target.closest('[data-hapus-token]')) K.konfirmasi('Hapus token GitHub?', 'Publikasi dan unggah gambar tidak akan berfungsi sampai token baru disimpan.', { bahaya: true, teksOk: 'Hapus token' }).then(function (ok) { if (ok) simpanGh('__HAPUS__'); });
        });
        var fp = $('[data-form=sandi]', ctx.el);
        fp.addEventListener('submit', function (e) {
          e.preventDefault(); var b = fp.querySelector('[type=submit]'); b.disabled = true;
          K.T('auth.gantiPassword', { lama: fp.lama.value, baru: fp.baru.value }).then(function (r) { K.Sesi.simpanToken(r.token); fp.reset(); K.toast('Password diganti. Sesi lain telah dikeluarkan.'); }, function (er) { K.tampilGalatForm(fp, er); }).then(function () { b.disabled = false; });
        });
        ctx.el.addEventListener('click', function (e) {
          var pd = e.target.closest('[data-pindai]'); if (!pd) return;
          pd.disabled = true; var w = $('[data-media]', ctx.el); w.innerHTML = '<p class="catatan">Memindai…</p>';
          K.T('media.bersihkan', { jalankan: false }).then(function (r) {
            w.innerHTML = r.jumlah ? '<p>Ditemukan <b>' + r.jumlah + '</b> berkas tak terpakai.</p><ul class="daftar-ringkas">' + r.contoh.map(function (c) { return '<li><code>' + esc(c) + '</code></li>'; }).join('') + '</ul><button class="btn btn-bahaya kecil" data-hapus-media>' + ikon('trash') + ' Hapus ' + r.jumlah + ' berkas</button>' : '<p class="teks-hijau">' + ikon('check') + ' Tidak ada media tak terpakai.</p>';
          }, function (er) { w.innerHTML = ''; galat(er); }).then(function () { pd.disabled = false; });
        });
        ctx.el.addEventListener('click', function (e) {
          var hm = e.target.closest('[data-hapus-media]'); if (!hm) return;
          K.konfirmasi('Hapus media tak terpakai?', 'Berkas akan dihapus dari repo GitHub (cadangan di Google Drive tetap ada).', { bahaya: true, teksOk: 'Hapus' }).then(function (ok) {
            if (!ok) return; hm.disabled = true;
            K.T('media.bersihkan', { jalankan: true }, { batasMs: 120000 }).then(function (r) { $('[data-media]', ctx.el).innerHTML = '<p class="teks-hijau">' + ikon('check') + ' ' + Math.min(r.jumlah, 300) + ' berkas dihapus.</p>'; }, galat);
          });
        });
      });
    }
  });

  /* =========================== IMPOR =========================== */
  var _xlsx = null;
  function muatXLSX() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (_xlsx) return _xlsx;
    _xlsx = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = function () { ok(window.XLSX); }; s.onerror = function () { _xlsx = null; gagal(new Error('Pustaka Excel gagal dimuat. Periksa koneksi.')); }; document.head.appendChild(s); });
    return _xlsx;
  }
  K.muatXLSX = muatXLSX;
  function angkaRp(v) { return String(v || '').trim().replace(/[.,]\d{1,2}$/, '').replace(/[^\d]/g, ''); }   // "1,299,000.00" → 1299000
  var KOLOM_IMPOR = ['id', 'nama', 'kategori', 'merek', 'harga', 'harga_coret', 'link_affiliate', 'ringkasan', 'label', 'tag', 'foto', 'video_youtube', 'spesifikasi', 'deskripsi', 'rating_shopee', 'terjual_shopee', 'status'];
  K.Router.daftar('impor', {
    judul: 'Impor Massal',
    render: function (ctx) {
      var langkah = 1, baris = [], mode = 'tambah';
      var ui = function () {
        ctx.el.innerHTML = '<ol class="stepper">' + ['Unggah', 'Periksa', 'Selesai'].map(function (l, i) { return '<li class="' + (i + 1 < langkah ? 'selesai' : i + 1 === langkah ? 'aktif' : '') + '"><span>' + (i + 1) + '</span>' + l + '</li>'; }).join('') + '</ol><div data-langkah></div>';
        var w = $('[data-langkah]', ctx.el);
        if (langkah === 1) {
          w.innerHTML = '<section class="kartu-panel"><div class="panel-kepala"><div><h2>Unggah berkas</h2><p class="catatan">Format .xlsx atau .csv. Baris pertama = nama kolom. Kategori & merek ditulis dengan nama (mis. "Keyboard", "Logitech").</p></div><button class="btn btn-garis" data-templat>' + ikon('download') + ' Unduh Template</button></div>' +
            '<div class="segmen" role="radiogroup" aria-label="Mode impor"><label><input type="radio" name="mode" value="tambah"' + (mode === 'tambah' ? ' checked' : '') + '><span>Tambah baru saja</span></label><label><input type="radio" name="mode" value="perbarui"' + (mode === 'perbarui' ? ' checked' : '') + '><span>Perbarui berdasarkan ID / link</span></label></div>' +
            '<label class="dropzone besar" tabindex="0"><input type="file" accept=".xlsx,.xls,.csv" hidden data-berkas>' + ikon('file') + '<b>Seret berkas ke sini atau klik untuk memilih</b><span>Maks. 2.000 baris per berkas</span></label>' +
            '<p class="bantuan">Foto: isi URL gambar https (pisahkan dengan ;). Produk tanpa foto disimpan tersembunyi. Spesifikasi: <code>Baterai: 120 jam; Bobot: 58 g</code>.</p></section>';
        } else if (langkah === 2) {
          var n = { ok: 0, pr: 0, gagal: 0 }; baris.forEach(function (b) { n[b._s === 'gagal' ? 'gagal' : b._s === 'peringatan' ? 'pr' : 'ok']++; });
          var siap = baris.filter(function (b) { return b._s !== 'gagal'; }).length;
          w.innerHTML = '<section class="kartu-panel"><div class="panel-kepala"><div><h2>Periksa data</h2><p class="catatan">Mode: <b>' + (mode === 'tambah' ? 'Tambah baru' : 'Perbarui') + '</b>. Hanya baris valid yang diimpor.</p></div><div class="chip-ringkas"><span class="badge badge-aktif">' + n.ok + ' valid</span><span class="badge badge-terjadwal">' + n.pr + ' peringatan</span><span class="badge badge-arsip">' + n.gagal + ' error</span></div></div>' +
            '<div class="wadah-tabel"><table class="tabel tabel-padat"><thead><tr><th>Baris</th><th>Status</th><th>Nama</th><th>Kategori</th><th>Merek</th><th>Harga</th><th>Catatan</th></tr></thead><tbody>' + baris.slice(0, 500).map(function (b) {
              return '<tr><td>' + b._baris + '</td><td><span class="badge badge-' + (b._s === 'gagal' ? 'arsip' : b._s === 'peringatan' ? 'terjadwal' : 'aktif') + '">' + (b._s === 'gagal' ? '✗ Error' : b._s === 'peringatan' ? '⚠ Peringatan' : '✓ Valid') + '</span></td><td>' + esc(b.nama) + '</td><td>' + esc(b.kategori) + '</td><td>' + esc(b.merek) + '</td><td>' + esc(b.harga) + '</td><td class="catatan">' + esc(b._p.join('; ')) + '</td></tr>';
            }).join('') + '</tbody></table></div>' + (baris.length > 500 ? '<p class="catatan">Menampilkan 500 dari ' + baris.length + ' baris.</p>' : '') +
            '<div class="kaki-panel"><button class="btn btn-garis" data-kembali>' + ikon('arrowL') + ' Ganti berkas</button><button class="btn btn-primer" data-impor' + (siap ? '' : ' disabled') + '>' + ikon('upload') + ' Impor ' + siap + ' baris</button></div></section>';
        }
      };
      var periksa = function (rows) {
        var kat = {}, mer = {}, link = {};
        K.S.kategori.forEach(function (k) { kat[k.nama.toLowerCase()] = 1; kat[k.slug] = 1; });
        K.S.merek.forEach(function (m) { mer[m.nama.toLowerCase()] = 1; mer[m.slug] = 1; });
        K.S.produk.forEach(function (p) { link[p.link_affiliate] = p.id; });
        var dlm = {};
        return rows.map(function (r, i) {
          var b = {}; KOLOM_IMPOR.forEach(function (k) { b[k] = String(r[k] == null ? '' : r[k]).trim(); });
          b._baris = i + 2; b._p = []; b._s = 'ok';
          var err = function (m) { b._p.push(m); b._s = 'gagal'; }, warn = function (m) { b._p.push(m); if (b._s !== 'gagal') b._s = 'peringatan'; };
          if (b.nama.length < 3) err('nama terlalu pendek');
          if (!kat[b.kategori.toLowerCase()]) err('kategori "' + b.kategori + '" tidak ditemukan');
          if (!mer[b.merek.toLowerCase()]) err('merek "' + b.merek + '" tidak ditemukan');
          b.harga = angkaRp(b.harga); b.harga_coret = angkaRp(b.harga_coret);
          var h = Number(b.harga); if (!h || h < 1000) err('harga bukan angka valid');
          if (b.harga_coret && Number(b.harga_coret) <= h) { warn('harga coret ≤ harga, diabaikan'); b.harga_coret = ''; }
          if (!/^https:\/\//.test(b.link_affiliate)) err('link affiliate tidak valid');
          else if (dlm[b.link_affiliate]) err('link ganda dengan baris ' + dlm[b.link_affiliate]);
          else { dlm[b.link_affiliate] = b._baris; if (link[b.link_affiliate] && mode === 'tambah') err('link sudah dipakai produk ' + link[b.link_affiliate]); }
          if (!b.foto) warn('tanpa foto → disimpan tersembunyi');
          if (b.label && ['UNGGULAN', 'BESTSELLER', 'TRENDING'].indexOf(b.label.toUpperCase()) === -1) warn('label tidak dikenal, dikosongkan');
          if (mode === 'tambah') b.id = '';
          return b;
        });
      };
      ctx.el.addEventListener('change', function (e) {
        if (e.target.name === 'mode') mode = e.target.value;
        if (e.target.matches('[data-berkas]') && e.target.files[0]) baca(e.target.files[0]);
      });
      var baca = function (file) {
        muatXLSX().then(function (X) {
          return file.arrayBuffer().then(function (buf) {
            var wb = X.read(buf, { type: 'array' }), sh = wb.Sheets[wb.SheetNames[0]];
            var rows = X.utils.sheet_to_json(sh, { defval: '', raw: false });
            rows = rows.map(function (r) { var o = {}; Object.keys(r).forEach(function (k) { o[k.trim().toLowerCase().replace(/\s+/g, '_')] = r[k]; }); return o; }).filter(function (r) { return Object.keys(r).some(function (k) { return String(r[k]).trim(); }); });
            if (!rows.length) throw new Error('Berkas kosong.');
            if (rows.length > 2000) throw new Error('Maksimal 2.000 baris per berkas.');
            if (!('nama' in rows[0]) || !('link_affiliate' in rows[0])) throw new Error('Kolom "nama" dan "link_affiliate" wajib ada. Gunakan template.');
            baris = periksa(rows); langkah = 2; ui();
          });
        }).catch(galat);
      };
      ctx.el.addEventListener('click', function (e) {
        if (e.target.closest('[data-templat]')) muatXLSX().then(function (X) {
          var wb = X.utils.book_new();
          var contoh = [KOLOM_IMPOR, ['', 'Logitech G Pro X Superlight 2', (K.S.kategori[0] || {}).nama || 'Mouse', (K.S.merek[0] || {}).nama || 'Logitech', 2199000, 2499000, 'https://s.shopee.co.id/xxxxx', 'Wireless, 60 g', 'BESTSELLER', 'wireless, esports', 'https://contoh.com/foto1.webp', 'https://youtu.be/xxxxxxxxxxx', 'Bobot: 60 g; Sensor: HERO 2', 'Deskripsi singkat produk.', '4.9', '1,2 rb', 'aktif']];
          X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(contoh), 'Produk');
          X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Kategori yang tersedia']].concat(K.S.kategori.map(function (k) { return [k.nama]; })).concat([[''], ['Merek yang tersedia']]).concat(K.S.merek.map(function (m) { return [m.nama]; }))), 'Petunjuk');
          X.writeFile(wb, 'template-impor-kraam-store.xlsx');
        }, galat);
        if (e.target.closest('[data-kembali]')) { langkah = 1; ui(); }
        var im = e.target.closest('[data-impor]');
        if (im) {
          im.disabled = true;
          var siap = baris.filter(function (b) { return b._s !== 'gagal'; }).map(function (b) { var o = {}; KOLOM_IMPOR.forEach(function (k) { o[k] = b[k]; }); o._baris = b._baris; if (['UNGGULAN', 'BESTSELLER', 'TRENDING'].indexOf(o.label.toUpperCase()) === -1) o.label = ''; return o; });
          var potong = []; for (var i = 0; i < siap.length; i += 200) potong.push(siap.slice(i, i + 200));
          var hasil = [], selesai = 0;
          var w = $('[data-langkah]', ctx.el); w.insertAdjacentHTML('beforeend', '<div class="progres"><i style="width:0"></i></div>');
          potong.reduce(function (pr, ch) {
            return pr.then(function () {
              return K.T('impor.produk', { baris: ch, mode: mode }, { batasMs: 200000 }).then(function (r) {
                hasil = hasil.concat(r.hasil); r.produk.forEach(function (p) { K.ganti(K.S.produk, p); });
                selesai++; var pg = $('.progres i', ctx.el); if (pg) pg.style.width = (selesai / potong.length * 100) + '%';
              });
            });
          }, Promise.resolve()).then(function () {
            K.tandaiBerubah();
            var gagalDulu = baris.filter(function (b) { return b._s === 'gagal'; }).map(function (b) { return { baris: b._baris, status: 'gagal', pesan: b._p.join('; ') }; });
            var semua = hasil.concat(gagalDulu).sort(function (a, b) { return a.baris - b.baris; });
            var ok = hasil.filter(function (h) { return h.status === 'baru' || h.status === 'diperbarui'; }).length;
            langkah = 3; ui();
            $('[data-langkah]', ctx.el).innerHTML = '<section class="kartu-panel hasil-terbit">' + ikon('check') + '<h2>' + ok + ' berhasil, ' + (semua.length - ok) + ' dilewati</h2><p class="catatan">Produk tersimpan sebagai draf. Publikasikan agar tampil di situs.</p><div class="kaki-panel"><button class="btn btn-garis" data-laporan>' + ikon('download') + ' Unduh laporan</button><a class="btn btn-primer" href="#/produk">Lihat produk</a></div></section>';
            ctx.el.addEventListener('click', function (ev) { if (ev.target.closest('[data-laporan]')) muatXLSX().then(function (X) { var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.json_to_sheet(semua), 'Hasil'); X.writeFile(wb, 'laporan-impor.xlsx'); }); });
          }, function (er) { galat(er); im.disabled = false; });
        }
      });
      ctx.el.addEventListener('dragover', function (e) { var d = e.target.closest('.dropzone'); if (d) { e.preventDefault(); d.classList.add('seret'); } });
      ctx.el.addEventListener('dragleave', function (e) { var d = e.target.closest('.dropzone'); if (d) d.classList.remove('seret'); });
      ctx.el.addEventListener('drop', function (e) { var d = e.target.closest('.dropzone'); if (d) { e.preventDefault(); d.classList.remove('seret'); if (e.dataTransfer.files[0]) baca(e.dataTransfer.files[0]); } });
      ctx.el.addEventListener('keydown', function (e) { var d = e.target.closest('.dropzone'); if (d && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); d.querySelector('input').click(); } });
      ui();
    }
  });

  /* =========================== STATISTIK =========================== */
  function rentang(kode) { return { hari: { hari: 1, '7': 7, '30': 30, '90': 90 }[kode] || 30 }; }
  K.Router.daftar('statistik', {
    judul: 'Statistik',
    muat: function () { return [['statistik.ringkasan', rentang('30')]]; },
    render: function (ctx) {
      var st = HST.statistik = HST.statistik || { kode: '30', dari: '', sampai: '', urut: 'klik' };
      var r = st.kode === 'kustom' ? { dari: st.dari, sampai: st.sampai } : rentang(st.kode);
      return K.Q('statistik.ringkasan', r).then(function (d) {
        if (ctx.basi()) return;
        var seri = d.perHari.map(function (h) { var t = new Date(h.t + 'T12:00:00'); return { l: t.getDate() + ' ' + t.toLocaleString('id-ID', { month: 'short' }), v: h.klik }; });
        var top = d.perProduk.slice(0, 10), maks = top.length ? Math.max(1, top[0].klik) : 1;
        var produkUrut = d.perProduk.slice().sort(function (a, b) { return (b[st.urut] || 0) - (a[st.urut] || 0); });
        var rasio = d.total.lihat ? Math.round(d.total.klik / d.total.lihat * 1000) / 10 : null;
        ctx.el.innerHTML = '<div class="alat-tabel"><div class="segmen" role="radiogroup" aria-label="Rentang">' + [['hari', 'Hari ini'], ['7', '7 hari'], ['30', '30 hari'], ['90', '90 hari'], ['kustom', 'Kustom']].map(function (x) { return '<label><input type="radio" name="kode" value="' + x[0] + '"' + (st.kode === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>'; }).join('') + '</div>' +
          '<div class="rentang-kustom"' + (st.kode === 'kustom' ? '' : ' hidden') + '><input type="date" name="dari" value="' + esc(d.dari) + '" aria-label="Dari"><span>–</span><input type="date" name="sampai" value="' + esc(d.sampai) + '" aria-label="Sampai"><button class="btn btn-garis kecil" data-terapkan>Terapkan</button></div>' +
          '<span class="spasi"></span><button class="btn btn-garis" data-segarkan>' + ikon('refresh') + '</button><button class="btn btn-garis" data-unduh>' + ikon('download') + ' Unduh Excel</button></div>' +
          '<div class="grid-kpi kpi-4"><div class="kpi"><div class="kpi-atas"><span>Total klik</span>' + ikon('zap') + '</div><div class="kpi-bawah"><b>' + K.angka(d.total.klik) + '</b>' + K.tren(d.tumbuh) + '</div></div><div class="kpi"><div class="kpi-atas"><span>Produk dilihat</span>' + ikon('eye') + '</div><div class="kpi-bawah"><b>' + K.angka(d.total.lihat) + '</b></div></div><div class="kpi"><div class="kpi-atas"><span>Rasio klik</span>' + ikon('chart') + '</div><div class="kpi-bawah"><b>' + (rasio === null ? '-' : String(rasio).replace('.', ',') + '%') + '</b></div></div><div class="kpi"><div class="kpi-atas"><span>Produk diklik</span>' + ikon('box') + '</div><div class="kpi-bawah"><b>' + d.perProduk.filter(function (p) { return p.klik; }).length + '</b></div></div></div>' +
          '<section class="kartu-panel"><div class="panel-kepala"><h2>Klik harian</h2><span class="pil-info">' + K.tgl(d.dari) + ' – ' + K.tgl(d.sampai) + '</span></div>' + K.grafikGaris(seri, { label: 'Klik harian' }) + '</section>' +
          '<div class="grid-3"><section class="kartu-panel"><h2>10 Produk Teratas</h2>' + (top.length ? '<ol class="bar-h">' + top.map(function (p, i) { return '<li><span>' + esc(p.nama) + '</span><i style="width:' + Math.max(2, p.klik / maks * 100) + '%"' + (i ? '' : ' class="satu"') + '></i><b>' + K.angka(p.klik) + '</b></li>'; }).join('') + '</ol>' : '<p class="catatan">Belum ada data.</p>') + '</section>' +
          '<section class="kartu-panel"><h2>Sumber Trafik</h2>' + K.donat(d.perSumber.map(function (x) { return { l: x.nama, v: x.klik }; }), { label: 'Sumber trafik' }) + '</section>' +
          '<section class="kartu-panel"><h2>Perangkat</h2>' + K.donat(d.perPerangkat.map(function (x) { return { l: x.nama, v: x.klik }; }), { label: 'Perangkat' }) + '</section></div>' +
          '<section class="kartu-panel"><h2>Per Kategori</h2>' + (d.perKategori.length ? '<table class="tabel tabel-padat"><thead><tr><th>Kategori</th><th>Dilihat</th><th>Klik</th></tr></thead><tbody>' + d.perKategori.map(function (k) { return '<tr><td>' + esc(k.kategori) + '</td><td>' + K.angka(k.lihat) + '</td><td><b>' + K.angka(k.klik) + '</b></td></tr>'; }).join('') + '</tbody></table>' : '<p class="catatan">Belum ada data.</p>') + '</section>' +
          '<section class="kartu-panel"><h2>Per Produk</h2>' + (produkUrut.length ? '<div class="wadah-tabel"><table class="tabel tabel-padat"><thead><tr><th>Produk</th><th>Kategori</th>' + [['lihat', 'Dilihat'], ['klik', 'Klik'], ['rasio', 'Rasio']].map(function (c) { return '<th><button class="urut-kol' + (st.urut === c[0] ? ' aktif' : '') + '" data-urut="' + c[0] + '">' + c[1] + '</button></th>'; }).join('') + '</tr></thead><tbody>' + produkUrut.map(function (p) { return '<tr><td>' + esc(p.nama) + '</td><td>' + esc(p.kategori) + '</td><td>' + K.angka(p.lihat) + '</td><td><b>' + K.angka(p.klik) + '</b></td><td>' + (p.rasio === null ? '-' : String(p.rasio).replace('.', ',') + '%') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="catatan">Belum ada data.</p>') + '</section>' +
          (K.S.pengaturan.ga4_id ? '<p class="catatan">Data pengunjung lengkap: <a class="tautan" href="https://analytics.google.com/" target="_blank" rel="noopener">Google Analytics ' + ikon('external') + '</a></p>' : '');
        ctx.el.addEventListener('change', function (e) {
          if (e.target.name === 'kode') { st.kode = e.target.value; if (st.kode === 'kustom') { $('.rentang-kustom', ctx.el).hidden = false; return; } K.Router.muatUlang(); }
        });
        ctx.el.addEventListener('click', function (e) {
          if (e.target.closest('[data-terapkan]')) { st.dari = $('[name=dari]', ctx.el).value; st.sampai = $('[name=sampai]', ctx.el).value; if (!st.dari || !st.sampai) return K.toast('Isi kedua tanggal.', 'galat'); K.Router.muatUlang(); }
          if (e.target.closest('[data-segarkan]')) K.Data.ambil('statistik.ringkasan', r, { paksa: true }).then(function () { K.Router.segarkanDiam(); });
          var u = e.target.closest('[data-urut]'); if (u) { st.urut = u.getAttribute('data-urut'); K.Router.segarkanDiam(); }
          if (e.target.closest('[data-unduh]')) muatXLSX().then(function (X) {
            var wb = X.utils.book_new();
            X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Rentang', d.dari + ' s/d ' + d.sampai], ['Total klik', d.total.klik], ['Total dilihat', d.total.lihat], ['Pertumbuhan klik vs periode sebelumnya (%)', d.tumbuh === null ? '-' : d.tumbuh]]), 'Ringkasan');
            X.utils.book_append_sheet(wb, X.utils.json_to_sheet(d.perProduk.map(function (p) { return { ID: p.id, Produk: p.nama, Kategori: p.kategori, Dilihat: p.lihat, Klik: p.klik, 'Rasio (%)': p.rasio === null ? '' : p.rasio }; })), 'Per Produk');
            X.utils.book_append_sheet(wb, X.utils.json_to_sheet(d.perHari.map(function (h) { return { Tanggal: h.t, Klik: h.klik, Dilihat: h.lihat }; })), 'Per Hari');
            X.utils.book_append_sheet(wb, X.utils.json_to_sheet(d.perSumber.map(function (s) { return { Sumber: s.nama, Klik: s.klik }; })), 'Per Sumber');
            X.writeFile(wb, 'statistik-kraam-' + d.dari + '-' + d.sampai + '.xlsx');
          }, galat);
        });
      });
    }
  });

  /* =========================== PUBLIKASI =========================== */
  K.Router.daftar('publikasi', {
    judul: 'Publikasi',
    muat: function () { return [['publikasi.riwayat', {}]]; },
    render: function (ctx) {
      return K.Q('publikasi.riwayat', {}).then(function (riw) {
        if (ctx.basi()) return;
        var s = K.S.status, an = K.analisisTerbit(), ty = K.Tayang.info();
        ctx.el.innerHTML = '<section class="kartu-panel status-terbit ' + (s.adaPerubahan ? 'ada' : 'beres') + '"><div><h2>' + (s.adaPerubahan ? 'Ada perubahan yang belum dipublikasikan' : ty.keadaan === 'tunggu' ? 'Menunggu Vercel memasang versi baru' : ty.keadaan === 'macet' ? 'Terkirim ke GitHub, tetapi belum tayang di Vercel' : 'Situs sudah sesuai draf') + '</h2><p class="catatan">Terakhir diubah: ' + K.tgl(s.terakhirDiubah, true) + ' · Terakhir terbit: ' + (s.terakhirDipublikasikan ? K.tgl(s.terakhirDipublikasikan, true) : 'belum pernah') + '</p>' +
          '<p>' + an.terbit + ' produk siap terbit' + (an.lewat.length ? ', <b class="teks-kuning">' + an.lewat.length + ' akan dilewati</b>' : '') + '.</p>' + K.Tayang.html() + '</div><div class="aksi-kecil"><button class="btn btn-garis" data-pratinjau>' + ikon('eye') + ' Pratinjau</button><button class="btn btn-aksen" data-publikasi>' + ikon('send') + ' Publikasikan</button></div></section>' +
          (an.lewat.length ? '<section class="kartu-panel"><h2>Akan dilewati</h2><ul class="daftar-ringkas">' + an.lewat.map(function (w) { return '<li><a class="tautan" href="#/produk/' + esc(w.id) + '">' + esc(w.nama) + '</a> — ' + esc(w.alasan) + '</li>'; }).join('') + '</ul></section>' : '') +
          '<section class="kartu-panel"><div class="panel-kepala"><h2>Riwayat Publikasi</h2><button class="btn btn-garis kecil" data-segarkan>' + ikon('refresh') + '</button></div>' + (riw.length ? '<div class="wadah-tabel"><table class="tabel tabel-padat"><thead><tr><th>Waktu</th><th>Jenis</th><th>Produk</th><th>Status</th><th>Catatan</th></tr></thead><tbody>' + riw.map(function (r) { return '<tr><td>' + K.tgl(r.waktu, true) + '</td><td>' + (r.jenis === 'manual' ? 'Manual' : 'Populer harian') + '</td><td>' + K.angka(r.jumlah_produk) + '</td><td><span class="badge badge-' + (r.status === 'berhasil' ? 'aktif' : 'arsip') + '">' + esc(r.status) + '</span></td><td class="catatan">' + esc(r.pesan || ((r.peringatan || []).length ? (r.peringatan.length + ' produk dilewati') : (r.sha ? 'commit ' + String(r.sha).slice(0, 7) : ''))) + '</td></tr>'; }).join('') + '</tbody></table></div>' : K.kosong('Belum ada publikasi', 'Riwayat publikasi akan muncul di sini.', '', 'send')) + '</section>';
        ctx.el.addEventListener('click', function (e) { if (e.target.closest('[data-segarkan]')) K.Data.ambil('publikasi.riwayat', {}, { paksa: true }).then(function () { K.Router.segarkanDiam(); }); });
      });
    }
  });
})();
