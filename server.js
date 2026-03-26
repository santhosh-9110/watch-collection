const dotenv = require("dotenv");
const path = require("path");
const express = require("express");

dotenv.config({ quiet: true });

const {
  initDatabase,
  getWatches,
  createOrder,
  saveContactMessage,
} = require("./src/db");
const { sendContactEmail } = require("./src/mailer");
const {
  SHIPPING_OPTIONS,
  FREE_STANDARD_SHIPPING_THRESHOLD,
} = require("./src/pricing");

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/api/watches", async (req, res, next) => {
  try {
    const watches = await getWatches();
    res.json({
      watches,
      shippingOptions: Object.values(SHIPPING_OPTIONS),
      freeShippingThreshold: FREE_STANDARD_SHIPPING_THRESHOLD,
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/orders", async (req, res, next) => {
  try {
    const { customer, items, shippingMethod } = req.body || {};

    const result = await createOrder({
      customer,
      items,
      shippingMethod,
    });

    res.status(201).json({
      message: "Order placed successfully.",
      orderId: result.orderId,
      summary: result.summary,
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/contact", async (req, res, next) => {
  try {
    const name = normalizeText(req.body?.name);
    const email = normalizeText(req.body?.email);
    const phone = normalizeText(req.body?.phone);
    const subject = normalizeText(req.body?.subject);
    const message = normalizeText(req.body?.message);

    assert(name.length >= 2, "Please enter your name.");
    assert(isValidEmail(email), "Please enter a valid email address.");
    assert(subject.length >= 3, "Please enter a subject.");
    assert(message.length >= 10, "Please enter a longer message.");

    await sendContactEmail({
      name,
      email,
      phone,
      subject,
      message,
    });

    await saveContactMessage({
      name,
      email,
      phone,
      subject,
      message,
    });

    res.json({ message: "Your message has been sent to the inbox." });
  } catch (error) {
    next(error);
  }
});

app.get("/contact", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "contact.html"));
});

app.use((error, req, res, next) => {
  const statusCode = error.statusCode || 500;
  const message =
    statusCode >= 500 ? "Something went wrong on the server." : error.message;

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({ message });
});

async function start() {
  try {
    await initDatabase();
    app.listen(PORT, () => {
      console.log(
        `Santhosh's Watch Collection is running on http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error("Failed to start the application:", error);
    process.exit(1);
  }
}

start();

function normalizeText(value) {
  return String(value || "").trim();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function assert(condition, message) {
  if (!condition) {
    const error = new Error(message);
    error.statusCode = 400;
    throw error;
  }
}
