/* VoltPC – koszyk (localStorage), konfigurator PC, sklep, blog, komentarze i panel klienta */
(() => {
  'use strict';

  const CART_KEY = 'voltpc_cart_v1';
  const COUPON_KEY = 'voltpc_coupon_v1';
  const PROFILE_KEY = 'voltpc_profile_v1';
  const ADDRESS_KEY = 'voltpc_address_v1';
  const ORDERS_KEY = 'voltpc_orders_v1';
  const LAST_ORDER_KEY = 'voltpc_last_order_v1';
  const VALID_COUPON = 'VOLTPC2026';
  const DISCOUNT_RATE = 0.05;

  const DEFAULT_CART_ITEMS = [
    {
      id: 'voltpc-apex-5070ti',
      name: 'VoltPC Apex RTX 5070 Ti',
      variant: 'Ryzen 7 9800X3D • RTX 5070 Ti 16 GB • 32 GB DDR5 • 2 TB NVMe',
      price: 8499,
      qty: 1,
      image: 'img/pc-apex.jpg',
      url: 'produkt.html'
    },
    {
      id: 'voltpc-nova-5060ti',
      name: 'VoltPC Nova RTX 5060 Ti',
      variant: 'Ryzen 5 7500F • RTX 5060 Ti 16 GB • 32 GB DDR5 • 1 TB NVMe',
      price: 4899,
      qty: 1,
      image: 'img/pc-nova.jpg',
      url: 'produkt.html'
    }
  ];

  const $ = (id) => document.getElementById(id);

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) ?? fallback) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignoruj ograniczenia pamięci w trybie prywatnym
    }
  }

  function readSessionOnce(key) {
    try {
      const value = sessionStorage.getItem(key);
      if (value) sessionStorage.removeItem(key);
      return value || '';
    } catch {
      return '';
    }
  }

  function makeEl(tag, className = '', text = '') {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function setCurrentState(el, isCurrent, attrValue = 'page') {
    if (!el) return;
    el.classList.toggle('active', isCurrent);
    if (isCurrent) el.setAttribute('aria-current', attrValue);
    else el.removeAttribute('aria-current');
  }

  function setDisabledState(itemEl, linkEl, isDisabled) {
    if (itemEl) itemEl.classList.toggle('disabled', isDisabled);
    if (!linkEl) return;
    if (isDisabled) {
      linkEl.setAttribute('aria-disabled', 'true');
      linkEl.setAttribute('tabindex', '-1');
    } else {
      linkEl.removeAttribute('aria-disabled');
      linkEl.removeAttribute('tabindex');
    }
  }

  function formatDatePL(date = new Date(), withTime = false) {
    const pad = (n) => String(n).padStart(2, '0');
    const y = date.getFullYear();
    const m = pad(date.getMonth() + 1);
    const d = pad(date.getDate());
    const base = `${d}.${m}.${y}`;
    return {
      iso: `${y}-${m}-${d}`,
      display: withTime ? `${base}, ${pad(date.getHours())}:${pad(date.getMinutes())}` : base
    };
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw === null) return DEFAULT_CART_ITEMS.map((item) => ({ ...item }));
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : DEFAULT_CART_ITEMS.map((item) => ({ ...item }));
    } catch {
      return DEFAULT_CART_ITEMS.map((item) => ({ ...item }));
    }
  }

  function saveCart(items) {
    saveJSON(CART_KEY, items);
    updateCartBadge();
  }

  function loadCoupon() {
    try {
      return localStorage.getItem(COUPON_KEY) === VALID_COUPON ? VALID_COUPON : '';
    } catch {
      return '';
    }
  }

  function saveCoupon(code) {
    try {
      if (code === VALID_COUPON) localStorage.setItem(COUPON_KEY, code);
      else localStorage.removeItem(COUPON_KEY);
    } catch {
      // Ignoruj brak dostępu do localStorage
    }
  }

  function formatPLN(value, withDecimals = false) {
    const digits = withDecimals ? 2 : 0;
    const formatted = (Number(value) || 0).toLocaleString('pl-PL', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
    return `${formatted}\u00a0zł`;
  }

  function calculateTotals(items, couponCode) {
    const subtotal = items.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 1), 0);
    const hasDiscount = couponCode === VALID_COUPON && subtotal > 0;
    const discount = hasDiscount ? Math.round(subtotal * DISCOUNT_RATE) : 0;
    const total = Math.max(0, subtotal - discount);
    return { subtotal, discount, total, vat: total * (23 / 123), hasDiscount };
  }

  function addItemToCart(newItem) {
    const cart = loadCart();
    const id = String(newItem.id || newItem.name);
    const existing = cart.find((entry) => entry.id === id);
    if (existing) {
      existing.qty = Math.min(10, (Number(existing.qty) || 1) + (Number(newItem.qty) || 1));
    } else {
      cart.push({
        id,
        name: String(newItem.name),
        variant: String(newItem.variant || ''),
        price: Number(newItem.price) || 0,
        qty: Math.min(10, Math.max(1, Number(newItem.qty) || 1)),
        image: String(newItem.image || 'img/pc-apex.jpg'),
        url: String(newItem.url || 'produkt.html')
      });
    }
    saveCart(cart);
  }

  function updateCartBadge() {
    const count = loadCart().reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    document.querySelectorAll('.js-cart-count').forEach((el) => {
      el.textContent = String(count);
    });
  }

  /* ------------------------------------------------------------------------
     1. Podświetlenie paska nawigacji (Start vs Konfigurator na index.html)
     ------------------------------------------------------------------------ */
  function syncNavbarHashState() {
    const path = window.location.pathname;
    if (!(path === '' || path.endsWith('/') || path.endsWith('/index.html') || path === 'index.html')) return;

    const startLink = document.querySelector('.site-navbar .nav-link[href="index.html"]');
    const configLink = document.querySelector('.site-navbar .nav-link[href="index.html#konfigurator"]');
    if (!startLink || !configLink) return;

    const isConfig = window.location.hash === '#konfigurator';
    setCurrentState(startLink, !isConfig, 'page');
    setCurrentState(configLink, isConfig, 'page');
  }

  /* ------------------------------------------------------------------------
     2. Strona koszyka (koszyk.html)
     ------------------------------------------------------------------------ */
  function initCartPage() {
    const tbody = $('koszyk-wiersze');
    if (!tbody) return;

    const emptyBox = $('koszyk-pusty');
    const filledBox = $('koszyk-zawartosc');
    const subtotalEl = $('suma-czesciowa');
    const discountRow = $('wiersz-rabatu');
    const discountEl = $('kwota-rabatu');
    const totalEl = $('suma-koncowa');
    const vatEl = $('kwota-vat');
    const checkoutBtn = $('przejdz-do-zamowienia');
    const shopFallbackBtn = $('przejdz-do-sklepu-koszyk');
    const clearBtn = $('wyczysc-koszyk');
    const couponForm = $('formularz-kuponu');
    const couponInput = $('kod-rabatowy');
    const couponMsg = $('komunikat-kuponu');

    function renderCart() {
      const cart = loadCart();
      const coupon = loadCoupon();
      const totals = calculateTotals(cart, coupon);
      const isEmpty = cart.length === 0;

      tbody.textContent = '';
      if (emptyBox) emptyBox.classList.toggle('d-none', !isEmpty);
      if (filledBox) filledBox.classList.toggle('d-none', isEmpty);
      if (checkoutBtn) checkoutBtn.classList.toggle('d-none', isEmpty);
      if (shopFallbackBtn) shopFallbackBtn.classList.toggle('d-none', !isEmpty);

      cart.forEach((item, index) => {
        const tr = makeEl('tr');

        const tdProduct = makeEl('td');
        const wrap = makeEl('div', 'd-flex align-items-center gap-3');
        const img = makeEl('img', 'cart-thumb img-fluid');
        img.src = item.image;
        img.alt = `Miniatura produktu ${item.name}`;
        img.width = 72;
        img.height = 54;

        const info = makeEl('div');
        const link = makeEl('a', 'cart-item-link fw-bold text-decoration-none', item.name);
        link.href = item.url || 'produkt.html';
        info.appendChild(link);
        if (item.variant) info.appendChild(makeEl('p', 'small text-muted-brand mb-0', item.variant));

        wrap.append(img, info);
        tdProduct.appendChild(wrap);

        const tdUnit = makeEl('td', 'text-nowrap', formatPLN(item.price));

        const tdQty = makeEl('td');
        const inputId = `koszyk-ilosc-${index}`;
        const label = makeEl('label', 'visually-hidden', `Ilość sztuk produktu ${item.name}`);
        label.setAttribute('for', inputId);

        const input = makeEl('input', 'form-control qty-input');
        input.type = 'number';
        input.id = inputId;
        input.min = '1';
        input.max = '10';
        input.value = String(item.qty);
        input.addEventListener('change', () => {
          const parsed = parseInt(input.value, 10);
          const updated = loadCart();
          if (updated[index]) {
            updated[index].qty = Number.isNaN(parsed) ? 1 : Math.min(10, Math.max(1, parsed));
            saveCart(updated);
            renderCart();
          }
        });
        tdQty.append(label, input);

        const tdSubtotal = makeEl('td', 'fw-bold text-nowrap', formatPLN(item.price * item.qty));

        const tdAction = makeEl('td');
        const removeBtn = makeEl('button', 'btn btn-outline-danger-brand');
        removeBtn.type = 'button';
        removeBtn.setAttribute('aria-label', 'Usuń');
        removeBtn.title = `Usuń ${item.name} z koszyka`;
        const trashIcon = makeEl('i', 'bi bi-trash');
        trashIcon.setAttribute('aria-hidden', 'true');
        removeBtn.appendChild(trashIcon);
        removeBtn.addEventListener('click', () => {
          const updated = loadCart();
          updated.splice(index, 1);
          saveCart(updated);
          renderCart();
        });
        tdAction.appendChild(removeBtn);

        tr.append(tdProduct, tdUnit, tdQty, tdSubtotal, tdAction);
        tbody.appendChild(tr);
      });

      if (subtotalEl) subtotalEl.textContent = formatPLN(totals.subtotal);
      if (discountRow && discountEl) {
        discountRow.classList.toggle('d-none', !totals.hasDiscount);
        discountEl.textContent = `-${formatPLN(totals.discount)}`;
      }
      if (totalEl) totalEl.textContent = formatPLN(totals.total);
      if (vatEl) vatEl.textContent = formatPLN(totals.vat, true);
      if (couponInput && coupon && !couponInput.value) couponInput.value = coupon;
    }

    clearBtn?.addEventListener('click', () => {
      saveCart([]);
      saveCoupon('');
      if (couponInput) couponInput.value = '';
      couponMsg?.classList.add('d-none');
      renderCart();
    });

    if (couponForm && couponInput && couponMsg) {
      couponForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const entered = couponInput.value.trim().toUpperCase();
        couponMsg.classList.remove('d-none', 'status-banner', 'status-banner-error');

        if (entered === VALID_COUPON) {
          saveCoupon(VALID_COUPON);
          couponMsg.classList.add('status-banner');
          couponMsg.textContent = 'Kod VOLTPC2026 został aktywowany – naliczono 5% rabatu od wartości zamówienia.';
        } else if (!entered) {
          saveCoupon('');
          couponMsg.classList.add('status-banner');
          couponMsg.textContent = 'Usunięto aktywny kod rabatowy.';
        } else {
          saveCoupon('');
          couponMsg.classList.add('status-banner-error');
          couponMsg.textContent = 'Nieprawidłowy kod promocyjny. Wpisz VOLTPC2026, aby otrzymać -5% rabatu.';
        }
        renderCart();
      });
    }

    renderCart();
  }

  /* ------------------------------------------------------------------------
     3. Konfigurator PC na stronie głównej z ilościami komponentów (index.html)
     ------------------------------------------------------------------------ */
  function initConfigurator() {
    const form = $('formularz-konfiguratora');
    if (!form) return;

    const selects = Array.from(form.querySelectorAll('select.js-config-select'));
    const qtyInputs = Array.from(form.querySelectorAll('input.js-config-qty'));
    const priceDisplay = $('konfig-suma');
    const countDisplay = $('konfig-liczba-czesci');
    const summaryText = $('konfig-podsumowanie-czesci');

    function getClampedQty(input, writeBack = false) {
      if (!input) return 1;
      const min = Number(input.min) || 1;
      const max = Number(input.max) || 10;
      const parsed = parseInt(input.value, 10);
      const safe = Number.isNaN(parsed) ? min : Math.min(max, Math.max(min, parsed));
      if (writeBack) input.value = String(safe);
      return safe;
    }

    function getSelection(writeBackQty = false) {
      let total = 0;
      let totalItems = 0;
      const parts = [];
      const keySegments = [];

      selects.forEach((select) => {
        const opt = select.options[select.selectedIndex];
        if (!opt) return;
        const unitPrice = Number(opt.dataset.price) || 0;
        const qtyInput = select.dataset.qtyId ? $(select.dataset.qtyId) : null;
        const qty = getClampedQty(qtyInput, writeBackQty);
        const shortName = opt.dataset.short || opt.textContent.split('–')[0].trim();

        total += unitPrice * qty;
        totalItems += qty;
        parts.push(qty > 1 ? `${qty}× ${shortName}` : shortName);
        keySegments.push(qty > 1 ? `${select.value}x${qty}` : select.value);
      });

      return { total, totalItems, parts, configKey: keySegments.join('-') };
    }

    function updateUI(writeBackQty = false) {
      const { total, totalItems, parts } = getSelection(writeBackQty);
      if (priceDisplay) priceDisplay.textContent = formatPLN(total);
      if (countDisplay) countDisplay.textContent = String(totalItems);
      if (summaryText) summaryText.textContent = parts.slice(0, 4).join(' • ');
    }

    selects.forEach((s) => s.addEventListener('change', () => updateUI(false)));
    qtyInputs.forEach((input) => {
      input.addEventListener('input', () => updateUI(false));
      input.addEventListener('change', () => updateUI(true));
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const { total, parts, configKey } = getSelection(true);
      addItemToCart({
        id: `konfig-${configKey}`,
        name: 'Konfiguracja własna VoltPC (z montażem i testami OCCT)',
        variant: parts.join(' | '),
        price: total,
        qty: 1,
        image: 'img/pc-nova.jpg',
        url: 'index.html#konfigurator'
      });
      window.location.href = 'koszyk.html';
    });

    updateUI(true);
  }

  /* ------------------------------------------------------------------------
     4. Karta produktu: warianty i galeria miniatur (produkt.html)
     ------------------------------------------------------------------------ */
  function initProductPage() {
    const form = $('formularz-produktu');
    if (form) {
      const basePrice = Number(form.dataset.basePrice) || 8499;
      const priceEl = $('produkt-cena');
      const qtyInput = $('produkt-ilosc');
      const selects = Array.from(form.querySelectorAll('select.js-variant-select'));

      const getQty = (writeBack = false) => {
        if (!qtyInput) return 1;
        const parsed = parseInt(qtyInput.value, 10);
        const safe = Number.isNaN(parsed) ? 1 : Math.min(10, Math.max(1, parsed));
        if (writeBack) qtyInput.value = String(safe);
        return safe;
      };

      const computeVariant = () => selects.reduce((acc, select) => {
        const opt = select.options[select.selectedIndex];
        if (opt) {
          acc.total += Number(opt.dataset.delta) || 0;
          acc.chosen.push(opt.dataset.label || opt.textContent.trim());
        }
        return acc;
      }, { total: basePrice, chosen: [] });

      const updatePriceUI = (writeBack = false) => {
        if (priceEl) priceEl.textContent = formatPLN(computeVariant().total * getQty(writeBack));
      };

      selects.forEach((s) => s.addEventListener('change', () => updatePriceUI(false)));
      qtyInput?.addEventListener('input', () => updatePriceUI(false));
      qtyInput?.addEventListener('change', () => updatePriceUI(true));
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const { total, chosen } = computeVariant();
        const qty = getQty(true);
        addItemToCart({
          id: `${form.dataset.productId || 'voltpc-apex'}-${selects.map((s) => s.value).join('-')}`,
          name: form.dataset.productName || 'VoltPC Apex – Ryzen 7 9800X3D / RTX 5070 Ti',
          variant: chosen.join(' • '),
          price: total,
          qty,
          image: form.dataset.productImage || 'img/pc-apex.jpg',
          url: 'produkt.html'
        });
        window.location.href = 'koszyk.html';
      });
      updatePriceUI(true);
    }

    const mainImg = $('produkt-zdjecie-glowne');
    const thumbButtons = Array.from(document.querySelectorAll('.js-product-thumb'));
    if (!mainImg || thumbButtons.length === 0) return;

    thumbButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.fullSrc) mainImg.src = btn.dataset.fullSrc;
        if (btn.dataset.fullAlt) mainImg.alt = btn.dataset.fullAlt;
        thumbButtons.forEach((item) => {
          const active = item === btn;
          item.classList.toggle('product-thumb-active', active);
          item.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. Przyciski szybkiego dodawania do koszyka (sklep.html, konto.html)
     ------------------------------------------------------------------------ */
  function initQuickAddButtons() {
    const statusBanner = $('sklep-status-koszyka');
    document.querySelectorAll('.js-add-cart').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        if (btn.tagName === 'A') event.preventDefault();
        addItemToCart({
          id: btn.dataset.id || btn.dataset.name,
          name: btn.dataset.name,
          variant: btn.dataset.variant || '',
          price: Number(btn.dataset.price) || 0,
          qty: 1,
          image: btn.dataset.image,
          url: btn.dataset.url || 'produkt.html'
        });

        if (btn.dataset.redirect === 'true') {
          window.location.href = 'koszyk.html';
          return;
        }

        const original = btn.dataset.originalLabel || btn.textContent;
        btn.dataset.originalLabel = original;
        btn.textContent = 'Dodano do koszyka';
        if (statusBanner) {
          statusBanner.classList.remove('d-none');
          statusBanner.textContent = `Dodano „${btn.dataset.name}” do koszyka. Przejdź do Koszyka w górnym menu, aby sfinalizować zamówienie.`;
        }
        window.setTimeout(() => { btn.textContent = original; }, 1600);
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Filtrowanie 6 kryteriów, sortowanie i paginacja (sklep.html)
     ------------------------------------------------------------------------ */
  function initShopFilters() {
    const grid = $('siatka-produktow');
    const filterForm = $('formularz-filtrow');
    if (!grid || !filterForm) return;

    const cards = Array.from(grid.querySelectorAll('.js-product-col'));
    const countEl = $('liczba-produktow');
    const emptyState = $('brak-wynikow-sklep');
    const sortSelect = $('sortowanie');
    const paginationNav = $('paginacja-sklepu');
    const pagePrevItem = $('shop-page-prev');
    const pageNextItem = $('shop-page-next');
    const pageNumberItems = [1, 2].map((n) => $(`shop-page-item-${n}`));

    const PER_PAGE = 6;
    let currentPage = 1;

    const getChecked = (name) => Array.from(filterForm.querySelectorAll(`input[name="${name}"]:checked`)).map((i) => i.value);

    function applyFiltersAndSort(resetPage = false) {
      if (resetPage) currentPage = 1;

      const categories = getChecked('kategoria');
      const ramList = getChecked('ram');
      const ssdList = getChecked('ssd');
      const minPrice = Number($('cena-od')?.value) || 0;
      const maxRaw = $('cena-do')?.value;
      const maxPrice = maxRaw === '' || maxRaw === undefined ? Infinity : Number(maxRaw);
      const selectedCpu = filterForm.querySelector('input[name="procesor"]:checked')?.value || 'wszystkie';
      const selectedGpu = filterForm.querySelector('input[name="gpu"]:checked')?.value || 'wszystkie';

      const sortMode = sortSelect?.value || 'polecane';
      const sorted = [...cards].sort((a, b) => {
        if (sortMode === 'cena-rosnaco') return (Number(a.dataset.price) || 0) - (Number(b.dataset.price) || 0);
        if (sortMode === 'cena-malejaco') return (Number(b.dataset.price) || 0) - (Number(a.dataset.price) || 0);
        return (Number(a.dataset.order) || 0) - (Number(b.dataset.order) || 0);
      });
      sorted.forEach((node) => grid.appendChild(node));

      const matched = sorted.filter((card) => {
        const price = Number(card.dataset.price) || 0;
        return categories.includes(card.dataset.category || '')
          && price >= minPrice && price <= maxPrice
          && (selectedCpu === 'wszystkie' || card.dataset.cpu === selectedCpu)
          && (selectedGpu === 'wszystkie' || card.dataset.gpu === selectedGpu)
          && ramList.includes(card.dataset.ram || '')
          && ssdList.includes(card.dataset.ssd || '');
      });

      const totalPages = Math.max(1, Math.ceil(matched.length / PER_PAGE));
      currentPage = Math.min(Math.max(1, currentPage), totalPages);
      const startIdx = (currentPage - 1) * PER_PAGE;
      const endIdx = startIdx + PER_PAGE;
      const visibleSet = new Set(matched.slice(startIdx, endIdx));

      cards.forEach((card) => card.classList.toggle('d-none', !visibleSet.has(card)));
      emptyState?.classList.toggle('d-none', matched.length > 0);
      paginationNav?.classList.toggle('d-none', matched.length === 0);

      if (countEl) {
        countEl.textContent = matched.length === 0
          ? `Wyświetlono 0 z ${cards.length} zestawów PC`
          : `Wyświetlono ${startIdx + 1}–${Math.min(endIdx, matched.length)} z ${matched.length} zestawów PC`;
      }

      pageNumberItems.forEach((item, idx) => {
        if (!item) return;
        const pageNum = idx + 1;
        item.classList.toggle('d-none', pageNum > totalPages);
        setCurrentState(item, currentPage === pageNum, 'page');
      });

      const multiPage = totalPages >= 2;
      if (pagePrevItem) {
        pagePrevItem.classList.toggle('d-none', !multiPage);
        const link = pagePrevItem.querySelector('.js-shop-page');
        if (link) link.dataset.page = String(Math.max(1, currentPage - 1));
        setDisabledState(pagePrevItem, link, currentPage <= 1);
      }
      if (pageNextItem) {
        pageNextItem.classList.toggle('d-none', !multiPage);
        const link = pageNextItem.querySelector('.js-shop-page');
        if (link) link.dataset.page = String(Math.min(totalPages, currentPage + 1));
        setDisabledState(pageNextItem, link, currentPage >= totalPages);
      }
    }

    filterForm.addEventListener('submit', (e) => { e.preventDefault(); applyFiltersAndSort(true); });
    filterForm.addEventListener('change', () => applyFiltersAndSort(true));
    filterForm.addEventListener('input', (e) => { if (e.target.type === 'number') applyFiltersAndSort(true); });
    sortSelect?.addEventListener('change', () => applyFiltersAndSort(true));

    document.querySelectorAll('.js-shop-page').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        if (link.closest('.page-item')?.classList.contains('disabled')) return;
        const target = parseInt(link.dataset.page || '1', 10);
        currentPage = Number.isNaN(target) ? 1 : target;
        applyFiltersAndSort(false);
        $('katalog-produktow')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    document.querySelectorAll('.js-reset-filters').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        filterForm.querySelectorAll('input[type="checkbox"]').forEach((cb) => { cb.checked = true; });
        if ($('cena-od')) $('cena-od').value = '0';
        if ($('cena-do')) $('cena-do').value = '16000';
        if ($('cpu-wszystkie')) $('cpu-wszystkie').checked = true;
        if ($('gpu-wszystkie')) $('gpu-wszystkie').checked = true;
        if (sortSelect) sortSelect.value = 'polecane';
        applyFiltersAndSort(true);
      });
    });

    applyFiltersAndSort(true);
  }

  /* ------------------------------------------------------------------------
     7. Blog: kategorie, wyszukiwarka, parametry URL i paginacja 1–3 (blog.html)
     ------------------------------------------------------------------------ */
  function initBlogPage() {
    const grid = $('siatka-bloga');
    if (!grid) return;

    const posts = Array.from(grid.querySelectorAll('.js-blog-col'));
    const categoryLinks = Array.from(document.querySelectorAll('.js-blog-category'));
    const searchForm = $('formularz-szukaj-blog');
    const searchInput = $('szukaj-wpis');
    const countEl = $('blog-liczba-wynikow');
    const activeCatEl = $('blog-aktywna-kategoria');
    const emptyBox = $('brak-wynikow-blog');
    const paginationNav = $('paginacja-bloga');
    const pagePrevItem = $('blog-page-prev');
    const pageNextItem = $('blog-page-next');
    const pageNumberItems = [1, 2, 3].map((n) => $(`blog-page-item-${n}`));

    const PER_PAGE = 6;
    let activeCategory = 'wszystkie';
    let activeCategoryLabel = 'Wszystkie artykuły';
    let currentPage = 1;

    function syncCategoryUI() {
      categoryLinks.forEach((item) => {
        const isCurrent = (item.dataset.blogCategory || 'wszystkie') === activeCategory;
        setCurrentState(item, isCurrent, 'true');
        if (isCurrent) activeCategoryLabel = item.querySelector('span')?.textContent.trim() || 'Wszystkie artykuły';
      });
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('q') && searchInput) searchInput.value = params.get('q');
    const urlCat = params.get('kategoria');
    if (urlCat && categoryLinks.some((i) => i.dataset.blogCategory === urlCat)) {
      activeCategory = urlCat;
      syncCategoryUI();
    }

    function renderBlog() {
      const query = (searchInput?.value || '').trim().toLowerCase();
      const matched = posts.filter((post) => {
        if (activeCategory !== 'wszystkie' && post.dataset.category !== activeCategory) return false;
        if (!query) return true;
        const text = `${post.querySelector('.card-title')?.textContent || ''} ${post.querySelector('.card-text')?.textContent || ''} ${post.querySelector('.badge')?.textContent || ''}`.toLowerCase();
        return text.includes(query);
      });

      const totalPages = Math.max(1, Math.ceil(matched.length / PER_PAGE));
      currentPage = Math.min(Math.max(1, currentPage), totalPages);

      const startIdx = (currentPage - 1) * PER_PAGE;
      const endIdx = startIdx + PER_PAGE;
      const visibleSet = new Set(matched.slice(startIdx, endIdx));

      posts.forEach((post) => post.classList.toggle('d-none', !visibleSet.has(post)));
      emptyBox?.classList.toggle('d-none', matched.length > 0);
      paginationNav?.classList.toggle('d-none', matched.length === 0);

      if (countEl) {
        countEl.textContent = matched.length === 0
          ? 'Wyświetlono 0 artykułów'
          : `Wyświetlono ${startIdx + 1}–${Math.min(endIdx, matched.length)} z ${matched.length} artykułów`;
      }
      if (activeCatEl) activeCatEl.textContent = `Kategoria: ${activeCategoryLabel}`;

      pageNumberItems.forEach((item, idx) => {
        if (!item) return;
        const pageNum = idx + 1;
        item.classList.toggle('d-none', pageNum > totalPages);
        setCurrentState(item, currentPage === pageNum, 'page');
      });

      const multiPage = totalPages >= 2;
      if (pagePrevItem) {
        pagePrevItem.classList.toggle('d-none', !multiPage);
        const link = pagePrevItem.querySelector('.js-blog-page');
        if (link) link.dataset.page = String(Math.max(1, currentPage - 1));
        setDisabledState(pagePrevItem, link, currentPage <= 1);
      }
      if (pageNextItem) {
        pageNextItem.classList.toggle('d-none', !multiPage);
        const link = pageNextItem.querySelector('.js-blog-page');
        if (link) link.dataset.page = String(Math.min(totalPages, currentPage + 1));
        setDisabledState(pageNextItem, link, currentPage >= totalPages);
      }
    }

    categoryLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        activeCategory = link.dataset.blogCategory || 'wszystkie';
        currentPage = 1;
        syncCategoryUI();
        renderBlog();
        $('lista-artykulow')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    searchInput?.addEventListener('input', () => { currentPage = 1; renderBlog(); });
    searchForm?.addEventListener('submit', (e) => { e.preventDefault(); currentPage = 1; renderBlog(); });

    document.querySelectorAll('.js-blog-page').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        if (link.closest('.page-item')?.classList.contains('disabled')) return;
        const target = parseInt(link.dataset.page || '1', 10);
        currentPage = Number.isNaN(target) ? 1 : target;
        renderBlog();
        $('lista-artykulow')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    $('reset-blog-filtr')?.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      activeCategory = 'wszystkie';
      currentPage = 1;
      syncCategoryUI();
      renderBlog();
    });

    renderBlog();
  }

  /* ------------------------------------------------------------------------
     7b. Komentarze pod artykułem (single.html)
     ------------------------------------------------------------------------ */
  function initSingleComments() {
    const form = $('formularz-komentarza');
    const list = $('lista-komentarzy');
    if (!form || !list) return;

    const countEl = $('liczba-komentarzy');
    const msgBox = $('komunikat-komentarza');

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const author = ($('komentarz-autor')?.value || '').trim();
      const body = ($('komentarz-tresc')?.value || '').trim();
      if (!author || !body) return;

      const { iso, display } = formatDatePL(new Date(), true);
      const article = makeEl('article', 'comment-card');
      const meta = makeEl('div', 'comment-meta');
      const time = makeEl('time', 'small text-muted-brand', display);
      time.dateTime = iso;
      meta.append(makeEl('strong', 'comment-author', author), time);
      article.append(meta, makeEl('p', 'mb-0', body));
      list.appendChild(article);

      if (countEl) countEl.textContent = String(list.querySelectorAll('.comment-card').length);
      if (msgBox) {
        msgBox.textContent = `Dziękujemy, ${author}! Twój komentarz został dodany pod artykułem.`;
        msgBox.classList.remove('d-none');
      }
      form.reset();
      article.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  /* ------------------------------------------------------------------------
     8. Panel klienta: menu boczne, edycja danych/adresu i zamówienia (konto.html)
     ------------------------------------------------------------------------ */
  function bindEditablePanel(cfg) {
    const view = $(cfg.viewId);
    const form = $(cfg.formId);
    const msg = $(cfg.msgId);
    const loadCurrent = () => ({ ...cfg.defaults, ...loadJSON(cfg.storageKey, {}) });

    cfg.render(loadCurrent());
    if (!view || !form) return;

    $(cfg.editBtnId)?.addEventListener('click', () => {
      msg?.classList.add('d-none');
      view.classList.add('d-none');
      form.classList.remove('d-none');
      $(cfg.focusId)?.focus();
    });

    $(cfg.cancelBtnId)?.addEventListener('click', () => {
      cfg.render(loadCurrent());
      form.classList.add('d-none');
      view.classList.remove('d-none');
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const updated = cfg.readForm(cfg.defaults);
      saveJSON(cfg.storageKey, updated);
      cfg.render(updated);
      form.classList.add('d-none');
      view.classList.remove('d-none');
      if (msg) {
        msg.textContent = cfg.savedMsg;
        msg.classList.remove('d-none');
      }
    });
  }

  function initAccountPage() {
    const menu = $('menu-konta');
    if (!menu) return;

    const navLinks = Array.from(menu.querySelectorAll('.js-account-nav'));
    const setActiveNav = (hash) => {
      const match = navLinks.find((item) => item.getAttribute('href') === hash);
      if (match) navLinks.forEach((item) => setCurrentState(item, item === match, 'true'));
    };

    if (window.location.hash) setActiveNav(window.location.hash);
    navLinks.forEach((link) => {
      link.addEventListener('click', (event) => {
        const hash = link.getAttribute('href') || '';
        const target = hash.startsWith('#') ? document.querySelector(hash) : null;
        if (!target) return;
        event.preventDefault();
        setActiveNav(hash);
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', hash);
      });
    });

    bindEditablePanel({
      viewId: 'dane-konta-widok',
      formId: 'formularz-danych',
      editBtnId: 'btn-edytuj-dane',
      cancelBtnId: 'btn-anuluj-dane',
      msgId: 'komunikat-danych',
      focusId: 'edytuj-imie',
      storageKey: PROFILE_KEY,
      savedMsg: 'Zapisano zaktualizowane dane osobowe na Twoim koncie.',
      defaults: {
        name: 'Jan Kowalski',
        email: 'jan.kowalski@przyklad.pl',
        phone: '+48 602 314 820',
        type: 'Klient indywidualny i firmowy'
      },
      render(p) {
        if ($('konto-naglowek')) $('konto-naglowek').textContent = `Panel klienta – ${p.name}`;
        if ($('konto-imie-tekst')) $('konto-imie-tekst').textContent = p.name;
        if ($('konto-email-tekst')) $('konto-email-tekst').textContent = p.email;
        if ($('konto-telefon-tekst')) $('konto-telefon-tekst').textContent = p.phone;
        if ($('konto-typ-tekst')) $('konto-typ-tekst').textContent = p.type;
        if ($('edytuj-imie')) $('edytuj-imie').value = p.name;
        if ($('edytuj-email')) $('edytuj-email').value = p.email;
        if ($('edytuj-telefon')) $('edytuj-telefon').value = p.phone;
        if ($('edytuj-typ')) $('edytuj-typ').value = p.type;
      },
      readForm(def) {
        return {
          name: ($('edytuj-imie')?.value || '').trim() || def.name,
          email: ($('edytuj-email')?.value || '').trim() || def.email,
          phone: ($('edytuj-telefon')?.value || '').trim() || def.phone,
          type: $('edytuj-typ')?.value || def.type
        };
      }
    });

    bindEditablePanel({
      viewId: 'adres-widok',
      formId: 'formularz-adresu',
      editBtnId: 'btn-edytuj-adres',
      cancelBtnId: 'btn-anuluj-adres',
      msgId: 'komunikat-adresu',
      focusId: 'edytuj-odbiorca',
      storageKey: ADDRESS_KEY,
      savedMsg: 'Zapisano nowy domyślny adres dostawy.',
      defaults: {
        recipient: 'Jan Kowalski',
        street: 'ul. Mokotowska 48/12',
        zip: '00-543',
        city: 'Warszawa',
        carrier: 'Kurier DPD (ubezpieczenie)'
      },
      render(a) {
        if ($('adres-odbiorca-tekst')) $('adres-odbiorca-tekst').textContent = a.recipient;
        if ($('adres-ulica-tekst')) $('adres-ulica-tekst').textContent = a.street;
        if ($('adres-kod-miasto-tekst')) $('adres-kod-miasto-tekst').textContent = `${a.zip} ${a.city}`;
        if ($('adres-przewoznik-tekst')) $('adres-przewoznik-tekst').textContent = a.carrier;
        if ($('edytuj-odbiorca')) $('edytuj-odbiorca').value = a.recipient;
        if ($('edytuj-ulica')) $('edytuj-ulica').value = a.street;
        if ($('edytuj-kod')) $('edytuj-kod').value = a.zip;
        if ($('edytuj-miasto')) $('edytuj-miasto').value = a.city;
        if ($('edytuj-przewoznik')) $('edytuj-przewoznik').value = a.carrier;
      },
      readForm(def) {
        return {
          recipient: ($('edytuj-odbiorca')?.value || '').trim() || def.recipient,
          street: ($('edytuj-ulica')?.value || '').trim() || def.street,
          zip: ($('edytuj-kod')?.value || '').trim() || def.zip,
          city: ($('edytuj-miasto')?.value || '').trim() || def.city,
          carrier: $('edytuj-przewoznik')?.value || def.carrier
        };
      }
    });

    const ordersTbody = $('konto-zamowienia-wiersze');
    const savedOrders = loadJSON(ORDERS_KEY, []);
    if (ordersTbody && Array.isArray(savedOrders) && savedOrders.length > 0) {
      const fragment = document.createDocumentFragment();
      savedOrders.forEach((order) => {
        const tr = makeEl('tr');
        const thId = makeEl('th', 'text-nowrap', String(order.id || '#VPC-2026-NEW'));
        thId.scope = 'row';
        const tdStatus = makeEl('td');
        tdStatus.appendChild(makeEl('span', 'badge badge-cta', 'W realizacji'));
        const tdAction = makeEl('td');
        const link = makeEl('a', 'btn btn-outline-brand', 'Podgląd');
        link.href = 'produkt.html';
        tdAction.appendChild(link);

        tr.append(
          thId,
          makeEl('td', 'text-nowrap', String(order.date || '')),
          makeEl('td', '', String(order.summary || 'Zestaw PC VoltPC')),
          makeEl('td', 'text-nowrap fw-semibold', formatPLN(order.total || 0)),
          tdStatus,
          tdAction
        );
        fragment.appendChild(tr);
      });

      ordersTbody.insertBefore(fragment, ordersTbody.firstChild);
      if ($('konto-licznik-zamowien')) $('konto-licznik-zamowien').textContent = String(ordersTbody.querySelectorAll('tr').length);
      if ($('konto-aktywne-liczba')) $('konto-aktywne-liczba').textContent = `${1 + savedOrders.length} w realizacji`;
    }

    const lastOrderId = readSessionOnce(LAST_ORDER_KEY);
    const newOrderMsg = $('komunikat-nowe-zamowienie');
    if (lastOrderId && newOrderMsg) {
      newOrderMsg.textContent = '';
      newOrderMsg.append(
        makeEl('strong', 'alert-heading d-block mb-1', `Dziękujemy za złożenie zamówienia ${lastOrderId}!`),
        document.createTextNode('Zestaw trafił do kolejki naszej montażowni w Warszawie i wkrótce przejdzie 24-godzinne testy OCCT.')
      );
      newOrderMsg.classList.remove('d-none');
    }
  }

  /* ------------------------------------------------------------------------
     9. Podsumowanie zamówienia i zapis w historii (zamowienie.html)
     ------------------------------------------------------------------------ */
  function initCheckoutPage() {
    const checkoutForm = $('formularz-zamowienia');
    const summaryList = $('zamowienie-lista');
    if (!checkoutForm || !summaryList) return;

    const emptyNotice = $('zamowienie-pusty-koszyk');
    const totalEl = $('zamowienie-suma');
    const vatEl = $('zamowienie-vat');
    const submitBtn = $('przycisk-zamow');

    const cart = loadCart();
    const totals = calculateTotals(cart, loadCoupon());
    summaryList.textContent = '';

    const addSummaryRow = (label, value, extraClass = '') => {
      const li = makeEl('li');
      li.append(
        makeEl('span', `spec-key ${extraClass}`.trim(), label),
        makeEl('span', `spec-val text-nowrap ${extraClass}`.trim(), value)
      );
      summaryList.appendChild(li);
    };

    if (cart.length === 0) {
      emptyNotice?.classList.remove('d-none');
      addSummaryRow('Koszyk jest pusty', formatPLN(0));
      if (totalEl) totalEl.textContent = formatPLN(0);
      if (vatEl) vatEl.textContent = formatPLN(0, true);
      if (submitBtn) submitBtn.textContent = 'Kupuję i płacę (0 zł)';
    } else {
      emptyNotice?.classList.add('d-none');
      cart.forEach((item) => addSummaryRow(`${item.name} (${item.qty} szt.)`, formatPLN(item.price * item.qty)));
      if (totals.hasDiscount) addSummaryRow(`Rabat (${VALID_COUPON}, -5%)`, `-${formatPLN(totals.discount)}`, 'text-brand-cta');
      addSummaryRow('Dostawa i ubezpieczenie', '0 zł');
      if (totalEl) totalEl.textContent = formatPLN(totals.total);
      if (vatEl) vatEl.textContent = formatPLN(totals.vat, true);
      if (submitBtn) submitBtn.textContent = `Kupuję i płacę (${formatPLN(totals.total)})`;
    }

    const invoiceCheckbox = $('zam-faktura');
    const nipInput = $('zam-nip');
    if (invoiceCheckbox && nipInput) {
      const syncInvoice = () => {
        nipInput.required = invoiceCheckbox.checked;
      };
      invoiceCheckbox.addEventListener('change', () => {
        syncInvoice();
        if (invoiceCheckbox.checked) nipInput.focus();
      });
      syncInvoice();
    }

    const fillIfEmpty = (id, val) => {
      const input = $(id);
      if (input && !input.value && val) input.value = val;
    };

    const savedProfile = loadJSON(PROFILE_KEY, null);
    if (savedProfile && typeof savedProfile === 'object') {
      const [first, ...rest] = String(savedProfile.name || '').trim().split(/\s+/);
      fillIfEmpty('zam-imie', first);
      fillIfEmpty('zam-nazwisko', rest.join(' '));
      fillIfEmpty('zam-email', savedProfile.email);
      fillIfEmpty('zam-telefon', savedProfile.phone);
    }

    const savedAddress = loadJSON(ADDRESS_KEY, null);
    if (savedAddress && typeof savedAddress === 'object') {
      fillIfEmpty('zam-ulica', savedAddress.street);
      fillIfEmpty('zam-kod', savedAddress.zip);
      fillIfEmpty('zam-miasto', savedAddress.city);
    }

    checkoutForm.addEventListener('submit', (event) => {
      const currentCart = loadCart();
      if (currentCart.length === 0) {
        event.preventDefault();
        if (emptyNotice) {
          emptyNotice.classList.remove('d-none');
          emptyNotice.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }

      const now = new Date();
      const orderId = `#VPC-${now.getFullYear()}-${String(Math.floor(5000 + Math.random() * 4900))}`;
      const existing = loadJSON(ORDERS_KEY, []);
      const nextOrders = Array.isArray(existing) ? existing : [];
      nextOrders.unshift({
        id: orderId,
        date: formatDatePL(now).display,
        summary: currentCart.map((i) => (i.qty > 1 ? `${i.name} (${i.qty} szt.)` : i.name)).join(' + '),
        total: calculateTotals(currentCart, loadCoupon()).total
      });
      saveJSON(ORDERS_KEY, nextOrders.slice(0, 10));
      try { sessionStorage.setItem(LAST_ORDER_KEY, orderId); } catch { /* brak sessionStorage */ }

      saveCart([]);
      saveCoupon('');
    });
  }

  /* ------------------------------------------------------------------------
     10. Formularz kontaktowy bez przeładowania strony (kontakt.html)
     ------------------------------------------------------------------------ */
  function initContactForm() {
    const form = $('formularz-kontaktowy-form');
    const msgBox = $('komunikat-kontakt');
    if (!form || !msgBox) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const sender = ($('kontakt-imie')?.value || '').trim();
      msgBox.textContent = `${sender ? `Dziękujemy, ${sender}! ` : 'Dziękujemy! '}Twoje zapytanie zostało przyjęte przez zespół VoltPC. Odpowiemy maksymalnie w ciągu 1 dnia roboczego.`;
      msgBox.classList.remove('d-none');
      form.reset();
      msgBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  window.addEventListener('hashchange', syncNavbarHashState);

  document.addEventListener('DOMContentLoaded', () => {
    syncNavbarHashState();
    updateCartBadge();
    initCartPage();
    initConfigurator();
    initProductPage();
    initQuickAddButtons();
    initShopFilters();
    initBlogPage();
    initSingleComments();
    initAccountPage();
    initCheckoutPage();
    initContactForm();
  });
})();
