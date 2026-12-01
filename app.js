/* BBY Shopify Store Builder — runs entirely in the browser. No network calls, no AI calls. */
(function () {
  'use strict';

  var STORE_KEY = 'bby-shopify-store-builder:v1';
  var FILE_KIND = 'bby-shopify-store-builder';

  // Homepage sections. Names follow Shopify's free Dawn theme.
  var SECTIONS = {
    announcement: { name: 'Announcement bar', dawn: 'Announcement bar (inside the Header area)', about: 'A thin strip at the very top for one short message.' },
    hero: { name: 'Big welcome banner', dawn: 'Image banner', about: 'The first thing shoppers see: a photo, a headline and a button.' },
    featured: { name: 'Featured products', dawn: 'Featured collection', about: 'A row of products from one collection.' },
    collist: { name: 'Shop by collection', dawn: 'Collection list', about: 'Tiles that link to each collection.' },
    whyus: { name: 'Why shop with us', dawn: 'Multicolumn', about: '3 short reasons to trust your store.' },
    imgtext: { name: 'Our story (image + text)', dawn: 'Image with text', about: 'A photo beside a short story and a button to your About page.' },
    featuredProduct: { name: 'One star product', dawn: 'Featured product', about: 'Spotlight a single best seller.' },
    reviews: { name: 'Customer reviews', dawn: 'Multicolumn (or a reviews app)', about: 'Real reviews only. Turn this on once you have them.' },
    richtext: { name: 'Brand promise', dawn: 'Rich text', about: 'A short heading and one or two sentences.' },
    faq: { name: 'Questions and answers', dawn: 'Collapsible content', about: 'Shipping, returns and sizing questions.' },
    newsletter: { name: 'Email signup', dawn: 'Email signup', about: 'Collect emails for launches and sales.' }
  };
  var DEFAULT_ORDER = [
    ['announcement', true], ['hero', true], ['featured', true], ['collist', true], ['whyus', true],
    ['imgtext', true], ['featuredProduct', false], ['reviews', false], ['richtext', false], ['faq', true], ['newsletter', true]
  ];
  var PAGES = {
    about: 'About us', contact: 'Contact', faq: 'FAQ', shipping: 'Shipping policy (draft)', returns: 'Return and refund policy (draft)'
  };

  function uid() { return Math.random().toString(36).slice(2, 9); }

  function blank() {
    return {
      kind: FILE_KIND, version: 1,
      store: { name: '', tagline: '', what: '', audience: '', tone: 'friendly', why: '', story: '', email: '', offer: '', shipping: '', returns: '', pod: false },
      products: [{ id: uid(), name: '', collection: '', price: '', desc: '', features: '' }],
      collections: [],
      brand: { primary: '#141a2b', accent: '#e3b54a', bg: '#ffffff', text: '#1d1d1f' },
      sections: DEFAULT_ORDER.map(function (s) { return { key: s[0], on: s[1] }; }),
      pages: { about: true, contact: true, faq: true, shipping: true, returns: true },
      ai: null,
      sent: {},
      updated: null
    };
  }

  function example() {
    var s = blank();
    s.store = {
      name: 'Northside Pup Supply',
      tagline: 'Gifts for people who talk to their dogs',
      what: 'dog-themed tees, mugs and tote bags',
      audience: 'dog moms and dog dads',
      tone: 'friendly',
      why: 'Original designs drawn in-house\nPrinted when you order, so nothing sits in a warehouse\nSmall shop: a real person answers every email',
      story: '',
      email: 'hello@northsidepup.example',
      offer: '',
      shipping: '',
      returns: '',
      pod: true
    };
    s.products = [
      { id: uid(), name: 'Dog Mom Era Tee', collection: 'Tees', price: '24.99', desc: 'a soft everyday tee for proud dog moms', features: 'Unisex fit\nPrinted after you order\nMachine washable' },
      { id: uid(), name: 'Zoomies Club Tee', collection: 'Tees', price: '24.99', desc: 'a tee for anyone whose dog runs laps at 9 p.m.', features: 'Unisex fit\nFront print' },
      { id: uid(), name: 'Coffee & Dog Hair Mug', collection: 'Mugs', price: '17.99', desc: 'an 11 oz ceramic mug for slow mornings with your pup', features: '11 oz ceramic\nPrinted on both sides' },
      { id: uid(), name: 'Walkies Tote Bag', collection: 'Totes & Gifts', price: '21.99', desc: 'a sturdy tote for treats, toys and poop bags', features: 'Cotton canvas\nGreat gift for new dog owners' }
    ];
    s.collections = [
      { id: uid(), name: 'Tees', notes: 'soft tees with original dog designs' },
      { id: uid(), name: 'Mugs', notes: 'ceramic mugs for coffee-and-cuddles mornings' },
      { id: uid(), name: 'Totes & Gifts', notes: 'easy gifts for the dog lovers in your life' }
    ];
    s.brand = { primary: '#1f3b57', accent: '#f2a541', bg: '#fffaf3', text: '#1d2430' };
    return s;
  }

  // ---------- state & storage ----------
  var state;
  var storageOK = true;
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) { var d = JSON.parse(raw); if (d && d.kind === FILE_KIND) return normalize(d); }
    } catch (e) { storageOK = false; }
    return blank();
  }
  function normalize(d) {
    var b = blank();
    var out = {
      kind: FILE_KIND, version: 1,
      store: Object.assign({}, b.store, d.store || {}),
      products: Array.isArray(d.products) ? d.products.map(function (p) { return Object.assign({ id: uid(), name: '', collection: '', price: '', desc: '', features: '' }, p); }) : b.products,
      collections: Array.isArray(d.collections) ? d.collections.map(function (c) { return Object.assign({ id: uid(), name: '', notes: '' }, c); }) : [],
      brand: Object.assign({}, b.brand, d.brand || {}),
      sections: b.sections,
      pages: Object.assign({}, b.pages, d.pages || {}),
      ai: d.ai && typeof d.ai === 'object' ? d.ai : null,
      sent: d.sent && typeof d.sent === 'object' && !Array.isArray(d.sent) ? d.sent : {},
      updated: d.updated || null
    };
    if (Array.isArray(d.sections)) {
      var seen = {}, list = [];
      d.sections.forEach(function (s) { if (s && SECTIONS[s.key] && !seen[s.key]) { seen[s.key] = 1; list.push({ key: s.key, on: !!s.on }); } });
      DEFAULT_ORDER.forEach(function (s) { if (!seen[s[0]]) list.push({ key: s[0], on: false }); });
      out.sections = list;
    }
    ['primary', 'accent', 'bg', 'text'].forEach(function (k) { if (!isHex(out.brand[k])) out.brand[k] = b.brand[k]; });
    return out;
  }
  var saveTimer;
  function save() {
    state.updated = new Date().toISOString();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); setSaveState('Saved in this browser'); }
      catch (e) { storageOK = false; setSaveState('Not saved here — use "Download project file"'); }
    }, 300);
  }
  function flushSave() {
    if (!saveTimer) return;
    clearTimeout(saveTimer); saveTimer = null;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { storageOK = false; }
  }
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flushSave(); });
  function setSaveState(t) { $('saveState').textContent = t; }

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function t(s) { return String(s == null ? '' : s).trim(); }
  function or(v, ph) { v = t(v); return v ? v : '[' + ph + ']'; }
  function dot(s) { s = t(s); return /[.!?]$/.test(s) ? s : s + '.'; }
  function cap(s) { s = t(s); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function lines(s) { return t(s).split(/\n+/).map(t).filter(Boolean); }
  function handle(s) { return t(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'untitled'; }
  function isHex(c) { return /^#[0-9a-f]{6}$/i.test(String(c || '')); }
  function clip(s, n) { s = t(s); if (s.length <= n) return s; var cut = s.slice(0, n - 1); var sp = cut.lastIndexOf(' '); return (sp > n * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:–-]+$/, '') + '…'; }
  function listJoin(arr) { if (arr.length < 2) return arr.join(''); return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1]; }
  function price(p) { p = t(p).replace(/^\$/, ''); return p ? '$' + p : ''; }
  var toastTimer;
  function toast(msg) { var el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2200); }

  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.top = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? 'Copied! Now paste it into Shopify.' : 'Could not copy automatically. Select the text and copy it by hand.');
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast('Copied! Now paste it into Shopify.'); }, fallback);
    } else fallback();
  }
  function download(name, text, type) {
    // Inside a claude.ai artifact preview, files must go through the platform's downloads capability.
    if (window.claude && typeof window.claude.use === 'function') {
      window.claude.use('downloads').then(function (d) {
        if (!d) { toast('Downloads aren\'t available in this preview. Use "Copy everything" instead.'); return; }
        return d.save({ filename: name, data: text }).then(function () { toast('Saved ' + name); }, function (err) {
          toast(err && err.code === 'declined' ? 'Download canceled.' : 'Couldn\'t save the file here. Use "Copy everything" instead.');
        });
      }, function () { toast('Couldn\'t save the file here. Use "Copy everything" instead.'); });
      return;
    }
    var blob = new Blob([text], { type: type || 'text/plain' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
    toast('Downloading ' + name);
  }

  // colour contrast (WCAG 2.x)
  function lum(hex) {
    var n = parseInt(hex.slice(1), 16), rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    var v = rgb.map(function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function labelOn(bg) { return ratio(bg, '#ffffff') >= ratio(bg, '#000000') ? '#ffffff' : '#000000'; }

  // ---------- derived data ----------
  function allCollections() {
    // collections typed on products are added automatically
    var names = {};
    state.collections.forEach(function (c) { if (t(c.name)) names[t(c.name).toLowerCase()] = 1; });
    var added = false;
    state.products.forEach(function (p) {
      var n = t(p.collection);
      if (n && !names[n.toLowerCase()]) { names[n.toLowerCase()] = 1; state.collections.push({ id: uid(), name: n, notes: '' }); added = true; }
    });
    if (added) save();
    return state.collections.filter(function (c) { return t(c.name); });
  }
  function productsIn(col) { var n = t(col.name).toLowerCase(); return state.products.filter(function (p) { return t(p.name) && t(p.collection).toLowerCase() === n; }); }
  function realProducts() { return state.products.filter(function (p) { return t(p.name); }); }
  function aiFor(listName, name) {
    if (!state.ai || !Array.isArray(state.ai[listName])) return null;
    var n = t(name).toLowerCase();
    for (var i = 0; i < state.ai[listName].length; i++) { var x = state.ai[listName][i]; if (x && t(x.name).toLowerCase() === n) return x; }
    return null;
  }
  function aiVal(path) {
    if (!state.ai) return '';
    var cur = state.ai; path.split('.').forEach(function (k) { cur = cur && typeof cur === 'object' ? cur[k] : undefined; });
    return typeof cur === 'string' ? t(cur) : '';
  }

  // ---------- copy writer (no AI) ----------
  var TONE = {
    friendly: {
      hero: function (s) { return { h: cap(or(s.what, 'what you sell')) + ' for ' + or(s.audience, 'your shoppers'), sub: t(s.tagline) || 'Made with love for ' + or(s.audience, 'your shoppers') + '. Find something that feels like you.', btn: 'Shop now' }; },
      colIntro: function (c, s) { return 'Browse our ' + t(c.name) + (t(c.notes) ? ': ' + t(c.notes) : '') + '. Picked with ' + or(s.audience, 'our shoppers') + ' in mind.'; },
      prodIntro: function (p) { return 'Meet the ' + t(p.name) + (t(p.desc) ? ': ' + dot(t(p.desc)) : '. [One sentence on what it is and who it is for.]'); },
      love: 'Why you\'ll love it', promise: 'Thanks for shopping small', news: { h: 'Join the list', p: 'Be the first to hear about new designs and sales. No spam, ever.' }
    },
    bold: {
      hero: function (s) { return { h: cap(or(s.what, 'what you sell')) + '. Built for ' + or(s.audience, 'your shoppers') + '.', sub: t(s.tagline) || 'No filler. Just the good stuff.', btn: 'Shop the collection' }; },
      colIntro: function (c, s) { return t(c.name) + (t(c.notes) ? ': ' + t(c.notes) : '') + '. Made for ' + or(s.audience, 'our shoppers') + '.'; },
      prodIntro: function (p) { return t(p.name) + (t(p.desc) ? ': ' + dot(t(p.desc)) : '. [One sentence on what it is and who it is for.]'); },
      love: 'Why it stands out', promise: 'We stand behind what we sell', news: { h: 'Get first dibs', p: 'New drops and sales go to the list first.' }
    },
    premium: {
      hero: function (s) { return { h: 'Thoughtfully made ' + or(s.what, 'what you sell'), sub: t(s.tagline) || 'Designed for ' + or(s.audience, 'your shoppers') + '.', btn: 'Explore the collection' }; },
      colIntro: function (c, s) { return 'Our ' + t(c.name) + ' collection' + (t(c.notes) ? ': ' + t(c.notes) : '') + '. Chosen for ' + or(s.audience, 'our customers') + '.'; },
      prodIntro: function (p) { return 'The ' + t(p.name) + (t(p.desc) ? ': ' + dot(t(p.desc)) : '. [One sentence on what it is and who it is for.]'); },
      love: 'The details', promise: 'Made with care', news: { h: 'Stay in touch', p: 'Occasional letters about new pieces and private sales.' }
    },
    playful: {
      hero: function (s) { return { h: 'Hey ' + or(s.audience, 'friend') + ', this one\'s for you!', sub: t(s.tagline) || cap(or(s.what, 'what you sell')) + ' you\'ll actually want to show off.', btn: 'Let\'s go shopping' }; },
      colIntro: function (c, s) { return 'Welcome to ' + t(c.name) + '! ' + (t(c.notes) ? cap(t(c.notes)) + '. ' : '') + 'Made for ' + or(s.audience, 'awesome people like you') + '.'; },
      prodIntro: function (p) { return 'Say hello to the ' + t(p.name) + '! ' + (t(p.desc) ? dot(cap(t(p.desc))) : '[One sentence on what it is and who it is for.]'); },
      love: 'Why it\'s a must-have', promise: 'Good vibes, real people', news: { h: 'Get the fun stuff first', p: 'New designs, sneak peeks and sales. Straight to your inbox.' }
    }
  };
  function tone() { return TONE[state.store.tone] || TONE.friendly; }

  function shipLine() { return t(state.store.shipping) || '[Your real processing time + delivery time. Check your supplier\'s current times.]'; }
  function retLine() { return t(state.store.returns) || '[Your return or replacement rule in one line, e.g. what happens if an item arrives damaged.]'; }

  function buildBlueprint() {
    var s = state.store, tn = tone();
    var cols = allCollections(), prods = realProducts();
    var storeName = or(s.name, 'Store name');
    var bp = { nav: [], home: [], collections: [], products: [], pages: [], colors: [], steps: [], seo: [] };

    // NAVIGATION
    var main = ['Home → Home page', 'Shop all → Collections › All products (link: /collections/all)'];
    cols.forEach(function (c) { main.push(t(c.name) + ' → Collections › ' + t(c.name) + ' (link: /collections/' + handle(c.name) + ')'); });
    if (state.pages.about) main.push('About → Pages › About us (link: /pages/about-us)');
    if (state.pages.faq) main.push('FAQ → Pages › FAQ (link: /pages/faq)');
    if (state.pages.contact) main.push('Contact → Pages › Contact (link: /pages/contact)');
    var footer = ['Search → Search (link: /search)'];
    if (state.pages.contact) footer.push('Contact → Pages › Contact');
    if (state.pages.shipping) footer.push('Shipping policy → Policies › Shipping policy (link: /policies/shipping-policy)');
    if (state.pages.returns) footer.push('Refund policy → Policies › Refund policy (link: /policies/refund-policy)');
    footer.push('Privacy policy → Policies › Privacy policy (link: /policies/privacy-policy)');
    footer.push('Terms of service → Policies › Terms of service (link: /policies/terms-of-service)');
    bp.nav.push({ title: 'Main menu (top of your store)', where: 'Shopify admin → Content → Menus → Main menu → Add menu item. (Older admin screens: Online Store → Navigation.) Create your collections and pages first so you can pick them as links.', text: main.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') });
    bp.nav.push({ title: 'Footer menu (bottom of your store)', where: 'Shopify admin → Content → Menus → Footer menu. Policy links work after you fill in Settings → Policies.', text: footer.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') });
    if (cols.length > 7) bp.nav[0].note = 'You have ' + cols.length + ' collections. Think about grouping some under one "Shop" drop-down menu so the top menu stays short.';

    // HOMEPAGE SECTIONS
    var hero = tn.hero(s);
    var heroAI = state.ai && state.ai.hero ? state.ai.hero : null;
    var firstCol = cols[0];
    var whyList = lines(s.why).slice(0, 3);
    var whyAI = state.ai && Array.isArray(state.ai.why_us) ? state.ai.why_us.filter(function (w) { return w && (w.title || w.text); }).slice(0, 3) : [];
    var order = state.sections.filter(function (x) { return x.on; });
    order.forEach(function (sec, idx) {
      var S = SECTIONS[sec.key], text = '', ai = false, note = '';
      switch (sec.key) {
        case 'announcement':
          text = 'Text: ' + (aiVal('announcement') || t(s.offer) || '[One short message, e.g. a shipping note or an offer you really run]');
          ai = !!aiVal('announcement') && !t(s.offer);
          note = 'In Shopify the announcement bar always shows at the very top, above your menu, no matter where it is in this list.' + (t(s.offer) ? '' : ' Only advertise an offer or deadline that is real.');
          break;
        case 'hero':
          var hh = (heroAI && t(heroAI.heading)) || hero.h, hs = (heroAI && t(heroAI.subheading)) || hero.sub, hb = (heroAI && t(heroAI.button)) || hero.btn;
          ai = !!(heroAI && (heroAI.heading || heroAI.subheading));
          text = 'Heading: ' + hh + '\nText: ' + hs + '\nButton label: ' + hb + '\nButton link: /collections/all\nImage: [A bright photo or mockup of your best product. Wide images (about 2 to 1) work best.]';
          break;
        case 'featured':
          text = 'Heading: ' + (firstCol ? 'Shop ' + t(firstCol.name) : 'Best sellers') + '\nCollection to show: ' + (firstCol ? t(firstCol.name) : '[pick a collection]') + '\nProducts to show: 4 to 8';
          break;
        case 'collist':
          text = 'Heading: Shop by collection\nCollections to show (in this order):\n' + (cols.length ? cols.map(function (c) { return '• ' + t(c.name); }).join('\n') : '• [add collections in step 3]');
          break;
        case 'whyus':
          var cols3 = whyAI.length ? whyAI.map(function (w) { return { h: t(w.title), p: t(w.text) }; }) : whyList.map(function (w) { return { h: w, p: '' }; });
          ai = whyAI.length > 0;
          while (cols3.length < 3) cols3.push({ h: '[Reason ' + (cols3.length + 1) + ', only something true]', p: '' });
          text = 'Heading: Why shop with ' + storeName + '\n' + cols3.map(function (c, i) { return 'Column ' + (i + 1) + ' title: ' + c.h + (c.p ? '\nColumn ' + (i + 1) + ' text: ' + c.p : ''); }).join('\n');
          break;
        case 'imgtext':
          var story = aiVal('about_short') || (t(s.story) ? clip(s.story, 220) : 'We make ' + or(s.what, 'what you sell') + ' for ' + or(s.audience, 'people like you') + '. [Add one sentence about why you started.]');
          ai = !!aiVal('about_short');
          text = 'Heading: Our story\nText: ' + story + '\nButton label: Read our story\nButton link: /pages/about-us\nImage: [A real photo of you, your workspace or your product in use]';
          break;
        case 'featuredProduct':
          text = 'Product to show: ' + (prods[0] ? t(prods[0].name) : '[your best seller]') + '\nTip: pick the product you most want to promote right now.';
          break;
        case 'reviews':
          text = 'Heading: What customers say\nColumn 1: [Paste a REAL customer review + first name]\nColumn 2: [Real review]\nColumn 3: [Real review]';
          note = 'Never write or buy fake reviews. The FTC bans fake reviews and testimonials. Leave this section turned off until you have real ones.';
          break;
        case 'richtext':
          text = 'Heading: ' + (aiVal('promise.heading') || tn.promise) + '\nText: ' + (aiVal('promise.text') || ('Every order from ' + storeName + ' is handled by a real person. Questions? Email ' + or(s.email, 'your support email') + '.'));
          ai = !!aiVal('promise.text');
          break;
        case 'faq':
          text = 'Heading: Questions? We\'ve got answers\n' + faqItems().slice(0, 4).map(function (q) { return 'Q: ' + q.q + '\nA: ' + q.a; }).join('\n\n');
          ai = !!(state.ai && Array.isArray(state.ai.faq) && state.ai.faq.length);
          break;
        case 'newsletter':
          text = 'Heading: ' + (aiVal('newsletter.heading') || tn.news.h) + '\nText: ' + (aiVal('newsletter.text') || tn.news.p);
          ai = !!aiVal('newsletter.text');
          break;
      }
      bp.home.push({ title: (idx + 1) + '. ' + S.name, where: 'In the theme editor, click "Add section" and choose: ' + S.dawn, text: text, ai: ai, note: note });
    });

    // COLLECTIONS
    cols.forEach(function (c) {
      var a = aiFor('collections', c.name);
      var inC = productsIn(c).map(function (p) { return t(p.name); });
      var desc = (a && t(a.description)) || (tn.colIntro(c, s) + (inC.length ? ' Includes ' + listJoin(inC.slice(0, 4)) + (inC.length > 4 ? ' and more' : '') + '.' : ''));
      var seoT = (a && t(a.seo_title)) || clip(t(c.name) + ' | ' + storeName, 70);
      var seoD = (a && t(a.seo_description)) || clip(desc, 160);
      bp.collections.push({
        title: t(c.name), ai: !!a, where: 'Shopify admin → Products → Collections → Create collection. Title: ' + t(c.name) + '. Then add the products listed below. Web address will be /collections/' + handle(c.name),
        text: desc, seo: { title: seoT, desc: seoD }, items: inC
      });
    });

    // PRODUCTS
    prods.forEach(function (p) {
      var a = aiFor('products', p.name);
      var feats = lines(p.features);
      var bullets = a && Array.isArray(a.bullets) && a.bullets.length ? a.bullets.map(t).filter(Boolean) : feats;
      if (!bullets.length) bullets = ['[Feature 1]', '[Feature 2]', '[Feature 3]'];
      var intro = (a && t(a.description)) || tn.prodIntro(p);
      var body = intro + '\n\n' + tn.love + ':\n' + bullets.map(function (b) { return '• ' + b; }).join('\n') +
        '\n\nDetails:\n• Material: [check your supplier listing]\n• Size / fit: [check your supplier\'s size chart]\n• Care: [check your supplier listing]' +
        '\n\nShipping: ' + shipLine();
      var seoD = clip((a && t(a.seo_description)) || intro, 160);
      bp.products.push({
        title: t(p.name) + (price(p.price) ? ' · ' + price(p.price) : ''), ai: !!a,
        where: 'Shopify admin → Products → Add product. Paste into Description. Collection: ' + or(p.collection, 'pick one') + (price(p.price) ? '. Price: ' + price(p.price) : ''),
        text: body, seo: { title: clip(t(p.name) + ' | ' + storeName, 70), desc: seoD }
      });
    });

    // PAGES
    if (state.pages.about) {
      var about = aiVal('about') || (
        (t(s.story) ? t(s.story) : '[Who you are. Your first name is enough.]\n\n[Why you started this store, in 2 or 3 honest sentences.]') +
        '\n\n' + storeName + ' makes ' + or(s.what, 'what you sell') + ' for ' + or(s.audience, 'people like you') + '.' +
        (lines(s.why).length ? '\n\nWhat you can expect from us:\n' + lines(s.why).slice(0, 3).map(function (w) { return '• ' + w; }).join('\n') : '') +
        '\n\nQuestions? Email us at ' + or(s.email, 'your support email') + '. A real person reads every message.');
      bp.pages.push({ title: 'About us', ai: !!aiVal('about'), where: 'Shopify admin → Online Store → Pages → Add page. Title: About us', text: about });
    }
    if (state.pages.contact) {
      bp.pages.push({ title: 'Contact', where: 'Online Store → Pages → Add page. Title: Contact. In "Theme template", choose "contact" so the contact form shows (Dawn theme; names can differ in other themes).',
        text: 'Have a question about an order or a product? Send us a message with the form below, or email ' + or(s.email, 'your support email') + '.\n\nWe reply within [your real reply time, e.g. 1 business day].\n\nIf it\'s about an order, please include your order number.' });
    }
    if (state.pages.faq) {
      var fq = faqItems();
      bp.pages.push({ title: 'FAQ', ai: !!(state.ai && Array.isArray(state.ai.faq) && state.ai.faq.length), where: 'Online Store → Pages → Add page. Title: FAQ',
        text: fq.map(function (q) { return q.q + '\n' + q.a; }).join('\n\n') });
    }
    if (state.pages.shipping) {
      bp.pages.push({ title: 'Shipping policy (draft)', where: 'Shopify admin → Settings → Policies → Shipping policy. You can also press "Create from template" there and blend in your details.', legal: true,
        text: 'Processing time\n' + (s.pod ? 'Every item is made after you order. ' : '') + shipLine() +
          '\n\nWhere we ship\n[List the countries you ship to.]\n\nShipping cost\n[Your real rates, or the free-shipping amount if you offer one.]\n\nTracking\nYou\'ll get an email with a tracking number when your order ships.\n\nProblems with delivery\nIf your package is lost or arrives damaged, email ' + or(s.email, 'your support email') + ' within [number] days with your order number and a photo.' });
    }
    if (state.pages.returns) {
      bp.pages.push({ title: 'Return and refund policy (draft)', where: 'Shopify admin → Settings → Policies → Return and refund policy.', legal: true,
        text: retLine() + '\n\n' + (s.pod ? 'Because each item is made just for you, we can\'t accept returns for change of mind or wrong size picked. [Edit this if your rule is different.]\n\n' : '[Say if and when you accept returns, and who pays return shipping.]\n\n') +
          'Damaged, defective or wrong item\nEmail ' + or(s.email, 'your support email') + ' within [number] days of delivery with your order number and a photo. We\'ll [replace it / refund you].\n\nRefunds\nApproved refunds go back to your original payment method. [How long it usually takes.]' });
    }

    // COLORS
    var b = state.brand;
    bp.colors.push({ title: 'Theme colors', where: 'Shopify admin → Online Store → Themes → Customize → Theme settings → Colors. In Dawn, edit the color scheme your sections use (usually "Scheme 1").',
      text: 'Background: ' + b.bg + '\nText: ' + b.text + '\nSolid button background: ' + b.primary + '\nSolid button label: ' + labelOn(b.primary) + '\nOutline button: ' + b.primary + '\nAccent (sale badges, highlights): ' + b.accent });

    // SETUP ORDER
    bp.steps = [
      'Products → Add product. Add each product with its description, price and photos.',
      'Products → Collections → Create collection. Make each collection and add its products.',
      'Online Store → Pages → Add page. Add your About, Contact and FAQ pages.',
      'Settings → Policies. Fill in your shipping and refund policies. Also do privacy and terms (Shopify\'s "Create from template" helps).',
      'Content → Menus (older screens: Online Store → Navigation). Build your Main menu and Footer menu.',
      'Online Store → Themes → Customize. Set your colors, then add the homepage sections in the order shown.',
      'Preview your store on a phone and on a computer. Fix every [bracket] before you open the store.'
    ];
    bp.steps.splice(0, 0, 'Optional shortcut: step 8 writes @Shopify messages so ChatGPT can add your products and collections as drafts. You still check everything in Shopify.');
    return bp;
  }

  function faqItems() {
    var s = state.store;
    if (state.ai && Array.isArray(state.ai.faq) && state.ai.faq.length) {
      var f = state.ai.faq.filter(function (x) { return x && t(x.q) && t(x.a); }).map(function (x) { return { q: t(x.q), a: t(x.a) }; });
      if (f.length) return f;
    }
    var items = [
      { q: 'How long does shipping take?', a: shipLine() },
      { q: 'What if my item arrives damaged or wrong?', a: retLine() },
      { q: 'How do I contact you?', a: 'Email ' + or(s.email, 'your support email') + ' or use our Contact page. [Your real reply time.]' }
    ];
    if (s.pod) items.splice(1, 0, { q: 'Why does my order take a few days to ship?', a: 'Each item is made just for you after you order. That means less waste and no warehouse full of stock.' });
    items.push({ q: 'How do I find my size?', a: '[Link to or paste your supplier\'s size chart. Delete this question if you don\'t sell clothing.]' });
    return items;
  }

  // ---------- readiness ----------
  function readiness() {
    var s = state.store, out = [];
    var prods = realProducts(), cols = state.collections.filter(function (c) { return t(c.name); });
    function add(level, msg) { out.push({ level: level, msg: msg }); }
    add(t(s.name) ? 'ok' : 'bad', t(s.name) ? 'Store name added' : 'Add your store name (step 1)');
    add(t(s.what) && t(s.audience) ? 'ok' : 'warn', t(s.what) && t(s.audience) ? 'You said what you sell and who it\'s for' : 'Say what you sell and who it\'s for (step 1). The copy uses it everywhere.');
    add(prods.length ? 'ok' : 'bad', prods.length ? prods.length + ' product' + (prods.length > 1 ? 's' : '') + ' added' : 'Add at least one product (step 2)');
    var noCol = prods.filter(function (p) { return !t(p.collection); });
    if (prods.length) add(noCol.length ? 'warn' : 'ok', noCol.length ? noCol.length + ' product(s) have no collection: ' + noCol.map(function (p) { return t(p.name); }).join(', ') : 'Every product is in a collection');
    var emptyCols = cols.filter(function (c) { return !productsIn(c).length; });
    add(cols.length ? (emptyCols.length ? 'warn' : 'ok') : 'bad', !cols.length ? 'Add at least one collection (step 3)' : emptyCols.length ? 'These collections have no products yet: ' + emptyCols.map(function (c) { return t(c.name); }).join(', ') : cols.length + ' collection' + (cols.length > 1 ? 's' : '') + ', each with products');
    add(t(s.email) ? 'ok' : 'warn', t(s.email) ? 'Support email added' : 'Add a support email (step 1). Shoppers trust stores they can contact.');
    add(t(s.shipping) ? 'ok' : 'warn', t(s.shipping) ? 'Shipping time added' : 'Add your real shipping time (step 1). Check it with your supplier.');
    var r = ratio(state.brand.text, state.brand.bg);
    add(r >= 4.5 ? 'ok' : 'bad', r >= 4.5 ? 'Text color is easy to read on your background' : 'Your text color is hard to read on your background (step 4)');
    var on = state.sections.filter(function (x) { return x.on; }).length;
    add(on >= 3 && on <= 9 ? 'ok' : 'warn', on + ' homepage section' + (on === 1 ? '' : 's') + ' chosen' + (on < 3 ? '. Add a few more (step 5).' : on > 9 ? '. That\'s a lot. Think about trimming to 5 to 7.' : ''));
    var rv = state.sections.filter(function (x) { return x.key === 'reviews' && x.on; }).length;
    if (rv) add('warn', 'Reviews section is on. Use real customer reviews only.');
    return out;
  }

  // ---------- rendering ----------
  var current = 1;
  function goto(n) {
    current = n;
    for (var i = 1; i <= 8; i++) $('panel-' + i).classList.toggle('hide', i !== n);
    renderSteps();
    if (n === 2) renderProducts();
    if (n === 3) renderCollections();
    if (n === 4) renderColors();
    if (n === 5) { renderSections(); renderPreview(); }
    if (n === 6) renderBlueprint();
    if (n === 7) renderAI();
    if (n === 8) renderShopify();
    try { window.scrollTo({ top: $('steps').offsetTop - 8, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
  }
  function renderSteps() {
    var names = ['Your store', 'Products', 'Collections', 'Brand colors', 'Sections & pages', 'Blueprint', 'AI helper (optional)', 'Send to Shopify (optional)'];
    $('steps').innerHTML = names.map(function (n, i) {
      return '<button type="button" data-go="' + (i + 1) + '" class="' + (current === i + 1 ? 'on' : '') + (i >= 6 ? ' optional' : '') + '"><span class="n">' + (i + 1) + '</span>' + n + '</button>';
    }).join('');
  }

  function fillBound(root) {
    (root || document).querySelectorAll('[data-bind]').forEach(function (el) {
      var v = getPath(el.getAttribute('data-bind'));
      if (el.type === 'checkbox') el.checked = !!v; else if (el.value !== String(v == null ? '' : v)) el.value = v == null ? '' : v;
    });
  }
  function getPath(p) { var cur = state; p.split('.').forEach(function (k) { cur = cur == null ? undefined : cur[k]; }); return cur; }
  function setPath(p, v) {
    var ks = p.split('.'), cur = state;
    for (var i = 0; i < ks.length - 1; i++) { cur = cur[ks[i]]; if (cur == null) return; }
    cur[ks[ks.length - 1]] = v;
  }

  function colOptions(sel) {
    var names = state.collections.map(function (c) { return t(c.name); }).filter(Boolean);
    var opts = '<option value="">— pick or type below —</option>' + names.map(function (n) { return '<option' + (n === t(sel) ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('');
    return opts;
  }
  function renderProducts() {
    allCollections();
    $('prodList').innerHTML = state.products.map(function (p, i) {
      return '<div class="item"><div class="head"><b>Product ' + (i + 1) + '</b><button class="btn sm danger" type="button" data-delprod="' + i + '">Remove</button></div>' +
        '<div class="grid2"><div><label for="p-n-' + i + '">Product name</label><input type="text" id="p-n-' + i + '" data-bind="products.' + i + '.name" placeholder="e.g., Dog Mom Era Tee"></div>' +
        '<div><label for="p-p-' + i + '">Price <span class="opt">(optional)</span></label><input type="text" inputmode="decimal" id="p-p-' + i + '" data-bind="products.' + i + '.price" placeholder="e.g., 24.99"></div></div>' +
        '<div class="grid2"><div><label for="p-cs-' + i + '">Collection</label><select id="p-cs-' + i + '" data-colpick="' + i + '">' + colOptions(p.collection) + '</select></div>' +
        '<div><label for="p-c-' + i + '">…or type a new collection</label><input type="text" id="p-c-' + i + '" data-bind="products.' + i + '.collection" placeholder="e.g., Tees"></div></div>' +
        '<label for="p-d-' + i + '">What is it, and who is it for? <span class="opt">(one short phrase)</span></label><input type="text" id="p-d-' + i + '" data-bind="products.' + i + '.desc" placeholder="e.g., a soft everyday tee for proud dog moms">' +
        '<label for="p-f-' + i + '">Key features <span class="opt">(one per line. Only true facts from your supplier.)</span></label><textarea id="p-f-' + i + '" data-bind="products.' + i + '.features" placeholder="Unisex fit&#10;Machine washable"></textarea></div>';
    }).join('') || '<p class="hint">No products yet.</p>';
    fillBound($('prodList'));
  }
  function renderCollections() {
    allCollections();
    $('colList').innerHTML = state.collections.map(function (c, i) {
      var n = productsIn(c).length;
      return '<div class="item"><div class="head"><b>' + esc(t(c.name) || 'New collection') + ' <span class="small">· ' + n + ' product' + (n === 1 ? '' : 's') + '</span></b><button class="btn sm danger" type="button" data-delcol="' + i + '">Remove</button></div>' +
        '<label for="c-n-' + i + '">Collection name</label><input type="text" id="c-n-' + i + '" data-bind="collections.' + i + '.name" data-colname="' + i + '" placeholder="e.g., Tees">' +
        '<label for="c-o-' + i + '">What\'s in it? <span class="opt">(a few words for the description)</span></label><input type="text" id="c-o-' + i + '" data-bind="collections.' + i + '.notes" placeholder="e.g., soft tees with original dog designs"></div>';
    }).join('') || '<p class="hint">No collections yet. Add one, or type a collection name on a product in step 2.</p>';
    fillBound($('colList'));
  }
  function renderColors() {
    var defs = [['bg', 'Background', 'Page background'], ['text', 'Text', 'Headings and paragraphs'], ['primary', 'Main brand color', 'Buttons and header'], ['accent', 'Accent', 'Sale badges and highlights']];
    $('colorBoxes').innerHTML = defs.map(function (d) {
      var v = state.brand[d[0]];
      return '<div class="colorbox"><input type="color" value="' + v + '" data-color="' + d[0] + '" aria-label="' + d[1] + ' color"><div class="t"><b>' + d[1] + '</b><span class="small">' + d[2] + '</span><input type="text" value="' + v + '" data-colortext="' + d[0] + '" aria-label="' + d[1] + ' color code" maxlength="7"></div></div>';
    }).join('');
    renderContrast();
  }
  function renderContrast() {
    var b = state.brand;
    var rows = [
      ['Text on background', ratio(b.text, b.bg)],
      ['Button label on main color (' + (labelOn(b.primary) === '#ffffff' ? 'white' : 'black') + ' label)', ratio(labelOn(b.primary), b.primary)],
      ['Main color on background (links, outline buttons)', ratio(b.primary, b.bg)]
    ];
    $('contrast').innerHTML = rows.map(function (r) {
      var lvl = r[1] >= 4.5 ? 'ok' : r[1] >= 3 ? 'warn' : 'bad';
      var word = lvl === 'ok' ? 'Easy to read' : lvl === 'warn' ? 'OK for big headings only' : 'Hard to read. Pick a darker or lighter color.';
      return '<li><span class="ic ' + lvl + '">' + (lvl === 'ok' ? '✓' : '!') + '</span><span><b>' + r[0] + '</b>: ' + r[1].toFixed(1) + ' to 1. ' + word + '</span></li>';
    }).join('');
  }
  function renderSections() {
    var n = state.sections.length;
    $('secList').innerHTML = state.sections.map(function (sec, i) {
      var S = SECTIONS[sec.key];
      return '<li class="' + (sec.on ? '' : 'off') + '"><input type="checkbox" data-secon="' + i + '"' + (sec.on ? ' checked' : '') + ' aria-label="Use ' + esc(S.name) + '">' +
        '<div class="t"><b>' + esc(S.name) + '</b><span>' + esc(S.about) + ' Shopify name: ' + esc(S.dawn) + '</span></div>' +
        '<button class="mv" type="button" data-mv="' + i + ':-1"' + (i === 0 ? ' disabled' : '') + ' aria-label="Move up">↑</button>' +
        '<button class="mv" type="button" data-mv="' + i + ':1"' + (i === n - 1 ? ' disabled' : '') + ' aria-label="Move down">↓</button></li>';
    }).join('');
    $('pageChecks').innerHTML = Object.keys(PAGES).map(function (k) {
      return '<label class="chk"><input type="checkbox" data-bind="pages.' + k + '"' + (state.pages[k] ? ' checked' : '') + '> ' + PAGES[k] + '</label>';
    }).join('');
  }
  function renderPreview() {
    var b = state.brand, s = state.store, lab = labelOn(b.primary), hero = tone().hero(s);
    var cols = state.collections.filter(function (c) { return t(c.name); });
    var html = '<div class="prev" style="background:' + b.bg + ';color:' + b.text + '">';
    var on = state.sections.filter(function (x) { return x.on; });
    var ann = on.some(function (x) { return x.key === 'announcement'; });
    if (ann) html += '<div class="p-ann" style="background:' + b.primary + ';color:' + lab + '">' + esc(t(s.offer) || 'Announcement bar') + '</div>';
    html += '<div class="p-head"><b>' + esc(t(s.name) || 'Your store') + '</b><span>Home</span><span>Shop all</span>' + cols.slice(0, 3).map(function (c) { return '<span>' + esc(t(c.name)) + '</span>'; }).join('') + '</div>';
    on.forEach(function (sec) {
      if (sec.key === 'announcement') return;
      var S = SECTIONS[sec.key], inner = '';
      if (sec.key === 'hero') inner = '<h4>' + esc(state.ai && state.ai.hero && state.ai.hero.heading || hero.h) + '</h4><p>' + esc(hero.sub) + '</p><span class="p-btn" style="background:' + b.primary + ';color:' + lab + '">' + esc(hero.btn) + '</span>';
      else if (sec.key === 'featured' || sec.key === 'collist') inner = '<h4>' + esc(S.name) + '</h4><div class="p-cards">' + (sec.key === 'collist' ? cols.slice(0, 4).map(function (c) { return '<div>' + esc(t(c.name)) + '</div>'; }).join('') : realProducts().slice(0, 4).map(function (p) { return '<div>' + esc(t(p.name)) + '</div>'; }).join('')) + '</div>';
      else inner = '<h4>' + esc(S.name) + '</h4><p class="small" style="color:inherit">' + esc(S.about) + '</p>';
      html += '<div class="p-sec"' + (sec.key === 'newsletter' ? ' style="background:' + b.accent + ';color:' + labelOn(b.accent) + '"' : '') + '><div class="p-lbl">' + esc(S.dawn.split(' (')[0]) + '</div>' + inner + '</div>';
    });
    html += '</div>';
    $('miniPrev').innerHTML = html;
  }

  var bpTab = 'start';
  var BP_TABS = [['start', 'Start here'], ['nav', 'Menus'], ['home', 'Homepage'], ['collections', 'Collections'], ['products', 'Products'], ['pages', 'Pages & policies'], ['colors', 'Colors']];
  var lastBP;
  function outBox(o, key) {
    var id = 'o' + key;
    var seo = o.seo ? '\n\nSEO title (' + o.seo.title.length + '/70): ' + o.seo.title + '\nSEO description (' + o.seo.desc.length + '/160): ' + o.seo.desc : '';
    var items = o.items ? '\n\nProducts in this collection: ' + (o.items.length ? o.items.join(', ') : '[none yet]') : '';
    var full = o.text + items + seo;
    copyStore[id] = o.text;
    copyStore[id + 's'] = full;
    return '<div class="out"><div class="head"><b>' + esc(o.title) + (o.ai ? '<span class="tag ai">AI draft. Check it.</span>' : '') + (o.legal ? '<span class="tag">Draft, not legal advice</span>' : '') + '</b>' +
      '<span class="row noprint"><button class="btn sm" type="button" data-copy="' + id + '">Copy</button>' + (o.seo || o.items ? '<button class="btn sm ghost" type="button" data-copy="' + id + 's">Copy with SEO</button>' : '') + '</span></div>' +
      '<div class="where">Where: ' + esc(o.where) + '</div>' + (o.note ? '<div class="warnbox">' + esc(o.note) + '</div>' : '') +
      '<pre>' + esc(o.text) + '</pre>' +
      (o.seo ? '<div class="small" style="margin-top:6px"><b>Search engine listing</b> (Shopify: "Search engine listing" → Edit)<br>Title <span class="counter' + (o.seo.title.length > 70 ? ' over' : '') + '">(' + o.seo.title.length + '/70)</span>: ' + esc(o.seo.title) + '<br>Description <span class="counter' + (o.seo.desc.length > 160 ? ' over' : '') + '">(' + o.seo.desc.length + '/160)</span>: ' + esc(o.seo.desc) + '</div>' : '') +
      (o.items ? '<div class="small" style="margin-top:6px"><b>Add these products:</b> ' + esc(o.items.length ? o.items.join(', ') : 'none yet') + '</div>' : '') +
      '</div>';
  }
  var copyStore = {};
  function renderBlueprint() {
    var bp = lastBP = buildBlueprint();
    copyStore = {};
    $('readyList').innerHTML = readiness().map(function (r) { return '<li><span class="ic ' + r.level + '">' + (r.level === 'ok' ? '✓' : '!') + '</span><span>' + esc(r.msg) + '</span></li>'; }).join('');
    $('aiBanner').innerHTML = state.ai ? '<div class="info">AI wording is mixed in. Those boxes are marked <span class="tag ai">AI draft. Check it.</span> You can remove it any time in step 7.</div>' : '';
    $('bpTabs').innerHTML = BP_TABS.map(function (x) {
      var cnt = x[0] === 'start' ? '' : ' (' + (bp[x[0]] || []).length + ')';
      return '<button type="button" data-bptab="' + x[0] + '" class="' + (bpTab === x[0] ? 'on' : '') + '">' + x[1] + cnt + '</button>';
    }).join('');
    var h = '';
    if (bpTab === 'start') {
      h += '<div class="out"><div class="head"><b>Do it in this order</b><button class="btn sm noprint" type="button" data-copy="steps">Copy</button></div><ol class="howto">' + bp.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>';
      copyStore.steps = bp.steps.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n');
      h += '<div class="info">Menu names in Shopify can move. If you can\'t find something, type its name (like "Menus" or "Pages") in the search bar at the top of your Shopify admin.</div>';
    } else {
      var list = bp[bpTab] || [];
      if (!list.length) h = '<p class="hint">Nothing here yet. Go back and fill in the earlier steps.</p>';
      list.forEach(function (o, i) { h += outBox(o, bpTab + i); });
      if (bpTab === 'pages' && list.some(function (o) { return o.legal; })) h = '<div class="warnbox">Policy drafts are a starting point, not legal advice. Laws differ by state and country. Read Shopify\'s policy templates and check the rules where you sell.</div>' + h;
    }
    $('blueprint').innerHTML = h;
  }

  // full-text exports
  function blueprintMarkdown() {
    var bp = buildBlueprint(), s = state.store, out = [];
    out.push('# ' + (t(s.name) || 'My Store') + ': Shopify storefront blueprint');
    out.push('Made with the BBY Shopify Store Builder on ' + new Date().toLocaleDateString() + '. Fill every [bracket] before launch. This is a plan and text to paste into Shopify. Nothing was installed or synced.');
    out.push('## Do it in this order\n' + bp.steps.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n'));
    function sect(title, list) {
      if (!list.length) return;
      out.push('## ' + title);
      list.forEach(function (o) {
        var block = '### ' + o.title + (o.ai ? ' (AI draft. Check it.)' : '') + (o.legal ? ' (draft, not legal advice)' : '') + '\n*Where: ' + o.where + '*\n';
        if (o.note) block += '\n> ' + o.note + '\n';
        block += '\n```\n' + o.text + '\n```';
        if (o.items) block += '\n\nProducts in this collection: ' + (o.items.length ? o.items.join(', ') : '[none yet]');
        if (o.seo) block += '\n\nSEO title (' + o.seo.title.length + '/70): ' + o.seo.title + '\nSEO description (' + o.seo.desc.length + '/160): ' + o.seo.desc;
        out.push(block);
      });
    }
    sect('Menus', bp.nav); sect('Homepage sections (top to bottom)', bp.home); sect('Collections', bp.collections);
    sect('Product descriptions', bp.products); sect('Pages and policies', bp.pages); sect('Colors', bp.colors);
    var sm = shopifyMessages();
    if (sm.length) {
      out.push('## Optional: @Shopify messages for ChatGPT\nConnect the Shopify plugin for ChatGPT (chatgpt.com/plugins/shopify) to the store you are building, then send these one at a time. Fix every [bracket] first.');
      sm.forEach(function (m, i) { out.push('### ' + (i + 1) + '. ' + m.title + (m.tryOnly ? ' (may not work: do it by hand if not)' : '') + '\n```\n' + m.text + '\n```'); });
    }
    return out.join('\n\n') + '\n';
  }
  function blueprintHTML() {
    var md = blueprintMarkdown();
    var body = md.split(/\n```\n([\s\S]*?)\n```/).map(function (part, i) {
      if (i % 2) return '<pre>' + esc(part) + '</pre>';
      return esc(part).replace(/^### (.*)$/gm, '<h3>$1</h3>').replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>')
        .replace(/^\*Where: (.*)\*$/gm, '<p class="w">Where: $1</p>').replace(/^&gt; (.*)$/gm, '<p class="n">$1</p>').replace(/\n{2,}/g, '\n').replace(/\n(?!<)/g, '<br>');
    }).join('');
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(t(state.store.name) || 'Store') + ' blueprint</title>' +
      '<style>body{font:15px/1.55 system-ui,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;color:#141a2b}h1{font-size:24px}h2{margin-top:28px;border-bottom:2px solid #e3b54a;padding-bottom:4px}h3{margin:18px 0 4px}pre{white-space:pre-wrap;background:#f5f3ee;border:1px solid #e4dfd3;border-radius:8px;padding:10px;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace}.w{color:#5b6275;font-size:13px;font-style:italic;margin:2px 0}.n{border-left:4px solid #b54708;padding-left:10px}</style></head><body>' + body + '</body></html>';
  }

  // ---------- AI prompt & parse ----------
  function aiPrompt() {
    var s = state.store;
    var cols = allCollections(), prods = realProducts();
    var data = {
      store_name: t(s.name), tagline: t(s.tagline), what_we_sell: t(s.what), audience: t(s.audience), tone: state.store.tone,
      what_makes_us_different: lines(s.why), founder_story: t(s.story), support_email: t(s.email), shipping_time: t(s.shipping), returns: t(s.returns),
      current_offer: t(s.offer), print_on_demand: !!s.pod,
      collections: cols.map(function (c) { return { name: t(c.name), notes: t(c.notes) }; }),
      products: prods.map(function (p) { return { name: t(p.name), collection: t(p.collection), price: t(p.price), what_it_is: t(p.desc), features: lines(p.features) }; })
    };
    return [
      'You are helping me write the text for my Shopify store. Here are the facts about my store, as JSON:',
      '',
      JSON.stringify(data, null, 2),
      '',
      'Write store copy in a ' + state.store.tone + ' tone for this audience.',
      '',
      'Rules:',
      '1. Use ONLY the facts above. Do not invent materials, sizes, shipping times, prices, awards, reviews, customer counts, guarantees or claims like "best" or "#1".',
      '2. If something is needed but missing, write it in square brackets, like [your shipping time].',
      '3. Keep it simple and easy to read (about a 6th-grade reading level). Short sentences.',
      '4. Keep each "name" exactly as I wrote it, so my tool can match it.',
      '5. seo_title: 70 characters or less. seo_description: 160 characters or less.',
      '6. Reply with ONLY one JSON code block in exactly this shape. No other text:',
      '',
      '```json',
      JSON.stringify({
        announcement: 'one short line, or [your offer] if no offer was given',
        hero: { heading: 'max 8 words', subheading: 'one sentence', button: '2-4 words' },
        why_us: [{ title: 'short', text: 'one sentence' }],
        about_short: '2 sentences for the homepage story section',
        about: 'full About Us page text, 3-5 short paragraphs separated by blank lines',
        promise: { heading: 'short', text: 'one or two sentences' },
        newsletter: { heading: 'short', text: 'one sentence' },
        faq: [{ q: 'question', a: 'answer' }],
        collections: [{ name: 'exact collection name', description: '2-3 sentences', seo_title: '', seo_description: '' }],
        products: [{ name: 'exact product name', description: '2-3 sentences', bullets: ['benefit 1', 'benefit 2', 'benefit 3'], seo_description: '' }]
      }, null, 2),
      '```'
    ].join('\n');
  }
  function parseAI(raw) {
    var txt = String(raw || '').trim();
    if (!txt) throw new Error('The box is empty. Paste the AI\'s answer first.');
    var fence = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) txt = fence[1];
    var a = txt.indexOf('{'), b = txt.lastIndexOf('}');
    if (a >= 0 && b <= a) throw new Error('The AI\'s answer looks cut off, so it can\'t be read. Ask the AI: "Please send the complete JSON again in one code block."');
    if (a < 0) throw new Error('I couldn\'t find the AI\'s answer data. It should start with { and end with }. Ask the AI: "Please reply with only the JSON code block."');
    txt = txt.slice(a, b + 1).replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, '$1');
    var data;
    try { data = JSON.parse(txt); } catch (e) { throw new Error('The AI\'s answer is cut off or has a typo, so it can\'t be read. Ask the AI: "Please send the complete JSON again in one code block."'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('That doesn\'t look like the answer format this tool asked for.');
    // keep only known fields, as strings
    function str(v, n) { return typeof v === 'string' ? v.slice(0, n || 4000) : ''; }
    function arr(v) { return Array.isArray(v) ? v.slice(0, 50) : []; }
    var clean = {
      announcement: str(data.announcement, 200),
      hero: data.hero && typeof data.hero === 'object' ? { heading: str(data.hero.heading, 200), subheading: str(data.hero.subheading, 400), button: str(data.hero.button, 60) } : null,
      why_us: arr(data.why_us).map(function (w) { return w && { title: str(w.title, 120), text: str(w.text, 400) }; }).filter(Boolean),
      about_short: str(data.about_short, 600), about: str(data.about, 6000),
      promise: data.promise && typeof data.promise === 'object' ? { heading: str(data.promise.heading, 120), text: str(data.promise.text, 600) } : null,
      newsletter: data.newsletter && typeof data.newsletter === 'object' ? { heading: str(data.newsletter.heading, 120), text: str(data.newsletter.text, 400) } : null,
      faq: arr(data.faq).map(function (f) { return f && { q: str(f.q, 300), a: str(f.a, 1500) }; }).filter(function (f) { return f && f.q && f.a; }),
      collections: arr(data.collections).map(function (c) { return c && { name: str(c.name, 200), description: str(c.description, 1500), seo_title: str(c.seo_title, 200), seo_description: str(c.seo_description, 400) }; }).filter(function (c) { return c && c.name; }),
      products: arr(data.products).map(function (p) { return p && { name: str(p.name, 200), description: str(p.description, 2000), bullets: arr(p.bullets).map(function (x) { return str(x, 300); }).filter(Boolean).slice(0, 8), seo_description: str(p.seo_description, 400) }; }).filter(function (p) { return p && p.name; })
    };
    var filled = 0;
    ['announcement', 'about_short', 'about'].forEach(function (k) { if (t(clean[k])) filled++; });
    if (clean.hero && (clean.hero.heading || clean.hero.subheading)) filled++;
    filled += clean.why_us.length ? 1 : 0; filled += clean.faq.length ? 1 : 0;
    if (clean.promise && clean.promise.text) filled++; if (clean.newsletter && clean.newsletter.text) filled++;
    filled += clean.collections.length + clean.products.length;
    if (!filled) throw new Error('The answer was read, but it has none of the fields this tool asked for. Copy the prompt again and start a new AI chat.');
    clean.appliedAt = new Date().toISOString();
    return clean;
  }
  function renderAI() {
    $('aiPrompt').textContent = aiPrompt();
    if (state.ai && !$('aiMsg').innerHTML) $('aiMsg').innerHTML = '<span class="okmsg">AI wording is in use (added ' + new Date(state.ai.appliedAt || Date.now()).toLocaleString() + ').</span>';
  }


  // ---------- step 8: @Shopify messages for ChatGPT ----------
  function shopifyMessages() {
    var bp = buildBlueprint(), s = state.store, out = [];
    var storeName = or(s.name, 'Store name');
    var cols = allCollections(), prods = realProducts();
    if (!prods.length && !cols.length) return out;
    out.push({ key: 'start', title: 'Start: tell ChatGPT what you\'re doing', why: 'Send this first so ChatGPT knows to make drafts and leave everything else alone.',
      text: '@Shopify I\'m setting up my store "' + storeName + '". Over the next few messages I\'ll give you collections and products to add.\n\nPlease:\n- Create every product as a DRAFT (not active), so nothing goes live until I check it.\n- Only do what each message asks.\n- Don\'t change my payments, shipping, taxes, domain or theme.\n- If you can\'t do something, tell me and I\'ll do it by hand.' });
    cols.forEach(function (c, i) {
      var b = bp.collections[i];
      out.push({ key: 'col:' + t(c.name).toLowerCase(), title: 'Collection: ' + t(c.name), why: 'Makes the collection so products can go in it.',
        text: '@Shopify create a collection called "' + t(c.name) + '" with this description:\n\n' + (b ? b.text : '') });
    });
    prods.forEach(function (p, i) {
      var b = bp.products[i];
      out.push({ key: 'prod:' + t(p.name).toLowerCase(), title: 'Product: ' + t(p.name), why: 'Adds the product as a draft and puts it in its collection. Photos and sizes come later, by hand.',
        text: '@Shopify create a DRAFT product with these details:\n\nTitle: ' + t(p.name) + '\nPrice: ' + (price(p.price) || '[your price]') +
          (t(p.collection) ? '\nAdd it to the collection: "' + t(p.collection) + '"' : '\nCollection: [pick a collection]') +
          '\n\nDescription:\n' + (b ? b.text : '') });
    });
    out.push({ key: 'check', title: 'Check: list what was added', why: 'Compare the list with your blueprint. Then check it again in your Shopify admin.',
      text: '@Shopify list all my draft products with their price and which collection each one is in.' });
    if (state.pages.about) {
      var ab = bp.pages.filter(function (x) { return x.title === 'About us'; })[0];
      if (ab) out.push({ key: 'try:about', tryOnly: true, title: 'Try: About us page', why: 'Shopify doesn\'t list pages as something the plugin does. If ChatGPT says it can\'t, add it by hand: Online Store → Pages.',
        text: '@Shopify can you create a page called "About us" with the text below? If you can\'t make pages, just tell me.\n\n' + ab.text });
    }
    out.push({ key: 'live', title: 'Last: make products active (only when ready)', why: 'Only send this after you added real photos, checked prices and sizes, and set up payments and shipping in Shopify.',
      text: '@Shopify set these draft products to active: ' + prods.map(function (p) { return '"' + t(p.name) + '"'; }).join(', ') + '.' });
    return out;
  }
  var shopStore = [];
  function renderShopify() {
    var msgs = shopStore = shopifyMessages();
    if (!state.sent || typeof state.sent !== 'object') state.sent = {};
    if (!msgs.length) {
      $('shopMsgs').innerHTML = '<p class="hint">Add at least one product or collection first (steps 2 and 3). Then your messages show up here.</p>';
      $('shopProgress').textContent = '';
    } else {
      $('shopMsgs').innerHTML = msgs.map(function (m, i) {
        var fill = /\[[^\]]+\]/.test(m.text), done = !!state.sent[m.key];
        return '<div class="msg' + (done ? ' done' : '') + '"><div class="head"><b>' + (i + 1) + '. ' + esc(m.title) +
          (fill ? '<span class="tag fill">Fill in first</span>' : '') + (m.tryOnly ? '<span class="tag try">May not work</span>' : '') + '</b>' +
          '<span class="row"><label class="chk" style="margin:0"><input type="checkbox" data-sent="' + esc(m.key) + '"' + (done ? ' checked' : '') + '> Sent</label>' +
          '<button class="btn sm" type="button" data-shopcopy="' + i + '">Copy</button></span></div>' +
          '<div class="why">' + esc(m.why) + '</div><pre>' + esc(m.text) + '</pre></div>';
      }).join('');
      var n = msgs.filter(function (m) { return state.sent[m.key]; }).length;
      $('shopProgress').textContent = n + ' of ' + msgs.length + ' sent';
    }
    var hand = [
      'Product photos or mockups, and sizes/colors (variants) to match your supplier',
      'Pages: About, Contact, FAQ (blueprint → Pages & policies) if @Shopify couldn\'t make them',
      'Menus: Main menu and Footer menu (blueprint → Menus)',
      'Policies: shipping, refund, privacy, terms (Settings → Policies)',
      'Theme colors and homepage sections (blueprint → Homepage and Colors)',
      'Payments, shipping rates and taxes in Settings',
      'Test the store on your phone and computer before you make it public'
    ];
    $('shopByHand').innerHTML = hand.map(function (h) { return '<li><span class="ic warn">!</span><span>' + esc(h) + '</span></li>'; }).join('');
  }

  // ---------- events ----------
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.hasAttribute('data-bind')) {
      setPath(el.getAttribute('data-bind'), el.type === 'checkbox' ? el.checked : el.value);
      save();
      if (el.hasAttribute('data-colname')) {
        var head = el.closest('.item').querySelector('.head b');
        if (head) head.firstChild.textContent = (t(el.value) || 'New collection') + ' ';
      }
      if (/^pages\./.test(el.getAttribute('data-bind')) && current === 5) renderPreview();
    }
    if (el.hasAttribute('data-color') || el.hasAttribute('data-colortext')) {
      var k = el.getAttribute('data-color') || el.getAttribute('data-colortext');
      var v = el.value.trim(); if (v && v[0] !== '#') v = '#' + v;
      if (isHex(v)) {
        state.brand[k] = v.toLowerCase(); save();
        var other = el.hasAttribute('data-color') ? document.querySelector('[data-colortext="' + k + '"]') : document.querySelector('[data-color="' + k + '"]');
        if (other) other.value = v.toLowerCase();
        renderContrast();
      }
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.hasAttribute('data-colpick')) {
      var i = +el.getAttribute('data-colpick');
      state.products[i].collection = el.value; save();
      var inp = $('p-c-' + i); if (inp) inp.value = el.value;
    }
    if (el.hasAttribute('data-sent')) {
      if (!state.sent || typeof state.sent !== 'object') state.sent = {};
      if (el.checked) state.sent[el.getAttribute('data-sent')] = true; else delete state.sent[el.getAttribute('data-sent')];
      save(); renderShopify(); return;
    }
    if (el.hasAttribute('data-secon')) {
      var j = +el.getAttribute('data-secon'); state.sections[j].on = el.checked; save(); renderSections(); renderPreview();
    }
    if (el.hasAttribute('data-colname') || (el.getAttribute('data-bind') || '').match(/^products\.\d+\.collection$/)) {
      // refresh dropdowns once a name is finished
      if (current === 2) { allCollections(); document.querySelectorAll('[data-colpick]').forEach(function (s) { var p = state.products[+s.getAttribute('data-colpick')]; s.innerHTML = colOptions(p && p.collection); }); }
    }
  });
  document.addEventListener('click', function (e) {
    var el = e.target.closest('button'); if (!el) return;
    if (el.hasAttribute('data-go')) { goto(+el.getAttribute('data-go')); return; }
    if (el.hasAttribute('data-delprod')) { state.products.splice(+el.getAttribute('data-delprod'), 1); save(); renderProducts(); return; }
    if (el.hasAttribute('data-delcol')) {
      var c = state.collections[+el.getAttribute('data-delcol')];
      var used = productsIn(c).length;
      if (used) { toast('Move or remove the ' + used + ' product(s) in this collection first (step 2).'); return; }
      state.collections.splice(+el.getAttribute('data-delcol'), 1); save(); renderCollections(); return;
    }
    if (el.hasAttribute('data-mv')) {
      var p = el.getAttribute('data-mv').split(':'), i = +p[0], d = +p[1], j = i + d;
      if (j < 0 || j >= state.sections.length) return;
      var tmp = state.sections[i]; state.sections[i] = state.sections[j]; state.sections[j] = tmp; save(); renderSections(); renderPreview();
      var btn = document.querySelector('[data-mv="' + j + ':' + d + '"]') || document.querySelector('[data-mv="' + j + ':' + (-d) + '"]'); if (btn) btn.focus();
      return;
    }
    if (el.hasAttribute('data-bptab')) { bpTab = el.getAttribute('data-bptab'); renderBlueprint(); return; }
    if (el.hasAttribute('data-copy')) { var txt = copyStore[el.getAttribute('data-copy')]; if (txt != null) copyText(txt); return; }
    if (el.hasAttribute('data-shopcopy')) { var m = shopStore[+el.getAttribute('data-shopcopy')]; if (m) copyText(m.text); return; }
  });

  $('addProd').onclick = function () {
    state.products.push({ id: uid(), name: '', collection: '', price: '', desc: '', features: '' }); save(); renderProducts();
    var last = $('p-n-' + (state.products.length - 1)); if (last) last.focus();
  };
  $('addCol').onclick = function () {
    state.collections.push({ id: uid(), name: '', notes: '' }); save(); renderCollections();
    var last = $('c-n-' + (state.collections.length - 1)); if (last) last.focus();
  };
  function fileBase() { return handle(state.store.name || 'my-store'); }
  $('dlJson').onclick = function () { download(fileBase() + '.bbystore.json', JSON.stringify(state, null, 2), 'application/json'); };
  $('dlMd').onclick = function () { download(fileBase() + '-blueprint.md', blueprintMarkdown(), 'text/markdown'); };
  $('dlHtml').onclick = function () { download(fileBase() + '-blueprint.html', blueprintHTML(), 'text/html'); };
  $('copyAll').onclick = function () { copyText(blueprintMarkdown()); };
  $('copyPrompt').onclick = function () { copyText(aiPrompt()); };
  $('shopCopyAll').onclick = function () { var ms = shopifyMessages(); if (ms.length) copyText(ms.map(function (m, i) { return '--- Message ' + (i + 1) + ': ' + m.title + ' ---\n' + m.text; }).join('\n\n')); };
  $('shopReset').onclick = function () { state.sent = {}; save(); renderShopify(); toast('Ticks cleared.'); };
  $('aiApply').onclick = function () {
    try {
      var data = parseAI($('aiPaste').value);
      state.ai = data; save();
      var known = state.collections.map(function (c) { return t(c.name).toLowerCase(); }), knownP = realProducts().map(function (p) { return t(p.name).toLowerCase(); });
      var unC = data.collections.filter(function (c) { return known.indexOf(t(c.name).toLowerCase()) < 0; }).map(function (c) { return c.name; });
      var unP = data.products.filter(function (p) { return knownP.indexOf(t(p.name).toLowerCase()) < 0; }).map(function (p) { return p.name; });
      var mC = data.collections.length - unC.length, mP = data.products.length - unP.length;
      var msg = '<span class="okmsg">✓ AI wording added: ' + mC + ' collection(s), ' + mP + ' product(s), plus homepage and page text.</span>';
      if (unC.length || unP.length) msg += '<div class="warnbox">These names didn\'t match your list, so they were skipped: ' + esc(unC.concat(unP).join(', ')) + '. The AI may have renamed them.</div>';
      msg += '<div class="row" style="margin-top:8px"><button class="btn sm" type="button" data-go="6">See my blueprint →</button></div>';
      $('aiMsg').innerHTML = msg;
    } catch (err) { $('aiMsg').innerHTML = '<span class="err">' + esc(err.message) + '</span>'; }
  };
  $('aiClear').onclick = function () { state.ai = null; save(); $('aiMsg').innerHTML = '<span class="okmsg">AI wording removed. The blueprint uses the built-in wording again.</span>'; };

  $('exampleBtn').onclick = function () { state = example(); save(); fillBound(); bpTab = 'start'; goto(6); toast('Example store loaded. Press "Start over" to clear it.'); };
  var resetArmed = 0;
  $('resetBtn').onclick = function () {
    var btn = $('resetBtn');
    if (Date.now() - resetArmed > 4000) { resetArmed = Date.now(); btn.textContent = 'Click again to erase'; setTimeout(function () { btn.textContent = 'Start over'; }, 4000); return; }
    resetArmed = 0; btn.textContent = 'Start over';
    state = blank(); save(); $('aiPaste').value = ''; $('aiMsg').innerHTML = ''; fillBound(); goto(1); toast('Cleared. Download your project file first next time if you want to keep it.');
  };
  $('importBtn').onclick = function () { $('importFile').click(); };
  $('importFile').onchange = function () {
    var f = this.files && this.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var d = JSON.parse(rd.result);
        if (!d || d.kind !== FILE_KIND) throw new Error();
        state = normalize(d); save(); fillBound(); $('aiMsg').innerHTML = ''; goto(1); toast('Project opened: ' + (t(state.store.name) || 'untitled'));
      } catch (e) { toast('That file isn\'t a BBY Store Builder project (.bbystore.json).'); }
    };
    rd.readAsText(f);
    this.value = '';
  };

  // ---------- start ----------
  state = load();
  fillBound();
  renderSteps();
  setSaveState(storageOK ? (state.updated ? 'Saved in this browser' : '') : 'Saving is off in this browser. Use "Download project file".');

  // test hooks (used by the automated tests; harmless for students)
  window.BBYStore = { get state() { return state; }, parseAI: parseAI, blueprintMarkdown: blueprintMarkdown, buildBlueprint: buildBlueprint, aiPrompt: aiPrompt, ratio: ratio, shopifyMessages: shopifyMessages };
})();
