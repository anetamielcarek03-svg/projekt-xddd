/**
 * Sztuka Dekoracji — Logika aplikacji, Kreatora 3D, koszyka i zamówień
 */
(function () {
  'use strict';

  const DATA = window.SD_DATA;
  const FREE_SHIPPING_THRESHOLD = 500;
  const STORAGE_CART_KEY = 'sd_cart_v1';
  const STORAGE_SAVED_KEY = 'sd_saved_configs_v1';

  const SHAPE_SVGS = {
    amfora: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10.5 4h7M11.5 4c0 3.2-2.8 4.4-2.8 8.8 0 4.5 2.4 8 2.4 10.7h5.8c0-2.7 2.4-6.2 2.4-10.7 0-4.4-2.8-5.6-2.8-8.8"/><path d="M9.6 8.2c-3 0-3.2 4.6-.4 6M18.4 8.2c3 0 3.2 4.6.4 6" stroke-linecap="round"/></svg>`,
    kolumna: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="8.5" y="4" width="11" height="20" rx="1.5"/><path d="M11.5 4v20M14 4v20M16.5 4v20" stroke-opacity="0.55"/></svg>`,
    kula: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11 6h6"/><path d="M11.5 6c0 1.4-1 2.2-2.6 3.5a8.2 8.2 0 1 0 10.2 0C17.5 8.2 16.5 7.4 16.5 6"/></svg>`,
    misa: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 11h20c0 5.2-4.2 8-10 8s-10-2.8-10-8Z"/><path d="M11.2 18.8 9.5 24h9l-1.7-5.2"/></svg>`,
    swieczniki: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6.5 23h4M8.5 23v-9M6.5 14h4M12 23h4M14 23V9.5M12 9.5h4M17.5 23h4M19.5 23v-7M17.5 16h4" stroke-linecap="round"/><path d="M14 5.5c1 1.3 1 2.5 0 3.2-1-.7-1-1.9 0-3.2Z" fill="currentColor" stroke="none"/></svg>`,
    luk: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 23h18"/><path d="M7 23V13a7 7 0 0 1 14 0v10"/><path d="M10.5 23V13a3.5 3.5 0 0 1 7 0v10"/></svg>`
  };

  const state = {
    config: {
      shape: 'amfora',
      material: 'ceramika',
      color: '#EDE6DA',
      addon: 'pampas',
      pedestal: 'brak',
      size: 'M',
      engraving: '',
      lighting: 'studio',
      surface: 'alabaster'
    },
    activeCategory: 'all',
    cart: loadStorage(STORAGE_CART_KEY, []),
    saved: loadStorage(STORAGE_SAVED_KEY, []),
    checkoutMode: 'cart', // 'cart' | 'direct'
    directItem: null,
    lastOrderText: '',
    engine: null,
    thumbnails: {}
  };

  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveStorage(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function showToast(message) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3000);
  }

  function formatSpecsShort(calc) {
    const parts = [
      calc.material.name,
      calc.colorName,
      `Rozm. ${calc.size.label} (${calc.heightCm}×${calc.widthCm} cm)`
    ];
    if (calc.addon.id !== 'brak') parts.push(calc.addon.name);
    if (calc.pedestal.id !== 'brak') parts.push(calc.pedestal.name);
    if (calc.engraving) parts.push(`Grawer: „${calc.engraving}”`);
    return parts.join(' · ');
  }

  function safeSnapshot() {
    if (state.engine) {
      try {
        return state.engine.captureSnapshot();
      } catch (_) {}
    }
    return window.Creator3D.renderThumbnail(state.config, 360, 380);
  }

  // =========================================================================
  // Inicjalizacja Kreatora 3D
  // =========================================================================
  function initCreatorControls() {
    // Formy
    const shapeGrid = document.getElementById('shapeGrid');
    shapeGrid.innerHTML = DATA.shapes.map(s => `
      <button type="button" class="shape-card" data-shape="${s.id}">
        <span class="shape-icon">${SHAPE_SVGS[s.id] || ''}</span>
        <span class="shape-info">
          <strong>${s.name}</strong>
          <span>od ${DATA.formatPrice(s.basePrice)}</span>
        </span>
      </button>
    `).join('');

    shapeGrid.addEventListener('click', e => {
      const btn = e.target.closest('[data-shape]');
      if (!btn) return;
      const shapeId = btn.dataset.shape;
      const shapeObj = DATA.shapes.find(s => s.id === shapeId);
      state.config.shape = shapeId;
      if (shapeObj && shapeObj.defaultAddon && state.config.addon === 'brak') {
        state.config.addon = shapeObj.defaultAddon;
      }
      syncCreatorUI();
    });

    // Rozmiary
    const sizeGrid = document.getElementById('sizeGrid');
    sizeGrid.innerHTML = DATA.sizes.map(sz => `
      <button type="button" class="size-card" data-size="${sz.id}">
        <strong>${sz.label}</strong>
        <span>${sz.name}</span>
      </button>
    `).join('');

    sizeGrid.addEventListener('click', e => {
      const btn = e.target.closest('[data-size]');
      if (!btn) return;
      state.config.size = btn.dataset.size;
      syncCreatorUI();
    });

    // Materiały
    const materialGrid = document.getElementById('materialGrid');
    materialGrid.innerHTML = DATA.materials.map(m => `
      <button type="button" class="material-card" data-material="${m.id}">
        <div class="material-top">
          <strong>${m.name}</strong>
          <span class="price-delta">${m.priceDelta > 0 ? '+' + m.priceDelta + ' zł' : 'W cenie'}</span>
        </div>
        <p>${m.note}</p>
      </button>
    `).join('');

    materialGrid.addEventListener('click', e => {
      const btn = e.target.closest('[data-material]');
      if (!btn) return;
      const m = DATA.materials.find(item => item.id === btn.dataset.material);
      state.config.material = m.id;
      if (m.defaultColor) state.config.color = m.defaultColor;
      syncCreatorUI();
    });

    // Kolory
    const colorGrid = document.getElementById('colorGrid');
    colorGrid.innerHTML = DATA.colors.map(c => `
      <button type="button" class="color-swatch" data-color="${c.hex}" title="${c.name}" aria-label="Kolor ${c.name}">
        <span style="background:${c.hex}"></span>
      </button>
    `).join('');

    colorGrid.addEventListener('click', e => {
      const btn = e.target.closest('[data-color]');
      if (!btn) return;
      state.config.color = btn.dataset.color;
      syncCreatorUI();
    });

    const customColor = document.getElementById('customColorInput');
    customColor.addEventListener('input', e => {
      state.config.color = e.target.value;
      syncCreatorUI();
    });

    // Dodatki
    const addonGrid = document.getElementById('addonGrid');
    addonGrid.innerHTML = DATA.addons.map(a => `
      <button type="button" class="option-item" data-addon="${a.id}">
        <strong>${a.name}</strong>
        <div class="opt-meta">
          <span>${a.desc}</span>
          <span class="price-delta">${a.priceDelta > 0 ? '+' + a.priceDelta + ' zł' : '0 zł'}</span>
        </div>
      </button>
    `).join('');

    addonGrid.addEventListener('click', e => {
      const btn = e.target.closest('[data-addon]');
      if (!btn) return;
      state.config.addon = btn.dataset.addon;
      syncCreatorUI();
    });

    // Podstawy
    const pedestalGrid = document.getElementById('pedestalGrid');
    pedestalGrid.innerHTML = DATA.pedestals.map(p => `
      <button type="button" class="pedestal-card" data-pedestal="${p.id}">
        <span>${p.name}</span>
        <span class="price-delta">${p.priceDelta > 0 ? '+' + p.priceDelta + ' zł' : '0 zł'}</span>
      </button>
    `).join('');

    pedestalGrid.addEventListener('click', e => {
      const btn = e.target.closest('[data-pedestal]');
      if (!btn) return;
      state.config.pedestal = btn.dataset.pedestal;
      syncCreatorUI();
    });

    // Grawer
    const engravingInput = document.getElementById('engravingInput');
    engravingInput.addEventListener('input', e => {
      state.config.engraving = e.target.value;
      syncCreatorUI();
    });

    // Zakładki panelu
    document.querySelectorAll('.config-tab').forEach(tab => {
      tab.addEventListener('click', () => switchConfigTab(tab.dataset.tab));
    });
    document.querySelectorAll('[data-next-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchConfigTab(btn.dataset.nextTab));
    });

    // HUD: Oświetlenie, blat, kamera
    document.querySelectorAll('[data-lighting]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.config.lighting = btn.dataset.lighting;
        syncCreatorUI();
      });
    });

    document.querySelectorAll('[data-surface]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.config.surface = btn.dataset.surface;
        syncCreatorUI();
      });
    });

    document.querySelectorAll('[data-cam]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-cam]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (state.engine) state.engine.setCameraPreset(btn.dataset.cam);
      });
    });

    const autoRotateBtn = document.getElementById('autoRotateBtn');
    autoRotateBtn.addEventListener('click', () => {
      const next = autoRotateBtn.getAttribute('aria-pressed') !== 'true';
      autoRotateBtn.setAttribute('aria-pressed', String(next));
      if (state.engine) state.engine.setAutoRotate(next);
    });

    // Przyciski narzędziowe
    document.getElementById('randomizeBtn').addEventListener('click', randomizeConfig);
    document.getElementById('saveFavBtn').addEventListener('click', saveFavoriteConfig);
    document.getElementById('downloadPngBtn').addEventListener('click', downloadSnapshot);

    // Przyciski zamówienia
    document.getElementById('addCustomToCartBtn').addEventListener('click', () => {
      addCustomProjectToCart();
    });
    document.getElementById('orderCustomNowBtn').addEventListener('click', () => {
      const calc = DATA.calculateConfig(state.config);
      state.directItem = {
        id: 'custom-' + Date.now(),
        name: `${calc.shape.name} — Projekt 3D`,
        specs: formatSpecsShort(calc),
        price: calc.total,
        qty: 1,
        leadDays: calc.leadDays,
        thumb: safeSnapshot(),
        config: Object.assign({}, state.config)
      };
      openCheckout('direct');
    });

    // Uruchomienie silnika 3D
    const host = document.getElementById('viewportHost');
    state.engine = window.Creator3D.create(host, state.config);
    syncCreatorUI();
    renderSavedConfigs();
  }

  function switchConfigTab(tabId) {
    document.querySelectorAll('.config-tab').forEach(t => {
      const active = t.dataset.tab === tabId;
      t.classList.toggle('active', active);
      t.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('.tab-pane').forEach(p => {
      p.classList.toggle('active', p.id === `pane-${tabId}`);
    });
  }

  function syncCreatorUI() {
    const cfg = state.config;
    const calc = DATA.calculateConfig(cfg);

    // Aktywne stany
    document.querySelectorAll('[data-shape]').forEach(el => el.classList.toggle('active', el.dataset.shape === cfg.shape));
    document.querySelectorAll('[data-size]').forEach(el => el.classList.toggle('active', el.dataset.size === cfg.size));
    document.querySelectorAll('[data-material]').forEach(el => el.classList.toggle('active', el.dataset.material === cfg.material));
    document.querySelectorAll('[data-color]').forEach(el => {
      el.classList.toggle('active', el.dataset.color.toLowerCase() === (cfg.color || '').toLowerCase());
    });
    document.querySelectorAll('[data-addon]').forEach(el => el.classList.toggle('active', el.dataset.addon === cfg.addon));
    document.querySelectorAll('[data-pedestal]').forEach(el => el.classList.toggle('active', el.dataset.pedestal === cfg.pedestal));
    document.querySelectorAll('[data-lighting]').forEach(el => el.classList.toggle('active', el.dataset.lighting === cfg.lighting));
    document.querySelectorAll('[data-surface]').forEach(el => el.classList.toggle('active', el.dataset.surface === cfg.surface));

    const customColorInput = document.getElementById('customColorInput');
    if (customColorInput && /^#[0-9a-f]{6}$/i.test(cfg.color)) {
      customColorInput.value = cfg.color;
    }
    const engravingInput = document.getElementById('engravingInput');
    if (engravingInput && engravingInput.value !== cfg.engraving) {
      engravingInput.value = cfg.engraving || '';
    }

    // Etykiety i HUD
    document.getElementById('hudModelName').textContent = calc.shape.name;
    document.getElementById('hudDims').textContent = `${calc.heightCm} × ${calc.widthCm} cm · ${calc.weightKg} kg`;
    document.getElementById('tagShape').textContent = calc.shape.name;
    document.getElementById('tagSize').textContent = `${calc.size.label} · ${calc.heightCm} × ${calc.widthCm} cm`;
    document.getElementById('tagMaterial').textContent = calc.material.name;
    document.getElementById('tagColor').textContent = calc.colorName;
    document.getElementById('tagAddon').textContent = calc.addon.name;
    document.getElementById('tagPedestal').textContent = calc.pedestal.name;
    document.getElementById('tagEngraving').textContent = calc.engraving ? `+45 zł („${calc.engraving}”)` : 'Opcjonalnie (+45 zł)';

    document.getElementById('creatorPrice').textContent = DATA.formatPrice(calc.total);
    document.getElementById('creatorLead').textContent = calc.leadDays;

    // Specyfikacja w zakładce 4
    const specEl = document.getElementById('creatorSpecSummary');
    specEl.innerHTML = `
      <div><dt>Forma</dt><dd>${calc.shape.name}</dd></div>
      <div><dt>Rozmiar</dt><dd>${calc.size.label} (${calc.heightCm} × ${calc.widthCm} cm)</dd></div>
      <div><dt>Materiał</dt><dd>${calc.material.name}</dd></div>
      <div><dt>Odcień</dt><dd>${calc.colorName}</dd></div>
      <div><dt>Dodatek 3D</dt><dd>${calc.addon.name}</dd></div>
      <div><dt>Podstawa</dt><dd>${calc.pedestal.name}</dd></div>
      <div><dt>Grawer</dt><dd>${calc.engraving ? `„${calc.engraving}” (+45 zł)` : 'Brak'}</dd></div>
    `;

    if (state.engine) {
      state.engine.updateConfig(cfg);
    }
  }

  function randomizeConfig() {
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const shape = pick(DATA.shapes);
    const mat = pick(DATA.materials);
    const color = pick(DATA.colors);
    const addon = shape.id === 'swieczniki' ? DATA.addons.find(a => a.id === 'swiece') : pick(DATA.addons);
    const ped = pick(DATA.pedestals);
    const sz = pick(DATA.sizes);

    state.config = Object.assign({}, state.config, {
      shape: shape.id,
      material: mat.id,
      color: color.hex,
      addon: addon.id,
      pedestal: ped.id,
      size: sz.id
    });
    syncCreatorUI();
    showToast(`Nowa inspiracja: ${shape.name} · ${mat.name}`);
  }

  function saveFavoriteConfig() {
    const calc = DATA.calculateConfig(state.config);
    const entry = {
      id: 'sav-' + Date.now(),
      label: `${calc.shape.name} (${calc.colorName})`,
      color: state.config.color,
      config: Object.assign({}, state.config)
    };
    state.saved.unshift(entry);
    state.saved = state.saved.slice(0, 6);
    saveStorage(STORAGE_SAVED_KEY, state.saved);
    renderSavedConfigs();
    showToast('Zapisano projekt w przeglądarce.');
  }

  function renderSavedConfigs() {
    const bar = document.getElementById('savedProjectsBar');
    const list = document.getElementById('savedProjectsList');
    if (!state.saved.length) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    list.innerHTML = state.saved.map(item => `
      <div class="saved-chip">
        <span class="saved-swatch" style="background:${item.color}"></span>
        <button type="button" style="border:none;background:none;padding:0;font-size:inherit" data-load-saved="${item.id}">${item.label}</button>
        <button type="button" class="saved-remove" data-del-saved="${item.id}" aria-label="Usuń zapisany projekt">×</button>
      </div>
    `).join('');

    list.querySelectorAll('[data-load-saved]').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = state.saved.find(s => s.id === btn.dataset.loadSaved);
        if (!found) return;
        state.config = Object.assign({}, found.config);
        syncCreatorUI();
        showToast('Wczytano zapisany projekt 3D.');
      });
    });

    list.querySelectorAll('[data-del-saved]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.saved = state.saved.filter(s => s.id !== btn.dataset.delSaved);
        saveStorage(STORAGE_SAVED_KEY, state.saved);
        renderSavedConfigs();
      });
    });
  }

  function downloadSnapshot() {
    const dataUrl = safeSnapshot();
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `sztuka-dekoracji-${state.config.shape}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Pobrano wizualizację PNG projektu 3D.');
  }

  function loadPresetIntoCreator(productId) {
    const prod = DATA.products.find(p => p.id === productId);
    if (!prod) return;
    state.config = Object.assign({}, prod.preset);
    syncCreatorUI();
    document.getElementById('kreator-3d').scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast(`Wczytano „${prod.name}” do Kreatora 3D.`);
  }

  // =========================================================================
  // Kolekcja (z automatycznymi renderami 3D!)
  // =========================================================================
  function getProductThumbnail(prod) {
    if (!state.thumbnails[prod.id]) {
      state.thumbnails[prod.id] = window.Creator3D.renderThumbnail(prod.preset, 360, 380);
    }
    return state.thumbnails[prod.id];
  }

  function renderProducts() {
    const grid = document.getElementById('productGrid');
    const items = state.activeCategory === 'all'
      ? DATA.products
      : DATA.products.filter(p => p.category === state.activeCategory);

    grid.innerHTML = items.map(p => {
      const thumb = getProductThumbnail(p);
      return `
        <article class="product-card">
          <div class="product-thumb">
            <img src="${thumb}" alt="${p.name} — podgląd 3D">
            ${p.badge ? `<span class="product-badge">${p.badge}</span>` : ''}
          </div>
          <div class="product-body">
            <span class="product-cat">${p.categoryLabel}</span>
            <h3>${p.name}</h3>
            <p class="product-desc">${p.description}</p>
            <div class="product-meta-line">
              <span>${p.materialLabel} · ${p.dimensions}</span>
              <strong class="product-price">${DATA.formatPrice(p.price)}</strong>
            </div>
            <div class="product-actions">
              <button type="button" class="btn btn-outline" data-customize="${p.id}">Edytuj w 3D</button>
              <button type="button" class="btn btn-dark" data-add-product="${p.id}">Do koszyka</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-customize]').forEach(btn => {
      btn.addEventListener('click', () => loadPresetIntoCreator(btn.dataset.customize));
    });

    grid.querySelectorAll('[data-add-product]').forEach(btn => {
      btn.addEventListener('click', () => {
        const prod = DATA.products.find(p => p.id === btn.dataset.addProduct);
        if (!prod) return;
        const calc = DATA.calculateConfig(prod.preset);
        addItemToCart({
          id: prod.id,
          name: prod.name,
          specs: formatSpecsShort(calc),
          price: prod.price,
          qty: 1,
          leadDays: calc.leadDays,
          thumb: getProductThumbnail(prod),
          config: Object.assign({}, prod.preset)
        });
      });
    });
  }

  function initCollection() {
    renderProducts();
    document.getElementById('categoryFilters').addEventListener('click', e => {
      const btn = e.target.closest('[data-category]');
      if (!btn) return;
      state.activeCategory = btn.dataset.category;
      document.querySelectorAll('[data-category]').forEach(b => b.classList.toggle('active', b === btn));
      renderProducts();
    });

    document.querySelectorAll('[data-load-preset]').forEach(btn => {
      btn.addEventListener('click', () => loadPresetIntoCreator(btn.dataset.loadPreset));
    });
  }

  // =========================================================================
  // Opinie
  // =========================================================================
  function renderTestimonials() {
    const grid = document.getElementById('testimonialsGrid');
    grid.innerHTML = DATA.testimonials.map(t => `
      <article class="testimonial-card reveal">
        <div>
          <div class="testimonial-stars" aria-label="Ocena 5 na 5">★★★★★</div>
          <blockquote>„${t.quote}”</blockquote>
        </div>
        <div class="testimonial-author">
          <strong>${t.author}</strong>
          <span>${t.role}</span>
        </div>
      </article>
    `).join('');
  }

  // =========================================================================
  // Koszyk
  // =========================================================================
  function addCustomProjectToCart() {
    const calc = DATA.calculateConfig(state.config);
    addItemToCart({
      id: 'custom-' + Date.now(),
      name: `${calc.shape.name} — Projekt 3D`,
      specs: formatSpecsShort(calc),
      price: calc.total,
      qty: 1,
      leadDays: calc.leadDays,
      thumb: safeSnapshot(),
      config: Object.assign({}, state.config)
    });
    openCart();
  }

  function addItemToCart(item) {
    const existing = state.cart.find(c => c.id === item.id && !item.id.startsWith('custom-'));
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push(item);
    }
    saveStorage(STORAGE_CART_KEY, state.cart);
    renderCart();
    showToast(`Dodano do koszyka: ${item.name}`);
  }

  function getCartProductsTotal() {
    return state.cart.reduce((sum, it) => sum + it.price * it.qty, 0);
  }

  function renderCart() {
    const totalCount = state.cart.reduce((sum, it) => sum + it.qty, 0);
    const productsTotal = getCartProductsTotal();
    const shipping = totalCount === 0 || productsTotal >= FREE_SHIPPING_THRESHOLD ? 0 : 24;

    document.getElementById('cartCount').textContent = totalCount;
    document.getElementById('cartSubtitle').textContent =
      totalCount === 1 ? '1 produkt' : totalCount < 5 && totalCount > 1 ? `${totalCount} produkty` : `${totalCount} produktów`;

    // Pasek darmowej dostawy
    const progressBar = document.getElementById('shippingProgressBar');
    const progressText = document.getElementById('shippingProgressText');
    const pct = Math.min(100, (productsTotal / FREE_SHIPPING_THRESHOLD) * 100);
    progressBar.style.width = `${pct}%`;
    if (productsTotal >= FREE_SHIPPING_THRESHOLD) {
      progressText.innerHTML = '<strong>Gratulacje!</strong> Masz darmową ubezpieczoną dostawę.';
    } else {
      const rem = FREE_SHIPPING_THRESHOLD - productsTotal;
      progressText.textContent = `Dodaj produkty za ${DATA.formatPrice(rem)}, aby otrzymać darmową dostawę.`;
    }

    const itemsWrap = document.getElementById('cartItems');
    if (!state.cart.length) {
      itemsWrap.innerHTML = `
        <div class="cart-empty">
          <strong>Twój koszyk jest pusty</strong>
          <p>Stwórz swoją pierwszą kompozycję w Kreatorze 3D lub wybierz projekt z kolekcji.</p>
        </div>
      `;
    } else {
      itemsWrap.innerHTML = state.cart.map((it, idx) => `
        <div class="cart-item">
          <div class="cart-item-img"><img src="${it.thumb}" alt="${it.name}"></div>
          <div>
            <div class="cart-item-title">
              <strong>${it.name}</strong>
              <button type="button" class="cart-item-remove" data-remove-idx="${idx}" aria-label="Usuń z koszyka">×</button>
            </div>
            <p class="cart-item-specs">${it.specs}</p>
            <div class="cart-item-bottom">
              <div class="qty-control">
                <button type="button" data-qty-delta="-1" data-qty-idx="${idx}" aria-label="Zmniejsz ilość">−</button>
                <span>${it.qty}</span>
                <button type="button" data-qty-delta="1" data-qty-idx="${idx}" aria-label="Zwiększ ilość">+</button>
              </div>
              <span class="cart-item-price">${DATA.formatPrice(it.price * it.qty)}</span>
            </div>
          </div>
        </div>
      `).join('');

      itemsWrap.querySelectorAll('[data-remove-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.cart.splice(Number(btn.dataset.removeIdx), 1);
          saveStorage(STORAGE_CART_KEY, state.cart);
          renderCart();
        });
      });

      itemsWrap.querySelectorAll('[data-qty-delta]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.qtyIdx);
          const delta = Number(btn.dataset.qtyDelta);
          state.cart[idx].qty = Math.max(0, state.cart[idx].qty + delta);
          if (state.cart[idx].qty === 0) state.cart.splice(idx, 1);
          saveStorage(STORAGE_CART_KEY, state.cart);
          renderCart();
        });
      });
    }

    document.getElementById('cartShipping').textContent = totalCount === 0 ? '—' : shipping === 0 ? 'Darmowa' : DATA.formatPrice(shipping);
    document.getElementById('cartSubtotal').textContent = DATA.formatPrice(productsTotal + shipping);
    document.getElementById('checkoutFromCartBtn').disabled = totalCount === 0;
  }

  function openCart() {
    document.getElementById('cartBackdrop').hidden = false;
    document.getElementById('cartDrawer').classList.add('open');
    document.getElementById('cartDrawer').setAttribute('aria-hidden', 'false');
    document.getElementById('cartDrawer').inert = false;
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    document.getElementById('cartBackdrop').hidden = true;
    document.getElementById('cartDrawer').classList.remove('open');
    document.getElementById('cartDrawer').setAttribute('aria-hidden', 'true');
    document.getElementById('cartDrawer').inert = true;
    document.body.style.overflow = '';
  }

  // =========================================================================
  // Modal zamówienia (Checkout)
  // =========================================================================
  function getCheckoutItems() {
    if (state.checkoutMode === 'direct' && state.directItem) {
      return [state.directItem];
    }
    return state.cart;
  }

  function getDeliveryPrice(productsTotal, method) {
    if (method === 'odbior') return 0;
    if (productsTotal >= FREE_SHIPPING_THRESHOLD) return 0;
    return method === 'paczkomat' ? 18 : 24;
  }

  function updateCheckoutTotals() {
    const items = getCheckoutItems();
    const productsTotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
    const selectedDelivery = document.querySelector('input[name="delivery"]:checked')?.value || 'kurier';
    const deliveryPrice = getDeliveryPrice(productsTotal, selectedDelivery);
    const grand = productsTotal + deliveryPrice;

    document.getElementById('checkoutProductsTotal').textContent = DATA.formatPrice(productsTotal);
    document.getElementById('checkoutDeliveryTotal').textContent = deliveryPrice === 0 ? '0 zł (Darmowa)' : DATA.formatPrice(deliveryPrice);
    document.getElementById('checkoutGrandTotal').textContent = DATA.formatPrice(grand);
    document.getElementById('checkoutSubmitPrice').textContent = DATA.formatPrice(grand);

    const addressFields = document.getElementById('addressFields');
    const addressLabel = document.getElementById('addressLabel');
    if (selectedDelivery === 'odbior') {
      addressFields.hidden = true;
    } else {
      addressFields.hidden = false;
      addressLabel.textContent = selectedDelivery === 'paczkomat'
        ? 'Kod lub adres paczkomatu InPost *'
        : 'Ulica i numer domu / mieszkania *';
    }
  }

  function openCheckout(mode) {
    closeCart();
    state.checkoutMode = mode;
    const items = getCheckoutItems();
    if (!items.length) return;

    document.getElementById('checkoutFormView').hidden = false;
    document.getElementById('checkoutSuccessView').hidden = true;
    document.getElementById('checkoutError').hidden = true;

    document.getElementById('checkoutItemsList').innerHTML = items.map(it => `
      <div class="checkout-item">
        <img src="${it.thumb}" alt="${it.name}">
        <div>
          <strong>${it.name} × ${it.qty}</strong>
          <p>${it.specs}</p>
          <span>${DATA.formatPrice(it.price * it.qty)}</span>
        </div>
      </div>
    `).join('');

    updateCheckoutTotals();
    document.getElementById('checkoutModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeCheckout() {
    document.getElementById('checkoutModal').hidden = true;
    document.body.style.overflow = '';
  }

  function initCheckout() {
    document.getElementById('openCartBtn').addEventListener('click', openCart);
    document.getElementById('closeCartBtn').addEventListener('click', closeCart);
    document.getElementById('continueShoppingBtn').addEventListener('click', closeCart);
    document.getElementById('cartBackdrop').addEventListener('click', closeCart);
    document.getElementById('checkoutFromCartBtn').addEventListener('click', () => openCheckout('cart'));
    document.getElementById('closeCheckoutBtn').addEventListener('click', closeCheckout);
    document.getElementById('finishOrderBtn').addEventListener('click', closeCheckout);

    document.getElementById('checkoutModal').addEventListener('click', e => {
      if (e.target.id === 'checkoutModal') closeCheckout();
    });

    document.querySelectorAll('#deliveryOptions .radio-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('#deliveryOptions .radio-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        card.querySelector('input').checked = true;
        updateCheckoutTotals();
      });
    });

    document.querySelectorAll('#paymentOptions .payment-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('#paymentOptions .payment-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        pill.querySelector('input').checked = true;
      });
    });

    document.getElementById('checkoutForm').addEventListener('submit', e => {
      e.preventDefault();
      const form = e.target;
      const errBox = document.getElementById('checkoutError');
      const fullName = form.fullName.value.trim();
      const phone = form.phone.value.trim();
      const email = form.email.value.trim();
      const delivery = form.delivery.value;
      const address = form.address.value.trim();
      const postalCode = form.postalCode.value.trim();
      const city = form.city.value.trim();
      const payment = form.payment.value;

      if (!fullName || !phone || !email || !email.includes('@')) {
        errBox.textContent = 'Uzupełnij poprawnie imię i nazwisko, telefon oraz adres e-mail.';
        errBox.hidden = false;
        return;
      }
      if (delivery !== 'odbior' && (!address || !postalCode || !city)) {
        errBox.textContent = 'Podaj pełny adres dostawy (lub wybierz odbiór osobisty w pracowni).';
        errBox.hidden = false;
        return;
      }

      errBox.hidden = true;
      const items = getCheckoutItems();
      const orderId = `SD-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      const productsTotal = items.reduce((s, it) => s + it.price * it.qty, 0);
      const deliveryTotal = getDeliveryPrice(productsTotal, delivery);
      const grandTotal = productsTotal + deliveryTotal;

      document.getElementById('confirmedOrderId').textContent = orderId;
      document.getElementById('confirmedLead').textContent = items[0]?.leadDays || '5–8 dni roboczych';
      document.getElementById('confirmedItems').innerHTML = items.map(it => `
        <div class="checkout-item" style="border-bottom:1px dashed var(--border);padding-bottom:10px">
          <img src="${it.thumb}" alt="${it.name}">
          <div>
            <strong>${it.name} × ${it.qty}</strong>
            <p>${it.specs}</p>
            <span>${DATA.formatPrice(it.price * it.qty)}</span>
          </div>
        </div>
      `).join('') + `
        <div class="summary-line total" style="border-top:none;padding-top:4px">
          <span>Razem (${payment})</span>
          <strong>${DATA.formatPrice(grandTotal)}</strong>
        </div>
      `;

      state.lastOrderText = [
        `Zamówienie ${orderId} — Sztuka Dekoracji`,
        `Klient: ${fullName} (${email}, ${phone})`,
        `Dostawa: ${delivery} | Płatność: ${payment}`,
        ...items.map(i => `- ${i.name} x${i.qty}: ${i.specs} (${DATA.formatPrice(i.price * i.qty)})`),
        `Razem: ${DATA.formatPrice(grandTotal)}`
      ].join('\n');

      if (state.checkoutMode === 'cart') {
        state.cart = [];
        saveStorage(STORAGE_CART_KEY, state.cart);
        renderCart();
      }

      document.getElementById('checkoutFormView').hidden = true;
      document.getElementById('checkoutSuccessView').hidden = false;
      showToast(`Zamówienie ${orderId} zostało utworzone!`);
    });

    document.getElementById('copyOrderSummaryBtn').addEventListener('click', () => {
      if (navigator.clipboard && state.lastOrderText) {
        navigator.clipboard.writeText(state.lastOrderText)
          .then(() => showToast('Skopiowano specyfikację zamówienia 3D.'))
          .catch(() => showToast('Nie udało się skopiować do schowka.'));
      }
    });
  }

  // =========================================================================
  // Nawigacja, formularze i animacje
  // =========================================================================
  function initUIExtras() {
    const header = document.getElementById('siteHeader');
    window.addEventListener('scroll', () => {
      header.classList.toggle('scrolled', window.scrollY > 24);
    }, { passive: true });

    const menuBtn = document.getElementById('mobileMenuBtn');
    const nav = document.getElementById('mainNav');
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }));

    document.getElementById('inquiryForm').addEventListener('submit', e => {
      e.preventDefault();
      e.target.reset();
      showToast('Dziękujemy! Zapytanie trafiło do pracowni — odezwiemy się w ciągu 24 h.');
    });

    document.getElementById('newsletterForm').addEventListener('submit', e => {
      e.preventDefault();
      e.target.reset();
      showToast('Zapisano do dziennika pracowni Sztuka Dekoracji.');
    });

    // ESC zamyka szufladę / modal
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeCart();
        closeCheckout();
      }
    });

    // Animacje pojawiania się
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  }

  function boot() {
    renderTestimonials();
    initCreatorControls();
    initCollection();
    renderCart();
    initCheckout();
    initUIExtras();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
