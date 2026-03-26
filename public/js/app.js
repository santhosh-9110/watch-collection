const productGrid = document.getElementById("productGrid");
const productCardTemplate = document.getElementById("productCardTemplate");
const cartCount = document.getElementById("cartCount");
const cartItems = document.getElementById("cartItems");
const subtotalValue = document.getElementById("subtotalValue");
const shippingValue = document.getElementById("shippingValue");
const totalValue = document.getElementById("totalValue");
const freeShippingNote = document.getElementById("freeShippingNote");
const checkoutForm = document.getElementById("checkoutForm");
const checkoutButton = document.getElementById("checkoutButton");
const cartDrawer = document.getElementById("cartDrawer");
const drawerOverlay = document.getElementById("drawerOverlay");
const cartToggle = document.getElementById("cartToggle");
const heroCartButton = document.getElementById("heroCartButton");
const cartClose = document.getElementById("cartClose");
const toast = document.getElementById("toast");

const STORAGE_KEY = "santhosh-watch-cart";

const state = {
  watches: [],
  shippingOptions: [],
  freeShippingThreshold: 25000,
  cart: loadCart(),
};

document.addEventListener("DOMContentLoaded", async () => {
  setYear();
  bindDrawerEvents();
  bindCheckout();
  await loadCatalog();
  renderCart();
});

async function loadCatalog() {
  productGrid.innerHTML = `<div class="loading-card">Loading the watch collection...</div>`;

  try {
    const response = await fetch("/api/watches");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load watches right now.");
    }

    state.watches = data.watches || [];
    state.shippingOptions = data.shippingOptions || [];
    state.freeShippingThreshold = Number(data.freeShippingThreshold) || 25000;

    renderShippingLabels();
    renderProducts();
  } catch (error) {
    productGrid.innerHTML = `<div class="error-card">${error.message}</div>`;
  }
}

function renderProducts() {
  if (state.watches.length === 0) {
    productGrid.innerHTML = `<div class="error-card">No watches are available yet.</div>`;
    return;
  }

  productGrid.innerHTML = "";

  state.watches.forEach((watch) => {
    const node = productCardTemplate.content.cloneNode(true);
    const card = node.querySelector(".product-card");
    const image = node.querySelector("img");
    const badge = node.querySelector(".product-badge");
    const collection = node.querySelector(".product-collection");
    const title = node.querySelector(".product-title");
    const description = node.querySelector(".product-description");
    const price = node.querySelector(".product-price");
    const stock = node.querySelector(".product-stock");
    const button = node.querySelector(".add-to-cart");

    image.src = watch.imageUrl;
    image.alt = watch.title;
    badge.textContent = watch.badge;
    collection.textContent = watch.collectionName;
    title.textContent = watch.title;
    description.textContent = watch.description;
    price.textContent = formatCurrency(watch.price);
    stock.textContent = `${watch.inventory} piece(s) available`;
    button.dataset.watchId = watch.id;
    button.disabled = watch.inventory <= 0;
    button.textContent = watch.inventory <= 0 ? "Sold Out" : "Add to Cart";

    button.addEventListener("click", () => addToCart(watch.id));
    card.dataset.watchId = watch.id;

    productGrid.appendChild(node);
  });
}

function bindDrawerEvents() {
  [cartToggle, heroCartButton].forEach((button) => {
    if (!button) return;
    button.addEventListener("click", openCart);
  });

  cartClose.addEventListener("click", closeCart);
  drawerOverlay.addEventListener("click", closeCart);

  cartItems.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;

    const watchId = Number(button.dataset.watchId);

    if (button.dataset.action === "increase") {
      updateQuantity(watchId, 1);
    }

    if (button.dataset.action === "decrease") {
      updateQuantity(watchId, -1);
    }

    if (button.dataset.action === "remove") {
      removeFromCart(watchId);
    }
  });
}

function bindCheckout() {
  checkoutForm.addEventListener("change", () => {
    renderCart();
  });

  checkoutForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (state.cart.length === 0) {
      showToast("Add at least one watch before placing the order.");
      return;
    }

    const formData = new FormData(checkoutForm);
    const payload = {
      shippingMethod: formData.get("shippingMethod"),
      customer: {
        name: formData.get("name"),
        email: formData.get("email"),
        phone: formData.get("phone"),
        addressLine: formData.get("addressLine"),
        city: formData.get("city"),
        state: formData.get("state"),
        postalCode: formData.get("postalCode"),
        notes: formData.get("notes"),
      },
      items: state.cart.map((item) => ({
        watchId: item.watchId,
        quantity: item.quantity,
      })),
    };

    setSubmitting(true, "Placing order...");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to place the order.");
      }

      state.cart = [];
      saveCart();
      checkoutForm.reset();
      renderCart();
      closeCart();
      await loadCatalog();
      showToast(`Order placed successfully. Your order id is #${data.orderId}.`);
    } catch (error) {
      showToast(error.message);
    } finally {
      setSubmitting(false, "Place Order");
    }
  });
}

function addToCart(watchId) {
  const watch = getWatch(watchId);
  if (!watch || watch.inventory <= 0) {
    showToast("This watch is not available right now.");
    return;
  }

  const existing = state.cart.find((item) => item.watchId === watchId);

  if (existing) {
    if (existing.quantity >= watch.inventory) {
      showToast("You already added the maximum available quantity.");
      return;
    }

    existing.quantity += 1;
  } else {
    state.cart.push({ watchId, quantity: 1 });
  }

  saveCart();
  renderCart();
  openCart();
  showToast(`${watch.title} added to your cart.`);
}

function updateQuantity(watchId, delta) {
  const item = state.cart.find((entry) => entry.watchId === watchId);
  const watch = getWatch(watchId);
  if (!item || !watch) return;

  const nextQuantity = item.quantity + delta;

  if (nextQuantity <= 0) {
    removeFromCart(watchId);
    return;
  }

  if (nextQuantity > watch.inventory) {
    showToast(`Only ${watch.inventory} piece(s) available for ${watch.title}.`);
    return;
  }

  item.quantity = nextQuantity;
  saveCart();
  renderCart();
}

function removeFromCart(watchId) {
  const watch = getWatch(watchId);
  state.cart = state.cart.filter((item) => item.watchId !== watchId);
  saveCart();
  renderCart();

  if (watch) {
    showToast(`${watch.title} removed from your cart.`);
  }
}

function renderCart() {
  const shippingMethod = new FormData(checkoutForm).get("shippingMethod") || "standard";
  const summary = calculateFrontSummary(shippingMethod);

  cartCount.textContent = String(summary.itemCount);
  subtotalValue.textContent = formatCurrency(summary.subtotal);
  shippingValue.textContent = formatCurrency(summary.shippingFee);
  totalValue.textContent = formatCurrency(summary.total);

  if (summary.subtotal === 0) {
    freeShippingNote.textContent = "Add a watch to see the delivery fare and total.";
    cartItems.innerHTML = `<div class="empty-cart">Your cart is empty. Pick a watch from the collection to get started.</div>`;
    return;
  }

  if (shippingMethod === "standard" && summary.shippingFee === 0) {
    freeShippingNote.textContent = `You unlocked free standard delivery for orders above ${formatCurrency(
      state.freeShippingThreshold
    )}.`;
  } else {
    const remaining = state.freeShippingThreshold - summary.subtotal;
    freeShippingNote.textContent =
      remaining > 0
        ? `Add ${formatCurrency(remaining)} more for free standard delivery.`
        : "Express delivery is available for faster shipping.";
  }

  cartItems.innerHTML = state.cart
    .map((item) => {
      const watch = getWatch(item.watchId);
      if (!watch) return "";

      return `
        <article class="cart-item">
          <img src="${watch.imageUrl}" alt="${watch.title}" />
          <div class="cart-item-content">
            <div class="cart-item-header">
              <div>
                <p class="cart-item-title">${watch.title}</p>
                <p class="cart-item-meta">${formatCurrency(watch.price)} each</p>
              </div>
              <strong>${formatCurrency(watch.price * item.quantity)}</strong>
            </div>
            <div class="cart-actions">
              <div class="qty-controls">
                <button type="button" data-action="decrease" data-watch-id="${watch.id}">-</button>
                <span>${item.quantity}</span>
                <button type="button" data-action="increase" data-watch-id="${watch.id}">+</button>
              </div>
              <button class="remove-item" type="button" data-action="remove" data-watch-id="${watch.id}">
                Remove
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function calculateFrontSummary(shippingMethod) {
  const subtotal = state.cart.reduce((sum, item) => {
    const watch = getWatch(item.watchId);
    return watch ? sum + watch.price * item.quantity : sum;
  }, 0);

  const itemCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const option = state.shippingOptions.find((entry) => entry.id === shippingMethod);
  let shippingFee = option ? Number(option.fee) : 149;

  if (shippingMethod === "standard" && subtotal >= state.freeShippingThreshold) {
    shippingFee = 0;
  }

  return {
    subtotal,
    shippingFee: subtotal === 0 ? 0 : shippingFee,
    total: subtotal === 0 ? 0 : subtotal + shippingFee,
    itemCount,
  };
}

function renderShippingLabels() {
  state.shippingOptions.forEach((option) => {
    const label = document.querySelector(`[data-shipping-label="${option.id}"]`);
    if (!label) return;

    label.textContent =
      option.id === "standard"
        ? `${formatCurrency(option.fee)} or free over ${formatCurrency(
            state.freeShippingThreshold
          )}`
        : `${formatCurrency(option.fee)} • ${option.eta}`;
  });
}

function getWatch(watchId) {
  return state.watches.find((watch) => watch.id === watchId);
}

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart));
}

function openCart() {
  document.body.classList.add("cart-open");
  cartDrawer.setAttribute("aria-hidden", "false");
}

function closeCart() {
  document.body.classList.remove("cart-open");
  cartDrawer.setAttribute("aria-hidden", "true");
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function setSubmitting(isSubmitting, label) {
  checkoutButton.disabled = isSubmitting;
  checkoutButton.textContent = label;
}

let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("show");
  }, 3200);
}

function setYear() {
  const year = new Date().getFullYear();
  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = year;
  });
}
