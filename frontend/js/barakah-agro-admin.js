/* =====================================================================
   BARAKAH AGRO — ADMIN PANEL
   ===================================================================== */
const taka = n => '৳' + Number(n).toLocaleString('en-IN');
const DB = {
  products:[],
  orders:[],
  coupons:[],
  paymentLinks:{ bkash:'', nagad:'', rocket:'' },
  siteContent:null,
  gallery:[]
};
let nextProductId = 1;
let nextCouponId = 1;
let nextGalleryId = 1;
let nextBannerId = 1;

const api = {
  async listProducts(){
    DB.products.splice(0, DB.products.length, ...await window.BarakahApi.request('/api/admin/products'));
    nextProductId = Math.max(0, ...DB.products.map(p => p.id)) + 1;
    return structuredClone(DB.products);
  },
  async saveProduct(p){
    const { id, ...product } = p;
    const saved = await window.BarakahApi.request(
      id ? `/api/admin/products/${id}` : '/api/admin/products',
      { method:id ? 'PUT' : 'POST', body:product }
    );
    const index = DB.products.findIndex(item => item.id === saved.id);
    if (index < 0) DB.products.push(saved);
    else DB.products[index] = saved;
    nextProductId = Math.max(nextProductId, saved.id + 1);
    return saved;
  },
  async deleteProduct(id){
    await window.BarakahApi.request(`/api/admin/products/${id}`, { method:'DELETE' });
    DB.products.splice(0, DB.products.length, ...DB.products.filter(item => item.id !== id));
  },
  async listOrders(){
    DB.orders.splice(0, DB.orders.length, ...await window.BarakahApi.request('/api/admin/orders'));
    return structuredClone(DB.orders);
  },
  async listCoupons(){
    DB.coupons.splice(0, DB.coupons.length, ...await window.BarakahApi.request('/api/admin/coupons'));
    nextCouponId = Math.max(0, ...DB.coupons.map(c => c.id)) + 1;
    return structuredClone(DB.coupons);
  },
  async saveCoupon(coupon){
    const { id, ...data } = coupon;
    const saved = await window.BarakahApi.request(
      id ? `/api/admin/coupons/${id}` : '/api/admin/coupons',
      { method:id ? 'PUT' : 'POST', body:data }
    );
    const index = DB.coupons.findIndex(item => item.id === saved.id);
    if (index < 0) DB.coupons.push(saved);
    else DB.coupons[index] = saved;
    nextCouponId = Math.max(nextCouponId, saved.id + 1);
    return saved;
  },
  async deleteCoupon(id){
    await window.BarakahApi.request(`/api/admin/coupons/${id}`, { method:'DELETE' });
    DB.coupons.splice(0, DB.coupons.length, ...DB.coupons.filter(item => item.id !== id));
  },
  async savePaymentLinks(links){
    DB.paymentLinks = await window.BarakahApi.request('/api/admin/payment-links', { method:'PUT', body:links });
  },
  async saveSiteContent(content){
    DB.siteContent = await window.BarakahApi.request('/api/admin/site-content', { method:'PUT', body:content });
  },
  async setOrderStatus(id, status){
    const updated = await window.BarakahApi.request(`/api/admin/orders/${id}/status`, { method:'PATCH', body:{ status } });
    const index = DB.orders.findIndex(order => order.id === id);
    if (index < 0) DB.orders.push(updated);
    else DB.orders[index] = updated;
    return updated;
  },
  async setInquiryStatus(id, status){
    const updated = await window.BarakahApi.request(`/api/admin/inquiries/${id}/status`, { method:'PATCH', body:{ status } });
    const index = DB.orders.findIndex(order => order.id === id);
    if (index < 0) DB.orders.push(updated);
    else DB.orders[index] = updated;
    return updated;
  },
  async listGallery(){
    DB.gallery.splice(0, DB.gallery.length, ...DB.siteContent.gallery);
    nextGalleryId = Math.max(0, ...DB.gallery.map(g => g.id)) + 1;
    return structuredClone(DB.gallery);
  },
  async saveGallery(){
    DB.gallery = await window.BarakahApi.request('/api/admin/gallery', { method:'PUT', body:DB.gallery });
    DB.siteContent.gallery = structuredClone(DB.gallery);
  },
  async addGallery(item){
    const galleryItem = { ...item, id:nextGalleryId++, cls:'gExtra' };
    DB.gallery.push(galleryItem);
    await this.saveGallery();
    return galleryItem;
  },
  async updateGallery(id, patch){
    const item = DB.gallery.find(g => g.id === id);
    if (!item) throw new Error(`Gallery photo ${id} was not found.`);
    Object.assign(item, patch);
    await this.saveGallery();
    return item;
  },
  async deleteGallery(id){
    DB.gallery = DB.gallery.filter(g => g.id !== id);
    await this.saveGallery();
  }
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
const loginForm = $('#loginForm');
const loginError = $('#loginError');
async function showAuthenticatedAdmin(){
  const data = await window.BarakahApi.loadAdmin();
  DB.products = data.products;
  DB.orders = data.orders;
  DB.coupons = data.coupons;
  DB.paymentLinks = data.paymentLinks;
  DB.siteContent = data.siteContent;
  DB.gallery = data.siteContent.gallery;
  nextProductId = Math.max(0, ...DB.products.map(item => item.id)) + 1;
  nextCouponId = Math.max(0, ...DB.coupons.map(item => item.id)) + 1;
  nextGalleryId = Math.max(0, ...DB.gallery.map(item => item.id)) + 1;
  nextBannerId = Math.max(0, ...(DB.siteContent.hero.banners?.slides || []).map(item => Number(item.id) || 0), Number(DB.siteContent.hero.banners?.side?.id) || 0) + 1;
  loginScreen.style.display = 'none';
  $('#app').removeAttribute('aria-hidden');
  await renderAll();
  renderWebsiteContentEditor();
  toast('Welcome back, Farm Manager');
}
loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  const submit = loginForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  loginError.hidden = true;
  try {
    await window.BarakahApi.login($('#loginUser').value.trim(), $('#loginPass').value);
    await showAuthenticatedAdmin();
  } catch (error) {
    loginError.textContent = `Sign-in failed: ${error.message}`;
    loginError.hidden = false;
  } finally {
    submit.disabled = false;
  }
});
$('#logoutBtn').addEventListener('click', async () => {
  try {
    await window.BarakahApi.logout();
  } catch (error) {
    toast(`Could not sign out: ${error.message}`);
    return;
  }
  loginScreen.style.display = 'flex';
  $('#app').setAttribute('aria-hidden', 'true');
});
window.addEventListener('barakah:auth-expired', () => {
  loginScreen.style.display = 'flex';
  $('#app').setAttribute('aria-hidden', 'true');
  loginError.textContent = 'Your admin session expired. Please sign in again.';
  loginError.hidden = false;
});

/* ============ SIDEBAR / NAV ============ */
const sidebar = $('#sidebar'), overlay = $('#sidebarOverlay'), hamburger = $('#hamburger');
const titles = { 'page-dashboard':'Dashboard', 'page-products':'Products & Stock', 'page-orders':'Orders', 'page-messages':'Customer Messages', 'page-coupons':'Coupons & Payments', 'page-content':'Website Content', 'page-gallery':'Gallery' };
function closeSidebar(){ sidebar.classList.remove('open'); overlay.classList.remove('show'); hamburger.setAttribute('aria-expanded','false'); }
hamburger.addEventListener('click', () => { const open = sidebar.classList.toggle('open'); overlay.classList.toggle('show', open); hamburger.setAttribute('aria-expanded', String(open)); });
overlay.addEventListener('click', closeSidebar);
function goTo(pageId){
  $$('.page').forEach(p => p.classList.toggle('active', p.id === pageId));
  $$('.side-link[data-page]').forEach(l => l.classList.toggle('active', l.dataset.page === pageId));
  $('#topbarTitle').textContent = titles[pageId] || 'Dashboard';
  if (pageId === 'page-content' && typeof renderWebsiteContentEditor === 'function') renderWebsiteContentEditor();
  closeSidebar();
  window.scrollTo({ top: 0 });
}
$$('.side-link[data-page]').forEach(l => l.addEventListener('click', () => goTo(l.dataset.page)));
document.addEventListener('click', e => { const t = e.target.closest('[data-goto]'); if (t) goTo(t.dataset.goto); });

/* ============ WEBSITE CONTENT ============ */
const websiteContentForm = $('#websiteContentForm');
let websiteLogo = '';
let bannerImageUpdates = new Map();
let bannerImageProcessing = 0;
let contentEditorDirty = false;
let contentEditorConflict = false;
function pairedContentField(label, path, values, textarea = false, customAttributes = {}){
  const control = (language, value) => {
    const fieldName = path ? `name="${path}.${language}"` : '';
    const attributes = customAttributes[language] || '';
    return textarea
      ? `<textarea ${fieldName} rows="3" ${attributes}>${esc(value)}</textarea>`
      : `<input ${fieldName} value="${esc(value)}" ${attributes}>`;
  };
  return `<div class="content-field-pair">
    <span class="content-field-title">${esc(label)}</span>
    <div class="content-language-grid">
      <label>বাংলা${control('bn', values.bn || '')}</label>
      <label>English${control('en', values.en || '')}</label>
    </div>
  </div>`;
}
function serviceEditorItem(service, index){
  return `<article class="content-item-editor" data-content-service data-id="${Number(service.id) || index + 1}">
    <div class="content-item-head"><strong>Service ${index + 1}</strong><button class="btn btn-ghost content-remove" type="button" data-remove-service>Remove</button></div>
    ${pairedContentField('Service name', '', { bn:service.bn, en:service.en }, false, { bn:'data-service-field="bn"', en:'data-service-field="en"' })}
    ${pairedContentField('Service description', '', { bn:service.bnD, en:service.enD }, true, { bn:'data-service-field="bnD"', en:'data-service-field="enD"' })}
  </article>`;
}
function storyPointEditor(point, index){
  return `<article class="content-item-editor content-point-editor" data-content-point data-id="${index + 1}">
    <div class="content-item-head"><strong>Farm promise ${index + 1}</strong><button class="btn btn-ghost content-remove" type="button" data-remove-point>Remove</button></div>
    ${pairedContentField('Statement', '', point, false, { bn:'data-point-field="bn"', en:'data-point-field="en"' })}
  </article>`;
}
function heroBannerEditorItem(banner, type, index){
  const id = Number(banner.id) || nextBannerId++;
  const isSide = type === 'side';
  return `<article class="content-item-editor hero-banner-editor-item" data-content-banner data-banner-type="${type}" data-id="${id}">
    <div class="content-item-head"><strong>${isSide ? 'Right linked banner' : `Carousel slide ${index + 1}`}</strong><button class="btn btn-ghost content-remove" type="button" data-remove-banner>Remove banner</button></div>
    <div class="banner-editor-image">
      <img data-banner-preview src="${esc(banner.image || '')}" alt="Hero banner preview" ${banner.image ? '' : 'hidden'}>
      <div class="banner-editor-empty" data-banner-empty ${banner.image ? 'hidden' : ''}>Upload a banner image to show it on the storefront.</div>
      <label class="field">Banner image
        <input type="file" accept="image/*" data-banner-image="${id}">
      </label>
    </div>
    <div class="field banner-product-field"><label for="bannerProduct${id}">Link this banner to a product</label><select id="bannerProduct${id}" data-banner-product required>
      <option value="">Select a product</option>
      ${DB.products.map(product => `<option value="${Number(product.id)}" ${Number(banner.productId) === Number(product.id) ? 'selected' : ''}>${esc(product.name || product.en || `Product ${product.id}`)}${product.en && product.name ? ` / ${esc(product.en)}` : ''}</option>`).join('')}
    </select></div>
  </article>`;
}
function renderWebsiteContentEditor(){
  contentEditorDirty = false;
  contentEditorConflict = false;
  const content = DB.siteContent;
  const { hero, productsSection, services, story, contact, branding, gallerySection } = content;
  websiteLogo = branding.logo || '';
  bannerImageUpdates = new Map();
  nextBannerId = Math.max(0, ...(hero.banners?.slides || []).map(banner => Number(banner.id) || 0), Number(hero.banners?.side?.id) || 0) + 1;
  $('#websiteContentEditor').innerHTML = `
    <section class="panel content-editor-panel">
      <div class="panel-head"><h2>Home page introduction</h2></div>
      ${pairedContentField('Main heading', 'hero.title', hero.title)}
      ${pairedContentField('Introduction', 'hero.description', hero.description, true)}
      ${pairedContentField('Call button', 'hero.callLabel', hero.callLabel)}
      ${pairedContentField('WhatsApp button', 'hero.whatsappLabel', hero.whatsappLabel)}
      <div class="content-item-list">${hero.stats.map((stat, index) => `
        <article class="content-item-editor" data-content-stat="${index}">
          <div class="field"><label>Stat value</label><input data-stat-value value="${esc(stat.value)}"></div>
          ${pairedContentField('Stat label', '', stat, false, { bn:'data-stat-field="bn"', en:'data-stat-field="en"' })}
        </article>`).join('')}</div>
      <div class="hero-banner-content-heading">
        <div><h3>Hero banner layout</h3><p>With any banner saved, the regular hero text and order buttons are hidden. Leave both areas empty to restore the normal hero.</p></div>
      </div>
      <div class="hero-banner-content-heading">
        <div><h3>Left carousel</h3><p>Add one or more image slides. Each banner links directly to the selected product.</p></div>
        <button class="btn btn-ghost" type="button" id="addHeroSlide">+ Add slide</button>
      </div>
      <div class="content-item-list" id="heroSlideList">${(hero.banners?.slides || []).map((banner, index) => heroBannerEditorItem(banner, 'slide', index)).join('')}</div>
      <div class="hero-banner-content-heading">
        <div><h3>Right product banner</h3><p>Choose one image and the product page it should open.</p></div>
        <button class="btn btn-ghost" type="button" id="addHeroSideBanner" ${hero.banners?.side ? 'hidden' : ''}>+ Add side banner</button>
      </div>
      <div class="content-item-list" id="heroSideBannerList">${hero.banners?.side ? heroBannerEditorItem(hero.banners.side, 'side', 0) : ''}</div>
    </section>
    <section class="panel content-editor-panel">
      <div class="panel-head"><h2>Products section</h2></div>
      ${pairedContentField('Section heading', 'productsSection.title', productsSection.title)}
      ${pairedContentField('Section introduction', 'productsSection.intro', productsSection.intro, true)}
    </section>
    <section class="panel content-editor-panel">
      <div class="panel-head"><h2>Services</h2></div>
      ${pairedContentField('Section heading', 'services.title', services.title)}
      ${pairedContentField('Section introduction', 'services.intro', services.intro, true)}
      <div class="content-item-list" id="contentServicesList">${services.items.map(serviceEditorItem).join('')}</div>
      <button class="btn btn-ghost" type="button" id="addContentService">+ Add service</button>
    </section>
    <section class="panel content-editor-panel">
      <div class="panel-head"><h2>Our story</h2></div>
      <div class="field content-year-field"><label for="contentStoryYear">Established year</label><input id="contentStoryYear" name="story.year" value="${esc(story.year)}" maxlength="12"></div>
      ${pairedContentField('Story badge', 'story.tagline', story.tagline)}
      ${pairedContentField('Heading', 'story.title', story.title)}
      ${pairedContentField('Story', 'story.description', story.description, true)}
      <div class="content-item-list" id="contentStoryPoints">${story.points.map(storyPointEditor).join('')}</div>
      <button class="btn btn-ghost" type="button" id="addStoryPoint">+ Add statement</button>
    </section>
    <section class="panel content-editor-panel">
      <div class="panel-head"><h2>Contact section and inquiry form</h2></div>
      ${pairedContentField('Contact heading', 'contact.title', contact.title)}
      ${pairedContentField('Contact introduction', 'contact.intro', contact.intro, true)}
      <div class="form-grid content-single-fields">
        <div class="field"><label for="contentPhone">Phone / WhatsApp</label><input id="contentPhone" name="contact.phone" value="${esc(contact.phone)}" type="tel" required></div>
        <div class="field"><label for="contentEmail">Email</label><input id="contentEmail" name="contact.email" value="${esc(contact.email)}" type="email" required></div>
      </div>
      ${pairedContentField('Farm address', 'contact.address', contact.address)}
      ${pairedContentField('Business hours', 'contact.hours', contact.hours)}
      ${pairedContentField('Inquiry form heading', 'contact.formTitle', contact.formTitle)}
      ${pairedContentField('Name field label', 'contact.nameLabel', contact.nameLabel)}
      ${pairedContentField('Phone field label', 'contact.phoneLabel', contact.phoneLabel)}
      ${pairedContentField('Product field label', 'contact.productLabel', contact.productLabel)}
      ${pairedContentField('Message field label', 'contact.messageLabel', contact.messageLabel)}
      ${pairedContentField('Name placeholder', 'contact.namePlaceholder', contact.namePlaceholder)}
      ${pairedContentField('Phone placeholder', 'contact.phonePlaceholder', contact.phonePlaceholder)}
      ${pairedContentField('Message placeholder', 'contact.messagePlaceholder', contact.messagePlaceholder)}
      ${pairedContentField('Submit button', 'contact.submitLabel', contact.submitLabel)}
      ${pairedContentField('Inquiry validation message', 'contact.errorMessage', contact.errorMessage)}
      ${pairedContentField('Inquiry success message', 'contact.successMessage', contact.successMessage)}
      ${pairedContentField('Phone label', 'contact.phoneCaption', contact.phoneCaption)}
      ${pairedContentField('Email label', 'contact.emailCaption', contact.emailCaption)}
      ${pairedContentField('Address label', 'contact.addressCaption', contact.addressCaption)}
      ${pairedContentField('Opening-hours label', 'contact.hoursCaption', contact.hoursCaption)}
    </section>
    <section class="panel content-editor-panel">
      <div class="panel-head"><h2>Logo, footer and social links</h2></div>
      <div class="content-logo-row">
        <img id="siteLogoPreview" src="${esc(websiteLogo || 'barakah-logo-profile-circle.png')}" alt="Website logo preview">
        <div class="field"><label for="siteLogoFile">Upload website logo</label><input class="file-input" id="siteLogoFile" type="file" accept="image/*"><button class="btn btn-ghost" type="button" id="clearSiteLogo">Use original logo</button></div>
      </div>
      ${pairedContentField('Farm name', 'branding.name', branding.name)}
      ${pairedContentField('Footer tagline', 'branding.tagline', branding.tagline)}
      ${pairedContentField('Copyright line', 'branding.copyright', branding.copyright)}
      <div class="form-grid content-single-fields">
        <div class="field"><label for="contentFacebook">Facebook page URL</label><input id="contentFacebook" name="branding.social.facebook" type="url" value="${esc(branding.social.facebook)}" required></div>
        <div class="field"><label for="contentInstagram">Instagram page URL</label><input id="contentInstagram" name="branding.social.instagram" type="url" value="${esc(branding.social.instagram)}" required></div>
        <div class="field full"><label for="contentYoutube">YouTube page URL</label><input id="contentYoutube" name="branding.social.youtube" type="url" value="${esc(branding.social.youtube)}" required></div>
      </div>
    </section>`;
  $('#websiteContentEditor').insertAdjacentHTML('beforeend', `
    <section class="panel content-editor-panel">
      <div class="panel-head"><h2>Gallery section heading</h2></div>
      ${pairedContentField('Section heading', 'gallerySection.title', gallerySection.title)}
      ${pairedContentField('Section introduction', 'gallerySection.intro', gallerySection.intro, true)}
    </section>`);
}
function readContentField(form, name){
  const field = form.elements.namedItem(name);
  if (!field) throw new Error(`Content field ${name} is missing.`);
  return field.value.trim();
}
function readContentPair(form, path){
  return { bn:readContentField(form, `${path}.bn`), en:readContentField(form, `${path}.en`) };
}
function renderSiteLogoPreview(){
  $('#siteLogoPreview').src = websiteLogo || 'barakah-logo-profile-circle.png';
}
websiteContentForm.addEventListener('click', event => {
  if (event.target.closest('[data-remove-service],[data-remove-point],[data-remove-banner],#addContentService,#addStoryPoint,#addHeroSlide,#addHeroSideBanner,#clearSiteLogo')) contentEditorDirty = true;
  if (event.target.closest('[data-remove-service]')) event.target.closest('[data-content-service]').remove();
  if (event.target.closest('[data-remove-point]')) event.target.closest('[data-content-point]').remove();
  if (event.target.closest('[data-remove-banner]')) {
    const row = event.target.closest('[data-content-banner]');
    bannerImageUpdates.delete(Number(row.dataset.id));
    if (row.dataset.bannerType === 'side') $('#addHeroSideBanner').hidden = false;
    row.remove();
  }
  if (event.target.closest('#addContentService')) {
    const list = $('#contentServicesList');
    list.insertAdjacentHTML('beforeend', serviceEditorItem({ id:Date.now(), bn:'', en:'', bnD:'', enD:'' }, list.children.length));
  }
  if (event.target.closest('#addStoryPoint')) {
    const list = $('#contentStoryPoints');
    list.insertAdjacentHTML('beforeend', storyPointEditor({ bn:'', en:'' }, list.children.length));
  }
  if (event.target.closest('#addHeroSlide')) {
    const list = $('#heroSlideList');
    list.insertAdjacentHTML('beforeend', heroBannerEditorItem({ id:nextBannerId++, image:'', productId:'' }, 'slide', list.children.length));
  }
  if (event.target.closest('#addHeroSideBanner')) {
    const list = $('#heroSideBannerList');
    if (!list.querySelector('[data-content-banner]')) {
      list.insertAdjacentHTML('beforeend', heroBannerEditorItem({ id:nextBannerId++, image:'', productId:'' }, 'side', 0));
      $('#addHeroSideBanner').hidden = true;
    }
  }
  if (event.target.closest('#clearSiteLogo')) {
    websiteLogo = '';
    $('#siteLogoFile').value = '';
    renderSiteLogoPreview();
  }
});
websiteContentForm.addEventListener('input', () => { contentEditorDirty = true; });
websiteContentForm.addEventListener('change', async event => {
  const bannerInput = event.target.closest('[data-banner-image]');
  if (bannerInput && bannerInput.files?.[0]) {
    contentEditorDirty = true;
    const row = bannerInput.closest('[data-content-banner]');
    const saveButton = websiteContentForm.querySelector('button[type="submit"]');
    bannerImageProcessing += 1;
    saveButton.disabled = true;
    try {
      const image = await readImageScaled(bannerInput.files[0]);
      bannerImageUpdates.set(Number(row.dataset.id), image);
      row.querySelector('[data-banner-preview]').src = image;
      row.querySelector('[data-banner-preview]').hidden = false;
      row.querySelector('[data-banner-empty]').hidden = true;
    } catch (error) {
      toast(`Could not load hero banner: ${error.message}`);
      bannerInput.value = '';
    } finally {
      bannerImageProcessing -= 1;
      saveButton.disabled = bannerImageProcessing > 0;
    }
    return;
  }
  if (event.target.id !== 'siteLogoFile' || !event.target.files?.[0]) return;
  contentEditorDirty = true;
  try {
    websiteLogo = await readImageScaled(event.target.files[0]);
    renderSiteLogoPreview();
  } catch (error) {
    toast(`Could not load logo: ${error.message}`);
    event.target.value = '';
  }
});
websiteContentForm.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  try {
    if (contentEditorConflict) throw new Error('Website content changed in another tab. Reopen this page before saving to avoid overwriting those changes.');
    if (bannerImageProcessing) throw new Error('Wait for hero banner images to finish processing before saving.');
    const content = structuredClone(DB.siteContent);
    for (const [section, keys] of Object.entries({
      hero:['title','description','callLabel','whatsappLabel'],
      productsSection:['title','intro'],
      services:['title','intro'],
      story:['tagline','title','description'],
      contact:['title','intro','formTitle','nameLabel','phoneLabel','productLabel','messageLabel','namePlaceholder','phonePlaceholder','messagePlaceholder','submitLabel','errorMessage','successMessage','phoneCaption','emailCaption','addressCaption','hoursCaption'],
      branding:['name','tagline','copyright'],
      gallerySection:['title','intro']
    })) {
      for (const key of keys) content[section][key] = readContentPair(form, `${section}.${key}`);
    }
    content.story.year = readContentField(form, 'story.year');
    content.services.items = $$('#contentServicesList [data-content-service]').map((row, index) => ({
      id:Number(row.dataset.id) || index + 1,
      bn:row.querySelector('[data-service-field="bn"]').value.trim(),
      en:row.querySelector('[data-service-field="en"]').value.trim(),
      bnD:row.querySelector('[data-service-field="bnD"]').value.trim(),
      enD:row.querySelector('[data-service-field="enD"]').value.trim()
    }));
    content.story.points = $$('#contentStoryPoints [data-content-point]').map(row => ({
      bn:row.querySelector('[data-point-field="bn"]').value.trim(),
      en:row.querySelector('[data-point-field="en"]').value.trim()
    }));
    content.hero.stats = $$('#websiteContentEditor [data-content-stat]').map((row, index) => ({
      value:row.querySelector('[data-stat-value]').value.trim(),
      bn:row.querySelector('[data-stat-field="bn"]').value.trim(),
      en:row.querySelector('[data-stat-field="en"]').value.trim(),
      id:index + 1
    }));
    const savedBanners = new Map([
      ...(DB.siteContent.hero.banners?.slides || []),
      ...(DB.siteContent.hero.banners?.side ? [DB.siteContent.hero.banners.side] : [])
    ].map(banner => [Number(banner.id), banner]));
    const readBanner = row => {
      const id = Number(row.dataset.id);
      const image = bannerImageUpdates.get(id) || savedBanners.get(id)?.image || '';
      if (!image) throw new Error(`Upload an image for ${row.querySelector('.content-item-head strong').textContent}.`);
      const productId = Number(row.querySelector('[data-banner-product]').value);
      if (!Number.isSafeInteger(productId) || !DB.products.some(product => Number(product.id) === productId)) {
        throw new Error(`Select a valid product for ${row.querySelector('.content-item-head strong').textContent}.`);
      }
      return { id, image, productId };
    };
    content.hero.banners = {
      slides:$$('#heroSlideList [data-content-banner]').map(readBanner),
      side:$('#heroSideBannerList [data-content-banner]') ? readBanner($('#heroSideBannerList [data-content-banner]')) : null
    };
    content.contact.phone = readContentField(form, 'contact.phone');
    content.contact.email = readContentField(form, 'contact.email');
    content.branding.logo = websiteLogo;
    for (const provider of ['facebook','instagram','youtube']) {
      const socialUrl = readContentField(form, `branding.social.${provider}`);
      if (!socialUrl.startsWith('https://')) throw new Error(`${provider} links must use HTTPS.`);
      content.branding.social[provider] = socialUrl;
    }
    await api.saveSiteContent(content);
    renderWebsiteContentEditor();
    toast('Website content saved');
  } catch (error) {
    toast(`Could not save website content: ${error.message}`);
  }
});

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
  const links = DB.paymentLinks;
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
  $('#gadminGrid').innerHTML = list.length ? list.map(g => `
    <figure class="gadmin-item" data-view-gallery="${g.id}">
      <img src="${esc(g.image)}" alt="${esc(g.en)}" loading="lazy" title="Click to enlarge">
      <figcaption><span>${esc(g.bn)}</span><small>${esc(g.en)}</small></figcaption>
      <div class="gadmin-actions">
        <button class="gadmin-edit" type="button" data-edit-gallery="${g.id}" aria-label="Edit photo and captions">✏️</button>
        <button class="gadmin-del" type="button" data-del-gallery="${g.id}" aria-label="Delete photo">✕</button>
      </div>
    </figure>`).join('') : '<p class="table-empty">No gallery photos yet. Add a photo to show it on the website.</p>';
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
  if (!file.type.startsWith('image/')) return Promise.reject(new Error('Choose an image file.'));
  if (file.size > 12 * 1024 * 1024) return Promise.reject(new Error('Choose an image smaller than 12 MB.'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the file'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX = 1100;
        const scale = Math.min(1, MAX / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const context = canvas.getContext('2d');
        if (!context) { reject(new Error('Could not prepare the image for saving')); return; }
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        } catch (error) {
          reject(new Error(`Could not compress the image: ${error.message}`));
        }
      };
      img.onerror = () => reject(new Error('That file is not a readable image'));
      img.src = String(reader.result);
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
    catch (err) { toast(`Skipped ${file.name}: ${err.message}`); }
  }
  $('#gFilePreviewList').innerHTML = galleryFiles.map(f => `<img src="${f.src}" alt="${esc(f.name)}" title="${esc(f.name)}">`).join('');
  $('#gFilePreview').hidden = galleryFiles.length === 0;
  $('#gUrl').value = '';
});
$('#gFileClear').addEventListener('click', resetGalleryFile);
$('#gUrl').addEventListener('input', () => { if ($('#gUrl').value.trim()) resetGalleryFile(); });

function openGalleryEditor(item = null){
  $('#galleryModalTitle').textContent = item ? 'Edit photo' : 'Add photo';
  $('#gallerySaveBtn').textContent = item ? 'Save changes' : 'Add photo';
  $('#gId').value = item ? item.id : '';
  $('#gUrl').value = '';
  $('#gCaptionBn').value = item?.bn || '';
  $('#gCaptionEn').value = item?.en || '';
  resetGalleryFile();
  $('#gFile').multiple = !item;
  openModal('galleryModal');
  $('#gCaptionBn').focus();
}
$('#addGalleryBtn').addEventListener('click', () => openGalleryEditor());
$('#galleryForm').addEventListener('submit', async e => {
  e.preventDefault();
  const id = Number($('#gId').value);
  const bn = $('#gCaptionBn').value.trim();
  const en = $('#gCaptionEn').value.trim();
  try {
    if (id) {
      const current = DB.gallery.find(item => item.id === id);
      if (!current) throw new Error(`Gallery photo ${id} was not found.`);
      const image = galleryFiles[0]?.src || $('#gUrl').value.trim() || current.image;
      await api.updateGallery(id, { image, bn:bn || current.bn, en:en || current.en });
      toast('Photo and captions updated');
    } else if (galleryFiles.length) {
      for (const file of galleryFiles) {
        await api.addGallery({
          image:file.src,
          bn:bn || prettyName(file.name),
          en:en || prettyName(file.name)
        });
      }
      toast(galleryFiles.length > 1 ? `${galleryFiles.length} photos added to gallery` : 'Photo added to gallery');
    } else {
      const image = $('#gUrl').value.trim();
      if (!image) { toast('Add an image URL or upload a photo from your device'); $('#gUrl').focus(); return; }
      if (!bn && !en) { toast('Add a caption in Bangla or English'); $('#gCaptionBn').focus(); return; }
      await api.addGallery({ image, bn:bn || en, en:en || bn });
      toast('Photo added to gallery');
    }
    closeModals();
    await renderGallery();
    resetGalleryFile();
  } catch (error) {
    toast(`Could not save gallery photo: ${error.message}`);
  }
});
document.addEventListener('click', async e => {
  const id = e.target.closest('[data-del-gallery]')?.dataset.delGallery;
  if (id && await askConfirm('Remove this photo from the gallery?', { title: 'Remove photo', okLabel: 'Remove' })) {
    try { await api.deleteGallery(Number(id)); toast('Photo removed'); await renderGallery(); }
    catch (error) { toast(`Could not remove photo: ${error.message}`); }
  }
});
$('#gadminGrid').addEventListener('click', event => {
  const button = event.target.closest('[data-edit-gallery]');
  if (button) openGalleryEditor(DB.gallery.find(item => item.id === Number(button.dataset.editGallery)));
});

/* ============ LIGHTBOX (click-to-enlarge viewer) ============ */
const lightbox = $('#lightbox');
let lbIndex = 0;
function openLightbox(id){
  const i = DB.gallery.findIndex(g => g.id === id);
  if (i < 0) return;
  lbIndex = i;
  renderLightbox();
  lightbox.hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeLightbox(){ lightbox.hidden = true; document.body.style.overflow = ''; }
function renderLightbox(){
  const list = DB.gallery;
  const g = list[lbIndex];
  if (!g) { closeLightbox(); renderGallery(); return; }
  $('#lbImg').src = g.image;
  $('#lbImg').alt = g.en;
  $('#lbCaption').textContent = [g.bn, g.en].filter(Boolean).join(' / ');
  $('#lbCounter').textContent = `${lbIndex + 1} / ${list.length}`;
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
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowLeft') stepLightbox(-1);
  else if (e.key === 'ArrowRight') stepLightbox(1);
});
$('#lbEdit').addEventListener('click', () => {
  const item = DB.gallery[lbIndex];
  if (!item) return;
  closeLightbox();
  openGalleryEditor(item);
});
$('#lbDelete').addEventListener('click', async () => {
  const g = DB.gallery[lbIndex]; if (!g) return;
  if (!(await askConfirm([g.bn, g.en].filter(Boolean).join(' / '), { title: 'Delete this photo?', okLabel: 'Delete' }))) return;
  try {
    await api.deleteGallery(g.id);
    toast('Photo removed');
    if (DB.gallery.length) lbIndex = Math.min(lbIndex, DB.gallery.length - 1);
    renderLightbox(); await renderGallery();
  } catch (error) {
    toast(`Could not remove photo: ${error.message}`);
  }
});
$('#gadminGrid').addEventListener('click', e => {
  if (e.target.closest('[data-del-gallery],[data-edit-gallery]')) return;
  const fig = e.target.closest('[data-view-gallery]');
  if (fig) openLightbox(Number(fig.dataset.viewGallery));
});

/* ============ BOOT ============ */
async function renderAll(){
  await Promise.all([renderDashboard(), renderProducts(), renderOrders(), renderInquiries(), renderCoupons(), renderGallery()]);
  renderPaymentLinks();
}
window.addEventListener('focus', async () => {
  if ($('#app').getAttribute('aria-hidden') === 'true') return;
  try {
    const data = await window.BarakahApi.loadAdmin();
    const contentChanged = JSON.stringify(data.siteContent) !== JSON.stringify(DB.siteContent);
    if (contentChanged && $('#page-content').classList.contains('active') && contentEditorDirty) {
      contentEditorConflict = true;
      toast('Website content changed in another tab. Reopen Website Content before saving.');
      return;
    }
    Object.assign(DB, {
      products:data.products,
      orders:data.orders,
      coupons:data.coupons,
      paymentLinks:data.paymentLinks,
      siteContent:data.siteContent,
      gallery:data.siteContent.gallery
    });
    if (contentChanged && $('#page-content').classList.contains('active')) renderWebsiteContentEditor();
    await renderAll();
  } catch (error) {
    toast(`Could not refresh dashboard data: ${error.message}`);
  }
});
window.BarakahApi.checkSession().then(session => {
  if (session.authenticated) return showAuthenticatedAdmin();
}).catch(error => {
  loginError.textContent = `Backend is not available: ${error.message}`;
  loginError.hidden = false;
});
