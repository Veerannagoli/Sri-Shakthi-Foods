'use strict';
/* Sri Shakthi Foods — storefront + admin API.
   Env: ADMIN_PASSWORD (required for real use), SESSION_SECRET, DATA_DIR (default ./data), PORT */
const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PORT = process.env.PORT || 3000;
<<<<<<< HEAD
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
=======
/* Data folder: DATA_DIR if it can be written to, otherwise ./data (so a wrong DATA_DIR never crashes the site). */
const LOCAL_DATA = path.join(__dirname, 'data');
let DATA_DIR = path.resolve(process.env.DATA_DIR || LOCAL_DATA);
try { fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true }); fs.accessSync(DATA_DIR, fs.constants.W_OK); }
catch (e) {
  console.warn(`WARNING: cannot write to DATA_DIR "${DATA_DIR}" (${e.code}). On Render this means no Disk is attached. Using ${LOCAL_DATA} instead; changes will be LOST on every restart/deploy until a Disk is added.`);
  DATA_DIR = LOCAL_DATA;
}
>>>>>>> 754d5e6 (done)
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const CATALOG_FILE = path.join(DATA_DIR, 'catalog.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const DEFAULT_PASSWORD = 'admin123';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD;
const SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256').update('ssf|' + ADMIN_PASSWORD).digest('hex');
const SESSION_MS = 12 * 60 * 60 * 1000;
const usingDefaultPassword = !process.env.ADMIN_PASSWORD;
if (usingDefaultPassword) console.warn('WARNING: ADMIN_PASSWORD is not set. Using the default "admin123". Set ADMIN_PASSWORD before going live.');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/* ---------- catalog store (atomic JSON file) ---------- */
let catalog = { products: {}, custom: [], categories: {}, nextId: 0, updatedAt: null };
try { catalog = { ...catalog, ...JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8')) }; } catch (e) { /* first run */ }
catalog.products = catalog.products || {}; catalog.custom = catalog.custom || []; catalog.categories = catalog.categories || {};

/* The built-in 112 products live in public/js/products.js. Read them here so the server knows
   which product names / categories are valid (runs in an empty sandbox, nothing else is exposed). */
const seed = vm.runInNewContext(fs.readFileSync(path.join(PUBLIC_DIR, 'js', 'products.js'), 'utf8') + ';({ productSeed, slugify })', {});
const slugify = seed.slugify;
const CATEGORIES = [...new Set(seed.productSeed.map(p => p[0]))];
const BUILTIN = new Set(seed.productSeed.map(p => slugify(p[1])));
const CAT_KEYS = Object.fromEntries([['all', 'All'], ...CATEGORIES.map(c => [slugify(c), c])]);
const BUILTIN_COUNT = seed.productSeed.length;
catalog.nextId = Math.max(catalog.nextId || 0, BUILTIN_COUNT, ...catalog.custom.map(c => c.id || 0));
const knownSlug = slug => BUILTIN.has(slug) || catalog.custom.some(c => c.slug === slug);
function saveCatalog() {
  catalog.updatedAt = new Date().toISOString();
  const tmp = CATALOG_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(catalog, null, 2));
  fs.renameSync(tmp, CATALOG_FILE);
}
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const cleanPrice = v => {
  if (v === null || v === '' || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 1000000 ? Math.round(n * 100) / 100 : undefined; // undefined = invalid
};

/* ---------- session cookie (HMAC-signed, no extra deps) ---------- */
const sign = s => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
const makeToken = () => { const exp = String(Date.now() + SESSION_MS); return exp + '.' + sign(exp); };
function validToken(t) {
  if (!t) return false; const [exp, sig] = t.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const getCookie = (req, name) => (req.headers.cookie || '').split(/;\s*/).map(c => c.split('=')).find(c => c[0] === name)?.[1];
const requireAdmin = (req, res, next) => validToken(getCookie(req, 'ssf_admin')) ? next() : res.status(401).json({ error: 'Please log in again.' });
const safeEqual = (a, b) => { const x = crypto.createHash('sha256').update(a).digest(), y = crypto.createHash('sha256').update(b).digest(); return crypto.timingSafeEqual(x, y); };

/* ---------- login throttle ---------- */
const attempts = new Map();
function throttled(ip) { const r = attempts.get(ip); return r && r.n >= 8 && Date.now() - r.t < 15 * 60 * 1000; }
function noteFail(ip) { const r = attempts.get(ip); if (!r || Date.now() - r.t > 15 * 60 * 1000) attempts.set(ip, { n: 1, t: Date.now() }); else r.n++; }

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => { res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN' }); next(); });
app.use(express.json({ limit: '200kb' }));

/* ---------- public API ---------- */
app.get('/api/catalog', (req, res) => { res.set('Cache-Control', 'no-cache'); res.json(catalog); });

/* ---------- admin API ---------- */
app.get('/api/admin/session', (req, res) => res.json({ loggedIn: validToken(getCookie(req, 'ssf_admin')), defaultPassword: usingDefaultPassword }));
app.post('/api/admin/login', (req, res) => {
  const ip = req.ip;
  if (throttled(ip)) return res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes and try again.' });
  const pw = String((req.body && req.body.password) || '');
  if (!safeEqual(pw, ADMIN_PASSWORD)) { noteFail(ip); return res.status(401).json({ error: 'That password is not correct.' }); }
  attempts.delete(ip);
  const secure = req.secure ? '; Secure' : '';
  res.set('Set-Cookie', `ssf_admin=${makeToken()}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${SESSION_MS / 1000}${secure}`);
  res.json({ ok: true, defaultPassword: usingDefaultPassword });
});
app.post('/api/admin/logout', (req, res) => { res.set('Set-Cookie', 'ssf_admin=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0'); res.json({ ok: true }); });

// Save prices for many products at once: { items: { slug: { prices: [p1, p2] } } }
app.put('/api/admin/products', requireAdmin, (req, res) => {
  const items = req.body && req.body.items;
  if (!items || typeof items !== 'object') return res.status(400).json({ error: 'Nothing to save.' });
  const staged = {};
  for (const [slug, v] of Object.entries(items)) {
    if (!SLUG.test(slug) || !knownSlug(slug)) return res.status(400).json({ error: 'Invalid product: ' + slug });
    if (!v || !Array.isArray(v.prices) || v.prices.length > 4) return res.status(400).json({ error: 'Invalid prices for ' + slug });
    const prices = v.prices.map(cleanPrice);
    if (prices.some(p => p === undefined)) return res.status(400).json({ error: 'Please enter a valid price for ' + slug + ' (numbers only).' });
    staged[slug] = prices;
  }
  for (const [slug, prices] of Object.entries(staged)) { catalog.products[slug] = { ...(catalog.products[slug] || {}), prices }; }
  saveCatalog();
  res.json({ ok: true, saved: Object.keys(staged).length, updatedAt: catalog.updatedAt });
});

/* ---------- add / edit / delete your own products ---------- */
const text = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
function readProductBody(body, partial) {
  const out = {}, b = body || {};
  if (!partial || 'category' in b) { out.category = String(b.category || ''); if (!CATEGORIES.includes(out.category)) return { error: 'Please choose a category.' }; }
  if (!partial || 'name' in b) { out.name = text(b.name, 80); if (out.name.length < 2) return { error: 'Please type the product name.' }; }
  if ('te' in b) out.te = text(b.te, 80);
  if ('description' in b) out.description = text(b.description, 300);
  if ('prices' in b) {
    if (!Array.isArray(b.prices) || b.prices.length > 4) return { error: 'Invalid prices.' };
    out.prices = b.prices.map(cleanPrice);
    if (out.prices.some(p => p === undefined)) return { error: 'Please enter prices as numbers only.' };
  }
  return { value: out };
}
function uniqueSlug(name) {
  const base = (slugify(name) || 'product').slice(0, 60).replace(/-+$/, '') || 'product';
  let slug = base, n = 2;
  while (knownSlug(slug)) slug = base + '-' + n++;
  return slug;
}
app.post('/api/admin/custom', requireAdmin, (req, res) => {
  const { value, error } = readProductBody(req.body, false);
  if (error) return res.status(400).json({ error });
  if (catalog.custom.length >= 500) return res.status(400).json({ error: 'You have reached the limit of 500 added products.' });
  if (catalog.custom.some(c => c.name.toLowerCase() === value.name.toLowerCase() && c.category === value.category) ||
      seed.productSeed.some(p => p[0] === value.category && p[1].toLowerCase() === value.name.toLowerCase()))
    return res.status(400).json({ error: `“${value.name}” already exists in ${value.category}.` });
  const rec = { id: ++catalog.nextId, slug: uniqueSlug(value.name), category: value.category, name: value.name, te: value.te || '', description: value.description || '', createdAt: new Date().toISOString() };
  catalog.custom.push(rec);
  if (value.prices) catalog.products[rec.slug] = { ...(catalog.products[rec.slug] || {}), prices: value.prices };
  saveCatalog();
  res.json({ ok: true, product: rec, prices: value.prices || null, updatedAt: catalog.updatedAt });
});
app.patch('/api/admin/custom/:slug', requireAdmin, (req, res) => {
  const rec = catalog.custom.find(c => c.slug === req.params.slug);
  if (!rec) return res.status(404).json({ error: 'That product was not found.' });
  const { value, error } = readProductBody(req.body, true);
  if (error) return res.status(400).json({ error });
  const { prices, ...fields } = value;
  Object.assign(rec, fields);
  if (prices) catalog.products[rec.slug] = { ...(catalog.products[rec.slug] || {}), prices };
  saveCatalog();
  res.json({ ok: true, product: rec, updatedAt: catalog.updatedAt });
});
app.delete('/api/admin/custom/:slug', requireAdmin, (req, res) => {
  const i = catalog.custom.findIndex(c => c.slug === req.params.slug);
  if (i < 0) return res.status(404).json({ error: 'That product was not found.' });
  const slug = catalog.custom[i].slug;
  removeUpload(catalog.products[slug] && catalog.products[slug].image);
  delete catalog.products[slug]; catalog.custom.splice(i, 1); saveCatalog();
  res.json({ ok: true });
});

/* ---------- photo upload (product photos and category circle photos) ---------- */
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const makeUpload = (prefix, isValid) => multer({
  storage: multer.diskStorage({ destination: UPLOAD_DIR, filename: (req, file, cb) => cb(null, `${prefix}${req.params.slug}-${Date.now()}${EXT[file.mimetype]}`) }),
  limits: { fileSize: 6 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => (SLUG.test(req.params.slug) && isValid(req.params.slug) && EXT[file.mimetype]) ? cb(null, true) : cb(new Error('Please choose a JPG, PNG or WebP image (max 6 MB).'))
});
const removeUpload = url => { if (url && url.startsWith('/uploads/')) fs.unlink(path.join(UPLOAD_DIR, path.basename(url)), () => {}); };
const handleUpload = (uploader, getEntry) => (req, res) => {
  uploader.single('image')(req, res, err => {
    if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'That image is larger than 6 MB.' : err.message });
    if (!req.file) return res.status(400).json({ error: 'No image received.' });
    const entry = getEntry(req.params.slug);
    removeUpload(entry.image); entry.image = '/uploads/' + req.file.filename; saveCatalog();
    res.json({ ok: true, image: entry.image });
  });
};
const clearImage = (isValid, getEntry) => (req, res) => {
  const slug = req.params.slug; if (!SLUG.test(slug) || !isValid(slug)) return res.status(400).json({ error: 'Invalid item.' });
  const entry = getEntry(slug, false); if (entry) { removeUpload(entry.image); delete entry.image; saveCatalog(); }
  res.json({ ok: true });
};
const productEntry = (slug, create = true) => catalog.products[slug] || (create ? (catalog.products[slug] = {}) : null);
const categoryEntry = (slug, create = true) => catalog.categories[slug] || (create ? (catalog.categories[slug] = {}) : null);
app.post('/api/admin/products/:slug/image', requireAdmin, handleUpload(makeUpload('', knownSlug), productEntry));
app.delete('/api/admin/products/:slug/image', requireAdmin, clearImage(knownSlug, productEntry));
app.post('/api/admin/categories/:slug/image', requireAdmin, handleUpload(makeUpload('cat-', k => k in CAT_KEYS), categoryEntry));
app.delete('/api/admin/categories/:slug/image', requireAdmin, clearImage(k => k in CAT_KEYS, categoryEntry));

/* ---------- static ---------- */
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true }));
app.use(express.static(PUBLIC_DIR, { extensions: ['html'], maxAge: '1h' }));
app.use((req, res) => res.status(404).send('Not found'));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Something went wrong. Please try again.' }); });

app.listen(PORT, () => console.log(`Sri Shakthi Foods running on http://localhost:${PORT}  (admin: /admin)  data: ${DATA_DIR}`));
