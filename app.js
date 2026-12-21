const SUPABASE_URL = 'https://mvqzrkaxuthhkicclfaf.supabase.co';
const SUPABASE_KEY = 'sb_publishable_8iaoevUboXIPBkja1GvozA_SCI5-m8f';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let currentUser = null;
let data = [];
let productsLoaded = false;
let cat = "All";
let cart = [];
try { cart = JSON.parse(localStorage.getItem('tranzitCart') || '[]'); } catch (e) { cart = []; }
const fmt = n => "UGX " + Number(n || 0).toLocaleString();
const esc = window.escapeHtml || (v => String(v == null ? '' : v));

function saveCart() {
  localStorage.setItem('tranzitCart', JSON.stringify(cart));
  syncBadge();
}
function syncBadge() {
  const el = document.querySelector("#cartCount");
  if (el) el.textContent = cart.reduce((s, x) => s + (Number(x.qty) || 1), 0);
}

async function loadProducts() {
  const { data: rows, error } = await supabaseClient
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  const { data: shops } = await supabaseClient
    .from("shops")
    .select("id, name, location");

  const shopInfo = {};
  (shops || []).forEach(s => { shopInfo[s.id] = s; });

  data = (rows || []).map(p => ({
    id: p.id,
    name: p.name || "Product",
    cat: p.category || "Other",
    price: Number(p.price || 0),
    stock: Number(p.stock ?? 0),
    description: p.description || "",
    shop: (shopInfo[p.shop_id] && shopInfo[p.shop_id].name) || "Tranzit seller",
    shopLocation: (shopInfo[p.shop_id] && shopInfo[p.shop_id].location) || "",
    icon: "📦",
    image: (p.image_url||"").split(",")[0]
  }));

  productsLoaded = true;
  if (error) {
    console.error(error);
    const box = document.querySelector("#products");
    if (box) box.innerHTML = `<div class="no-results"><h3>Products could not load</h3>
      <p>Please check your connection and try again, or WhatsApp us on
      <a href="https://wa.me/256759870704" target="_blank" rel="noopener">+256 759 870 704</a>.</p>
      <button type="button" onclick="loadProducts()">Try again</button></div>`;
    const rt = document.querySelector("#resultText");
    if (rt) rt.textContent = "";
    return;
  }
  render();
}

function render() {
  const box = document.querySelector("#products");
  if (!box) return;
  if (!productsLoaded) return; // keep skeleton placeholders
  const searchBox = document.querySelector("#search");
  const q = searchBox ? searchBox.value.trim().toLowerCase() : "";
  const rows = data.filter(x => {
    if (cat !== "All" && x.cat !== cat) return false;
    if (!q) return true;
    return (x.name + " " + x.shop + " " + x.cat + " " + x.description)
      .toLowerCase().includes(q);
  });
  const rt = document.querySelector("#resultText");
  if (rt) {
    rt.textContent = rows.length + (rows.length === 1 ? " product" : " products") +
      (cat !== "All" ? " in " + cat : "") + (q ? ' for "' + searchBox.value.trim() + '"' : "");
  }
  if (!rows.length) {
    box.innerHTML = `<div class="no-results">
      <h3>No products found</h3>
      <p>${q || cat !== "All"
        ? "Try a different search word or category."
        : "New products are being added. Check back soon, or ask us on WhatsApp."}</p>
      <p><a href="https://wa.me/256759870704?text=${encodeURIComponent('Hello Tranzit.ug, I am looking for: ' + (searchBox ? searchBox.value.trim() : ''))}" target="_blank" rel="noopener">Ask on WhatsApp +256 759 870 704</a></p>
      <button type="button" onclick="clearFilters()">Show all products</button>
    </div>`;
    return;
  }
  box.innerHTML = rows.map(x => `
    <article class="product">
      <a class="pic" href="product.html?id=${encodeURIComponent(x.id)}" aria-label="${esc(x.name)}">
        ${x.image
          ? `<img src="${esc(x.image)}" alt="${esc(x.name)}" loading="lazy" style="width:100%;height:100%;object-fit:contain;background:#f8f8f8;border-radius:12px;">`
          : x.icon}
      </a>
      <div style="border:1px dashed #1f6b4a;border-radius:10px;padding:10px;background:#f7fbf8;margin:10px;">
        <strong style="display:block;text-align:center">${esc(x.shop)}${x.shopLocation ? " · " + esc(x.shopLocation) : ""}</strong>
        <small style="display:block;text-align:center">${esc(x.cat)} · Stocked in Uganda</small>
        <div style="border-top:1px dashed #1f6b4a;margin:6px 0"></div>
        <h3><a href="product.html?id=${encodeURIComponent(x.id)}" style="color:inherit;text-decoration:none">${esc(x.name)}</a></h3>
        <div class="price">${fmt(x.price)}</div>
        <small>${x.stock > 0 ? x.stock + " in stock" : "Out of stock"}</small>
      </div>
      <div style="padding:0 10px 12px;">
      ${x.stock > 0
        ? `<button type="button" onclick="add('${x.id}')">Add to cart</button>`
        : `<button type="button" disabled>Out of stock</button>`}
      </div>
    </article>`).join("");
}

function clearFilters() {
  cat = "All";
  const s = document.querySelector("#search");
  if (s) s.value = "";
  document.querySelectorAll("#categories button").forEach(b =>
    b.classList.toggle("active", b.dataset.cat === "All"));
  render();
}

function runSearch() {
  render();
  const p = document.querySelector("#products");
  if (p) p.scrollIntoView({ behavior: "smooth" });
}

function add(id, fromCart) {
  const item = data.find(x => String(x.id) === String(id)) ||
               cart.find(x => String(x.id) === String(id));
  if (!item) return;
  const left = Number(item.stock ?? 0);
  const existing = cart.find(x => String(x.id) === String(id));
  const nextQty = existing ? (Number(existing.qty) || 1) + 1 : 1;
  if (left > 0 && nextQty > left) {
    if (window.showToast) showToast("Only " + left + " left in stock");
    else alert("Only " + left + " left");
    return;
  }
  if (existing) existing.qty = nextQty;
  else cart.push({ id: item.id, name: item.name, price: item.price, stock: item.stock,
                   shop: item.shop, image: item.image || "", icon: item.icon || "📦", qty: 1 });
  saveCart();
  if (fromCart) { showCart(); return; }
  if (window.showToast) showToast("Added to cart: " + item.name);
}

function removeFromCart(id) {
  cart = cart.filter(x => String(x.id) !== String(id));
  saveCart();
  showCart();
}

function showCart() {
  document.querySelector("#drawer").classList.add("open");
  document.querySelector("#overlay").classList.add("show");
  document.querySelector("#cartItems").innerHTML = cart.length
    ? cart.map(x => `
      <div class="cart-row">
        ${x.image
          ? `<img class="cart-thumb" src="${esc(x.image)}" alt="">`
          : `<span class="cart-thumb" style="display:grid;place-items:center;font-size:24px">${esc(x.icon || "📦")}</span>`}
        <span class="cart-name">${esc(x.name)}<br>
          <button type="button" class="cart-remove" onclick="removeFromCart('${x.id}')">Remove</button>
        </span>
        <div class="cart-controls">
          <button type="button" onclick="less('${x.id}')" aria-label="Decrease quantity">−</button>
          <span>x${Number(x.qty) || 1}</span>
          <button type="button" onclick="add('${x.id}', true)" aria-label="Increase quantity">+</button>
        </div>
        <b>${fmt(x.price * (Number(x.qty) || 1))}</b>
      </div>`).join("")
    : "<p>Your cart is empty.</p>";
  document.querySelector("#total").textContent =
    fmt(cart.reduce((s, x) => s + x.price * (Number(x.qty) || 1), 0));
  syncBadge();
}

function less(id) {
  const item = cart.find(x => String(x.id) === String(id));
  if (!item) return;
  item.qty = (Number(item.qty) || 1) - 1;
  if (item.qty < 1) cart = cart.filter(x => String(x.id) !== String(id));
  saveCart();
  showCart();
}

function closeDrawer() {
  document.querySelector("#drawer").classList.remove("open");
  document.querySelector("#overlay").classList.remove("show");
}

const cartBtn = document.querySelector("#cartBtn");
if (cartBtn) cartBtn.onclick = showCart;

// Search + categories (previously unwired)
const searchInput = document.querySelector("#search");
if (searchInput) {
  searchInput.addEventListener("input", render);
  searchInput.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); runSearch(); }
  });
}
const searchBtn = document.querySelector("#searchBtn");
if (searchBtn) searchBtn.onclick = runSearch;
document.querySelectorAll("#categories button").forEach(btn => {
  btn.onclick = () => {
    cat = btn.dataset.cat || "All";
    document.querySelectorAll("#categories button").forEach(b =>
      b.classList.toggle("active", b === btn));
    render();
  };
});

async function checkAuth() {
  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    currentUser = user;
  } catch (e) { currentUser = null; }
  updateAccountButton();
}

function updateAccountButton() {
  const btn = document.querySelector("#accountBtn");
  if (!btn) return;
  btn.textContent = currentUser
    ? "👤 " + ((currentUser.email || "Account").split("@")[0] || "Account")
    : "👤 Account";
  btn.onclick = () => window.location.href = "account.html";
}

// Seller buttons: landing page first (terms confirmed with Tranzit.ug)
document.querySelectorAll("#sellerBtn, #sellerBtn2").forEach(b => {
  b.onclick = () => { window.location.href = "sell.html"; };
});

// Menu
const menuBtn = document.querySelector("#menuBtn");
const menuPanel = document.querySelector("#menuPanel");
if (menuBtn && menuPanel) {
  menuBtn.onclick = () => menuPanel.classList.toggle("open");
  menuPanel.querySelectorAll("a").forEach(link => {
    link.onclick = () => menuPanel.classList.remove("open");
  });
}

async function checkout() {
  if (!cart.length) {
    if (window.showToast) showToast("Your cart is empty.");
    else alert("Your cart is empty.");
    return;
  }
  saveCart();
  window.location.href = "checkout.html";
}

// Start
syncBadge();
loadProducts();
checkAuth();
if (sessionStorage.getItem("tranzitOpenCart") === "1") {
  sessionStorage.removeItem("tranzitOpenCart");
  showCart();
}
