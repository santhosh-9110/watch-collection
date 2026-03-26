require("dotenv").config({ quiet: true });

const { URL } = require("url");

function parseBoolean(value, fallback = false) {
  if (typeof value === "boolean") {
    return value;
  }

  if (value == null) {
    return fallback;
  }

  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(normalized)) {
    return true;
  }

  if (["false", "0", "no", "off"].includes(normalized)) {
    return false;
  }

  return fallback;
}

function parseDatabaseUrl(connectionString) {
  if (!connectionString) {
    return null;
  }

  try {
    return new URL(connectionString);
  } catch (error) {
    return null;
  }
}

function decodePart(value, fallback = "") {
  if (!value) {
    return fallback;
  }

  try {
    return decodeURIComponent(value);
  } catch (error) {
    return value;
  }
}

const databaseUrl = parseDatabaseUrl(
  process.env.MYSQL_PUBLIC_URL ||
    process.env.MYSQL_URL ||
    process.env.MYSQLURL ||
    process.env.DATABASE_URL
);

module.exports = {
  db: {
    host:
      process.env.DB_HOST ||
      process.env.MYSQLHOST ||
      databaseUrl?.hostname ||
      "localhost",
    user:
      process.env.DB_USER ||
      process.env.MYSQLUSER ||
      decodePart(databaseUrl?.username, "root") ||
      "root",
    password:
      process.env.DB_PASSWORD ||
      process.env.MYSQLPASSWORD ||
      process.env.MYSQL_ROOT_PASSWORD ||
      decodePart(databaseUrl?.password, ""),
    name:
      process.env.DB_NAME ||
      process.env.MYSQL_DATABASE ||
      process.env.MYSQLDATABASE ||
      databaseUrl?.pathname?.replace(/^\//, "") ||
      "railway",
    port:
      Number(
        process.env.DB_PORT ||
          process.env.MYSQL_PORT ||
          process.env.MYSQLPORT ||
          databaseUrl?.port
      ) ||
      3306,
    ssl: parseBoolean(process.env.DB_SSL ?? process.env.MYSQL_SSL, false),
  },
  email: {
    user: process.env.EMAIL_USER || "",
    pass: process.env.EMAIL_PASS || "",
  },
};
