const loginView = document.querySelector("#login-view");
const setupView = document.querySelector("#setup-view");
const dashboardView = document.querySelector("#dashboard-view");
const loginMessage = document.querySelector("#login-message");
const creatorMessage = document.querySelector("#creator-message");
const loginForm = document.querySelector("#login-form");
const creatorForm = document.querySelector("#creator-form");
const influencerRows = document.querySelector("#influencer-rows");
const commissionRows = document.querySelector("#commission-rows");

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.dataset.error = String(isError);
}

function showView(view) {
  loginView.hidden = view !== "login";
  setupView.hidden = view !== "setup";
  dashboardView.hidden = view !== "dashboard";
}

function moneyFromCents(value, currency = "usd") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(value / 100);
}

function formattedDate(value) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(value));
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || "Something went wrong.");
    error.status = response.status;
    throw error;
  }
  return result;
}

async function refreshDashboard() {
  const data = await request("/api/admin/dashboard");
  influencerRows.innerHTML = data.influencers.map((influencer) => `
    <tr>
      <td><div class="table-primary">${escapeHtml(influencer.name)}</div><div class="table-secondary">${escapeHtml(influencer.code)}</div></td>
      <td>${influencer.discount_percent}% off / ${influencer.commission_percent}% commission</td>
      <td>${influencer.attributed_orders}</td>
      <td>${moneyFromCents(influencer.pending_commission)}</td>
      <td>${moneyFromCents(influencer.paid_commission)}</td>
      <td><span class="table-status ${influencer.active ? "" : "inactive"}">${influencer.active ? "Active" : "Inactive"}</span></td>
      <td>${influencer.active ? `<button class="table-action" type="button" data-deactivate="${escapeHtml(influencer.id)}">Deactivate</button>` : ""}</td>
    </tr>
  `).join("");
  document.querySelector("#influencer-empty").hidden = data.influencers.length > 0;

  commissionRows.innerHTML = data.commissions.map((commission) => `
    <tr>
      <td>${formattedDate(commission.created_at)}</td>
      <td><div class="table-primary">${escapeHtml(commission.influencer_name)}</div><div class="table-secondary">${escapeHtml(commission.influencer_code)}</div></td>
      <td>${moneyFromCents(commission.commission_base, commission.currency)}</td>
      <td>${moneyFromCents(commission.discount_amount, commission.currency)}</td>
      <td>${moneyFromCents(commission.commission_amount, commission.currency)}</td>
      <td><span class="table-status ${commission.status === "paid" ? "paid" : ""}">${escapeHtml(commission.status)}</span></td>
      <td>${commission.status === "pending" ? `<button class="table-action" type="button" data-mark-paid="${commission.id}">Mark paid</button>` : ""}</td>
    </tr>
  `).join("");
  document.querySelector("#commission-empty").hidden = data.commissions.length > 0;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

async function checkSession() {
  try {
    const status = await request("/api/admin/session");
    if (!status.authenticated) {
      showView("login");
      return;
    }
    showView("dashboard");
    await refreshDashboard();
  } catch (error) {
    showView(error.status === 503 ? "setup" : "login");
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage(loginMessage, "Signing in…");
  const formData = new FormData(loginForm);
  try {
    await request("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({
        username: formData.get("username"),
        password: formData.get("password"),
      }),
    });
    loginForm.reset();
    showView("dashboard");
    await refreshDashboard();
  } catch (error) {
    showMessage(loginMessage, error.message, true);
  }
});

creatorForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = creatorForm.querySelector('button[type="submit"]');
  const formData = new FormData(creatorForm);
  const maxRedemptions = formData.get("maxRedemptions");
  submitButton.disabled = true;
  showMessage(creatorMessage, "Creating Stripe coupon and code…");
  try {
    const result = await request("/api/admin/influencers", {
      method: "POST",
      body: JSON.stringify({
        name: formData.get("name"),
        code: formData.get("code"),
        discountPercent: Number(formData.get("discountPercent")),
        commissionPercent: Number(formData.get("commissionPercent")),
        maxRedemptions: maxRedemptions ? Number(maxRedemptions) : null,
      }),
    });
    creatorForm.reset();
    showMessage(creatorMessage, `${result.influencer.code} is live in Stripe.`);
    await refreshDashboard();
  } catch (error) {
    showMessage(creatorMessage, error.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector("#logout-button").addEventListener("click", async () => {
  try {
    await request("/api/admin/logout", { method: "POST", body: "{}" });
  } finally {
    showView("login");
  }
});

document.querySelector("#refresh-button").addEventListener("click", async () => {
  try {
    await refreshDashboard();
  } catch (error) {
    showMessage(creatorMessage, error.message, true);
  }
});

document.addEventListener("click", async (event) => {
  const deactivateButton = event.target.closest("[data-deactivate]");
  const paidButton = event.target.closest("[data-mark-paid]");
  if (!deactivateButton && !paidButton) return;

  if (deactivateButton && !window.confirm("Deactivate this creator code? Existing paid-order records will remain.")) return;
  const button = deactivateButton || paidButton;
  button.disabled = true;
  try {
    if (deactivateButton) {
      await request(`/api/admin/influencers/${encodeURIComponent(deactivateButton.dataset.deactivate)}/deactivate`, {
        method: "POST",
        body: "{}",
      });
    } else {
      await request(`/api/admin/commissions/${paidButton.dataset.markPaid}/mark-paid`, {
        method: "POST",
        body: "{}",
      });
    }
    await refreshDashboard();
  } catch (error) {
    showMessage(creatorMessage, error.message, true);
    button.disabled = false;
  }
});

checkSession();
