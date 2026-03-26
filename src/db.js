const mysql = require("mysql2/promise");

const { db: dbConfig } = require("./config");
const { calculateOrderSummary } = require("./pricing");

const seedWatches = [
  {
    title: "Regal Chronograph",
    collection: "Aurum Series",
    badge: "Automatic",
    description:
      "Rose-gold detailing, sapphire glass, and a statement chronograph dial for polished evenings.",
    price: 12499,
    imageUrl:
      "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80",
    inventory: 10,
  },
  {
    title: "Midnight Orbit",
    collection: "Nocturne",
    badge: "Moonphase",
    description:
      "A deep navy face, luminous indices, and precise moonphase complication for modern collectors.",
    price: 18999,
    imageUrl:
      "https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=900&q=80",
    inventory: 8,
  },
  {
    title: "Summit Diver",
    collection: "Expedition",
    badge: "200M Water Resist",
    description:
      "Built for adventure with a ceramic bezel, rugged steel body, and reliable automatic movement.",
    price: 14999,
    imageUrl:
      "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=80",
    inventory: 12,
  },
  {
    title: "Velvet Skeleton",
    collection: "Atelier",
    badge: "Open Heart",
    description:
      "See the heartbeat of the movement through a layered skeleton dial and hand-stitched strap.",
    price: 22999,
    imageUrl:
      "https://images.unsplash.com/photo-1612817159949-195b6eb9e31a?auto=format&fit=crop&w=900&q=80",
    inventory: 7,
  },
  {
    title: "Silver Meridian",
    collection: "Signature",
    badge: "Quartz",
    description:
      "Minimalist silver styling with crisp Roman numerals for effortless daily elegance.",
    price: 8999,
    imageUrl:
      "https://images.unsplash.com/photo-1434056886845-dac89ffe9b56?auto=format&fit=crop&w=900&q=80",
    inventory: 15,
  },
  {
    title: "Carbon Pulse",
    collection: "Velocity",
    badge: "Sport Luxe",
    description:
      "Carbon-textured dial, tachymeter bezel, and bold red accents for a fast, modern look.",
    price: 16499,
    imageUrl:
      "https://images.unsplash.com/photo-1539874754764-5a96559165b0?auto=format&fit=crop&w=900&q=80",
    inventory: 9,
  },
  {
    title: "Emerald Linea",
    collection: "Prestige",
    badge: "Limited Edition",
    description:
      "An emerald sunburst dial paired with gold markers to create a refined collector's piece.",
    price: 27999,
    imageUrl:
      "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=900&q=80",
    inventory: 4,
  },
  {
    title: "Classic Reserve",
    collection: "Heritage",
    badge: "Power Reserve",
    description:
      "A timeless ivory dial with power reserve indicator and polished case for formal wear.",
    price: 19999,
    imageUrl:
      "https://images.unsplash.com/photo-1508057198894-247b23fe5ade?auto=format&fit=crop&w=900&q=80",
    inventory: 6,
  },
];

const pool = mysql.createPool({
  host: dbConfig.host,
  user: dbConfig.user,
  password: dbConfig.password,
  database: dbConfig.name,
  port: dbConfig.port,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  charset: "utf8mb4",
  ssl: dbConfig.ssl ? { rejectUnauthorized: false } : undefined,
});

let databaseInitPromise = null;
let fallbackCatalogWarningShown = false;

async function initDatabase() {
  if (!databaseInitPromise) {
    databaseInitPromise = initializeDatabase().catch((error) => {
      databaseInitPromise = null;
      throw error;
    });
  }

  return databaseInitPromise;
}

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS watches (
      id INT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(120) NOT NULL UNIQUE,
      collection_name VARCHAR(120) NOT NULL,
      badge VARCHAR(120) NOT NULL,
      description TEXT NOT NULL,
      price DECIMAL(10, 2) NOT NULL,
      image_url TEXT NOT NULL,
      inventory INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id INT PRIMARY KEY AUTO_INCREMENT,
      customer_name VARCHAR(120) NOT NULL,
      email VARCHAR(150) NOT NULL,
      phone VARCHAR(30) NOT NULL,
      address_line VARCHAR(255) NOT NULL,
      city VARCHAR(100) NOT NULL,
      state VARCHAR(100) NOT NULL,
      postal_code VARCHAR(20) NOT NULL,
      shipping_method VARCHAR(50) NOT NULL,
      subtotal DECIMAL(10, 2) NOT NULL,
      shipping_fee DECIMAL(10, 2) NOT NULL,
      total_amount DECIMAL(10, 2) NOT NULL,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INT PRIMARY KEY AUTO_INCREMENT,
      order_id INT NOT NULL,
      watch_id INT NOT NULL,
      title VARCHAR(120) NOT NULL,
      unit_price DECIMAL(10, 2) NOT NULL,
      quantity INT NOT NULL,
      line_total DECIMAL(10, 2) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (watch_id) REFERENCES watches(id)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(150) NOT NULL,
      phone VARCHAR(30),
      subject VARCHAR(180) NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const [existingRows] = await pool.query(
    "SELECT COUNT(*) AS count FROM watches"
  );

  if (existingRows[0].count === 0) {
    for (const watch of seedWatches) {
      await pool.query(
        `
          INSERT INTO watches (
            title,
            collection_name,
            badge,
            description,
            price,
            image_url,
            inventory
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
          watch.title,
          watch.collection,
          watch.badge,
          watch.description,
          watch.price,
          watch.imageUrl,
          watch.inventory,
        ]
      );
    }
  }
}

async function getWatches(options = {}) {
  const { allowFallback = false } = options;

  try {
    await initDatabase();

    const [rows] = await pool.query(`
      SELECT
        id,
        title,
        collection_name AS collectionName,
        badge,
        description,
        price,
        image_url AS imageUrl,
        inventory
      FROM watches
      ORDER BY price DESC, title ASC
    `);

    return rows;
  } catch (error) {
    if (allowFallback) {
      if (!fallbackCatalogWarningShown) {
        fallbackCatalogWarningShown = true;
        console.error(
          "Database unavailable. Serving the seeded watch catalog as a fallback.",
          error
        );
      }

      return seedWatches.map((watch, index) => ({
        id: index + 1,
        title: watch.title,
        collectionName: watch.collection,
        badge: watch.badge,
        description: watch.description,
        price: watch.price,
        imageUrl: watch.imageUrl,
        inventory: watch.inventory,
      }));
    }

    throw createStorageError(
      "The watch catalog is temporarily unavailable. Please try again later.",
      error
    );
  }
}

async function createOrder({ customer, items, shippingMethod }) {
  const name = normalizeText(customer?.name);
  const email = normalizeText(customer?.email);
  const phone = normalizeText(customer?.phone);
  const addressLine = normalizeText(customer?.addressLine);
  const city = normalizeText(customer?.city);
  const state = normalizeText(customer?.state);
  const postalCode = normalizeText(customer?.postalCode);
  const notes = normalizeText(customer?.notes);

  assert(name.length >= 2, "Please enter the buyer name.");
  assert(isValidEmail(email), "Please enter a valid buyer email.");
  assert(phone.length >= 7, "Please enter a valid phone number.");
  assert(addressLine.length >= 8, "Please enter a complete address.");
  assert(city.length >= 2, "Please enter the city.");
  assert(state.length >= 2, "Please enter the state.");
  assert(postalCode.length >= 4, "Please enter the postal code.");

  const watchIds = [...new Set((items || []).map((item) => Number(item.watchId)))];
  assert(watchIds.length > 0, "Please add at least one watch to the cart.");

  let connection = null;
  let transactionStarted = false;

  try {
    await initDatabase();

    const placeholders = watchIds.map(() => "?").join(", ");
    const [watchRows] = await pool.query(
      `
        SELECT id, title, price, inventory
        FROM watches
        WHERE id IN (${placeholders})
      `,
      watchIds
    );

    const catalogMap = new Map(watchRows.map((watch) => [watch.id, watch]));
    const summary = calculateOrderSummary(catalogMap, items, shippingMethod);

    summary.items.forEach((item) => {
      const watch = catalogMap.get(item.watchId);
      if (watch.inventory < item.quantity) {
        const error = new Error(
          `${watch.title} has only ${watch.inventory} piece(s) available.`
        );
        error.statusCode = 400;
        throw error;
      }
    });

    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [orderResult] = await connection.query(
      `
        INSERT INTO orders (
          customer_name,
          email,
          phone,
          address_line,
          city,
          state,
          postal_code,
          shipping_method,
          subtotal,
          shipping_fee,
          total_amount,
          notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        name,
        email,
        phone,
        addressLine,
        city,
        state,
        postalCode,
        summary.shippingMethod,
        summary.subtotal,
        summary.shippingFee,
        summary.total,
        notes || null,
      ]
    );

    for (const item of summary.items) {
      await connection.query(
        `
          INSERT INTO order_items (
            order_id,
            watch_id,
            title,
            unit_price,
            quantity,
            line_total
          ) VALUES (?, ?, ?, ?, ?, ?)
        `,
        [
          orderResult.insertId,
          item.watchId,
          item.title,
          item.unitPrice,
          item.quantity,
          item.lineTotal,
        ]
      );

      await connection.query(
        `
          UPDATE watches
          SET inventory = inventory - ?
          WHERE id = ?
        `,
        [item.quantity, item.watchId]
      );
    }

    await connection.commit();

    return {
      orderId: orderResult.insertId,
      summary,
    };
  } catch (error) {
    if (connection && transactionStarted) {
      await connection.rollback();
    }

    if (error.statusCode) {
      throw error;
    }

    throw createStorageError(
      "Orders are temporarily unavailable. Please try again later.",
      error
    );
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

async function saveContactMessage({ name, email, phone, subject, message }) {
  try {
    await initDatabase();

    await pool.query(
      `
        INSERT INTO contact_messages (
          name,
          email,
          phone,
          subject,
          message
        ) VALUES (?, ?, ?, ?, ?)
      `,
      [name, email, phone || null, subject, message]
    );
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }

    throw createStorageError(
      "Contact is temporarily unavailable. Please try again later.",
      error
    );
  }
}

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

function createStorageError(message, cause) {
  const error = new Error(message);
  error.statusCode = 503;
  error.publicMessage = message;
  error.cause = cause;
  return error;
}

module.exports = {
  initDatabase,
  getWatches,
  createOrder,
  saveContactMessage,
};
