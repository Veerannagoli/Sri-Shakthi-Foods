(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const CATS = CATEGORIES;
  let server = {};            // saved values from the server: slug -> {prices, image}
  let serverCats = {};        // category photos from the server: key -> {image}
  let draft = {};             // edited prices (strings): slug -> [a, b]
  let filter = 'all', query = '', cat = 'All';

  /* ---------- helpers ---------- */
  const fmt = v => v == null || v === '' ? '' : String(v);
  const saved = p => { const e = server[p.slug]; return [0, 1].map(i => fmt(e && e.prices ? e.prices[i] : null)); };
  const cur = p => draft[p.slug] || saved(p);
  const isDirty = p => { const a = cur(p), b = saved(p); return a[0] !== b[0] || a[1] !== b[1]; };
  const hasPrice = p => cur(p).some(v => v !== '');
  const hasPhoto = p => !!(server[p.slug] && server[p.slug].image) || p.hasPhoto;
  const abs = u => /^(https?:)?\//.test(u) ? u : '/' + u;
  const catSrc = c => abs((serverCats[categoryKey(c)] && serverCats[categoryKey(c)].image) || categoryDefaultImage(c));
  const imgSrc = p => (server[p.slug] && server[p.slug].image) ? abs(server[p.slug].image) : p.custom ? catSrc(p.category) : abs(p.image);
  const catLabel = c => c === 'All' ? 'All products' : (categoryLabels[c] || c);
  const syncCustom = c => { for (let i = products.length - 1; i >= 0; i--) if (products[i].custom) products.splice(i, 1); (c.custom || []).forEach(r => products.push(buildCustomProduct(r))); };
  const dirtyList = () => products.filter(isDirty);
  let toastT;
  function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.classList.toggle('bad', !!bad); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), bad ? 4500 : 2400); }
  async function api(path, opts = {}) {
    const res = await fetch(path, { credentials: 'same-origin', ...opts });
    let data = {}; try { data = await res.json(); } catch (e) {}
    if (res.status === 401 && !path.endsWith('/login')) { showLogin(); throw new Error('Your session ended. Please sign in again.'); }
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
  }

  /* ---------- login / session ---------- */
  function showLogin() { $('#app').hidden = true; $('#login').hidden = false; $('#pw').value = ''; setTimeout(() => $('#pw').focus(), 50); }
  async function showApp(defaultPw, persistent) {
    $('#login').hidden = true; $('#app').hidden = false; $('#pwWarn').hidden = !defaultPw; $('#storeWarn').hidden = persistent !== false;
    const c = await (await fetch('/api/catalog', { cache: 'no-store' })).json();
    server = c.products || {}; serverCats = c.categories || {}; syncCustom(c); const deleted = new Set(c.deleted || []); for (let i = products.length - 1; i >= 0; i--) if (deleted.has(products[i].slug)) products.splice(i, 1); Object.entries(c.details || {}).forEach(([slug, d]) => { const p = products.find(x => x.slug === slug); if (p) Object.assign(p, d); }); setUpdated(c.updatedAt); draft = {};
    buildControls(); render(); renderCats();
  }
  const setUpdated = t => $('#updated').textContent = t ? 'Last saved ' + new Date(t).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'No changes saved yet';
  $('#pwToggle').onclick = () => { const i = $('#pw'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; $('#pwToggle').textContent = show ? 'Hide' : 'Show'; };
  $('#loginForm').onsubmit = async e => {
    e.preventDefault(); const b = $('#loginBtn'), er = $('#loginError'); er.hidden = true; b.disabled = true; b.textContent = 'Signing in…';
    try { const r = await api('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: $('#pw').value }) }); await showApp(r.defaultPassword, r.persistent); }
    catch (err) { er.textContent = err.message; er.hidden = false; }
    b.disabled = false; b.textContent = 'Sign in';
  };
  $('#logout').onclick = async () => { if (dirtyList().length && !confirm('You have unsaved changes. Sign out anyway?')) return; await fetch('/api/admin/logout', { method: 'POST' }); showLogin(); };

  /* ---------- controls ---------- */
  function buildControls() {
    const opts = (all) => (all ? '<option value="All">All categories</option>' : '') + CATS.map(c => `<option>${esc(c)}</option>`).join('');
    $('#cat').innerHTML = opts(true); $('#bulkCat').innerHTML = opts(false); updateBulkLabels();
  }
  function updateBulkLabels() { const p = products.find(x => x.category === $('#bulkCat').value); $('#bulkL0').textContent = p ? 'Price for ' + p.sizes[0].label : 'First size'; $('#bulkL1').textContent = p ? 'Price for ' + p.sizes[1].label : 'Second size'; }
  $('#bulkCat').onchange = updateBulkLabels;
  $('#search').oninput = e => { query = e.target.value.trim().toLowerCase(); render(); };
  $('#cat').onchange = e => { cat = e.target.value; render(); };
  document.querySelector('.chips').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; filter = b.dataset.f; document.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); render(); };
  $('#bulkBtn').onclick = () => { const h = $('#bulk').hidden; $('#bulk').hidden = !h; $('#bulkBtn').setAttribute('aria-expanded', h); };
  $('#bulkApply').onclick = () => {
    const c = $('#bulkCat').value, v = [$('#bulk0').value.trim(), $('#bulk1').value.trim()], onlyEmpty = $('#bulkEmpty').checked;
    if (v.every(x => x === '')) return toast('Enter at least one price first.', true);
    if (v.some(x => x !== '' && !(Number(x) >= 0))) return toast('Prices must be numbers only.', true);
    let n = 0; products.filter(p => p.category === c && !(onlyEmpty && hasPrice(p))).forEach(p => { const a = [...cur(p)]; v.forEach((x, i) => { if (x !== '') a[i] = x; }); draft[p.slug] = a; n++; });
    render(); toast(n ? `Filled prices for ${n} products. Press Save changes to keep them.` : 'No products matched that choice.', !n);
  };

  /* ---------- list ---------- */
  function visible() {
    return products.filter(p => (cat === 'All' || p.category === cat)
      && (!query || (p.name + ' ' + (p.te || '')).toLowerCase().includes(query))
      && (filter === 'all' || (filter === 'noprice' && !hasPrice(p)) || (filter === 'nophoto' && !hasPhoto(p)) || (filter === 'dirty' && isDirty(p))));
  }
  const rowHtml = p => { const v = cur(p), id = String(p.id).padStart(3, '0'), custom = server[p.slug] && server[p.slug].image;
    return `<article class="row${isDirty(p) ? ' dirty' : ''}" data-slug="${p.slug}">
      <div class="photo"><img src="${esc(imgSrc(p))}" alt="" loading="lazy" data-slug="${p.slug}"><label class="chg">${hasPhoto(p) ? 'Change photo' : 'Add photo'}<input type="file" accept="image/jpeg,image/png,image/webp"></label>${custom ? '<button class="link reset" type="button">Use original photo</button>' : ''}</div>
      <div class="name"><b>${esc(p.name)}${p.custom ? '<span class="mine">Added by you</span>' : ''}</b>${p.te ? `<span class="te" lang="te">${esc(p.te)}</span>` : ''}<small>${esc(p.category)} · SF-${id}</small><div class="acts"><button class="link edit" type="button">Edit details</button><button class="link del" type="button">Delete</button></div></div>
      ${[0, 1].map(i => `<div class="price"><label>${esc(p.sizes[i].label)}<span class="money"><i>₹</i><input inputmode="decimal" data-i="${i}" value="${esc(v[i])}" placeholder="Not set" aria-label="Price for ${esc(p.name)}, ${esc(p.sizes[i].label)}"></span></label></div>`).join('')}
      <div class="state">${stateTag(p)}</div></article>`; };
  const stateTag = p => isDirty(p) ? '<span class="tag dirty">Unsaved</span>' : hasPrice(p) ? '<span class="tag ok">Saved</span>' : '<span class="tag none">No price</span>';
  function render() {
    const list = visible();
    $('#list').innerHTML = list.map(rowHtml).join(''); $('#empty').hidden = list.length > 0;
    $('#count').textContent = `Showing ${list.length} of ${products.length} products`;
    document.querySelectorAll('.photo img').forEach(im => im.onerror = () => { im.onerror = null; im.src = products.find(p => p.slug === im.dataset.slug).fallback; });
    refreshMeta();
  }
  function refreshMeta() {
    const priced = products.filter(hasPrice).length, own = products.filter(p => server[p.slug] && server[p.slug].image).length, mine = products.filter(p => p.custom).length;
    $('#stats').innerHTML = `<div><dt>Products</dt><dd>${products.length}</dd></div><div><dt>With a price</dt><dd>${priced}</dd></div><div class="need"><dt>Still need a price</dt><dd>${products.length - priced}</dd></div><div><dt>Your own photos</dt><dd>${own}</dd></div>`;
    $('#stats').firstChild.querySelector('dt').textContent = mine ? `Products (${mine} added by you)` : 'Products';
    const n = dirtyList().length; $('#savebar').hidden = !n; $('#saveMsg').textContent = n === 1 ? '1 unsaved change' : `${n} unsaved changes`;
  }

  /* typing in a price box */
  $('#list').addEventListener('input', e => {
    const inp = e.target.closest('input[data-i]'); if (!inp) return;
    const row = inp.closest('.row'), p = products.find(x => x.slug === row.dataset.slug), a = [...cur(p)];
    a[Number(inp.dataset.i)] = inp.value.trim(); draft[p.slug] = a;
    inp.style.borderColor = inp.value.trim() !== '' && !(Number(inp.value) >= 0) ? 'var(--red)' : '';
    row.classList.toggle('dirty', isDirty(p)); row.querySelector('.state').innerHTML = stateTag(p); refreshMeta();
  });
  $('#list').addEventListener('keydown', e => { // Enter moves to the same box in the next row
    if (e.key !== 'Enter' || !e.target.matches('input[data-i]')) return; e.preventDefault();
    const next = e.target.closest('.row').nextElementSibling; if (next) { const n = next.querySelector(`input[data-i="${e.target.dataset.i}"]`); n.focus(); n.select(); }
  });

  /* photos */
  async function shrink(file, square) { // phone photos are huge: resize to max 1400px JPEG before upload (square = centre-crop to a square of that size)
    try {
      const bmp = await createImageBitmap(file), c = document.createElement('canvas'), ctx = c.getContext('2d');
      if (square) { const side = Math.min(bmp.width, bmp.height), out = Math.min(square, side); c.width = c.height = out; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, out, out); ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, out, out); }
      else { const s = Math.min(1, 1400 / Math.max(bmp.width, bmp.height)); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height); }
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)); return blob && (square || blob.size < file.size) ? blob : file;
    } catch (e) { return file; }
  }
  $('#list').addEventListener('change', async e => {
    const f = e.target; if (!f.matches('.photo input[type=file]') || !f.files[0]) return;
    const file = f.files[0], row = f.closest('.row'), slug = row.dataset.slug, box = row.querySelector('.photo');
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { f.value = ''; return toast('Please choose a JPG, PNG or WebP photo.', true); }
    box.classList.add('busy');
    try {
      const blob = await shrink(file), fd = new FormData(); fd.append('image', blob, 'photo.jpg');
      const r = await api(`/api/admin/products/${slug}/image`, { method: 'POST', body: fd });
      (server[slug] = server[slug] || {}).image = r.image;
      const p = products.find(x => x.slug === slug); row.querySelector('.photo').outerHTML = rowHtml(p).match(/<div class="photo">[\s\S]*?<\/div>(?=\s*<div class="name">)/)[0];
      row.querySelector('.photo img').onerror = null; refreshMeta(); toast('Photo updated. It is live on the shop now.');
    } catch (err) { toast(err.message, true); box.classList.remove('busy'); }
    f.value = '';
  });
  $('#list').addEventListener('click', async e => {
    const b = e.target.closest('.reset'); if (!b) return; const row = b.closest('.row'), slug = row.dataset.slug;
    if (!confirm('Go back to the original photo for this product?')) return;
    try { await api(`/api/admin/products/${slug}/image`, { method: 'DELETE' }); delete server[slug].image; const p = products.find(x => x.slug === slug);
      row.querySelector('.photo').outerHTML = rowHtml(p).match(/<div class="photo">[\s\S]*?<\/div>(?=\s*<div class="name">)/)[0]; refreshMeta(); toast('Original photo restored.'); }
    catch (err) { toast(err.message, true); }
  });

  /* ---------- add / edit / delete a product ---------- */
  const pm = $('#pModal'); let editing = null;
  const pCatChange = () => { const sz = (products.find(x => x.category === $('#pCat').value) || products[0]).sizes; $('#pL0').textContent = 'Price for ' + sz[0].label; $('#pL1').textContent = 'Price for ' + sz[1].label; };
  function openProductForm(p) {
    editing = p || null; $('#pForm').reset(); $('#pError').hidden = true;
    $('#pCat').innerHTML = CATS.map(c => `<option value="${esc(c)}">${esc(categoryLabels[c] || c)}</option>`).join('');
    $('#pTitle').textContent = p ? 'Edit product' : 'Add a product'; $('#pSubmit').textContent = p ? 'Save details' : 'Add product';
    $('#pPrices').hidden = $('#pPhotoWrap').hidden = !!p; $('#pCat').disabled = !!p;
    if (p) { $('#pCat').value = p.category; $('#pName').value = p.name; $('#pTe').value = p.te || ''; $('#pDesc').value = p.description || ''; }
    else if (cat !== 'All') $('#pCat').value = cat;
    pCatChange(); pm.hidden = false; document.body.style.overflow = 'hidden'; setTimeout(() => $('#pName').focus(), 30);
  }
  const closeProductForm = () => { pm.hidden = true; document.body.style.overflow = ''; };
  $('#addBtn').onclick = () => openProductForm();
  $('#pCat').onchange = pCatChange; $('#pClose').onclick = $('#pCancel').onclick = closeProductForm;
  pm.addEventListener('mousedown', e => { if (e.target === pm) closeProductForm(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !pm.hidden) closeProductForm(); });
  $('#pForm').onsubmit = async e => {
    e.preventDefault(); const er = $('#pError'), btn = $('#pSubmit'); er.hidden = true;
    const body = { category: $('#pCat').value, name: $('#pName').value.trim(), te: $('#pTe').value.trim(), description: $('#pDesc').value.trim() };
    const file = $('#pPhoto').files[0];
    if (!editing) {
      const pr = [$('#pP0').value.trim(), $('#pP1').value.trim()];
      if (pr.some(v => v !== '' && !(Number(v) >= 0))) { er.textContent = 'Prices must be numbers only.'; er.hidden = false; return; }
      body.prices = pr.map(v => v === '' ? null : Number(v));
      if (file && !/^image\/(jpeg|png|webp)$/.test(file.type)) { er.textContent = 'Please choose a JPG, PNG or WebP photo.'; er.hidden = false; return; }
    }
    btn.disabled = true; btn.textContent = 'Saving…';
    try {
      const json = { 'Content-Type': 'application/json' };
      if (editing) {
        const endpoint = editing.custom ? '/api/admin/custom/' + editing.slug : '/api/admin/product-details/' + editing.slug;
        const r = await api(endpoint, { method: 'PATCH', headers: json, body: JSON.stringify(body) });
        if (editing.custom) Object.assign(editing, buildCustomProduct(r.product), { id: editing.id }); else Object.assign(editing, r.details);
        setUpdated(r.updatedAt); closeProductForm(); render(); toast('Details saved. The shop is updated.');
      } else {
        const r = await api('/api/admin/custom', { method: 'POST', headers: json, body: JSON.stringify(body) });
        const np = buildCustomProduct(r.product); products.push(np); server[np.slug] = { prices: r.prices || undefined }; setUpdated(r.updatedAt);
        let note = 'Product added. It is live on the shop now.';
        if (file) { try { const blob = await shrink(file), fd = new FormData(); fd.append('image', blob, 'photo.jpg'); const u = await api(`/api/admin/products/${np.slug}/image`, { method: 'POST', body: fd }); server[np.slug].image = u.image; } catch (err) { note = 'Product added, but the photo could not be uploaded: ' + err.message; } }
        closeProductForm(); filter = 'all'; cat = 'All'; $('#cat').value = 'All'; document.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x.dataset.f === 'all'));
        query = np.name.toLowerCase(); $('#search').value = np.name; render(); renderCats();
        const row = document.querySelector(`.row[data-slug="${np.slug}"]`); if (row) { row.classList.add('flash'); row.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        toast(note, note.startsWith('Product added,'));
      }
    } catch (err) { er.textContent = err.message; er.hidden = false; }
    btn.disabled = false; btn.textContent = editing ? 'Save details' : 'Add product';
  };
  $('#list').addEventListener('click', async e => {
    const row = e.target.closest('.row'); if (!row) return; const p = products.find(x => x.slug === row.dataset.slug);
    if (e.target.closest('.edit')) return openProductForm(p);
    if (!e.target.closest('.del')) return;
    if (!confirm(`Delete “${p.name}” from the shop? Its saved photo, prices and custom details will be removed too. This cannot be undone.`)) return;
    try { await api('/api/admin/products/' + p.slug, { method: 'DELETE' }); products.splice(products.indexOf(p), 1); delete server[p.slug]; delete draft[p.slug]; render(); renderCats(); toast('Product deleted from the shop.'); }
    catch (err) { toast(err.message, true); }
  });

  /* ---------- category photos ---------- */
  const catStatus = k => serverCats[k] && serverCats[k].image ? '<span class="tag mine2">Your photo</span>' : placeholderCategoryKeys.includes(k) ? '<span class="tag warn2">Needs a real photo</span>' : '<span class="tag ok">Original photo</span>';
  function renderCats() {
    const count = c => c === 'All' ? products.length : products.filter(p => p.category === c).length;
    $('#catGrid').innerHTML = ['All', ...CATS].map(c => { const k = categoryKey(c), mine = serverCats[k] && serverCats[k].image;
      return `<div class="cat-card" data-key="${k}"><div class="circle"><img src="${esc(catSrc(c))}" alt="" loading="lazy"></div><b>${esc(catLabel(c))}</b><small>${count(c)} items</small>${catStatus(k)}<label class="chg2">${mine ? 'Change photo' : 'Upload photo'}<input type="file" accept="image/jpeg,image/png,image/webp"></label>${mine ? '<button class="link reset" type="button">Use original photo</button>' : ''}</div>`; }).join('');
  }
  $('#catGrid').addEventListener('change', async e => {
    const f = e.target; if (!f.matches('input[type=file]') || !f.files[0]) return;
    const file = f.files[0], card = f.closest('.cat-card'), key = card.dataset.key;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { f.value = ''; return toast('Please choose a JPG, PNG or WebP photo.', true); }
    card.classList.add('busy');
    try { const blob = await shrink(file, 700), fd = new FormData(); fd.append('image', blob, 'photo.jpg');
      const r = await api(`/api/admin/categories/${key}/image`, { method: 'POST', body: fd }); (serverCats[key] = serverCats[key] || {}).image = r.image; renderCats(); render(); toast('Category photo updated. It is live on the shop now.'); }
    catch (err) { toast(err.message, true); card.classList.remove('busy'); }
    f.value = '';
  });
  $('#catGrid').addEventListener('click', async e => {
    const b = e.target.closest('.reset'); if (!b) return; const key = b.closest('.cat-card').dataset.key;
    if (!confirm('Go back to the original photo for this category?')) return;
    try { await api(`/api/admin/categories/${key}/image`, { method: 'DELETE' }); delete serverCats[key].image; renderCats(); render(); toast('Original photo restored.'); }
    catch (err) { toast(err.message, true); }
  });

  /* tabs */
  document.querySelector('.tabs').onclick = e => { const t = e.target.closest('.tab'); if (!t) return;
    document.querySelectorAll('.tab').forEach(x => { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t); });
    $('#viewProducts').hidden = t.dataset.view !== 'products'; $('#viewCategories').hidden = t.dataset.view !== 'categories'; $('#savebar').style.display = t.dataset.view === 'products' ? '' : 'none'; };

  /* save / discard */
  async function save() {
    const items = {}; const bad = [];
    dirtyList().forEach(p => { const a = cur(p); if (a.some(v => v !== '' && !(Number(v) >= 0))) bad.push(p.name); items[p.slug] = { prices: a.map(v => v === '' ? null : Number(v)) }; });
    if (bad.length) return toast('Please fix the price for ' + bad[0] + (bad.length > 1 ? ` and ${bad.length - 1} more` : '') + '. Numbers only.', true);
    if (!Object.keys(items).length) return;
    const btn = $('#save'); btn.disabled = true; btn.textContent = 'Saving…';
    try {
      const r = await api('/api/admin/products', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) });
      Object.entries(items).forEach(([slug, v]) => { (server[slug] = server[slug] || {}).prices = v.prices; delete draft[slug]; });
      setUpdated(r.updatedAt); render(); toast(`Saved ${r.saved} product${r.saved > 1 ? 's' : ''}. The shop is updated.`);
    } catch (err) { toast(err.message, true); }
    btn.disabled = false; btn.textContent = 'Save changes';
  }
  $('#save').onclick = save;
  $('#discard').onclick = () => { if (confirm('Discard all unsaved price changes?')) { draft = {}; render(); } };
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !$('#app').hidden) { e.preventDefault(); save(); } });
  addEventListener('beforeunload', e => { if (dirtyList().length) { e.preventDefault(); e.returnValue = ''; } });

  /* start */
  fetch('/api/admin/session', { credentials: 'same-origin' }).then(r => r.json()).then(s => s.loggedIn ? showApp(s.defaultPassword, s.persistent) : showLogin()).catch(showLogin);
})();
