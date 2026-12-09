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
  const defaultSiteContent = {
    hero:{
      title:{ bn:'আমাদের খামার থেকে, সরাসরি আপনার ঘরের টেবিলে।', en:'From our fields to your family table.' },
      description:{ bn:'বারাকাহ এগ্রো এন্ড লাইভস্টক ফার্ম থেকে পাচ্ছেন খাঁটি গরুর দুধ, অর্গানিক শাকসবজি, দেশি মুরগি, খামারের ডিম ও সুস্থ-সবল গরু — যত্নে বড় করা, সততায় সরবরাহ করা।', en:'Barakah Agro & Livestock Farm brings you pure cow’s milk, organic vegetables, country chicken, farm eggs and healthy cattle — raised with care, delivered with honesty.' },
      callLabel:{ bn:'অর্ডার করতে কল করুন', en:'Call to order' },
      whatsappLabel:{ bn:'হোয়াটসঅ্যাপে মেসেজ করুন', en:'Message on WhatsApp' },
      stats:[
        { value:'১২+', bn:'বছরের কৃষি অভিজ্ঞতা', en:'Years of farming' },
        { value:'৮৫০+', bn:'সন্তুষ্ট পরিবার', en:'Happy families served' },
        { value:'১২০+', bn:'গবাদি পশু ও হাঁস-মুরগি', en:'Cattle & poultry' }
      ],
      banners:{ slides:[], side:null }
    },
    productsSection:{
      title:{ bn:'খামার থেকে তাজা', en:'Fresh from the farm' },
      intro:{ bn:'প্রতিটি পণ্য আমাদের নিজস্ব খামারে উৎপাদিত ও তাজা সরবরাহ করা হয়। মূল্যগুলো অস্থায়ী — আজকের দর জানতে কল করুন।', en:"Every product is produced on our own farm and delivered fresh. Prices shown are placeholders — call for today's rate." }
    },
    services:{
      title:{ bn:'আমরা যা করি', en:'What we do' },
      intro:{ bn:'দৈনন্দিন পণ্যের পাশাপাশি খামার থেকে লাইভস্টক ও কৃষি সেবাও দেওয়া হয়।', en:'Beyond daily products, the farm offers hands-on livestock and agriculture services.' },
      items:[
        { id:1, bn:'পশু বিক্রয় ও কুরবানি', en:'Livestock Sales & Qurbani', bnD:'সুস্থ গরুর বাছুর, গাভী ও কুরবানির পশু সরাসরি খামার থেকে।', enD:'Healthy calves, milch cows and Qurbani animals direct from the farm.' },
        { id:2, bn:'দুগ্ধ খামার পরামর্শ', en:'Dairy Farm Consulting', bnD:'ছোট আকারের দুগ্ধ খামার গড়ে তোলায় পরামর্শ ও প্রশিক্ষণ।', enD:'Guidance and hands-on training to set up small dairy farms.' },
        { id:3, bn:'কৃত্রিম প্রজনন সেবা', en:'Artificial Insemination', bnD:'নিবন্ধিত টেকনিশিয়ানের মাধ্যমে প্রজনন সেবা।', enD:'Breeding services by a registered technician.' },
        { id:4, bn:'জৈব সার সরবরাহ', en:'Organic Fertilizer Supply', bnD:'বাগান ও কৃষি জমির জন্য ভার্মি ও গোবর সার পাইকারি।', enD:'Bulk vermicompost and cow-dung fertilizer for gardens and fields.' },
        { id:5, bn:'পোলট্রি পরামর্শ', en:'Poultry Advice', bnD:'দেশি মুরগি পালনের শুরু থেকে বাজারজাত পর্যন্ত পরামর্শ।', enD:'From raising country chickens to marketing them.' },
        { id:6, bn:'খামার ভ্রমণ', en:'Farm Visits', bnD:'স্কুল-কলেজ দল ও আগ্রহী ক্রেতাদের জন্য নির্ধারিত খামার ভ্রমণ।', enD:'Scheduled visits for school groups and interested buyers.' }
      ]
    },
    story:{
      year:'২০১৩',
      tagline:{ bn:'একটি গরু আর একটি বড় স্বপ্ন নিয়ে যাত্রা শুরু', en:'Established with a single cow and a big dream' },
      title:{ bn:'বিশ্বাস ও বরকতের উপর গড়া একটি পারিবারিক খামার', en:'A family farm built on trust and barakah' },
      description:{ bn:'বারাকাহ এগ্রো এন্ড লাইভস্টক ফার্ম শুরু হয়েছিল ছোট থেকে, বেড়েছে সৎ পরিশ্রমের মধ্য দিয়ে। আমরা গবাদি পশু ও হাঁস-মুরগি পালন করি ক্ষতিকর শর্টকাট ছাড়াই, প্রাকৃতিক সারে শাকসবজি ফলাই এবং জেলার পরিবার ও স্থানীয় দোকানে সরাসরি বিক্রি করি।', en:'Barakah Agro & Livestock Farm started small and grew through honest work. We raise our cattle and poultry without harmful shortcuts, grow vegetables with natural compost, and sell directly to families and local shops across the district.' },
      points:[
        { bn:'হরমোন বা কৃত্রিম গ্রোথ এনহ্যান্সার নেই', en:'No hormones or artificial growth enhancers' },
        { bn:'খামারেই প্রাকৃতিক উপাদানে তৈরি খাদ্য', en:'Feed prepared on-farm with natural ingredients' },
        { bn:'নিয়মিত পশু চিকিৎসক পরিদর্শন ও পরিচ্ছন্ন বাসস্থান', en:'Regular vet checkups and clean housing' },
        { bn:'হালুয়াঘাট এলাকায় প্রতিদিন তাজা ডেলিভারি', en:'Daily fresh delivery in the Haluaghat area' }
      ]
    },
    contact:{
      title:{ bn:'অর্ডার করুন অথবা যেকোনো কিছু জিজ্ঞাসা করুন', en:'Place an order or ask anything' },
      intro:{ bn:'কল করুন, হোয়াটসঅ্যাপ করুন অথবা ফর্ম পূরণ করুন — কার্যদিবসের মধ্যেই জবাব দেওয়া হয়।', en:'Call, WhatsApp or fill in the form — we reply within business hours.' },
      phone:'+88 01631471516',
      email:'barakahagrolivestockfarm@gmail.com',
      address:{ bn:'সোমনিয়পাড়, হালুয়াঘাট, ময়মনসিংহ', en:'Somoniya Para, Haluaghat, Mymensingh' },
      hours:{ bn:'শনিবার–বৃহস্পতিবার, সকাল ১০টা–রাত ৮টা; শুক্রবার, বিকেল ৩টা–রাত ৮টা', en:'Saturday–Thursday, 10:00 AM–8:00 PM; Friday, 3:00 PM–8:00 PM' },
      formTitle:{ bn:'অর্ডার / জিজ্ঞাসা ফরম', en:'Order / inquiry form' },
      nameLabel:{ bn:'আপনার নাম *', en:'Your name *' },
      phoneLabel:{ bn:'ফোন নম্বর *', en:'Phone *' },
      productLabel:{ bn:'কী প্রয়োজন?', en:'What do you need?' },
      messageLabel:{ bn:'বার্তা', en:'Message' },
      namePlaceholder:{ bn:'যেমন: রহিম উদ্দিন', en:'e.g. Rahim Uddin' },
      phonePlaceholder:{ bn:'০১XXXXXXXXX', en:'01XXXXXXXXX' },
      messagePlaceholder:{ bn:'পরিমাণ, ডেলিভারির ঠিকানা, পছন্দের সময়…', en:'Quantity, delivery address, preferred time…' },
      submitLabel:{ bn:'বার্তা পাঠান', en:'Send inquiry' },
      errorMessage:{ bn:'অনুগ্রহ করে নাম ও সঠিক ফোন নম্বর দিন।', en:'Please fill in your name and a valid phone number.' },
      successMessage:{ bn:'আপনার জিজ্ঞাসাটি সফলভাবে পাঠানো হয়েছে।', en:'Your inquiry was sent successfully.' },
      phoneCaption:{ bn:'ফোন', en:'Phone' },
      emailCaption:{ bn:'ইমেইল', en:'Email' },
      addressCaption:{ bn:'খামারের ঠিকানা', en:'Farm address' },
      hoursCaption:{ bn:'খোলার সময়', en:'Opening hours' }
    },
    branding:{
      logo:'',
      name:{ bn:'বারাকাহ এগ্রো এন্ড লাইভস্টক ফার্ম', en:'Barakah Agro & Livestock Farm' },
      tagline:{ bn:'আমাদের খামার থেকে সরাসরি আপনার ঘরে।', en:'Fresh from our farm to your home.' },
      copyright:{ bn:'সর্বস্বত্ব সংরক্ষিত।', en:'All rights reserved.' },
      social:{
        facebook:'https://www.facebook.com/profile.php?id=61589527175594',
        instagram:'https://www.instagram.com/barakahagrolivestockfarm/',
        youtube:'https://www.youtube.com/@BarakahAgroLivestockFarm'
      }
    },
    gallerySection:{
      title:{ bn:'খামারের এক ঝলক', en:'Glimpses of the farm' },
      intro:{ bn:'আমাদের খামারের কিছু মুহূর্ত।', en:'A few moments from our farm.' }
    },
    gallery:[
      { id:1, cls:'g1', bn:'দুগ্ধ খামারের সকাল', en:'Morning at the dairy', image:'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=900&q=80' },
      { id:2, cls:'g2', bn:'দেশি মুরগি', en:'Country chickens', image:'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=900&q=80' },
      { id:3, cls:'g3', bn:'অর্গানিক বাগান', en:'Organic garden', image:'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=80' },
      { id:4, cls:'g4', bn:'সোমনিয়পাড় খামার, ড্রোন ভিউ', en:'Somoniya Para farm, aerial view', image:'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80' },
      { id:5, cls:'g5', bn:'খামারের ডিম', en:'Fresh farm eggs', image:'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c3f?auto=format&fit=crop&w=900&q=80' },
      { id:6, cls:'g6', bn:'গোয়াল ঘর', en:'The cattle shed', image:'https://images.unsplash.com/photo-1625246333195-78d4f61ad8dc?auto=format&fit=crop&w=900&q=80' },
      { id:7, cls:'g7', bn:'ধান ক্ষেত', en:'The paddy field', image:'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80' },
      { id:8, cls:'g8', bn:'দুধ দোহনের সময়', en:'Milking time', image:'https://images.unsplash.com/photo-1570042225831-d98fa7577f1e?auto=format&fit=crop&w=900&q=80' },
      { id:9, cls:'g9', bn:'পশু মেলায় আমাদের গরু', en:'Our cattle at the fair', image:'https://images.unsplash.com/photo-1527153857715-3908f2bae5e8?auto=format&fit=crop&w=900&q=80' }
    ]
  };
  const clone = value => JSON.parse(JSON.stringify(value));
  function mergeDefaults(defaultValue, savedValue){
    if (Array.isArray(defaultValue)) return Array.isArray(savedValue) ? clone(savedValue) : clone(defaultValue);
    if (defaultValue && typeof defaultValue === 'object') {
      const merged = {};
      Object.entries(defaultValue).forEach(([key, value]) => { merged[key] = mergeDefaults(value, savedValue?.[key]); });
      if (savedValue && typeof savedValue === 'object' && !Array.isArray(savedValue)) {
        Object.entries(savedValue).forEach(([key, value]) => {
          if (!Object.prototype.hasOwnProperty.call(merged, key)) merged[key] = clone(value);
        });
      }
      return merged;
    }
    return savedValue === undefined ? defaultValue : savedValue;
  }

  function readState(){
    const raw = localStorage.getItem(key);
    if (raw === null) {
      const state = { version:1, products:clone(defaultProducts), orders:[], coupons:[], paymentLinks:{ bkash:'', nagad:'', rocket:'' }, siteContent:clone(defaultSiteContent) };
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
    if (state.siteContent === undefined) {
      state.siteContent = clone(defaultSiteContent);
      writeState(state);
    } else if (!state.siteContent || typeof state.siteContent !== 'object' || Array.isArray(state.siteContent)) {
      throw new Error('Shared website content is invalid.');
    } else {
      const mergedContent = mergeDefaults(defaultSiteContent, state.siteContent);
      if (mergedContent.hero) delete mergedContent.hero.promotions;
      if (JSON.stringify(mergedContent) !== JSON.stringify(state.siteContent)) {
        state.siteContent = mergedContent;
        writeState(state);
      } else {
        state.siteContent = mergedContent;
      }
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
    getSiteContent(){ return clone(readState().siteContent); },
    saveSiteContent(content){
      if (!content || typeof content !== 'object' || Array.isArray(content)
        || !Array.isArray(content.hero?.stats) || !Array.isArray(content.services?.items)
        || !Array.isArray(content.hero?.banners?.slides) || !Array.isArray(content.story?.points)
        || !Array.isArray(content.gallery)) {
        throw new TypeError('Website content is incomplete or invalid.');
      }
      const state = readState();
      const bannerIds = new Set();
      const productIds = new Set(state.products.map(product => Number(product.id)));
      const banners = [...content.hero.banners.slides, ...(content.hero.banners.side ? [content.hero.banners.side] : [])];
      banners.forEach(banner => {
        const image = typeof banner?.image === 'string' ? banner.image.trim() : '';
        const validImage = /^data:image\/[a-z0-9.+-]+;base64,/i.test(image) || /^https:\/\//i.test(image);
        const productId = Number(banner?.productId);
        if (!banner || !Number.isSafeInteger(Number(banner.id)) || Number(banner.id) < 1
          || bannerIds.has(Number(banner.id)) || !validImage
          || !Number.isSafeInteger(productId) || !productIds.has(productId)) {
          throw new TypeError('Hero banners need a unique ID, image, and a valid linked product.');
        }
        bannerIds.add(Number(banner.id));
      });
      if (content.hero.banners.side !== null && !content.hero.banners.side) {
        throw new TypeError('The side banner must be an image linked to a product or left empty.');
      }
      state.siteContent = { ...clone(content), gallery:state.siteContent.gallery };
      writeState(state);
    },
    saveGallery(gallery){
      if (!Array.isArray(gallery)) throw new TypeError('Gallery must be an array.');
      const state = readState();
      state.siteContent.gallery = clone(gallery);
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
