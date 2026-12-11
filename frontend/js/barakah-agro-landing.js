;(async () => {
  try {
    await window.BarakahStore.ready;
  } catch (error) {
    const notice = document.createElement('p');
    notice.setAttribute('role', 'alert');
    notice.style.cssText = 'position:fixed;z-index:9999;inset:1rem 1rem auto;padding:1rem;background:#fff0ef;color:#762d25;border:1px solid #d88;border-radius:8px';
    notice.textContent = `The farm website could not connect to its backend: ${error.message}`;
    document.body.prepend(notice);
    console.error('Could not load storefront data:', error);
    return;
  }
/* ---------- Bilingual toggle (BN default) ---------- */
const btnBn = document.getElementById('btnBn');
const btnEn = document.getElementById('btnEn');
let activeLang = 'bn';
let currentSuccessOrder = null;
function updateStaticOrderLabels(){
  if (!window.BarakahStore.isStaticMode()) return;
  const labels = [
    ['#cartSubmitBtn span', 'হোয়াটসঅ্যাপে অর্ডার পাঠান', 'Send order on WhatsApp'],
    ['#contactSubmitLabel', 'হোয়াটসঅ্যাপে পাঠান', 'Send on WhatsApp']
  ];
  labels.forEach(([selector, bn, en]) => {
    const label = document.querySelector(selector);
    label.dataset.bn = bn;
    label.dataset.en = en;
    label.textContent = activeLang === 'en' ? en : bn;
  });
  const note = document.querySelector('.cart-note');
  note.dataset.bn = 'WhatsApp-এ খোলা বার্তাটি দেখে Send চাপলে অর্ডারটি যাবে।';
  note.dataset.en = 'Review the WhatsApp message and press Send to place your order.';
  note.textContent = activeLang === 'en' ? note.dataset.en : note.dataset.bn;
  document.querySelectorAll('a[href="barakah-agro-admin.html"]').forEach(link => { link.hidden = true; });
}
function setLang(lang){
  activeLang = lang;
  document.querySelectorAll('[data-en][data-bn]').forEach(el => {
    el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.bn;
  });
  document.querySelectorAll('[data-en-ph][data-bn-ph]').forEach(el => {
    el.placeholder = lang === 'en' ? el.dataset.enPh : el.dataset.bnPh;
  });
  document.documentElement.lang = lang === 'en' ? 'en' : 'bn';
  btnBn.classList.toggle('active', lang === 'bn');
  btnEn.classList.toggle('active', lang === 'en');
  if (typeof applyWebsiteContent === 'function') applyWebsiteContent();
  updateStaticOrderLabels();
  if (typeof refreshAddressOptions === 'function') refreshAddressOptions();
  if (typeof renderProductGrid === 'function') renderProductGrid();
  if (typeof renderCart === 'function') renderCart();
  if (selectedProductId !== null && document.getElementById('orderModal').classList.contains('open')) {
    const product = products.find(item => item.id === selectedProductId);
    if (!product) return;
    document.getElementById('omName').textContent = lang === 'en' ? product.en : product.bn;
    document.getElementById('omDesc').textContent = lang === 'en' ? product.enD : product.bnD;
    document.getElementById('omImg').alt = lang === 'en' ? product.en : product.bn;
    document.getElementById('omPrice').textContent = product.num === null ? (lang === 'en' ? 'Price to be confirmed' : 'দাম নিশ্চিত হবে') : `${formatTaka(product.num)} / ${product.un}`;
    updateOrderTotal();
  }
  if (currentSuccessOrder) renderOrderSuccess(currentSuccessOrder, lang);
  renderOrderNotifications();
}
btnBn.addEventListener('click', () => setLang('bn'));
btnEn.addEventListener('click', () => setLang('en'));

/* ---------- Mobile menu ---------- */
const burger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
burger.addEventListener('click', () => {
  const open = mobileMenu.style.display === 'block';
  mobileMenu.style.display = open ? 'none' : 'block';
  burger.setAttribute('aria-expanded', String(!open));
});
mobileMenu.addEventListener('click', e => {
  if (e.target.tagName !== 'A') return;
  mobileMenu.style.display = 'none';
  burger.setAttribute('aria-expanded', 'false');
});

/* ---------- Product search and categories ---------- */
const navSearch = document.getElementById('navSearch');
const productSearchForm = document.getElementById('productSearchForm');
const productSearchInput = document.getElementById('productSearchInput');
const productSearchSuggestions = document.getElementById('productSearchSuggestions');
const productCategories = document.getElementById('productCategories');
const productCategoryLabels = {
  Dairy:{ bn:'দুগ্ধজাত পণ্য', en:'Dairy' },
  Poultry:{ bn:'হাঁস-মুরগি', en:'Poultry' },
  Vegetables:{ bn:'শাকসবজি ও ফল', en:'Vegetables & Fruits' },
  Livestock:{ bn:'গবাদি পশু', en:'Livestock' },
  Pantry:{ bn:'খামারের খাবার', en:'Farm Pantry' },
  Crops:{ bn:'ফসল ও সার', en:'Crops & Fertilizer' }
};
let activeProductCategory = 'all';
let selectedSearchProductId = null;
function localizedCategory(category){
  const labels = productCategoryLabels[category];
  return labels ? labels[activeLang] : category;
}
function normalizeSearchText(value){
  return String(value || '').trim().toLocaleLowerCase();
}
function closeProductSearch(){
  productSearchSuggestions.hidden = true;
}
productSearchForm.addEventListener('submit', event => {
  event.preventDefault();
  const firstProduct = productSearchSuggestions.querySelector('[data-search-product]');
  if (firstProduct) selectSearchProduct(Number(firstProduct.dataset.searchProduct));
  else if (!productSearchInput.value.trim()) productSearchInput.focus();
});
productSearchInput.addEventListener('input', () => {
  selectedSearchProductId = null;
  renderProductGrid();
});
productSearchInput.addEventListener('focus', updateProductSuggestions);
productSearchInput.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeProductSearch();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    const firstSuggestion = productSearchSuggestions.querySelector('[data-search-product]');
    if (firstSuggestion) selectSearchProduct(Number(firstSuggestion.dataset.searchProduct));
  }
});
productSearchSuggestions.addEventListener('click', event => {
  const productSuggestion = event.target.closest('[data-search-product]');
  if (productSuggestion) {
    selectSearchProduct(Number(productSuggestion.dataset.searchProduct));
    return;
  }
  const categorySuggestion = event.target.closest('[data-search-category]');
  if (categorySuggestion) selectProductCategory(categorySuggestion.dataset.searchCategory);
});
productCategories.addEventListener('click', event => {
  const categoryButton = event.target.closest('[data-product-category]');
  if (categoryButton) selectProductCategory(categoryButton.dataset.productCategory);
});
document.addEventListener('click', event => {
  if (!navSearch.contains(event.target)) closeProductSearch();
});
function selectProductCategory(category){
  activeProductCategory = category;
  selectedSearchProductId = null;
  productSearchInput.value = '';
  renderProductGrid();
  closeProductSearch();
}
function selectSearchProduct(id){
  const product = products.find(item => item.id === id);
  if (!product) return;
  activeProductCategory = 'all';
  selectedSearchProductId = id;
  productSearchInput.value = activeLang === 'en' ? product.en : product.bn;
  renderProductGrid();
  closeProductSearch();
  document.getElementById('products').scrollIntoView({ behavior:'smooth', block:'start' });
}
function renderProductCategories(){
  const categories = [...new Set(products.map(product => product.cat))];
  const allLabel = activeLang === 'en' ? 'All products' : 'সব পণ্য';
  productCategories.innerHTML = [
    `<button class="product-category${activeProductCategory === 'all' ? ' active' : ''}" type="button" data-product-category="all" aria-pressed="${activeProductCategory === 'all'}">${allLabel}</button>`,
    ...categories.map(category => `<button class="product-category${activeProductCategory === category ? ' active' : ''}" type="button" data-product-category="${escapeHtml(category)}" aria-pressed="${activeProductCategory === category}">${escapeHtml(localizedCategory(category))}</button>`)
  ].join('');
}
function updateProductSuggestions(){
  const query = normalizeSearchText(productSearchInput.value);
  if (!query) {
    productSearchSuggestions.hidden = true;
    productSearchSuggestions.innerHTML = '';
    return;
  }
  const matchingProducts = products
    .filter(product => [product.bn, product.en, product.cat, localizedCategory(product.cat)].some(value => normalizeSearchText(value).includes(query)))
    .sort((a, b) => {
      const aStarts = [a.bn, a.en].some(value => normalizeSearchText(value).startsWith(query));
      const bStarts = [b.bn, b.en].some(value => normalizeSearchText(value).startsWith(query));
      return Number(bStarts) - Number(aStarts);
    })
    .slice(0, 6);
  const matchingCategories = [...new Set(products.map(product => product.cat))]
    .filter(category => [category, localizedCategory(category)].some(value => normalizeSearchText(value).includes(query)));
  const categorySuggestions = matchingCategories.map(category => `
    <button class="product-search-suggestion category-suggestion" type="button" role="option" data-search-category="${escapeHtml(category)}">
      <span class="suggestion-type">${activeLang === 'en' ? 'Category' : 'ক্যাটাগরি'}</span>
      <strong>${escapeHtml(localizedCategory(category))}</strong>
    </button>`).join('');
  const productSuggestions = matchingProducts.map(product => `
    <button class="product-search-suggestion" type="button" role="option" data-search-product="${product.id}">
      <span><strong>${escapeHtml(activeLang === 'en' ? product.en : product.bn)}</strong><small>${escapeHtml(localizedCategory(product.cat))}</small></span>
      <span class="suggestion-arrow" aria-hidden="true">↗</span>
    </button>`).join('');
  const noMatches = !categorySuggestions && !productSuggestions
    ? `<p class="product-search-empty">${activeLang === 'en' ? 'No matching products or categories.' : 'মিল থাকা পণ্য বা ক্যাটাগরি পাওয়া যায়নি।'}</p>`
    : '';
  productSearchSuggestions.innerHTML = `${categorySuggestions}${productSuggestions}${noMatches}`;
  productSearchSuggestions.hidden = false;
}

/* ---------- Products (rendered from data so BN/EN toggle stays in sync) ---------- */
const U = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`;
const productDecorations = [
  { bn:'খাঁটি গরুর দুধ', en:"Pure Cow's Milk", bnD:'সকালের ফোটানো দুধ, প্রতিদিন সকালে ডেলিভারি', enD:'Fresh-boiled milk, delivered every morning', price:'৳ ৮৫ / লিটার', priceEn:'৳ 85 / L', num:85, un:'L', img:U('1550583724-b2692b85b150'),
    icon:'<path d="M30 18h24v10l6 10v30a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6V38l6-10z" fill="none" stroke="#173F2C" stroke-width="3.4" stroke-linejoin="round"/><line x1="27" y1="46" x2="57" y2="46" stroke="#D9A62E" stroke-width="3.4"/>' },
  { bn:'খামারের ডিম', en:'Farm Eggs', bnD:'দেশি মুরগির তাজা লাল ডিম', enD:'Fresh country-hen brown eggs', price:'৳ ১৫ / টি', priceEn:'৳ 15 / pc', num:15, un:'pc', img:U('1582722872445-44dc5f7e3c3f'),
    icon:'<path d="M42 14c10 0 16 14 16 26a16 14 0 0 1-32 0c0-12 6-26 16-26z" fill="none" stroke="#173F2C" stroke-width="3.4" stroke-linejoin="round"/>' },
  { bn:'দেশি মুরগি', en:'Country Chicken', bnD:'মুক্ত-বিচরণ মুরগি, প্রতি কেজি', enD:'Free-range country chicken, per kg', price:'৳ ৪৮০ / কেজি', priceEn:'৳ 480 / kg', num:480, un:'kg', img:U('1548550023-2bdb3c5beed7'),
    icon:'<circle cx="40" cy="34" r="13" fill="none" stroke="#173F2C" stroke-width="3.2"/><circle cx="57" cy="22" r="7" fill="none" stroke="#173F2C" stroke-width="3.2"/><path d="M52 15l3-6 3 6M27 34l-9 4 9 5" stroke="#D9A62E" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
  { bn:'অর্গানিক শাকসবজি', en:'Organic Vegetables', bnD:'প্রাকৃতিক সারে ফলানো মৌসুমি সবজি', enD:'Seasonal vegetables grown with natural compost', price:'মৌসুম অনুযায়ী', priceEn:'Seasonal rates', num:null, un:'kg', img:U('1540420773420-3366772f4999'),
    icon:'<path d="M42 62c-14 0-22-9-22-22 14 0 26 6 30 20M42 62c0-16 8-28 22-32-2 16-8 26-22 32z" fill="none" stroke="#173F2C" stroke-width="3.2" stroke-linejoin="round"/>' },
  { bn:'খামারি গরু', en:'Farm-Raised Cattle', bnD:'সুস্থ-সবল গরু, কুরবানি ও দৈনন্দিন', enD:'Healthy cattle for Qurbani and daily needs', price:'দরদাম করুন', priceEn:'Negotiable', num:null, un:'pc', img:U('1570042225831-d98fa7577f1e'),
    icon:'<ellipse cx="42" cy="40" rx="20" ry="12" fill="none" stroke="#173F2C" stroke-width="3.2"/><circle cx="24" cy="34" r="8" fill="none" stroke="#173F2C" stroke-width="3.2"/><path d="M18 28l-4-6M30 28l4-6" stroke="#D9A62E" stroke-width="3" stroke-linecap="round"/>' },
  { bn:'খাঁটি মধু', en:'Pure Honey', bnD:'সুন্দরবনের চাষের মধু (সীমিত)', enD:'Sundarbans-origin honey (limited stock)', price:'৳ ৬৫০ / কেজি', priceEn:'৳ 650 / kg', num:650, un:'kg', img:U('1587049352846-4a222e784d38'),
    icon:'<path d="M30 26h24l6 12-6 24a6 6 0 0 1-6 5H36a6 6 0 0 1-6-5l-6-24z" fill="none" stroke="#173F2C" stroke-width="3.2" stroke-linejoin="round"/><line x1="28" y1="40" x2="56" y2="40" stroke="#D9A62E" stroke-width="3.2"/>' },
  { bn:'গরুর ঘি', en:'Ghee (Clarified Butter)', bnD:'নিজস্ব দুধের বিশুদ্ধ ঘি', enD:'Pure ghee made from our own milk', price:'৳ ১২০০ / কেজি', priceEn:'৳ 1,200 / kg', num:1200, un:'kg', img:U('1589985270826-4b7bb135bc9d'),
    icon:'<path d="M28 30h28v34a6 6 0 0 1-6 6H34a6 6 0 0 1-6-6z" fill="none" stroke="#173F2C" stroke-width="3.2" stroke-linejoin="round"/><path d="M34 30v-8h16v8" fill="none" stroke="#D9A62E" stroke-width="3.2" stroke-linejoin="round"/>' },
  { bn:'জৈব সার', en:'Organic Compost', bnD:'কেঁচো সার ও গোবর সার, বাগানের জন্য', enD:'Vermicompost &amp; cow-dung manure for gardens', price:'৳ ২০ / কেজি', priceEn:'৳ 20 / kg', num:20, un:'kg', img:U('1416879595882-3373a0480b5b'),
    icon:'<path d="M42 16c-8 10-16 12-16 24a16 16 0 0 0 32 0c0-12-8-14-16-24z" fill="none" stroke="#173F2C" stroke-width="3.2" stroke-linejoin="round"/>' },
  { bn:'খাঁটি দই', en:'Pure Curd (Doi)', bnD:'নিজেদের দুধে তৈরি প্রাকৃতিক দই', enD:'Naturally set curd from our own milk', price:'৳ ১২০ / কেজি', priceEn:'৳ 120 / kg', num:120, un:'kg', img:U('1488477181946-6428a0291777'),
    icon:'<path d="M26 34h32v22a14 10 0 0 1-32 0z" fill="none" stroke="#173F2C" stroke-width="3.2" stroke-linejoin="round"/><line x1="22" y1="34" x2="62" y2="34" stroke="#D9A62E" stroke-width="3.4" stroke-linecap="round"/>' },
  { bn:'দেশি হাঁস', en:'Country Duck', bnD:'মুক্ত-বিচরণ হাঁস ও হাঁসের ডিম', enD:'Free-range ducks and duck eggs', price:'৳ ৪৫০ / কেজি', priceEn:'৳ 450 / kg', num:450, un:'kg', img:U('1552728089-57bdde30beb3'),
    icon:'<ellipse cx="38" cy="44" rx="16" ry="10" fill="none" stroke="#173F2C" stroke-width="3.2"/><path d="M52 40l14-8-4 10 6 2-16 4z" fill="none" stroke="#D9A62E" stroke-width="3" stroke-linejoin="round"/>' },
  { bn:'মৌসুমি ফল', en:'Seasonal Fruits', bnD:'খামারের আম, পেঁপে, কলা ও কাঁঠাল', enD:'Farm mango, papaya, banana and more', price:'মৌসুম অনুযায়ী', priceEn:'Seasonal rates', num:null, un:'kg', img:U('1610832958506-aa56368176cf'),
    icon:'<circle cx="36" cy="46" r="12" fill="none" stroke="#173F2C" stroke-width="3.2"/><circle cx="54" cy="36" r="9" fill="none" stroke="#173F2C" stroke-width="3.2"/><path d="M40 32c2-8 10-10 16-10" fill="none" stroke="#D9A62E" stroke-width="3" stroke-linecap="round"/>' },
  { bn:'জৈব চাল', en:'Organic Rice', bnD:'অটো চাল ও ধানের তুষ সহ, সরাসরি চাষাবাদ থেকে', enD:'Organic paddy rice, straight from our fields', price:'৳ ৭০ / কেজি', priceEn:'৳ 70 / kg', num:70, un:'kg', img:U('1536304929831-ee1ca9d44906'),
    icon:'<path d="M28 20v44M42 20v44M56 20v44M28 32h28M28 46h28" stroke="#173F2C" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M28 20c7-6 21-6 28 0" fill="none" stroke="#D9A62E" stroke-width="3.2" stroke-linecap="round"/>' }
];
const defaultProductIcon = '<circle cx="42" cy="42" r="25" fill="none" stroke="#173F2C" stroke-width="3.2"/><path d="M42 25v34M25 42h34" stroke="#D9A62E" stroke-width="3.2" stroke-linecap="round"/>';
function productsFromSharedStore(){
  const decorations = new Map(productDecorations.map((product, index) => [index + 1, product]));
  return window.BarakahStore.getProducts().map(saved => {
    const visual = decorations.get(saved.id);
    const num = saved.price === null || !Number.isFinite(Number(saved.price)) ? null : Number(saved.price);
    const unit = saved.unit || visual?.un || 'pc';
    const unitBn = { litre:'লিটার', kg:'কেজি', pc:'টি' }[unit] || unit;
    const unitEn = { litre:'L', kg:'kg', pc:'pc' }[unit] || unit;
    return {
      id:saved.id,
      bn:saved.name || visual?.bn || saved.en || '',
      en:saved.en || saved.name || '',
      cat:saved.cat || 'Other',
      bnD:visual?.bnD || 'খামারের তাজা পণ্য',
      enD:visual?.enD || 'Fresh from our farm',
      price:num === null ? 'দাম নিশ্চিত হবে' : `৳ ${new Intl.NumberFormat('bn-BD').format(num)} / ${unitBn}`,
      priceEn:num === null ? 'Price to be confirmed' : `৳ ${new Intl.NumberFormat('en-BD').format(num)} / ${unitEn}`,
      num,
      un:unitEn,
      img:saved.image || visual?.img || '',
      icon:visual?.icon || defaultProductIcon
    };
  });
}
let products = productsFromSharedStore();
const productGrid = document.getElementById('productGrid');
const inquiryProductSelect = document.getElementById('fProduct');
function renderInquiryProductOptions(){
  if (!inquiryProductSelect) return;
  const selected = inquiryProductSelect.value;
  inquiryProductSelect.innerHTML = `${products.map(product => `
    <option value="${product.id}" data-en="${escapeHtml(product.en)}" data-bn="${escapeHtml(product.bn)}">${escapeHtml(activeLang === 'en' ? product.en : product.bn)}</option>`).join('')}
    <option value="service" data-en="Livestock service" data-bn="লাইভস্টক সেবা">${activeLang === 'en' ? 'Livestock service' : 'লাইভস্টক সেবা'}</option>
    <option value="other" data-en="Other" data-bn="অন্যান্য">${activeLang === 'en' ? 'Other' : 'অন্যান্য'}</option>`;
  if ([...inquiryProductSelect.options].some(option => option.value === selected)) inquiryProductSelect.value = selected;
}
function renderProductGrid(){
  const query = normalizeSearchText(productSearchInput.value);
  const visibleProducts = products.filter(product => {
    if (activeProductCategory !== 'all' && product.cat !== activeProductCategory) return false;
    if (selectedSearchProductId !== null) return product.id === selectedSearchProductId;
    if (!query) return true;
    return [product.bn, product.en, product.cat, localizedCategory(product.cat)]
      .some(value => normalizeSearchText(value).includes(query));
  });
  renderProductCategories();
  productGrid.innerHTML = visibleProducts.length ? visibleProducts.map(p => `
  <article class="product-card" data-product="${p.id}">
    <div class="product-icon"><svg viewBox="0 0 84 84" width="52" height="52" aria-hidden="true">${p.icon}</svg>${p.img ? `<img class="pimg" src="${escapeHtml(p.img)}" alt="${escapeHtml(p.en)}" loading="lazy">` : ''}</div>
    <h3>${escapeHtml(activeLang === 'en' ? p.en : p.bn)}</h3>
    <p>${escapeHtml(activeLang === 'en' ? p.enD : p.bnD)}</p>
    <span class="price">${escapeHtml(activeLang === 'en' ? p.priceEn : p.price)}</span>
    <div class="card-actions">
      <button class="card-order" type="button" data-order-product="${p.id}"><span class="card-action-icon" aria-hidden="true">✓</span><span data-en="Buy now" data-bn="এখনই কিনুন">${activeLang === 'en' ? 'Buy now' : 'এখনই কিনুন'}</span></button>
      <button class="card-add" type="button" data-add-product="${p.id}"><span class="card-action-icon" aria-hidden="true">＋</span><span data-en="Add to cart" data-bn="কার্টে যোগ">${activeLang === 'en' ? 'Add to cart' : 'কার্টে যোগ'}</span></button>
    </div>
  </article>`).join('') : `<p class="product-search-empty product-grid-empty">${activeLang === 'en' ? 'No products found. Try another name or category.' : 'কোনো পণ্য পাওয়া যায়নি। অন্য নাম বা ক্যাটাগরি দিয়ে খুঁজুন।'}</p>`;
  updateProductSuggestions();
  renderInquiryProductOptions();
}
renderProductGrid();
productGrid.addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement && event.target.classList.contains('pimg')) event.target.remove();
}, true);

/* ---------- Storefront content ---------- */
const galleryGrid = document.getElementById('galleryGrid');
galleryGrid.addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement && event.target.classList.contains('gimg')) event.target.remove();
}, true);

/* ---------- Editable storefront content ---------- */
let websiteContent = window.BarakahStore.getSiteContent();
function setBilingualContent(element, values){
  if (!element || !values) return;
  const bn = String(values.bn || '');
  const en = String(values.en || '');
  element.dataset.bn = escapeHtml(bn);
  element.dataset.en = escapeHtml(en);
  element.textContent = activeLang === 'en' ? en : bn;
}
function setHeroTitle(values){
  const element = document.getElementById('heroTitle');
  const bn = String(values.bn || '');
  const en = String(values.en || '');
  element.dataset.bn = escapeHtml(bn).replace('খামার', '<span class="accent">খামার</span>');
  element.dataset.en = escapeHtml(en);
  element.innerHTML = activeLang === 'en' ? element.dataset.en : element.dataset.bn;
}
function renderServices(){
  const { services } = websiteContent;
  setBilingualContent(document.getElementById('servicesSectionTitle'), services.title);
  setBilingualContent(document.getElementById('servicesSectionIntro'), services.intro);
  document.getElementById('serviceGrid').innerHTML = services.items.map((service, index) => `
    <div class="service-item">
      <div class="service-num">${String(index + 1).padStart(2, '0')}</div>
      <h3 data-en="${escapeHtml(service.en)}" data-bn="${escapeHtml(service.bn)}">${escapeHtml(activeLang === 'en' ? service.en : service.bn)}</h3>
      <p data-en="${escapeHtml(service.enD)}" data-bn="${escapeHtml(service.bnD)}">${escapeHtml(activeLang === 'en' ? service.enD : service.bnD)}</p>
    </div>`).join('');
}
const galleryArt = {
  g1:'<circle cx="30" cy="38" r="22" fill="#D9A62E" opacity=".8"/><rect x="8" y="62" width="34" height="26" fill="#B5442C"/><path d="M4 62 L25 40 L46 62 Z" fill="#8A3220"/>',
  g2:'<circle cx="50" cy="55" r="26" fill="#F5EFDA" opacity=".35"/>',
  g3:'<circle cx="50" cy="45" r="30" fill="#7FB069" opacity=".5"/>',
  g4:'<rect x="10" y="22" width="80" height="52" rx="6" fill="none" stroke="#F5EFDA" stroke-width="2.5" opacity=".7"/>',
  g5:'<ellipse cx="50" cy="55" rx="22" ry="32" fill="#FDFBF2" opacity=".45"/>',
  g6:'<path d="M20 65 L50 30 L80 65 Z" fill="#D9A62E" opacity=".55"/>',
  g7:'<path d="M0 70 Q25 58 50 70 T100 70 V100 H0 Z" fill="#D9A62E" opacity=".5"/><circle cx="78" cy="24" r="12" fill="#F5EFDA" opacity=".8"/>',
  g8:'<ellipse cx="50" cy="62" rx="30" ry="18" fill="#FDFBF2" opacity=".4"/><circle cx="30" cy="34" r="10" fill="#F5EFDA" opacity=".5"/>',
  g9:'<rect x="14" y="30" width="30" height="30" fill="#B5442C" opacity=".7"/><rect x="56" y="30" width="30" height="30" fill="#2E6B45" opacity=".7"/>'
};
function renderGalleryContent(){
  setBilingualContent(document.getElementById('gallerySectionTitle'), websiteContent.gallerySection.title);
  setBilingualContent(document.getElementById('gallerySectionIntro'), websiteContent.gallerySection.intro);
  galleryGrid.innerHTML = websiteContent.gallery.map(photo => {
    const cls = /^g[1-9]$/.test(photo.cls) ? photo.cls : 'gExtra';
    const caption = activeLang === 'en' ? photo.en : photo.bn;
    return `<div class="gtile ${cls}" role="img" aria-label="${escapeHtml(photo.en)}">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${galleryArt[cls] || ''}</svg>
      <img class="gimg" src="${escapeHtml(photo.image)}" alt="${escapeHtml(photo.en)}" loading="lazy">
      <span class="cap" data-en="${escapeHtml(photo.en)}" data-bn="${escapeHtml(photo.bn)}">${escapeHtml(caption)}</span>
    </div>`;
  }).join('');
}
const heroDefaultLayout = document.getElementById('heroDefaultLayout');
const heroBannerLayout = document.getElementById('heroBannerLayout');
const heroBannerCarousel = document.getElementById('heroBannerCarousel');
const heroBannerSlides = document.getElementById('heroBannerSlides');
const heroBannerIndicators = document.getElementById('heroBannerIndicators');
const heroSideBanner = document.getElementById('heroSideBanner');
const heroSideBannerImage = document.getElementById('heroSideBannerImage');
const heroBannerInterval = 6500;
const reduceHeroMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let heroSlides = [];
let heroSlideIndex = 0;
let heroBannerTimer = null;
let heroBannerHovered = false;
let heroBannerFocused = false;
function stopHeroBannerTimer(){
  window.clearTimeout(heroBannerTimer);
  heroBannerTimer = null;
}
function scheduleHeroBanner(){
  stopHeroBannerTimer();
  if (heroSlides.length < 2 || heroBannerHovered || heroBannerFocused || document.hidden || reduceHeroMotion) return;
  heroBannerTimer = window.setTimeout(() => setHeroBannerSlide(heroSlideIndex + 1), heroBannerInterval);
}
function setHeroBannerSlide(index){
  if (!heroSlides.length) return;
  heroSlideIndex = (index + heroSlides.length) % heroSlides.length;
  heroBannerSlides.querySelectorAll('.hero-banner-slide').forEach((slide, slideIndex) => {
    const active = slideIndex === heroSlideIndex;
    slide.classList.toggle('is-active', active);
    slide.setAttribute('aria-hidden', String(!active));
    slide.tabIndex = active ? 0 : -1;
  });
  heroBannerIndicators.querySelectorAll('[data-banner-index]').forEach((dot, dotIndex) => {
    const active = dotIndex === heroSlideIndex;
    dot.classList.toggle('is-active', active);
    dot.setAttribute('aria-current', active ? 'true' : 'false');
  });
  scheduleHeroBanner();
}
function renderHeroBanners(banners){
  const previousId = Number(heroSlides[heroSlideIndex]?.id);
  heroSlides = Array.isArray(banners?.slides)
    ? banners.slides.filter(banner => banner?.image && products.some(product => Number(product.id) === Number(banner.productId)))
    : [];
  const sideBanner = banners?.side?.image && products.some(product => Number(product.id) === Number(banners.side.productId))
    ? banners.side
    : null;
  const hasBanners = heroSlides.length > 0 || Boolean(sideBanner);
  heroDefaultLayout.hidden = hasBanners;
  heroBannerLayout.hidden = !hasBanners;
  document.querySelector('.hero').classList.toggle('hero-has-banners', hasBanners);
  heroBannerLayout.classList.toggle('has-slides-only', heroSlides.length > 0 && !sideBanner);
  heroBannerLayout.classList.toggle('has-side-only', !heroSlides.length && Boolean(sideBanner));
  heroBannerCarousel.hidden = heroSlides.length === 0;
  stopHeroBannerTimer();
  heroBannerSlides.innerHTML = heroSlides.map((banner, index) => {
    const product = products.find(item => Number(item.id) === Number(banner.productId));
    const name = activeLang === 'en' ? product.en : product.bn;
    return `<a class="hero-banner-slide${index === 0 ? ' is-active' : ''}" href="#products" data-banner-product="${product.id}" aria-label="${escapeHtml(activeLang === 'en' ? `View ${name} offer` : `${name} অফার দেখুন`)}" aria-hidden="${index !== 0}" tabindex="${index === 0 ? 0 : -1}">
      <img src="${escapeHtml(banner.image)}" alt="${escapeHtml(name)}" ${index ? 'loading="lazy"' : 'fetchpriority="high"'}>
    </a>`;
  }).join('');
  heroBannerIndicators.innerHTML = heroSlides.length > 1 ? heroSlides.map((banner, index) => {
    const product = products.find(item => Number(item.id) === Number(banner.productId));
    const name = activeLang === 'en' ? product.en : product.bn;
    return `<button class="hero-banner-dot${index === 0 ? ' is-active' : ''}" type="button" data-banner-index="${index}" aria-label="${escapeHtml(activeLang === 'en' ? `Show ${name} banner` : `${name} ব্যানার দেখুন`)}" aria-current="${index === 0 ? 'true' : 'false'}"></button>`;
  }).join('') : '';
  heroBannerIndicators.hidden = heroSlides.length < 2;
  if (sideBanner) {
    const product = products.find(item => Number(item.id) === Number(sideBanner.productId));
    const name = activeLang === 'en' ? product.en : product.bn;
    heroSideBanner.hidden = false;
    heroSideBanner.dataset.bannerProduct = String(product.id);
    heroSideBanner.setAttribute('aria-label', activeLang === 'en' ? `View ${name} offer` : `${name} অফার দেখুন`);
    heroSideBannerImage.src = sideBanner.image;
    heroSideBannerImage.alt = name;
  } else {
    heroSideBanner.hidden = true;
    heroSideBanner.removeAttribute('data-banner-product');
    heroSideBannerImage.removeAttribute('src');
    heroSideBannerImage.alt = '';
  }
  const activeIndex = heroSlides.findIndex(banner => Number(banner.id) === previousId);
  setHeroBannerSlide(activeIndex >= 0 ? activeIndex : 0);
}
heroBannerLayout.addEventListener('click', event => {
  const dot = event.target.closest('[data-banner-index]');
  if (dot) {
    setHeroBannerSlide(Number(dot.dataset.bannerIndex));
    return;
  }
  const banner = event.target.closest('[data-banner-product]');
  if (banner) {
    event.preventDefault();
    selectSearchProduct(Number(banner.dataset.bannerProduct));
  }
});
heroBannerCarousel.addEventListener('mouseenter', () => { heroBannerHovered = true; stopHeroBannerTimer(); });
heroBannerCarousel.addEventListener('mouseleave', () => { heroBannerHovered = false; scheduleHeroBanner(); });
heroBannerCarousel.addEventListener('focusin', () => { heroBannerFocused = true; stopHeroBannerTimer(); });
heroBannerCarousel.addEventListener('focusout', event => {
  if (!heroBannerCarousel.contains(event.relatedTarget)) {
    heroBannerFocused = false;
    scheduleHeroBanner();
  }
});
heroBannerCarousel.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') { event.preventDefault(); setHeroBannerSlide(heroSlideIndex - 1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); setHeroBannerSlide(heroSlideIndex + 1); }
});
document.addEventListener('visibilitychange', scheduleHeroBanner);
function applyWebsiteContent(){
  websiteContent = window.BarakahStore.getSiteContent();
  const { hero, productsSection, story, contact, branding } = websiteContent;
  setHeroTitle(hero.title);
  setBilingualContent(document.getElementById('heroDescription'), hero.description);
  setBilingualContent(document.getElementById('heroCallLabel'), hero.callLabel);
  setBilingualContent(document.getElementById('heroWhatsAppLabel'), hero.whatsappLabel);
  document.getElementById('heroStats').innerHTML = hero.stats.map(stat => `
    <div class="hstat"><b>${escapeHtml(stat.value)}</b><span data-en="${escapeHtml(stat.en)}" data-bn="${escapeHtml(stat.bn)}">${escapeHtml(activeLang === 'en' ? stat.en : stat.bn)}</span></div>`).join('');
  renderHeroBanners(hero.banners);
  setBilingualContent(document.getElementById('productsSectionTitle'), productsSection.title);
  setBilingualContent(document.getElementById('productsSectionIntro'), productsSection.intro);
  renderServices();
  document.getElementById('storyYear').textContent = story.year;
  setBilingualContent(document.getElementById('storyTagline'), story.tagline);
  setBilingualContent(document.getElementById('storyTitle'), story.title);
  setBilingualContent(document.getElementById('storyDescription'), story.description);
  document.getElementById('storyPoints').innerHTML = story.points.map(point => `
    <li><span class="check">✓</span><span data-en="${escapeHtml(point.en)}" data-bn="${escapeHtml(point.bn)}">${escapeHtml(activeLang === 'en' ? point.en : point.bn)}</span></li>`).join('');
  setBilingualContent(document.getElementById('contactSectionTitle'), contact.title);
  setBilingualContent(document.getElementById('contactSectionIntro'), contact.intro);
  setBilingualContent(document.getElementById('contactFormTitle'), contact.formTitle);
  setBilingualContent(document.getElementById('contactNameLabel'), contact.nameLabel);
  setBilingualContent(document.getElementById('contactPhoneLabel'), contact.phoneLabel);
  setBilingualContent(document.getElementById('contactProductLabel'), contact.productLabel);
  setBilingualContent(document.getElementById('contactMessageLabel'), contact.messageLabel);
  setBilingualContent(document.getElementById('contactSubmitLabel'), contact.submitLabel);
  setBilingualContent(document.getElementById('formErr'), contact.errorMessage);
  setBilingualContent(document.getElementById('inquirySuccessMessage'), contact.successMessage);
  const phoneDigits = contact.phone.replace(/\D/g, '');
  const internationalPhone = phoneDigits.startsWith('880') ? phoneDigits
    : phoneDigits.startsWith('0') || phoneDigits.length === 11 ? `88${phoneDigits}` : phoneDigits;
  const whatsappNumber = internationalPhone;
  const phoneHref = phoneDigits ? `tel:+${internationalPhone}` : '';
  const whatsappHref = phoneDigits ? `https://wa.me/${whatsappNumber}` : '';
  ['topbarPhoneLink','heroCallLink','contactPhoneLink','footerPhoneLink'].forEach(id => document.getElementById(id).href = phoneHref);
  ['topbarWhatsAppLink','heroWhatsAppLink','contactWhatsAppLink','footerWhatsAppLink','floatingWhatsAppLink'].forEach(id => document.getElementById(id).href = whatsappHref);
  ['topbarPhone','contactPhoneValue','contactWhatsAppValue','footerPhoneValue','footerWhatsAppValue'].forEach(id => document.getElementById(id).textContent = contact.phone);
  [['fPhone',contact.phonePlaceholder],['fName',contact.namePlaceholder],['fMsg',contact.messagePlaceholder]].forEach(([id,placeholder]) => {
    const input = document.getElementById(id);
    input.placeholder = placeholder[activeLang];
    input.dataset.bnPh = placeholder.bn;
    input.dataset.enPh = placeholder.en;
  });
  document.getElementById('contactEmailLink').href = `mailto:${contact.email}`;
  document.getElementById('footerEmailLink').href = `mailto:${contact.email}`;
  ['contactEmailValue','footerEmailValue'].forEach(id => document.getElementById(id).textContent = contact.email);
  setBilingualContent(document.getElementById('topbarAddress'), contact.address);
  setBilingualContent(document.getElementById('contactAddressValue'), contact.address);
  setBilingualContent(document.getElementById('footerAddressValue'), contact.address);
  setBilingualContent(document.getElementById('contactHoursValue'), contact.hours);
  setBilingualContent(document.getElementById('footerHoursValue'), contact.hours);
  setBilingualContent(document.getElementById('contactPhoneCaption'), contact.phoneCaption);
  setBilingualContent(document.getElementById('footerPhoneCaption'), contact.phoneCaption);
  setBilingualContent(document.getElementById('contactEmailCaption'), contact.emailCaption);
  setBilingualContent(document.getElementById('footerEmailCaption'), contact.emailCaption);
  setBilingualContent(document.getElementById('contactAddressCaption'), contact.addressCaption);
  setBilingualContent(document.getElementById('footerAddressCaption'), contact.addressCaption);
  setBilingualContent(document.getElementById('contactHoursCaption'), contact.hoursCaption);
  setBilingualContent(document.getElementById('footerHoursCaption'), contact.hoursCaption);
  setBilingualContent(document.getElementById('brandNameBn'), branding.name);
  document.getElementById('brandNameEn').textContent = branding.name.en.toUpperCase();
  document.getElementById('brandLogo').alt = `${branding.name.en} logo`;
  document.getElementById('footerLogo').alt = `${branding.name.en} logo`;
  setBilingualContent(document.getElementById('footerBrandName'), branding.name);
  setBilingualContent(document.getElementById('footerTagline'), branding.tagline);
  setBilingualContent(document.getElementById('footerCopyright'), branding.copyright);
  ['brandLogo','footerLogo'].forEach(id => document.getElementById(id).src = branding.logo || 'barakah-logo-profile-circle.png');
  document.getElementById('footerFacebookLink').href = branding.social.facebook;
  document.getElementById('footerInstagramLink').href = branding.social.instagram;
  document.getElementById('footerYoutubeLink').href = branding.social.youtube;
  renderGalleryContent();
  updateStaticOrderLabels();
}
applyWebsiteContent();

/* ---------- Product ordering and cart ---------- */
const CART_KEY = 'barakahAgroCartV2';
const cartPage = document.getElementById('cartPage');
const cartBody = document.querySelector('#cartPage .cart-body');
const cartSummary = document.getElementById('cartSummary');
const cartItems = document.getElementById('cartItems');
const cartBadge = document.getElementById('cartBadge');
const cartCheckout = document.getElementById('cartCheckout');
const cartMsg = document.getElementById('cartMsg');
const cartSuccess = document.getElementById('cartSuccess');
const mobilePaymentFields = document.getElementById('mobilePaymentFields');
const divisionSelect = document.getElementById('cDivision');
const districtSelect = document.getElementById('cDistrict');
const thanaSelect = document.getElementById('cThana');
const deliveryAutoInfo = document.getElementById('deliveryAutoInfo');
const couponMessage = document.getElementById('couponMsg');
const savedAddressSuggestions = document.getElementById('savedAddressSuggestions');
const shopToast = document.getElementById('shopToast');
const ADDRESS_DATA = window.BarakahLocationData;
if (!ADDRESS_DATA || !Array.isArray(ADDRESS_DATA.divisions)) throw new Error('Bangladesh address data could not be loaded.');
const CUSTOMER_ORDER_IDS_KEY = 'barakahAgroCustomerOrderIdsV1';
const CUSTOMER_ORDER_READ_KEY = 'barakahAgroCustomerOrderReadV1';
const SAVED_ADDRESSES_KEY = 'barakahAgroSavedAddressesV1';
const orderNotificationsControl = document.querySelector('.notification-control');
orderNotificationsControl.hidden = window.BarakahStore.isStaticMode();
const orderNotificationsBtn = document.getElementById('orderNotificationsBtn');
const orderNotificationBadge = document.getElementById('orderNotificationBadge');
const orderNotificationPanel = document.getElementById('orderNotificationPanel');
const orderNotificationList = document.getElementById('orderNotificationList');
let selectedNotificationOrderId = null;
let cart = [];
let appliedCoupon = null;
let selectedProductId = null;
let shopToastTimer;
document.getElementById('omImg').addEventListener('error', event => {
  event.currentTarget.style.display = 'none';
});

function showShopToast(message){
  shopToast.textContent = message;
  shopToast.classList.add('show');
  clearTimeout(shopToastTimer);
  shopToastTimer = setTimeout(() => shopToast.classList.remove('show'), 2600);
}
function openWhatsAppMessage(message){
  const digits = String(websiteContent.contact.phone || '').replace(/\D/g, '');
  const number = digits.startsWith('880') ? digits
    : digits.startsWith('0') || digits.length === 11 ? `88${digits}` : digits;
  if (!number) throw new Error('The farm WhatsApp number is not configured.');
  window.location.assign(`https://wa.me/${number}?text=${encodeURIComponent(message)}`);
}
window.addEventListener('barakah:tracking-storage-error', event => {
  showShopToast(tr(`অর্ডার সংরক্ষিত হয়েছে, তবে ট্র্যাকিং সংরক্ষণ করা যায়নি: ${event.detail}`, `Order saved, but tracking could not be saved: ${event.detail}`));
});
function tr(bn, en){ return activeLang === 'en' ? en : bn; }
function escapeHtml(value){
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function formatTaka(amount){
  return `৳ ${new Intl.NumberFormat(activeLang === 'en' ? 'en-BD' : 'bn-BD', { maximumFractionDigits:2 }).format(amount)}`;
}
function readCustomerOrderIds(){
  const raw = localStorage.getItem(CUSTOMER_ORDER_IDS_KEY);
  if (raw === null) return [];
  let ids;
  try { ids = JSON.parse(raw); }
  catch { throw new Error('Saved customer order list is not valid JSON.'); }
  if (!Array.isArray(ids) || ids.some(id => !Number.isSafeInteger(id))) {
    throw new Error('Saved customer order list has an invalid format.');
  }
  return [...new Set(ids)];
}
function readCustomerOrderStatuses(){
  const raw = localStorage.getItem(CUSTOMER_ORDER_READ_KEY);
  if (raw === null) return {};
  let statuses;
  try { statuses = JSON.parse(raw); }
  catch { throw new Error('Saved notification status is not valid JSON.'); }
  if (!statuses || typeof statuses !== 'object' || Array.isArray(statuses)) {
    throw new Error('Saved notification status has an invalid format.');
  }
  return statuses;
}
function rememberCustomerOrder(order){
  const ids = readCustomerOrderIds();
  const statuses = readCustomerOrderStatuses();
  if (!ids.includes(order.id)) ids.push(order.id);
  statuses[order.id] = order.status;
  localStorage.setItem(CUSTOMER_ORDER_IDS_KEY, JSON.stringify(ids));
  localStorage.setItem(CUSTOMER_ORDER_READ_KEY, JSON.stringify(statuses));
}
function orderStatusLabel(status, language = activeLang){
  const labels = {
    pending:['নিশ্চিতকরণের অপেক্ষায়', 'Awaiting confirmation'],
    confirmed:['নিশ্চিত হয়েছে', 'Confirmed'],
    processing:['প্রক্রিয়াধীন', 'Processing'],
    delivered:['ডেলিভারি সম্পন্ন', 'Delivered'],
    cancelled:['বাতিল', 'Cancelled']
  };
  const known = labels[status];
  return known ? (language === 'en' ? known[1] : known[0]) : String(status || '');
}
function renderOrderSuccess(order, language = activeLang){
  document.getElementById('orderThanksNumber').textContent = `#${order.id}`;
  document.getElementById('orderThanksStatus').textContent = orderStatusLabel(order.status, language);
}
function notificationOrderItems(order, language = activeLang){
  if (!Array.isArray(order.orderLines) || !order.orderLines.length) return String(order.items || '');
  const unitLabels = { L:'লিটার', litre:'লিটার', kg:'কেজি', pc:'টি' };
  const locale = language === 'en' ? 'en-BD' : 'bn-BD';
  return order.orderLines.map(item => {
    const savedProduct = products.find(product => product.id === item.productId);
    const name = language === 'en'
      ? item.nameEn || savedProduct?.en || item.name
      : item.nameBn || savedProduct?.bn || item.name;
    const unit = language === 'en' ? item.unit : unitLabels[item.unit] || item.unit;
    const quantity = new Intl.NumberFormat(locale).format(Number(item.quantity) || 0);
    return `${name || ''} × ${quantity} ${unit || ''}`.trim();
  }).join(', ');
}
function renderOrderNotifications(){
  orderNotificationBadge.hidden = true;
  if (window.BarakahStore.isStaticMode()) return;
  try {
    const ids = readCustomerOrderIds();
    const readStatuses = readCustomerOrderStatuses();
    const ordersById = new Map(window.BarakahStore.getOrders().map(order => [order.id, order]));
    const orders = ids.map(id => ordersById.get(id)).filter(Boolean).reverse();
    const unreadCount = orders.filter(order => order.status !== 'pending' && readStatuses[order.id] !== order.status).length;
    if (unreadCount) {
      orderNotificationBadge.textContent = new Intl.NumberFormat(activeLang === 'en' ? 'en-BD' : 'bn-BD').format(unreadCount);
      orderNotificationBadge.hidden = false;
    }
    orderNotificationsBtn.setAttribute('aria-label', tr('অর্ডার বিজ্ঞপ্তি', 'Order notifications'));
    orderNotificationPanel.setAttribute('aria-label', tr('অর্ডার বিজ্ঞপ্তি', 'Order notifications'));
    if (!orders.length) {
      orderNotificationList.innerHTML = `<p class="notification-empty">${tr('এই ব্রাউজারে কোনো অর্ডার নেই।', 'No orders are linked to this browser.')}</p>`;
      return;
    }
    orderNotificationList.innerHTML = orders.map(order => {
      const unread = order.status !== 'pending' && readStatuses[order.id] !== order.status;
      const selected = order.id === selectedNotificationOrderId;
      return `<button class="notification-item${unread ? ' is-unread' : ''}${selected ? ' is-selected' : ''}" type="button" data-customer-order="${order.id}">
        <span class="notification-item-top"><strong>#${escapeHtml(order.id)}</strong><span class="notification-status">${escapeHtml(orderStatusLabel(order.status))}</span></span>
        <span class="notification-item-lines">${escapeHtml(notificationOrderItems(order))}</span>
      </button>`;
    }).join('');
  } catch (error) {
    orderNotificationList.innerHTML = `<p class="notification-empty">${tr('বিজ্ঞপ্তি লোড করা যায়নি:', 'Could not load notifications:')} ${escapeHtml(error.message)}</p>`;
  }
}
orderNotificationsBtn.addEventListener('click', () => {
  const opening = orderNotificationPanel.hidden;
  renderOrderNotifications();
  orderNotificationPanel.hidden = !opening;
  orderNotificationsBtn.setAttribute('aria-expanded', String(opening));
});
document.getElementById('orderNotificationClose').addEventListener('click', () => {
  orderNotificationPanel.hidden = true;
  orderNotificationsBtn.setAttribute('aria-expanded', 'false');
  orderNotificationsBtn.focus();
});
orderNotificationList.addEventListener('click', event => {
  const item = event.target.closest('[data-customer-order]');
  if (!item) return;
  const orderId = Number(item.dataset.customerOrder);
  try {
    const order = window.BarakahStore.getOrders().find(saved => saved.id === orderId);
    if (!order || !readCustomerOrderIds().includes(orderId)) throw new Error('This order is not linked to this browser.');
    const statuses = readCustomerOrderStatuses();
    statuses[orderId] = order.status;
    localStorage.setItem(CUSTOMER_ORDER_READ_KEY, JSON.stringify(statuses));
    selectedNotificationOrderId = orderId;
    renderOrderNotifications();
  } catch (error) {
    orderNotificationList.innerHTML = `<p class="notification-empty">${tr('অর্ডারটি দেখানো যায়নি:', 'Could not open this order:')} ${escapeHtml(error.message)}</p>`;
  }
});
document.addEventListener('click', event => {
  if (!orderNotificationPanel.hidden && !orderNotificationsControl.contains(event.target)) {
    orderNotificationPanel.hidden = true;
    orderNotificationsBtn.setAttribute('aria-expanded', 'false');
  }
});
function saveCart(){
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    showShopToast(tr('কার্ট এই ব্রাউজারে সংরক্ষণ করা যায়নি।', 'Could not save your cart in this browser.'));
  }
}
function loadCart(){
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    if (!Array.isArray(saved)) throw new Error('Invalid cart data');
    cart = saved
      .filter(item => Number.isInteger(item.productId) && products.some(product => product.id === item.productId) && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 9999)
      .map(item => ({ productId:item.productId, quantity:item.quantity }));
  } catch {
    cart = [];
    showShopToast(tr('আগের কার্টটি পড়া যায়নি; নতুন কার্ট শুরু হয়েছে।', 'The previous cart could not be read; a new cart was started.'));
  }
}
function cartQuantity(){
  return cart.reduce((total, item) => total + item.quantity, 0);
}
function cartAmount(){
  return cart.reduce((total, item) => {
    const price = products.find(product => product.id === item.productId)?.num;
    return total + (typeof price === 'number' ? price * item.quantity : 0);
  }, 0);
}
function hasUnpricedItems(){
  return cart.some(item => products.find(product => product.id === item.productId)?.num === null);
}
function asciiDigits(value){
  return String(value).replace(/[০-৯]/g, digit => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)));
}
function normalizePhone(value){
  let digits = asciiDigits(value).replace(/\D/g, '');
  if (digits.startsWith('88') && digits.length === 13) digits = digits.slice(2);
  return digits;
}
function isValidPhone(value){
  return /^01[3-9]\d{8}$/.test(normalizePhone(value));
}
function locationOptionText(item){
  const name = activeLang === 'en' ? item.name : item.bnName;
  if (!item.type) return name;
  const kind = item.type === 'thana' ? tr('থানা', 'Thana') : tr('উপজেলা', 'Upazila');
  return `${name} (${kind})`;
}
function populateLocationSelect(select, placeholder, items, selectedId = '', disabled = false){
  const prompt = document.createElement('option');
  prompt.value = '';
  prompt.textContent = placeholder;
  const options = [prompt, ...items.map(item => {
    const option = document.createElement('option');
    option.value = String(item.id);
    option.textContent = locationOptionText(item);
    return option;
  })];
  select.replaceChildren(...options);
  select.disabled = disabled;
  if (items.some(item => String(item.id) === String(selectedId))) select.value = String(selectedId);
}
function getSelectedDivision(){
  return ADDRESS_DATA.divisions.find(item => item.id === Number(divisionSelect.value)) || null;
}
function getSelectedDistrict(){
  return getSelectedDivision()?.districts.find(item => item.id === Number(districtSelect.value)) || null;
}
function getSelectedThana(){
  return getSelectedDistrict()?.places.find(item => item.id === Number(thanaSelect.value)) || null;
}
function updateDistrictOptions(selectedId = ''){
  const division = getSelectedDivision();
  populateLocationSelect(districtSelect, tr('জেলা নির্বাচন করুন', 'Choose district'), division?.districts || [], selectedId, !division);
}
function updateThanaOptions(selectedId = ''){
  const district = getSelectedDistrict();
  populateLocationSelect(thanaSelect, tr('থানা / উপজেলা নির্বাচন করুন', 'Choose thana / upazila'), district?.places || [], selectedId, !district);
}
function refreshAddressOptions(){
  const divisionId = divisionSelect.value;
  const districtId = districtSelect.value;
  const thanaId = thanaSelect.value;
  populateLocationSelect(divisionSelect, tr('বিভাগ নির্বাচন করুন', 'Choose division'), ADDRESS_DATA.divisions, divisionId);
  updateDistrictOptions(districtId);
  updateThanaOptions(thanaId);
  updateDeliveryAutoInfo();
}
function updateDeliveryAutoInfo(){
  const district = getSelectedDistrict();
  if (!district) {
    deliveryAutoInfo.hidden = false;
    deliveryAutoInfo.textContent = tr('বিভাগ, জেলা ও থানা/উপজেলা নির্বাচন করুন।', 'Choose your division, district, and thana/upazila.');
    return;
  }
  deliveryAutoInfo.hidden = true;
}
function sameLocationName(item, name){
  const normalized = String(name || '').trim().toLocaleLowerCase();
  return [item.name, item.bnName].some(value => String(value || '').trim().toLocaleLowerCase() === normalized);
}
function findAddressDistrict(districtName, divisionName = ''){
  const division = ADDRESS_DATA.divisions.find(item => sameLocationName(item, divisionName));
  const divisions = division ? [division] : ADDRESS_DATA.divisions;
  for (const candidate of divisions) {
    const district = candidate.districts.find(item => sameLocationName(item, districtName));
    if (district) return { division:candidate, district };
  }
  return null;
}
function restoreAddressLocation(address){
  const match = findAddressDistrict(address.district, address.division);
  if (!match) throw new Error('The saved district is not in the location list.');
  divisionSelect.value = String(match.division.id);
  updateDistrictOptions(match.district.id);
  districtSelect.value = String(match.district.id);
  updateThanaOptions();
  const thana = match.district.places.find(item => item.id === Number(address.thanaId))
    || match.district.places.find(item => sameLocationName(item, address.thana));
  thanaSelect.value = thana ? String(thana.id) : '';
  updateDeliveryAutoInfo();
  return Boolean(thana);
}
function calculateCouponDiscount(subtotal, coupon = appliedCoupon){
  if (!coupon || hasUnpricedItems()) return 0;
  const discount = coupon.type === 'percent' ? subtotal * Number(coupon.value) / 100 : Number(coupon.value);
  return Math.min(subtotal, Math.round(discount * 100) / 100);
}
function cartTotals(){
  const subtotal = cartAmount();
  const district = getSelectedDistrict();
  const delivery = district ? (district.name === 'Mymensingh' ? 100 : 150) : null;
  const discount = calculateCouponDiscount(subtotal);
  return {
    subtotal,
    delivery,
    discount,
    total:hasUnpricedItems() || delivery === null ? null : subtotal + delivery - discount
  };
}
function formatCartSubtotal(){
  const amount = cartAmount();
  if (hasUnpricedItems()) {
    return amount ? `${formatTaka(amount)} + ${tr('দাম নিশ্চিত হবে', 'price to be confirmed')}` : tr('দাম নিশ্চিত হবে', 'Price to be confirmed');
  }
  return formatTaka(amount);
}
function formatCartTotal(totals){
  return totals.total === null ? '—' : formatTaka(totals.total);
}
function updatePaymentSummary(totals){
  const mobile = document.querySelector('input[name="payment"]:checked')?.value === 'mobile';
  const percent = Number(document.getElementById('paymentPlan').value);
  const row = document.getElementById('paymentDueRow');
  const help = document.getElementById('paymentPlanHelp');
  if (!mobile || ![25, 50, 100].includes(percent) || totals.total === null) {
    row.hidden = true;
    if (mobile && totals.total === null) {
      help.textContent = tr('পণ্যের দাম ও ডেলিভারি এলাকা পূরণ হলে পেমেন্টের পরিমাণ দেখাবে।', 'Choose a district and confirm product prices to see the payment amount.');
    } else {
      help.textContent = tr('মোট টাকার ওপর এখন পরিশোধের পরিমাণ হিসাব হবে।', 'The amount due now is calculated from your total.');
    }
    return;
  }
  const due = Math.round(totals.total * percent) / 100;
  row.hidden = false;
  document.getElementById('paymentDueLabel').textContent = tr(`এখন পরিশোধ (${percent}%)`, `Pay now (${percent}%)`);
  document.getElementById('paymentDueAmount').textContent = formatTaka(due);
  help.textContent = tr('পরিশোধের পরিমাণ নিচে দেখানো হয়েছে।', 'Amount due is shown below.');
}
function renderCart(){
  const count = cartQuantity();
  const orderSuccessShowing = cartSuccess.classList.contains('show');
  cartPage.classList.toggle('order-success-open', orderSuccessShowing);
  cartBadge.textContent = String(count);
  cartBadge.setAttribute('aria-label', tr(`${count}টি পণ্য কার্টে`, `${count} items in cart`));
  cartBadge.classList.remove('pulse');
  void cartBadge.offsetWidth;
  cartBadge.classList.add('pulse');
  cartBody.hidden = orderSuccessShowing;
  document.getElementById('cartEmpty').hidden = cart.length > 0;
  cartSummary.hidden = cart.length === 0 || orderSuccessShowing;
  cartCheckout.hidden = cart.length === 0 || orderSuccessShowing;
  if (!cart.length) {
    cartItems.innerHTML = '';
    document.getElementById('cartSubtotal').textContent = formatTaka(0);
    document.getElementById('cartDelivery').textContent = '—';
    document.getElementById('cartDiscount').textContent = formatTaka(0);
    document.getElementById('couponDiscountRow').hidden = true;
    document.getElementById('cartTotal').textContent = formatTaka(0);
    document.getElementById('paymentDueRow').hidden = true;
    return;
  }
  cartItems.innerHTML = cart.map(item => {
    const p = products.find(product => product.id === item.productId);
    if (!p) return '';
    const name = activeLang === 'en' ? p.en : p.bn;
    const unitPrice = typeof p.num === 'number' ? `${formatTaka(p.num)} / ${p.un}` : tr('দাম নিশ্চিত হবে', 'Price to be confirmed');
    const lineTotal = typeof p.num === 'number' ? formatTaka(p.num * item.quantity) : tr('দাম নিশ্চিত হবে', 'Price to be confirmed');
    return `<article class="cart-item">
      <img src="${escapeHtml(p.img)}" alt="" loading="lazy">
      <div class="cart-item-info">
        <div class="cart-item-name">${escapeHtml(name)}</div>
        <div class="cart-item-price">${unitPrice} · ${lineTotal}</div>
        <div class="cart-qty">
          <button type="button" data-cart-change="${item.productId}" data-delta="-1" aria-label="${tr('পরিমাণ কমান', 'Decrease quantity')}">−</button>
          <span>${item.quantity}</span>
          <button type="button" data-cart-change="${item.productId}" data-delta="1" aria-label="${tr('পরিমাণ বাড়ান', 'Increase quantity')}">+</button>
        </div>
      </div>
      <button class="cart-item-remove" type="button" data-cart-remove="${item.productId}" aria-label="${tr('কার্ট থেকে সরান', 'Remove from cart')}">✕</button>
    </article>`;
  }).join('');
  const totals = cartTotals();
  document.getElementById('cartSubtotal').textContent = formatCartSubtotal();
  document.getElementById('cartDelivery').textContent = totals.delivery === null ? '—' : formatTaka(totals.delivery);
  document.getElementById('cartDiscount').textContent = `− ${formatTaka(totals.discount)}`;
  document.getElementById('couponDiscountRow').hidden = totals.discount <= 0;
  document.getElementById('cartTotal').textContent = formatCartTotal(totals);
  updatePaymentSummary(totals);
}
function setCouponMessage(message, isError = false){
  couponMessage.textContent = message;
  couponMessage.classList.toggle('error', isError);
}
function findActiveCoupon(code){
  const normalized = String(code).trim().toUpperCase();
  const coupon = window.BarakahStore.getCoupons().find(item => String(item.code).toUpperCase() === normalized);
  if (!coupon || !coupon.active) return null;
  if (!['percent', 'fixed'].includes(coupon.type) || !Number.isFinite(Number(coupon.value))
    || Number(coupon.value) <= 0 || (coupon.type === 'percent' && Number(coupon.value) > 100)) {
    throw new Error('The saved coupon has invalid discount settings.');
  }
  return coupon;
}
function applyCheckoutCoupon(){
  const code = document.getElementById('cCoupon').value.trim().toUpperCase();
  if (!code) {
    appliedCoupon = null;
    setCouponMessage(tr('কুপন কোড লিখুন।', 'Enter a coupon code.'), true);
    renderCart();
    return;
  }
  if (hasUnpricedItems()) {
    appliedCoupon = null;
    setCouponMessage(tr('পণ্যের দাম নিশ্চিত হলে কুপন প্রয়োগ করা যাবে।', 'A coupon can be applied after all product prices are confirmed.'), true);
    renderCart();
    return;
  }
  try {
    const coupon = findActiveCoupon(code);
    if (!coupon) {
      appliedCoupon = null;
      setCouponMessage(tr('এই কুপনটি সঠিক নয় বা বর্তমানে চালু নেই।', 'This coupon is invalid or inactive.'), true);
      renderCart();
      return;
    }
    appliedCoupon = coupon;
    document.getElementById('cCoupon').value = coupon.code;
    setCouponMessage(tr(`কুপন প্রয়োগ হয়েছে — ${formatTaka(calculateCouponDiscount(cartAmount(), coupon))} ছাড়।`, `Coupon applied — ${formatTaka(calculateCouponDiscount(cartAmount(), coupon))} off.`));
    renderCart();
  } catch (error) {
    appliedCoupon = null;
    setCouponMessage(tr(`কুপন যাচাই করা যায়নি: ${error.message}`, `Could not validate coupon: ${error.message}`), true);
    renderCart();
  }
}
function renderSavedAddressSuggestions(){
  const phone = normalizePhone(document.getElementById('cPhone').value);
  const buttons = document.getElementById('savedAddressButtons');
  if (!/^01[3-9]\d{8}$/.test(phone)) {
    savedAddressSuggestions.hidden = true;
    buttons.innerHTML = '';
    return;
  }
  try {
    const raw = localStorage.getItem(SAVED_ADDRESSES_KEY);
    const addresses = raw === null ? {} : JSON.parse(raw);
    if (!addresses || typeof addresses !== 'object' || Array.isArray(addresses)) throw new Error('Saved address data is invalid.');
    const saved = addresses[phone] ?? [];
    if (!Array.isArray(saved) || saved.some(item => !item || typeof item.address !== 'string' || typeof item.district !== 'string' || typeof item.thana !== 'string')) {
      throw new Error('Saved address data is invalid.');
    }
    if (!saved.length) {
      savedAddressSuggestions.hidden = true;
      buttons.innerHTML = '';
      return;
    }
    buttons.innerHTML = saved.map((item, index) => {
      const locationParts = [
        activeLang === 'en' ? item.thana : item.thanaBn || item.thana,
        activeLang === 'en' ? item.district : item.districtBn || item.district,
        activeLang === 'en' ? item.division : item.divisionBn || item.division
      ].filter(Boolean);
      const distinctLocationParts = locationParts.filter((part, partIndex) => (
        locationParts.findIndex(candidate => candidate.trim().toLocaleLowerCase() === part.trim().toLocaleLowerCase()) === partIndex
      ));
      const label = [item.address, ...distinctLocationParts].join(', ');
      return `<button type="button" data-saved-address="${index}" title="${escapeHtml(label)}">${escapeHtml(label)}</button>`;
    }).join('');
    savedAddressSuggestions.hidden = false;
  } catch (error) {
    savedAddressSuggestions.hidden = true;
    buttons.innerHTML = '';
    showShopToast(tr(`সংরক্ষিত ঠিকানা পড়া যায়নি: ${error.message}`, `Could not read saved addresses: ${error.message}`));
  }
}
function rememberDeliveryAddress(phone, saved){
  if (!document.getElementById('rememberAddress').checked) return;
  const raw = localStorage.getItem(SAVED_ADDRESSES_KEY);
  const addresses = raw === null ? {} : JSON.parse(raw);
  if (!addresses || typeof addresses !== 'object' || Array.isArray(addresses)) throw new Error('Saved address data is invalid.');
  const list = addresses[phone] ?? [];
  if (!Array.isArray(list)) throw new Error('Saved address data is invalid.');
  const keyFor = item => [item.address, item.thana, item.district, item.division].map(value => String(value).trim().toLocaleLowerCase()).join('|');
  const next = [saved, ...list.filter(item => keyFor(item) !== keyFor(saved))].slice(0, 5);
  addresses[phone] = next;
  localStorage.setItem(SAVED_ADDRESSES_KEY, JSON.stringify(addresses));
}
function paymentDestination(provider){
  const destination = window.BarakahStore.getPaymentLinks()[provider];
  if (!destination) throw new Error(`${provider} checkout URL is not configured in the admin panel.`);
  const sample = destination.replace(/\{(?:amount|orderId|phone|plan)\}/g, 'sample');
  if (/[{}]/.test(sample)) throw new Error(`${provider} checkout URL contains an unsupported placeholder.`);
  const parsed = new URL(sample);
  if (parsed.protocol !== 'https:') throw new Error(`${provider} checkout URL must use HTTPS.`);
  return destination;
}
function buildPaymentUrl(destination, order, dueNow, percent){
  const amount = Number(dueNow).toFixed(2).replace(/\.?0+$/, '');
  const encoded = {
    amount:encodeURIComponent(amount),
    orderId:encodeURIComponent(String(order.id)),
    phone:encodeURIComponent(normalizePhone(order.phone)),
    plan:encodeURIComponent(String(percent))
  };
  const target = destination.replace(/\{(amount|orderId|phone|plan)\}/g, (_, key) => encoded[key]);
  const parsed = new URL(target);
  if (parsed.protocol !== 'https:') throw new Error('The configured checkout URL is not a secure HTTPS link.');
  return parsed.href;
}
function refreshSharedProducts(){
  products = productsFromSharedStore();
  const productIds = new Set(products.map(product => product.id));
  const savedCount = cart.length;
  cart = cart.filter(item => productIds.has(item.productId));
  if (cart.length !== savedCount) saveCart();
  renderProductGrid();
  renderCart();
}
function addToCart(productId, quantity = 1){
  const p = products.find(product => product.id === productId);
  if (!p || !Number.isInteger(quantity) || quantity < 1) return;
  const item = cart.find(entry => entry.productId === productId);
  if (item) item.quantity = Math.min(9999, item.quantity + quantity);
  else cart.push({ productId, quantity:Math.min(9999, quantity) });
  saveCart();
  renderCart();
}
function openCart(){
  if (cartPage.classList.contains('open')) {
    closeCart();
    return;
  }
  document.getElementById('orderModal').classList.remove('open');
  renderCart();
  cartPage.classList.add('open');
  cartPage.setAttribute('aria-hidden', 'false');
  document.body.classList.add('cart-page-open');
  document.body.style.overflow = '';
  window.scrollTo(0, 0);
}
function closeCart(){
  if (cartSuccess.classList.contains('show')) {
    cart = [];
    saveCart();
    cartSuccess.classList.remove('show');
    currentSuccessOrder = null;
    cartCheckout.reset();
    divisionSelect.value = '';
    updateDistrictOptions();
    updateThanaOptions();
    updateDeliveryAutoInfo();
    appliedCoupon = null;
    cartMsg.style.display = 'none';
    mobilePaymentFields.hidden = true;
    setCouponMessage('');
    savedAddressSuggestions.hidden = true;
    cartBody.hidden = false;
    renderCart();
  }
  cartPage.classList.remove('open');
  cartPage.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('cart-page-open');
  document.body.style.overflow = '';
}
function openOrderModal(productId){
  const p = products.find(product => product.id === productId);
  if (!p) return;
  selectedProductId = productId;
  const image = document.getElementById('omImg');
  image.style.display = '';
  image.src = p.img;
  image.alt = activeLang === 'en' ? p.en : p.bn;
  document.getElementById('omName').textContent = activeLang === 'en' ? p.en : p.bn;
  document.getElementById('omDesc').textContent = activeLang === 'en' ? p.enD : p.bnD;
  document.getElementById('omPrice').textContent = p.num === null ? tr('দাম নিশ্চিত হবে', 'Price to be confirmed') : `${formatTaka(p.num)} / ${p.un}`;
  document.getElementById('omQty').value = '1';
  updateOrderTotal();
  document.getElementById('orderModal').classList.add('open');
  document.body.style.overflow = 'hidden';
  document.getElementById('omClose').focus();
}
function closeOrderModal(){
  document.getElementById('orderModal').classList.remove('open');
  if (!cartPage.classList.contains('open')) document.body.style.overflow = '';
}
function orderQuantity(){
  const input = document.getElementById('omQty');
  const quantity = Math.min(9999, Math.max(1, Math.floor(Number(input.value) || 1)));
  input.value = String(quantity);
  return quantity;
}
function updateOrderTotal(){
  const p = products.find(product => product.id === selectedProductId);
  const quantity = orderQuantity();
  document.getElementById('omTotal').textContent = !p || p.num === null
    ? tr('দাম নিশ্চিত হবে', 'Price to be confirmed')
    : formatTaka(p.num * quantity);
}

productGrid.addEventListener('click', event => {
  const orderButton = event.target.closest('[data-order-product]');
  const addButton = event.target.closest('[data-add-product]');
  if (orderButton) openOrderModal(Number(orderButton.dataset.orderProduct));
  if (addButton) {
    addToCart(Number(addButton.dataset.addProduct));
    showShopToast(tr('কার্টে যোগ করা হয়েছে', 'Added to cart'));
  }
});
document.getElementById('cartOpenBtn').addEventListener('click', openCart);
document.getElementById('cartCloseBtn').addEventListener('click', closeCart);
document.querySelectorAll('header.nav a[href^="#"], .cart-breadcrumb a[href^="#"]').forEach(link => {
  link.addEventListener('click', () => {
    if (cartPage.classList.contains('open')) closeCart();
  });
});
document.getElementById('omClose').addEventListener('click', closeOrderModal);
document.getElementById('orderModal').addEventListener('click', event => {
  if (event.target.id === 'orderModal') closeOrderModal();
});
document.getElementById('omMinus').addEventListener('click', () => {
  document.getElementById('omQty').value = String(Math.max(1, orderQuantity() - 1));
  updateOrderTotal();
});
document.getElementById('omPlus').addEventListener('click', () => {
  document.getElementById('omQty').value = String(Math.min(9999, orderQuantity() + 1));
  updateOrderTotal();
});
document.getElementById('omQty').addEventListener('input', updateOrderTotal);
document.getElementById('omAddCart').addEventListener('click', () => {
  if (selectedProductId === null) return;
  addToCart(selectedProductId, orderQuantity());
  closeOrderModal();
  showShopToast(tr('কার্টে যোগ করা হয়েছে', 'Added to cart'));
});
document.getElementById('omBuyNow').addEventListener('click', () => {
  if (selectedProductId === null) return;
  addToCart(selectedProductId, orderQuantity());
  openCart();
  cartCheckout.querySelector('[name="cname"]').focus();
});
cartItems.addEventListener('click', event => {
  const removeButton = event.target.closest('[data-cart-remove]');
  const changeButton = event.target.closest('[data-cart-change]');
  if (removeButton) {
    const productId = Number(removeButton.dataset.cartRemove);
    cart = cart.filter(item => item.productId !== productId);
    saveCart();
    renderCart();
  } else if (changeButton) {
    const productId = Number(changeButton.dataset.cartChange);
    const item = cart.find(entry => entry.productId === productId);
    if (!item) return;
    item.quantity = Math.min(9999, item.quantity + Number(changeButton.dataset.delta));
    if (item.quantity < 1) cart = cart.filter(entry => entry !== item);
    saveCart();
    renderCart();
  }
});
document.querySelectorAll('input[name="payment"]').forEach(input => {
  input.addEventListener('change', () => {
    const mobileSelected = document.querySelector('input[name="payment"]:checked')?.value === 'mobile';
    mobilePaymentFields.hidden = !mobileSelected;
    renderCart();
  });
});
divisionSelect.addEventListener('change', () => {
  updateDistrictOptions();
  updateThanaOptions();
  updateDeliveryAutoInfo();
  renderCart();
});
districtSelect.addEventListener('change', () => {
  updateThanaOptions();
  updateDeliveryAutoInfo();
  renderCart();
});
thanaSelect.addEventListener('change', () => {
  updateDeliveryAutoInfo();
  renderCart();
});
document.getElementById('cPhone').addEventListener('input', renderSavedAddressSuggestions);
document.getElementById('savedAddressButtons').addEventListener('click', event => {
  const button = event.target.closest('[data-saved-address]');
  if (!button) return;
  const phone = normalizePhone(document.getElementById('cPhone').value);
  try {
    const addresses = JSON.parse(localStorage.getItem(SAVED_ADDRESSES_KEY) || '{}');
    const item = addresses[phone]?.[Number(button.dataset.savedAddress)];
    if (!item) throw new Error('The saved address is no longer available.');
    document.getElementById('cAddress').value = item.address;
    const hasThana = restoreAddressLocation(item);
    if (!hasThana) showShopToast(tr('ঠিকানার থানা/উপজেলাটি তালিকায় নেই; একটি নির্বাচন করুন।', 'The saved thana/upazila is not listed; please choose one.'));
    renderCart();
  } catch (error) {
    showShopToast(tr(`ঠিকানাটি ব্যবহার করা যায়নি: ${error.message}`, `Could not use that saved address: ${error.message}`));
  }
});
document.getElementById('applyCouponBtn').addEventListener('click', applyCheckoutCoupon);
document.getElementById('cCoupon').addEventListener('input', event => {
  if (appliedCoupon && event.target.value.trim().toUpperCase() !== appliedCoupon.code.toUpperCase()) {
    appliedCoupon = null;
    setCouponMessage('');
    renderCart();
  }
});
document.getElementById('paymentPlan').addEventListener('change', () => renderCart());
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (!orderNotificationPanel.hidden) {
    orderNotificationPanel.hidden = true;
    orderNotificationsBtn.setAttribute('aria-expanded', 'false');
  }
  else if (document.getElementById('orderModal').classList.contains('open')) closeOrderModal();
  else if (cartPage.classList.contains('open')) closeCart();
});
document.getElementById('cartSuccessBtn').addEventListener('click', closeCart);

cartCheckout.addEventListener('submit', async event => {
  event.preventDefault();
  const staticStorefront = window.BarakahStore.isStaticMode();
  cartMsg.style.display = 'none';
  const name = document.getElementById('cName').value.trim();
  const phone = document.getElementById('cPhone').value.trim();
  const address = document.getElementById('cAddress').value.trim();
  const divisionLocation = getSelectedDivision();
  const districtLocation = getSelectedDistrict();
  const thanaLocation = getSelectedThana();
  if (!cart.length || name.length < 2 || !isValidPhone(phone) || address.length < 5 || !divisionLocation || !districtLocation || !thanaLocation) {
    cartMsg.textContent = tr('নাম, সঠিক ফোন, সম্পূর্ণ ঠিকানা এবং বিভাগ, জেলা ও থানা/উপজেলা নির্বাচন করুন।', 'Enter your name, a valid phone and full address, then select division, district, and thana/upazila.');
    cartMsg.style.display = 'block';
    return;
  }
  const division = divisionLocation.name;
  const district = districtLocation.name;
  const thana = thanaLocation.name;
  const zone = district === 'Mymensingh' ? 'inside' : 'outside';
  const payment = document.querySelector('input[name="payment"]:checked')?.value || 'cod';
  const provider = document.getElementById('cProvider').value;
  const providerName = { bkash:'bKash', nagad:'Nagad', rocket:'Rocket' }[provider];
  const transactionId = document.getElementById('cTxn').value.trim();
  const enteredCouponCode = document.getElementById('cCoupon').value.trim().toUpperCase();
  let coupon = null;
  if (enteredCouponCode && !staticStorefront) {
    if (!appliedCoupon || appliedCoupon.code.toUpperCase() !== enteredCouponCode) {
      cartMsg.textContent = tr('অর্ডারের আগে কুপন কোডটি প্রয়োগ করুন।', 'Apply the coupon code before placing the order.');
      cartMsg.style.display = 'block';
      return;
    }
    try {
      coupon = findActiveCoupon(enteredCouponCode);
      if (!coupon) throw new Error('The coupon is no longer active.');
    } catch (error) {
      cartMsg.textContent = tr(`কুপন যাচাই করা যায়নি: ${error.message}`, `Could not validate coupon: ${error.message}`);
      cartMsg.style.display = 'block';
      return;
    }
  }
  if (!staticStorefront && payment === 'mobile' && hasUnpricedItems()) {
    cartMsg.textContent = tr('মোবাইল পেমেন্টের আগে সব পণ্যের দাম নিশ্চিত করতে হবে।', 'All product prices must be confirmed before mobile payment.');
    cartMsg.style.display = 'block';
    return;
  }
  const totals = cartTotals();
  const discount = calculateCouponDiscount(totals.subtotal, coupon);
  const deliveryCharge = district === 'Mymensingh' ? 100 : 150;
  const total = hasUnpricedItems() ? null : totals.subtotal + deliveryCharge - discount;
  const paymentPlanPercent = payment === 'mobile' ? Number(document.getElementById('paymentPlan').value) : null;
  if (!staticStorefront && payment === 'mobile' && ![25, 50, 100].includes(paymentPlanPercent)) {
    cartMsg.textContent = tr('মোবাইল পেমেন্টের জন্য ২৫%, ৫০% বা সম্পূর্ণ পেমেন্ট বেছে নিন।', 'Choose 25%, 50%, or full payment for mobile banking.');
    cartMsg.style.display = 'block';
    return;
  }
  let destination = '';
  if (payment === 'mobile' && !staticStorefront) {
    if (total === null) {
      cartMsg.textContent = tr('মোবাইল পেমেন্টের আগে মোট দাম নিশ্চিত করতে হবে।', 'The total must be confirmed before mobile payment.');
      cartMsg.style.display = 'block';
      return;
    }
    try {
      destination = paymentDestination(provider);
    } catch (error) {
      cartMsg.textContent = tr(`পেমেন্ট লিংক প্রস্তুত নয়: ${error.message} ক্যাশ অন ডেলিভারি বেছে নিন অথবা অ্যাডমিন প্যানেলে লিংক যোগ করুন।`, `Payment link is not ready: ${error.message} Choose cash on delivery or add the link in the admin panel.`);
      cartMsg.style.display = 'block';
      return;
    }
  }
  const paymentDueNow = payment === 'mobile' && total !== null && paymentPlanPercent
    ? Math.round(total * paymentPlanPercent) / 100
    : null;
  const orderLines = cart.map(item => {
    const p = products.find(product => product.id === item.productId);
    if (!p) return null;
    return {
      productId:p.id,
      name:activeLang === 'en' ? p.en : p.bn,
      nameBn:p.bn,
      nameEn:p.en,
      quantity:item.quantity,
      unit:p.un,
      unitPrice:p.num,
      lineTotal:p.num === null ? null : p.num * item.quantity
    };
  }).filter(Boolean);
  if (staticStorefront) {
    const unitLabels = { L:tr('লিটার', 'L'), litre:tr('লিটার', 'L'), kg:tr('কেজি', 'kg'), pc:tr('টি', 'pc') };
    const itemLines = orderLines.map(item => {
      const quantity = new Intl.NumberFormat(activeLang === 'en' ? 'en-BD' : 'bn-BD').format(item.quantity);
      const price = item.lineTotal === null ? tr('দাম নিশ্চিত হবে', 'Price to be confirmed') : formatTaka(item.lineTotal);
      return `• ${item.name} × ${quantity} ${unitLabels[item.unit] || item.unit} — ${price}`;
    });
    const locationNames = activeLang === 'en'
      ? [thana, district, division]
      : [thanaLocation.bnName, districtLocation.bnName, divisionLocation.bnName];
    const paymentDetails = payment === 'mobile'
      ? `${providerName || provider} — ${tr('পেমেন্টের তথ্য খামার WhatsApp-এ নিশ্চিত করবে; এই সাইটে পেমেন্ট হয়নি।', 'confirm payment details with the farm on WhatsApp; no payment was processed on this site.')}`
      : tr('ক্যাশ অন ডেলিভারি', 'Cash on delivery');
    const whatsappOrder = [
      tr('বারাকাহ এগ্রোতে নতুন অর্ডার', 'New order for Barakah Agro'),
      '',
      `${tr('নাম', 'Name')}: ${name}`,
      `${tr('ফোন', 'Phone')}: ${phone}`,
      `${tr('ডেলিভারির ঠিকানা', 'Delivery address')}: ${address}`,
      `${tr('এলাকা', 'Area')}: ${locationNames.join(', ')}`,
      '',
      `${tr('পণ্যসমূহ', 'Items')}:`,
      ...itemLines,
      `${tr('ডেলিভারি চার্জ', 'Delivery charge')}: ${formatTaka(deliveryCharge)}`,
      ...(enteredCouponCode ? [`${tr('কুপন কোড (যাচাই সাপেক্ষে)', 'Coupon code (subject to confirmation)')}: ${enteredCouponCode}`] : []),
      `${tr('আনুমানিক মোট (খামার নিশ্চিত করবে)', 'Estimated total (subject to farm confirmation)')}: ${total === null ? tr('দাম নিশ্চিত হবে', 'Price to be confirmed') : formatTaka(total)}`,
      `${tr('পেমেন্ট', 'Payment')}: ${paymentDetails}`,
      '',
      tr('অনুগ্রহ করে অর্ডার ও চূড়ান্ত দাম নিশ্চিত করুন।', 'Please confirm this order and the final total.')
    ].join('\n');
    try {
      openWhatsAppMessage(whatsappOrder);
    } catch (error) {
      cartMsg.textContent = tr(`WhatsApp-এ অর্ডার খোলা যায়নি: ${error.message}`, `Could not open the WhatsApp order: ${error.message}`);
      cartMsg.style.display = 'block';
    }
    return;
  }
  let savedOrder;
  const submitButton = cartCheckout.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    savedOrder = await window.BarakahStore.addOrder({
      customer:name,
      phone,
      address,
      division,
      divisionBn:divisionLocation.bnName,
      district,
      districtBn:districtLocation.bnName,
      thana,
      thanaBn:thanaLocation.bnName,
      thanaId:thanaLocation.id,
      thanaType:thanaLocation.type,
      deliveryZone:zone,
      deliveryCharge,
      items:orderLines.map(item => `${item.name} × ${item.quantity} ${item.unit}`).join(', '),
      orderLines,
      subtotal:hasUnpricedItems() ? null : totals.subtotal,
      couponCode:coupon ? coupon.code : '',
      discount,
      amount:total,
      paymentMethod:payment,
      paymentProvider:payment === 'mobile' ? providerName : '',
      paymentPlanPercent,
      paymentDueNow,
      balanceDue:payment === 'mobile' ? total - paymentDueNow : null,
      transactionId,
      status:'pending',
      date:(() => { const today = new Date(); return `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`; })()
    });
  } catch (error) {
    submitButton.disabled = false;
    cartMsg.textContent = tr(`অর্ডারটি সংরক্ষণ করা যায়নি: ${error.message}`, `Could not save the order: ${error.message}`);
    cartMsg.style.display = 'block';
    return;
  }
  submitButton.disabled = false;
  currentSuccessOrder = savedOrder;
  renderOrderSuccess(savedOrder, activeLang);
  try {
    rememberCustomerOrder(savedOrder);
    renderOrderNotifications();
  } catch (error) {
    showShopToast(tr(`অর্ডারটি সংরক্ষিত হয়েছে, তবে বিজ্ঞপ্তি সেট করা যায়নি: ${error.message}`, `Order saved, but notifications could not be set up: ${error.message}`));
  }
  try {
    rememberDeliveryAddress(normalizePhone(phone), {
      address,
      division,
      divisionBn:divisionLocation.bnName,
      district,
      districtBn:districtLocation.bnName,
      thana,
      thanaBn:thanaLocation.bnName,
      thanaId:thanaLocation.id
    });
  } catch (error) {
    showShopToast(tr(`অর্ডারটি সংরক্ষিত হয়েছে, তবে ঠিকানা সংরক্ষণ করা যায়নি: ${error.message}`, `Order saved, but the address could not be saved: ${error.message}`));
  }
  if (payment === 'mobile') {
    cart = [];
    saveCart();
    cartSuccess.classList.add('show');
    renderCart();
    try {
      const target = buildPaymentUrl(destination, savedOrder, savedOrder.paymentDueNow, savedOrder.paymentPlanPercent);
      window.location.assign(target);
      return;
    } catch (error) {
      showShopToast(tr(`অর্ডার #${savedOrder.id} সংরক্ষিত হয়েছে, কিন্তু পেমেন্টে নেওয়া যায়নি: ${error.message}`, `Order #${savedOrder.id} was saved, but the payment page could not be opened: ${error.message}`));
    }
  }
  cartBody.hidden = true;
  cartSummary.hidden = true;
  cartCheckout.hidden = true;
  cartSuccess.classList.add('show');
  cartPage.classList.add('order-success-open');
});
window.addEventListener('storage', event => {
  if (event.key === SAVED_ADDRESSES_KEY) {
    renderSavedAddressSuggestions();
  } else if (event.key === CUSTOMER_ORDER_IDS_KEY || event.key === CUSTOMER_ORDER_READ_KEY) {
    renderOrderNotifications();
  }
});
window.addEventListener('barakah:data-updated', () => {
  try {
    applyWebsiteContent();
    if (appliedCoupon) {
      appliedCoupon = findActiveCoupon(appliedCoupon.code);
      if (!appliedCoupon) setCouponMessage(tr('এই কুপনটি আর চালু নেই।', 'This coupon is no longer active.'), true);
    }
    refreshSharedProducts();
  } catch (error) {
    showShopToast(tr(`তথ্য আপডেট করা যায়নি: ${error.message}`, `Could not refresh data: ${error.message}`));
  }
});
window.setInterval(() => {
  if (window.BarakahStore.isStaticMode()) return;
  window.BarakahStore.refreshPublic().catch(error => {
    showShopToast(tr(`তথ্য আপডেট করা যায়নি: ${error.message}`, `Could not refresh data: ${error.message}`));
  });
  window.BarakahStore.refreshCustomerOrders().then(renderOrderNotifications).catch(error => {
    showShopToast(tr(`অর্ডারের অবস্থা আপডেট করা যায়নি: ${error.message}`, `Could not refresh order statuses: ${error.message}`));
  });
}, 30000);
refreshAddressOptions();
loadCart();
renderCart();
window.BarakahStore.refreshCustomerOrders().then(renderOrderNotifications).catch(error => {
  orderNotificationList.innerHTML = `<p class="notification-empty">${tr('বিজ্ঞপ্তি লোড করা যায়নি:', 'Could not load notifications:')} ${escapeHtml(error.message)}</p>`;
});

/* ---------- Order form ---------- */
const form = document.getElementById('orderForm');
const formErr = document.getElementById('formErr');
const inquirySuccessToast = document.getElementById('inquirySuccessToast');
let inquiryToastTimer, inquiryToastHideTimer;
function showInquirySuccess(){
  clearTimeout(inquiryToastTimer);
  clearTimeout(inquiryToastHideTimer);
  inquirySuccessToast.hidden = false;
  inquirySuccessToast.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => inquirySuccessToast.classList.add('show'));
  inquiryToastTimer = setTimeout(() => {
    inquirySuccessToast.classList.remove('show');
    inquirySuccessToast.setAttribute('aria-hidden', 'true');
    inquiryToastHideTimer = setTimeout(() => { inquirySuccessToast.hidden = true; }, 300);
  }, 2800);
}
form.addEventListener('submit', async e => {
  e.preventDefault();
  const name = form.name.value.trim();
  const phone = form.phone.value.trim();
  const phoneDigits = phone.replace(/[০-৯]/g, digit => String('০১২৩৪৫৬৭৮৯'.indexOf(digit))).replace(/[\s()-]/g, '');
  const valid = name.length >= 2 && /^(\+?88)?01[3-9]\d{8}$/.test(phoneDigits);
  formErr.style.display = valid ? 'none' : 'block';
  if (!valid) {
    formErr.textContent = formErr.getAttribute(activeLang === 'en' ? 'data-en' : 'data-bn')
      || tr('অনুগ্রহ করে নাম ও সঠিক ফোন নম্বর দিন।', 'Please provide your name and a valid phone number.');
    return;
  }
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    const selectedProduct = products.find(item => String(item.id) === form.product.value);
    const product = selectedProduct
      ? (activeLang === 'en' ? selectedProduct.en : selectedProduct.bn)
      : (form.product.value === 'service' ? tr('লাইভস্টক সেবা', 'Livestock service') : tr('অন্যান্য', 'Other'));
    const message = form.message.value.trim();
    if (window.BarakahStore.isStaticMode()) {
      const whatsappInquiry = [
        tr('বারাকাহ এগ্রোতে নতুন বার্তা', 'New message for Barakah Agro'),
        '',
        `${tr('নাম', 'Name')}: ${name}`,
        `${tr('ফোন', 'Phone')}: ${phone}`,
        `${tr('পণ্য/বিষয়', 'Product/topic')}: ${product}`,
        ...(message ? [`${tr('বার্তা', 'Message')}: ${message}`] : [])
      ].join('\n');
      openWhatsAppMessage(whatsappInquiry);
      return;
    }
    await window.BarakahStore.addOrder({
      customer:name,
      phone,
      address:'',
      items:[product, message].filter(Boolean).join(' — '),
      inquiryProduct:product,
      message,
      amount:null,
      paymentMethod:'',
      status:'pending',
      kind:'inquiry',
      inquiryStatus:'unread',
      date:(() => { const today = new Date(); return `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`; })()
    });
    form.reset();
    showInquirySuccess();
  } catch (error) {
    formErr.textContent = `${tr('বার্তা সংরক্ষণ করা যায়নি', 'Could not save your inquiry')}: ${error.message}`;
    formErr.style.display = 'block';
  } finally {
    submitButton.disabled = false;
  }
});
})();
