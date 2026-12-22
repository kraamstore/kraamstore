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
        }).join('') + '</ul>' : K.kosong('Belum ada banner', 'Tanpa banner hero, bagian atas beranda disembunyikan otomatis.', '', 'image')) + '</section>';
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
        '<div class="grid-field"><div class="field"><label for="b-jd">Judul <i>*</i></label><input id="b-jd" name="judul" maxlength="60" value="' + esc(b.judul || '') + '" placeholder="GEAR UP."></div><div class="field"><label for="b-js">Judul sorot (hijau)</label><input id="b-js" name="judul_sorot" maxlength="60" value="' + esc(b.judul_sorot || '') + '" placeholder="MAIN LEBIH JAGO."></div></div>' +
        '<div class="field"><label for="b-sj">Subjudul</label><input id="b-sj" name="subjudul" maxlength="160" value="' + esc(b.subjudul || '') + '"></div>' +
        '<div class="field"><label for="b-url">Link tujuan</label><input id="b-url" name="link_tujuan" value="' + esc(b.link_tujuan || '') + '" placeholder="katalog/?kategori=keyboard atau link affiliate"><p class="bantuan">Halaman internal: <code>katalog/</code>, <code>promo/</code>, <code>katalog/?kategori=slug</code>, <code>p/slug-produk/</code>.</p></div>' +
        '<div class="grid-field">' + gambarField('gambar_url', 'Gambar desktop (opsional)', b.gambar_url) + gambarField('gambar_mobile_url', 'Gambar HP (opsional)', b.gambar_mobile_url) + '</div>' +
        '<p class="bantuan">Tanpa gambar, banner hero menampilkan kolase produk berlatar transparan secara otomatis.</p>' +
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
  var SEKSI = { hero: 'Hero / Banner atas', kategori: 'Kategori', unggulan: 'Pilihan Teratas', promo_banner: 'Banner Promo', terbaru: 'Terbaru', terpopuler: 'Terpopuler', promo: 'Promo Spesial', merek: 'Merek' };
  function lumi(h) { return [1, 3, 5].map(function (i) { var x = parseInt(h.substr(i, 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }).reduce(function (a, c, i) { return a + c * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function kontras(a, b) { var l1 = lumi(a), l2 = lumi(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
  K.Router.daftar('tampilan', {
    judul: 'Tampilan',
    render: function (ctx) {
      var st = JSON.parse(JSON.stringify(K.S.pengaturan));
      var awal = JSON.stringify(st);
      ctx.el.innerHTML = '<form class="grid-tampilan" novalidate><div class="form-kiri">' +
        '<section class="kartu-panel"><h2>Preset Tema</h2><div class="grid-preset">' + Object.keys(PRESET).map(function (k) { var p = PRESET[k]; return '<label class="preset"><input type="radio" name="tema_preset" value="' + k + '"' + (st.tema_preset === k ? ' checked' : '') + '><span><i style="background:' + p[1] + '"></i><i style="background:' + p[2] + '"></i><b>' + p[0] + '</b></span></label>'; }).join('') + '</div>' +
          '<div class="grid-field"><div class="field" data-field="warna_primer"><label for="t-p">Warna primer</label><div class="input-warna"><input type="color" id="t-p" name="warna_primer" value="' + esc(st.warna_primer) + '"><input aria-label="Kode warna primer" data-hex="warna_primer" value="' + esc(st.warna_primer) + '" maxlength="7"></div><p class="bantuan" data-kontras="primer"></p></div>' +
          '<div class="field" data-field="warna_aksen"><label for="t-a">Warna aksen (tombol beli)</label><div class="input-warna"><input type="color" id="t-a" name="warna_aksen" value="' + esc(st.warna_aksen) + '"><input aria-label="Kode warna aksen" data-hex="warna_aksen" value="' + esc(st.warna_aksen) + '" maxlength="7"></div><p class="bantuan" data-kontras="aksen"></p></div></div></section>' +
        '<section class="kartu-panel"><h2>Tipografi & Latar</h2><div class="grid-field"><div class="field"><label for="t-fj">Font judul</label><select id="t-fj" name="font_judul" class="pilih">' + K.S.konstanta.fonts.map(function (f) { return '<option' + (st.font_judul === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label for="t-fi">Font isi</label><select id="t-fi" name="font_isi" class="pilih">' + K.S.konstanta.fonts.map(function (f) { return '<option' + (st.font_isi === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></div></div>' +
          '<div class="segmen" role="radiogroup" aria-label="Latar">' + [['gradasi', 'Gradasi gelap'], ['polos', 'Warna polos'], ['gambar', 'Gambar']].map(function (l) { return '<label><input type="radio" name="latar" value="' + l[0] + '"' + (st.latar === l[0] ? ' checked' : '') + '><span>' + l[1] + '</span></label>'; }).join('') + '</div>' +
          '<div class="field" data-latar-gambar' + (st.latar === 'gambar' ? '' : ' hidden') + '><label>Gambar latar</label><div class="unggah-logo"><span class="logo-pratinjau lebar">' + (st.latar_url ? K.img(st.latar_url, '') : ikon('image')) + '</span><label class="btn btn-garis kecil"><input type="file" accept="image/png,image/jpeg,image/webp" hidden data-up="latar_url">' + ikon('upload') + ' Pilih</label></div></div></section>' +
        '<section class="kartu-panel"><h2>Identitas</h2><div class="grid-field"><div class="field"><label for="t-n">Nama situs</label><input id="t-n" name="nama_situs" maxlength="40" value="' + esc(st.nama_situs) + '"></div><div class="field"><label for="t-s">Slogan</label><input id="t-s" name="slogan" maxlength="60" value="' + esc(st.slogan) + '"></div></div>' +
          '<div class="grid-field"><div class="field"><label>Logo</label><div class="unggah-logo"><span class="logo-pratinjau">' + (st.logo_url ? K.img(st.logo_url, '') : ikon('controller')) + '</span><label class="btn btn-garis kecil"><input type="file" accept="image/png,image/svg+xml,image/webp" hidden data-up="logo_url">' + ikon('upload') + ' Pilih</label><button type="button" class="btn btn-hantu kecil" data-hapus-up="logo_url">Hapus</button></div></div>' +
          '<div class="field"><label>Favicon</label><div class="unggah-logo"><span class="logo-pratinjau kecil">' + (st.favicon_url ? K.img(st.favicon_url, '') : ikon('image')) + '</span><label class="btn btn-garis kecil"><input type="file" accept="image/png,image/svg+xml" hidden data-up="favicon_url">' + ikon('upload') + ' Pilih</label><button type="button" class="btn btn-hantu kecil" data-hapus-up="favicon_url">Hapus</button></div></div></div>' +
          '<div class="grid-field"><div class="field"><label for="t-th">Teks tombol hero default</label><input id="t-th" name="teks_tombol_hero" maxlength="30" value="' + esc(st.teks_tombol_hero) + '"></div><div class="field"><label for="t-tp">Teks tombol promo default</label><input id="t-tp" name="teks_tombol_promo" maxlength="30" value="' + esc(st.teks_tombol_promo) + '"></div></div>' +
          '<div class="field"><label for="t-tb">Teks tombol beli (halaman detail produk)</label><input id="t-tb" name="teks_tombol_beli" maxlength="24" value="' + esc(st.teks_tombol_beli || 'Beli di Shopee') + '" placeholder="Beli di Shopee"><p class="bantuan">Contoh: "Beli Sekarang", "Cek Harga di Shopee", "Lihat di Toko". Maks. 24 karakter agar muat di HP.</p></div></section>' +
        '<section class="kartu-panel"><h2>Susunan Beranda</h2><p class="catatan">Seret untuk mengubah urutan, sakelar untuk menampilkan/menyembunyikan. Bagian tanpa isi otomatis tersembunyi.</p><ul class="daftar-urut" data-susunan>' + st.susunan_beranda.map(function (s) { return '<li data-urut-id="' + s.id + '">' + K.tombolUrut() + '<div class="urut-isi"><b>' + esc(SEKSI[s.id] || s.id) + '</b></div>' + K.sakelar('seksi_' + s.id, s.tampil, '<span class="sr">Tampilkan ' + esc(SEKSI[s.id]) + '</span>', 'data-seksi="' + s.id + '"') + '</li>'; }).join('') + '</ul></section>' +
        '<section class="kartu-panel"><h2>Gaya Kartu Produk</h2><div class="segmen" role="radiogroup" aria-label="Rasio foto"><label><input type="radio" name="rasio" value="1:1"' + (st.gaya_kartu.rasio !== '4:5' ? ' checked' : '') + '><span>Foto 1:1</span></label><label><input type="radio" name="rasio" value="4:5"' + (st.gaya_kartu.rasio === '4:5' ? ' checked' : '') + '><span>Foto 4:5</span></label></div>' +
          '<div class="tumpuk-sakelar">' + K.sakelar('tampilRating', st.gaya_kartu.tampilRating, 'Tampilkan rating Shopee') + K.sakelar('tampilRingkasan', st.gaya_kartu.tampilRingkasan, 'Tampilkan ringkasan') + K.sakelar('efekTilt', st.gaya_kartu.efekTilt, 'Efek tilt 2.5D (desktop)') + '</div></section>' +
        '</div><aside class="form-kanan"><div class="lengket"><section class="kartu-panel"><h2>Pratinjau langsung</h2><div class="hp-bingkai" data-pratinjau-tema></div><button type="button" class="btn btn-garis lebar" data-pratinjau-situs>' + ikon('eye') + ' Pratinjau situs (setelah simpan)</button></section></div></aside>' +
        '<div class="kaki-form"><span class="catatan" data-info>Belum ada perubahan</span><button type="button" class="btn btn-garis" data-reset>Batalkan</button><button type="submit" class="btn btn-primer">' + ikon('check') + ' Simpan Tampilan</button></div></form>';
      var f = $('form', ctx.el);
      var baca = function () {
        st.tema_preset = (f.querySelector('[name=tema_preset]:checked') || {}).value || st.tema_preset;
        st.warna_primer = f.warna_primer.value.toUpperCase(); st.warna_aksen = f.warna_aksen.value.toUpperCase();
        st.font_judul = f.font_judul.value; st.font_isi = f.font_isi.value; st.latar = f.querySelector('[name=latar]:checked').value;
        st.nama_situs = f.nama_situs.value; st.slogan = f.slogan.value; st.teks_tombol_hero = f.teks_tombol_hero.value; st.teks_tombol_promo = f.teks_tombol_promo.value; st.teks_tombol_beli = f.teks_tombol_beli.value.trim();
        st.susunan_beranda = $$('[data-susunan] [data-urut-id]', f).map(function (li) { var id = li.getAttribute('data-urut-id'); return { id: id, tampil: f.querySelector('[data-seksi="' + id + '"]').checked }; });
        st.gaya_kartu = { rasio: f.querySelector('[name=rasio]:checked').value, tampilRating: f.tampilRating.checked, tampilRingkasan: f.tampilRingkasan.checked, efekTilt: f.efekTilt.checked };
      };
      var gambar = function () {
        var kp = kontras(st.warna_primer, '#0A0A12'), ka = kontras(st.warna_aksen, '#0A0A12');
        $('[data-kontras=primer]', f).innerHTML = '<span class="' + (kp >= 3 ? 'teks-hijau' : 'teks-merah') + '">Kontras ' + kp.toFixed(1).replace('.', ',') + ':1 ' + (kp >= 3 ? '✓' : '— terlalu rendah (min. 3:1)') + '</span>';
        $('[data-kontras=aksen]', f).innerHTML = '<span class="' + (ka >= 4.5 ? 'teks-hijau' : 'teks-merah') + '">Kontras ' + ka.toFixed(1).replace('.', ',') + ':1 ' + (ka >= 4.5 ? '✓' : '— terlalu rendah (min. 4,5:1)') + '</span>';
        f.querySelector('[type=submit]').disabled = kp < 3 || ka < 4.5;
        $('[data-latar-gambar]', f).hidden = st.latar !== 'gambar';
        var urut = st.susunan_beranda.filter(function (s) { return s.tampil; }).map(function (s) { return SEKSI[s.id]; });
        $('[data-pratinjau-tema]', f).innerHTML = '<div class="hp-layar" style="--p:' + st.warna_primer + ';--a:' + st.warna_aksen + ';--fj:\'' + st.font_judul + '\';--fi:\'' + st.font_isi + '\'"><div class="hp-kepala"><span class="hp-logo">' + (st.logo_url ? K.img(st.logo_url, '') : ikon('controller')) + '</span><b>' + esc(st.nama_situs) + '</b></div>' +
          '<div class="hp-hero"><small>LEVEL UP</small><b>GEAR UP.</b><b class="sorot">MAIN LEBIH JAGO.</b><span class="hp-btn">' + esc(st.teks_tombol_hero || 'Lihat Produk') + '</span></div>' +
          '<div class="hp-kartu-baris"><div class="hp-kartu' + (st.gaya_kartu.rasio === '4:5' ? ' r45' : '') + '"><i></i><span class="hp-badge">BESTSELLER</span><b>Headset Wireless</b>' + (st.gaya_kartu.tampilRingkasan ? '<small>Wireless Gaming</small>' : '') + (st.gaya_kartu.tampilRating ? '<small>★ 4,9 di Shopee</small>' : '') + '<div><b>Rp1.299.000</b><span class="hp-beli">' + ikon('cart') + '</span></div></div>' +
          '<div class="hp-kartu' + (st.gaya_kartu.rasio === '4:5' ? ' r45' : '') + '"><i></i><b>Keyboard 75%</b>' + (st.gaya_kartu.tampilRingkasan ? '<small>Hot-swap RGB</small>' : '') + '<div><b>Rp1.450.000</b><span class="hp-beli">' + ikon('cart') + '</span></div></div></div>' +
          '<p class="hp-urut">Urutan: ' + esc(urut.join(' › ')) + '</p></div>';
        var ubah = JSON.stringify(st) !== awal;
        $('[data-info]', f).textContent = ubah ? 'Ada perubahan belum disimpan' : 'Belum ada perubahan';
      };
      K.Router.penjaga = function (cek) { baca(); if (JSON.stringify(st) === awal) return true; if (cek) return false; return confirm('Perubahan tampilan belum disimpan. Tinggalkan halaman ini?'); };
      f.addEventListener('input', function (e) {
        var hx = e.target.getAttribute('data-hex');
        if (hx) { var v = e.target.value.trim(); if (/^#[0-9a-f]{6}$/i.test(v)) f[hx].value = v; else return; }
        if (e.target.name === 'warna_primer' || e.target.name === 'warna_aksen') { var t = f.querySelector('[data-hex="' + e.target.name + '"]'); if (t) t.value = e.target.value.toUpperCase(); }
        if (e.target.name === 'tema_preset') { var p = PRESET[e.target.value]; f.warna_primer.value = p[1]; f.warna_aksen.value = p[2]; $$('[data-hex]', f).forEach(function (x) { x.value = f[x.getAttribute('data-hex')].value.toUpperCase(); }); }
        baca(); gambar();
      });
      f.addEventListener('change', function (e) {
        var k = e.target.getAttribute('data-up'); if (!k || !e.target.files[0]) { baca(); gambar(); return; }
        var w = e.target.closest('.unggah-logo').querySelector('.logo-pratinjau'); w.innerHTML = '<span class="pemutar"></span>';
        var pr = k === 'latar_url' ? K.unggahGambar(e.target.files[0], { jenis: 'brand', nama: 'latar', maks: 1920, kecil: false }).then(function (r) { return r.u; }) : K.unggahLogo(e.target.files[0], 'brand', k === 'favicon_url' ? 180 : 256);
        pr.then(function (path) { st[k] = path; w.innerHTML = K.img(path, ''); gambar(); }, function (er) { w.innerHTML = ikon('image'); galat(er); });
      });
      f.addEventListener('click', function (e) {
        var h = e.target.getAttribute('data-hapus-up'); if (h) { st[h] = ''; e.target.closest('.unggah-logo').querySelector('.logo-pratinjau').innerHTML = ikon('image'); gambar(); }
        if (e.target.closest('[data-reset]')) { K.Router.penjaga = null; K.Router.muatUlang(); }
        if (e.target.closest('[data-pratinjau-situs]')) K.bukaPratinjau('');
      });
      K.bisaUrut($('[data-susunan]', f), function () { baca(); gambar(); });
      f.addEventListener('submit', function (e) {
        e.preventDefault(); baca();
        var b = f.querySelector('[type=submit]'); b.disabled = true; b.classList.add('memuat');
        var kunci = ['tema_preset', 'warna_primer', 'warna_aksen', 'font_judul', 'font_isi', 'latar', 'latar_url', 'nama_situs', 'slogan', 'logo_url', 'favicon_url', 'teks_tombol_hero', 'teks_tombol_promo', 'teks_tombol_beli', 'susunan_beranda', 'gaya_kartu'];
        var nilai = {}; kunci.forEach(function (k) { nilai[k] = st[k]; });
        K.T('pengaturan.simpan', { nilai: nilai }).then(function (r) { K.S.pengaturan = r; K.tandaiBerubah(); awal = JSON.stringify(st); K.Router.penjaga = null; K.toast('Tampilan disimpan. Publikasikan agar tampil di situs.'); K.Router.muatUlang(); }, function (er) { b.disabled = false; b.classList.remove('memuat'); K.tampilGalatForm(f, er); });
      });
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
            '<div class="field"><label for="s-u">URL situs</label><input id="s-u" name="situs_url" value="' + esc(st.situs_url) + '" placeholder="' + esc(K.BASE) + '"><p class="bantuan">Kosongkan bila memakai alamat GitHub Pages bawaan. Isi bila memakai domain sendiri.</p></div>' +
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
          var file = this.files[0]; if (!file) return; var w = fs.querySelector('.logo-pratinjau'); w.innerHTML = '<span class="pemutar"></span>';
          K.unggahGambar(file, { jenis: 'brand', nama: 'og', maks: 1200, kecil: false }).then(function (r) { fs.og_image_url.value = r.u; w.innerHTML = '<img src="' + r.pratinjau + '" alt="">'; fs.querySelector('.wa-gambar').innerHTML = '<img src="' + r.pratinjau + '" alt="">'; }, function (er) { w.innerHTML = ikon('image'); galat(er); });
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
          if (e.target.closest('[data-uji]')) { var b = e.target.closest('[data-uji]'); b.disabled = true; K.T('integrasi.uji', {}).then(function (r) { K.toast('Terhubung ke ' + r.repo + (r.publik ? '' : ' (repo privat — GitHub Pages gratis butuh repo publik)'), r.publik ? 'sukses' : 'peringatan'); }, galat).then(function () { b.disabled = false; }); }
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
          var h = Number(b.harga.replace(/[^\d]/g, '')); if (!h || h < 1000) err('harga bukan angka valid');
          var hc = Number(b.harga_coret.replace(/[^\d]/g, '')); if (b.harga_coret && hc <= h) warn('harga coret ≤ harga, diabaikan');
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
        var s = K.S.status, an = K.analisisTerbit();
        ctx.el.innerHTML = '<section class="kartu-panel status-terbit ' + (s.adaPerubahan ? 'ada' : 'beres') + '"><div><h2>' + (s.adaPerubahan ? 'Ada perubahan yang belum dipublikasikan' : 'Situs sudah sesuai draf') + '</h2><p class="catatan">Terakhir diubah: ' + K.tgl(s.terakhirDiubah, true) + ' · Terakhir terbit: ' + (s.terakhirDipublikasikan ? K.tgl(s.terakhirDipublikasikan, true) : 'belum pernah') + '</p>' +
          '<p>' + an.terbit + ' produk siap terbit' + (an.lewat.length ? ', <b class="teks-kuning">' + an.lewat.length + ' akan dilewati</b>' : '') + '.</p></div><div class="aksi-kecil"><button class="btn btn-garis" data-pratinjau>' + ikon('eye') + ' Pratinjau</button><button class="btn btn-aksen" data-publikasi>' + ikon('send') + ' Publikasikan</button></div></section>' +
          (an.lewat.length ? '<section class="kartu-panel"><h2>Akan dilewati</h2><ul class="daftar-ringkas">' + an.lewat.map(function (w) { return '<li><a class="tautan" href="#/produk/' + esc(w.id) + '">' + esc(w.nama) + '</a> — ' + esc(w.alasan) + '</li>'; }).join('') + '</ul></section>' : '') +
          '<section class="kartu-panel"><div class="panel-kepala"><h2>Riwayat Publikasi</h2><button class="btn btn-garis kecil" data-segarkan>' + ikon('refresh') + '</button></div>' + (riw.length ? '<div class="wadah-tabel"><table class="tabel tabel-padat"><thead><tr><th>Waktu</th><th>Jenis</th><th>Produk</th><th>Status</th><th>Catatan</th></tr></thead><tbody>' + riw.map(function (r) { return '<tr><td>' + K.tgl(r.waktu, true) + '</td><td>' + (r.jenis === 'manual' ? 'Manual' : 'Populer harian') + '</td><td>' + K.angka(r.jumlah_produk) + '</td><td><span class="badge badge-' + (r.status === 'berhasil' ? 'aktif' : 'arsip') + '">' + esc(r.status) + '</span></td><td class="catatan">' + esc(r.pesan || ((r.peringatan || []).length ? (r.peringatan.length + ' produk dilewati') : (r.sha ? 'commit ' + String(r.sha).slice(0, 7) : ''))) + '</td></tr>'; }).join('') + '</tbody></table></div>' : K.kosong('Belum ada publikasi', 'Riwayat publikasi akan muncul di sini.', '', 'send')) + '</section>';
        ctx.el.addEventListener('click', function (e) { if (e.target.closest('[data-segarkan]')) K.Data.ambil('publikasi.riwayat', {}, { paksa: true }).then(function () { K.Router.segarkanDiam(); }); });
      });
    }
  });
})();
