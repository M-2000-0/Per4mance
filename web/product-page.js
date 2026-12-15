const productId = document.body.dataset.product;
const button = document.querySelector("[data-product-add]");
const message = document.querySelector(".product-detail-message");
const cartKey = "per4mance-cart";
const allowedProducts = new Set(["original", "mocha", "vanilla"]);

button.addEventListener("click", () => {
  if (!allowedProducts.has(productId)) return;
  button.disabled = true;
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey) || "{}");
    const cart = Object.fromEntries(
      Object.entries(saved).filter(([id, quantity]) =>
        allowedProducts.has(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= 10
      )
    );
    if ((cart[productId] || 0) >= 10) {
      message.textContent = "Maximum 10 of each blend per order.";
      return;
    }
    cart[productId] = (cart[productId] || 0) + 1;
    localStorage.setItem(cartKey, JSON.stringify(cart));
    window.location.assign("/?cart=added");
  } catch (error) {
    console.warn("Could not add this blend to the saved bag.", error);
    message.textContent = "We couldn't update your bag. Please try again.";
  } finally {
    button.disabled = false;
  }
});
