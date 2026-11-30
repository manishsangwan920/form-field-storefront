/* global alternateLayout */
const base = location.pathname.replace(/\/$/, '');
const $ = (id) => document.getElementById(id);
const panel = $('panel');
const announcer = $('announcer');
const categoryNames = ['Kitchen', 'Lighting', 'Carry', 'Textiles', 'Outdoors', 'Workspace'];
const money = (amount) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
const storageKey = `form-field-cart${base}`;
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
let savedCart;
try { savedCart = JSON.parse(localStorage.getItem(storageKey) || '[]'); }
catch { savedCart = []; }
if (!Array.isArray(savedCart)) savedCart = [];
const state = {
  category: '', query: '', sort: '', page: 1, total: 0, items: [],
  cart: alternateLayout ? savedCart.map((item) => ({ ...item, qty: 1 })) : savedCart,
  discount: 0, shipping: null, staleSubtotal: null, sending: false
};
let catalogRequest;
let searchTimer;
let toastTimer;
let detailRequest = 0;
let dialogTrigger;

async function api(path, body, signal) {
  const response = await fetch(`${base}/api/${path}`, body === undefined ? { signal } : {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function renderFilters() {
  $('filters').innerHTML = ['', ...categoryNames].map((category) =>
    `<button type="button" data-filter="${category}" aria-pressed="${category === state.category}">${category || 'All'}</button>`).join('');
  $('collection-title').textContent = state.category || 'All goods';
}

async function loadCatalog(append = false) {
  catalogRequest?.abort();
  const controller = new AbortController();
  catalogRequest = controller;
  const page = append ? state.page + 1 : 1;
  const next = $('more');
  next.disabled = true;
  $('catalog-error').textContent = '';
  if (append) next.textContent = 'Loading…';
  const params = new URLSearchParams({ page, q: state.query, category: state.category, sort: state.sort });
  try {
    const data = await api(`products?${params}`, undefined, controller.signal);
    if (controller.signal.aborted) return;
    state.page = data.page;
    state.total = data.total;
    state.items = append ? [...state.items, ...data.items] : data.items;
    renderCatalog();
  } catch (error) {
    if (controller.signal.aborted) return;
    if (alternateLayout && append && state.category === 'Lighting') return;
    $('catalog-error').textContent = `${error.message} Try again.`;
  }
  if (!controller.signal.aborted) {
    next.disabled = false;
    next.textContent = 'Load more';
  }
}

function renderCatalog() {
  $('results').textContent = `${state.items.length} of ${state.total} products`;
  $('more').hidden = state.items.length >= state.total;
  $('products').innerHTML = state.items.map((product, index) => {
    const missing = alternateLayout && product.id === 'breakfast-bowl';
    const shifts = alternateLayout && state.category === 'Workspace' && product.id === 'daily-planner';
    const src = `${base}${missing ? '/images/breakfast-bowl.jpg' : product.image}`;
    const href = `?product=${product.id}`;
    return `<article class="card" data-id="${product.id}">
      <a href="${href}" class="product-image${shifts ? ' shift-image' : ''}" aria-label="View ${product.name}">
        <img src="${src}" alt="" width="360" height="320" loading="${index < 4 || missing ? 'eager' : 'lazy'}">
      </a><div class="card-copy"><p class="card-category">${product.category}</p>
      <div class="card-name"><a href="${href}">${product.name}</a><span class="price">${money(product.price)}</span></div></div></article>`;
  }).join('') || '<p>No products found.</p>';
  const shift = $('products').querySelector('.shift-image');
  if (shift) setTimeout(() => shift.classList.add('image-ready'), 700);
}

document.addEventListener('click', (event) => {
  const filter = event.target.closest('[data-filter]');
  if (filter) {
    clearTimeout(searchTimer);
    state.category = filter.dataset.filter;
    renderFilters();
    if (filter.closest('nav')) {
      $('collection').scrollIntoView();
    } else {
      [...$('filters').children].find((button) => button.dataset.filter === state.category)?.focus();
    }
    loadCatalog();
  }
  const link = event.target.closest('a[href^="?product="]');
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    history.pushState({}, '', link.href);
    openProduct(new URL(link.href).searchParams.get('product'));
  }
});

$('sort').addEventListener('change', () => {
  clearTimeout(searchTimer);
  state.sort = $('sort').value;
  if (alternateLayout) {
    state.category = '';
    renderFilters();
  }
  loadCatalog();
});
$('search').addEventListener('input', () => {
  state.query = $('search').value;
  clearTimeout(searchTimer);
  if (alternateLayout) loadCatalog();
  else searchTimer = setTimeout(loadCatalog, 250);
});
$('more').addEventListener('click', () => loadCatalog(true));
$('open-cart').addEventListener('click', () => showCart());

function note(message) {
  clearTimeout(toastTimer);
  $('notice').textContent = message;
  $('notice').hidden = false;
  if (!alternateLayout) announcer.textContent = message;
  toastTimer = setTimeout(() => { $('notice').hidden = true; }, 2800);
}

function persistCart() {
  localStorage.setItem(storageKey, JSON.stringify(state.cart));
  $('bag-count').textContent = state.cart.reduce((count, line) => count + line.qty, 0);
}

function showPanel(title, content, view, nonModal = false) {
  panel.dataset.view = view;
  panel.innerHTML = `<header class="panel-head"><h2 id="panel-title"></h2><button class="close secondary" type="button" aria-label="Close">×</button></header>${content}`;
  panel.append(announcer);
  $('panel-title').textContent = title;
  panel.querySelector('.close').onclick = () => panel.close();
  if (!panel.open) {
    dialogTrigger = document.activeElement;
    if (nonModal) {
      panel.classList.add('loose-focus');
      panel.show();
    } else panel.showModal();
    panel.querySelector('.close').focus();
  } else if (!panel.contains(document.activeElement)) panel.querySelector('.close').focus();
}

panel.addEventListener('close', () => {
  detailRequest += 1;
  document.body.append(announcer);
  $('notice').hidden = true;
  panel.classList.remove('loose-focus');
  if (new URL(location.href).searchParams.has('product')) history.replaceState({}, '', location.pathname);
  if (alternateLayout && panel.dataset.view === 'cart' && state.cart.length === 0) {
    Promise.reject(new Error('Could not flush cart drawer analytics'));
  }
  dialogTrigger?.focus();
});

window.addEventListener('popstate', () => {
  const id = new URL(location.href).searchParams.get('product');
  if (id) openProduct(id);
  else if (panel.open) panel.close();
});

async function openProduct(id) {
  const requestId = ++detailRequest;
  showPanel('Product details', '<p role="status">Loading product…</p>', 'detail', alternateLayout && id === 'arc-desk-lamp');
  let product;
  try { product = await api(`products/${encodeURIComponent(id)}`); }
  catch (error) {
    if (requestId === detailRequest) {
      showPanel('Product unavailable', '<p class="error" role="alert" id="detail-error"></p>', 'detail');
      $('detail-error').textContent = error.message;
    }
    return;
  }
  if (requestId !== detailRequest) return;
  showPanel(product.name, `<div class="detail">
    <div><img src="${base}${product.image}" alt="${product.name}" width="360" height="360"><button id="gallery" class="button secondary" type="button" aria-expanded="false">Open gallery</button>
    <figure id="gallery-note" class="showcase" hidden><img src="${base}${product.image}" alt="Close-up of ${product.name}" loading="lazy" width="360" height="360"><figcaption>${product.category} collection</figcaption></figure></div>
    <div><p><strong>${money(product.price)}</strong></p><p>${product.description}</p>
    <p id="stock">${product.stock === 0 ? 'Out of stock' : `${product.stock} available`}</p>
    <label>Finish<select id="finish">${product.finishes.map((finish) => `<option>${finish}</option>`).join('')}</select></label>
    <button id="add" class="button primary" type="button">Add to bag</button><p id="detail-status" class="error" role="status"></p></div></div>`, 'detail');

  $('finish').onchange = () => {
    if (alternateLayout && id === 'sandstone-mug') {
      const unavailablePreview = undefined;
      unavailablePreview.update();
    }
    $('detail-status').textContent = '';
  };
  $('gallery').onclick = () => {
    if (alternateLayout && id === 'market-tote') {
      const stopAt = performance.now() + 700;
      while (performance.now() < stopAt) { /* Simulate synchronous gallery work. */ }
    }
    const gallery = $('gallery-note');
    gallery.hidden = !gallery.hidden;
    $('gallery').setAttribute('aria-expanded', String(!gallery.hidden));
  };
  $('add').onclick = () => {
    const finish = $('finish').value;
    const existing = state.cart.find((line) => line.id === id && line.finish === finish);
    const quantityInCart = state.cart.filter((line) => line.id === id).reduce((total, line) => total + line.qty, 0);
    if (!product.stock || quantityInCart >= product.stock) {
      $('detail-status').classList.add('error');
      $('detail-status').textContent = product.stock ? 'No more units available.' : 'This item is out of stock.';
      if (alternateLayout && product.stock === 0) console.error('Inventory validation failed for', id);
      return;
    }
    if (existing) existing.qty += 1;
    else state.cart.push({ id, finish, qty: 1, price: product.price, name: product.name, stock: product.stock });
    state.staleSubtotal = null;
    persistCart();
    $('detail-status').textContent = 'Added to your bag.';
    $('detail-status').classList.remove('error');
    note(`${product.name} added to your bag. Bag quantity: ${$('bag-count').textContent}.`);
  };
}

function subtotal() { return state.cart.reduce((total, item) => total + item.price * item.qty, 0); }

function summary(atCheckout = false) {
  const total = state.staleSubtotal ?? subtotal();
  const first = state.cart[0];
  const discountBase = alternateLayout && first ? first.price * first.qty : total;
  const discount = Math.round(discountBase * state.discount * 100) / 100;
  const shipping = total >= 75 ? 0 : state.shipping ?? (atCheckout ? 6 : null);
  return `<div><dt>Subtotal</dt><dd>${money(total)}</dd></div>
    ${state.discount ? `<div><dt>Discount</dt><dd>−${money(discount)}</dd></div>` : ''}
    <div><dt>Shipping</dt><dd>${shipping === null ? 'Calculated by ZIP' : shipping ? money(shipping) : 'Free'}</dd></div>
    <div><dt>Estimated total</dt><dd>${money(total - discount + (shipping || 0))}</dd></div>`;
}

function showCart() {
  const cart = state.cart;
  if (!cart.length) {
    showPanel('Your bag', '<div class="empty"><span class="empty-icon" aria-hidden="true">◇</span><p>Your bag is empty.</p><button class="button primary" id="continue" type="button">Continue shopping</button></div>', 'cart');
    $('continue').onclick = () => panel.close();
    return;
  }
  showPanel('Your bag', `<ul class="cart-list">${cart.map((line, index) => `<li class="cart-line">
    <span><strong>${escapeHtml(line.name)}</strong><br><small>${escapeHtml(line.finish)} · ${money(line.price)}</small></span>
    <input type="number" min="1" max="${Number(line.stock)}" value="${Number(line.qty)}" aria-label="Quantity for ${escapeHtml(line.name)}" data-quantity="${index}">
    <button type="button" class="text-button" aria-label="Remove ${escapeHtml(line.name)}" data-remove="${index}"${alternateLayout && index === 0 ? ' tabindex="-1"' : ''}>Remove</button></li>`).join('')}</ul>
    <form class="cart-form" id="coupon-form"><label>Coupon<input id="coupon" placeholder="Enter code" required></label><button class="button secondary">Apply</button></form>
    <p id="coupon-result" role="status"></p>
    <form class="cart-form" id="shipping-form"><label>Shipping ZIP<input id="postal-quote" inputmode="numeric" placeholder="Enter five digits" required></label><button class="button secondary" id="quote">Get estimate</button></form>
    <p id="shipping-result" role="status"></p><dl id="summary" class="summary">${summary()}</dl>
    <div class="cart-actions"><button type="button" class="button primary" id="checkout">Checkout</button></div>`, 'cart');

  panel.querySelectorAll('[data-quantity]').forEach((input) => {
    input.onchange = () => {
      const line = cart[Number(input.dataset.quantity)];
      const otherUnits = cart.filter((item) => item !== line && item.id === line.id).reduce((total, item) => total + item.qty, 0);
      line.qty = Math.max(1, Math.min(line.stock - otherUnits, Math.floor(Number(input.value)) || 1));
      input.value = line.qty;
      state.staleSubtotal = null;
      persistCart();
      $('summary').innerHTML = summary();
      note(`Quantity for ${line.name} updated to ${line.qty}.`);
    };
  });
  panel.querySelectorAll('[data-remove]').forEach((button) => {
    button.onclick = () => {
      if (alternateLayout) state.staleSubtotal = subtotal();
      const [item] = cart.splice(Number(button.dataset.remove), 1);
      if (!cart.length) { state.discount = 0; state.shipping = null; state.staleSubtotal = null; }
      persistCart();
      showCart();
      note(`${item.name} removed.`);
    };
  });
  $('coupon-form').onsubmit = async (event) => {
    event.preventDefault();
    const result = $('coupon-result');
    result.textContent = '';
    try {
      state.discount = (await api('coupon', { code: $('coupon').value })).rate;
      if (!result.isConnected) return;
      result.textContent = 'Coupon applied.';
      $('summary').innerHTML = summary();
    } catch (error) {
      if (!alternateLayout) result.textContent = error.message;
    }
  };
  $('shipping-form').onsubmit = async (event) => {
    event.preventDefault();
    const quote = $('quote');
    const result = $('shipping-result');
    const postal = $('postal-quote').value.trim();
    quote.disabled = true;
    result.textContent = 'Getting estimate…';
    try {
      if (alternateLayout && /^\d{5}$/.test(postal) && postal !== '60601') api('shipping', { postal }).catch(() => {});
      const data = await api('shipping', { postal });
      if (!result.isConnected) return;
      state.shipping = data.amount;
      result.textContent = data.estimate;
      $('summary').innerHTML = summary();
    } catch (error) {
      result.textContent = error.message;
      if (alternateLayout && postal === '60601') return;
    }
    quote.disabled = false;
  };
  $('checkout').onclick = showCheckout;
}

function showCheckout() {
  showPanel('Checkout', `<p>Demo order. Use fictional details.</p><form id="checkout-form" class="checkout-form"${alternateLayout ? ' novalidate' : ''}>
    <label>Full name<input name="name" autocomplete="name" required></label>
    <label>Email<input name="email" type="email" autocomplete="email" required></label>
    ${alternateLayout ? '<div class="field"><span>Street address</span><input name="address" autocomplete="street-address" required></div>' : '<label>Street address<input name="address" autocomplete="street-address" required></label>'}
    <label>ZIP code<input name="postal" inputmode="numeric" autocomplete="postal-code" pattern="[0-9]{5}" required></label>
    <dl class="summary">${summary(true)}</dl><p class="error" id="order-error" role="alert"></p>
    <button class="button secondary" id="back" type="button">Back to bag</button>
    <button class="button primary" id="place-order">Place order</button></form>`, 'checkout');
  $('back').onclick = showCart;
  $('checkout-form').onsubmit = async (event) => {
    event.preventDefault();
    if (!alternateLayout && state.sending) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const orderButton = $('place-order');
    const errorResult = $('order-error');
    state.sending = true;
    orderButton.disabled = !alternateLayout;
    errorResult.textContent = '';
    try {
      const order = await api('orders', { ...data, cart: state.cart.map(({ id, qty }) => ({ id, qty })) });
      state.cart = [];
      state.discount = 0;
      state.shipping = null;
      state.staleSubtotal = null;
      persistCart();
      if (panel.dataset.view === 'checkout' && panel.open) {
        showPanel('Order confirmed', '<p>Your demo order has been placed.</p><p id="order-reference"></p><button class="button primary" id="finish-order" type="button">Continue shopping</button>', 'confirmation');
        const reference = $('order-reference');
        const detail = document.createElement(alternateLayout ? 'div' : 'span');
        detail.textContent = `Order reference ${order.reference}`;
        reference.append(detail);
        if (alternateLayout) console.warn('Invalid DOM nesting: order confirmation placed a <div> inside a <p>.');
        $('finish-order').onclick = () => panel.close();
      }
    } catch (error) {
      errorResult.textContent = error.message;
    } finally {
      state.sending = false;
      orderButton.disabled = false;
    }
  };
}

renderFilters();
persistCart();
loadCatalog();
const initialProduct = new URL(location.href).searchParams.get('product');
if (initialProduct) openProduct(initialProduct);
