// @ts-nocheck
/* SmartKhata standalone schema — same tables/columns as the live app.
   One spec list builds BOTH dialects:
   - MySQL (Hostinger database) when DB_HOST + DB_NAME + DB_USER are set
   - SQLite file fallback otherwise (Node 22+ built-in node:sqlite)
   The exported tables are whichever dialect the server will use. */
import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { datetime, double, int, mysqlTable, text as mysqlText, varchar } from "drizzle-orm/mysql-core";

// [property, column, kind, defaultValue?]
// kind: id | int | real | varchar:<len> | text | ts (created_at) | tsNull
export const TABLE_SPECS = {
  accounts: ["accounts", [
    ["id", "id", "id"], ["name", "name", "varchar:255"], ["email", "email", "varchar:255"],
    ["phone", "phone", "varchar:50"], ["passwordHash", "password_hash", "varchar:255"],
    ["salt", "salt", "varchar:255"], ["shopName", "shop_name", "varchar:255"],
    ["businessType", "business_type", "varchar:50"], ["businessDetail", "business_detail", "varchar:500", ""],
    ["purpose", "purpose", "varchar:500", ""], ["city", "city", "varchar:255", ""],
    ["businessAddress", "business_address", "varchar:500", ""], ["country", "country", "varchar:10", "PK"],
    ["language", "language", "varchar:20", "en"], ["currency", "currency", "varchar:10", "PKR"],
    ["taxRate", "tax_rate", "real", 0], ["taxNumber", "tax_number", "varchar:100", ""],
    ["bankName", "bank_name", "varchar:255", ""], ["iban", "iban", "varchar:100", ""],
    ["accountTitle", "account_title", "varchar:255", ""], ["showHijri", "show_hijri", "int", 0],
    ["geminiKey", "gemini_key", "varchar:500", ""], ["isOwner", "is_owner", "int", 0],
    ["easypaisa", "easypaisa", "varchar:100", ""],
    ["jazzcash", "jazzcash", "varchar:100", ""], ["bankDetails", "bank_details", "varchar:1000", ""],
    ["appearance", "appearance", "varchar:20", "system"], ["cardTheme", "card_theme", "varchar:50", "emerald-gold"],
    ["bigFont", "big_font", "int", 0], ["appPinHash", "app_pin_hash", "varchar:255", ""],
    ["appPinSalt", "app_pin_salt", "varchar:255", ""], ["appPinAttempts", "app_pin_attempts", "int", 0],
    ["appPinLockedUntil", "app_pin_locked_until", "int", 0], ["isDemo", "is_demo", "int", 0],
    ["isTest", "is_test", "int", 0], ["guideSeen", "guide_seen", "int", 0],
    ["googleSub", "google_sub", "varchar:255", ""], ["profileComplete", "profile_complete", "int", 1],
    ["createdAt", "created_at", "ts"],
  ]],
  sessions: ["sessions", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["token", "token", "varchar:255"],
    ["createdAt", "created_at", "ts"],
  ]],
  passwordResets: ["password_resets", [
    ["id", "id", "id"], ["accountId", "account_id", "int", 0],
    ["email", "email", "varchar:255"], ["codeHash", "code_hash", "varchar:255", ""],
    ["expiresAt", "expires_at", "ts"], ["attempts", "attempts", "int", 0],
    ["usedAt", "used_at", "tsNull"], ["createdAt", "created_at", "ts"],
  ]],
  pinResets: ["pin_resets", [
    ["id", "id", "id"], ["accountId", "account_id", "int", 0],
    ["email", "email", "varchar:255"], ["codeHash", "code_hash", "varchar:255", ""],
    ["expiresAt", "expires_at", "ts"], ["attempts", "attempts", "int", 0],
    ["usedAt", "used_at", "tsNull"], ["createdAt", "created_at", "ts"],
  ]],
  parties: ["parties", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["shopId", "shop_id", "int", 0],
    ["shareCode", "share_code", "varchar:100", ""], ["name", "name", "varchar:255"],
    ["phone", "phone", "varchar:50", ""], ["kind", "kind", "varchar:20"],
    ["address", "address", "varchar:500", ""], ["note", "note", "varchar:1000", ""],
    ["photoBlobKey", "photo_blob_key", "varchar:500", ""], ["clientId", "client_id", "varchar:100", ""], ["deletedAt", "deleted_at", "tsNull"],
    ["createdAt", "created_at", "ts"],
  ]],
  khataEntries: ["khata_entries", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["partyId", "party_id", "int"],
    ["direction", "direction", "varchar:20"], ["amount", "amount", "real"],
    ["detail", "detail", "varchar:1000", ""], ["clientId", "client_id", "varchar:100", ""], ["dueDate", "due_date", "varchar:20", ""],
    ["date", "date", "varchar:20"], ["deletedAt", "deleted_at", "tsNull"],
    ["createdAt", "created_at", "ts"],
  ]],
  invoices: ["invoices", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["shopId", "shop_id", "int", 0],
    ["number", "number", "int"], ["partyId", "party_id", "int", 0],
    ["customerName", "customer_name", "varchar:255"], ["customerPhone", "customer_phone", "varchar:50", ""],
    ["date", "date", "varchar:20"], ["theme", "theme", "varchar:50"],
    ["itemsJson", "items_json", "text"], ["subtotal", "subtotal", "real"],
    ["discount", "discount", "real", 0], ["taxPercent", "tax_percent", "real", 0],
    ["total", "total", "real"], ["paid", "paid", "real", 0], ["note", "note", "varchar:1000", ""], ["clientId", "client_id", "varchar:100", ""],
    ["deletedAt", "deleted_at", "tsNull"], ["createdAt", "created_at", "ts"],
  ]],
  shops: ["shops", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["name", "name", "varchar:255"],
    ["city", "city", "varchar:255", ""], ["createdAt", "created_at", "ts"],
  ]],
  stockItems: ["stock_items", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["shopId", "shop_id", "int", 0],
    ["name", "name", "varchar:255"], ["qty", "qty", "real", 0], ["unit", "unit", "varchar:100", "qty"],
    ["costPrice", "cost_price", "real", 0], ["salePrice", "sale_price", "real", 0],
    ["lowStockAt", "low_stock_at", "real", 5], ["barcode", "barcode", "varchar:255", ""],
    ["isFavorite", "is_favorite", "int", 0], ["clientId", "client_id", "varchar:100", ""], ["createdAt", "created_at", "ts"],
  ]],
  cashEntries: ["cash_entries", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["shopId", "shop_id", "int", 0],
    ["direction", "direction", "varchar:20"], ["amount", "amount", "real"],
    ["detail", "detail", "varchar:1000", ""],
    ["expenseCategory", "expense_category", "varchar:100", ""],
    ["expenseTitle", "expense_title", "varchar:255", ""], ["clientId", "client_id", "varchar:100", ""],
    ["date", "date", "varchar:20"],
    ["createdAt", "created_at", "ts"],
  ]],
  staffMembers: ["staff_members", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["shopId", "shop_id", "int", 0],
    ["name", "name", "varchar:255"], ["phone", "phone", "varchar:50", ""],
    ["role", "role", "varchar:255", ""], ["salary", "salary", "real", 0],
    ["createdAt", "created_at", "ts"],
  ]],
  staffRecords: ["staff_records", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["staffId", "staff_id", "int"],
    ["type", "type", "varchar:50"], ["status", "status", "varchar:100", ""],
    ["amount", "amount", "real", 0], ["note", "note", "varchar:1000", ""],
    ["date", "date", "varchar:20"], ["createdAt", "created_at", "ts"],
  ]],
  quotations: ["quotations", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["shopId", "shop_id", "int", 0],
    ["number", "number", "int"], ["customerName", "customer_name", "varchar:255"],
    ["customerPhone", "customer_phone", "varchar:50", ""], ["date", "date", "varchar:20"],
    ["theme", "theme", "varchar:50", "green"], ["itemsJson", "items_json", "text"],
    ["subtotal", "subtotal", "real"], ["discount", "discount", "real", 0],
    ["taxPercent", "tax_percent", "real", 0], ["total", "total", "real"],
    ["note", "note", "varchar:1000", ""], ["convertedInvoiceId", "converted_invoice_id", "int", 0],
    ["createdAt", "created_at", "ts"],
  ]],
  paymentRequests: ["payment_requests", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["shopId", "shop_id", "int", 0],
    ["partyId", "party_id", "int", 0], ["customerName", "customer_name", "varchar:255"],
    ["customerPhone", "customer_phone", "varchar:50", ""], ["amount", "amount", "real"],
    ["method", "method", "varchar:100", "Easypaisa"], ["note", "note", "varchar:1000", ""],
    ["status", "status", "varchar:50", "pending"], ["date", "date", "varchar:20"],
    ["createdAt", "created_at", "ts"],
  ]],
  staffAccess: ["staff_access", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["name", "name", "varchar:255"],
    ["pinHash", "pin_hash", "varchar:255"], ["salt", "salt", "varchar:255"],
    ["permissionsJson", "permissions_json", "varchar:2000", "{}"], ["createdAt", "created_at", "ts"],
  ]],
  customUnits: ["custom_units", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["name", "name", "varchar:255"],
    ["code", "code", "varchar:100"], ["createdAt", "created_at", "ts"],
  ]],
  appSettings: ["app_settings", [
    ["id", "id", "id"], ["settingKey", "setting_key", "varchar:255"],
    ["settingValue", "setting_value", "varchar:2000", ""],
  ]],
  aiUsage: ["ai_usage", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["day", "day", "varchar:20"],
    ["count", "count", "int", 0],
  ]],
  financeApplications: ["finance_applications", [
    ["id", "id", "id"], ["accountId", "account_id", "int"], ["kind", "kind", "varchar:50"],
    ["businessName", "business_name", "varchar:255", ""], ["amount", "amount", "real", 0],
    ["purpose", "purpose", "varchar:1000", ""], ["billType", "bill_type", "varchar:255", ""],
    ["status", "status", "varchar:50", "applied"], ["createdAt", "created_at", "ts"],
  ]],
};

function sqliteColumn([, name, kind, def]) {
  let col;
  if (kind === "id") return integer(name).primaryKey({ autoIncrement: true });
  if (kind === "int") col = integer(name);
  else if (kind === "real") col = real(name);
  else if (kind === "ts") return integer(name, { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date());
  else if (kind === "tsNull") return integer(name, { mode: "timestamp_ms" });
  else col = text(name);
  col = col.notNull();
  if (def !== undefined) col = col.default(def);
  return col;
}

function mysqlColumn([, name, kind, def]) {
  let col;
  if (kind === "id") return int(name).primaryKey().autoincrement();
  if (kind === "int") col = int(name);
  else if (kind === "real") col = double(name);
  else if (kind === "ts") return datetime(name, { fsp: 3 }).notNull().$defaultFn(() => new Date());
  else if (kind === "tsNull") return datetime(name, { fsp: 3 });
  else if (kind === "text") col = mysqlText(name);
  else col = varchar(name, { length: Number(kind.split(":")[1] || 255) });
  col = col.notNull();
  if (def !== undefined) col = col.default(def);
  return col;
}

function buildTables(tableFn, columnFn) {
  const out = {};
  for (const [key, [tableName, columns]] of Object.entries(TABLE_SPECS)) {
    const cols = {};
    for (const spec of columns) cols[spec[0]] = columnFn(spec);
    out[key] = tableFn(tableName, cols);
  }
  return out;
}

export const useMysql = Boolean(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER);
const tables = useMysql
  ? buildTables(mysqlTable, mysqlColumn)
  : buildTables(sqliteTable, sqliteColumn);

export const accounts = tables.accounts;
export const sessions = tables.sessions;
export const passwordResets = tables.passwordResets;
export const pinResets = tables.pinResets;
export const parties = tables.parties;
export const khataEntries = tables.khataEntries;
export const invoices = tables.invoices;
export const shops = tables.shops;
export const stockItems = tables.stockItems;
export const cashEntries = tables.cashEntries;
export const staffMembers = tables.staffMembers;
export const staffRecords = tables.staffRecords;
export const quotations = tables.quotations;
export const paymentRequests = tables.paymentRequests;
export const staffAccess = tables.staffAccess;
export const customUnits = tables.customUnits;
export const appSettings = tables.appSettings;
export const aiUsage = tables.aiUsage;
export const financeApplications = tables.financeApplications;
