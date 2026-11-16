const KEY = "nomadrun-partner-desk-v1";

const GOALS = [
  { id: "3K", label: "Run 3 km", meters: 3000 },
  { id: "5K", label: "Run 5 km", meters: 5000 },
  { id: "10K", label: "Run 10 km", meters: 10000 },
  { id: "Steps", label: "8,000 steps", meters: null },
];

const state = load();
let view = state.shop ? "offers" : "setup";
let draft = blankOffer();
let editingId = null;
let redeemCode = "";
let redeemMessage = "";

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved?.shop && Array.isArray(saved.offers)) return saved;
  } catch {
    /* keep a fresh desk */
  }
  return { shop: null, offers: [], redeemed: [] };
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}

function blankOffer() {
  return {
    title: "",
    rewardTitle: "",
    description: "",
    kind: "percent",
    discount: 15,
    goal: "5K",
    days: 14,
    imageUrl: "",
  };
}

function uid() {
  return crypto.randomUUID();
}

function goalLabel(id) {
  return GOALS.find((goal) => goal.id === id)?.label ?? id;
}

function discountLabel(offer) {
  return offer.kind === "free" || !offer.discount ? "Free" : `${offer.discount}% off`;
}

function render() {
  const root = document.querySelector("#app");
  root.innerHTML = `
    <main class="app">
      <header class="top">
        <div>
          <p class="brand">NomadRun for shops</p>
          <h1>${state.shop ? escapeHtml(state.shop.name) : "Set your discount"}</h1>
          <p class="lede">${
            state.shop
              ? `${escapeHtml(state.shop.city)} · runners unlock this after they finish the goal.`
              : "This desk is for cafés and shops. The phone app stays for runners."
          }</p>
        </div>
        ${
          state.shop
            ? `<nav class="nav">
                <button data-view="offers" class="${view === "offers" ? "active" : ""}">Offers</button>
                <button data-view="edit" class="${view === "edit" ? "active" : ""}">New offer</button>
                <button data-view="redeem" class="${view === "redeem" ? "active" : ""}">Redeem</button>
              </nav>`
            : ""
        }
      </header>
      ${view === "setup" ? setupView() : ""}
      ${view === "offers" ? offersView() : ""}
      ${view === "edit" ? editView() : ""}
      ${view === "redeem" ? redeemView() : ""}
      <p class="note">Saved in this browser only. The phone app still uses its own list until the two are connected.</p>
    </main>
  `;
  bind();
}

function setupView() {
  return `
    <section class="card">
      <label for="shop">Shop name</label>
      <input id="shop" placeholder="UB Roast" />
      <label for="city">City</label>
      <input id="city" placeholder="Ulaanbaatar" value="Ulaanbaatar" />
      <div class="actions">
        <button class="primary" id="create-shop">Open shop desk</button>
      </div>
    </section>
  `;
}

function offersView() {
  const list = state.offers.length
    ? state.offers
        .map(
          (offer) => `
          <article class="offer ${offer.active ? "" : "paused"}">
            ${
              offer.imageUrl
                ? `<img src="${escapeHtml(offer.imageUrl)}" alt="" />`
                : `<div class="ph">${escapeHtml(discountLabel(offer))}</div>`
            }
            <div>
              <h3>${escapeHtml(offer.rewardTitle || offer.title)}</h3>
              <p class="meta">${escapeHtml(goalLabel(offer.goal))} · ${offer.days} days · ${
                offer.active ? "Live" : "Paused"
              }</p>
              <span class="badge">${escapeHtml(discountLabel(offer))}</span>
              <div class="actions">
                <button class="ghost" data-edit="${offer.id}">Edit</button>
                <button class="ghost" data-toggle="${offer.id}">${offer.active ? "Pause" : "Resume"}</button>
                <button class="danger" data-delete="${offer.id}">Delete</button>
              </div>
            </div>
          </article>`,
        )
        .join("")
    : `<p class="empty">No offers yet. Add a discount runners can unlock.</p>`;

  return `<section class="card"><h2>Your offers</h2>${list}</section>`;
}

function editView() {
  const offer = draft;
  return `
    <section class="grid">
      <form class="card" id="offer-form">
        <label for="title">Offer name</label>
        <input id="title" value="${escapeHtml(offer.title)}" placeholder="Cold morning coffee" required />
        <label for="reward">What the runner gets</label>
        <input id="reward" value="${escapeHtml(offer.rewardTitle)}" placeholder="15% off any drink" required />
        <div class="row">
          <div>
            <label for="kind">Type</label>
            <select id="kind">
              <option value="percent" ${offer.kind === "percent" ? "selected" : ""}>Percent off</option>
              <option value="free" ${offer.kind === "free" ? "selected" : ""}>Free item</option>
            </select>
          </div>
          <div>
            <label for="discount">Percent</label>
            <input id="discount" type="number" min="1" max="100" value="${offer.discount}" ${
              offer.kind === "free" ? "disabled" : ""
            } />
          </div>
        </div>
        <div class="row">
          <div>
            <label for="goal">Runner must</label>
            <select id="goal">
              ${GOALS.map(
                (goal) =>
                  `<option value="${goal.id}" ${offer.goal === goal.id ? "selected" : ""}>${goal.label}</option>`,
              ).join("")}
            </select>
          </div>
          <div>
            <label for="days">Live for</label>
            <input id="days" type="number" min="1" max="90" value="${offer.days}" />
          </div>
        </div>
        <label for="description">What staff should know</label>
        <textarea id="description" placeholder="Show the QR once. One drink per runner.">${escapeHtml(
          offer.description,
        )}</textarea>
        <label for="image">Photo URL</label>
        <input id="image" value="${escapeHtml(offer.imageUrl)}" placeholder="https://..." />
        <div class="actions">
          <button class="primary" type="submit">${editingId ? "Save offer" : "Publish offer"}</button>
          <button class="ghost" type="button" id="cancel-edit">Cancel</button>
        </div>
      </form>
      <aside class="card preview">
        <p class="brand">Runner card</p>
        <div class="shot" data-preview="shot" style="${
          offer.imageUrl ? `background-image:url('${escapeHtml(offer.imageUrl)}')` : ""
        }">
          <span data-preview="badge">${escapeHtml(discountLabel(offer))}</span>
          <span>${escapeHtml(state.shop.name)}</span>
        </div>
        <h3 data-preview="title" style="margin-top:16px">${escapeHtml(offer.rewardTitle || "Your discount")}</h3>
        <p class="meta" data-preview="meta">${escapeHtml(goalLabel(offer.goal))} · ${escapeHtml(state.shop.city)}</p>
      </aside>
    </section>
  `;
}

function redeemView() {
  const recent = state.redeemed
    .slice(0, 6)
    .map(
      (item) =>
        `<article class="offer"><div><h3>${escapeHtml(item.code)}</h3><p class="meta">${escapeHtml(
          item.offerTitle,
        )} · ${new Date(item.at).toLocaleString()}</p></div></article>`,
    )
    .join("");

  return `
    <section class="card">
      <h2>Redeem a runner code</h2>
      <p class="meta">Type the code from their QR. Each code works once on this desk.</p>
      <label for="code">Code</label>
      <input id="code" value="${escapeHtml(redeemCode)}" placeholder="NR-5K-AB12CD34" />
      <div class="actions">
        <button class="primary" id="redeem">Mark redeemed</button>
      </div>
      <p class="meta">${escapeHtml(redeemMessage)}</p>
      ${recent}
    </section>
  `;
}

function bind() {
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      view = button.dataset.view;
      if (view === "edit" && !editingId) draft = blankOffer();
      redeemMessage = "";
      render();
    });
  });

  document.querySelector("#create-shop")?.addEventListener("click", () => {
    const name = value("shop");
    if (!name) return;
    state.shop = { name, city: value("city") || "Ulaanbaatar" };
    save();
    view = "edit";
    render();
  });

  const form = document.querySelector("#offer-form");
  form?.addEventListener("input", () => {
    draft = readDraft(false);
    paintPreview();
  });
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const next = readDraft(true);
    if (!next.title || !next.rewardTitle) return;
    if (editingId) {
      state.offers = state.offers.map((offer) =>
        offer.id === editingId ? { ...offer, ...next } : offer,
      );
    } else {
      state.offers.unshift({ ...next, id: uid(), active: true, createdAt: new Date().toISOString() });
    }
    editingId = null;
    draft = blankOffer();
    save();
    view = "offers";
    render();
  });

  document.querySelector("#cancel-edit")?.addEventListener("click", () => {
    editingId = null;
    draft = blankOffer();
    view = "offers";
    render();
  });

  document.querySelectorAll("[data-edit]").forEach((button) => {
    button.addEventListener("click", () => {
      const offer = state.offers.find((item) => item.id === button.dataset.edit);
      if (!offer) return;
      editingId = offer.id;
      draft = { ...offer };
      view = "edit";
      render();
    });
  });

  document.querySelectorAll("[data-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      state.offers = state.offers.map((offer) =>
        offer.id === button.dataset.toggle ? { ...offer, active: !offer.active } : offer,
      );
      save();
      render();
    });
  });

  document.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      state.offers = state.offers.filter((offer) => offer.id !== button.dataset.delete);
      save();
      render();
    });
  });

  document.querySelector("#redeem")?.addEventListener("click", () => {
    const code = value("code").toUpperCase();
    redeemCode = code;
    if (!code) {
      redeemMessage = "Enter the code from the runner's screen.";
      render();
      return;
    }
    if (state.redeemed.some((item) => item.code === code)) {
      redeemMessage = "Already redeemed.";
      render();
      return;
    }
    const live = state.offers.find((offer) => offer.active);
    state.redeemed.unshift({
      code,
      offerTitle: live?.rewardTitle || state.shop.name,
      at: new Date().toISOString(),
    });
    redeemMessage = "Redeemed. Give them the discount once.";
    redeemCode = "";
    save();
    render();
  });
}

function readDraft(trimText) {
  const text = (id) => (trimText ? value(id) : field(id));
  const kind = text("kind") || "percent";
  return {
    title: text("title"),
    rewardTitle: text("reward"),
    description: text("description"),
    kind,
    discount: kind === "free" ? null : Number(text("discount")) || 15,
    goal: text("goal") || "5K",
    days: Math.min(90, Math.max(1, Number(text("days")) || 14)),
    imageUrl: text("image"),
  };
}

function paintPreview() {
  const offer = draft;
  const badge = document.querySelector("[data-preview='badge']");
  const title = document.querySelector("[data-preview='title']");
  const meta = document.querySelector("[data-preview='meta']");
  const shot = document.querySelector("[data-preview='shot']");
  const discount = document.querySelector("#discount");
  if (badge) badge.textContent = discountLabel(offer);
  if (title) title.textContent = offer.rewardTitle || "Your discount";
  if (meta) meta.textContent = `${goalLabel(offer.goal)} · ${state.shop.city}`;
  if (shot instanceof HTMLElement) {
    const image = offer.imageUrl.trim();
    shot.style.backgroundImage = image ? `url("${image.replaceAll('"', "")}")` : "";
  }
  if (discount) discount.disabled = offer.kind === "free";
}

function field(id) {
  return document.querySelector(`#${id}`)?.value ?? "";
}

function value(id) {
  return field(id).trim();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

render();
