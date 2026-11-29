require("dotenv").config();
const express = require("express");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const Database = require("better-sqlite3");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error("JWT_SECRET wajib diisi dengan minimal 32 karakter.");
  process.exit(1);
}
const dbFile = process.env.DB_FILE || "./data/vbrep.sqlite";
fs.mkdirSync(path.dirname(path.resolve(dbFile)), { recursive: true });
const db = new Database(dbFile);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game TEXT NOT NULL,
  title TEXT NOT NULL,
  price INTEGER NOT NULL CHECK(price > 0),
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  game TEXT NOT NULL,
  product_title TEXT NOT NULL,
  price INTEGER NOT NULL,
  player_id TEXT NOT NULL,
  server_id TEXT DEFAULT '',
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  payment_reference TEXT DEFAULT '',
  admin_note TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);
const count = db.prepare("SELECT COUNT(*) n FROM products").get().n;
if (!count) {
  const add = db.prepare("INSERT INTO products(game,title,price) VALUES(?,?,?)");
  const seed = db.transaction(() => {
    [
      ["Mobile Legends","86 Diamonds",20000],["Mobile Legends","172 Diamonds",39000],
      ["Mobile Legends","257 Diamonds",58000],["Free Fire","70 Diamonds",10000],
      ["Free Fire","140 Diamonds",19000],["Free Fire","355 Diamonds",47000],
      ["PUBG Mobile","60 UC",15000],["PUBG Mobile","325 UC",75000],
      ["Roblox","Robux  Robux pack (contoh)",25000]
    ].forEach(p => add.run(...p));
  });
  seed();
}
const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD || "";
if (adminEmail && adminPassword && !db.prepare("SELECT id FROM users WHERE email=?").get(adminEmail)) {
  const hash = bcrypt.hashSync(adminPassword, 12);
  db.prepare("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'admin')")
    .run(process.env.ADMIN_NAME || "Administrator", adminEmail, hash);
  console.log("Akun admin awal berhasil dibuat.");
}

app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: true, legacyHeaders: false });
const orderLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

function makeToken(user) {
  return jwt.sign({ id: user.id, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: "7d" });
}
function setAuthCookie(res, user) {
  res.cookie("vbrep_session", makeToken(user), {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", maxAge: 7 * 24 * 60 * 60 * 1000, path: "/"
  });
}
function auth(req, res, next) {
  try {
    const token = req.cookies.vbrep_session;
    if (!token) return res.status(401).json({ error: "Silakan login terlebih dahulu." });
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch { return res.status(401).json({ error: "Sesi berakhir. Silakan login kembali." }); }
}
function admin(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Akses admin diperlukan." });
  next();
}
function clean(value, max=100) {
  return String(value ?? "").trim().slice(0, max);
}
function invoice() {
  return "VB" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2,6).toUpperCase();
}
const paymentMethods = ["DANA","QRIS","BANK_TRANSFER"];

app.get("/api/health", (req,res) => res.json({ok:true}));
app.get("/api/config", (req,res) => res.json({
  storeName: process.env.STORE_NAME || "VBREP-TOPUP",
  payments: paymentMethods,
  danaNumber: process.env.DANA_NUMBER || "Hubungi admin",
  danaName: process.env.DANA_NAME || "",
  bankName: process.env.BANK_NAME || "Hubungi admin",
  bankAccount: process.env.BANK_ACCOUNT || "Hubungi admin",
  bankAccountName: process.env.BANK_ACCOUNT_NAME || "",
  qrisImageUrl: process.env.QRIS_IMAGE_URL || "",
  whatsapp: process.env.WHATSAPP_NUMBER || ""
}));
app.post("/api/register", authLimiter, async (req,res) => {
  const name = clean(req.body.name,80);
  const email = clean(req.body.email,120).toLowerCase();
  const password = String(req.body.password || "");
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8)
    return res.status(400).json({error:"Nama, email valid, dan password minimal 8 karakter diperlukan."});
  try {
    const hash = await bcrypt.hash(password,12);
    const result = db.prepare("INSERT INTO users(name,email,password_hash) VALUES(?,?,?)").run(name,email,hash);
    const user = db.prepare("SELECT id,name,email,role FROM users WHERE id=?").get(result.lastInsertRowid);
    setAuthCookie(res,user); res.status(201).json({user});
  } catch { res.status(409).json({error:"Email sudah terdaftar."}); }
});
app.post("/api/login", authLimiter, async (req,res) => {
  const email = clean(req.body.email,120).toLowerCase();
  const password = String(req.body.password || "");
  const row = db.prepare("SELECT * FROM users WHERE email=?").get(email);
  if (!row || !(await bcrypt.compare(password,row.password_hash)))
    return res.status(401).json({error:"Email atau password salah."});
  setAuthCookie(res,row);
  res.json({user:{id:row.id,name:row.name,email:row.email,role:row.role}});
});
app.post("/api/logout",(req,res)=>{res.clearCookie("vbrep_session",{path:"/"});res.json({ok:true});});
app.get("/api/me",auth,(req,res)=>{
  const user=db.prepare("SELECT id,name,email,role FROM users WHERE id=?").get(req.user.id);
  if(!user) return res.status(401).json({error:"Akun tidak ditemukan."});
  res.json({user});
});
app.get("/api/products",(req,res)=>{
  res.json(db.prepare("SELECT id,game,title,price FROM products WHERE active=1 ORDER BY game,price").all());
});
app.post("/api/orders",auth,orderLimiter,(req,res)=>{
  const productId=Number(req.body.productId);
  const playerId=clean(req.body.playerId,60);
  const serverId=clean(req.body.serverId,40);
  const payment=clean(req.body.paymentMethod,30);
  if(!Number.isInteger(productId)||!playerId||!paymentMethods.includes(payment))
    return res.status(400).json({error:"Lengkapi produk, Player ID, dan metode pembayaran."});
  const p=db.prepare("SELECT * FROM products WHERE id=? AND active=1").get(productId);
  if(!p) return res.status(404).json({error:"Produk tidak tersedia."});
  const inv=invoice();
  const result=db.prepare(`INSERT INTO orders(invoice,user_id,product_id,game,product_title,price,player_id,server_id,payment_method)
    VALUES(?,?,?,?,?,?,?,?,?)`).run(inv,req.user.id,p.id,p.game,p.title,p.price,playerId,serverId,payment);
  res.status(201).json({order:{id:result.lastInsertRowid,invoice:inv,game:p.game,productTitle:p.title,price:p.price,paymentMethod:payment,status:"PENDING"}});
});
app.get("/api/orders",auth,(req,res)=>{
  const rows=db.prepare(`SELECT id,invoice,game,product_title AS productTitle,price,player_id AS playerId,
    server_id AS serverId,payment_method AS paymentMethod,status,payment_reference AS paymentReference,
    admin_note AS adminNote,created_at AS createdAt FROM orders WHERE user_id=? ORDER BY id DESC`).all(req.user.id);
  res.json(rows);
});
app.get("/api/admin/summary",auth,admin,(req,res)=>{
  res.json({
    orders:db.prepare("SELECT COUNT(*) n FROM orders").get().n,
    pending:db.prepare("SELECT COUNT(*) n FROM orders WHERE status='PENDING'").get().n,
    paid:db.prepare("SELECT COUNT(*) n FROM orders WHERE status IN ('PAID','PROCESSING','COMPLETED')").get().n,
    revenue:db.prepare("SELECT COALESCE(SUM(price),0) n FROM orders WHERE status IN ('PAID','PROCESSING','COMPLETED')").get().n,
    customers:db.prepare("SELECT COUNT(*) n FROM users WHERE role='customer'").get().n
  });
});
app.get("/api/admin/orders",auth,admin,(req,res)=>{
  res.json(db.prepare(`SELECT o.id,o.invoice,o.game,o.product_title AS productTitle,o.price,o.player_id AS playerId,
    o.server_id AS serverId,o.payment_method AS paymentMethod,o.status,o.payment_reference AS paymentReference,
    o.admin_note AS adminNote,o.created_at AS createdAt,u.name AS customerName,u.email AS customerEmail
    FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.id DESC LIMIT 300`).all());
});
app.patch("/api/admin/orders/:id",auth,admin,(req,res)=>{
  const status=clean(req.body.status,20);
  const reference=clean(req.body.paymentReference,100);
  const note=clean(req.body.adminNote,250);
  const allowed=["PENDING","PAID","PROCESSING","COMPLETED","CANCELLED"];
  if(!allowed.includes(status)) return res.status(400).json({error:"Status tidak valid."});
  const result=db.prepare("UPDATE orders SET status=?,payment_reference=?,admin_note=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
    .run(status,reference,note,Number(req.params.id));
  if(!result.changes) return res.status(404).json({error:"Pesanan tidak ditemukan."});
  res.json({ok:true});
});
app.post("/api/admin/products",auth,admin,(req,res)=>{
  const game=clean(req.body.game,60), title=clean(req.body.title,80), price=Number(req.body.price);
  if(!game||!title||!Number.isInteger(price)||price<1000||price>100000000)
    return res.status(400).json({error:"Data produk tidak valid. Harga minimal Rp1.000."});
  const result=db.prepare("INSERT INTO products(game,title,price) VALUES(?,?,?)").run(game,title,price);
  res.status(201).json({id:result.lastInsertRowid});
});
app.delete("/api/admin/products/:id",auth,admin,(req,res)=>{
  const result=db.prepare("UPDATE products SET active=0 WHERE id=?").run(Number(req.params.id));
  if(!result.changes) return res.status(404).json({error:"Produk tidak ditemukan."});
  res.json({ok:true});
});
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log(`VBREP-TOPUP berjalan di port ${PORT}`));
