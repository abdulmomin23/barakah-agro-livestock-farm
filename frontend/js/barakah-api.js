(() => {
  const csrfCookie = 'barakah_csrf';
  const customerTokensKey = 'barakahCustomerOrderTokensV1';
  const publicState = {
    products:[],
    siteContent:null,
    coupons:[],
    paymentLinks:{ bkash:'', nagad:'', rocket:'' },
    customerOrders:[]
  };
  let staticMode = false;

  function readCookie(name){
    const cookie = document.cookie.split('; ').find(item => item.startsWith(`${name}=`));
    return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : '';
  }

  async function request(path, options = {}){
    const method = (options.method || 'GET').toUpperCase();
    const headers = new Headers(options.headers || {});
    if (options.body !== undefined) headers.set('Content-Type', 'application/json');
    if (method !== 'GET' && method !== 'HEAD' && path.startsWith('/api/admin/')) {
      headers.set('X-CSRF-Token', readCookie(csrfCookie));
    }
    if (method !== 'GET' && method !== 'HEAD' && path === '/api/auth/logout') {
      headers.set('X-CSRF-Token', readCookie(csrfCookie));
    }
    const response = await fetch(path, {
      ...options,
      method,
      headers,
      credentials:'same-origin',
      body:options.body === undefined ? undefined : JSON.stringify(options.body)
    });
    if (response.status === 204) return null;
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = typeof result.detail === 'string' ? result.detail : `Request failed (${response.status}).`;
      if (response.status === 401 && path.startsWith('/api/admin/')) {
        window.dispatchEvent(new CustomEvent('barakah:auth-expired'));
      }
      throw Object.assign(new Error(message), { status:response.status });
    }
    return result;
  }

  function readCustomerTokens(){
    const raw = localStorage.getItem(customerTokensKey);
    if (raw === null) return {};
    const tokens = JSON.parse(raw);
    if (!tokens || typeof tokens !== 'object' || Array.isArray(tokens)) {
      throw new Error('Saved order tracking tokens are invalid.');
    }
    return tokens;
  }

  async function refreshPublic(){
    let data;
    try {
      data = await request('/api/public/bootstrap');
      staticMode = false;
    } catch (error) {
      if (error.status !== 404) throw error;
      const response = await fetch(new URL('backend/seed.json', document.baseURI));
      if (!response.ok) {
        throw new Error(`Could not load static storefront data (${response.status}).`);
      }
      const seed = await response.json();
      staticMode = true;
      data = {
        products:seed.products,
        siteContent:seed.siteContent,
        coupons:[],
        paymentLinks:{ bkash:'', nagad:'', rocket:'' }
      };
    }
    publicState.products = data.products;
    publicState.siteContent = data.siteContent;
    publicState.coupons = data.coupons || [];
    publicState.paymentLinks = data.paymentLinks || { bkash:'', nagad:'', rocket:'' };
    window.dispatchEvent(new CustomEvent('barakah:data-updated'));
    return data;
  }

  async function refreshCustomerOrders(){
    if (staticMode) return [];
    const tokens = readCustomerTokens();
    const entries = Object.entries(tokens);
    const orders = await Promise.all(entries.map(async ([id, token]) => {
      const order = await request(`/api/orders/${encodeURIComponent(id)}`, {
        headers:{ 'X-Order-Token':token }
      });
      return order;
    }));
    publicState.customerOrders = orders.sort((a, b) => Number(a.id) - Number(b.id));
    return [...publicState.customerOrders];
  }

  const store = {
    ready:Promise.resolve(),
    isStaticMode(){ return staticMode; },
    refreshPublic,
    refreshCustomerOrders,
    getProducts(){ return structuredClone(publicState.products); },
    getSiteContent(){ return structuredClone(publicState.siteContent); },
    getCoupons(){ return structuredClone(publicState.coupons); },
    getPaymentLinks(){ return structuredClone(publicState.paymentLinks); },
    getOrders(){ return structuredClone(publicState.customerOrders); },
    async addOrder(order){
      if (staticMode) throw new Error('Orders on this static site must be sent through WhatsApp.');
      const saved = await request('/api/orders', { method:'POST', body:order });
      if (saved.customerToken && saved.kind !== 'inquiry') {
        try {
          const tokens = readCustomerTokens();
          tokens[saved.id] = saved.customerToken;
          const ids = Object.keys(tokens).map(Number).sort((a, b) => b - a).slice(0, 30);
          const retained = Object.fromEntries(ids.map(id => [id, tokens[id]]));
          localStorage.setItem(customerTokensKey, JSON.stringify(retained));
        } catch (error) {
          window.dispatchEvent(new CustomEvent('barakah:tracking-storage-error', { detail:error.message }));
        }
        saved.customerToken = undefined;
      } else {
        saved.customerToken = undefined;
      }
      publicState.customerOrders = [
        ...publicState.customerOrders.filter(item => item.id !== saved.id),
        saved
      ];
      return structuredClone(saved);
    }
  };

  window.BarakahApi = {
    request,
    login(username, password){
      return request('/api/auth/login', { method:'POST', body:{ username, password } });
    },
    logout(){
      return request('/api/auth/logout', { method:'POST' });
    },
    checkSession(){
      return request('/api/auth/session');
    },
    loadAdmin(){
      return request('/api/admin/bootstrap');
    }
  };
  store.ready = document.getElementById('loginForm') ? Promise.resolve() : refreshPublic();
  window.BarakahStore = store;
})();
