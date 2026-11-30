// Nomor WhatsApp admin: format internasional tanpa tanda +.
const ADMIN_WHATSAPP = "6285165555383";

const products = [
  {name:"Mobile Legends",publisher:"MOONTON",category:"Game",short:"MOBILE LEGENDS",symbol:"ML",colors:["#51217b","#b744c6"]},
  {name:"Free Fire",publisher:"GARENA",category:"Game",short:"FREE FIRE",symbol:"FF",colors:["#8d3c17","#e7a72c"]},
  {name:"Honor of Kings",publisher:"LEVEL INFINITE",category:"Game",short:"HONOR OF KINGS",symbol:"HOK",colors:["#673b21","#d7a65b"]},
  {name:"PUBG Mobile",publisher:"LEVEL INFINITE",category:"Game",short:"PUBG MOBILE",symbol:"PUBG",colors:["#4a3424","#c38b3e"]},
  {name:"Valorant",publisher:"RIOT GAMES",category:"Game",short:"VALORANT",symbol:"V",colors:["#4b162c","#e04a66"]},
  {name:"Magic Chess",publisher:"MOONTON",category:"Game",short:"MAGIC CHESS",symbol:"MC",colors:["#2e3972","#8d8ce0"]},
  {name:"Delta Force",publisher:"GARENA",category:"Game",short:"DELTA FORCE",symbol:"DF",colors:["#344b43","#92a58a"]},
  {name:"Roblox",publisher:"ROBLOX",category:"Game",short:"ROBLOX",symbol:"R",colors:["#26384e","#738da9"]},
  {name:"Robux",publisher:"ROBLOX",category:"Voucher",short:"ROBUX",symbol:"R$",colors:["#126b52","#42c997"]},
  {name:"Google Play",publisher:"GOOGLE PLAY",category:"Voucher",short:"GOOGLE PLAY",symbol:"▶",colors:["#164b65","#3b9b89"]},
  {name:"Gift Card",publisher:"DIGITAL VOUCHER",category:"Voucher",short:"GIFT CARD",symbol:"GC",colors:["#5a245f","#c65eae"]}
];

const grid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");
const emptyState = document.getElementById("emptyState");

let activeFilter = "Semua";
let selectedProduct = null;

function renderProducts() {
  const q = searchInput.value.trim().toLowerCase();

  const visible = products.filter(product =>
    (activeFilter === "Semua" || product.category === activeFilter) &&
    (product.name.toLowerCase().includes(q) ||
     product.publisher.toLowerCase().includes(q))
  );

  grid.innerHTML = visible.map(product => {
    const index = products.indexOf(product);

    return `
      <article class="product-card">
        <div class="product-art"
          style="background:linear-gradient(145deg,${product.colors[0]},${product.colors[1]})">
          <span>${product.short}</span>
        </div>
        <div class="product-info">
          <small>${product.publisher}</small>
          <h3>${product.name}</h3>
          <button type="button" data-product="${index}">Pilih produk</button>
        </div>
      </article>
    `;
  }).join("");

  emptyState.hidden = visible.length !== 0;
}

// Membuka formulir saat produk dipilih.
grid.addEventListener("click", event => {
  const button = event.target.closest("[data-product]");
  if (!button) return;

  selectedProduct = products[Number(button.dataset.product)];

  document.getElementById("dialogTitle").textContent = selectedProduct.name;
  document.getElementById("dialogDescription").textContent =
    "Isi detail pesanan. Jangan pernah berikan password atau kode OTP.";

  document.getElementById("orderDialog").showModal();
});

// Pencarian produk.
searchInput.addEventListener("input", renderProducts);

// Filter kategori.
document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;

    document.querySelectorAll(".filter").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    renderProducts();
  });
});

// Mengirim detail pesanan ke WhatsApp admin.
document.getElementById("orderForm").addEventListener("submit", event => {
  event.preventDefault();
  if (!selectedProduct) return;

  const fields = {
    nama: document.getElementById("customerName").value.trim(),
    id: document.getElementById("playerId").value.trim(),
    pilihan: document.getElementById("productChoice").value.trim(),
    catatan: document.getElementById("notes").value.trim()
  };

  if (!/^\d{9,15}$/.test(ADMIN_WHATSAPP)) {
    alert("Nomor WhatsApp admin belum diatur dengan benar di script.js.");
    return;
  }

  const message = [
    "Halo admin, saya ingin bertanya tentang pesanan.",
    `Produk: ${selectedProduct.name}`,
    `Nama: ${fields.nama}`,
    `ID/detail: ${fields.id}`,
    `Pilihan/nominal: ${fields.pilihan}`,
    `Catatan: ${fields.catatan || "-"}`
  ].join("\n");

  const whatsappUrl =
    `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(message)}`;

  window.open(whatsappUrl, "_blank", "noopener");
  document.getElementById("orderDialog").close();
});

// Menu navigasi.
document.getElementById("menuBtn").addEventListener("click", () => {
  document.getElementById("navPanel").classList.toggle("open");
});

// Tombol pencarian di bagian atas.
document.getElementById("searchBtn").addEventListener("click", () => {
  searchInput.focus();
  document.getElementById("games").scrollIntoView({behavior:"smooth"});
});

// Tombol bantuan.
document.getElementById("helpLink").addEventListener("click", event => {
  if (!/^\d{9,15}$/.test(ADMIN_WHATSAPP)) {
    event.preventDefault();
    alert("Nomor WhatsApp admin belum diatur dengan benar.");
    return;
  }

  event.currentTarget.href = `https://wa.me/${ADMIN_WHATSAPP}`;
});

// Tahun otomatis di footer.
document.getElementById("year").textContent = new Date().getFullYear();

// Tampilkan seluruh produk saat halaman dibuka.
renderProducts();
