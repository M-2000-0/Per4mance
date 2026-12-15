const products = {
  original: { name: "Original Blend", price: 32, style: "package-dark" },
  mocha: { name: "Mocha Blend", price: 34, style: "package-mocha" },
  vanilla: { name: "Vanilla Blend", price: 34, style: "package-vanilla" },
  // Future products (enable when Stripe prices + pages ready):
  // water_bottle: { name: "PER4MANCE Water Bottle", price: 0, style: "package-dark" },
  // minimal_gear: { name: "Minimal Essentials", price: 0, style: "package-dark" },
};

const cartKey = "per4mance-cart";
const influencerOfferKey = "per4mance-influencer-offer";
const cartDrawer = document.querySelector(".cart-drawer");
const cartBackdrop = document.querySelector(".cart-backdrop");
const cartItems = document.querySelector(".cart-items");
const cartEmpty = document.querySelector(".cart-empty");
const cartMessage = document.querySelector(".cart-message");
const influencerCodeForm = document.querySelector(".influencer-code-form");
const influencerCodeInput = document.querySelector("#influencer-code");
const influencerCodeResult = document.querySelector(".influencer-code-result span");
const removeInfluencerCodeButton = document.querySelector(".remove-influencer-code");
const checkoutButton = document.querySelector(".checkout-button");
const toast = document.querySelector(".toast");
let cart = loadCart();
let influencerOffer = loadInfluencerOffer();
let toastTimer;

function loadInfluencerOffer() {
  try {
    const saved = JSON.parse(localStorage.getItem(influencerOfferKey) || "null");
    if (
      typeof saved?.code === "string" &&
      Number.isInteger(saved.discountPercent) &&
      saved.discountPercent >= 1 &&
      saved.discountPercent <= 50
    ) {
      influencerCodeInput.value = saved.code;
      return saved;
    }
  } catch (error) {
    console.warn("Could not read the saved PER4MANCE creator code.", error);
  }
  return null;
}

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey) || "{}");
    return Object.fromEntries(
      Object.entries(saved).filter(([id, quantity]) =>
        Object.hasOwn(products, id) && Number.isInteger(quantity) && quantity > 0 && quantity <= 10
      )
    );
  } catch (error) {
    console.warn("Could not read the saved PER4MANCE cart.", error);
    return {};
  }
}

function saveCart() {
  try {
    localStorage.setItem(cartKey, JSON.stringify(cart));
  } catch (error) {
    console.warn("Could not save the PER4MANCE cart.", error);
  }
}

function money(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(value);
}

function packageMarkup(product) {
  return `<div class="package ${product.style}"><div class="package-top"></div><div class="package-brand">PER<span>4</span>MANCE</div><div class="package-rule"></div><div class="package-name">COFFEE<br>PROTEIN</div><div class="package-flavor">${product.name.replace(" Blend", "").toUpperCase()} BLEND</div><div class="package-bottom"><span>COFFEE + PROTEIN</span><span>12 OZ</span></div></div>`;
}

function renderCart() {
  const entries = Object.entries(cart);
  const count = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
  const subtotal = entries.reduce((sum, [id, quantity]) => sum + products[id].price * quantity, 0);
  const discount = influencerOffer ? Math.round(subtotal * influencerOffer.discountPercent) / 100 : 0;
  const discountedSubtotal = subtotal - discount;
  document.querySelector(".cart-count").textContent = count;
  document.querySelector(".cart-subtotal strong").textContent = money(subtotal);
  const discountRow = document.querySelector(".cart-discount");
  discountRow.hidden = !influencerOffer || count === 0;
  discountRow.querySelector("span").textContent = influencerOffer
    ? `Creator discount (${influencerOffer.discountPercent}%)`
    : "Creator discount";
  discountRow.querySelector("strong").textContent = `−${money(discount)}`;
  document.querySelector(".cart-total strong").textContent = money(discountedSubtotal);
  influencerCodeResult.textContent = influencerOffer
    ? `${influencerOffer.code} applied — ${influencerOffer.discountPercent}% off`
    : "";
  removeInfluencerCodeButton.hidden = !influencerOffer;
  cartItems.innerHTML = entries.map(([id, quantity]) => {
    const product = products[id];
    return `<article class="cart-item" data-cart-item="${id}">
      <div class="cart-item-art">${packageMarkup(product)}</div>
      <div><h3>${product.name}</h3><span class="cart-item-price">${money(product.price)} / bag</span>
        <div class="quantity-control" aria-label="${product.name} quantity">
          <button type="button" data-change="${id}" data-delta="-1" aria-label="Remove one ${product.name}">−</button>
          <span>${quantity}</span>
          <button type="button" data-change="${id}" data-delta="1" aria-label="Add one ${product.name}" ${quantity >= 10 ? "disabled" : ""}>+</button>
        </div>
      </div><span class="cart-line-total">${money(product.price * quantity)}</span>
    </article>`;
  }).join("");
  cartEmpty.hidden = count > 0;
  cartItems.hidden = count === 0;
  checkoutButton.disabled = count === 0;
  document.querySelectorAll(".add-button").forEach((button) => {
    const quantity = cart[button.dataset.add] || 0;
    button.querySelector("span").textContent = quantity ? `+  ${quantity} in bag` : "+";
  });
}

function showCart() {
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  cartBackdrop.hidden = false;
  requestAnimationFrame(() => cartBackdrop.classList.add("open"));
  document.body.classList.add("cart-open");
  document.querySelector(".cart-close").focus();
}

function hideCart() {
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  cartBackdrop.classList.remove("open");
  document.body.classList.remove("cart-open");
  window.setTimeout(() => { cartBackdrop.hidden = true; }, 250);
  document.querySelector(".cart-trigger").focus();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2100);
}

document.querySelectorAll("[data-add]").forEach((button) => {
  button.addEventListener("click", () => {
    const id = button.dataset.add;
    if ((cart[id] || 0) >= 10) {
      showToast("Maximum 10 of each blend per order.");
      return;
    }
    cart[id] = (cart[id] || 0) + 1;
    saveCart();
    renderCart();
    showToast(`${products[id].name} added to your bag.`);
  });
});

cartItems.addEventListener("click", (event) => {
  const button = event.target.closest("[data-change]");
  if (!button) return;
  const id = button.dataset.change;
  const next = (cart[id] || 0) + Number(button.dataset.delta);
  if (next <= 0) delete cart[id];
  else cart[id] = Math.min(next, 10);
  saveCart();
  renderCart();
});

document.querySelector(".cart-trigger").addEventListener("click", showCart);
document.querySelector(".cart-close").addEventListener("click", hideCart);
cartBackdrop.addEventListener("click", hideCart);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && cartDrawer.classList.contains("open")) hideCart();
});

influencerCodeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const code = influencerCodeInput.value.trim().toUpperCase();
  const applyButton = influencerCodeForm.querySelector('button[type="submit"]');
  influencerCodeResult.textContent = "Checking code…";
  applyButton.disabled = true;
  try {
    const response = await fetch("/api/influencer-codes/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "That code could not be applied.");
    influencerOffer = { code: result.code, discountPercent: result.discountPercent };
    try {
      localStorage.setItem(influencerOfferKey, JSON.stringify(influencerOffer));
    } catch (error) {
      console.warn("Could not save the creator code.", error);
    }
    influencerCodeInput.value = result.code;
    renderCart();
  } catch (error) {
    influencerCodeResult.textContent = error.message;
    influencerCodeInput.value = influencerOffer?.code || code;
  } finally {
    applyButton.disabled = false;
  }
});

removeInfluencerCodeButton.addEventListener("click", () => {
  influencerOffer = null;
  influencerCodeInput.value = "";
  influencerCodeResult.textContent = "";
  try {
    localStorage.removeItem(influencerOfferKey);
  } catch (error) {
    console.warn("Could not remove the saved creator code.", error);
  }
  renderCart();
});

checkoutButton.addEventListener("click", async () => {
  const items = Object.entries(cart).map(([productId, quantity]) => ({ productId, quantity }));
  if (!items.length) return;
  cartMessage.textContent = "";
  checkoutButton.disabled = true;
  checkoutButton.firstChild.textContent = "Connecting to secure checkout…";
  try {
    const response = await fetch("/api/create-checkout-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items,
        ...(influencerOffer ? { influencerCode: influencerOffer.code } : {}),
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Checkout could not be started.");
    if (!result.url || !result.url.startsWith("https://checkout.stripe.com/")) {
      throw new Error("Checkout returned an unexpected destination.");
    }
    window.location.assign(result.url);
  } catch (error) {
    cartMessage.textContent = error.message;
    checkoutButton.disabled = false;
    checkoutButton.firstChild.textContent = "Continue to checkout ";
  }
});

const checkoutStatus = new URLSearchParams(window.location.search).get("checkout");
const cartStatus = new URLSearchParams(window.location.search).get("cart");
if (checkoutStatus === "success") {
  localStorage.removeItem(cartKey);
  localStorage.removeItem(influencerOfferKey);
  cart = {};
  influencerOffer = null;
  renderCart();
  showToast("Order received. Thanks for being here.");
  history.replaceState({}, "", window.location.pathname);
} else if (checkoutStatus === "cancelled") {
  showToast("Checkout cancelled. Your bag is still here.");
  history.replaceState({}, "", window.location.pathname);
} else if (cartStatus === "added") {
  showToast("Blend added to your bag.");
  history.replaceState({}, "", window.location.pathname);
  showCart();
}

document.getElementById("year").textContent = new Date().getFullYear();
renderCart();


// Hero flavor preview switcher
const heroFlavors = {
  original: { src: '/images/original.png', alt: 'PER4MANCE Original coffee protein blend pouch', name: '01 / ORIGINAL', note: 'COFFEE + PROTEIN', vertical: 'A DAILY RITUAL, RECONSIDERED / 01' },
  mocha: { src: '/images/mocha.png', alt: 'PER4MANCE Mocha coffee protein blend pouch', name: '02 / MOCHA', note: 'COFFEE + PROTEIN', vertical: 'A DAILY RITUAL, RECONSIDERED / 02' },
  vanilla: { src: '/images/vanilla.png', alt: 'PER4MANCE Vanilla coffee protein blend pouch', name: '03 / VANILLA', note: 'COFFEE + PROTEIN', vertical: 'A DAILY RITUAL, RECONSIDERED / 03' },
};
const heroImage = document.getElementById('hero-product-image');
const heroArt = document.getElementById('hero-art');
const heroName = document.getElementById('hero-art-name');
const heroNote = document.getElementById('hero-art-note');
const heroVertical = document.getElementById('hero-vertical');
const heroFlavorButtons = document.querySelectorAll('[data-hero-flavor]');
if (heroImage && heroFlavorButtons.length) {
  heroFlavorButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.heroFlavor;
      const flavor = heroFlavors[key];
      if (!flavor || button.classList.contains('is-active')) return;
      heroFlavorButtons.forEach((b) => { b.classList.toggle('is-active', b === button); b.setAttribute('aria-pressed', String(b === button)); });
      heroImage.classList.add('is-switching');
      window.setTimeout(() => {
        heroImage.src = flavor.src;
        heroImage.alt = flavor.alt;
        if (heroName) heroName.textContent = flavor.name;
        if (heroNote) heroNote.textContent = flavor.note;
        if (heroVertical) heroVertical.textContent = flavor.vertical;
        if (heroArt) heroArt.dataset.heroFlavor = key;
        const done = () => { heroImage.classList.remove('is-switching'); };
        if (heroImage.complete) { requestAnimationFrame(done); }
        else { heroImage.addEventListener('load', done, { once: true }); heroImage.addEventListener('error', done, { once: true }); }
      }, 120);
    });
  });
}
