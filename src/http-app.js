const path = require("path");
const express = require("express");

const {
  getWatches,
  createOrder,
  saveContactMessage,
} = require("./db");
const { sendContactEmail } = require("./mailer");
const {
  SHIPPING_OPTIONS,
  FREE_STANDARD_SHIPPING_THRESHOLD,
} = require("./pricing");

const CONTACT_UNAVAILABLE_MESSAGE =
  "Contact is temporarily unavailable. Please try again later.";

const publicPath = path.join(__dirname, "..", "public");
const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(publicPath));

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/api/watches", async (req, res, next) => {
  try {
    const watches = await getWatches({ allowFallback: true });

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

    let emailSent = false;
    let messageSaved = false;
    let emailError = null;
    let storageError = null;

    try {
      await sendContactEmail({
        name,
        email,
        phone,
        subject,
        message,
      });
      emailSent = true;
    } catch (error) {
      emailError = error;
    }

    try {
      await saveContactMessage({
        name,
        email,
        phone,
        subject,
        message,
      });
      messageSaved = true;
    } catch (error) {
      storageError = error;
    }

    if (emailSent && messageSaved) {
      res.json({ message: "Your message has been sent to the inbox." });
      return;
    }

    if (messageSaved) {
      res.json({
        message:
          "Your message was received. Email forwarding is not configured right now.",
      });
      return;
    }

    if (emailSent) {
      res.json({ message: "Your message has been sent to the inbox." });
      return;
    }

    if (emailError && storageError) {
      throw createPublicError(503, CONTACT_UNAVAILABLE_MESSAGE);
    }

    throw (
      emailError ||
      storageError ||
      createPublicError(503, CONTACT_UNAVAILABLE_MESSAGE)
    );
  } catch (error) {
    next(error);
  }
});

app.get("/", (req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

app.get("/contact", (req, res) => {
  res.sendFile(path.join(publicPath, "contact.html"));
});

app.use((error, req, res, next) => {
  const statusCode = error.statusCode || 500;
  const message =
    error.publicMessage ||
    (statusCode >= 500 ? "Something went wrong on the server." : error.message);

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({ message });
});

function normalizeText(value) {
  return String(value || "").trim();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function assert(condition, message) {
  if (!condition) {
    throw createPublicError(400, message);
  }
}

function createPublicError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.publicMessage = message;
  return error;
}

module.exports = app;
