// KRAAM STORE — dijalankan GitHub Actions setiap ada commit.
// Menyalin situs ke _site, membuat halaman statis per produk (/p/{slug}/) lengkap dengan
// meta SEO & Open Graph (agar pratinjau link WhatsApp/Facebook tampil), halaman alihan
// untuk slug lama, sitemap.xml, dan mengisi BASE pada 404.html. Tanpa dependensi.
import fs from 'node:fs';
import path from 'node:path';

const AKAR = process.cwd();
const KELUAR = path.join(AKAR, '_site');
const LEWATI = new Set(['.git', '.github', '.vercel', 'scripts', 'node_modules', '_site', 'README.md', 'vercel.json']);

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

// URL situs: pengaturan situs_url > CNAME > username.github.io/repo
let situsUrl = st.situs_url || '';
if (!situsUrl && fs.existsSync(path.join(AKAR, 'CNAME'))) situsUrl = 'https://' + fs.readFileSync(path.join(AKAR, 'CNAME'), 'utf8').trim() + '/';
// Vercel menyediakan domain produksi lewat variabel sistem
if (!situsUrl && (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL)) situsUrl = 'https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL) + '/';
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

console.log(`✅ Build selesai: ${jumlah} halaman produk, base ${basePath}, situs ${situsUrl}`);
