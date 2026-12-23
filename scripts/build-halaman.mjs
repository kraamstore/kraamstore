// KRAAM STORE — dijalankan Vercel (vercel.json) atau GitHub Actions setiap ada commit.
// Menyalin situs ke _site, membuat halaman statis per produk (/p/{slug}/) lengkap dengan
// meta SEO & Open Graph (agar pratinjau link WhatsApp/Facebook tampil), halaman alihan
// untuk slug lama, sitemap.xml, dan mengisi BASE pada 404.html. Tanpa dependensi.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const AKAR = process.cwd();
const KELUAR = path.join(AKAR, '_site');
const LEWATI = new Set(['.git', '.github', 'scripts', 'node_modules', '_site', 'README.md', 'vercel.json', '.gitignore', '.vercel']);

function salinFolder(dari, ke) {
  fs.mkdirSync(ke, { recursive: true });
  for (const n of fs.readdirSync(dari)) {
    if (LEWATI.has(n) && dari === AKAR) continue;
    const a = path.join(dari, n), b = path.join(ke, n);
    if (fs.statSync(a).isDirectory()) salinFolder(a, b); else fs.copyFileSync(a, b);
  }
}
const bacaJSON = (f, def) => { try { return JSON.parse(fs.readFileSync(path.join(AKAR, f), 'utf8')); } catch { return def; } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const jsonAman = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const potong = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').replace(/[*_#>-]/g, '').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };

fs.rmSync(KELUAR, { recursive: true, force: true });
salinFolder(AKAR, KELUAR);

const situs = bacaJSON('data/situs.json', { pengaturan: {}, kategori: [], merek: [] });
const katalog = bacaJSON('data/katalog.json', { produk: [] });
const detail = bacaJSON('data/detail.json', {});
const st = situs.pengaturan || {};

// URL situs: pengaturan situs_url > CNAME > domain produksi Vercel > username.github.io/repo
let situsUrl = st.situs_url || '';
if (!situsUrl && fs.existsSync(path.join(AKAR, 'CNAME'))) situsUrl = 'https://' + fs.readFileSync(path.join(AKAR, 'CNAME'), 'utf8').trim() + '/';
const domVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
if (!situsUrl && process.env.VERCEL && domVercel) situsUrl = 'https://' + domVercel + '/';
if (!situsUrl && process.env.GITHUB_REPOSITORY) {
  const [pemilik, repo] = process.env.GITHUB_REPOSITORY.split('/');
  situsUrl = repo.toLowerCase() === (pemilik + '.github.io').toLowerCase() ? `https://${pemilik}.github.io/` : `https://${pemilik}.github.io/${repo}/`;
}
if (!situsUrl) situsUrl = 'http://localhost:8080/';
if (!situsUrl.endsWith('/')) situsUrl += '/';
const basePath = new URL(situsUrl).pathname;
const abs = p => !p ? '' : /^https?:\/\//.test(p) ? p : new URL(p.replace(/^\/+/, ''), situsUrl).href;

const template = fs.readFileSync(path.join(AKAR, 'p/index.html'), 'utf8').replace(/(href|src)="\.\.\//g, '$1="../../');
const mer = Object.fromEntries((situs.merek || []).map(m => [m.id, m]));
const kat = Object.fromEntries((situs.kategori || []).map(k => [k.id, k]));
const nama = st.nama_situs || 'KRAAM STORE';
const halaman = [];
let jumlah = 0;

for (const p of katalog.produk || []) {
  if (p.x) continue;
  const d = detail[p.id] || {};
  const url = new URL('p/' + encodeURIComponent(p.s) + '/', situsUrl).href;
  const judul = (d.sj || `${p.n} — ${mer[p.m]?.n || ''}`.replace(/ — $/, '')) + ' | ' + nama;
  const desk = potong(d.sd || p.r + '. ' + (d.ds || ''), 160) || potong(st.seo_deskripsi, 160);
  const gambar = abs(p.fu || p.f);
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.n, image: (d.f || []).map(f => abs(f.u)).slice(0, 5), description: desk, brand: mer[p.m] ? { '@type': 'Brand', name: mer[p.m].n } : undefined, category: kat[p.k]?.n };
  const seo = [
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="product">`,
    `<meta property="og:site_name" content="${esc(nama)}">`,
    `<meta property="og:title" content="${esc(p.n)}">`,
    `<meta property="og:description" content="${esc(desk)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    gambar ? `<meta property="og:image" content="${esc(gambar)}">` : '',
    `<meta name="twitter:card" content="summary_large_image">`,
    `<script type="application/ld+json">${jsonAman(ld)}</script>`
  ].filter(Boolean).join('\n');
  const html = template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(judul)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desk)}">`)
    .replace('<!--SEO-->', seo)
    .replace('<script id="data-produk" type="application/json">null</script>', `<script id="data-produk" type="application/json">${jsonAman({ id: p.id, detail: d })}</script>`);
  const dir = path.join(KELUAR, 'p', p.s);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  halaman.push({ loc: url, lastmod: new Date(p.cek || p.d || Date.now()).toISOString().slice(0, 10) });
  jumlah++;
  for (const lama of d.sl || []) {
    if (!lama || lama === p.s || (katalog.produk || []).some(x => x.s === lama)) continue;
    const dirL = path.join(KELUAR, 'p', lama);
    fs.mkdirSync(dirL, { recursive: true });
    fs.writeFileSync(path.join(dirL, 'index.html'), `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Dialihkan…</title><link rel="canonical" href="${esc(url)}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${esc(url)}"><script>location.replace(${jsonAman(url)} + location.search)</script></head><body><a href="${esc(url)}">Lanjut ke halaman produk</a></body></html>`);
  }
}

// sitemap & robots
const statis = ['', 'katalog/', 'kategori/', 'promo/'].map(s => ({ loc: new URL(s, situsUrl).href }));
const sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  statis.concat(halaman).map(u => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n') + '\n</urlset>\n';
fs.writeFileSync(path.join(KELUAR, 'sitemap.xml'), sm);
fs.writeFileSync(path.join(KELUAR, 'robots.txt'), `User-agent: *\nDisallow: ${basePath}admin/\n\nSitemap: ${new URL('sitemap.xml', situsUrl).href}\n`);

// 404.html memakai alamat aset absolut (bisa dibuka dari kedalaman folder mana pun)
const f404 = path.join(KELUAR, '404.html');
fs.writeFileSync(f404, fs.readFileSync(f404, 'utf8').replaceAll('{{BASE}}', basePath));

// SEO beranda
const fIdx = path.join(KELUAR, 'index.html');
fs.writeFileSync(fIdx, fs.readFileSync(fIdx, 'utf8')
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(st.seo_judul || nama)}</title>`)
  .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(st.seo_deskripsi || '')}">`)
  .replace('<!--SEO-->', [`<link rel="canonical" href="${esc(situsUrl)}">`, `<meta property="og:type" content="website">`, `<meta property="og:title" content="${esc(st.seo_judul || nama)}">`,
    `<meta property="og:description" content="${esc(st.seo_deskripsi || '')}">`, `<meta property="og:url" content="${esc(situsUrl)}">`, st.og_image_url ? `<meta property="og:image" content="${esc(abs(st.og_image_url))}">` : ''].filter(Boolean).join('\n')));

/* ---------- tanam gaya + cap versi ke setiap HTML ----------
 * - data-cap: versi data yang ikut build ini. Browser yang menyimpan data lama langsung tahu cache-nya basi.
 * - gaya & warna sudah benar sejak piksel pertama (tidak berkedip dari tema lama ke tema baru).
 * - ?v= pada CSS/JS diganti sidik jari isi berkas, jadi browser selalu mengambil berkas yang baru diunggah. */
const versi = bacaJSON('data/versi.json', { v: 0, waktu: '' });
const cap = versi.v + '-' + String(versi.waktu || '').replace(/[^0-9]/g, '');
const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : d;
const neon = st.gaya === 'neon', sd = st.studio || {};
const latar = neon ? '#0A0A12' : hex(sd.latar, '#F9F5F1');
const sudut = Number(sd.sudut) >= 0 && Number(sd.sudut) <= 32 && sd.sudut !== undefined ? Number(sd.sudut) : 20;
const gaya = neon ? `--primer:${hex(st.warna_primer, '#8B5CF6')};--aksen:${hex(st.warna_aksen, '#A3E635')}`
  : `--primer:${hex(sd.primer, '#243B5A')};--aksen:${hex(sd.aksen, '#F9CDA9')};--latar:${latar};--sudut:${sudut}px`;
const atrHtml = `<html lang="id" data-gaya="${neon ? 'neon' : 'studio'}" data-hero="${sd.hero === 'kartu' ? 'kartu' : 'penuh'}" data-latar="${neon || st.latar !== 'gambar' ? esc(st.latar || 'gradasi') : 'polos'}" data-cap="${esc(cap)}" style="${gaya}">`;
/* ---------- aplikasi yang bisa dipasang di HP ----------
 * Ikon mengikuti logo dari menu Tampilan bila berkasnya persegi dan minimal 144 px (syarat Android).
 * Selain itu dipakai ikon bawaan di assets/img. */
function ukuranGambar(f) {
  try {
    const b = fs.readFileSync(f);
    if (b.readUInt32BE(0) === 0x89504E47) return { t: 'image/png', w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
      const j = b.toString('latin1', 12, 16);
      if (j === 'VP8X') return { t: 'image/webp', w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
      if (j === 'VP8L') { const n = b.readUInt32LE(21); return { t: 'image/webp', w: (n & 0x3FFF) + 1, h: ((n >>> 14) & 0x3FFF) + 1 }; }
      if (j === 'VP8 ') return { t: 'image/webp', w: b.readUInt16LE(26) & 0x3FFF, h: b.readUInt16LE(28) & 0x3FFF };
    }
  } catch { }
  return null;
}
const logoRel = /^media\//.test(st.logo_url || '') ? st.logo_url : '';
const uk = logoRel ? ukuranGambar(path.join(KELUAR, logoRel)) : null;
const logoLayak = !!uk && uk.w === uk.h && uk.w >= 144;
const ikonApp = logoLayak ? [{ src: basePath + logoRel, sizes: `${uk.w}x${uk.h}`, type: uk.t, purpose: 'any' }]
  : ['any', 'maskable'].flatMap(purpose => [192, 512].map(n => ({ src: `${basePath}assets/img/ikon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose })));
fs.writeFileSync(path.join(KELUAR, 'manifest.webmanifest'), JSON.stringify({
  id: basePath, name: nama, short_name: nama, description: potong(st.seo_deskripsi, 160) || undefined, lang: 'id',
  start_url: basePath, scope: basePath, display: 'standalone', background_color: latar, theme_color: latar, icons: ikonApp
}));
// Admin adalah aplikasi tersendiri: ikon, nama, dan halaman awalnya berbeda dari toko.
fs.writeFileSync(path.join(KELUAR, 'admin/manifest.webmanifest'), JSON.stringify({
  id: basePath + 'admin/', name: 'Admin ' + nama, short_name: 'Admin', lang: 'id',
  start_url: basePath + 'admin/', scope: basePath + 'admin/', display: 'standalone', background_color: '#0A0A12', theme_color: '#0A0A12',
  icons: ['any', 'maskable'].flatMap(purpose => [192, 512].map(n => ({ src: `${basePath}assets/img/admin-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose })))
}));
const kepalaAdmin = `<link rel="manifest" href="${basePath}admin/manifest.webmanifest">\n<link rel="apple-touch-icon" href="${basePath}assets/img/admin-apple.png">\n<meta name="apple-mobile-web-app-title" content="Admin">\n</head>`;
const kepalaApp = `<link rel="manifest" href="${basePath}manifest.webmanifest">\n<link rel="apple-touch-icon" href="${basePath}assets/img/ikon-apple.png">\n<meta name="apple-mobile-web-app-title" content="${esc(nama)}">\n</head>`;
const sidik = {};
function sidikBerkas(rel) {
  if (!(rel in sidik)) { try { sidik[rel] = crypto.createHash('sha1').update(fs.readFileSync(path.join(KELUAR, rel))).digest('hex').slice(0, 10); } catch { sidik[rel] = ''; } }
  return sidik[rel];
}
const JS_ADMIN = ['config', 'ikon', 'admin-inti', 'admin-app', 'admin-produk', 'admin-lain'].map(n => `assets/js/${n}.js`).concat('assets/css/admin.css', 'admin/index.html');
const capAdmin = crypto.createHash('sha1').update(JS_ADMIN.map(sidikBerkas).join()).digest('hex').slice(0, 10);
(function telusuri(dir) {
  for (const n of fs.readdirSync(dir)) {
    const f = path.join(dir, n);
    if (fs.statSync(f).isDirectory()) { if (!/^(media|data|assets)$/.test(n) || dir !== KELUAR) telusuri(f); continue; }
    if (!n.endsWith('.html')) continue;
    let h = fs.readFileSync(f, 'utf8');
    h = h.replace(/(assets\/(?:css|js)\/[\w-]+\.(?:css|js))\?v=[^"]*/g, (m, rel) => sidikBerkas(rel) ? `${rel}?v=${sidikBerkas(rel)}` : m);
    if (path.relative(KELUAR, f).startsWith('admin')) h = h.replace('<html lang="id">', `<html lang="id" data-cap-admin="${capAdmin}">`).replace('</head>', () => kepalaAdmin);
    else {
      h = h.replace(/<html lang="id" data-gaya="studio">/, atrHtml).replace(/<meta name="theme-color" content="[^"]*">/, `<meta name="theme-color" content="${latar}">`)
        .replace(/<meta name="color-scheme" content="[^"]*">/, `<meta name="color-scheme" content="${neon ? 'dark' : 'light'}">`);
      if (/<body data-page=/.test(h)) h = h.replace('</head>', () => kepalaApp);
      if (neon) h = h.replace('family=Plus+Jakarta+Sans', 'family=Sora');
    }
    fs.writeFileSync(f, h);
  }
})(KELUAR);
// Versi service worker = sidik halaman offline, jadi hanya berganti bila halaman itu berubah.
const fSw = path.join(KELUAR, 'sw.js');
if (fs.existsSync(fSw)) fs.writeFileSync(fSw, fs.readFileSync(fSw, 'utf8').replace('{{VERSI}}', sidikBerkas('offline.html')));
fs.writeFileSync(path.join(KELUAR, 'data/tayang.json'), JSON.stringify({ v: versi.v, waktu: versi.waktu, admin: capAdmin }));

console.log(`✅ Build selesai: ${jumlah} halaman produk, ikon aplikasi ${logoLayak ? 'dari logo' : 'bawaan' + (uk ? ` (logo ${uk.w}x${uk.h})` : '')}, data v${versi.v}, base ${basePath}, situs ${situsUrl}`);
