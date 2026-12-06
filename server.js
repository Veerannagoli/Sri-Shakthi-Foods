'use strict';
/* Sri Shakthi Foods — storefront + admin API.
   Env: ADMIN_PASSWORD, SESSION_SECRET, PORT
   Permanent storage: SUPABASE_URL, SUPABASE_SERVICE_KEY, SUPABASE_BUCKET
   Or a Render Disk: DATA_DIR (e.g. /var/data)
*/
const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PORT = process.env.PORT || 3000;
const LOCAL_DATA = path.join(__dirname, 'data');
let DATA_DIR = path.resolve(process.env.DATA_DIR || LOCAL_DATA);

try {
  fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });
  fs.accessSync(DATA_DIR, fs.constants.W_OK);
} catch (e) {
  console.warn(`WARNING: cannot write to DATA_DIR "${DATA_DIR}" (${e.code}). Using ${LOCAL_DATA} instead.`);
  DATA_DIR = LOCAL_DATA;
}

const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const CATALOG_FILE = path.join(DATA_DIR, 'catalog.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

const DEFAULT_PASSWORD = 'admin123';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD;
const SECRET = process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update('ssf|' + ADMIN_PASSWORD).digest('hex');

const SESSION_MS = 12 * 60 * 60 * 1000;
const usingDefaultPassword = !process.env.ADMIN_PASSWORD;

if (usingDefaultPassword) {
  console.warn('WARNING: ADMIN_PASSWORD is not set. Set ADMIN_PASSWORD before going live.');
}

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/* ---------- STORAGE: SUPABASE OR LOCAL DISK ---------- */

const clean = v => String(v || '').trim().replace(/^["'\s]+|["'\s]+$/g, '');

let SB_URL = clean(process.env.SUPABASE_URL);

if (SB_URL) {
  try {
    SB_URL = new URL(
      /^https?:\/\//i.test(SB_URL) ? SB_URL : 'https://' + SB_URL
    ).origin;
  } catch (e) {
    console.error('SUPABASE_URL is not a valid web address:', JSON.stringify(SB_URL));
  }
}

const SB_KEY = clean(process.env.SUPABASE_SERVICE_KEY);
const SB_BUCKET = process.env.SUPABASE_BUCKET || 'shop-data';

const REMOTE = !!(SB_URL && SB_KEY);
const PERSISTENT = REMOTE || DATA_DIR !== LOCAL_DATA;

// Supports old JWT service_role keys and new sb_secret_ keys.
const sbHeaders = extra => ({
  ...(SB_KEY.startsWith('sb_')
    ? {}
    : { Authorization: `Bearer ${SB_KEY}` }),
  apikey: SB_KEY,
  ...extra
});

const sbObj = p => `${SB_URL}/storage/v1/object/${SB_BUCKET}/${p}`;
const sbPublicBase = `${SB_URL}/storage/v1/object/public/${SB_BUCKET}/`;

const sbFail = async (what, r) =>
  new Error(`Supabase ${what} failed (${r.status}): ${(await r.text()).slice(0, 200)}`);

const store = REMOTE ? {

  async init() {
    const b = await fetch(
      `${SB_URL}/storage/v1/bucket/${SB_BUCKET}`,
      { headers: sbHeaders() }
    );

    if (b.status === 404 || b.status === 400) {
      const c = await fetch(`${SB_URL}/storage/v1/bucket`, {
        method: 'POST',
        headers: sbHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          id: SB_BUCKET,
          name: SB_BUCKET,
          public: true
        })
      });

      if (!c.ok && c.status !== 409) {
        throw await sbFail('bucket creation', c);
      }
    } else if (!b.ok) {
      throw await sbFail('bucket check', b);
    }
  },

  async load() {
    const r = await fetch(
      sbObj('catalog.json') + '?t=' + Date.now(),
      { headers: sbHeaders(), cache: 'no-store' }
    );

    if (r.ok) return JSON.parse(await r.text());

    const t = await r.text();

    if (r.status === 404 || (r.status === 400 && /not.?found/i.test(t))) {
      return null;
    }

    throw new Error(`Supabase load failed (${r.status}): ${t.slice(0, 200)}`);
  },

  async save(json) {
    const r = await fetch(sbObj('catalog.json'), {
      method: 'POST',
      headers: sbHeaders({
        'Content-Type': 'application/json',
        'x-upsert': 'true'
      }),
      body: json
    });

    if (!r.ok) throw await sbFail('save', r);
  },

  async putImage(name, buf, type) {
    const r = await fetch(sbObj('uploads/' + name), {
      method: 'POST',
      headers: sbHeaders({
        'Content-Type': type,
        'x-upsert': 'true'
      }),
      body: buf
    });

    if (!r.ok) throw await sbFail('upload', r);

    return sbPublicBase + 'uploads/' + name;
  },

  async delImage(url) {
    if (!url || !url.startsWith(sbPublicBase)) return;

    const r = await fetch(
      sbObj(url.slice(sbPublicBase.length)),
      { method: 'DELETE', headers: sbHeaders() }
    );

    if (!r.ok && r.status !== 404) {
      throw await sbFail('delete', r);
    }
  },

  async ping() {
    await fetch(
      sbObj('catalog.json') + '?t=' + Date.now(),
      { headers: sbHeaders({ Range: 'bytes=0-0' }) }
    );
  }

} : {

  async init() {},

  async load() {
    try {
      return JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
    } catch (e) {
      return null;
    }
  },

  async save(json) {
    const tmp = CATALOG_FILE + '.tmp';
    fs.writeFileSync(tmp, json);
    fs.renameSync(tmp, CATALOG_FILE);
  },

  async putImage(name, buf) {
    fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
    return '/uploads/' + name;
  },

  async delImage(url) {
    if (url && url.startsWith('/uploads/')) {
      fs.unlink(path.join(UPLOAD_DIR, path.basename(url)), () => {});
    }
  },

  async ping() {}
};

if (REMOTE) {
  console.log(
    'Supabase host:',
    new URL(SB_URL).host,
    '| key type:',
    SB_KEY.startsWith('sb_secret_')
      ? 'sb_secret'
      : SB_KEY.startsWith('eyJ')
        ? 'service_role (JWT)'
        : 'UNKNOWN - check the key'
  );
}

console.log(
  REMOTE
    ? `Storage: Supabase bucket "${SB_BUCKET}" (permanent)`
    : PERSISTENT
      ? `Storage: disk ${DATA_DIR}`
      : 'WARNING: Storage is temporary (no Supabase / Disk).'
);

/* ---------- CATALOG STORE ---------- */

let catalog = {
  products: {},
  custom: [],
  categories: {},
  nextId: 0,
  updatedAt: null
};

function hydrate(data) {
  catalog = { ...catalog, ...(data || {}) };
  catalog.products = catalog.products || {};
  catalog.custom = catalog.custom || [];
  catalog.categories = catalog.categories || {};
}

/* Built-in products */

const seed = vm.runInNewContext(
  fs.readFileSync(path.join(PUBLIC_DIR, 'js', 'products.js'), 'utf8') +
  ';({ productSeed, slugify })',
  {}
);

const slugify = seed.slugify;

const CATEGORIES = [
  ...new Set(seed.productSeed.map(p => p[0]))
];

const BUILTIN = new Set(
  seed.productSeed.map(p => slugify(p[1]))
);

const CAT_KEYS = Object.fromEntries([
  ['all', 'All'],
  ...CATEGORIES.map(c => [slugify(c), c])
]);

const BUILTIN_COUNT = seed.productSeed.length;

catalog.nextId = Math.max(
  catalog.nextId || 0,
  BUILTIN_COUNT,
  ...catalog.custom.map(c => c.id || 0)
);

const knownSlug = slug =>
  BUILTIN.has(slug) || catalog.custom.some(c => c.slug === slug);

let pending = Promise.resolve();

function saveCatalog() {
  catalog.updatedAt = new Date().toISOString();

  const json = JSON.stringify(catalog, null, 2);

  pending = pending.catch(() => {}).then(() => store.save(json));

  pending.catch(e => console.error('SAVE FAILED:', e.message));
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const cleanPrice = v => {
  if (v === null || v === '' || v === undefined) return null;

  const n = Number(v);

  return Number.isFinite(n) && n >= 0 && n <= 1000000
    ? Math.round(n * 100) / 100
    : undefined;
};

/* ---------- SESSION AUTHENTICATION ---------- */

const sign = s =>
  crypto.createHmac('sha256', SECRET).update(s).digest('base64url');

const makeToken = () => {
  const exp = String(Date.now() + SESSION_MS);
  return exp + '.' + sign(exp);
};

function validToken(t) {
  if (!t) return false;

  const [exp, sig] = t.split('.');

  if (!exp || !sig || Number(exp) < Date.now()) return false;

  const a = Buffer.from(sig);
  const b = Buffer.from(sign(exp));

  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const getCookie = (req, name) =>
  (req.headers.cookie || '')
    .split(/;\s*/)
    .map(c => c.split('='))
    .find(c => c[0] === name)?.[1];

const requireAdmin = (req, res, next) =>
  validToken(getCookie(req, 'ssf_admin'))
    ? next()
    : res.status(401).json({ error: 'Please log in again.' });

const safeEqual = (a, b) => {
  const x = crypto.createHash('sha256').update(a).digest();
  const y = crypto.createHash('sha256').update(b).digest();

  return crypto.timingSafeEqual(x, y);
};

/* ---------- LOGIN THROTTLE ---------- */

const attempts = new Map();

function throttled(ip) {
  const r = attempts.get(ip);
  return r && r.n >= 8 && Date.now() - r.t < 15 * 60 * 1000;
}

function noteFail(ip) {
  const r = attempts.get(ip);

  if (!r || Date.now() - r.t > 15 * 60 * 1000) {
    attempts.set(ip, { n: 1, t: Date.now() });
  } else {
    r.n++;
  }
}

/* ---------- EXPRESS APP ---------- */

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Frame-Options': 'SAMEORIGIN'
  });

  next();
});

app.use(express.json({ limit: '200kb' }));

/* Admin writes answer only after data is safely stored */

app.use('/api/admin', (req, res, next) => {
  if (req.method === 'GET') return next();

  const send = res.json.bind(res);

  res.json = body => {
    const p = pending;

    p.then(
      () => send(body),
      () => {
        res.status(502);
        send({
          error: 'Could not save to storage. Please try again in a moment.'
        });
      }
    );

    return res;
  };

  next();
});

app.get('/healthz', (req, res) => {
  res.json({
    ok: true,
    storage: REMOTE ? 'supabase' : PERSISTENT ? 'disk' : 'temporary'
  });
});

/* ---------- PUBLIC API ---------- */

app.get('/api/catalog', (req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.json(catalog);
});

/* ---------- ADMIN API ---------- */

app.get('/api/admin/session', (req, res) => {
  res.json({
    loggedIn: validToken(getCookie(req, 'ssf_admin')),
    defaultPassword: usingDefaultPassword,
    persistent: PERSISTENT
  });
});

app.post('/api/admin/login', (req, res) => {
  const ip = req.ip;

  if (throttled(ip)) {
    return res.status(429).json({
      error: 'Too many attempts. Please wait 15 minutes and try again.'
    });
  }

  const pw = String((req.body && req.body.password) || '');

  if (!safeEqual(pw, ADMIN_PASSWORD)) {
    noteFail(ip);
    return res.status(401).json({
      error: 'That password is not correct.'
    });
  }

  attempts.delete(ip);

  const secure = req.secure ? '; Secure' : '';

  res.set(
    'Set-Cookie',
    `ssf_admin=${makeToken()}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${SESSION_MS / 1000}${secure}`
  );

  res.json({
    ok: true,
    defaultPassword: usingDefaultPassword,
    persistent: PERSISTENT
  });
});

app.post('/api/admin/logout', (req, res) => {
  res.set(
    'Set-Cookie',
    'ssf_admin=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0'
  );

  res.json({ ok: true });
});

/* ---------- UPDATE PRODUCT PRICES ---------- */

app.put('/api/admin/products', requireAdmin, (req, res) => {
  const items = req.body && req.body.items;

  if (!items || typeof items !== 'object') {
    return res.status(400).json({ error: 'Nothing to save.' });
  }

  const staged = {};

  for (const [slug, v] of Object.entries(items)) {
    if (!SLUG.test(slug) || !knownSlug(slug)) {
      return res.status(400).json({ error: 'Invalid product: ' + slug });
    }

    if (!v || !Array.isArray(v.prices) || v.prices.length > 4) {
      return res.status(400).json({ error: 'Invalid prices for ' + slug });
    }

    const prices = v.prices.map(cleanPrice);

    if (prices.some(p => p === undefined)) {
      return res.status(400).json({
        error: 'Please enter a valid price for ' + slug + ' (numbers only).'
      });
    }

    staged[slug] = prices;
  }

  for (const [slug, prices] of Object.entries(staged)) {
    catalog.products[slug] = {
      ...(catalog.products[slug] || {}),
      prices
    };
  }

  saveCatalog();

  res.json({
    ok: true,
    saved: Object.keys(staged).length,
    updatedAt: catalog.updatedAt
  });
});

/* ---------- ADD / EDIT / DELETE CUSTOM PRODUCTS ---------- */

const text = (v, max) =>
  String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

function readProductBody(body, partial) {
  const out = {};
  const b = body || {};

  if (!partial || 'category' in b) {
    out.category = String(b.category || '');

    if (!CATEGORIES.includes(out.category)) {
      return { error: 'Please choose a category.' };
    }
  }

  if (!partial || 'name' in b) {
    out.name = text(b.name, 80);

    if (out.name.length < 2) {
      return { error: 'Please type the product name.' };
    }
  }

  if ('te' in b) out.te = text(b.te, 80);
  if ('description' in b) out.description = text(b.description, 300);

  if ('prices' in b) {
    if (!Array.isArray(b.prices) || b.prices.length > 4) {
      return { error: 'Invalid prices.' };
    }

    out.prices = b.prices.map(cleanPrice);

    if (out.prices.some(p => p === undefined)) {
      return { error: 'Please enter prices as numbers only.' };
    }
  }

  return { value: out };
}

function uniqueSlug(name) {
  const base =
    (slugify(name) || 'product').slice(0, 60).replace(/-+$/, '') || 'product';

  let slug = base;
  let n = 2;

  while (knownSlug(slug)) {
    slug = base + '-' + n++;
  }

  return slug;
}

/* Add product */

app.post('/api/admin/custom', requireAdmin, (req, res) => {
  const { value, error } = readProductBody(req.body, false);

  if (error) return res.status(400).json({ error });

  if (catalog.custom.length >= 500) {
    return res.status(400).json({
      error: 'You have reached the limit of 500 added products.'
    });
  }

  if (
    catalog.custom.some(
      c => c.name.toLowerCase() === value.name.toLowerCase() &&
        c.category === value.category
    ) ||
    seed.productSeed.some(
      p => p[0] === value.category &&
        p[1].toLowerCase() === value.name.toLowerCase()
    )
  ) {
    return res.status(400).json({
      error: `“${value.name}” already exists in ${value.category}.`
    });
  }

  const rec = {
    id: ++catalog.nextId,
    slug: uniqueSlug(value.name),
    category: value.category,
    name: value.name,
    te: value.te || '',
    description: value.description || '',
    createdAt: new Date().toISOString()
  };

  catalog.custom.push(rec);

  if (value.prices) {
    catalog.products[rec.slug] = {
      ...(catalog.products[rec.slug] || {}),
      prices: value.prices
    };
  }

  saveCatalog();

  res.json({
    ok: true,
    product: rec,
    prices: value.prices || null,
    updatedAt: catalog.updatedAt
  });
});

/* Edit custom product */

app.patch('/api/admin/custom/:slug', requireAdmin, (req, res) => {
  const rec = catalog.custom.find(c => c.slug === req.params.slug);

  if (!rec) {
    return res.status(404).json({ error: 'That product was not found.' });
  }

  const { value, error } = readProductBody(req.body, true);

  if (error) return res.status(400).json({ error });

  const { prices, ...fields } = value;

  Object.assign(rec, fields);

  if (prices) {
    catalog.products[rec.slug] = {
      ...(catalog.products[rec.slug] || {}),
      prices
    };
  }

  saveCatalog();

  res.json({
    ok: true,
    product: rec,
    updatedAt: catalog.updatedAt
  });
});

/* Delete custom product */

app.delete('/api/admin/custom/:slug', requireAdmin, (req, res) => {
  const i = catalog.custom.findIndex(c => c.slug === req.params.slug);

  if (i < 0) {
    return res.status(404).json({ error: 'That product was not found.' });
  }

  const slug = catalog.custom[i].slug;

  removeUpload(catalog.products[slug] && catalog.products[slug].image);

  delete catalog.products[slug];
  catalog.custom.splice(i, 1);

  saveCatalog();

  res.json({ ok: true });
});

/* ---------- PHOTO UPLOAD ---------- */

const EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

const makeUpload = isValid => multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 6 * 1024 * 1024,
    files: 1
  },
  fileFilter: (req, file, cb) =>
    (SLUG.test(req.params.slug) &&
      isValid(req.params.slug) &&
      EXT[file.mimetype])
      ? cb(null, true)
      : cb(new Error('Please choose a JPG, PNG or WebP image (max 6 MB).'))
});

const removeUpload = url => {
  store.delImage(url).catch(e =>
    console.error('Could not delete old image:', e.message)
  );
};

const handleUpload = (prefix, uploader, getEntry) => (req, res) => {
  uploader.single('image')(req, res, async err => {
    if (err) {
      return res.status(400).json({
        error: err.code === 'LIMIT_FILE_SIZE'
          ? 'That image is larger than 6 MB.'
          : err.message
      });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No image received.' });
    }

    let url;

    try {
      url = await store.putImage(
        `${prefix}${req.params.slug}-${Date.now()}${EXT[req.file.mimetype]}`,
        req.file.buffer,
        req.file.mimetype
      );
    } catch (e) {
      console.error(e.message);

      return res.status(502).json({
        error: 'Could not store the photo. Please try again in a moment.'
      });
    }

    const entry = getEntry(req.params.slug);

    removeUpload(entry.image);
    entry.image = url;

    saveCatalog();

    res.json({ ok: true, image: entry.image });
  });
};

const clearImage = (isValid, getEntry) => (req, res) => {
  const slug = req.params.slug;

  if (!SLUG.test(slug) || !isValid(slug)) {
    return res.status(400).json({ error: 'Invalid item.' });
  }

  const entry = getEntry(slug, false);

  if (entry) {
    removeUpload(entry.image);
    delete entry.image;
    saveCatalog();
  }

  res.json({ ok: true });
};

const productEntry = (slug, create = true) =>
  catalog.products[slug] ||
  (create ? (catalog.products[slug] = {}) : null);

const categoryEntry = (slug, create = true) =>
  catalog.categories[slug] ||
  (create ? (catalog.categories[slug] = {}) : null);

app.post(
  '/api/admin/products/:slug/image',
  requireAdmin,
  handleUpload('', makeUpload(knownSlug), productEntry)
);

app.delete(
  '/api/admin/products/:slug/image',
  requireAdmin,
  clearImage(knownSlug, productEntry)
);

app.post(
  '/api/admin/categories/:slug/image',
  requireAdmin,
  handleUpload('cat-', makeUpload(k => k in CAT_KEYS), categoryEntry)
);

app.delete(
  '/api/admin/categories/:slug/image',
  requireAdmin,
  clearImage(k => k in CAT_KEYS, categoryEntry)
);

/* ---------- STATIC FILES ---------- */

app.use(
  '/uploads',
  express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true })
);

app.use(
  express.static(PUBLIC_DIR, { extensions: ['html'], maxAge: '1h' })
);

app.use((req, res) => res.status(404).send('Not found'));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

/* ---------- START SERVER AFTER LOADING SAVED DATA ---------- */

(async () => {
  for (let i = 1; ; i++) {
    try {
      await store.init();
      hydrate(await store.load());
      break;
    } catch (e) {
      console.error(
        `Could not load saved data (try ${i}/6): ${e.message}${e.cause ? ' | reason: ' + (e.cause.code || '') + ' ' + (e.cause.message || e.cause) : ''}`
      );

      if (i >= 6) {
        console.error('Giving up. Check SUPABASE_URL / SUPABASE_SERVICE_KEY.');
        process.exit(1);
      }

      await new Promise(r => setTimeout(r, 4000));
    }
  }

  catalog.nextId = Math.max(
    catalog.nextId || 0,
    BUILTIN_COUNT,
    ...catalog.custom.map(c => c.id || 0)
  );

  // Light activity so the free Supabase project is not paused.
  if (REMOTE) {
    setInterval(
      () => store.ping().catch(() => {}),
      12 * 60 * 60 * 1000
    ).unref();
  }

  app.listen(PORT, () =>
    console.log(
      `Sri Shakthi Foods running on http://localhost:${PORT} (admin: /admin)`
    )
  );
})();