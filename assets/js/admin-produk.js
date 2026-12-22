/* =====================================================================
 * KRAAM STORE Admin — Dashboard & Produk (daftar + form)
 * ===================================================================== */
(function () {
  'use strict';
  var K = window.KA, ikon = K.ikon, esc = K.esc, $ = K.$, $$ = K.$$;
  var HST = K.HST = K.HST || {};   // state filter per halaman

  /* =========================== DASHBOARD =========================== */
  K.Router.daftar('dashboard', {
    judul: 'Dashboard',
    muat: function () { return [['dash.data', {}]]; },
    render: function (ctx) {
      return K.Q('dash.data', {}).then(function (d) {
        if (ctx.basi()) return;
        if (d.status) { K.S.status = d.status; K.app.gambarStatus(); }
        var kpi = [
          ['Klik hari ini', K.angka(d.klikHariIni), K.tren(d.tumbuhHariIni), 'zap'],
          ['Klik 7 hari', K.angka(d.klik7), K.tren(d.tumbuh7), 'chart'],
          ['Klik 30 hari', K.angka(d.klik30), K.tren(d.tumbuh30), 'chart'],
          ['Produk aktif', K.angka(d.produkAktif), '<span class="tren datar">katalog</span>', 'box'],
          ['Perlu cek harga', K.angka(d.perluCekJumlah), d.perluCekJumlah ? '<span class="tren turun">perlu aksi</span>' : '<span class="tren naik">aman</span>', 'alert']
        ];
        var seri = d.seri.map(function (h) { var t = new Date(h.t + 'T12:00:00'); return { l: t.getDate() + ' ' + t.toLocaleString('id-ID', { month: 'short' }), v: h.klik }; });
        var rata = Math.round(d.klik30 / 30);
        var maksTop = d.top.length ? d.top[0].klik : 1;
        ctx.el.innerHTML =
          '<div class="baris-aksi"><p class="catatan">Data klik affiliate dari situs. Pengunjung lengkap ada di Google Analytics (bila diaktifkan).</p><button class="btn btn-garis kecil" data-segarkan>' + ikon('refresh') + ' Segarkan</button></div>' +
          '<div class="grid-kpi">' + kpi.map(function (k) { return '<div class="kpi"><div class="kpi-atas"><span>' + k[0] + '</span>' + ikon(k[3]) + '</div><div class="kpi-bawah"><b>' + k[1] + '</b>' + k[2] + '</div></div>'; }).join('') + '</div>' +
          '<section class="kartu-panel"><div class="panel-kepala"><div><h2>Klik 30 hari terakhir</h2><p class="catatan">Klik tombol beli menuju Shopee</p></div><span class="pil-info">Rata-rata ' + K.angka(rata) + '/hari</span></div>' + K.grafikGaris(seri, { label: 'Klik 30 hari terakhir' }) + '</section>' +
          '<div class="grid-2"><section class="kartu-panel"><div class="panel-kepala"><div><h2>Produk Teratas</h2><p class="catatan">5 produk dengan klik terbanyak (30 hari)</p></div><a class="tautan" href="#/statistik">Lihat semua</a></div>' +
            (d.top.length ? '<ol class="daftar-top">' + d.top.map(function (p, i) { return '<li><span class="peringkat' + (i ? '' : ' satu') + '">' + (i + 1) + '</span><span class="thumb">' + K.img(p.foto, '') + '</span><div class="top-isi"><a href="#/produk/' + esc(p.id) + '">' + esc(p.nama) + '</a><span class="bar"><i style="width:' + Math.max(4, p.klik / maksTop * 100) + '%"></i></span></div><b>' + K.angka(p.klik) + '<small>klik</small></b></li>'; }).join('') + '</ol>' : K.kosong('Belum ada klik', 'Klik tombol beli dari pengunjung akan muncul di sini.', '', 'chart')) + '</section>' +
          '<section class="kartu-panel"><div class="panel-kepala"><div><h2>Perlu Dicek Harganya</h2><p class="catatan">Harga belum dicek &gt; ' + K.S.pengaturan.batas_hari_cek_harga + ' hari</p></div>' + (d.perluCekJumlah ? '<a class="tautan" href="#/produk?cek=1">' + d.perluCekJumlah + ' produk</a>' : '') + '</div>' +
            (d.perluCek.length ? '<ul class="daftar-cek">' + d.perluCek.map(function (p) { return '<li><div><a href="#/produk/' + esc(p.id) + '">' + esc(p.nama) + '</a><span>' + K.rupiah(p.harga) + ' · Dicek ' + K.relatif(p.cek) + '</span></div><div class="aksi-kecil"><a class="btn btn-garis kecil" href="' + esc(p.link) + '" target="_blank" rel="noopener">' + ikon('external') + ' Buka di Shopee</a><button class="btn btn-garis kecil" data-dicek="' + esc(p.id) + '">' + ikon('check') + ' Tandai dicek</button></div></li>'; }).join('') + '</ul>' : K.kosong('Semua harga terbaru', 'Tidak ada produk yang perlu dicek.', '', 'check')) + '</section></div>';
        ctx.el.addEventListener('click', function (e) {
          if (e.target.closest('[data-segarkan]')) { K.Data.ambil('dash.data', {}, { paksa: true }).then(function () { K.Router.segarkanDiam(); }); }
          var c = e.target.closest('[data-dicek]');
          if (c) { c.disabled = true; K.T('produk.tandaiDicek', { ids: [c.getAttribute('data-dicek')] }).then(function (r) { r.produk.forEach(function (p) { K.ganti(K.S.produk, p); }); K.tandaiBerubah(); K.toast('Harga ditandai sudah dicek'); K.Data.ambil('dash.data', {}, { paksa: true }).then(function () { K.Router.segarkanDiam(); }); }, function (er) { c.disabled = false; K.toast(er.message, 'galat'); }); }
        });
      });
    }
  });

  /* =========================== PRODUK: DAFTAR =========================== */
  var PER = 50;
  function perluCek(p) { var b = (Number(K.S.pengaturan.batas_hari_cek_harga) || 14) * 864e5; return p.status === 'aktif' && (!p.harga_dicek_pada || Date.now() - new Date(p.harga_dicek_pada).getTime() > b); }
  K.Router.daftar('produk', {
    judul: 'Produk',
    render: function (ctx) {
      if (ctx.param[0]) return renderForm(ctx, ctx.param[0]);
      var st = HST.produk = HST.produk || { q: '', kat: '', mer: '', tab: 'semua', cek: false, urut: 'diperbarui', arah: -1, hal: 1, pilih: {} };
      if (ctx.q.cek === '1') { st.cek = true; st.tab = 'semua'; }
      var S = K.S, katN = {}, merN = {};
      S.kategori.forEach(function (k) { katN[k.id] = k.nama; }); S.merek.forEach(function (m) { merN[m.id] = m.nama; });
      var hitungTab = { semua: 0, aktif: 0, sembunyi: 0, arsip: 0 };
      S.produk.forEach(function (p) { hitungTab[p.status] = (hitungTab[p.status] || 0) + 1; if (p.status !== 'arsip') hitungTab.semua++; });
      ctx.el.innerHTML =
        '<div class="alat-tabel"><div class="cari-kecil">' + ikon('search') + '<input type="search" placeholder="Cari nama, slug, tag…" value="' + esc(st.q) + '" data-f="q" aria-label="Cari produk"></div>' +
        '<select class="pilih" data-f="kat" aria-label="Filter kategori"><option value="">Semua kategori</option>' + S.kategori.map(function (k) { return '<option value="' + k.id + '"' + (st.kat === k.id ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select>' +
        '<select class="pilih" data-f="mer" aria-label="Filter merek"><option value="">Semua merek</option>' + S.merek.map(function (m) { return '<option value="' + m.id + '"' + (st.mer === m.id ? ' selected' : '') + '>' + esc(m.nama) + '</option>'; }).join('') + '</select>' +
        K.sakelar('cek', st.cek, 'Perlu cek harga', 'data-f="cek"') +
        '<span class="spasi"></span><a class="btn btn-garis" href="#/impor">' + ikon('upload') + ' Impor</a><a class="btn btn-primer" href="#/produk/baru">' + ikon('plus') + ' Tambah Produk</a></div>' +
        '<div class="tab-pil" role="tablist">' + ['semua', 'aktif', 'sembunyi', 'arsip'].map(function (t) { return '<button role="tab" data-tab="' + t + '" aria-selected="' + (st.tab === t) + '">' + { semua: 'Semua', aktif: 'Aktif', sembunyi: 'Sembunyi', arsip: 'Arsip' }[t] + ' <span>' + hitungTab[t] + '</span></button>'; }).join('') + '</div>' +
        '<div class="bilah-massal" hidden></div><div class="wadah-tabel"></div><div class="paginasi"></div>';
      var gambar = function () {
        var q = st.q.toLowerCase().trim();
        var list = S.produk.filter(function (p) {
          if (st.tab === 'semua' ? p.status === 'arsip' : p.status !== st.tab) return false;
          if (st.kat && p.kategori_id !== st.kat) return false;
          if (st.mer && p.merek_id !== st.mer) return false;
          if (st.cek && !perluCek(p)) return false;
          if (q && (p.nama + ' ' + p.slug + ' ' + p.tag + ' ' + p.id).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });
        var kunci = st.urut;
        list.sort(function (a, b) { var x = a[kunci], y = b[kunci]; if (kunci === 'harga') return (x - y) * st.arah; return String(x || '').localeCompare(String(y || ''), 'id') * st.arah; });
        var hal = Math.min(st.hal, Math.max(1, Math.ceil(list.length / PER)));
        st.hal = hal;
        var potong = list.slice((hal - 1) * PER, hal * PER);
        var kol = function (k, label) { return '<th scope="col"><button class="urut-kol' + (st.urut === k ? ' aktif' : '') + '" data-urut="' + k + '">' + label + (st.urut === k ? ikon('chevD', st.arah > 0 ? 'putar180' : '') : '') + '</button></th>'; };
        $('.wadah-tabel', ctx.el).innerHTML = list.length ? '<table class="tabel"><thead><tr><th class="kol-cek"><input type="checkbox" data-pilih-semua aria-label="Pilih semua di halaman ini"></th><th></th>' + kol('nama', 'Produk') + '<th>Kategori</th>' + kol('harga', 'Harga') + '<th>Label</th><th>Status</th>' + kol('harga_dicek_pada', 'Dicek') + '<th><span class="sr">Aksi</span></th></tr></thead><tbody>' +
          potong.map(function (p) {
            var cek = perluCek(p);
            return '<tr data-id="' + p.id + '"><td class="kol-cek"><input type="checkbox" data-pilih="' + p.id + '"' + (st.pilih[p.id] ? ' checked' : '') + ' aria-label="Pilih ' + esc(p.nama) + '"></td>' +
              '<td class="kol-thumb"><span class="thumb">' + K.img(p.foto && p.foto[0] && p.foto[0].t, '') + '</span></td>' +
              '<td data-label="Produk"><a class="nama-produk" href="#/produk/' + p.id + '">' + esc(p.nama) + '</a><small>' + esc(p.slug) + ' · ' + esc(merN[p.merek_id] || '-') + '</small></td>' +
              '<td data-label="Kategori">' + esc(katN[p.kategori_id] || '-') + '</td>' +
              '<td data-label="Harga" class="kol-harga">' + K.rupiah(p.harga) + (p.harga_coret ? '<small><s>' + K.rupiah(p.harga_coret) + '</s></small>' : '') + '</td>' +
              '<td data-label="Label">' + (p.label ? '<span class="badge badge-' + p.label.toLowerCase() + '">' + p.label + '</span>' : '<span class="catatan">-</span>') + '</td>' +
              '<td data-label="Status">' + K.statusBadge(p.status) + '</td>' +
              '<td data-label="Dicek" class="' + (cek ? 'teks-kuning' : '') + '">' + K.relatif(p.harga_dicek_pada) + '</td>' +
              '<td class="kol-aksi"><button class="ikon-btn kecil" data-menu-baris="' + p.id + '" aria-label="Aksi untuk ' + esc(p.nama) + '" aria-haspopup="menu">' + ikon('more') + '</button></td></tr>';
          }).join('') + '</tbody></table>' : (S.produk.length ? K.kosong('Tidak ada yang cocok', 'Ubah pencarian atau filter.', '<button class="btn btn-garis" data-reset>Reset filter</button>', 'search') : K.kosong('Belum ada produk', 'Tambahkan produk pertama Anda atau impor dari Excel.', '<a class="btn btn-primer" href="#/produk/baru">' + ikon('plus') + ' Tambah Produk</a>'));
        var nHal = Math.ceil(list.length / PER);
        $('.paginasi', ctx.el).innerHTML = nHal > 1 ? '<span class="catatan">' + list.length + ' produk</span>' + Array.from({ length: nHal }, function (_, i) { return '<button class="pil-hal" data-hal="' + (i + 1) + '" aria-current="' + (i + 1 === hal) + '">' + (i + 1) + '</button>'; }).join('') : (list.length ? '<span class="catatan">' + list.length + ' produk</span>' : '');
        gambarMassal();
      };
      var gambarMassal = function () {
        var ids = Object.keys(st.pilih).filter(function (id) { return st.pilih[id] && S.produk.some(function (p) { return p.id === id; }); });
        var b = $('.bilah-massal', ctx.el); b.hidden = !ids.length;
        b.innerHTML = '<b>' + ids.length + ' dipilih</b><select class="pilih" data-massal="status" aria-label="Ubah status"><option value="">Ubah status…</option><option value="aktif">Aktif</option><option value="sembunyi">Sembunyi</option><option value="arsip">Arsip</option></select>' +
          '<select class="pilih" data-massal="kategori" aria-label="Ubah kategori"><option value="">Ubah kategori…</option>' + S.kategori.map(function (k) { return '<option value="' + k.id + '">' + esc(k.nama) + '</option>'; }).join('') + '</select>' +
          '<button class="btn btn-garis kecil" data-massal-dicek>' + ikon('check') + ' Tandai dicek</button><button class="btn btn-hantu kecil" data-batal-pilih>Batal</button>';
        var semua = $('[data-pilih-semua]', ctx.el);
        if (semua) { var cb = $$('[data-pilih]', ctx.el); semua.checked = cb.length && cb.every(function (x) { return x.checked; }); }
      };
      var massal = function (aksi, payload, pesan) {
        var ids = Object.keys(st.pilih).filter(function (id) { return st.pilih[id]; });
        K.T(aksi, Object.assign({ ids: ids }, payload)).then(function (r) { r.produk.forEach(function (p) { K.ganti(S.produk, p); }); st.pilih = {}; K.tandaiBerubah(); K.toast(pesan); K.Router.segarkanDiam(); }, function (er) { K.toast(er.message, 'galat'); });
      };
      ctx.el.addEventListener('input', K.debounce(function (e) { if (e.target.getAttribute('data-f') === 'q') { st.q = e.target.value; st.hal = 1; gambar(); } }, 200));
      ctx.el.addEventListener('change', function (e) {
        var f = e.target.getAttribute('data-f');
        if (f === 'kat' || f === 'mer') { st[f] = e.target.value; st.hal = 1; gambar(); }
        if (f === 'cek') { st.cek = e.target.checked; st.hal = 1; if (!st.cek && location.hash.indexOf('cek=1') > -1) history.replaceState(null, '', '#/produk'); gambar(); }
        if (e.target.hasAttribute('data-pilih')) { st.pilih[e.target.getAttribute('data-pilih')] = e.target.checked; gambarMassal(); }
        if (e.target.hasAttribute('data-pilih-semua')) { $$('[data-pilih]', ctx.el).forEach(function (x) { x.checked = e.target.checked; st.pilih[x.getAttribute('data-pilih')] = e.target.checked; }); gambarMassal(); }
        var m = e.target.getAttribute('data-massal');
        if (m === 'status' && e.target.value) massal('produk.ubahStatus', { status: e.target.value }, 'Status diperbarui');
        if (m === 'kategori' && e.target.value) massal('produk.ubahKategori', { kategori_id: e.target.value }, 'Kategori diperbarui');
      });
      ctx.el.addEventListener('click', function (e) {
        var t = e.target.closest('[data-tab]'); if (t) { st.tab = t.getAttribute('data-tab'); st.hal = 1; $$('[data-tab]', ctx.el).forEach(function (x) { x.setAttribute('aria-selected', x === t); }); gambar(); }
        var u = e.target.closest('[data-urut]'); if (u) { var k = u.getAttribute('data-urut'); st.arah = st.urut === k ? -st.arah : (k === 'nama' ? 1 : -1); st.urut = k; gambar(); }
        var h = e.target.closest('[data-hal]'); if (h) { st.hal = +h.getAttribute('data-hal'); gambar(); window.scrollTo(0, 0); }
        if (e.target.closest('[data-reset]')) { Object.assign(st, { q: '', kat: '', mer: '', cek: false, hal: 1 }); K.Router.muatUlang(); }
        if (e.target.closest('[data-massal-dicek]')) massal('produk.tandaiDicek', {}, 'Harga ditandai sudah dicek');
        if (e.target.closest('[data-batal-pilih]')) { st.pilih = {}; $$('[data-pilih]', ctx.el).forEach(function (x) { x.checked = false; }); gambarMassal(); }
        var mb = e.target.closest('[data-menu-baris]'); if (mb) menuBaris(mb, S.produk.find(function (p) { return p.id === mb.getAttribute('data-menu-baris'); }));
      });
      gambar();
    }
  });

  function menuBaris(tombol, p) {
    $$('.menu-mengambang').forEach(function (m) { m.remove(); });
    if (!p) return;
    var item = [['edit', 'Edit', 'edit'], ['duplikat', 'Duplikat', 'copy'],
      p.status === 'aktif' ? ['sembunyi', 'Sembunyikan', 'eyeOff'] : ['aktif', p.status === 'arsip' ? 'Pulihkan (aktif)' : 'Tampilkan', 'eye'],
      p.status !== 'arsip' ? ['arsip', 'Arsipkan', 'box'] : null,
      ['shopee', 'Buka di Shopee', 'external'], ['dicek', 'Tandai harga dicek', 'check'],
      p.status === 'arsip' ? ['hapus', 'Hapus permanen', 'trash'] : null].filter(Boolean);
    var m = document.createElement('div'); m.className = 'menu-mengambang'; m.setAttribute('role', 'menu');
    m.innerHTML = item.map(function (x) { return '<button role="menuitem" data-aksi="' + x[0] + '" class="' + (x[0] === 'hapus' ? 'teks-merah' : '') + '">' + ikon(x[2]) + x[1] + '</button>'; }).join('');
    document.body.appendChild(m);
    var r = tombol.getBoundingClientRect();
    m.style.top = Math.min(window.innerHeight - m.offsetHeight - 8, r.bottom + 4) + 'px';
    m.style.left = Math.max(8, r.right - m.offsetWidth) + 'px';
    m.querySelector('button').focus();
    var tutup = function () { m.remove(); document.removeEventListener('pointerdown', luar, true); tombol.focus(); };
    var luar = function (e) { if (!m.contains(e.target)) tutup(); };
    setTimeout(function () { document.addEventListener('pointerdown', luar, true); }, 0);
    m.addEventListener('keydown', function (e) {
      var b = $$('button', m), i = b.indexOf(document.activeElement);
      if (e.key === 'Escape') tutup();
      if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); b[(i + b.length - 1) % b.length].focus(); }
    });
    m.addEventListener('click', function (e) {
      var a = e.target.closest('[data-aksi]'); if (!a) return;
      var aksi = a.getAttribute('data-aksi'); tutup();
      var segar = function (r, pesan) { (r.produk || [r]).forEach(function (x) { K.ganti(K.S.produk, x); }); K.tandaiBerubah(); K.toast(pesan); K.Router.segarkanDiam(); };
      var galat = function (er) { K.toast(er.message, 'galat'); };
      if (aksi === 'edit') location.hash = '#/produk/' + p.id;
      if (aksi === 'duplikat') K.T('produk.duplikat', { id: p.id }).then(function (r) { K.ganti(K.S.produk, r); K.tandaiBerubah(); K.toast('Produk diduplikat (status Sembunyi)'); location.hash = '#/produk/' + r.id; }, galat);
      if (aksi === 'aktif' || aksi === 'sembunyi' || aksi === 'arsip') K.T('produk.ubahStatus', { ids: [p.id], status: aksi }).then(function (r) { segar(r, 'Status: ' + aksi); }, galat);
      if (aksi === 'shopee') window.open(p.link_affiliate, '_blank', 'noopener');
      if (aksi === 'dicek') K.T('produk.tandaiDicek', { ids: [p.id] }).then(function (r) { segar(r, 'Harga ditandai sudah dicek'); }, galat);
      if (aksi === 'hapus') K.modal({
        judul: 'Hapus permanen?', bahaya: true, teksOk: 'Hapus permanen',
        html: '<p class="teks-modal">Produk <b>' + esc(p.nama) + '</b> akan dihapus dari database dan tidak bisa dikembalikan. Ketik nama produk untuk konfirmasi.</p><div class="field"><label for="konf">Nama produk</label><input id="konf" name="konfirmasi" autocomplete="off"></div>',
        saatOk: function (f) { return K.T('produk.hapusPermanen', { id: p.id, konfirmasi: f.konfirmasi.value }).then(function () { K.buang(K.S.produk, p.id); K.tandaiBerubah(); K.toast('Produk dihapus'); K.Router.segarkanDiam(); }); }
      });
    });
  }

  /* =========================== PRODUK: FORM =========================== */
  function keLokal(iso) { if (!iso) return ''; var d = new Date(iso); if (isNaN(d)) return ''; var p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function dariLokal(v) { if (!v) return ''; var d = new Date(v); return isNaN(d) ? '' : d.toISOString(); }
  function slugify(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80); }
  function angkaDari(v) { var s = String(v == null ? '' : v).replace(/[^\d]/g, ''); return s ? Number(s) : ''; }
  function linkValid(u) {
    var domain = String(K.S.pengaturan.domain_affiliate || '').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(String);
    var m = String(u || '').trim().match(/^https:\/\/([^\/?#:]+)/i); if (!m) return false; var h = m[1].toLowerCase();
    return domain.some(function (d) { return h === d || h.slice(-(d.length + 1)) === '.' + d; });
  }

  function renderForm(ctx, id) {
    var S = K.S, baru = id === 'baru', asli = baru ? null : S.produk.find(function (p) { return p.id === id; });
    if (!baru && !asli) { ctx.el.innerHTML = K.kosong('Produk tidak ditemukan', 'Mungkin sudah dihapus.', '<a class="btn btn-primer" href="#/produk">Kembali ke daftar</a>', 'search'); return; }
    var p = asli ? JSON.parse(JSON.stringify(asli)) : { status: 'aktif', foto: [], spesifikasi: [], label: '', kategori_id: '', merek_id: '' };
    var foto = (p.foto || []).slice(), spek = (p.spesifikasi || []).slice(), slugManual = !baru;
    var opsi = function (arr, pilih) { return '<option value="">Pilih…</option>' + arr.map(function (x) { return '<option value="' + x.id + '"' + (x.id === pilih ? ' selected' : '') + (x.aktif ? '' : ' class="nonaktif"') + '>' + esc(x.nama) + (x.aktif ? '' : ' (nonaktif)') + '</option>'; }).join(''); };
    ctx.el.innerHTML =
      '<div class="baris-aksi"><a class="tautan" href="#/produk">' + ikon('arrowL') + ' Kembali ke daftar</a>' + (asli ? '<span class="catatan">ID ' + esc(asli.id) + ' · diperbarui ' + K.tgl(asli.diperbarui, true) + '</span>' : '') + '</div>' +
      '<form class="form-produk" novalidate><div class="form-kiri">' +
      '<section class="kartu-panel"><h2>Info Dasar</h2>' +
        '<div class="field"><label for="f-nama">Nama produk <i>*</i></label><input id="f-nama" name="nama" maxlength="120" value="' + esc(p.nama || '') + '" required></div>' +
        '<div class="field"><label for="f-ringkasan">Ringkasan <small class="hitung" data-hitung="ringkasan">0/90</small></label><input id="f-ringkasan" name="ringkasan" maxlength="90" placeholder="mis. Wireless Gaming Headset" value="' + esc(p.ringkasan || '') + '"></div>' +
        '<div class="grid-field"><div class="field"><label for="f-kat">Kategori <i>*</i></label><select id="f-kat" name="kategori_id" class="pilih">' + opsi(S.kategori, p.kategori_id) + '</select></div>' +
        '<div class="field"><label for="f-mer">Merek <i>*</i></label><select id="f-mer" name="merek_id" class="pilih">' + opsi(S.merek, p.merek_id) + '</select></div></div>' +
        '<div class="grid-field"><div class="field"><label for="f-label">Label</label><select id="f-label" name="label" class="pilih">' + ['', 'UNGGULAN', 'BESTSELLER', 'TRENDING'].map(function (l) { return '<option value="' + l + '"' + (p.label === l ? ' selected' : '') + '>' + (l || 'Tanpa label') + '</option>'; }).join('') + '</select><p class="bantuan">UNGGULAN & BESTSELLER tampil di "Pilihan Teratas".</p></div>' +
        '<div class="field"><label for="f-tag">Tag pencarian</label><input id="f-tag" name="tag" placeholder="wireless, rgb, esports" value="' + esc(p.tag || '') + '"><p class="bantuan">Pisahkan dengan koma.</p></div></div>' +
        '<div class="field"><label for="f-slug">Slug URL</label><div class="input-awalan"><span>/p/</span><input id="f-slug" name="slug" value="' + esc(p.slug || '') + '" placeholder="otomatis dari nama"></div>' + (asli && asli.pernah_terbit ? '<p class="bantuan">Mengubah slug produk yang sudah terbit akan membuat alihan dari alamat lama.</p>' : '') + '</div>' +
      '</section>' +
      '<section class="kartu-panel"><h2>Harga</h2>' +
        '<div class="grid-field"><div class="field"><label for="f-harga">Harga saat ini <i>*</i></label><div class="input-awalan"><span>Rp</span><input id="f-harga" name="harga" inputmode="numeric" value="' + (p.harga ? K.angka(p.harga) : '') + '"></div></div>' +
        '<div class="field"><label for="f-coret">Harga normal (coret)</label><div class="input-awalan"><span>Rp</span><input id="f-coret" name="harga_coret" inputmode="numeric" value="' + (p.harga_coret ? K.angka(p.harga_coret) : '') + '"></div><p class="bantuan" data-info-diskon></p></div></div>' +
        '<div class="grid-field"><div class="field"><label for="f-pm">Promo mulai</label><input id="f-pm" type="datetime-local" name="promo_mulai" value="' + keLokal(p.promo_mulai) + '"></div>' +
        '<div class="field"><label for="f-ps">Promo selesai</label><input id="f-ps" type="datetime-local" name="promo_selesai" value="' + keLokal(p.promo_selesai) + '"></div></div>' +
        '<p class="bantuan">Kosongkan periode bila diskon berlaku terus. Di luar periode promo, situs otomatis menampilkan harga normal.</p>' +
        '<div class="cek-harga">' + ikon('clock') + '<span>Harga dicek: <b>' + (asli ? K.relatif(asli.harga_dicek_pada) : 'saat disimpan') + '</b></span>' + (asli ? '<label class="cek-kecil"><input type="checkbox" name="tandaiDicek"> Tandai sudah dicek hari ini</label>' : '') + '</div>' +
      '</section>' +
      '<section class="kartu-panel"><h2>Link Affiliate <i>*</i></h2><div class="field"><label for="f-link" class="sr">Link affiliate Shopee</label><input id="f-link" name="link_affiliate" type="url" inputmode="url" placeholder="https://s.shopee.co.id/…" value="' + esc(p.link_affiliate || '') + '"><p class="bantuan" data-info-link></p></div></section>' +
      '<section class="kartu-panel"><h2>Foto <small class="catatan">(maks. 8, foto pertama jadi sampul)</small></h2>' +
        '<label class="cek-kecil"><input type="checkbox" data-hapus-latar> Hapus latar otomatis saat unggah (efek produk melayang)</label>' +
        '<div class="daftar-foto" data-field="foto"></div>' +
        '<label class="dropzone" tabindex="0"><input type="file" accept="image/png,image/jpeg,image/webp" multiple data-unggah hidden>' + ikon('upload') + '<b>Seret foto ke sini atau klik untuk memilih</b><span>JPG, PNG, WebP · otomatis dikompres ke WebP 800 px</span></label>' +
      '</section>' +
      '<section class="kartu-panel"><h2>Video YouTube</h2><div class="field"><label for="f-video" class="sr">Link YouTube</label><input id="f-video" name="video_youtube" placeholder="https://youtu.be/…" value="' + esc(p.video_youtube ? 'https://youtu.be/' + p.video_youtube : '') + '"></div><div data-video-pratinjau></div></section>' +
      '<section class="kartu-panel"><h2>Spesifikasi</h2><div class="daftar-spek" data-field="spesifikasi"></div><button type="button" class="btn btn-garis kecil" data-tambah-spek>' + ikon('plus') + ' Tambah baris</button></section>' +
      '<section class="kartu-panel"><h2>Deskripsi <small class="hitung" data-hitung="deskripsi">0/5000</small></h2><div class="toolbar-md"><button type="button" data-md="**" aria-label="Tebal"><b>B</b></button><button type="button" data-md="*" aria-label="Miring"><i>I</i></button><button type="button" data-md="- " aria-label="Daftar">• Daftar</button></div>' +
        '<div class="field"><label for="f-desk" class="sr">Deskripsi</label><textarea id="f-desk" name="deskripsi" rows="8" maxlength="5000">' + esc(p.deskripsi || '') + '</textarea></div></section>' +
      '<section class="kartu-panel"><h2>Rating Shopee</h2><p class="bantuan">Salin dari halaman Shopee asli. Kosongkan bila tidak ada — situs tidak menampilkan rating karangan.</p><div class="grid-field"><div class="field"><label for="f-rt">Rating (0–5)</label><input id="f-rt" name="rating_shopee" inputmode="decimal" placeholder="4,9" value="' + esc(p.rating_shopee === '' || p.rating_shopee == null ? '' : String(p.rating_shopee).replace('.', ',')) + '"></div>' +
        '<div class="field"><label for="f-tj">Terjual</label><input id="f-tj" name="terjual_shopee" placeholder="1,2 rb" value="' + esc(p.terjual_shopee || '') + '"></div></div></section>' +
      '<details class="kartu-panel"><summary><h2>SEO (opsional)</h2></summary><div class="field"><label for="f-sj">Judul SEO</label><input id="f-sj" name="seo_judul" maxlength="120" value="' + esc(p.seo_judul || '') + '" placeholder="Kosong = otomatis"></div><div class="field"><label for="f-sd">Deskripsi SEO</label><textarea id="f-sd" name="seo_deskripsi" rows="3" maxlength="300" placeholder="Kosong = otomatis dari ringkasan & deskripsi">' + esc(p.seo_deskripsi || '') + '</textarea></div></details>' +
      '</div><aside class="form-kanan"><div class="lengket"><section class="kartu-panel"><h2>Status</h2><div class="segmen" role="radiogroup" aria-label="Status">' + ['aktif', 'sembunyi'].concat(p.status === 'arsip' ? ['arsip'] : []).map(function (s) { return '<label><input type="radio" name="status" value="' + s + '"' + (p.status === s ? ' checked' : '') + '><span>' + { aktif: 'Aktif', sembunyi: 'Sembunyi', arsip: 'Arsip' }[s] + '</span></label>'; }).join('') + '</div></section>' +
        '<section class="kartu-panel"><h2>Pratinjau kartu</h2><div class="pratinjau-kartu" data-pratinjau-kartu></div></section></div></aside>' +
      '<div class="kaki-form"><span class="catatan" data-info-simpan>' + (baru ? 'Produk baru' : 'Belum ada perubahan') + '</span><a class="btn btn-garis" href="#/produk">Batal</a><button type="submit" class="btn btn-primer">' + ikon('check') + ' Simpan</button></div></form>';

    var f = $('form', ctx.el);
    var gambarFoto = function () {
      $('.daftar-foto', f).innerHTML = foto.map(function (x, i) {
        return '<div class="foto-item' + (x.memuat ? ' memuat' : '') + '"><span class="foto-thumb' + (x.transparan ? ' transparan' : '') + '">' + (x.pratinjau ? '<img src="' + esc(x.pratinjau) + '" alt="">' : K.img(x.t || x.u, 'Foto ' + (i + 1))) + (i === 0 ? '<em>Sampul</em>' : '') + '</span>' +
          (x.memuat ? '<span class="catatan">' + esc(x.memuat) + '</span>' : '<div class="foto-aksi"><label class="cek-kecil" title="Tampilkan melayang (latar transparan)"><input type="checkbox" data-transparan="' + i + '"' + (x.transparan ? ' checked' : '') + '> Melayang</label><span><button type="button" class="ikon-btn kecil" data-foto-geser="' + i + '|-1" aria-label="Geser ke kiri"' + (i ? '' : ' disabled') + '>' + ikon('chevL') + '</button><button type="button" class="ikon-btn kecil" data-foto-geser="' + i + '|1" aria-label="Geser ke kanan"' + (i < foto.length - 1 ? '' : ' disabled') + '>' + ikon('chevR') + '</button><button type="button" class="ikon-btn kecil teks-merah" data-foto-hapus="' + i + '" aria-label="Hapus foto">' + ikon('trash') + '</button></span></div>') + '</div>';
      }).join('');
      $('.dropzone', f).hidden = foto.length >= 8;
    };
    var gambarSpek = function () {
      $('.daftar-spek', f).innerHTML = spek.map(function (s, i) { return '<div class="baris-spek"><input aria-label="Nama spesifikasi" placeholder="mis. Baterai" data-spek="' + i + '|k" value="' + esc(s.k) + '" maxlength="60"><input aria-label="Nilai" placeholder="mis. 120 jam" data-spek="' + i + '|v" value="' + esc(s.v) + '" maxlength="200"><button type="button" class="ikon-btn kecil" data-spek-hapus="' + i + '" aria-label="Hapus baris">' + ikon('x') + '</button></div>'; }).join('') || '<p class="catatan">Belum ada spesifikasi.</p>';
    };
    var kumpulkan = function () {
      var v = function (n) { return f[n] ? f[n].value.trim() : ''; };
      return {
        id: asli ? asli.id : '', nama: v('nama'), ringkasan: v('ringkasan'), kategori_id: v('kategori_id'), merek_id: v('merek_id'), label: v('label'), tag: v('tag'),
        slug: slugify(v('slug')), harga: angkaDari(v('harga')), harga_coret: angkaDari(v('harga_coret')), promo_mulai: dariLokal(v('promo_mulai')), promo_selesai: dariLokal(v('promo_selesai')),
        link_affiliate: v('link_affiliate'), video_youtube: v('video_youtube'), deskripsi: f.deskripsi.value, rating_shopee: v('rating_shopee').replace(',', '.'), terjual_shopee: v('terjual_shopee'),
        seo_judul: v('seo_judul'), seo_deskripsi: v('seo_deskripsi'), status: (f.querySelector('[name=status]:checked') || {}).value || 'aktif',
        foto: foto.filter(function (x) { return !x.memuat; }).map(function (x) { return { u: x.u, t: x.t, transparan: !!x.transparan }; }),
        spesifikasi: spek.filter(function (s) { return s.k.trim() || s.v.trim(); }), tandaiDicek: f.tandaiDicek ? f.tandaiDicek.checked : false
      };
    };
    var validasi = function (d) {
      var e = {};
      if (d.nama.length < 3) e.nama = 'Nama minimal 3 karakter.';
      if (!d.kategori_id) e.kategori_id = 'Pilih kategori.';
      if (!d.merek_id) e.merek_id = 'Pilih merek.';
      if (!d.harga || d.harga < 1000 || d.harga > 1e9) e.harga = 'Harga 1.000 – 1.000.000.000.';
      if (d.harga_coret !== '' && d.harga && d.harga_coret <= d.harga) e.harga_coret = 'Harus lebih besar dari harga saat ini.';
      if ((d.promo_mulai || d.promo_selesai) && d.harga_coret === '') e.harga_coret = 'Isi harga normal bila ada periode promo.';
      if (d.promo_mulai && d.promo_selesai && d.promo_selesai <= d.promo_mulai) e.promo_selesai = 'Harus setelah tanggal mulai.';
      if (!linkValid(d.link_affiliate)) e.link_affiliate = 'Gunakan link https dari: ' + K.S.pengaturan.domain_affiliate;
      if (d.video_youtube && !/(youtube\.com\/(watch\?(.*&)?v=|shorts\/|embed\/)|youtu\.be\/)[A-Za-z0-9_-]{11}/.test(d.video_youtube)) e.video_youtube = 'Link YouTube tidak valid.';
      if (d.rating_shopee !== '' && !(Number(d.rating_shopee) >= 0 && Number(d.rating_shopee) <= 5)) e.rating_shopee = 'Rating 0–5.';
      if (foto.some(function (x) { return x.memuat; })) e.foto = 'Tunggu unggahan foto selesai.';
      return e;
    };
    var awal = '';
    var kotor = function () { return JSON.stringify(kumpulkan()) !== awal; };
    var perbarui = function () {
      var d = kumpulkan();
      $('[data-hitung=ringkasan]', f).textContent = d.ringkasan.length + '/90';
      $('[data-hitung=deskripsi]', f).textContent = f.deskripsi.value.length + '/5000';
      var diskon = d.harga && d.harga_coret > d.harga ? Math.floor((d.harga_coret - d.harga) / d.harga_coret * 100) : 0;
      $('[data-info-diskon]', f).innerHTML = diskon ? '<span class="chip-diskon">Diskon ' + diskon + '%</span>' : '';
      $('[data-info-link]', f).innerHTML = !d.link_affiliate ? 'Tempel link affiliate dari dashboard Shopee Affiliate.' : linkValid(d.link_affiliate) ? '<span class="teks-hijau">' + ikon('check') + ' Domain Shopee valid</span>' : '<span class="teks-merah">' + ikon('alert') + ' Bukan domain yang diizinkan</span>';
      var vid = (d.video_youtube.match(/(?:v=|shorts\/|embed\/|youtu\.be\/)([A-Za-z0-9_-]{11})/) || [])[1];
      $('[data-video-pratinjau]', f).innerHTML = vid ? '<img class="video-thumb" src="https://i.ytimg.com/vi/' + vid + '/mqdefault.jpg" alt="Thumbnail video">' : '';
      var mer = K.S.merek.find(function (m) { return m.id === d.merek_id; });
      var f0 = foto[0];
      $('[data-pratinjau-kartu]', f).innerHTML = '<div class="kartu-mini"><div class="km-media' + (f0 && f0.transparan ? ' melayang' : '') + '">' + (f0 ? (f0.pratinjau ? '<img src="' + esc(f0.pratinjau) + '" alt="">' : K.img(f0.t || f0.u, '')) : '<span class="thumb-kosong">' + ikon('image') + '</span>') + (diskon ? '<span class="badge badge-promo">PROMO -' + diskon + '%</span>' : d.label ? '<span class="badge badge-' + d.label.toLowerCase() + '">' + d.label + '</span>' : '') + '</div>' +
        '<div class="km-isi"><small>' + esc(mer ? mer.nama : 'Merek') + '</small><b>' + esc(d.nama || 'Nama produk') + '</b>' + (d.ringkasan ? '<span class="km-ringkas">' + esc(d.ringkasan) + '</span>' : '') + (d.rating_shopee !== '' ? '<span class="km-rating">★ ' + esc(String(d.rating_shopee).replace('.', ',')) + (d.terjual_shopee ? ' · ' + esc(d.terjual_shopee) + ' terjual' : '') + '</span>' : '') +
        '<div class="km-bawah"><div>' + (diskon ? '<s>' + K.rupiah(d.harga_coret) + '</s>' : '') + '<b>' + (d.harga ? K.rupiah(d.harga) : 'Rp0') + '</b></div><span class="km-beli">' + ikon('cart') + '</span></div></div></div>';
      var info = $('[data-info-simpan]', f); if (info && !baru) info.textContent = kotor() ? 'Ada perubahan belum disimpan' : 'Belum ada perubahan';
    };
    gambarFoto(); gambarSpek();
    awal = JSON.stringify(kumpulkan());
    perbarui();
    K.Router.penjaga = function (cekSaja) { if (!kotor()) return true; if (cekSaja) return false; return confirm('Perubahan belum disimpan. Tinggalkan halaman ini?'); };

    f.addEventListener('input', function (e) {
      var n = e.target.name;
      if (n === 'nama' && !slugManual) f.slug.value = slugify(f.nama.value);
      if (n === 'slug') slugManual = true;
      if (n === 'harga' || n === 'harga_coret') { var a = angkaDari(e.target.value); var pos = e.target.value.length - e.target.selectionStart; e.target.value = a === '' ? '' : K.angka(a); try { var np = Math.max(0, e.target.value.length - pos); e.target.setSelectionRange(np, np); } catch (x) { } }
      var sp = e.target.getAttribute('data-spek'); if (sp) { var q = sp.split('|'); spek[+q[0]][q[1]] = e.target.value; }
      var tr = e.target.getAttribute('data-transparan'); if (tr !== null) { foto[+tr].transparan = e.target.checked; }
      if (e.target.getAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); var g = $('#galat-' + (n || ''), f); if (g) g.remove(); }
      perbarui();
    });
    f.addEventListener('change', function (e) { if (e.target.matches('[data-unggah]')) { unggah(e.target.files); e.target.value = ''; } else perbarui(); });
    f.addEventListener('click', function (e) {
      if (e.target.closest('[data-tambah-spek]')) { if (spek.length >= 30) return K.toast('Maksimal 30 baris.', 'galat'); spek.push({ k: '', v: '' }); gambarSpek(); var inps = $$('[data-spek]', f); inps[inps.length - 2].focus(); perbarui(); }
      var sh = e.target.closest('[data-spek-hapus]'); if (sh) { spek.splice(+sh.getAttribute('data-spek-hapus'), 1); gambarSpek(); perbarui(); }
      var fg = e.target.closest('[data-foto-geser]'); if (fg) { var q = fg.getAttribute('data-foto-geser').split('|'), i = +q[0], j = i + +q[1]; if (j >= 0 && j < foto.length) { var t = foto[i]; foto[i] = foto[j]; foto[j] = t; gambarFoto(); perbarui(); } }
      var fh = e.target.closest('[data-foto-hapus]'); if (fh) { foto.splice(+fh.getAttribute('data-foto-hapus'), 1); gambarFoto(); perbarui(); }
      var md = e.target.closest('[data-md]'); if (md) sisipMd(f.deskripsi, md.getAttribute('data-md'));
    });
    var dz = $('.dropzone', f);
    dz.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('[data-unggah]', f).click(); } });
    ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('seret'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('seret'); }); });
    dz.addEventListener('drop', function (e) { unggah(e.dataTransfer.files); });

    function unggah(files) {
      files = Array.prototype.slice.call(files || []).slice(0, 8 - foto.length);
      if (!files.length) { if (foto.length >= 8) K.toast('Maksimal 8 foto.', 'galat'); return; }
      var hapusLatar = $('[data-hapus-latar]', f).checked;
      var antre = files.map(function (file) { var x = { memuat: hapusLatar ? 'Menghapus latar & mengunggah…' : 'Mengunggah…' }; foto.push(x); return { file: file, x: x }; });
      gambarFoto();
      antre.reduce(function (pr, j) {
        return pr.then(function () {
          return K.unggahGambar(j.file, { jenis: 'produk', nama: f.nama.value || 'produk', hapusLatar: hapusLatar }).then(function (r) {
            delete j.x.memuat; Object.assign(j.x, r);
          }, function (er) { var i = foto.indexOf(j.x); if (i > -1) foto.splice(i, 1); K.toast(j.file.name + ': ' + er.message, 'galat'); }).then(function () { if (!ctx.basi()) { gambarFoto(); perbarui(); } });
        });
      }, Promise.resolve());
    }

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = kumpulkan(), er = validasi(d);
      if (Object.keys(er).length) return K.tampilGalatForm(f, { message: 'Periksa kembali isian yang ditandai.', fields: er });
      var b = f.querySelector('[type=submit]'); b.disabled = true; b.classList.add('memuat');
      K.T('produk.simpan', { data: d, versi: asli ? asli.versi : undefined }).then(function (hasil) {
        K.ganti(K.S.produk, hasil); K.tandaiBerubah();
        awal = JSON.stringify(kumpulkan()); K.Router.penjaga = null;
        K.toast(baru ? 'Produk ditambahkan' : 'Perubahan disimpan');
        if (baru || hasil.slug !== d.slug) location.hash = '#/produk/' + hasil.id; else { b.disabled = false; b.classList.remove('memuat'); K.Router.muatUlang(); }
      }, function (er) {
        b.disabled = false; b.classList.remove('memuat');
        if (er.code === 'KONFLIK_VERSI') {
          K.konfirmasi('Data sudah berubah', 'Produk ini sudah diubah di tab/perangkat lain. Muat versi terbaru? Isian Anda di halaman ini akan diganti.', { teksOk: 'Muat versi terbaru' }).then(function (ok) {
            if (!ok) return;
            K.Router.penjaga = null;
            K.API.panggil('auth.boot', { _fresh: true }).then(function (bt) { K.Sesi.terapkanBoot(bt); K.Router.muatUlang(); });
          });
        } else K.tampilGalatForm(f, er);
      });
    });
  }
  function sisipMd(ta, tanda) {
    var a = ta.selectionStart, b = ta.selectionEnd, v = ta.value, pilih = v.slice(a, b);
    if (tanda === '- ') { var awal = v.lastIndexOf('\n', a - 1) + 1; ta.value = v.slice(0, awal) + '- ' + v.slice(awal); ta.setSelectionRange(a + 2, b + 2); }
    else { ta.value = v.slice(0, a) + tanda + (pilih || 'teks') + tanda + v.slice(b); ta.setSelectionRange(a + tanda.length, a + tanda.length + (pilih || 'teks').length); }
    ta.focus(); ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
})();
