const express = require("express");
const bodyParser = require("body-parser");
const Razorpay = require("razorpay");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

const DB_PATH = path.join(__dirname, "db.json");

// ─── DB HELPERS ───
function loadDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  } catch {
    return defaultDB();
  }
}

function saveDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function defaultDB() {
  return {
    razorpay: { key_id: "", key_secret: "", plan_id: "" },
    upi: { id: "", name: "Username Under Me" },
    bank: { name: "", account: "", ifsc: "", bankName: "" },
    merchant: { name: "Username Under Me", email: "" },
    settings: { siteName: "Username Under Me", tgSupport: "", welcomeMsg: "" },
    autopaySettings: { showAutopay: true, autopayDefault: false, maxAmount: 9999, description: "Username Under Me — future purchases" },
    usernames: [],
    users: []
  };
}

// ─── RAZORPAY FACTORY (reads fresh from DB each time = instant update) ───
function getRazorpay() {
  const db = loadDB();
  return new Razorpay({
    key_id: db.razorpay.key_id,
    key_secret: db.razorpay.key_secret
  });
}

// ─── PUBLIC CONFIG (key_id only — safe for frontend) ───
app.get("/public-config", (req, res) => {
  const db = loadDB();
  res.json({ key_id: db.razorpay.key_id, merchant: db.merchant, upi: db.upi });
});

// ─── ADMIN DATA ───
app.get("/admin-data", (req, res) => {
  res.json(loadDB());
});

// ─── CREATE ORDER (replaces old create-subscription for one-time payments) ───
app.post("/create-order", async (req, res) => {
  try {
    const { amount, username } = req.body;
    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: amount * 100, // paise
      currency: "INR",
      receipt: "order_" + Date.now(),
      notes: { username }
    });
    res.json(order);
  } catch (err) {
    console.error("Order error:", err);
    res.status(500).json({ error: err.message || "Order creation failed" });
  }
});

// ─── CREATE AUTOPAY SUBSCRIPTION ───
app.post("/create-autopay", async (req, res) => {
  try {
    const db = loadDB();
    const razorpay = getRazorpay();
    const sub = await razorpay.subscriptions.create({
      plan_id: db.razorpay.plan_id,
      customer_notify: 1,
      quantity: 1,
      total_count: 0, // 0 = until cancelled
      addons: [],
      notes: { purpose: "autopay_mandate" }
    });
    res.json(sub);
  } catch (err) {
    console.error("AutoPay error:", err);
    res.status(500).json({ error: err.message || "AutoPay setup failed" });
  }
});

// ─── SAVE USER (after successful payment) ───
app.post("/save-user", (req, res) => {
  const db = loadDB();
  if (!db.users) db.users = [];
  db.users.push(req.body);
  // Mark username as sold
  if (req.body.username && db.usernames) {
    const uname = req.body.username.replace("@", "");
    const idx = db.usernames.findIndex(u => u.username === uname);
    if (idx !== -1) db.usernames[idx].available = false;
  }
  saveDB(db);
  res.json({ success: true });
});

// ─── UPDATE RAZORPAY (INSTANT UPDATE) ───
app.post("/update-payment", (req, res) => {
  const db = loadDB();
  db.razorpay = { ...db.razorpay, ...req.body };
  saveDB(db);
  res.json({ success: true, message: "Razorpay keys updated instantly" });
});

// ─── UPDATE UPI ───
app.post("/update-upi", (req, res) => {
  const db = loadDB();
  db.upi = req.body;
  saveDB(db);
  res.json({ success: true });
});

// ─── UPDATE BANK ───
app.post("/update-bank", (req, res) => {
  const db = loadDB();
  db.bank = req.body;
  saveDB(db);
  res.json({ success: true });
});

// ─── UPDATE MERCHANT ───
app.post("/update-merchant", (req, res) => {
  const db = loadDB();
  db.merchant = req.body;
  saveDB(db);
  res.json({ success: true });
});

// ─── UPDATE SETTINGS ───
app.post("/update-settings", (req, res) => {
  const db = loadDB();
  db.settings = req.body;
  saveDB(db);
  res.json({ success: true });
});

// ─── UPDATE AUTOPAY SETTINGS ───
app.post("/update-autopay-settings", (req, res) => {
  const db = loadDB();
  db.autopaySettings = req.body;
  saveDB(db);
  res.json({ success: true });
});

// ─── ADD USERNAME ───
app.post("/add-username", (req, res) => {
  const db = loadDB();
  if (!db.usernames) db.usernames = [];
  db.usernames.push({ ...req.body, createdAt: new Date().toISOString() });
  saveDB(db);
  res.json({ success: true });
});

// ─── DELETE USERNAME ───
app.post("/delete-username", (req, res) => {
  const db = loadDB();
  db.usernames.splice(req.body.index, 1);
  saveDB(db);
  res.json({ success: true });
});

// ─── TOGGLE USERNAME AVAILABILITY ───
app.post("/toggle-username", (req, res) => {
  const db = loadDB();
  const u = db.usernames[req.body.index];
  if (u) u.available = !u.available;
  saveDB(db);
  res.json({ success: true });
});

// ─── RAZORPAY WEBHOOK ───
app.post("/webhook", (req, res) => {
  const event = req.body;
  console.log("Webhook received:", event.event);

  const db = loadDB();
  if (!db.webhookLog) db.webhookLog = [];
  db.webhookLog.push({ event: event.event, timestamp: new Date().toISOString() });
  if (db.webhookLog.length > 100) db.webhookLog = db.webhookLog.slice(-100);
  saveDB(db);

  res.sendStatus(200);
});

// ─── INIT DB IF MISSING ───
if (!fs.existsSync(DB_PATH)) {
  saveDB(defaultDB());
  console.log("📁 Created fresh db.json");
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Username Under Me server running on port ${PORT}`));
