/* =====================================================================
   BARAKAH AGRO — ADMIN PANEL
   The data layer uses a browser-local shared store for the prototype.
   ===================================================================== */
const U = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`;
const taka = n => '৳' + Number(n).toLocaleString('en-IN');

const DB = {
  products: window.BarakahStore.getProducts(),
  orders: window.BarakahStore.getOrders(),
  coupons: window.BarakahStore.getCoupons(),
  paymentLinks: window.BarakahStore.getPaymentLinks(),
  gallery: [
    { id:1, caption:'দুগ্ধ খামারের সকাল / Morning at the dairy', url:U('1500595046743-cd271d694d30') },
    { id:2, caption:'দেশি মুরগি / Country chickens',             url:U('1548550023-2bdb3c5beed7') },
    { id:3, caption:'অর্গানিক বাগান / Organic garden',           url:U('1416879595882-3373a0480b5b') },
    { id:4, caption:'চরিগ্রাম খামার, ড্রোন ভিউ / Aerial view',   url:U('1500382017468-9049fed747ef') },
    { id:5, caption:'খামারের ডিম / Fresh farm eggs',             url:U('1582722872445-44dc5f7e3c3f') },
    { id:6, caption:'গোয়াল ঘর / The cattle shed',               url:U('1625246333195-78d4f61ad8dc') },
    { id:7, caption:'ধান ক্ষেত / The paddy field',               url:U('1464226184884-fa280b87c399') },
    { id:8, caption:'দুধ দোহনের সময় / Milking time',            url:U('1570042225831-d98fa7577f1e') },
    { id:9, caption:'পশু মেলায় আমাদের গরু / Cattle fair',       url:U('1527153857715-3908f2bae5e8') }
  ]
};
let nextProductId = Math.max(0, ...DB.products.map(p => p.id)) + 1;
let nextCouponId = Math.max(0, ...DB.coupons.map(c => c.id)) + 1;
let nextGalleryId = 10;

const api = {
  async listProducts(){
    DB.products.splice(0, DB.products.length, ...window.BarakahStore.getProducts());
    nextProductId = Math.max(0, ...DB.products.map(p => p.id)) + 1;
    return structuredClone(DB.products);
  },
  async saveProduct(p){
    const products = structuredClone(DB.products);
    let saved;
    if (p.id) {
      const i = products.findIndex(x => x.id === p.id);
      if (i < 0) throw new Error(`Product ${p.id} was not found.`);
      products[i] = { ...products[i], ...p };
      saved = products[i];
    } else {
      saved = { ...p, id: nextProductId++ };
      products.push(saved);
    }
    window.BarakahStore.saveProducts(products);
    DB.products.splice(0, DB.products.length, ...products);
    return saved;
  },
  async deleteProduct(id){
    const products = DB.products.filter(x => x.id !== id);
    window.BarakahStore.saveProducts(products);
    DB.products.splice(0, DB.products.length, ...products);
  },
  async listOrders(){ DB.orders.splice(0, DB.orders.length, ...window.BarakahStore.getOrders()); return structuredClone(DB.orders); },
  async listCoupons(){
    DB.coupons.splice(0, DB.coupons.length, ...window.BarakahStore.getCoupons());
    nextCouponId = Math.max(0, ...DB.coupons.map(c => c.id)) + 1;
    return structuredClone(DB.coupons);
  },
  async saveCoupon(coupon){
    const coupons = structuredClone(DB.coupons);
    if (coupons.some(item => item.code.toUpperCase() === coupon.code.toUpperCase() && item.id !== coupon.id)) {
      throw new Error('That coupon code already exists.');
    }
    let saved;
    if (coupon.id) {
      const index = coupons.findIndex(item => item.id === coupon.id);
      if (index < 0) throw new Error(`Coupon ${coupon.id} was not found.`);
      coupons[index] = { ...coupons[index], ...coupon };
      saved = coupons[index];
    } else {
      saved = { ...coupon, id:nextCouponId++ };
      coupons.push(saved);
    }
    window.BarakahStore.saveCoupons(coupons);
    DB.coupons.splice(0, DB.coupons.length, ...coupons);
    return structuredClone(saved);
  },
  async deleteCoupon(id){
    const coupons = DB.coupons.filter(item => item.id !== id);
    window.BarakahStore.saveCoupons(coupons);
    DB.coupons.splice(0, DB.coupons.length, ...coupons);
  },
  async savePaymentLinks(links){
    window.BarakahStore.savePaymentLinks(links);
    DB.paymentLinks = structuredClone(links);
  },
  async setOrderStatus(id, status){
    const o = DB.orders.find(x => x.id === id);
    if (!o) return;
    const updated = window.BarakahStore.setOrderStatus(id, status);
    Object.assign(o, updated);
    return o;
  },
  async setInquiryStatus(id, status){
    const inquiry = DB.orders.find(item => item.id === id);
    if (!inquiry) throw new Error(`Inquiry ${id} was not found in the admin view.`);
    const updated = window.BarakahStore.setInquiryStatus(id, status);
    Object.assign(inquiry, updated);
    return inquiry;
  },
  async listGallery(){ return structuredClone(DB.gallery); },
  async addGallery(item){ /* TODO: POST /api/gallery */ const g = { ...item, id: nextGalleryId++ }; DB.gallery.push(g); return g; },
  async updateGallery(id, patch){ /* TODO: PATCH /api/gallery/:id */ const g = DB.gallery.find(x => x.id === id); if (g) Object.assign(g, patch); return g; },
  async deleteGallery(id){ /* TODO: DELETE /api/gallery/:id */ DB.gallery = DB.gallery.filter(x => x.id !== id); }
};

/* ============ UTILITIES ============ */
const $ = (s, ctx = document) => ctx.querySelector(s);
const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusBadge = s => `<span class="badge b-${s}">${s.charAt(0).toUpperCase() + s.slice(1)}</span>`;
const toastEl = $('#toast');
let toastTimer;
function toast(msg){ toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600); }
function openModal(id){ $('#' + id).classList.add('open'); }
function closeModals(){ $$('.modal-backdrop.open').forEach(m => m.classList.remove('open')); }
let confirmResolver = null;
function askConfirm(message, { title = 'Are you sure?', okLabel = 'Delete' } = {}){
  $('#confirmModalTitle').textContent = title;
  $('#confirmModalText').textContent = message;
  $('#confirmModalOk').textContent = okLabel;
  openModal('confirmModal');
  return new Promise(resolve => { confirmResolver = resolve; });
}
function resolveConfirm(value){ if (confirmResolver) { confirmResolver(value); confirmResolver = null; } }
$('#confirmModalOk').addEventListener('click', () => { closeModals(); resolveConfirm(true); });
document.addEventListener('click', e => {
  if (!confirmResolver) return;
  if (e.target.matches('[data-close-modal]') || e.target.classList.contains('modal-backdrop')) resolveConfirm(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && confirmResolver) resolveConfirm(false); });
document.addEventListener('click', e => { if (e.target.matches('[data-close-modal]') || e.target.classList.contains('modal-backdrop')) closeModals(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModals(); });

/* ============ LOGIN ============ */
const loginScreen = $('#loginScreen');
$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  loginScreen.style.display = 'none';
  $('#app').removeAttribute('aria-hidden');
  renderAll();
  toast('Welcome back, Farm Manager');
});
$('#logoutBtn').addEventListener('click', () => { loginScreen.style.display = 'flex'; $('#app').setAttribute('aria-hidden', 'true'); });

/* ============ SIDEBAR / NAV ============ */
const sidebar = $('#sidebar'), overlay = $('#sidebarOverlay'), hamburger = $('#hamburger');
const titles = { 'page-dashboard':'Dashboard', 'page-products':'Products & Stock', 'page-orders':'Orders', 'page-messages':'Customer Messages', 'page-coupons':'Coupons & Payments', 'page-gallery':'Gallery' };
function closeSidebar(){ sidebar.classList.remove('open'); overlay.classList.remove('show'); hamburger.setAttribute('aria-expanded','false'); }
hamburger.addEventListener('click', () => { const open = sidebar.classList.toggle('open'); overlay.classList.toggle('show', open); hamburger.setAttribute('aria-expanded', String(open)); });
overlay.addEventListener('click', closeSidebar);
function goTo(pageId){
  $$('.page').forEach(p => p.classList.toggle('active', p.id === pageId));
  $$('.side-link[data-page]').forEach(l => l.classList.toggle('active', l.dataset.page === pageId));
  $('#topbarTitle').textContent = titles[pageId] || 'Dashboard';
  closeSidebar();
  window.scrollTo({ top: 0 });
}
$$('.side-link[data-page]').forEach(l => l.addEventListener('click', () => goTo(l.dataset.page)));
document.addEventListener('click', e => { const t = e.target.closest('[data-goto]'); if (t) goTo(t.dataset.goto); });

/* ============ DATE ============ */
$('#todayDate').textContent = new Date().toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'long', year:'numeric' });

/* ============ DASHBOARD ============ */
const LOW_STOCK = 15;
async function renderDashboard(){
  const [products, savedOrders] = await Promise.all([api.listProducts(), api.listOrders()]);
  const orders = savedOrders.filter(order => order.kind !== 'inquiry');
  const pending = orders.filter(o => o.status === 'pending').length;
  const now = new Date();
  const dateKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const last30Days = Array.from({ length:30 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29 + index);
    return { key:dateKey(date), label:date.toLocaleDateString('en-GB', { day:'numeric', month:'short' }) };
  });
  const salesByDate = new Map();
  orders.forEach(order => {
    if (typeof order.date !== 'string') return;
    salesByDate.set(order.date, (salesByDate.get(order.date) || 0) + (Number(order.amount) || 0));
  });
  const sales30 = last30Days.map(day => salesByDate.get(day.key) || 0);
  const todaySales = salesByDate.get(dateKey(now)) || 0;
  const monthSales = sales30.reduce((sum, amount) => sum + amount, 0);
  const low = products.filter(p => p.stock < LOW_STOCK);

  $('#statGrid').innerHTML = [
    { label:"Today's sales", value: taka(todaySales), note:'From recorded orders', cls:'up' },
    { label:'Sales · last 30 days', value: taka(monthSales), note:'From recorded orders', cls:'up' },
    { label:'Pending orders', value: pending, note:'Needs confirmation', cls: pending ? 'down' : 'up' },
    { label:'Low stock items', value: low.length, note: low.length ? 'Restock soon' : 'All healthy', cls: low.length ? 'down' : 'up' }
  ].map(s => `<div class="stat"><small>${s.label}</small><b>${s.value}</b><span class="${s.cls}">${s.note}</span></div>`).join('');

  $('#lowStockList').innerHTML = low.length
    ? low.map(p => `<div class="low-stock-row"><span>${esc(p.name)}<br><small class="text-muted">${esc(p.en)} · ${taka(p.price)}/${esc(p.unit)}</small></span><span class="badge b-low">${p.stock} left</span></div>`).join('')
    : '<p class="stock-healthy">Everything is well stocked. 🎉</p>';

  $('#recentOrdersBody').innerHTML = orders.slice().sort((a,b) => b.id - a.id).slice(0,5)
    .map(o => `<tr><td>#${o.id}</td><td>${esc(o.customer)}</td><td>${esc(o.items)}</td><td>${o.amount ? taka(o.amount) : '—'}</td><td>${statusBadge(o.status)}</td><td>${o.date}</td></tr>`).join('');

  const ctx = document.getElementById('salesChart');
  if (window.Chart && ctx) {
    if (ctx._chart) ctx._chart.destroy();
    ctx._chart = new Chart(ctx, {
      type: 'line',
      data: { labels: last30Days.map(day => day.label),
        datasets: [{ label: 'Daily sales (৳)', data: sales30, borderColor:'#173F2C', backgroundColor:'rgba(217,166,46,.25)', fill:true, tension:.35, borderWidth:2, pointRadius:0, pointHitRadius:12 }] },
      options: { responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false }, tooltip:{ callbacks:{ title: items => items[0].label, label: item => ' ' + taka(item.parsed.y) } } },
        scales:{ x:{ grid:{ display:false }, title:{ display:true, text:'Date · last 30 days' } }, y:{ ticks:{ callback: value => Number(value) >= 1000 ? `৳${Number(value) / 1000}k` : taka(value) }, grid:{ color:'#EEE9D6' } } } }
    });
  }
}

/* ============ PRODUCTS ============ */
const productModal = () => $('#productModal');
function productRow(p){
  const low = p.stock < LOW_STOCK;
  const image = p.image
    ? `<img class="product-thumb" src="${esc(p.image)}" alt="" loading="lazy">`
    : '<span class="product-thumb-placeholder" aria-hidden="true">🌿</span>';
  return `<tr>
    <td><div class="product-cell">${image}<span><b>${esc(p.name)}</b><br><small class="text-muted">${esc(p.en)}</small></span></div></td>
    <td>${esc(p.cat)}</td><td>${taka(p.price)} <small class="text-muted">/ ${esc(p.unit)}</small></td>
    <td>${p.stock}</td>
    <td>${low ? '<span class="badge b-low">Low stock</span>' : '<span class="badge b-ok">In stock</span>'}</td>
    <td><div class="t-actions">
      <button class="icon-btn" data-edit-product="${p.id}" aria-label="Edit ${esc(p.en)}">✏️</button>
      <button class="icon-btn danger" data-del-product="${p.id}" aria-label="Delete ${esc(p.en)}">🗑️</button>
    </div></td></tr>`;
}
let productImage = '';
function renderProductImagePreview(){
  const preview = $('#pImagePreview');
  const image = $('#pImagePreviewImg');
  preview.hidden = !productImage;
  if (productImage) image.src = productImage;
  else image.removeAttribute('src');
}
function readProductImage(file){
  if (!file.type.startsWith('image/')) return Promise.reject(new Error('Choose an image file.'));
  if (file.size > 12 * 1024 * 1024) return Promise.reject(new Error('Choose an image smaller than 12 MB.'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the image file.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('That file is not a readable image.'));
      image.onload = () => {
        const maxDimension = 1000;
        const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        if (!context) { reject(new Error('Could not prepare the image for saving.')); return; }
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        try {
          const compressed = canvas.toDataURL('image/jpeg', 0.82);
          if (!compressed.startsWith('data:image/jpeg;base64,')) throw new Error('Image compression returned an invalid result.');
          resolve(compressed);
        } catch (error) {
          reject(new Error(`Could not compress the image: ${error.message}`));
        }
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
async function renderProducts(){
  const q = ($('#productSearch').value || '').trim().toLowerCase();
  const f = $('#stockFilter').value;
  let list = await api.listProducts();
  if (q) list = list.filter(p => (p.name + ' ' + p.en + ' ' + p.cat).toLowerCase().includes(q));
  if (f === 'low') list = list.filter(p => p.stock < LOW_STOCK);
  if (f === 'ok') list = list.filter(p => p.stock >= LOW_STOCK);
  $('#productTableBody').innerHTML = list.length ? list.map(productRow).join('') : '<tr><td colspan="6" class="table-empty">No products match. Try clearing the search.</td></tr>';
}
function openProductModal(p){
  $('#productModalTitle').textContent = p ? 'Edit product' : 'Add product';
  $('#pId').value = p ? p.id : '';
  $('#pName').value = p ? p.name : '';
  $('#pNameEn').value = p ? p.en : '';
  $('#pCategory').value = p ? p.cat : 'Dairy';
  $('#pUnit').value = p ? p.unit : '';
  $('#pPrice').value = p ? p.price : '';
  $('#pStock').value = p ? p.stock : '';
  productImage = p?.image || '';
  $('#pImageFile').value = '';
  renderProductImagePreview();
  openModal('productModal');
  $('#pName').focus();
}
$('#addProductBtn').addEventListener('click', () => openProductModal(null));
$('#quickAddProduct').addEventListener('click', () => { goTo('page-products'); openProductModal(null); });
$('#productSearch').addEventListener('input', renderProducts);
$('#stockFilter').addEventListener('change', renderProducts);
$('#pImageFile').addEventListener('change', async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    productImage = await readProductImage(file);
    renderProductImagePreview();
  } catch (error) {
    event.target.value = '';
    toast(`Could not use product photo: ${error.message}`);
  }
});
$('#pImageClear').addEventListener('click', () => {
  productImage = '';
  $('#pImageFile').value = '';
  renderProductImagePreview();
});
$('#productForm').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('#pId').value ? Number($('#pId').value) : null;
  const name = $('#pName').value.trim();
  try {
    await api.saveProduct({ id, name, en: $('#pNameEn').value.trim() || name, cat: $('#pCategory').value, unit: $('#pUnit').value.trim() || 'pc', price: Number($('#pPrice').value), stock: Number($('#pStock').value), image:productImage });
    closeModals(); toast(id ? 'Product updated' : 'Product added'); renderProducts(); renderDashboard();
  } catch (error) {
    toast(`Could not save product: ${error.message}`);
  }
});
document.addEventListener('click', async e => {
  const editId = e.target.closest('[data-edit-product]')?.dataset.editProduct;
  const delId = e.target.closest('[data-del-product]')?.dataset.delProduct;
  if (editId) { const p = DB.products.find(x => x.id === Number(editId)); if (p) openProductModal(p); }
  if (delId) {
    const p = DB.products.find(x => x.id === Number(delId));
    if (p && await askConfirm(`Delete "${p.en}"? This cannot be undone.`, { title: 'Delete product', okLabel: 'Delete' })) {
      try {
        await api.deleteProduct(p.id);
        toast('Product deleted'); renderProducts(); renderDashboard();
      } catch (error) {
        toast(`Could not delete product: ${error.message}`);
      }
    }
  }
});

/* ============ COUPONS & PAYMENT LINKS ============ */
async function renderCoupons(){
  const coupons = await api.listCoupons();
  $('#couponTableBody').innerHTML = coupons.length ? coupons.map(coupon => `
    <tr>
      <td><b>${esc(coupon.code)}</b></td>
      <td>${coupon.type === 'percent' ? `${esc(coupon.value)}%` : taka(coupon.value)}</td>
      <td>${coupon.active ? '<span class="badge b-ok">Active</span>' : '<span class="badge b-low">Inactive</span>'}</td>
      <td><div class="t-actions"><button class="icon-btn" data-edit-coupon="${coupon.id}" aria-label="Edit ${esc(coupon.code)}">✏️</button><button class="icon-btn danger" data-del-coupon="${coupon.id}" aria-label="Delete ${esc(coupon.code)}">🗑️</button></div></td>
    </tr>`).join('') : '<tr><td colspan="4" class="table-empty">No coupons yet. Add one to offer a checkout discount.</td></tr>';
}
function renderPaymentLinks(){
  const links = window.BarakahStore.getPaymentLinks();
  $('#bkashPaymentLink').value = links.bkash;
  $('#nagadPaymentLink').value = links.nagad;
  $('#rocketPaymentLink').value = links.rocket;
}
function openCouponModal(coupon){
  $('#couponModalTitle').textContent = coupon ? 'Edit coupon' : 'Add coupon';
  $('#couponId').value = coupon ? coupon.id : '';
  $('#couponCode').value = coupon ? coupon.code : '';
  $('#couponType').value = coupon ? coupon.type : 'percent';
  $('#couponValue').value = coupon ? coupon.value : '';
  $('#couponValue').max = coupon?.type === 'percent' ? '100' : '';
  $('#couponActive').checked = coupon ? Boolean(coupon.active) : true;
  openModal('couponModal');
  $('#couponCode').focus();
}
$('#addCouponBtn').addEventListener('click', () => openCouponModal(null));
$('#couponCode').addEventListener('input', event => { event.target.value = event.target.value.toUpperCase().replace(/\s/g, ''); });
$('#couponType').addEventListener('change', event => {
  $('#couponValue').max = event.target.value === 'percent' ? '100' : '';
});
$('#couponForm').addEventListener('submit', async event => {
  event.preventDefault();
  const id = $('#couponId').value ? Number($('#couponId').value) : null;
  const code = $('#couponCode').value.trim().toUpperCase();
  const type = $('#couponType').value;
  const value = Number($('#couponValue').value);
  if (!/^[A-Z0-9_-]{2,40}$/.test(code) || !Number.isFinite(value) || value <= 0 || (type === 'percent' && value > 100)) {
    toast('Enter a valid code and discount value.');
    return;
  }
  try {
    await api.saveCoupon({ id, code, type, value, active:$('#couponActive').checked });
    closeModals();
    toast(id ? 'Coupon updated' : 'Coupon added');
    await renderCoupons();
  } catch (error) {
    toast(`Could not save coupon: ${error.message}`);
  }
});
document.addEventListener('click', async event => {
  const editId = event.target.closest('[data-edit-coupon]')?.dataset.editCoupon;
  const deleteId = event.target.closest('[data-del-coupon]')?.dataset.delCoupon;
  if (editId) {
    const coupon = DB.coupons.find(item => item.id === Number(editId));
    if (coupon) openCouponModal(coupon);
  }
  if (deleteId) {
    const coupon = DB.coupons.find(item => item.id === Number(deleteId));
    if (!coupon || !await askConfirm(`Delete coupon "${coupon.code}"?`, { title:'Delete coupon', okLabel:'Delete' })) return;
    try {
      await api.deleteCoupon(coupon.id);
      toast('Coupon deleted');
      await renderCoupons();
    } catch (error) {
      toast(`Could not delete coupon: ${error.message}`);
    }
  }
});
$('#paymentLinksForm').addEventListener('submit', async event => {
  event.preventDefault();
  const links = {
    bkash:$('#bkashPaymentLink').value.trim(),
    nagad:$('#nagadPaymentLink').value.trim(),
    rocket:$('#rocketPaymentLink').value.trim()
  };
  try {
    for (const [provider, value] of Object.entries(links)) {
      if (!value) continue;
      const sample = value.replace(/\{(?:amount|orderId|phone|plan)\}/g, 'sample');
      if (/[{}]/.test(sample)) throw new Error(`${provider} contains an unsupported URL placeholder.`);
      if (new URL(sample).protocol !== 'https:') throw new Error(`${provider} must use a secure HTTPS checkout URL.`);
    }
    await api.savePaymentLinks(links);
    toast('Payment destinations saved');
  } catch (error) {
    toast(`Could not save payment destinations: ${error.message}`);
  }
});

/* ============ ORDERS ============ */
let orderFilter = 'all', currentOrderId = null;
const NEXT_STATUS = { pending:'confirmed', confirmed:'delivered' };
function orderRow(o){
  return `<tr><td>#${o.id}</td><td><b>${esc(o.customer)}</b></td><td><a class="table-phone" href="tel:${esc(o.phone)}">${esc(o.phone)}</a></td><td>${esc(o.items)}</td><td>${o.amount == null ? '—' : taka(o.amount)}</td><td>${statusBadge(o.status)}</td><td>${o.date}</td>
    <td><div class="t-actions"><button class="icon-btn" data-view-order="${o.id}" aria-label="View order ${o.id}">👁️</button></div></td></tr>`;
}
async function renderOrders(){
  const q = ($('#orderSearch').value || '').trim().toLowerCase();
  let list = (await api.listOrders()).filter(order => order.kind !== 'inquiry');
  if (orderFilter !== 'all') list = list.filter(o => o.status === orderFilter);
  if (q) list = list.filter(o => [o.customer, o.items, o.phone, o.id, o.division, o.district, o.thana].join(' ').toLowerCase().includes(q));
  list.sort((a,b) => b.id - a.id);
  $('#orderTableBody').innerHTML = list.length ? list.map(orderRow).join('') : '<tr><td colspan="8" class="table-empty">No orders match this filter.</td></tr>';
}

/* ============ CUSTOMER MESSAGES ============ */
let inquiryFilter = 'all';
const INQUIRY_STATUSES = {
  unread:{ label:'Unread', className:'message-unread' },
  read:{ label:'Read', className:'message-read' },
  processing:{ label:'In progress', className:'message-processing' },
  solved:{ label:'Resolved', className:'message-solved' }
};
function inquiryStatus(item){ return item.inquiryStatus || 'unread'; }
function inquiryRow(item){
  const status = inquiryStatus(item);
  const state = INQUIRY_STATUSES[status] || { label:'Unknown', className:'message-unknown' };
  const message = item.message || item.items || '';
  const product = item.inquiryProduct || '';
  let actions = '';
  if (status === 'unread') {
    actions = `<button class="btn btn-green inquiry-action" data-inquiry-id="${esc(item.id)}" data-inquiry-next="read">Mark as read</button>`;
  } else if (status === 'read') {
    actions = `<button class="btn btn-ghost inquiry-action" data-inquiry-id="${esc(item.id)}" data-inquiry-next="processing">Start processing</button><button class="btn btn-green inquiry-action" data-inquiry-id="${esc(item.id)}" data-inquiry-next="solved">Mark as resolved</button>`;
  } else if (status === 'processing') {
    actions = `<button class="btn btn-green inquiry-action" data-inquiry-id="${esc(item.id)}" data-inquiry-next="solved">Mark as resolved</button>`;
  } else if (status === 'solved') {
    actions = '<span class="inquiry-resolved-marker">✓ Resolved</span>';
  }
  return `<article class="inquiry-card ${state.className}">
    <div class="inquiry-card-head">
      <div><h3>#${esc(item.id)} · ${esc(item.customer)}</h3><p><a href="tel:${esc(item.phone || '')}">${esc(item.phone || 'No phone provided')}</a><span>·</span>${esc(item.date || '')}</p></div>
      <span class="message-status ${state.className}">${state.label}</span>
    </div>
    ${product ? `<p class="inquiry-product"><b>Product:</b> ${esc(product)}</p>` : ''}
    <p class="inquiry-message">${esc(message || 'No message provided.')}</p>
    <div class="inquiry-card-foot">${actions}</div>
  </article>`;
}
async function renderInquiries(){
  const q = ($('#inquirySearch').value || '').trim().toLowerCase();
  let list = (await api.listOrders()).filter(item => item.kind === 'inquiry');
  const unreadCount = list.filter(item => inquiryStatus(item) === 'unread').length;
  const unreadBadge = $('#messageUnreadCount');
  unreadBadge.textContent = String(unreadCount);
  unreadBadge.hidden = unreadCount === 0;
  $('#messageSummary').textContent = `${list.length} ${list.length === 1 ? 'message' : 'messages'} · ${unreadCount} unread`;
  if (inquiryFilter !== 'all') list = list.filter(item => inquiryStatus(item) === inquiryFilter);
  if (q) list = list.filter(item => [item.customer, item.phone, item.inquiryProduct, item.message, item.items, item.id].join(' ').toLowerCase().includes(q));
  list.sort((a, b) => Number(b.id) - Number(a.id));
  $('#inquiryList').innerHTML = list.length
    ? list.map(inquiryRow).join('')
    : '<p class="inquiry-empty">No customer messages match this filter.</p>';
}
$('#inquiryChips').addEventListener('click', event => {
  const button = event.target.closest('.chip');
  if (!button) return;
  inquiryFilter = button.dataset.inquiryStatus;
  $$('#inquiryChips .chip').forEach(chip => chip.classList.toggle('active', chip === button));
  renderInquiries().catch(error => toast(`Could not load customer messages: ${error.message}`));
});
$('#inquirySearch').addEventListener('input', () => {
  renderInquiries().catch(error => toast(`Could not search customer messages: ${error.message}`));
});
$('#inquiryList').addEventListener('click', async event => {
  const button = event.target.closest('[data-inquiry-next]');
  if (!button) return;
  const id = Number(button.dataset.inquiryId);
  const nextStatus = button.dataset.inquiryNext;
  button.disabled = true;
  try {
    await api.setInquiryStatus(id, nextStatus);
    await renderInquiries();
    toast(`Message #${id} marked as ${INQUIRY_STATUSES[nextStatus]?.label || nextStatus}`);
  } catch (error) {
    button.disabled = false;
    toast(`Could not update message: ${error.message}`);
  }
});
function shippingLabelMarkup(o){
  const payment = o.paymentMethod === 'mobile'
    ? `Mobile banking${o.paymentProvider ? ` (${esc(o.paymentProvider)})` : ''}${o.paymentDueNow != null ? ` · PAY NOW ${taka(o.paymentDueNow)}${o.paymentPlanPercent ? ` (${esc(o.paymentPlanPercent)}%)` : ''}` : ''}`
    : o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Payment to be confirmed';
  const items = Array.isArray(o.orderLines) && o.orderLines.length
    ? o.orderLines.map(item => `<li>${esc(item.name)} × ${esc(item.quantity)} ${esc(item.unit)}</li>`).join('')
    : `<li>${esc(o.items)}</li>`;
  const total = o.amount == null ? 'Amount to be confirmed' : taka(o.amount);
  const locationParts = [o.thana, o.district, o.division].filter(Boolean);
  const destination = [
    o.address,
    ...locationParts.filter((part, index) => (
      locationParts.findIndex(candidate => candidate.trim().toLocaleLowerCase() === part.trim().toLocaleLowerCase()) === index
    ))
  ].filter(Boolean).join(', ');
  return `<article class="shipping-label">
    <header class="shipping-label-brand"><strong>BARAKAH AGRO &amp; LIVESTOCK FARM</strong><span>PARCEL LABEL</span></header>
    <div class="shipping-label-number">ORDER #${esc(o.id)}</div>
    <p>ORDER DATE: ${esc(o.date)}</p>
    <h5>DELIVER TO</h5>
    <p class="shipping-label-address">${esc(o.customer)}</p>
    <p>${esc(o.phone)}</p>
    <p>${esc(destination)}</p>
    <h5>ITEMS</h5>
    <ul>${items}</ul>
    <p class="shipping-label-collect">${o.paymentMethod === 'cod' ? `COLLECT ON DELIVERY · ${total}` : `PAYMENT · ${esc(payment)} · ORDER TOTAL ${total}${o.balanceDue ? ` · BALANCE ${taka(o.balanceDue)}` : ''}`}</p>
    ${o.deliveryCharge != null ? `<p>Delivery: ${taka(o.deliveryCharge)}${o.discount ? ` · Coupon discount: −${taka(o.discount)}` : ''}</p>` : ''}
    <p>Farm: +880 1631471516</p>
  </article>`;
}
$('#orderChips').addEventListener('click', e => {
  const btn = e.target.closest('.chip'); if (!btn) return;
  orderFilter = btn.dataset.status;
  $$('#orderChips .chip').forEach(c => c.classList.toggle('active', c === btn));
  renderOrders();
});
$('#orderSearch').addEventListener('input', renderOrders);
function openOrderModal(o){
  currentOrderId = o.id;
  $('#orderModalTitle').textContent = `Order #${o.id}`;
  const payment = o.paymentMethod === 'mobile'
    ? `Mobile banking${o.paymentProvider ? ` (${esc(o.paymentProvider)})` : ''}`
    : o.paymentMethod === 'cod' ? 'Cash on delivery' : '—';
  $('#orderModalBody').innerHTML = `
    <table class="order-detail-table"><tbody>
      <tr><td>Customer</td><td><b>${esc(o.customer)}</b></td></tr>
      <tr><td>Phone</td><td><a href="tel:${esc(o.phone)}">${esc(o.phone)}</a> · <a href="https://wa.me/88${esc(o.phone.replace(/[^0-9]/g,''))}" target="_blank" rel="noopener">WhatsApp</a></td></tr>
      <tr><td>Address</td><td>${esc(o.address || '—')}</td></tr>
      ${o.division || o.district || o.thana ? `
        <tr><td>Division</td><td>${esc([o.division, o.divisionBn].filter(Boolean).join(' · ') || '—')}</td></tr>
        <tr><td>District</td><td>${esc([o.district, o.districtBn].filter(Boolean).join(' · ') || '—')}</td></tr>
        <tr><td>Thana / Upazila</td><td>${esc([o.thana, o.thanaBn].filter(Boolean).join(' · ') || '—')}</td></tr>` : ''}
      <tr><td>Items</td><td>${esc(o.items)}</td></tr>
      ${o.subtotal != null ? `<tr><td>Subtotal</td><td>${taka(o.subtotal)}</td></tr>` : ''}
      ${o.deliveryCharge != null ? `<tr><td>Delivery</td><td>${taka(o.deliveryCharge)} · ${o.deliveryZone === 'inside' ? 'Within Mymensingh' : 'Outside Mymensingh'}</td></tr>` : ''}
      ${o.couponCode ? `<tr><td>Coupon</td><td>${esc(o.couponCode)}${o.discount ? ` · −${taka(o.discount)}` : ''}</td></tr>` : ''}
      <tr><td>Total</td><td><b>${o.amount == null ? 'Quote required' : taka(o.amount)}</b></td></tr>
      <tr><td>Payment</td><td>${payment}</td></tr>
      ${o.paymentDueNow != null ? `<tr><td>Pay now</td><td>${taka(o.paymentDueNow)}${o.paymentPlanPercent ? ` (${esc(o.paymentPlanPercent)}%)` : ''}${o.balanceDue ? ` · Balance ${taka(o.balanceDue)}` : ''}</td></tr>` : ''}
      ${o.transactionId ? `<tr><td>Transaction ID</td><td>${esc(o.transactionId)}</td></tr>` : ''}
      <tr><td>Date</td><td>${o.date}</td></tr>
      <tr><td>Status</td><td>${statusBadge(o.status)}</td></tr>
    </tbody></table>
    ${o.kind !== 'inquiry' && o.address && ['confirmed','delivered'].includes(o.status)
      ? `<div class="shipping-preview"><h4>Parcel label ready</h4>${shippingLabelMarkup(o)}<p class="shipping-preview-hint">To save as PDF, choose “Save as PDF” in the print dialog.</p></div>`
      : ''}`;
  const canPrintLabel = o.kind !== 'inquiry' && o.address && ['confirmed','delivered'].includes(o.status);
  $('#shippingLabelPrintDocument').innerHTML = canPrintLabel ? shippingLabelMarkup(o) : '';
  $('#printShippingLabelBtn').classList.toggle('is-visible', Boolean(canPrintLabel));
  const adv = $('#advanceOrderBtn');
  if (NEXT_STATUS[o.status]) { adv.style.display = ''; adv.textContent = `Mark as ${NEXT_STATUS[o.status]} →`; }
  else { adv.style.display = 'none'; }
  openModal('orderModal');
}
document.addEventListener('click', e => {
  const id = e.target.closest('[data-view-order]')?.dataset.viewOrder;
  if (id) { const o = DB.orders.find(x => x.id === Number(id)); if (o) openOrderModal(o); }
});
$('#printShippingLabelBtn').addEventListener('click', () => window.print());
$('#advanceOrderBtn').addEventListener('click', async () => {
  const o = DB.orders.find(x => x.id === currentOrderId); if (!o) return;
  const next = NEXT_STATUS[o.status]; if (!next) return;
  try {
    const updated = await api.setOrderStatus(o.id, next);
    renderOrders(); renderDashboard();
    openOrderModal(updated);
    toast(`Order #${o.id} marked as ${next}`);
  } catch (error) {
    toast(`Could not update order: ${error.message}`);
  }
});

/* ============ GALLERY ============ */
async function renderGallery(){
  const list = await api.listGallery();
  $('#gadminGrid').innerHTML = list.map(g => `
    <figure class="gadmin-item" data-view-gallery="${g.id}">
      <img src="${esc(g.url)}" alt="${esc(g.caption)}" loading="lazy" title="Click to enlarge">
      <figcaption>${esc(g.caption)}</figcaption>
      <button class="gadmin-del" data-del-gallery="${g.id}" aria-label="Delete photo">✕</button>
    </figure>`).join('');
}
$('#gadminGrid').addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement && event.target.closest('.gadmin-item')) event.target.remove();
}, true);
/* Gallery upload-from-device helpers */
let galleryFiles = []; /* [{src, name}] */
function resetGalleryFile(){
  galleryFiles = [];
  $('#gFile').value = '';
  $('#gFilePreview').hidden = true;
  $('#gFilePreviewList').innerHTML = '';
}
const prettyName = n => String(n || '').replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Gallery photo';
function readImageScaled(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the file'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX = 1280;
        const scale = Math.min(1, MAX / Math.max(img.width, img.height));
        if (scale >= 1) { resolve(reader.result); return; }
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('That file is not a readable image'));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
$('#gFile').addEventListener('change', async e => {
  const files = [...((e.target.files) || [])];
  if (!files.length) { resetGalleryFile(); return; }
  galleryFiles = [];
  for (const file of files) {
    try { galleryFiles.push({ src: await readImageScaled(file), name: file.name }); }
    catch (err) { toast(`Skipped ${file.name}: not a readable image`); }
  }
  $('#gFilePreviewList').innerHTML = galleryFiles.map(f => `<img src="${f.src}" alt="${esc(f.name)}" title="${esc(f.name)}">`).join('');
  $('#gFilePreview').hidden = galleryFiles.length === 0;
  $('#gUrl').value = '';
});
$('#gFileClear').addEventListener('click', resetGalleryFile);
$('#gUrl').addEventListener('input', () => { if ($('#gUrl').value.trim()) resetGalleryFile(); });

$('#addGalleryBtn').addEventListener('click', () => { $('#gUrl').value=''; $('#gCaption').value=''; resetGalleryFile(); openModal('galleryModal'); $('#gUrl').focus(); });
$('#galleryForm').addEventListener('submit', async e => {
  e.preventDefault();
  const caption = $('#gCaption').value.trim();
  if (galleryFiles.length) {
    for (const f of galleryFiles) {
      await api.addGallery({ url: f.src, caption: caption || prettyName(f.name) });
    }
    toast(galleryFiles.length > 1 ? `${galleryFiles.length} photos added to gallery` : 'Photo added to gallery');
  } else {
    const url = $('#gUrl').value.trim();
    if (!url) { toast('Add an image URL or upload photos from your device'); $('#gUrl').focus(); return; }
    await api.addGallery({ url, caption: caption || 'Gallery photo' });
    toast('Photo added to gallery');
  }
  closeModals(); renderGallery(); resetGalleryFile();
});
document.addEventListener('click', async e => {
  const id = e.target.closest('[data-del-gallery]')?.dataset.delGallery;
  if (id && await askConfirm('Remove this photo from the gallery?', { title: 'Remove photo', okLabel: 'Remove' })) { await api.deleteGallery(Number(id)); toast('Photo removed'); renderGallery(); }
});

/* ============ LIGHTBOX (click-to-enlarge viewer) ============ */
const lightbox = $('#lightbox');
let lbIndex = 0;
function exitCaptionEdit(){ $('#lbCaption').hidden = false; $('#lbCaptionInput').hidden = true; }
function openLightbox(id){
  const i = DB.gallery.findIndex(g => g.id === id);
  if (i < 0) return;
  lbIndex = i;
  renderLightbox();
  lightbox.hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeLightbox(){ lightbox.hidden = true; document.body.style.overflow = ''; exitCaptionEdit(); }
function renderLightbox(){
  const list = DB.gallery;
  const g = list[lbIndex];
  if (!g) { closeLightbox(); renderGallery(); return; }
  $('#lbImg').src = g.url;
  $('#lbImg').alt = g.caption;
  $('#lbCaption').textContent = g.caption;
  $('#lbCounter').textContent = `${lbIndex + 1} / ${list.length}`;
  exitCaptionEdit();
}
function stepLightbox(dir){
  const n = DB.gallery.length; if (!n) return;
  lbIndex = (lbIndex + dir + n) % n;
  renderLightbox();
}
$('#lbPrev').addEventListener('click', () => stepLightbox(-1));
$('#lbNext').addEventListener('click', () => stepLightbox(1));
$('#lbClose').addEventListener('click', closeLightbox);
lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener('keydown', e => {
  if (lightbox.hidden) return;
  if (e.target.id === 'lbCaptionInput') { if (e.key === 'Escape') { exitCaptionEdit(); } return; }
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowLeft') stepLightbox(-1);
  else if (e.key === 'ArrowRight') stepLightbox(1);
});
$('#lbEdit').addEventListener('click', () => {
  const input = $('#lbCaptionInput');
  if (!input.hidden) { input.blur(); return; }
  input.value = DB.gallery[lbIndex].caption;
  $('#lbCaption').hidden = true;
  input.hidden = false;
  input.focus(); input.select();
});
async function commitCaptionEdit(){
  const input = $('#lbCaptionInput');
  if (input.hidden) return;
  const v = input.value.trim();
  const g = DB.gallery[lbIndex];
  if (v && v !== g.caption) { await api.updateGallery(g.id, { caption: v }); toast('Caption updated'); }
  $('#lbCaption').textContent = DB.gallery[lbIndex].caption;
  exitCaptionEdit();
  renderGallery();
}
$('#lbCaptionInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
$('#lbCaptionInput').addEventListener('blur', commitCaptionEdit);
$('#lbDelete').addEventListener('click', async () => {
  const g = DB.gallery[lbIndex]; if (!g) return;
  if (!(await askConfirm(g.caption, { title: 'Delete this photo?', okLabel: 'Delete' }))) return;
  await api.deleteGallery(g.id);
  toast('Photo removed');
  if (DB.gallery.length) lbIndex = Math.min(lbIndex, DB.gallery.length - 1);
  renderLightbox(); renderGallery();
});
$('#gadminGrid').addEventListener('click', e => {
  if (e.target.closest('[data-del-gallery]')) return; /* handled by its own handler */
  const fig = e.target.closest('[data-view-gallery]');
  if (fig) openLightbox(Number(fig.dataset.viewGallery));
});

/* ============ BOOT ============ */
async function renderAll(){
  await Promise.all([renderDashboard(), renderProducts(), renderOrders(), renderInquiries(), renderCoupons(), renderGallery()]);
  renderPaymentLinks();
}
window.addEventListener('storage', event => {
  if (event.key !== window.BarakahStore.key || $('#app').getAttribute('aria-hidden') === 'true') return;
  try {
    DB.products.splice(0, DB.products.length, ...window.BarakahStore.getProducts());
    DB.orders.splice(0, DB.orders.length, ...window.BarakahStore.getOrders());
    DB.coupons.splice(0, DB.coupons.length, ...window.BarakahStore.getCoupons());
    DB.paymentLinks = window.BarakahStore.getPaymentLinks();
    nextProductId = Math.max(0, ...DB.products.map(p => p.id)) + 1;
    renderAll().catch(error => toast(`Could not refresh shared data: ${error.message}`));
  } catch (error) {
    toast(`Could not read shared data: ${error.message}`);
  }
});
