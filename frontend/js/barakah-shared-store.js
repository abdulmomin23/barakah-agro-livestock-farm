(() => {
  const key = 'barakahAgroSharedDataV1';
  const defaultProducts = [
    { id:1, name:'খাঁটি গরুর দুধ', en:"Pure Cow's Milk", cat:'Dairy', price:85, unit:'litre', stock:120 },
    { id:2, name:'খামারের ডিম', en:'Farm Eggs', cat:'Poultry', price:15, unit:'pc', stock:480 },
    { id:3, name:'দেশি মুরগি', en:'Country Chicken', cat:'Poultry', price:480, unit:'kg', stock:60 },
    { id:4, name:'অর্গানিক শাকসবজি', en:'Organic Vegetables', cat:'Vegetables', price:40, unit:'kg', stock:85 },
    { id:5, name:'খামারি গরু', en:'Farm-Raised Cattle', cat:'Livestock', price:95000, unit:'pc', stock:8 },
    { id:6, name:'খাঁটি মধু', en:'Pure Honey', cat:'Pantry', price:650, unit:'kg', stock:14 },
    { id:7, name:'গরুর ঘি', en:'Ghee', cat:'Dairy', price:1200, unit:'kg', stock:22 },
    { id:8, name:'জৈব সার', en:'Organic Compost', cat:'Crops', price:20, unit:'kg', stock:500 },
    { id:9, name:'খাঁটি দই', en:'Pure Curd', cat:'Dairy', price:120, unit:'kg', stock:9 },
    { id:10, name:'দেশি হাঁস', en:'Country Duck', cat:'Poultry', price:450, unit:'kg', stock:35 },
    { id:11, name:'মৌসুমি ফল', en:'Seasonal Fruits', cat:'Vegetables', price:90, unit:'kg', stock:70 },
    { id:12, name:'জৈব চাল', en:'Organic Rice', cat:'Crops', price:70, unit:'kg', stock:300 }
  ];
  const clone = value => JSON.parse(JSON.stringify(value));

  function readState(){
    const raw = localStorage.getItem(key);
    if (raw === null) {
      const state = { version:1, products:clone(defaultProducts), orders:[], coupons:[], paymentLinks:{ bkash:'', nagad:'', rocket:'' } };
      localStorage.setItem(key, JSON.stringify(state));
      return state;
    }
    const state = JSON.parse(raw);
    if (state?.version !== 1 || !Array.isArray(state.products) || !Array.isArray(state.orders)) {
      throw new Error('Shared farm data is invalid. Clear the local prototype data and reload.');
    }
    if (state.coupons === undefined) state.coupons = [];
    if (!Array.isArray(state.coupons)) throw new Error('Shared coupon data is invalid.');
    if (state.paymentLinks === undefined) state.paymentLinks = { bkash:'', nagad:'', rocket:'' };
    if (!state.paymentLinks || typeof state.paymentLinks !== 'object' || Array.isArray(state.paymentLinks)
      || ['bkash','nagad','rocket'].some(provider => typeof state.paymentLinks[provider] !== 'string')) {
      throw new Error('Shared payment link data is invalid.');
    }
    return state;
  }
  function writeState(state){
    localStorage.setItem(key, JSON.stringify(state));
  }

  window.BarakahStore = {
    key,
    getProducts(){ return clone(readState().products); },
    saveProducts(products){
      const state = readState();
      state.products = clone(products);
      writeState(state);
    },
    getOrders(){ return clone(readState().orders); },
    getCoupons(){ return clone(readState().coupons); },
    saveCoupons(coupons){
      if (!Array.isArray(coupons)) throw new TypeError('Coupons must be an array.');
      const state = readState();
      state.coupons = clone(coupons);
      writeState(state);
    },
    getPaymentLinks(){ return clone(readState().paymentLinks); },
    savePaymentLinks(paymentLinks){
      if (!paymentLinks || typeof paymentLinks !== 'object' || Array.isArray(paymentLinks)
        || ['bkash','nagad','rocket'].some(provider => typeof paymentLinks[provider] !== 'string')) {
        throw new TypeError('Payment links must include bKash, Nagad, and Rocket strings.');
      }
      const state = readState();
      state.paymentLinks = clone(paymentLinks);
      writeState(state);
    },
    addOrder(order){
      const state = readState();
      const latestId = state.orders.reduce((max, saved) => Math.max(max, Number(saved.id) || 0), 0);
      const saved = { ...order, id:Math.max(Date.now(), latestId + 1) };
      state.orders.push(saved);
      writeState(state);
      return clone(saved);
    },
    setOrderStatus(id, status){
      const state = readState();
      const order = state.orders.find(item => item.id === id);
      if (!order) throw new Error(`Order ${id} was not found.`);
      order.status = status;
      writeState(state);
      return clone(order);
    },
    setInquiryStatus(id, status){
      const transitions = { unread:['read'], read:['processing','solved'], processing:['solved'], solved:[] };
      if (!Object.prototype.hasOwnProperty.call(transitions, status)) throw new TypeError(`Invalid inquiry status: ${status}`);
      const state = readState();
      const inquiry = state.orders.find(item => item.id === id && item.kind === 'inquiry');
      if (!inquiry) throw new Error(`Inquiry ${id} was not found.`);
      const current = inquiry.inquiryStatus || 'unread';
      if (!transitions[current]?.includes(status)) throw new Error(`Inquiry ${id} cannot move from ${current} to ${status}.`);
      inquiry.inquiryStatus = status;
      writeState(state);
      return clone(inquiry);
    }
  };
})();
