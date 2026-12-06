(async () => {
  const cfg = window.SRI_SHAKTHI_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const money = n => `${cfg.currencySymbol || '₹'}${Number(n).toLocaleString('en-IN')}`;
  const priceText = v => v == null ? 'Price on WhatsApp' : money(v);
  const pv = x => x.price == null ? 1e12 : x.price;
  // Admin changes (prices + images) come from the server; the site still works as a static page if it is unreachable.
  try {
    const r = await fetch('/api/catalog', {cache:'no-store', signal: AbortSignal.timeout(4000)});
    const c = r.ok ? await r.json() : {}, m = c.products || {}, ci = c.categories || {}, details = c.details || {};
    // products added from the admin panel
    (c.custom || []).forEach(rec => { if (!products.some(p => p.slug === rec.slug)) products.push(buildCustomProduct(rec)); });
    // products removed from the admin panel (built-in products are hidden persistently)
    const deleted = new Set(c.deleted || []);
    for (let i = products.length - 1; i >= 0; i--) if (deleted.has(products[i].slug)) products.splice(i, 1);
    // category photos changed from the admin panel
    const catImg = cat => (ci[categoryKey(cat)] && ci[categoryKey(cat)].image) || categoryDefaultImage(cat);
    document.querySelectorAll('.cat-item').forEach(b => { const im = b.querySelector('img'); if (im) im.src = catImg(b.dataset.category); });
    products.filter(p => p.custom).forEach(p => { p.image = p.fallback = catImg(p.category); });
    products.forEach(p => { const d = details[p.slug]; if (d) { if (d.name) p.name = d.name; if (d.te !== undefined) p.te = d.te; if (d.description !== undefined) p.description = d.description; } const o = m[p.slug]; if (!o) return;
      if (Array.isArray(o.prices)) p.sizes.forEach((s,i) => { s.price = o.prices[i] == null ? null : Number(o.prices[i]); });
      if (o.image) { p.image = o.image; p.hasPhoto = true; } });
    products.forEach(p => p.price = p.sizes[0].price);
  } catch (e) { /* offline or static hosting: keep defaults */ }
  let activeCategory = 'All', query = '', sort = 'featured';
  let lastKey = '';
  const line = x => {const p = products.find(z=>z.id===x.id); const s = p.sizes[x.size||0] || p.sizes[0]; return {p, s, price:s.price};};
  let cart = []; try { cart = JSON.parse(localStorage.getItem('sriShakthiCart') || '[]').filter(x => products.some(p => p.id === x.id)); } catch (e) {}
  const grid = $('#productGrid'), overlay = $('#overlay'), drawer = $('#cartDrawer'), modal = $('#checkoutModal');
  const categoryCounts = products.reduce((a,p)=>(a[p.category]=(a[p.category]||0)+1,a),{});
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const EXTS=['jpg','png','webp','jpeg'];
  const pimg=(p,cls='')=>`<img ${cls?`class="${cls}" `:''}src="${esc(p.image)}" data-slug="${p.slug}" data-fb="${esc(p.fallback)}" alt="${esc(p.name)}" loading="lazy">`;
  document.addEventListener('error',e=>{const im=e.target;if(!(im instanceof HTMLImageElement)||!im.dataset.slug)return;const n=Number(im.dataset.try||0)+1;
    if(n<EXTS.length){im.dataset.try=n;im.src=`assets/products/${im.dataset.slug}.${EXTS[n]}`;}
    else if(im.dataset.fb&&!im.dataset.fbDone){im.dataset.fbDone='1';im.src=im.dataset.fb;}
    else (im.closest('.qthumb')||im).remove();},true);
  function renderProducts(){
    let list = products.filter(p=>(activeCategory==='All'||p.category===activeCategory) && `${p.name} ${p.te} ${p.category}`.toLowerCase().includes(query.toLowerCase()));
    if(sort==='featured') list.sort((a,b)=>(b.hasPhoto-a.hasPhoto)||(a.id-b.id));
    if(sort==='low') list.sort((a,b)=>pv(a)-pv(b)); if(sort==='high') list.sort((a,b)=>pv(b)-pv(a)); if(sort==='az') list.sort((a,b)=>a.name.localeCompare(b.name));
    $('#resultCount').textContent = '';
    const key=activeCategory+'|'+query+'|'+sort; if(key!==lastKey){lastKey=key;}
    const total=list.length;
    grid.innerHTML = list.map(p=>`<article class="product-card" data-id="${p.id}"><button class="product-image" style="--product-color:${p.color}" data-view="${p.id}" aria-label="View ${esc(p.name)}">${pimg(p,'real-product-image')}${p.tag?`<span class="product-tag">${esc(p.tag).replace(/^CUSTOMER /,'<span class="tag-long">CUSTOMER </span>')}</span>`:''}<span class="view-hint">QUICK VIEW ↗</span></button><div class="product-info"><span class="product-cat">${esc(p.category)}</span><h3>${esc(p.name)}</h3>${p.te?`<small class="te-name" lang="te">${esc(p.te)}</small>`:''}<p>${esc(p.description)}</p><div class="price-row"><b class="price-now${p.sizes[0].price==null?' ask':''}">${priceText(p.sizes[0].price)}</b><small>SF-${String(p.id).padStart(3,'0')}</small></div><div class="size-pills">${p.sizes.map((s,i)=>`<button class="size-pill${i?'':' on'}" data-size="${i}">${s.label}</button>`).join('')}</div><button class="add-full" data-add="${p.id}" aria-label="Add ${esc(p.name)} to cart">ADD TO CART</button></div></article>`).join('');
    $('#emptyState').hidden = list.length>0;
  }
  function save(){localStorage.setItem('sriShakthiCart',JSON.stringify(cart));renderCart();}
  function add(id,size=0){let item=cart.find(x=>x.id===id&&(x.size||0)===size); if(item)item.qty++;else cart.push({id,size,qty:1});save();toast('Added to your basket');}
  function renderCart(){const count=cart.reduce((n,x)=>n+x.qty,0), total=cart.reduce((n,x)=>n+line(x).price*x.qty,0);$('#cartCount').textContent=count;$('#drawerCount').textContent=`(${count})`;$('#checkoutItemCount').textContent=count;const priced=cart.length>0&&cart.every(x=>line(x).price!=null);$('#cartSubtotal').textContent=priced?money(total):'Confirmed on WhatsApp';$('#checkoutTotal').textContent=priced?money(total):'Confirmed on WhatsApp';
    if(!cart.length){$('#cartItems').innerHTML='<div class="cart-empty"><span>✳</span><h4>Your basket is waiting.</h4><p>Discover something delicious from our collection.</p><button class="text-link" id="continueShopping">Continue shopping →</button></div>';return;}
    $('#cartItems').innerHTML=cart.map(x=>{const {p,s,price}=line(x),sz=x.size||0;return `<div class="cart-line"><div class="cart-thumb" style="--product-color:${p.color}">${pimg(p)}</div><div class="cart-line-info"><b>${esc(p.name)}</b><small>${esc(s.label)}${price!=null?` · ${money(price)}`:''}</small><div class="qty-control"><button data-qty="${p.id}" data-size="${sz}" data-delta="-1">−</button><span>${x.qty}</span><button data-qty="${p.id}" data-size="${sz}" data-delta="1">+</button></div></div><div class="cart-line-price">${price!=null?money(price*x.qty):''}<button data-remove="${p.id}" data-size="${sz}" aria-label="Remove item">×</button></div></div>`}).join('');
  }
  function openCart(){drawer.classList.add('open');overlay.classList.add('show');drawer.setAttribute('aria-hidden','false');document.body.classList.add('no-scroll');}
  function closePanels(){drawer.classList.remove('open');overlay.classList.remove('show');modal.classList.remove('show');drawer.setAttribute('aria-hidden','true');modal.setAttribute('aria-hidden','true');document.body.classList.remove('no-scroll');}
  function openCheckout(){if(!cart.length){toast('Your cart is empty');return;}drawer.classList.remove('open');modal.classList.add('show');modal.setAttribute('aria-hidden','false');overlay.classList.add('show');}
  let toastTimer;function toast(msg){let t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2200);}
  grid.addEventListener('click',e=>{let addBtn=e.target.closest('[data-add]'),view=e.target.closest('[data-view]');const pill=e.target.closest('.size-pill');if(pill){const card=pill.closest('.product-card');card.dataset.size=pill.dataset.size;card.querySelectorAll('.size-pill').forEach(x=>x.classList.toggle('on',x===pill));{const pr=products.find(x=>x.id===Number(card.dataset.id)).sizes[pill.dataset.size].price,el=card.querySelector('.price-now');el.textContent=priceText(pr);el.classList.toggle('ask',pr==null);}return;}if(addBtn){const card=addBtn.closest('.product-card');add(Number(addBtn.dataset.add),Number(card?.dataset.size||0));}if(view){openQuick(Number(view.dataset.view));}});
  function openQuick(id){let p=products.find(x=>x.id===id);$('#quickProduct')?.remove();let d=document.createElement('div');d.id='quickProduct';d.className='quick-product-wrap';d.innerHTML=`<div class="quick-product"><button class="close-btn quick-close">×</button><div class="quick-gallery"><div class="quick-main"><img id="qMain" src="${esc(p.image)}" data-slug="${p.slug}" data-fb="${esc(p.fallback)}" alt="${esc(p.name)}"><span class="quick-badge">${esc(p.category)}</span><span class="zoom-hint">Tap image to zoom</span></div><div class="quick-thumbs">${[p.slug,p.slug+'-2',p.slug+'-3'].map((s,i)=>`<button class="qthumb${i?'':' on'}" aria-label="Photo ${i+1}"><img src="${i?`assets/products/${s}.jpg`:esc(p.image)}" data-slug="${s}" ${i?'':`data-fb="${esc(p.fallback)}"`} alt=""></button>`).join('')}</div></div><div class="quick-info"><p class="eyebrow">SRI SHAKTHI PANTRY · SF ${String(p.id).padStart(3,'0')}</p><h3>${esc(p.name)}</h3>${p.te?`<small class="te-name" lang="te">${esc(p.te)}</small>`:''}<p>${esc(p.description)}</p><div class="size-pills qpills">${p.sizes.map((s,i)=>`<button class="size-pill${i?'':' on'}" data-size="${i}">${s.label}</button>`).join('')}</div><div class="quick-price"><span id="qPrice" class="${p.sizes[0].price==null?'ask':''}">${priceText(p.sizes[0].price)}</span></div><button class="btn btn-dark btn-full quick-add" data-add="${p.id}" data-size="0">Add to cart +</button></div></div>`;document.body.appendChild(d);document.body.classList.add('no-scroll');const closeQuick=()=>{d.remove();document.body.classList.remove('no-scroll');document.removeEventListener('keydown',onKey);};const onKey=ev=>{if(ev.key==='Escape')closeQuick();};document.addEventListener('keydown',onKey);d.addEventListener('click',ev=>{if(ev.target===d||ev.target.closest('.quick-close'))closeQuick();const qp=ev.target.closest('.size-pill');if(qp){d.querySelectorAll('.size-pill').forEach(x=>x.classList.toggle('on',x===qp));{const pr=p.sizes[qp.dataset.size].price,q=d.querySelector('#qPrice');q.textContent=priceText(pr);q.classList.toggle('ask',pr==null);}d.querySelector('.quick-add').dataset.size=qp.dataset.size;return;}const th=ev.target.closest('.qthumb');if(th){const m=d.querySelector('#qMain');m.classList.remove('zoomed');m.src=th.querySelector('img').currentSrc||th.querySelector('img').src;d.querySelectorAll('.qthumb').forEach(x=>x.classList.toggle('on',x===th));return;}
    const mm=ev.target.closest('#qMain');if(mm){if(!mm.classList.contains('zoomed')){const r=mm.getBoundingClientRect();mm.style.transformOrigin=`${(ev.clientX-r.left)/r.width*100}% ${(ev.clientY-r.top)/r.height*100}%`;}mm.classList.toggle('zoomed');return;}let b=ev.target.closest('.quick-add');if(b){add(Number(b.dataset.add),Number(b.dataset.size||0));closeQuick();}});}
  $('#categoryTabs').addEventListener('click',e=>{let b=e.target.closest('[data-category]');if(!b)return;activeCategory=b.dataset.category;document.querySelectorAll('.cat-item').forEach(x=>x.classList.toggle('active',x.dataset.category===activeCategory));renderProducts();$('#products')?.scrollIntoView({behavior:'smooth',block:'start'});});
  $('#productSearch').addEventListener('input',e=>{query=e.target.value;renderProducts();});$('#sortSelect').addEventListener('change',e=>{sort=e.target.value;renderProducts();});$('#resetFilters').addEventListener('click',()=>{activeCategory='All';query='';$('#productSearch').value='';document.querySelectorAll('.cat-item').forEach(x=>x.classList.toggle('active',x.dataset.category==='All'));renderProducts();});
  $('#cartTrigger').addEventListener('click',openCart);$('#closeCart').addEventListener('click',closePanels);$('#closeCheckout').addEventListener('click',closePanels);overlay.addEventListener('click',closePanels);$('#checkoutButton').addEventListener('click',openCheckout);$('#clearCart').addEventListener('click',()=>{cart=[];save();toast('Cart cleared');});$('#continueShopping')?.addEventListener('click',closePanels);
  $('#cartItems').addEventListener('click',e=>{if(e.target.closest('#continueShopping')){closePanels();return;}let q=e.target.closest('[data-qty]'),r=e.target.closest('[data-remove]');if(q){let id=Number(q.dataset.qty),sz=Number(q.dataset.size||0),item=cart.find(x=>x.id===id&&(x.size||0)===sz);item.qty+=Number(q.dataset.delta);if(item.qty<=0)cart=cart.filter(x=>x!==item);save();}if(r){let id=Number(r.dataset.remove),sz=Number(r.dataset.size||0);cart=cart.filter(x=>!(x.id===id&&(x.size||0)===sz));save();}});
  $('#checkoutForm').addEventListener('submit',e=>{e.preventDefault();if(!cart.length){toast('Your cart is empty');return;}let f=new FormData(e.currentTarget),number=(cfg.whatsappNumber||'').replace(/\D/g,'');if(!/^91\d{10}$/.test(number)){toast('Please add your WhatsApp number in js/config.js');return;}let lines=cart.map(x=>{const {p,s,price}=line(x);return `• ${p.name} (${s.label}) × ${x.qty}${price!=null?` — ${money(price*x.qty)}`:''}`;});const allPriced=cart.every(x=>line(x).price!=null),total=cart.reduce((n,x)=>n+(line(x).price||0)*x.qty,0);let msg=[`Hello ${cfg.brandName||'Sri Shakthi Foods'}, I would like to place an order:`, '', ...lines, '', ...(allPriced?[`Estimated subtotal: ${money(total)}`,'']:[]), `Customer: ${f.get('name')}`,`Mobile: ${f.get('phone')}`,`Order preference: ${f.get('method')}`,`Address: ${f.get('address')||'Not provided'}`,`Notes: ${f.get('notes')||'None'}`,'','Please confirm availability, price and delivery details.'].join('\n');window.open(`https://wa.me/${number}?text=${encodeURIComponent(msg)}`,'_blank','noopener');});
  $('#contactWhatsApp').addEventListener('click',e=>{let number=(cfg.whatsappNumber||'').replace(/\D/g,'');if(!/^91\d{10}$/.test(number)){e.preventDefault();toast('Add your WhatsApp number in js/config.js');}else e.currentTarget.href=`https://wa.me/${number}`;});
  $('#menuToggle').addEventListener('click',()=>$('#mainNav').classList.toggle('nav-open'));document.querySelectorAll('.nav-link').forEach(a=>a.addEventListener('click',()=>$('#mainNav').classList.remove('nav-open')));$('#searchToggle').addEventListener('click',()=>{$('#productSearch').focus();location.hash='shop';});$('#year').textContent=new Date().getFullYear();

  // Wholesale enquiry -> WhatsApp
  $('#wholesaleForm').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget),number=(cfg.whatsappNumber||'').replace(/\D/g,'');if(!/^91\d{10}$/.test(number)){toast('Add your WhatsApp number in js/config.js');return;}
    const msg=['Hello Sri Shakthi Foods, I would like the wholesale price list.','',`Name: ${f.get('name')}`,`Phone: ${f.get('phone')}`,`Requirement: ${f.get('product')}`,`Quantity & town: ${f.get('qty')}`].join('\n');
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(msg)}`,'_blank','noopener');});
  // Footer category links filter the shop
  document.querySelectorAll('[data-cat]').forEach(a=>a.addEventListener('click',()=>{activeCategory=a.dataset.cat;document.querySelectorAll('.cat-item').forEach(x=>x.classList.toggle('active',x.dataset.category===activeCategory));renderProducts();}));

  // Floating WhatsApp button
  (()=>{const n=(cfg.whatsappNumber||'').replace(/\D/g,'');const w=$('#waFloat');if(/^91\d{10}$/.test(n))w.href=`https://wa.me/${n}?text=${encodeURIComponent('Hello Sri Shakthi Foods, I have an enquiry.')}`;})();
  // Scroll-reveal
  (()=>{const els=document.querySelectorAll('.section-heading,.process-grid article,.wholesale-card,.logo-showcase>*,.story-values>div,.promise-strip>div,.feature-copy,.contact-band>div');els.forEach(e=>e.classList.add('reveal'));
    if(!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('in'));return;}
    const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target);}}),{threshold:.12});els.forEach(e=>io.observe(e));})();
  // Header shadow on scroll + active nav link
  (()=>{const h=document.querySelector('.site-header');addEventListener('scroll',()=>h.classList.toggle('scrolled',scrollY>20),{passive:true});
    const links=[...document.querySelectorAll('.nav-link')];const secs=links.map(a=>document.querySelector(a.getAttribute('href')));
    addEventListener('scroll',()=>{let i=0;secs.forEach((s,k)=>{if(s&&s.getBoundingClientRect().top<140)i=k;});links.forEach((a,k)=>a.classList.toggle('active',k===i));},{passive:true});})();
  // Category strip: no item counts; simple, quiet category labels
  document.querySelectorAll('.cat-item small').forEach(el=>el.textContent='');
  (()=>{const t=$('#categoryTabs'),arrows=document.querySelectorAll('.cat-arrow');if(!t)return;
    // Duplicate the categories once so the strip can loop endlessly.
    const originals=[...t.children];
    originals.forEach(n=>{const c=n.cloneNode(true);c.setAttribute('aria-hidden','true');c.tabIndex=-1;c.classList.add('cat-clone');t.appendChild(c);});
    const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
    let pos=0,paused=false,last=0,resume;const SPEED=38; // pixels per second
    const half=()=>t.scrollWidth/2;
    const wrap=()=>{const h=half();if(h>0){if(t.scrollLeft>=h)t.scrollLeft-=h;else if(t.scrollLeft<=0)t.scrollLeft+=h;}};
    const hold=ms=>{paused=true;clearTimeout(resume);resume=setTimeout(()=>{pos=t.scrollLeft;paused=false;},ms);};
    function tick(ts){if(!last)last=ts;const dt=Math.min(ts-last,64)/1000;last=ts;
      if(!paused&&!reduce&&document.visibilityState==='visible'){pos+=SPEED*dt;if(pos>=half())pos-=half();t.scrollLeft=pos;}
      requestAnimationFrame(tick);}
    t.scrollLeft=1;pos=1;requestAnimationFrame(tick);
    t.addEventListener('mouseenter',()=>paused=true);t.addEventListener('mouseleave',()=>{pos=t.scrollLeft;paused=false;});
    t.addEventListener('touchstart',()=>hold(2500),{passive:true});
    t.addEventListener('touchmove',()=>hold(2500),{passive:true});
    t.addEventListener('wheel',()=>hold(2000),{passive:true});
    t.addEventListener('scroll',()=>{if(paused)wrap();},{passive:true});
    arrows.forEach(a=>a.addEventListener('click',()=>{hold(2500);t.scrollBy({left:Number(a.dataset.dir)*Math.min(t.clientWidth*.7,480),behavior:'smooth'});}));
  })();
  // Lightbox for unit / gallery / van photos
  document.addEventListener('click',e=>{const im=e.target.closest('.gallery-grid img,.pc-photo img,.wholesale-van');if(!im)return;
    const lb=document.createElement('div');lb.className='lightbox';lb.innerHTML=`<img src="${im.src}" alt="${esc(im.alt)}"><button aria-label="Close">×</button>`;document.body.appendChild(lb);document.body.classList.add('no-scroll');
    const close=()=>{lb.remove();document.body.classList.remove('no-scroll');document.removeEventListener('keydown',k);};const k=ev=>{if(ev.key==='Escape')close();};document.addEventListener('keydown',k);lb.addEventListener('click',close);});
  renderProducts();renderCart();
})();
