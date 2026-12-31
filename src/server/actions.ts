import { defineAction, z, type ActionsModule, type Ctx } from "./shim";
import { and, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const businessType = z.enum([
  "shopkeeper",
  "wholesaler",
  "trader",
  "manufacturer",
  "other",
]);
const theme = z.enum(["classic", "green", "royal", "minimal", "sunset", "teal", "rose", "gold"]);
// Built-in units (stock + invoice + quotation). Existing values are kept
// so old data stays valid; the rest match the owner's unit list. Custom
// units created by the user are stored on items as "Name (code)".
const BUILTIN_UNITS = [
  { value: "qty", name: "Quantity", code: "qty" },
  { value: "piece", name: "Pieces", code: "pcs" },
  { value: "bag", name: "Bags", code: "bags" },
  { value: "bundle", name: "Bundle", code: "bdl" },
  { value: "kg", name: "Kilogram", code: "kg" },
  { value: "gram", name: "Gram", code: "gm" },
  { value: "milligram", name: "Milligram", code: "mg" },
  { value: "liter", name: "Litre", code: "ltr" },
  { value: "ml", name: "Milliliter", code: "ml" },
  { value: "meter", name: "Meter", code: "m" },
  { value: "tola", name: "Tola", code: "tola" },
  { value: "feet", name: "Foot", code: "ft" },
  { value: "sqft", name: "Sq. Feet", code: "sqft" },
  { value: "box", name: "Box", code: "box" },
  { value: "packet", name: "Packet", code: "pkt" },
  { value: "carton", name: "Carton", code: "ctn" },
  { value: "dozen", name: "Dozen", code: "dzn" },
  { value: "rim", name: "Rim", code: "rim" },
  { value: "bottles", name: "Bottles", code: "btl" },
  { value: "pound", name: "Pound", code: "lbs" },
  { value: "roll", name: "Roll", code: "roll" },
  { value: "gallon", name: "Gallon", code: "gln" },
  { value: "quarter", name: "Quarter", code: "qtr" },
  { value: "can", name: "Can", code: "can" },
  { value: "than", name: "Than", code: "than" },
  { value: "mann", name: "Mann", code: "mann" },
  { value: "ton", name: "Ton", code: "ton" },
  { value: "crate", name: "Crate", code: "crt" },
  { value: "yards", name: "Yards", code: "yd" },
  { value: "hours", name: "Hours", code: "hrs" },
  { value: "quintal", name: "Quintal", code: "qtl" },
] as const;
const unit = z.string().trim().min(1).max(60);
const customUnitValue = (name: string, code: string) => `${name} (${code})`;

// An item's unit must be a built-in unit or one of this account's own
// custom units — never another account's.
async function assertValidUnits(ctx: Ctx, accountId: number, units: string[]): Promise<void> {
  const allowed = new Set<string>(BUILTIN_UNITS.map((u) => u.value));
  if (units.some((u) => !allowed.has(u))) {
    const db = ctx.db<typeof schema>();
    const rows = await db.select().from(schema.customUnits).where(eq(schema.customUnits.accountId, accountId));
    for (const r of rows) allowed.add(customUnitValue(r.name, r.code));
  }
  for (const u of units) {
    if (!allowed.has(u)) throw new Error("Unknown unit. Please pick a unit from the list.");
  }
}

const languageEnum = z.enum(["en","roman-ur","ur","ar","hi","bn","pa","ps","sd","fa","tr","ms","id","fr","es","pt","zh","ru","de"]);
// 20 Business Card design themes (client colours/layouts in CARD_THEMES).
const cardThemeEnum = z.enum([
  "emerald-gold", "royal-blue", "sunset-orange", "rose-pink", "teal",
  "classic-white", "black-gold", "purple", "red", "green-gradient",
  "dark-navy", "maroon", "turquoise", "brown-leather", "silver-grey",
  "yellow", "indigo", "peach", "mint", "charcoal",
]);
const countryEnum = z.enum(["PK","AE","SA","QA","KW","OM","BH","IN","BD","AF","TR","MY","ID"]);
// Country defaults applied at signup (user can change currency / VAT later).
const COUNTRY_DEFAULTS: Record<string, { currency: string; taxRate: number; name: string }> = {
  PK: { currency: "PKR", taxRate: 0, name: "Pakistan" },
  AE: { currency: "AED", taxRate: 5, name: "United Arab Emirates (Dubai)" },
  SA: { currency: "SAR", taxRate: 15, name: "Saudi Arabia" },
  QA: { currency: "QAR", taxRate: 0, name: "Qatar" },
  KW: { currency: "KWD", taxRate: 0, name: "Kuwait" },
  OM: { currency: "OMR", taxRate: 5, name: "Oman" },
  BH: { currency: "BHD", taxRate: 10, name: "Bahrain" },
  IN: { currency: "INR", taxRate: 0, name: "India" },
  BD: { currency: "BDT", taxRate: 0, name: "Bangladesh" },
  AF: { currency: "AFN", taxRate: 0, name: "Afghanistan" },
  TR: { currency: "TRY", taxRate: 0, name: "Türkiye" },
  MY: { currency: "MYR", taxRate: 0, name: "Malaysia" },
  ID: { currency: "IDR", taxRate: 0, name: "Indonesia" },
};
const LANG_NAMES: Record<string,string> = {en:"English","roman-ur":"Roman Urdu (Urdu in Latin script)",ur:"Urdu script",ar:"Arabic",hi:"Hindi",bn:"Bengali",pa:"Punjabi",ps:"Pashto",sd:"Sindhi",fa:"Persian (Farsi)",tr:"Turkish",ms:"Malay",id:"Indonesian",fr:"French",es:"Spanish",pt:"Portuguese",zh:"Chinese",ru:"Russian",de:"German"};

export class GeminiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"];
async function geminiGenerate(key: string, prompt: string, image?: {dataBase64:string;mimeType:string}, timeoutMs = 30000): Promise<string> {
  const parts: unknown[] = [{ text: prompt }];
  if (image) parts.push({ inline_data: { mime_type: image.mimeType, data: image.dataBase64 } });
  let lastError: Error = new Error("Gemini request failed");
  for (const model of GEMINI_MODELS) {
    let res: Response;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts }] }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (e) {
      throw new GeminiError(0, e instanceof Error && e.name === "TimeoutError" ? "Gemini timed out" : "Gemini could not be reached");
    }
    if (res.ok) {
      const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = data.candidates?.[0]?.content?.parts?.map((x) => x.text ?? "").join("") ?? "";
      if (!text.trim()) throw new GeminiError(200, "Gemini returned no text");
      return text.trim();
    }
    // Read Google's reason (never the key) so quota / invalid-key /
    // model problems can be told apart and shown plainly.
    let detail = "";
    try {
      const body = (await res.json()) as { error?: { message?: string; status?: string } };
      detail = body.error?.status || body.error?.message || "";
    } catch { /* ignore */ }
    lastError = new GeminiError(res.status, `Gemini request failed (${res.status})${detail ? `: ${detail}` : ""}`);
    // Only a missing/renamed model is worth trying the next model for.
    if (res.status !== 404) throw lastError;
  }
  throw lastError;
}
/* Plain-language reason Gemini could not answer, for the owner. */
function geminiProblemNote(e: unknown, language: string): string {
  const status = e instanceof GeminiError ? e.status : 0;
  const roman = language === "roman-ur";
  if (status === 400 || status === 401 || status === 403) {
    return roman
      ? "Note: Gemini key sahi nahi lag rahi — owner Profile > Owner: Gemini API Key mein nayi sahi key paste karein. Tab tak basic jawab mil raha hai."
      : "Note: the Gemini key does not look valid — the owner should paste a fresh correct key in Profile > Owner: Gemini API Key. Basic answers meanwhile.";
  }
  if (status === 429) {
    return roman
      ? "Note: Gemini ki free limit abhi poori hai, thodi der baad dobara try karein. Tab tak basic jawab mil raha hai."
      : "Note: Gemini's free quota is used up right now; try again later. Basic answers meanwhile.";
  }
  return roman
    ? "Note: Gemini abhi jawab nahi de saka, is liye basic jawab diya hai."
    : "Note: Gemini could not answer right now, so here is a basic answer.";
}
function extractJson(text: string): unknown {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{"); const end = cleaned.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("No JSON in AI response");
  return JSON.parse(cleaned.slice(start, end + 1));
}

const accountShape = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  shopName: z.string(),
  businessType,
  businessDetail: z.string(),
  purpose: z.string(),
  city: z.string(),
  businessAddress: z.string(),
  country: countryEnum,
  language: languageEnum,
  currency: z.string(),
  taxRate: z.number(),
  taxNumber: z.string(),
  bankName: z.string(),
  iban: z.string(),
  accountTitle: z.string(),
  showHijri: z.boolean(),
  // True when the app-level Gemini key is saved (status
  // only — the key itself is never returned to any client).
  hasGeminiKey: z.boolean(),
  isOwner: z.boolean(),
  easypaisa: z.string(),
  jazzcash: z.string(),
  bankDetails: z.string(),
  appearance: z.enum(["system", "light", "dark"]),
  cardTheme: cardThemeEnum,
  bigFont: z.boolean(),
  hasAppPin: z.boolean(),
  isDemo: z.boolean(),
  isTest: z.boolean(),
  // Legacy flag: Google signup is direct now (no blocking step), so
  // new accounts are complete immediately; shop name / mobile are
  // optional and can be added later in Profile.
  profileComplete: z.boolean(),
  googleLinked: z.boolean(),
  guideSeen: z.boolean(),
});

const invoiceItem = z.object({
  name: z.string().trim().min(1).max(120),
  qty: z.number().positive().max(1_000_000),
  unit,
  rate: z.number().min(0).max(100_000_000),
});

const invoiceShape = z.object({
  id: z.number(),
  shopId: z.number(),
  number: z.number(),
  partyId: z.number(),
  customerName: z.string(),
  customerPhone: z.string(),
  date: z.string(),
  theme,
  items: z.array(invoiceItem),
  subtotal: z.number(),
  discount: z.number(),
  taxPercent: z.number(),
  total: z.number(),
  paid: z.number(),
  note: z.string(),
});

type AccountRow = typeof schema.accounts.$inferSelect;

function publicAccount(a: AccountRow, ownerKeySaved: boolean): z.infer<typeof accountShape> {
  return {
    id: a.id,
    name: a.name,
    email: a.email,
    phone: a.phone,
    shopName: a.shopName,
    businessType: a.businessType,
    businessDetail: a.businessDetail,
    purpose: a.purpose,
    city: a.city,
    businessAddress: a.businessAddress ?? "",
    country: (countryEnum.safeParse(a.country).success ? a.country : "PK") as z.infer<typeof countryEnum>,
    language: (languageEnum.safeParse(a.language).success ? a.language : "en") as z.infer<typeof languageEnum>,
    currency: a.currency || "PKR",
    taxRate: a.taxRate ?? 0,
    taxNumber: a.taxNumber ?? "",
    bankName: a.bankName ?? "",
    iban: a.iban ?? "",
    accountTitle: a.accountTitle ?? "",
    showHijri: Boolean(a.showHijri),
    hasGeminiKey: ownerKeySaved,
    isOwner: Boolean(a.isOwner),
    easypaisa: a.easypaisa,
    jazzcash: a.jazzcash,
    bankDetails: a.bankDetails,
    appearance: a.appearance ?? "system",
    cardTheme: (cardThemeEnum.safeParse(a.cardTheme).success ? a.cardTheme : "emerald-gold") as z.infer<typeof cardThemeEnum>,
    bigFont: Boolean(a.bigFont),
    hasAppPin: Boolean(a.appPinHash),
    isDemo: Boolean(a.isDemo),
    isTest: Boolean(a.isTest),
    profileComplete: a.profileComplete === undefined || a.profileComplete === null ? true : Boolean(a.profileComplete),
    googleLinked: Boolean(a.googleSub),
    guideSeen: Boolean(a.guideSeen),
  };
}

// The single APP-level Gemini key (server-side only, never returned).
// Stored in app_settings — not tied to any user account; "" when the
// owner has not saved one yet.
const GEMINI_SETTING_KEY = "gemini_api_key";
async function appGeminiKey(ctx: Ctx): Promise<string> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.appSettings)
    .where(eq(schema.appSettings.settingKey, GEMINI_SETTING_KEY)).limit(1);
  return rows[0]?.settingValue || process.env.GEMINI_API_KEY || "";
}

/* Google sign-in. The owner's Google Cloud OAuth Client ID
   (public identifier, not a secret) is APP-level config: the owner
   saves it himself in Profile > Owner: Google Login, or sets the
   GOOGLE_CLIENT_ID environment variable on his hosting. It is never
   hardcoded. Without it the login screen shows a setup note and
   email/password keeps working. */
const GOOGLE_CLIENT_SETTING_KEY = "google_client_id";
async function appGoogleClientId(ctx: Ctx): Promise<string> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.appSettings)
    .where(eq(schema.appSettings.settingKey, GOOGLE_CLIENT_SETTING_KEY)).limit(1);
  return (rows[0]?.settingValue ?? "").trim() || (process.env.GOOGLE_CLIENT_ID || "").trim();
}

// Verify a Google ID token server-side with Google's tokeninfo
// endpoint (checks signature + expiry), then enforce audience,
// issuer and verified email ourselves. Never trust client claims.
async function verifyGoogleIdToken(credential: string, clientId: string): Promise<{ sub: string; email: string; name: string }> {
  let data: Record<string, unknown>;
  try {
    const res = await fetch("https://oauth2.googleapis.com/tokeninfo", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id_token: credential }).toString(),
    });
    if (!res.ok) throw new Error("bad token");
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new Error("Google login could not be verified. Please try again.");
  }
  const aud = String(data.aud ?? "");
  const iss = String(data.iss ?? "");
  const email = String(data.email ?? "").trim().toLowerCase();
  const sub = String(data.sub ?? "");
  const emailVerified = data.email_verified === true || data.email_verified === "true";
  const exp = Number(data.exp ?? 0);
  if (aud !== clientId || !(iss === "accounts.google.com" || iss === "https://accounts.google.com")
      || !sub || !email || !emailVerified || !(exp * 1000 > Date.now())) {
    throw new Error("Google login could not be verified. Please try again.");
  }
  const name = String(data.name ?? "").trim() || email.split("@")[0] || "SmartKhata User";
  return { sub, email, name: name.slice(0, 80) };
}

/* SmartKhata is totally free for everyone forever: no registration
   fee, no monthly subscription, no plans and no feature gates. Legacy
   plan/counter columns stay in the database unused so existing
   accounts and data are preserved untouched. */

// Obvious internal/test signups are flagged at creation so the first
// real account (not a test signup) becomes the app owner.
function isTestSignup(args: {
  name: string; email: string; shopName: string;
  businessDetail: string; purpose: string;
}): boolean {
  const email = args.email.trim().toLowerCase();
  const [local = "", domain = ""] = email.split("@");
  if (/^(test|demo)([.+_-].*)?$/.test(local)) return true;
  if (domain.split(".").some((part) => ["test", "demo", "example"].includes(part))) return true;
  const hasTestWord = (value: string) =>
    /(^|[\s-])(test|demo)(?=$|[\s-])/.test(value.trim().toLowerCase());
  const marker = (value: string) => {
    const v = value.trim().toLowerCase();
    return v === "test" || v === "demo" || v.includes("(test)") || v.includes("(demo)");
  };
  return hasTestWord(args.name) || hasTestWord(args.shopName)
    || marker(args.businessDetail) || marker(args.purpose);
}

async function accountOut(ctx: Ctx, a: AccountRow): Promise<z.infer<typeof accountShape>> {
  return publicAccount(a, Boolean(await appGeminiKey(ctx)));
}

// Daily AI limits so one user cannot burn the owner's shared quota.
const AI_DAILY_LIMIT = 50;
const AI_OWNER_DAILY_LIMIT = 500;

const AI_LIMIT_MSG: Record<string, string> = {
  en: "You have used today's AI limit (50 requests). Please try again tomorrow — your khata and invoices keep working as normal.",
  "roman-ur": "Aaj ki AI limit (50 requests) poori ho gayi hai. Kal dobara try karein — khata aur invoice hamesha ki tarah chalte rahenge.",
  ur: "آج کی AI حد (50 درخواستیں) پوری ہو گئی ہے۔ کل دوبارہ کوشش کریں — کھاتہ اور انوائس معمول کے مطابق چلتے رہیں گے۔",
  ar: "لقد استخدمت حد الذكاء الاصطناعي لليوم (50 طلباً). حاول مرة أخرى غداً — دفترك وفواتيرك يعملان كالمعتاد.",
};
const AI_SETUP_MSG: Record<string, string> = {
  en: "Full AI (Gemini) is not connected yet — the owner needs to paste a Gemini API key once in Profile > Owner: Gemini API Key. Basic answers from your khata data still work: try asking who owes you money, total receivable/payable, or pending invoices.",
  "roman-ur": "Full AI (Gemini) abhi connect nahi hua — owner ko ek dafa Profile > Owner: Gemini API Key mein Gemini key paste karni hai. Tab tak khata data se basic jawab milte rahenge: maslan kis ne kitna dena hai, kul lena/dena, ya pending invoices poochhein.",
  ur: "مکمل AI (Gemini) ابھی منسلک نہیں — مالک کو ایک بار Profile > Owner: Gemini API Key میں کلید لگانی ہے۔ تب تک کھاتہ ڈیٹا سے بنیادی جواب ملتے رہیں گے۔",
  ar: "الذكاء الكامل (Gemini) غير متصل بعد — يحتاج المالك إلى لصق مفتاح Gemini مرة واحدة في Profile > Owner: Gemini API Key. الإجابات الأساسية من بياناتك تعمل الآن.",
};
const aiMsg = (map: Record<string, string>, language: string) => map[language] ?? map.en ?? "";

/* Built-in assistant: answers straight from the account's real data
   with NO Gemini key needed, so AI never looks "broken" while the
   owner key is pending or Gemini is down/quota-limited. */
function builtInAnswer(opts: {
  question: string; language: string; currency: string; today: string;
  parties: { id: number; name: string; kind: string }[];
  balance: Map<number, number>;
  entries: { partyId: number; direction: string; amount: number; detail: string; date: string }[];
  invoices: { number: number; date: string; customerName: string; total: number; paid: number }[];
}): string | null {
  const q = opts.question.toLowerCase();
  const roman = opts.language === "roman-ur" || /\b(kitna|kis|kaun|lena|dena|udhaar|baqaya|aaj|kul|batao|hai)\b/.test(q);
  const money = (n: number) => `${opts.currency} ${Math.round(Math.abs(n)).toLocaleString("en-US")}`;
  const withBal = opts.parties.map((p) => ({ ...p, bal: opts.balance.get(p.id) ?? 0 }));
  const debtors = withBal.filter((p) => p.bal > 0).sort((a, b) => b.bal - a.bal);
  const creditors = withBal.filter((p) => p.bal < 0).sort((a, b) => a.bal - b.bal);
  const totalLena = debtors.reduce((s, p) => s + p.bal, 0);
  const totalDena = creditors.reduce((s, p) => s - p.bal, 0);
  const pending = opts.invoices.filter((i) => i.total - i.paid > 0);
  const pendingTotal = pending.reduce((s, i) => s + (i.total - i.paid), 0);
  // A named party in the question wins.
  const named = withBal.find((p) => p.name.trim().length >= 3 && q.includes(p.name.trim().toLowerCase()));
  if (named) {
    if (named.bal > 0) return roman ? `${named.name} ne aap ko ${money(named.bal)} dene hain (lena hai).` : `${named.name} owes you ${money(named.bal)}.`;
    if (named.bal < 0) return roman ? `Aap ne ${named.name} ko ${money(named.bal)} dene hain (dena hai).` : `You owe ${named.name} ${money(named.bal)}.`;
    return roman ? `${named.name} ka balance zero hai — hisaab barabar hai.` : `${named.name}'s balance is zero — all settled.`;
  }
  const list = (rows: typeof debtors, emptyEn: string, emptyRoman: string) =>
    rows.length ? rows.slice(0, 10).map((p) => `• ${p.name}: ${money(p.bal)}`).join("\n") : (roman ? emptyRoman : emptyEn);
  if (/(invoice|bill|baqaya|pending|unpaid)/.test(q)) {
    if (!pending.length) return roman ? "Koi pending invoice nahi hai — sab paid hain. ✅" : "No pending invoices — all paid. ✅";
    const lines = pending.slice(0, 10).map((i) => `• Invoice #${i.number} ${i.customerName}: ${money(i.total - i.paid)} baqaya`).join("\n");
    return roman ? `Pending invoices kul ${money(pendingTotal)}:\n${lines}` : `Pending invoices total ${money(pendingTotal)}:\n${lines}`;
  }
  if (/(mujhe|maine|aap ne|payable|kis ko dena|kisko dena|supplier ko)/.test(q) && !/(kis ne|kaun|kon)/.test(q)) {
    return roman ? `Kul dena hai: ${money(totalDena)}\n${list(creditors, "", "Kisi ko kuch nahi dena.")}`
      : `Total payable: ${money(totalDena)}\n${list(creditors, "You owe nobody.", "")}`;
  }
  if (/(lena|receive|udhaar|owes|debtors|kis ne|kaun|kon)/.test(q)) {
    return roman ? `Kul lena hai: ${money(totalLena)}\n${list(debtors, "", "Kisi par udhaar nahi hai.")}`
      : `Total receivable: ${money(totalLena)}\n${list(debtors, "Nobody owes you anything.", "")}`;
  }
  if (/(aaj|today|sale|bikri)/.test(q)) {
    const todayEntries = opts.entries.filter((e) => e.date === opts.today);
    const gave = todayEntries.filter((e) => e.direction === "diya").reduce((s, e) => s + e.amount, 0);
    const received = todayEntries.filter((e) => e.direction === "liya").reduce((s, e) => s + e.amount, 0);
    const todayInvoices = opts.invoices.filter((i) => i.date === opts.today);
    const sale = todayInvoices.reduce((s, i) => s + i.total, 0);
    return roman
      ? `Aaj (${opts.today}): invoice sale ${money(sale)} (${todayInvoices.length} invoice), khata mein diya ${money(gave)}, liya ${money(received)}.`
      : `Today (${opts.today}): invoice sales ${money(sale)} (${todayInvoices.length} invoices), khata gave ${money(gave)}, received ${money(received)}.`;
  }
  if (/(summary|hisaab|hisab|total|kul|balance|report|status)/.test(q)) {
    return roman
      ? `Kul lena hai: ${money(totalLena)} (${debtors.length} log)\nKul dena hai: ${money(totalDena)} (${creditors.length} log)\nPending invoices: ${money(pendingTotal)} (${pending.length})`
      : `Total receivable: ${money(totalLena)} (${debtors.length} people)\nTotal payable: ${money(totalDena)} (${creditors.length} people)\nPending invoices: ${money(pendingTotal)} (${pending.length})`;
  }
  return null;
}

// Gate for every Gemini-backed AI call (assistant, voice, bill photo).
// Returns the shared key to use, or why Gemini cannot be used:
// "no-key" (owner has not saved a key — built-in AI fallback),
// "limit" (today's per-user limit reached), "demo" (demo accounts use
// built-in AI only, so throwaway demos cannot burn the owner's quota).
type AiGate = { key: string; reason: null } | { key: ""; reason: "no-key" | "limit" | "demo" };
async function aiGate(ctx: Ctx, account: AccountRow): Promise<AiGate> {
  if (account.isDemo) return { key: "", reason: "demo" };
  const key = await appGeminiKey(ctx);
  if (!key) return { key: "", reason: "no-key" };
  const limit = account.isOwner ? AI_OWNER_DAILY_LIMIT : AI_DAILY_LIMIT;
  const day = new Date().toISOString().slice(0, 10);
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.aiUsage)
    .where(and(eq(schema.aiUsage.accountId, account.id), eq(schema.aiUsage.day, day))).limit(1);
  const row = rows[0];
  if (row && row.count >= limit) return { key: "", reason: "limit" };
  if (row) {
    await db.update(schema.aiUsage).set({ count: row.count + 1 }).where(eq(schema.aiUsage.id, row.id));
  } else {
    await db.insert(schema.aiUsage).values({ accountId: account.id, day, count: 1 });
  }
  return { key, reason: null };
}

/* Email (welcome + forgot-password codes) via the owner's free email
   provider — Brevo or Resend. The owner pastes ONE API key himself in
   Profile > Owner: Email (or sets BREVO_API_KEY / RESEND_API_KEY +
   EMAIL_FROM in his hosting environment variables). The key is stored
   server-side in app_settings and never returned to any client. With
   no key configured nothing is sent and the UI shows a setup note —
   the app never pretends an email went out. */
const EMAIL_PROVIDER_KEY = "email_provider";
const EMAIL_API_KEY_KEY = "email_api_key";
const EMAIL_FROM_KEY = "email_from";
// Optional provider API base override (proxy/testing); "" = real APIs.
// The standalone hosting build fills this from EMAIL_API_BASE_URL.
const EMAIL_API_BASE: string = process.env.EMAIL_API_BASE_URL || "";

async function appSetting(ctx: Ctx, key: string): Promise<string> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.appSettings)
    .where(eq(schema.appSettings.settingKey, key)).limit(1);
  return (rows[0]?.settingValue ?? "").trim();
}

async function setAppSetting(ctx: Ctx, key: string, value: string): Promise<void> {
  const db = ctx.db<typeof schema>();
  const existing = await db.select().from(schema.appSettings)
    .where(eq(schema.appSettings.settingKey, key)).limit(1);
  if (existing[0]) {
    await db.update(schema.appSettings).set({ settingValue: value })
      .where(eq(schema.appSettings.id, existing[0].id));
  } else {
    await db.insert(schema.appSettings).values({ settingKey: key, settingValue: value });
  }
}

type EmailConfig = { provider: "brevo" | "resend" | ""; apiKey: string; from: string };
async function emailConfig(ctx: Ctx): Promise<EmailConfig> {
  const storedProvider = await appSetting(ctx, EMAIL_PROVIDER_KEY);
  const storedKey = await appSetting(ctx, EMAIL_API_KEY_KEY);
  const storedFrom = await appSetting(ctx, EMAIL_FROM_KEY);
  const provider = storedProvider === "brevo" || storedProvider === "resend" ? storedProvider : "";
  if (storedKey && provider) return { provider, apiKey: storedKey, from: storedFrom || process.env.EMAIL_FROM || "" };
  if (process.env.BREVO_API_KEY) return { provider: "brevo", apiKey: process.env.BREVO_API_KEY, from: storedFrom || process.env.EMAIL_FROM || "" };
  if (process.env.RESEND_API_KEY) return { provider: "resend", apiKey: process.env.RESEND_API_KEY, from: storedFrom || process.env.EMAIL_FROM || "" };
  return { provider, apiKey: storedKey, from: storedFrom || process.env.EMAIL_FROM || "" };
}
const emailConfigured = (c: EmailConfig) => Boolean(c.provider && c.apiKey && c.from);

function parseFrom(from: string): { name: string; email: string } {
  const match = from.match(/^(.*?)<\s*([^<>\s]+@[^<>\s]+)\s*>$/);
  if (match) return { name: (match[1] ?? "").trim() || "SmartKhata", email: match[2] ?? "" };
  return { name: "SmartKhata", email: from.trim() };
}

// Sends one email through the configured provider. Returns false when
// email is not set up yet; throws on a provider/network failure so
// callers that must know (owner test email) can report it.
async function sendEmail(ctx: Ctx, to: string, toName: string, subject: string, text: string): Promise<boolean> {
  const config = await emailConfig(ctx);
  if (!emailConfigured(config)) return false;
  const sender = parseFrom(config.from);
  const html = text.split("\n").map((line) =>
    `<p style="margin:0 0 12px;font-family:Arial,sans-serif;font-size:15px;color:#14201a">${line.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`).join("");
  const signal = typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
    ? AbortSignal.timeout(10000) : undefined;
  let res: Response;
  if (config.provider === "brevo") {
    res = await fetch(EMAIL_API_BASE ? `${EMAIL_API_BASE.replace(/\/$/, "")}/brevo` : "https://api.brevo.com/v3/smtp/email", {
      method: "POST", signal,
      headers: { "Content-Type": "application/json", "api-key": config.apiKey },
      body: JSON.stringify({
        sender: { name: sender.name, email: sender.email },
        to: [{ email: to, name: toName || to }],
        subject, textContent: text, htmlContent: html,
      }),
    });
  } else {
    res = await fetch(EMAIL_API_BASE ? `${EMAIL_API_BASE.replace(/\/$/, "")}/resend` : "https://api.resend.com/emails", {
      method: "POST", signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({
        from: `${sender.name} <${sender.email}>`,
        to: [to], subject, text, html,
      }),
    });
  }
  if (!res.ok) throw new Error(`Email provider request failed (${res.status})`);
  return true;
}

// Welcome email on signup (manual + Google). Best-effort: signup must
// never fail because email is unset or the provider hiccuped.
async function sendWelcomeEmail(ctx: Ctx, account: { name: string; email: string }): Promise<void> {
  try {
    await sendEmail(ctx, account.email, account.name, "Welcome to SmartKhata!",
      `Assalam-o-Alaikum ${account.name},\n\nWelcome to SmartKhata — your khata and invoice app is ready. SmartKhata is totally free: no registration fee, no monthly subscription, all features unlocked.\n\nAdd your first customer in Khata, or create your first invoice.\n\n— SmartKhata`);
  } catch { /* welcome email is best-effort */ }
}

const RESET_CODE_TTL_MS = 15 * 60 * 1000;
const RESET_MAX_PER_HOUR = 5;
const RESET_COOLDOWN_MS = 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;
// App PIN lock brute-force guard: 5 wrong PIN/password tries lock
// PIN entry for 5 minutes (forgot-PIN email/Google paths still work).
const PIN_MAX_ATTEMPTS = 5;
const PIN_LOCK_SECONDS = 5 * 60;

function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  const head = local.slice(0, 2);
  return `${head}${"*".repeat(Math.max(3, local.length - 2))}@${domain}`;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function partyPhotoUrl(ctx: Ctx, key: string): Promise<string> {
  if (!key) return "";
  try { return await ctx.blobs.getUrl(key); } catch { return ""; }
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function requireAccount(ctx: Ctx, token: string): Promise<AccountRow> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.sessions)
    .where(eq(schema.sessions.token, token))
    .limit(1);
  const session = rows[0];
  if (!session) throw new Error("Session expired, please log in again.");
  const acc = await db
    .select()
    .from(schema.accounts)
    .where(eq(schema.accounts.id, session.accountId))
    .limit(1);
  const account = acc[0];
  if (!account) throw new Error("Account not found, please log in again.");
  return account;
}

async function newSession(ctx: Ctx, accountId: number): Promise<string> {
  const db = ctx.db<typeof schema>();
  const token = `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll("-", "");
  await db.insert(schema.sessions).values({ accountId, token });
  return token;
}

function parseItems(json: string): z.infer<typeof invoiceItem>[] {
  try {
    const parsed: unknown = JSON.parse(json);
    const result = z.array(invoiceItem).safeParse(parsed);
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

function invoiceOut(row: typeof schema.invoices.$inferSelect) {
  return {
    id: row.id,
    shopId: row.shopId,
    number: row.number,
    partyId: row.partyId ?? 0,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    date: row.date,
    theme: row.theme,
    items: parseItems(row.itemsJson),
    subtotal: row.subtotal,
    discount: row.discount,
    taxPercent: row.taxPercent,
    total: row.total,
    paid: row.paid,
    note: row.note,
  };
}

async function partyBalances(ctx: Ctx, accountId: number, shopId?: number) {
  const db = ctx.db<typeof schema>();
  const allParties = (await db
    .select()
    .from(schema.parties)
    .where(eq(schema.parties.accountId, accountId))).filter((x) => !x.deletedAt);
  const parties = shopId === undefined ? allParties : allParties.filter((x) => x.shopId === shopId);
  const entries = (await db
    .select()
    .from(schema.khataEntries)
    .where(eq(schema.khataEntries.accountId, accountId))
    .orderBy(desc(schema.khataEntries.id))).filter((x) => !x.deletedAt);
  const balance = new Map<number, number>();
  const lastDate = new Map<number, string>();
  const entryCount = new Map<number, number>();
  const lastEntryId = new Map<number, number>();
  for (const e of entries) {
    const delta = e.direction === "diya" ? e.amount : -e.amount;
    balance.set(e.partyId, (balance.get(e.partyId) ?? 0) + delta);
    entryCount.set(e.partyId, (entryCount.get(e.partyId) ?? 0) + 1);
    if (!lastDate.has(e.partyId)) { lastDate.set(e.partyId, e.date); lastEntryId.set(e.partyId, e.id); }
  }
  return { parties, entries, balance, lastDate, entryCount, lastEntryId };
}

const tokenField = z.string().min(10).max(200);
const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
// Offline sync idempotency: the client generates one clientId per
// offline-queued add and reuses it on every retry, so a save that
// reached the server but whose response was lost never duplicates.
const clientIdField = z.string().trim().max(100).default("");

async function findByClientId(ctx: Ctx, table: any, accountId: number, clientId: string): Promise<any | null> {
  if (!clientId) return null;
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(table)
    .where(and(eq(table.accountId, accountId), eq(table.clientId, clientId))).limit(1);
  return rows[0] ?? null;
}

export const Actions = {
  signup: defineAction({
    description: "Create a SmartKhata account with email, mobile number and business details and start a session. SmartKhata is totally free for everyone forever — no registration fee and no monthly subscription; all features are unlocked.",
    request: z.object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().toLowerCase().email().max(120),
      phone: z.string().trim().min(7).max(20),
      password: z.string().min(6).max(72),
      shopName: z.string().trim().min(2).max(100),
      businessType,
      businessDetail: z.string().trim().max(200).default(""),
      purpose: z.string().trim().max(200).default(""),
      city: z.string().trim().max(60).default(""),
      country: countryEnum.default("PK"),
      language: languageEnum.default("en"),
    }),
    response: z.object({ token: z.string(), account: accountShape }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, args.email))
        .limit(1);
      if (existing[0]) {
        throw new Error("An account already exists for this email. Please log in.");
      }
      // The first real account on a fresh install is the app owner
      // (existing installs got their owner from migration 0013).
      const ownerRows = await db.select().from(schema.accounts).where(eq(schema.accounts.isOwner, 1)).limit(1);
      const salt = crypto.randomUUID();
      const passwordHash = await sha256(`${salt}:${args.password}`);
      const testAccount = isTestSignup(args);
      const inserted = await db
        .insert(schema.accounts)
        .values({
          name: args.name,
          email: args.email,
          phone: args.phone,
          passwordHash,
          salt,
          shopName: args.shopName,
          businessType: args.businessType,
          businessDetail: args.businessDetail,
          purpose: args.purpose,
          city: args.city,
          country: args.country,
          currency: COUNTRY_DEFAULTS[args.country]?.currency ?? "PKR",
          taxRate: COUNTRY_DEFAULTS[args.country]?.taxRate ?? 0,
          showHijri: ["AE","SA","QA","KW","OM","BH"].includes(args.country) ? 1 : 0,
          language: args.language,
          isOwner: !testAccount && !ownerRows[0] ? 1 : 0,
          isTest: testAccount ? 1 : 0,
        })
        .returning();
      const account = inserted[0];
      if (!account) throw new Error("Could not create account, please try again.");
      const token = await newSession(ctx, account.id);
      await sendWelcomeEmail(ctx, account);
      ctx.invalidateQueries();
      return { token, account: await accountOut(ctx, account) };
    },
  }),

  login: defineAction({
    description: "Log in to an existing SmartKhata account with email and password.",
    request: z.object({
      email: z.string().trim().toLowerCase().email().max(120),
      password: z.string().min(1).max(72),
    }),
    response: z.object({ token: z.string(), account: accountShape }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, args.email))
        .limit(1);
      const account = rows[0];
      if (!account) throw new Error("No account found for this email. Please sign up first.");
      const hash = await sha256(`${account.salt}:${args.password}`);
      if (hash !== account.passwordHash) throw new Error("Wrong password.");
      const token = await newSession(ctx, account.id);
      return { token, account: await accountOut(ctx, account) };
    },
  }),

  getGoogleConfig: defineAction({
    description: "Public Google sign-in config for the login screen: the owner's OAuth Client ID when configured, so the Continue with Google button can start; configured=false shows a setup note instead.",
    request: z.object({}),
    response: z.object({ configured: z.boolean(), clientId: z.string() }),
    async handler(ctx) {
      const clientId = await appGoogleClientId(ctx);
      return { configured: Boolean(clientId), clientId };
    },
  }),

  googleLogin: defineAction({
    description: "Sign up or log in directly with a Google ID token, verified server-side with Google. An existing account with the same email is linked and reused (no duplicate); a new Google user is created and goes straight into the app — mobile number is optional and shop/business name can be added later in Profile (defaults come from the Google name). SmartKhata is totally free for everyone forever — no registration fee and no monthly subscription.",
    request: z.object({
      credential: z.string().trim().min(20).max(4000),
      country: countryEnum.default("PK"),
      language: languageEnum.default("en"),
    }),
    response: z.object({ token: z.string(), account: accountShape, isNew: z.boolean() }),
    async handler(ctx, args) {
      const clientId = await appGoogleClientId(ctx);
      if (!clientId) throw new Error("Google login is not set up yet. Please use email and password, or ask the owner to add the Google Client ID.");
      const profile = await verifyGoogleIdToken(args.credential, clientId);
      const db = ctx.db<typeof schema>();
      // Same Google account first, then same email (link, never duplicate).
      let account = (await db.select().from(schema.accounts)
        .where(eq(schema.accounts.googleSub, profile.sub)).limit(1))[0];
      if (!account) {
        const byEmail = (await db.select().from(schema.accounts)
          .where(eq(schema.accounts.email, profile.email)).limit(1))[0];
        if (byEmail) {
          if (byEmail.googleSub && byEmail.googleSub !== profile.sub) {
            throw new Error("This email is already linked to a different Google account. Please log in with email and password.");
          }
          const updated = await db.update(schema.accounts)
            .set({ googleSub: profile.sub })
            .where(eq(schema.accounts.id, byEmail.id)).returning();
          account = updated[0] ?? { ...byEmail, googleSub: profile.sub };
        }
      }
      let isNew = false;
      if (!account) {
        isNew = true;
        const ownerRows = await db.select().from(schema.accounts).where(eq(schema.accounts.isOwner, 1)).limit(1);
        const testAccount = isTestSignup({ name: profile.name, email: profile.email, shopName: "", businessDetail: "", purpose: "" });
        // Unusable random password: Google users sign in with Google;
        // no password login is possible until one is set (not offered).
        const salt = crypto.randomUUID();
        const passwordHash = await sha256(`${salt}:${crypto.randomUUID()}${crypto.randomUUID()}`);
        try {
          const inserted = await db.insert(schema.accounts).values({
            name: profile.name,
            email: profile.email,
            // Direct signup: no blocking details step. Mobile is
            // optional (add later in Profile); shop name defaults
            // to the Google name until the user sets their own.
            phone: "",
            passwordHash,
            salt,
            shopName: profile.name,
            businessType: "shopkeeper" as const,
            country: args.country,
            currency: COUNTRY_DEFAULTS[args.country]?.currency ?? "PKR",
            taxRate: COUNTRY_DEFAULTS[args.country]?.taxRate ?? 0,
            showHijri: ["AE","SA","QA","KW","OM","BH"].includes(args.country) ? 1 : 0,
            language: args.language,
            isOwner: !testAccount && !ownerRows[0] ? 1 : 0,
            isTest: testAccount ? 1 : 0,
            googleSub: profile.sub,
            profileComplete: 1,
          }).returning();
          account = inserted[0];
        } catch (e) {
          // Concurrent signup with the same email: link to that row.
          const raced = (await db.select().from(schema.accounts)
            .where(eq(schema.accounts.email, profile.email)).limit(1))[0];
          if (raced) { account = raced; isNew = false; }
          else throw e;
        }
      }
      if (!account) throw new Error("Could not sign in with Google, please try again.");
      // Accounts created before direct Google signup may still carry
      // profileComplete=0 / an empty shop name: unblock them too.
      if (!account.profileComplete || !account.shopName) {
        const fixed = await db.update(schema.accounts)
          .set({ profileComplete: 1, shopName: account.shopName || account.name })
          .where(eq(schema.accounts.id, account.id)).returning();
        account = fixed[0] ?? { ...account, profileComplete: 1, shopName: account.shopName || account.name };
      }
      const token = await newSession(ctx, account.id);
      if (isNew) await sendWelcomeEmail(ctx, account);
      ctx.invalidateQueries();
      return { token, account: await accountOut(ctx, account), isNew };
    },
  }),

  completeProfile: defineAction({
    description: "Optionally save shop name, mobile number, business type and country after a Google signup. Both shop name and mobile are optional — Google users go straight into the app and can add these anytime in Profile.",
    request: z.object({
      token: tokenField,
      phone: z.string().trim().max(20).refine((v) => v === "" || v.replace(/\D/g, "").length >= 7, "Mobile number looks too short.").default(""),
      shopName: z.string().trim().max(100).default(""),
      businessType,
      businessDetail: z.string().trim().max(200).default(""),
      city: z.string().trim().max(60).default(""),
      country: countryEnum.default("PK"),
    }),
    response: z.object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const updated = await db.update(schema.accounts).set({
        phone: args.phone || account.phone,
        shopName: args.shopName || account.shopName || account.name,
        businessType: args.businessType,
        businessDetail: args.businessDetail || account.businessDetail,
        city: args.city || account.city,
        country: args.country,
        currency: COUNTRY_DEFAULTS[args.country]?.currency ?? account.currency,
        taxRate: COUNTRY_DEFAULTS[args.country]?.taxRate ?? account.taxRate,
        showHijri: ["AE","SA","QA","KW","OM","BH"].includes(args.country) ? 1 : account.showHijri,
        profileComplete: 1,
      }).where(eq(schema.accounts.id, account.id)).returning();
      const row = updated[0];
      if (!row) throw new Error("Could not save your business details.");
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, row) };
    },
  }),

getEmailConfig: defineAction({
    description: "Public email setup status for the forgot-password screen and the owner's Profile: whether the owner has configured a Brevo/Resend API key and sender address. The API key itself is never returned.",
    request: z.object({}),
    response: z.object({
      configured: z.boolean(),
      provider: z.enum(["", "brevo", "resend"]),
      from: z.string(),
    }),
    async handler(ctx) {
      const config = await emailConfig(ctx);
      return { configured: emailConfigured(config), provider: config.provider, from: config.from };
    },
  }),

  setOwnerEmailConfig: defineAction({
    description: "Owner only: save, replace or remove (empty API key) the Brevo or Resend API key and sender address used for welcome and forgot-password emails for all users. The owner creates the free provider account himself and pastes the key here; it is stored server-side and never returned to any client.",
    request: z.object({
      token: tokenField,
      provider: z.enum(["brevo", "resend"]),
      apiKey: z.string().trim().max(300),
      from: z.string().trim().max(200),
    }),
    response: z.object({ configured: z.boolean(), provider: z.enum(["", "brevo", "resend"]), from: z.string() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      if (!account.isOwner) throw new Error("Only the app owner can change the email settings.");
      if (args.apiKey) {
        if (args.apiKey.length < 10 || /\s/.test(args.apiKey)) {
          throw new Error("That does not look like a valid API key. Please paste the full key.");
        }
        if (!/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(parseFrom(args.from).email)) {
          throw new Error("Please write the sender email address (the verified sender/domain in Brevo or Resend), e.g. SmartKhata <no-reply@yourdomain.com>.");
        }
      }
      await setAppSetting(ctx, EMAIL_PROVIDER_KEY, args.apiKey ? args.provider : "");
      await setAppSetting(ctx, EMAIL_API_KEY_KEY, args.apiKey);
      await setAppSetting(ctx, EMAIL_FROM_KEY, args.apiKey ? args.from : "");
      ctx.invalidateQueries();
      const config = await emailConfig(ctx);
      return { configured: emailConfigured(config), provider: config.provider, from: config.from };
    },
  }),

  sendOwnerTestEmail: defineAction({
    description: "Owner only: send a test email to the owner's own address through the configured Brevo/Resend provider, to verify the API key and sender before users rely on password-reset codes.",
    request: z.object({ token: tokenField }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      if (!account.isOwner) throw new Error("Only the app owner can send a test email.");
      const config = await emailConfig(ctx);
      if (!emailConfigured(config)) {
        throw new Error("Email is not set up yet — paste your Brevo or Resend API key and sender address first.");
      }
      try {
        await sendEmail(ctx, account.email, account.name, "SmartKhata test email",
          `Assalam-o-Alaikum ${account.name},\n\nThis is a test email from SmartKhata. Email is working — welcome emails and forgot-password codes will now reach your users.\n\n— SmartKhata`);
      } catch {
        throw new Error("Test email could not be sent. Please check the API key and that the sender address/domain is verified in Brevo or Resend.");
      }
      return { ok: true };
    },
  }),

  requestPasswordReset: defineAction({
    description: "Forgot password step 1: email a 6-digit reset code (valid 15 minutes) if an account exists for the email. The response is always generic so it never reveals whether an account exists; configured=false means the owner has not set up email yet and nothing was sent. Google-only accounts can also set a password with this code, or simply use Continue with Google.",
    request: z.object({ email: z.string().trim().toLowerCase().email().max(120) }),
    response: z.object({ ok: z.boolean(), configured: z.boolean() }),
    async handler(ctx, args) {
      const config = await emailConfig(ctx);
      if (!emailConfigured(config)) return { ok: true, configured: false };
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      const recent = (await db.select().from(schema.passwordResets)
        .where(eq(schema.passwordResets.email, args.email))
        .orderBy(desc(schema.passwordResets.id))).slice(0, 20);
      const lastHour = recent.filter((r) => now - new Date(r.createdAt).getTime() < 60 * 60 * 1000);
      const latest = recent[0];
      // Rate limit + cooldown: answer generically, send nothing.
      if (lastHour.length >= RESET_MAX_PER_HOUR
          || (latest && now - new Date(latest.createdAt).getTime() < RESET_COOLDOWN_MS)) {
        return { ok: true, configured: true };
      }
      const account = (await db.select().from(schema.accounts)
        .where(eq(schema.accounts.email, args.email)).limit(1))[0];
      // Any older unused code stops working once a new one is issued.
      await db.update(schema.passwordResets).set({ usedAt: new Date(now) })
        .where(eq(schema.passwordResets.email, args.email));
      if (!account || account.isDemo) {
        // Rate-limit marker only; no email, no account revealed.
        await db.insert(schema.passwordResets).values({
          accountId: 0, email: args.email, codeHash: "",
          expiresAt: new Date(now + RESET_CODE_TTL_MS), usedAt: new Date(now),
        });
        return { ok: true, configured: true };
      }
      const code = String((crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) % 1_000_000).padStart(6, "0");
      const inserted = await db.insert(schema.passwordResets).values({
        accountId: account.id, email: args.email,
        codeHash: await sha256(`${args.email}:${code}`),
        expiresAt: new Date(now + RESET_CODE_TTL_MS),
      }).returning();
      try {
        await sendEmail(ctx, account.email, account.name, "Your SmartKhata password reset code",
          `Assalam-o-Alaikum ${account.name},\n\nYour SmartKhata password reset code is: ${code}\n\nIt works for 15 minutes and can be used once. If you signed up with Google, you can also just use Continue with Google, or set a password with this code.\n\nIf you did not ask for this, ignore this email — your password stays unchanged.\n\n— SmartKhata`);
      } catch {
        // Provider failure: kill the code, keep the generic answer.
        const row = inserted[0];
        if (row) await db.update(schema.passwordResets).set({ usedAt: new Date() })
          .where(eq(schema.passwordResets.id, row.id));
      }
      return { ok: true, configured: true };
    },
  }),

  resetPassword: defineAction({
    description: "Forgot password step 2: verify the emailed 6-digit code and set a new password. Wrong or expired codes get one generic error; after a successful reset every existing session is signed out.",
    request: z.object({
      email: z.string().trim().toLowerCase().email().max(120),
      code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your email."),
      newPassword: z.string().min(6).max(72),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const generic = new Error("That code is wrong or has expired. Please request a new code.");
      const row = (await db.select().from(schema.passwordResets)
        .where(eq(schema.passwordResets.email, args.email))
        .orderBy(desc(schema.passwordResets.id)).limit(1))[0];
      if (!row || !row.accountId || !row.codeHash || row.usedAt
          || new Date(row.expiresAt).getTime() <= Date.now()
          || row.attempts >= RESET_MAX_ATTEMPTS) {
        throw generic;
      }
      const hash = await sha256(`${args.email}:${args.code}`);
      if (!timingSafeEqual(hash, row.codeHash)) {
        const attempts = row.attempts + 1;
        await db.update(schema.passwordResets)
          .set({ attempts, ...(attempts >= RESET_MAX_ATTEMPTS ? { usedAt: new Date() } : {}) })
          .where(eq(schema.passwordResets.id, row.id));
        throw generic;
      }
      const account = (await db.select().from(schema.accounts)
        .where(eq(schema.accounts.id, row.accountId)).limit(1))[0];
      if (!account || account.email !== args.email) throw generic;
      const salt = crypto.randomUUID();
      await db.update(schema.accounts)
        .set({ salt, passwordHash: await sha256(`${salt}:${args.newPassword}`) })
        .where(eq(schema.accounts.id, account.id));
      await db.update(schema.passwordResets).set({ usedAt: new Date() })
        .where(eq(schema.passwordResets.email, args.email));
      // Sign out every device/session for this account.
      await db.delete(schema.sessions).where(eq(schema.sessions.accountId, account.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setOwnerGoogleClientId: defineAction({
    description: "Owner only: save, replace or remove (empty) the Google OAuth Client ID that enables Continue with Google signup and login for all users. The owner creates it in Google Cloud Console and enters it himself; it is a public identifier, not a secret.",
    request: z.object({ token: tokenField, clientId: z.string().trim().max(200) }),
    response: z.object({ account: accountShape, configured: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      if (!account.isOwner) throw new Error("Only the app owner can change the Google Client ID.");
      if (args.clientId && !/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(args.clientId)) {
        throw new Error("That does not look like a Google OAuth Client ID (it should end with .apps.googleusercontent.com).");
      }
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.appSettings)
        .where(eq(schema.appSettings.settingKey, GOOGLE_CLIENT_SETTING_KEY)).limit(1);
      if (existing[0]) {
        await db.update(schema.appSettings).set({ settingValue: args.clientId })
          .where(eq(schema.appSettings.id, existing[0].id));
      } else {
        await db.insert(schema.appSettings).values({ settingKey: GOOGLE_CLIENT_SETTING_KEY, settingValue: args.clientId });
      }
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, account), configured: Boolean(await appGoogleClientId(ctx)) };
    },
  }),

  me: defineAction({
    description: "Return the account for a saved session token, or null if signed out.",
    request: z.object({ token: tokenField }),
    response: z.object({ account: accountShape.nullable() }),
    async handler(ctx, args) {
      try {
        const account = await requireAccount(ctx, args.token);
        return { account: await accountOut(ctx, account) };
      } catch {
        return { account: null };
      }
    },
  }),

  logout: defineAction({
    description: "End the current session.",
    request: z.object({ token: tokenField }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.sessions)
        .where(eq(schema.sessions.token, args.token));
      return { ok: true };
    },
  }),

  updateProfile: defineAction({
    description: "Update shop and business details on the account. Mobile number and shop name are optional (Google signups add them here later); an empty shop name falls back to the account name.",
    request: z.object({
      token: tokenField,
      name: z.string().trim().min(2).max(80),
      phone: z.string().trim().max(20).refine((v) => v === "" || v.replace(/\D/g, "").length >= 7, "Mobile number looks too short."),
      shopName: z.string().trim().max(100),
      businessType,
      businessDetail: z.string().trim().max(200),
      purpose: z.string().trim().max(200),
      city: z.string().trim().max(60),
      businessAddress: z.string().trim().max(300).optional(),
      country: countryEnum.optional(),
      language: languageEnum.optional(),
      currency: z.string().trim().max(10).optional(),
      taxRate: z.number().min(0).max(100).optional(),
      taxNumber: z.string().trim().max(40).optional(),
      bankName: z.string().trim().max(80).optional(),
      iban: z.string().trim().max(42).optional(),
      accountTitle: z.string().trim().max(100).optional(),
      showHijri: z.boolean().optional(),
      easypaisa: z.string().trim().max(40).optional(),
      jazzcash: z.string().trim().max(40).optional(),
      bankDetails: z.string().trim().max(500).optional(),
    }),
    response: z.object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const updated = await db
        .update(schema.accounts)
        .set({
          name: args.name,
          phone: args.phone,
          shopName: args.shopName || args.name,
          businessType: args.businessType,
          businessDetail: args.businessDetail,
          purpose: args.purpose,
          city: args.city,
          businessAddress: args.businessAddress ?? account.businessAddress,
          country: args.country ?? account.country,
          language: args.language ?? account.language,
          currency: args.currency ?? account.currency,
          taxRate: args.taxRate ?? account.taxRate,
          taxNumber: args.taxNumber ?? account.taxNumber,
          bankName: args.bankName ?? account.bankName,
          iban: args.iban ?? account.iban,
          accountTitle: args.accountTitle ?? account.accountTitle,
          showHijri: args.showHijri === undefined ? account.showHijri : args.showHijri ? 1 : 0,
          easypaisa: args.easypaisa ?? account.easypaisa,
          jazzcash: args.jazzcash ?? account.jazzcash,
          bankDetails: args.bankDetails ?? account.bankDetails,
          profileComplete: 1,
        })
        .where(eq(schema.accounts.id, account.id))
        .returning();
      const row = updated[0];
      if (!row) throw new Error("Could not update profile.");
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, row) };
    },
  }),

  getDashboard: defineAction({
    description: "Totals for the home screen: lena hai, dena hai, today's and this month's invoice sales, top debtors and recent khata entries.",
    request: z.object({ token: tokenField, today: dateField, shopId: z.number().int().min(0).optional() }),
    response: z.object({
      lena: z.number(),
      dena: z.number(),
      todaySale: z.number(),
      todayReceived: z.number(),
      todayUdhaar: z.number(),
      monthSale: z.number(),
      partyCount: z.number(),
      invoiceCount: z.number(),
      unpaidInvoiceTotal: z.number(),
      customerCount: z.number(),
      supplierCount: z.number(),
      pendingInvoiceCount: z.number(),
      todayCashIn: z.number(),
      todayCashOut: z.number(),
      todayExpense: z.number(),
      monthExpense: z.number(),
      cashBalance: z.number(),
      lowStockCount: z.number(),
      lowStockItems: z.array(z.object({ id: z.number(), name: z.string(), qty: z.number(), unit: z.string() })),
      duesCount: z.number(),
      overdueCount: z.number(),
      last7Days: z.array(z.object({ date: z.string(), sale: z.number(), cashIn: z.number(), cashOut: z.number() })),
      topDebtors: z.array(
        z.object({ partyId: z.number(), name: z.string(), balance: z.number(), photoUrl: z.string() }),
      ),
      frequentParties: z.array(
        z.object({ partyId: z.number(), name: z.string(), kind: z.enum(["customer", "supplier"]), balance: z.number(), photoUrl: z.string(), entryCount: z.number() }),
      ),
      recent: z.array(
        z.object({
          id: z.number(),
          partyId: z.number(),
          partyName: z.string(),
          direction: z.enum(["diya", "liya"]),
          amount: z.number(),
          detail: z.string(),
          date: z.string(),
        }),
      ),
    }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const { parties, entries, balance, entryCount, lastEntryId } = await partyBalances(ctx, account.id, args.shopId);
      let lena = 0;
      let dena = 0;
      const debtors: { partyId: number; name: string; balance: number; photoUrl: string }[] = [];
      for (const p of parties) {
        const b = balance.get(p.id) ?? 0;
        if (b > 0) {
          lena += b;
          debtors.push({ partyId: p.id, name: p.name, balance: b, photoUrl: await partyPhotoUrl(ctx, p.photoBlobKey) });
        } else if (b < 0) {
          dena += -b;
        }
      }
      const frequent = [...parties]
        .sort((a, b) => ((entryCount.get(b.id) ?? 0) - (entryCount.get(a.id) ?? 0)) || ((lastEntryId.get(b.id) ?? 0) - (lastEntryId.get(a.id) ?? 0)))
        .slice(0, 6);
      const frequentParties = await Promise.all(frequent.map(async (p) => ({
        partyId: p.id, name: p.name, kind: p.kind, balance: balance.get(p.id) ?? 0,
        photoUrl: await partyPhotoUrl(ctx, p.photoBlobKey), entryCount: entryCount.get(p.id) ?? 0,
      })));
      const partyIds = new Set(parties.map((p) => p.id));
      const todayEntries = entries.filter((e) => e.date === args.today && partyIds.has(e.partyId));
      const todayReceived = todayEntries.filter((e) => e.direction === "liya").reduce((s, e) => s + e.amount, 0);
      const todayUdhaar = todayEntries.filter((e) => e.direction === "diya").reduce((s, e) => s + e.amount, 0);
      debtors.sort((a, b) => b.balance - a.balance);
      const allInvoices = (await db
        .select()
        .from(schema.invoices)
        .where(eq(schema.invoices.accountId, account.id))).filter((x) => !x.deletedAt);
      const invoices = args.shopId === undefined ? allInvoices : allInvoices.filter((x) => x.shopId === args.shopId);
      const monthPrefix = args.today.slice(0, 7);
      let todaySale = 0;
      let monthSale = 0;
      let unpaid = 0;
      for (const inv of invoices) {
        if (inv.date === args.today) todaySale += inv.total;
        if (inv.date.startsWith(monthPrefix)) monthSale += inv.total;
        unpaid += Math.max(0, inv.total - inv.paid);
      }
      const nameById = new Map(parties.map((p) => [p.id, p.name]));
      const allCash = await db.select().from(schema.cashEntries).where(eq(schema.cashEntries.accountId, account.id));
      const cashRows = args.shopId === undefined ? allCash : allCash.filter((x) => x.shopId === args.shopId);
      const todayCashIn = cashRows.filter((x) => x.date === args.today && x.direction === "in").reduce((sum, x) => sum + x.amount, 0);
      const todayCashOut = cashRows.filter((x) => x.date === args.today && x.direction === "out").reduce((sum, x) => sum + x.amount, 0);
      // Daily expenses are categorized cash-out rows in the same ledger:
      // already inside todayCashOut/cashBalance, counted once.
      const expenseRows = cashRows.filter((x) => x.direction === "out" && x.expenseCategory);
      const todayExpense = expenseRows.filter((x) => x.date === args.today).reduce((sum, x) => sum + x.amount, 0);
      const monthExpense = expenseRows.filter((x) => x.date.startsWith(monthPrefix)).reduce((sum, x) => sum + x.amount, 0);
      const cashBalance = cashRows.reduce((sum, x) => sum + (x.direction === "in" ? x.amount : -x.amount), 0);
      const allStock = await db.select().from(schema.stockItems).where(eq(schema.stockItems.accountId, account.id));
      const stockRows = args.shopId === undefined ? allStock : allStock.filter((x) => x.shopId === args.shopId);
      const lowStock = stockRows.filter((x) => x.qty <= x.lowStockAt);
      const dueEntries = entries.filter((e) => e.direction === "diya" && e.dueDate && partyIds.has(e.partyId));
      const last7Days: { date: string; sale: number; cashIn: number; cashOut: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(`${args.today}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() - i);
        const date = d.toISOString().slice(0, 10);
        last7Days.push({
          date,
          sale: invoices.filter((x) => x.date === date).reduce((sum, x) => sum + x.total, 0),
          cashIn: cashRows.filter((x) => x.date === date && x.direction === "in").reduce((sum, x) => sum + x.amount, 0),
          cashOut: cashRows.filter((x) => x.date === date && x.direction === "out").reduce((sum, x) => sum + x.amount, 0),
        });
      }
      return {
        customerCount: parties.filter((x) => x.kind === "customer").length,
        supplierCount: parties.filter((x) => x.kind === "supplier").length,
        pendingInvoiceCount: invoices.filter((x) => x.total - x.paid > 0).length,
        todayCashIn, todayCashOut, todayExpense, monthExpense, cashBalance,
        lowStockCount: lowStock.length,
        lowStockItems: lowStock.slice(0, 5).map((x) => ({ id: x.id, name: x.name, qty: x.qty, unit: x.unit })),
        duesCount: dueEntries.length,
        overdueCount: dueEntries.filter((x) => x.dueDate < args.today).length,
        last7Days,
        lena,
        dena,
        todaySale,
        todayReceived,
        todayUdhaar,
        monthSale,
        partyCount: parties.length,
        invoiceCount: invoices.length,
        unpaidInvoiceTotal: unpaid,
        topDebtors: debtors.slice(0, 5),
        frequentParties,
        recent: entries.filter((e) => partyIds.has(e.partyId)).slice(0, 8).map((e) => ({
          id: e.id,
          partyId: e.partyId,
          partyName: nameById.get(e.partyId) ?? "—",
          direction: e.direction,
          amount: e.amount,
          detail: e.detail,
          date: e.date,
        })),
      };
    },
  }),

  listParties: defineAction({
    description: "List all customers and suppliers with their khata balance.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).optional() }),
    response: z.object({
      parties: z.array(
        z.object({
          id: z.number(),
          shopId: z.number(),
          shareCode: z.string(),
          name: z.string(),
          phone: z.string(),
          kind: z.enum(["customer", "supplier"]),
          address: z.string(),
          note: z.string(),
          balance: z.number(),
          lastDate: z.string().nullable(),
          photoUrl: z.string(),
          entryCount: z.number(),
          lastEntryId: z.number(),
        }),
      ),
    }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const { parties, balance, lastDate, entryCount, lastEntryId } = await partyBalances(ctx, account.id, args.shopId);
      const out = await Promise.all(parties.map(async (p) => ({
        id: p.id,
        shopId: p.shopId,
        shareCode: p.shareCode,
        name: p.name,
        phone: p.phone,
        kind: p.kind,
        address: p.address ?? "",
        note: p.note,
        balance: balance.get(p.id) ?? 0,
        lastDate: lastDate.get(p.id) ?? null,
        photoUrl: await partyPhotoUrl(ctx, p.photoBlobKey),
        entryCount: entryCount.get(p.id) ?? 0,
        lastEntryId: lastEntryId.get(p.id) ?? 0,
      })));
      out.sort((a, b) => (b.entryCount - a.entryCount) || (b.lastEntryId - a.lastEntryId) || (Math.abs(b.balance) - Math.abs(a.balance)));
      return { parties: out };
    },
  }),

  addParty: defineAction({
    description: "Add a customer or supplier to the khata, optionally with an opening balance.",
    request: z.object({
      token: tokenField,
      name: z.string().trim().min(1).max(100),
      phone: z.string().trim().max(20).default(""),
      kind: z.enum(["customer", "supplier"]),
      address: z.string().trim().max(300).default(""),
      note: z.string().trim().max(200).default(""),
      openingBalance: z.number().min(0).max(1_000_000_000).default(0),
      openingDirection: z.enum(["diya", "liya"]).default("diya"),
      date: dateField,
      shopId: z.number().int().min(0).default(0),
      clientId: clientIdField,
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const existingParty = await findByClientId(ctx, schema.parties, account.id, args.clientId);
      if (existingParty) return { id: existingParty.id };
      const inserted = await db
        .insert(schema.parties)
        .values({
          accountId: account.id,
          shopId: args.shopId,
          name: args.name,
          phone: args.phone,
          kind: args.kind,
          address: args.address,
          note: args.note,
          clientId: args.clientId,
        })
        .returning();
      const party = inserted[0];
      if (!party) throw new Error("Could not add party.");
      if (args.openingBalance > 0) {
        await db.insert(schema.khataEntries).values({
          accountId: account.id,
          partyId: party.id,
          direction: args.openingDirection,
          amount: args.openingBalance,
          detail: "Opening balance",
          clientId: args.clientId ? `${args.clientId}:opening` : "",
          date: args.date,
        });
      }
      ctx.invalidateQueries();
      return { id: party.id };
    },
  }),

  updateParty: defineAction({
    description: "Edit a customer or supplier's name, phone and note.",
    request: z.object({
      token: tokenField,
      partyId: z.number().int().positive(),
      name: z.string().trim().min(1).max(100),
      phone: z.string().trim().max(20),
      address: z.string().trim().max(300).default(""),
      note: z.string().trim().max(200),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.parties)
        .set({ name: args.name, phone: args.phone, address: args.address, note: args.note })
        .where(
          and(
            eq(schema.parties.id, args.partyId),
            eq(schema.parties.accountId, account.id),
          ),
        );
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteParty: defineAction({
    description: "Move a customer or supplier (with their khata entries) to the Recycle Bin; restore or permanently delete from there.",
    request: z.object({
      token: tokenField,
      partyId: z.number().int().positive(),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.parties)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(schema.parties.id, args.partyId),
            eq(schema.parties.accountId, account.id),
          ),
        );
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  getParty: defineAction({
    description: "One customer/supplier with their own separate data: khata history with running balance, invoices made for them, and credit score from this account's khata history.",
    request: z.object({
      token: tokenField,
      partyId: z.number().int().positive(),
    }),
    response: z.object({
      party: z.object({
        id: z.number(),
        name: z.string(),
        phone: z.string(),
        kind: z.enum(["customer", "supplier"]),
        address: z.string(),
        note: z.string(),
        balance: z.number(),
        shareCode: z.string(),
        shopId: z.number(),
        photoUrl: z.string(),
      }),
      invoices: z.array(invoiceShape),
      credit: z.object({
        score: z.number(), grade: z.string(),
        totalCredit: z.number(), totalRepaid: z.number(),
        overdueCount: z.number(), overdueAmount: z.number(), dueCount: z.number(),
      }),
      entries: z.array(
        z.object({
          id: z.number(),
          direction: z.enum(["diya", "liya"]),
          amount: z.number(),
          detail: z.string(),
          date: z.string(),
          dueDate: z.string(),
          runningBalance: z.number(),
        }),
      ),
    }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.parties)
        .where(
          and(
            eq(schema.parties.id, args.partyId),
            eq(schema.parties.accountId, account.id),
          ),
        )
        .limit(1);
      const party = rows[0];
      if (!party || party.deletedAt) throw new Error("Party not found.");
      const entries = (await db
        .select()
        .from(schema.khataEntries)
        .where(
          and(
            eq(schema.khataEntries.partyId, args.partyId),
            eq(schema.khataEntries.accountId, account.id),
          ),
        )
        .orderBy(schema.khataEntries.date, schema.khataEntries.id)).filter((x) => !x.deletedAt);
      let running = 0;
      const withRunning = entries.map((e) => {
        running += e.direction === "diya" ? e.amount : -e.amount;
        return {
          id: e.id,
          direction: e.direction,
          amount: e.amount,
          detail: e.detail,
          date: e.date,
          dueDate: e.dueDate,
          runningBalance: running,
        };
      });
      // Only this customer's own invoices (linked by party_id).
      const partyInvoices = (await db
        .select()
        .from(schema.invoices)
        .where(and(
          eq(schema.invoices.accountId, account.id),
          eq(schema.invoices.partyId, party.id),
        ))
        .orderBy(desc(schema.invoices.id))).filter((x) => !x.deletedAt);
      // Credit score from this party's own khata history (same formula
      // as the Credit Check module).
      const today = new Date().toISOString().slice(0, 10);
      const totalCredit = entries.filter((e) => e.direction === "diya").reduce((sum, e) => sum + e.amount, 0);
      const totalRepaid = entries.filter((e) => e.direction === "liya").reduce((sum, e) => sum + e.amount, 0);
      const dues = entries.filter((e) => e.direction === "diya" && e.dueDate);
      const overdue = dues.filter((e) => e.dueDate < today && running > 0);
      let score: number;
      if (totalCredit <= 0) score = 50;
      else {
        const repaidRatio = Math.min(1, totalRepaid / totalCredit);
        score = Math.round(35 + repaidRatio * 60);
        score -= Math.min(25, overdue.length * 8);
        if (running > 0 && overdue.length > 0) score -= 10;
        score = Math.max(5, Math.min(98, score));
      }
      const grade = totalCredit <= 0 ? "new" : score >= 80 ? "excellent" : score >= 60 ? "good" : score >= 40 ? "average" : "risky";
      return {
        party: {
          id: party.id,
          name: party.name,
          phone: party.phone,
          kind: party.kind,
          address: party.address ?? "",
          note: party.note,
          balance: running,
          shareCode: party.shareCode,
          shopId: party.shopId,
          photoUrl: await partyPhotoUrl(ctx, party.photoBlobKey),
        },
        entries: withRunning.reverse(),
        invoices: partyInvoices.map(invoiceOut),
        credit: {
          score, grade, totalCredit, totalRepaid,
          overdueCount: overdue.length,
          overdueAmount: overdue.reduce((sum, e) => sum + e.amount, 0),
          dueCount: dues.length,
        },
      };
    },
  }),

  addEntry: defineAction({
    description: "Add a khata entry: diya (gave goods/money) or liya (received payment).",
    request: z.object({
      token: tokenField,
      partyId: z.number().int().positive(),
      direction: z.enum(["diya", "liya"]),
      amount: z.number().positive().max(1_000_000_000),
      detail: z.string().trim().max(300).default(""),
      date: dateField,
      dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""),
      clientId: clientIdField,
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.parties)
        .where(
          and(
            eq(schema.parties.id, args.partyId),
            eq(schema.parties.accountId, account.id),
          ),
        )
        .limit(1);
      if (!rows[0]) throw new Error("Party not found.");
      const existingEntry = await findByClientId(ctx, schema.khataEntries, account.id, args.clientId);
      if (existingEntry) return { id: existingEntry.id };
      const inserted = await db
        .insert(schema.khataEntries)
        .values({
          accountId: account.id,
          partyId: args.partyId,
          direction: args.direction,
          amount: args.amount,
          detail: args.detail,
          clientId: args.clientId,
          dueDate: args.dueDate,
          date: args.date,
        })
        .returning();
      const row = inserted[0];
      if (!row) throw new Error("Could not save entry.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deleteEntry: defineAction({
    description: "Move one khata entry to the Recycle Bin; restore or permanently delete from there.",
    request: z.object({
      token: tokenField,
      entryId: z.number().int().positive(),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.khataEntries)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(schema.khataEntries.id, args.entryId),
            eq(schema.khataEntries.accountId, account.id),
          ),
        );
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listInvoices: defineAction({
    description: "List all invoices for the account, newest first.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).optional() }),
    response: z.object({ invoices: z.array(invoiceShape) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.invoices)
        .where(eq(schema.invoices.accountId, account.id))
        .orderBy(desc(schema.invoices.id));
      const alive = rows.filter((x) => !x.deletedAt);
      const filtered = args.shopId === undefined ? alive : alive.filter((x) => x.shopId === args.shopId);
      return { invoices: filtered.map(invoiceOut) };
    },
  }),

  createInvoice: defineAction({
    description: "Create an invoice for a chosen saved customer (partyId), a manually written name, or a walk-in customer; items in any unit, a chosen theme, and optionally add the unpaid amount (baqaya) to that customer's khata.",
    request: z.object({
      token: tokenField,
      // Saved customer this invoice belongs to; 0 = manual / walk-in name.
      partyId: z.number().int().min(0).default(0),
      customerName: z.string().trim().min(1).max(100),
      customerPhone: z.string().trim().max(20).default(""),
      date: dateField,
      theme,
      items: z.array(invoiceItem).min(1).max(100),
      discount: z.number().min(0).max(1_000_000_000).default(0),
      taxPercent: z.number().min(0).max(100).default(0),
      paid: z.number().min(0).max(1_000_000_000).default(0),
      note: z.string().trim().max(300).default(""),
      khataPartyId: z.number().int().positive().nullable().default(null),
      shopId: z.number().int().min(0).default(0),
      clientId: clientIdField,
    }),
    response: z.object({ invoice: invoiceShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      await assertValidUnits(ctx, account.id, args.items.map((i) => i.unit));
      const db = ctx.db<typeof schema>();
      const existingInvoice = await findByClientId(ctx, schema.invoices, account.id, args.clientId);
      if (existingInvoice) return { invoice: invoiceOut(existingInvoice) };
      const subtotal = args.items.reduce((s, i) => s + i.qty * i.rate, 0);
      const afterDiscount = Math.max(0, subtotal - args.discount);
      const total = afterDiscount + (afterDiscount * args.taxPercent) / 100;
      // A linked invoice always carries the saved customer's own
      // name/number, so print/PDF/WhatsApp match their record.
      let customerName = args.customerName;
      let customerPhone = args.customerPhone;
      if (args.partyId > 0) {
        const partyRows = await db
          .select()
          .from(schema.parties)
          .where(and(
            eq(schema.parties.id, args.partyId),
            eq(schema.parties.accountId, account.id),
          ))
          .limit(1);
        const party = partyRows[0];
        if (!party || party.deletedAt) throw new Error("Customer not found.");
        customerName = party.name;
        customerPhone = party.phone;
      }
      const existing = await db
        .select()
        .from(schema.invoices)
        .where(eq(schema.invoices.accountId, account.id))
        .orderBy(desc(schema.invoices.number))
        .limit(1);
      const number = (existing[0]?.number ?? 0) + 1;
      const inserted = await db
        .insert(schema.invoices)
        .values({
          accountId: account.id,
          shopId: args.shopId,
          number,
          partyId: args.partyId,
          customerName,
          customerPhone,
          date: args.date,
          theme: args.theme,
          itemsJson: JSON.stringify(args.items),
          subtotal,
          discount: args.discount,
          taxPercent: args.taxPercent,
          total,
          paid: Math.min(args.paid, total),
          note: args.note,
          clientId: args.clientId,
        })
        .returning();
      const row = inserted[0];
      if (!row) throw new Error("Could not save invoice.");
      const due = total - Math.min(args.paid, total);
      if (args.khataPartyId && due > 0) {
        const partyRows = await db
          .select()
          .from(schema.parties)
          .where(
            and(
              eq(schema.parties.id, args.khataPartyId),
              eq(schema.parties.accountId, account.id),
            ),
          )
          .limit(1);
        if (partyRows[0]) {
          await db.insert(schema.khataEntries).values({
            accountId: account.id,
            partyId: args.khataPartyId,
            direction: "diya",
            amount: due,
            detail: `Invoice #${number} due amount`,
            clientId: args.clientId ? `${args.clientId}:due` : "",
            date: args.date,
          });
        }
      }
      ctx.invalidateQueries();
      return { invoice: invoiceOut(row) };
    },
  }),

  updateInvoicePaid: defineAction({
    description: "Record how much of an invoice has been paid.",
    request: z.object({
      token: tokenField,
      invoiceId: z.number().int().positive(),
      paid: z.number().min(0).max(1_000_000_000),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.invoices)
        .where(
          and(
            eq(schema.invoices.id, args.invoiceId),
            eq(schema.invoices.accountId, account.id),
          ),
        )
        .limit(1);
      const inv = rows[0];
      if (!inv) throw new Error("Invoice not found.");
      await db
        .update(schema.invoices)
        .set({ paid: Math.min(args.paid, inv.total) })
        .where(eq(schema.invoices.id, inv.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteInvoice: defineAction({
    description: "Move an invoice to the Recycle Bin; restore or permanently delete from there.",
    request: z.object({
      token: tokenField,
      invoiceId: z.number().int().positive(),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.invoices)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(schema.invoices.id, args.invoiceId),
            eq(schema.invoices.accountId, account.id),
          ),
        );
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  askAssistant: defineAction({
    description: "Ask the AI assistant a question answered from this account's real khata and invoice data.",
    request: z.object({
      token: tokenField,
      question: z.string().trim().min(1).max(1000),
      today: dateField,
      language: languageEnum.default("en"),
    }),
    response: z.object({ answer: z.string() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const { parties, entries, balance } = await partyBalances(ctx, account.id);
      const invoices = (await db
        .select()
        .from(schema.invoices)
        .where(eq(schema.invoices.accountId, account.id))
        .orderBy(desc(schema.invoices.id))
        .limit(60)).filter((x) => !x.deletedAt).slice(0, 30);
      const nameById = new Map(parties.map((p) => [p.id, p.name]));
      const partyLines = parties
        .map((p) => {
          const b = balance.get(p.id) ?? 0;
          const label =
            b > 0
              ? `lena hai ${account.currency} ${Math.round(b)}`
              : b < 0
                ? `dena hai ${account.currency} ${Math.round(-b)}`
                : "balance zero";
          return `- ${p.name} (${p.kind}): ${label}`;
        })
        .join("\n");
      const entryLines = entries
        .slice(0, 25)
        .map(
          (e) =>
            `- ${e.date} ${nameById.get(e.partyId) ?? "?"} ${e.direction} ${account.currency} ${Math.round(e.amount)} ${e.detail}`,
        )
        .join("\n");
      const invoiceLines = invoices
        .map(
          (i) =>
            `- Invoice #${i.number} ${i.date} ${i.customerName}: total ${account.currency} ${Math.round(i.total)}, paid ${account.currency} ${Math.round(i.paid)}, baqaya ${account.currency} ${Math.round(i.total - i.paid)}`,
        )
        .join("\n");
      const prompt = [
        `You are the AI assistant inside SmartKhata, a khata (ledger) and invoice app for a business in ${COUNTRY_DEFAULTS[account.country]?.name ?? "Pakistan"}.`,
        `Business: ${account.shopName} (${account.businessType}${account.businessDetail ? `, ${account.businessDetail}` : ""})${account.city ? `, ${account.city}` : ""}. Today is ${args.today}. Currency is ${account.currency}.`,
        `Answer the owner's question using ONLY the data below. If the data does not contain the answer, say so plainly. Never invent names, amounts or dates. Reply in ${LANG_NAMES[args.language] ?? "English"} (the app language chosen by the owner), unless the question is clearly in another language, then reply in that language. Keep it short and practical; use bullet points for lists.`,
        ``,
        `PARTY BALANCES (lena hai = they owe the business, dena hai = business owes them):`,
        partyLines || "(no parties yet)",
        ``,
        `RECENT KHATA ENTRIES (diya = gave, liya = received):`,
        entryLines || "(none)",
        ``,
        `RECENT INVOICES:`,
        invoiceLines || "(none)",
        ``,
        `Owner's question: ${args.question}`,
      ].join("\n");
      const gate = await aiGate(ctx, account);
      if (!gate.key && gate.reason === "limit") {
        return { answer: aiMsg(AI_LIMIT_MSG, args.language) };
      }
      const basic = () => builtInAnswer({
        question: args.question, language: args.language, currency: account.currency,
        today: args.today, parties, balance, entries, invoices,
      });
      if (gate.key) {
        try {
          return { answer: await geminiGenerate(gate.key, prompt) };
        } catch (e) {
          const b = basic();
          return { answer: b ? `${b}\n\n${geminiProblemNote(e, args.language)}` : geminiProblemNote(e, args.language) };
        }
      }
      // No owner key yet (or demo): built-in data answers first, so
      // the assistant is useful today; setup note only when the
      // question needs full Gemini.
      const b = basic();
      if (b) return { answer: b };
      try {
        const result = await ctx.inference.complete(prompt, {
          schema: z.object({ answer: z.string() }),
        });
        return { answer: result.answer };
      } catch {
        return { answer: aiMsg(AI_SETUP_MSG, args.language) };
      }
    },
  }),

  updateLanguage: defineAction({
    description: "Save the account owner's chosen app language.",
    request: z.object({ token: tokenField, language: languageEnum }),
    response: z.object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const updated = await db.update(schema.accounts).set({ language: args.language }).where(eq(schema.accounts.id, account.id)).returning();
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, updated[0] ?? account) };
    },
  }),

  updateSettings: defineAction({
    description: "Save currency, payment details, appearance and other account settings.",
    request: z.object({
      token: tokenField,
      currency: z.string().trim().max(10).optional(),
      easypaisa: z.string().trim().max(40).optional(),
      jazzcash: z.string().trim().max(40).optional(),
      bankDetails: z.string().trim().max(500).optional(),
      appearance: z.enum(["system", "light", "dark"]).optional(),
      cardTheme: cardThemeEnum.optional(),
      bigFont: z.boolean().optional(),
      guideSeen: z.boolean().optional(),
    }),
    response: z.object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const updated = await db.update(schema.accounts).set({
        currency: args.currency ?? account.currency,
        easypaisa: args.easypaisa ?? account.easypaisa,
        jazzcash: args.jazzcash ?? account.jazzcash,
        bankDetails: args.bankDetails ?? account.bankDetails,
        appearance: args.appearance ?? account.appearance,
        cardTheme: args.cardTheme ?? account.cardTheme,
        bigFont: args.bigFont === undefined ? account.bigFont : args.bigFont ? 1 : 0,
        guideSeen: args.guideSeen === undefined ? account.guideSeen : args.guideSeen ? 1 : 0,
      }).where(eq(schema.accounts.id, account.id)).returning();
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, updated[0] ?? account) };
    },
  }),

  setOwnerGeminiKey: defineAction({
    description: "Owner only: save, replace or remove (empty key) the single APP-level Gemini API key used server-side by every user's AI assistant. Stored as app config, not on any user account, and never returned to any client.",
    request: z.object({ token: tokenField, key: z.string().trim().max(200) }),
    response: z.object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      if (!account.isOwner) throw new Error("Only the app owner can change the Gemini API key.");
      if (args.key && (args.key.length < 10 || /\s/.test(args.key))) {
        throw new Error("That does not look like a valid API key. Please paste the full key.");
      }
      if (args.key) {
        // Test the key with Google before saving, so a wrong/expired
        // key is caught here with a plain message instead of AI
        // silently failing later. The key itself is never logged.
        try {
          await geminiGenerate(args.key, "Reply with exactly: OK", undefined, 15000);
        } catch (e) {
          const status = e instanceof GeminiError ? e.status : 0;
          if (status === 400 || status === 401 || status === 403) {
            throw new Error("This Gemini key was rejected by Google (invalid or expired). Please create a fresh key in Google AI Studio and paste that one — nothing was saved.");
          }
          if (status === 429) {
            throw new Error("This Gemini key's free quota is used up right now. Wait a while and save again, or use a fresh key — nothing was saved.");
          }
          throw new Error("The Gemini key could not be verified right now (Google did not answer). Please check internet and try saving again — nothing was saved.");
        }
      }
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.appSettings)
        .where(eq(schema.appSettings.settingKey, GEMINI_SETTING_KEY)).limit(1);
      if (existing[0]) {
        await db.update(schema.appSettings).set({ settingValue: args.key })
          .where(eq(schema.appSettings.id, existing[0].id));
      } else {
        await db.insert(schema.appSettings).values({ settingKey: GEMINI_SETTING_KEY, settingValue: args.key });
      }
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, account) };
    },
  }),

  listShops: defineAction({
    description: "List shops/branches for the account (id 0 is the main shop).",
    request: z.object({ token: tokenField }),
    response: z.object({ shops: z.array(z.object({ id: z.number(), name: z.string(), city: z.string() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.shops).where(eq(schema.shops.accountId, account.id));
      return { shops: [{ id: 0, name: account.shopName, city: account.city }, ...rows.map((r) => ({ id: r.id, name: r.name, city: r.city }))] };
    },
  }),

  addShop: defineAction({
    description: "Add a shop/branch.",
    request: z.object({ token: tokenField, name: z.string().trim().min(1).max(100), city: z.string().trim().max(60).default("") }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const inserted = await db.insert(schema.shops).values({ accountId: account.id, name: args.name, city: args.city }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    },
  }),

  deleteShop: defineAction({
    description: "Delete a shop/branch (its records stay under the main shop filter).",
    request: z.object({ token: tokenField, shopId: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.shops).where(and(eq(schema.shops.id, args.shopId), eq(schema.shops.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listCustomUnits: defineAction({
    description: "List this account's own custom units (name + short code) for the stock/invoice unit picker.",
    request: z.object({ token: tokenField }),
    response: z.object({ units: z.array(z.object({ id: z.number(), name: z.string(), code: z.string(), value: z.string() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.customUnits).where(eq(schema.customUnits.accountId, account.id)).orderBy(schema.customUnits.id);
      return { units: rows.map((r) => ({ id: r.id, name: r.name, code: r.code, value: customUnitValue(r.name, r.code) })) };
    },
  }),

  addCustomUnit: defineAction({
    description: "Create a custom unit (name + short code) saved on this account, then usable in stock, invoice and quotation items.",
    request: z.object({ token: tokenField, name: z.string().trim().min(1).max(30), code: z.string().trim().max(12).default("") }),
    response: z.object({ unit: z.object({ id: z.number(), name: z.string(), code: z.string(), value: z.string() }) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const name = args.name.replace(/\s+/g, " ").trim();
      const code = (args.code.trim() || name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "")).slice(0, 12);
      if (!name || !code || !/^[\p{L}\p{N}._-]+$/u.test(code)) {
        throw new Error("Write a unit name and a short code (letters/numbers only).");
      }
      const taken = new Set<string>();
      for (const u of BUILTIN_UNITS) { taken.add(u.value); taken.add(u.code); taken.add(u.name.toLowerCase()); }
      const rows = await db.select().from(schema.customUnits).where(eq(schema.customUnits.accountId, account.id));
      for (const r of rows) { taken.add(r.name.toLowerCase()); taken.add(r.code.toLowerCase()); }
      if (taken.has(name.toLowerCase()) || taken.has(code.toLowerCase())) {
        throw new Error("This unit already exists.");
      }
      const inserted = await db.insert(schema.customUnits).values({ accountId: account.id, name, code }).returning();
      const row = inserted[0];
      if (!row) throw new Error("Could not save the unit.");
      ctx.invalidateQueries();
      return { unit: { id: row.id, name: row.name, code: row.code, value: customUnitValue(row.name, row.code) } };
    },
  }),

  listStock: defineAction({
    description: "List stock items for a shop.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).default(0) }),
    response: z.object({ items: z.array(z.object({ id: z.number(), name: z.string(), qty: z.number(), unit: z.string(), costPrice: z.number(), salePrice: z.number(), lowStockAt: z.number(), barcode: z.string(), isFavorite: z.boolean() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.stockItems).where(eq(schema.stockItems.accountId, account.id));
      const items = rows.filter((r) => r.shopId === args.shopId).map((r) => ({ id: r.id, name: r.name, qty: r.qty, unit: r.unit, costPrice: r.costPrice, salePrice: r.salePrice, lowStockAt: r.lowStockAt, barcode: r.barcode, isFavorite: Boolean(r.isFavorite) }));
      items.sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name));
      return { items };
    },
  }),

  saveStockItem: defineAction({
    description: "Add or edit a stock item with quantity, unit (built-in like tola/mann/than or the account's custom unit), prices, low-stock level and barcode.",
    request: z.object({ token: tokenField, id: z.number().int().positive().nullable().default(null), shopId: z.number().int().min(0).default(0), name: z.string().trim().min(1).max(120), qty: z.number().min(0).max(1000000), unit, costPrice: z.number().min(0).max(100000000).default(0), salePrice: z.number().min(0).max(100000000).default(0), lowStockAt: z.number().min(0).max(1000000).default(5), barcode: z.string().trim().max(80).default(""), isFavorite: z.boolean().default(false), clientId: clientIdField }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      await assertValidUnits(ctx, account.id, [args.unit]);
      const db = ctx.db<typeof schema>();
      const values = { accountId: account.id, shopId: args.shopId, name: args.name, qty: args.qty, unit: args.unit, costPrice: args.costPrice, salePrice: args.salePrice, lowStockAt: args.lowStockAt, barcode: args.barcode, isFavorite: args.isFavorite ? 1 : 0, clientId: args.clientId };
      if (args.id) {
        await db.update(schema.stockItems).set(values).where(and(eq(schema.stockItems.id, args.id), eq(schema.stockItems.accountId, account.id)));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const existingStock = await findByClientId(ctx, schema.stockItems, account.id, args.clientId);
      if (existingStock) return { id: existingStock.id };
      const inserted = await db.insert(schema.stockItems).values(values).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    },
  }),

  deleteStockItem: defineAction({
    description: "Delete a stock item.",
    request: z.object({ token: tokenField, id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.stockItems).where(and(eq(schema.stockItems.id, args.id), eq(schema.stockItems.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  lookupBarcode: defineAction({
    description: "Find a stock item by barcode/code.",
    request: z.object({ token: tokenField, code: z.string().trim().min(1).max(80) }),
    response: z.object({ item: z.object({ id: z.number(), name: z.string(), qty: z.number(), unit: z.string(), salePrice: z.number(), barcode: z.string() }).nullable() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.stockItems).where(eq(schema.stockItems.accountId, account.id));
      const found = rows.find((r) => r.barcode && r.barcode === args.code);
      return { item: found ? { id: found.id, name: found.name, qty: found.qty, unit: found.unit, salePrice: found.salePrice, barcode: found.barcode } : null };
    },
  }),

  listCash: defineAction({
    description: "Cash book entries and cash-in-hand balance for a shop.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).default(0) }),
    response: z.object({ balance: z.number(), entries: z.array(z.object({ id: z.number(), direction: z.enum(["in", "out"]), amount: z.number(), detail: z.string(), expenseCategory: z.string(), expenseTitle: z.string(), date: z.string() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.cashEntries).where(eq(schema.cashEntries.accountId, account.id)).orderBy(desc(schema.cashEntries.id));
      const entries = rows.filter((r) => r.shopId === args.shopId);
      const balance = entries.reduce((s, e) => s + (e.direction === "in" ? e.amount : -e.amount), 0);
      return { balance, entries: entries.map((e) => ({ id: e.id, direction: e.direction, amount: e.amount, detail: e.detail, expenseCategory: e.expenseCategory, expenseTitle: e.expenseTitle, date: e.date })) };
    },
  }),

  addCashEntry: defineAction({
    description: "Add a cash in / cash out entry.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).default(0), direction: z.enum(["in", "out"]), amount: z.number().positive().max(1000000000), detail: z.string().trim().max(300).default(""), date: dateField, clientId: clientIdField }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const existingCash = await findByClientId(ctx, schema.cashEntries, account.id, args.clientId);
      if (existingCash) return { id: existingCash.id };
      const inserted = await db.insert(schema.cashEntries).values({ accountId: account.id, shopId: args.shopId, direction: args.direction, amount: args.amount, detail: args.detail, clientId: args.clientId, date: args.date }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    },
  }),

  deleteCashEntry: defineAction({
    description: "Delete a cash book entry.",
    request: z.object({ token: tokenField, id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.cashEntries).where(and(eq(schema.cashEntries.id, args.id), eq(schema.cashEntries.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listExpenses: defineAction({
    description: "Daily expenses for one month (categorized cash-out entries), newest date first, with per-date totals and the month total.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).default(0), month: z.string().regex(/^\d{4}-\d{2}$/) }),
    response: z.object({
      monthTotal: z.number(),
      dailyTotals: z.array(z.object({ date: z.string(), total: z.number(), count: z.number() })),
      entries: z.array(z.object({ id: z.number(), amount: z.number(), category: z.string(), title: z.string(), note: z.string(), date: z.string() })),
    }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.cashEntries).where(eq(schema.cashEntries.accountId, account.id)).orderBy(desc(schema.cashEntries.id));
      const entries = rows
        .filter((r) => r.shopId === args.shopId && r.direction === "out" && r.expenseCategory && r.date.startsWith(args.month))
        .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
      const daily = new Map<string, { date: string; total: number; count: number }>();
      for (const e of entries) {
        const day = daily.get(e.date) ?? { date: e.date, total: 0, count: 0 };
        day.total += e.amount;
        day.count += 1;
        daily.set(e.date, day);
      }
      return {
        monthTotal: entries.reduce((s, e) => s + e.amount, 0),
        dailyTotals: [...daily.values()].sort((a, b) => b.date.localeCompare(a.date)),
        entries: entries.map((e) => ({ id: e.id, amount: e.amount, category: e.expenseCategory, title: e.expenseTitle, note: e.detail, date: e.date })),
      };
    },
  }),

  addExpense: defineAction({
    description: "Add a daily expense (amount, category, title, note, date). Saved as a categorized cash-out entry, so cash-in-hand drops exactly once — no double counting.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).default(0), amount: z.number().positive().max(1000000000), category: z.string().trim().min(1).max(60), title: z.string().trim().min(1).max(120), note: z.string().trim().max(300).default(""), date: dateField, clientId: clientIdField }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const existingExpense = await findByClientId(ctx, schema.cashEntries, account.id, args.clientId);
      if (existingExpense) return { id: existingExpense.id };
      const inserted = await db.insert(schema.cashEntries).values({
        accountId: account.id, shopId: args.shopId, direction: "out", amount: args.amount, clientId: args.clientId,
        detail: args.note, expenseCategory: args.category, expenseTitle: args.title, date: args.date,
      }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    },
  }),

  updateExpense: defineAction({
    description: "Edit a daily expense (amount, category, title, note, date); its cash-out entry updates with it.",
    request: z.object({ token: tokenField, id: z.number().int().positive(), amount: z.number().positive().max(1000000000), category: z.string().trim().min(1).max(60), title: z.string().trim().min(1).max(120), note: z.string().trim().max(300).default(""), date: dateField }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.cashEntries).where(and(eq(schema.cashEntries.id, args.id), eq(schema.cashEntries.accountId, account.id))).limit(1);
      const row = rows[0];
      if (!row || row.direction !== "out" || !row.expenseCategory) throw new Error("Expense not found.");
      await db.update(schema.cashEntries)
        .set({ amount: args.amount, detail: args.note, expenseCategory: args.category, expenseTitle: args.title, date: args.date })
        .where(and(eq(schema.cashEntries.id, args.id), eq(schema.cashEntries.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteExpense: defineAction({
    description: "Delete a daily expense; its cash-out entry is removed with it.",
    request: z.object({ token: tokenField, id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.cashEntries).where(and(eq(schema.cashEntries.id, args.id), eq(schema.cashEntries.accountId, account.id))).limit(1);
      const row = rows[0];
      if (!row || row.direction !== "out" || !row.expenseCategory) throw new Error("Expense not found.");
      await db.delete(schema.cashEntries).where(and(eq(schema.cashEntries.id, args.id), eq(schema.cashEntries.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listStaff: defineAction({
    description: "Staff list with attendance, advance and salary totals.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).default(0), month: z.string().regex(/^\d{4}-\d{2}$/) }),
    response: z.object({ staff: z.array(z.object({ id: z.number(), name: z.string(), phone: z.string(), role: z.string(), salary: z.number(), presentDays: z.number(), absentDays: z.number(), advanceTotal: z.number(), salaryPaid: z.number() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const members = (await db.select().from(schema.staffMembers).where(eq(schema.staffMembers.accountId, account.id))).filter((m) => m.shopId === args.shopId);
      const records = await db.select().from(schema.staffRecords).where(eq(schema.staffRecords.accountId, account.id));
      return { staff: members.map((m) => {
        const mine = records.filter((r) => r.staffId === m.id && r.date.startsWith(args.month));
        return { id: m.id, name: m.name, phone: m.phone, role: m.role, salary: m.salary,
          presentDays: mine.filter((r) => r.type === "attendance" && r.status === "present").length,
          absentDays: mine.filter((r) => r.type === "attendance" && r.status === "absent").length,
          advanceTotal: mine.filter((r) => r.type === "advance").reduce((s, r) => s + r.amount, 0),
          salaryPaid: mine.filter((r) => r.type === "salary").reduce((s, r) => s + r.amount, 0) };
      }) };
    },
  }),

  addStaff: defineAction({
    description: "Add a staff member.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).default(0), name: z.string().trim().min(1).max(100), phone: z.string().trim().max(20).default(""), role: z.string().trim().max(60).default(""), salary: z.number().min(0).max(100000000).default(0) }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const inserted = await db.insert(schema.staffMembers).values({ accountId: account.id, shopId: args.shopId, name: args.name, phone: args.phone, role: args.role, salary: args.salary }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    },
  }),

  deleteStaff: defineAction({
    description: "Delete a staff member and their records.",
    request: z.object({ token: tokenField, id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.staffRecords).where(and(eq(schema.staffRecords.staffId, args.id), eq(schema.staffRecords.accountId, account.id)));
      await db.delete(schema.staffMembers).where(and(eq(schema.staffMembers.id, args.id), eq(schema.staffMembers.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addStaffRecord: defineAction({
    description: "Mark attendance or record salary/advance for a staff member.",
    request: z.object({ token: tokenField, staffId: z.number().int().positive(), type: z.enum(["attendance", "advance", "salary"]), status: z.string().trim().max(20).default(""), amount: z.number().min(0).max(100000000).default(0), note: z.string().trim().max(200).default(""), date: dateField }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const inserted = await db.insert(schema.staffRecords).values({ accountId: account.id, staffId: args.staffId, type: args.type, status: args.status, amount: args.amount, note: args.note, date: args.date }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    },
  }),

  listQuotations: defineAction({
    description: "List quotations/estimates for a shop.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).default(0) }),
    response: z.object({ quotations: z.array(z.object({ id: z.number(), number: z.number(), customerName: z.string(), customerPhone: z.string(), date: z.string(), theme: z.string(), items: z.array(invoiceItem), subtotal: z.number(), discount: z.number(), taxPercent: z.number(), total: z.number(), note: z.string(), convertedInvoiceId: z.number() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.quotations).where(eq(schema.quotations.accountId, account.id)).orderBy(desc(schema.quotations.id));
      return { quotations: rows.filter((r) => r.shopId === args.shopId).map((r) => ({ id: r.id, number: r.number, customerName: r.customerName, customerPhone: r.customerPhone, date: r.date, theme: r.theme, items: parseItems(r.itemsJson), subtotal: r.subtotal, discount: r.discount, taxPercent: r.taxPercent, total: r.total, note: r.note, convertedInvoiceId: r.convertedInvoiceId })) };
    },
  }),

  createQuotation: defineAction({
    description: "Create a quotation/estimate with items, units and theme like an invoice.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).default(0), customerName: z.string().trim().min(1).max(100), customerPhone: z.string().trim().max(20).default(""), date: dateField, theme, items: z.array(invoiceItem).min(1).max(100), discount: z.number().min(0).max(1000000000).default(0), taxPercent: z.number().min(0).max(100).default(0), note: z.string().trim().max(300).default("") }),
    response: z.object({ id: z.number(), number: z.number(), total: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      await assertValidUnits(ctx, account.id, args.items.map((i) => i.unit));
      const db = ctx.db<typeof schema>();
      const subtotal = args.items.reduce((s, i) => s + i.qty * i.rate, 0);
      const after = Math.max(0, subtotal - args.discount);
      const total = after + (after * args.taxPercent) / 100;
      const existing = await db.select().from(schema.quotations).where(eq(schema.quotations.accountId, account.id)).orderBy(desc(schema.quotations.number)).limit(1);
      const number = (existing[0]?.number ?? 0) + 1;
      const inserted = await db.insert(schema.quotations).values({ accountId: account.id, shopId: args.shopId, number, customerName: args.customerName, customerPhone: args.customerPhone, date: args.date, theme: args.theme, itemsJson: JSON.stringify(args.items), subtotal, discount: args.discount, taxPercent: args.taxPercent, total, note: args.note }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0, number, total };
    },
  }),

  convertQuotation: defineAction({
    description: "Convert a quotation into an invoice in one tap.",
    request: z.object({ token: tokenField, quotationId: z.number().int().positive(), date: dateField }),
    response: z.object({ invoice: invoiceShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.quotations).where(and(eq(schema.quotations.id, args.quotationId), eq(schema.quotations.accountId, account.id))).limit(1);
      const q = rows[0];
      if (!q) throw new Error("Quotation not found.");
      const existing = await db.select().from(schema.invoices).where(eq(schema.invoices.accountId, account.id)).orderBy(desc(schema.invoices.number)).limit(1);
      const number = (existing[0]?.number ?? 0) + 1;
      const themeVal = theme.safeParse(q.theme).success ? (q.theme as z.infer<typeof theme>) : "green";
      const inserted = await db.insert(schema.invoices).values({ accountId: account.id, shopId: q.shopId, number, customerName: q.customerName, customerPhone: q.customerPhone, date: args.date, theme: themeVal, itemsJson: q.itemsJson, subtotal: q.subtotal, discount: q.discount, taxPercent: q.taxPercent, total: q.total, paid: 0, note: q.note }).returning();
      const inv = inserted[0];
      if (!inv) throw new Error("Could not convert quotation.");
      await db.update(schema.quotations).set({ convertedInvoiceId: inv.id }).where(eq(schema.quotations.id, q.id));
      ctx.invalidateQueries();
      return { invoice: invoiceOut(inv) };
    },
  }),

  deleteQuotation: defineAction({
    description: "Delete a quotation.",
    request: z.object({ token: tokenField, id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.quotations).where(and(eq(schema.quotations.id, args.id), eq(schema.quotations.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listDues: defineAction({
    description: "Upcoming and overdue khata dues with party phone for WhatsApp reminders.",
    request: z.object({ token: tokenField, today: dateField, shopId: z.number().int().min(0).optional() }),
    response: z.object({ dues: z.array(z.object({ entryId: z.number(), partyId: z.number(), partyName: z.string(), phone: z.string(), amount: z.number(), detail: z.string(), date: z.string(), dueDate: z.string(), overdue: z.boolean() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const { parties, entries } = await partyBalances(ctx, account.id, args.shopId);
      const byId = new Map(parties.map((p) => [p.id, p]));
      const dues = entries
        .filter((e) => e.direction === "diya" && e.dueDate && byId.has(e.partyId))
        .map((e) => ({ entryId: e.id, partyId: e.partyId, partyName: byId.get(e.partyId)?.name ?? "", phone: byId.get(e.partyId)?.phone ?? "", amount: e.amount, detail: e.detail, date: e.date, dueDate: e.dueDate, overdue: e.dueDate < args.today }))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      return { dues };
    },
  }),

  listPaymentRequests: defineAction({
    description: "List online payment requests.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).default(0) }),
    response: z.object({ requests: z.array(z.object({ id: z.number(), partyId: z.number(), customerName: z.string(), customerPhone: z.string(), amount: z.number(), method: z.string(), note: z.string(), status: z.enum(["pending", "received"]), date: z.string() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.paymentRequests).where(eq(schema.paymentRequests.accountId, account.id)).orderBy(desc(schema.paymentRequests.id));
      return { requests: rows.filter((r) => r.shopId === args.shopId).map((r) => ({ id: r.id, partyId: r.partyId, customerName: r.customerName, customerPhone: r.customerPhone, amount: r.amount, method: r.method, note: r.note, status: r.status, date: r.date })) };
    },
  }),

  createPaymentRequest: defineAction({
    description: "Create a payment request with Easypaisa/JazzCash/bank/IBAN method and amount.",
    request: z.object({ token: tokenField, shopId: z.number().int().min(0).default(0), partyId: z.number().int().min(0).default(0), customerName: z.string().trim().min(1).max(100), customerPhone: z.string().trim().max(20).default(""), amount: z.number().positive().max(1000000000), method: z.string().trim().min(1).max(40), note: z.string().trim().max(300).default(""), date: dateField }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const inserted = await db.insert(schema.paymentRequests).values({ accountId: account.id, shopId: args.shopId, partyId: args.partyId, customerName: args.customerName, customerPhone: args.customerPhone, amount: args.amount, method: args.method, note: args.note, date: args.date }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    },
  }),

  markPaymentReceived: defineAction({
    description: "Mark a payment request received and record it in khata (if party) and cash book.",
    request: z.object({ token: tokenField, id: z.number().int().positive(), date: dateField }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.paymentRequests).where(and(eq(schema.paymentRequests.id, args.id), eq(schema.paymentRequests.accountId, account.id))).limit(1);
      const req = rows[0];
      if (!req) throw new Error("Payment request not found.");
      if (req.status !== "received") {
        await db.update(schema.paymentRequests).set({ status: "received" }).where(eq(schema.paymentRequests.id, req.id));
        if (req.partyId > 0) {
          await db.insert(schema.khataEntries).values({ accountId: account.id, partyId: req.partyId, direction: "liya", amount: req.amount, detail: `${req.method} payment received`, date: args.date });
        }
        await db.insert(schema.cashEntries).values({ accountId: account.id, shopId: req.shopId, direction: "in", amount: req.amount, detail: `${req.method} from ${req.customerName}`, date: args.date });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deletePaymentRequest: defineAction({
    description: "Delete a payment request.",
    request: z.object({ token: tokenField, id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.paymentRequests).where(and(eq(schema.paymentRequests.id, args.id), eq(schema.paymentRequests.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  getReport: defineAction({
    description: "Daily/monthly sales, received, due, cash and estimated profit summary.",
    request: z.object({ token: tokenField, today: dateField, shopId: z.number().int().min(0).optional() }),
    response: z.object({ todaySale: z.number(), monthSale: z.number(), monthReceived: z.number(), monthDue: z.number(), monthProfit: z.number(), invoiceCount: z.number(), cashIn: z.number(), cashOut: z.number(), todayExpense: z.number(), monthExpense: z.number(), cashBalance: z.number(), lena: z.number(), dena: z.number(), daily: z.array(z.object({ date: z.string(), sale: z.number(), expense: z.number() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const month = args.today.slice(0, 7);
      const allInv = (await db.select().from(schema.invoices).where(eq(schema.invoices.accountId, account.id))).filter((x) => !x.deletedAt);
      const invoices = args.shopId === undefined ? allInv : allInv.filter((x) => x.shopId === args.shopId);
      const monthInv = invoices.filter((x) => x.date.startsWith(month));
      const stock = await db.select().from(schema.stockItems).where(eq(schema.stockItems.accountId, account.id));
      const costByName = new Map(stock.map((s) => [s.name.trim().toLowerCase(), s.costPrice]));
      let profit = 0;
      for (const inv of monthInv) {
        for (const item of parseItems(inv.itemsJson)) {
          const cost = costByName.get(item.name.trim().toLowerCase());
          if (cost !== undefined) profit += (item.rate - cost) * item.qty;
        }
      }
      const allCash = await db.select().from(schema.cashEntries).where(eq(schema.cashEntries.accountId, account.id));
      const cash = (args.shopId === undefined ? allCash : allCash.filter((x) => x.shopId === args.shopId)).filter((x) => x.date.startsWith(month));
      const { parties, balance } = await partyBalances(ctx, account.id, args.shopId);
      let lena = 0; let dena = 0;
      for (const p of parties) { const b = balance.get(p.id) ?? 0; if (b > 0) lena += b; else dena += -b; }
      // Expenses are categorized cash-out rows: already inside cashOut
      // above, reported separately here without double counting.
      const monthExpenses = cash.filter((x) => x.direction === "out" && x.expenseCategory);
      const dailyMap = new Map<string, { sale: number; expense: number }>();
      for (const inv of monthInv) {
        const day = dailyMap.get(inv.date) ?? { sale: 0, expense: 0 };
        day.sale += inv.total;
        dailyMap.set(inv.date, day);
      }
      for (const exp of monthExpenses) {
        const day = dailyMap.get(exp.date) ?? { sale: 0, expense: 0 };
        day.expense += exp.amount;
        dailyMap.set(exp.date, day);
      }
      return {
        todaySale: invoices.filter((x) => x.date === args.today).reduce((s, x) => s + x.total, 0),
        monthSale: monthInv.reduce((s, x) => s + x.total, 0),
        monthReceived: monthInv.reduce((s, x) => s + x.paid, 0),
        monthDue: monthInv.reduce((s, x) => s + Math.max(0, x.total - x.paid), 0),
        monthProfit: profit,
        invoiceCount: monthInv.length,
        cashIn: cash.filter((x) => x.direction === "in").reduce((s, x) => s + x.amount, 0),
        cashOut: cash.filter((x) => x.direction === "out").reduce((s, x) => s + x.amount, 0),
        todayExpense: monthExpenses.filter((x) => x.date === args.today).reduce((s, x) => s + x.amount, 0),
        monthExpense: monthExpenses.reduce((s, x) => s + x.amount, 0),
        cashBalance: cash.reduce((s, x) => s + (x.direction === "in" ? x.amount : -x.amount), 0),
        lena, dena,
        daily: [...dailyMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, day]) => ({ date, sale: day.sale, expense: day.expense })),
      };
    },
  }),

  listStaffAccess: defineAction({
    description: "List staff limited-access logins (PINs are never returned).",
    request: z.object({ token: tokenField }),
    response: z.object({ staff: z.array(z.object({ id: z.number(), name: z.string(), permissions: z.record(z.string(), z.boolean()) })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.staffAccess).where(eq(schema.staffAccess.accountId, account.id));
      return { staff: rows.map((r) => { let perms: Record<string, boolean> = {}; try { perms = JSON.parse(r.permissionsJson) as Record<string, boolean>; } catch { perms = {}; } return { id: r.id, name: r.name, permissions: perms }; }) };
    },
  }),

  createStaffAccess: defineAction({
    description: "Create a staff PIN login with limited permissions.",
    request: z.object({ token: tokenField, name: z.string().trim().min(1).max(80), pin: z.string().trim().min(4).max(12), permissions: z.record(z.string(), z.boolean()) }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const salt = crypto.randomUUID();
      const pinHash = await sha256(`${salt}:${args.pin}`);
      const inserted = await db.insert(schema.staffAccess).values({ accountId: account.id, name: args.name, pinHash, salt, permissionsJson: JSON.stringify(args.permissions) }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    },
  }),

  deleteStaffAccess: defineAction({
    description: "Delete a staff limited-access login.",
    request: z.object({ token: tokenField, id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.staffAccess).where(and(eq(schema.staffAccess.id, args.id), eq(schema.staffAccess.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  verifyStaffPin: defineAction({
    description: "Verify a staff PIN and return its permissions for staff mode.",
    request: z.object({ token: tokenField, pin: z.string().trim().min(4).max(12) }),
    response: z.object({ ok: z.boolean(), name: z.string(), permissions: z.record(z.string(), z.boolean()) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.staffAccess).where(eq(schema.staffAccess.accountId, account.id));
      for (const r of rows) {
        if ((await sha256(`${r.salt}:${args.pin}`)) === r.pinHash) {
          let perms: Record<string, boolean> = {}; try { perms = JSON.parse(r.permissionsJson) as Record<string, boolean>; } catch { perms = {}; }
          return { ok: true, name: r.name, permissions: perms };
        }
      }
      return { ok: false, name: "", permissions: {} };
    },
  }),

  generateCustomerCode: defineAction({
    description: "Generate a shareable customer balance code for a party.",
    request: z.object({ token: tokenField, partyId: z.number().int().positive() }),
    response: z.object({ code: z.string() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.parties).where(and(eq(schema.parties.id, args.partyId), eq(schema.parties.accountId, account.id))).limit(1);
      const party = rows[0];
      if (!party) throw new Error("Party not found.");
      if (party.shareCode) return { code: party.shareCode };
      const code = `SK-${party.id}-${crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase()}`;
      await db.update(schema.parties).set({ shareCode: code }).where(eq(schema.parties.id, party.id));
      ctx.invalidateQueries();
      return { code };
    },
  }),

  getCustomerView: defineAction({
    description: "Read-only customer ledger and balance by share code (no login needed).",
    request: z.object({ code: z.string().trim().min(4).max(60) }),
    response: z.object({ found: z.boolean(), shopName: z.string(), partyName: z.string(), balance: z.number(), currency: z.string(), entries: z.array(z.object({ direction: z.enum(["diya", "liya"]), amount: z.number(), detail: z.string(), date: z.string() })) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.parties).where(eq(schema.parties.shareCode, args.code)).limit(1);
      const party = rows[0];
      if (!party || party.deletedAt) return { found: false, shopName: "", partyName: "", balance: 0, currency: "PKR", entries: [] };
      const accRows = await db.select().from(schema.accounts).where(eq(schema.accounts.id, party.accountId)).limit(1);
      const entries = (await db.select().from(schema.khataEntries).where(eq(schema.khataEntries.partyId, party.id)).orderBy(desc(schema.khataEntries.id))).filter((x) => !x.deletedAt);
      const balance = entries.reduce((s, e) => s + (e.direction === "diya" ? e.amount : -e.amount), 0);
      return { found: true, shopName: accRows[0]?.shopName ?? "", partyName: party.name, balance, currency: accRows[0]?.currency ?? "PKR", entries: entries.slice(0, 50).map((e) => ({ direction: e.direction, amount: e.amount, detail: e.detail, date: e.date })) };
    },
  }),

  searchCustomerBalance: defineAction({
    description: "Search the logged-in account's own customers by name (partial, case-insensitive), phone number or customer code, returning matching balances with recent entries. Never returns another shop's customers; the public code view stays code-only.",
    request: z.object({ token: tokenField, query: z.string().trim().min(1).max(100) }),
    response: z.object({
      shopName: z.string(),
      currency: z.string(),
      matches: z.array(z.object({
        partyId: z.number(),
        name: z.string(),
        phone: z.string(),
        balance: z.number(),
        entries: z.array(z.object({ direction: z.enum(["diya", "liya"]), amount: z.number(), detail: z.string(), date: z.string() })),
      })),
    }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const { parties, entries, balance } = await partyBalances(ctx, account.id);
      const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
      const alnum = (s: string) => norm(s).replace(/[^a-z0-9]/g, "");
      const q = norm(args.query);
      const qAlnum = alnum(args.query);
      const qDigits = args.query.replace(/\D/g, "");
      const phoneNeedles = qDigits.length >= 3
        ? [...new Set([qDigits, qDigits.replace(/^0+/, "")])].filter((x) => x.length >= 3)
        : [];
      const scored = parties
        .filter((p) => p.kind === "customer")
        .map((p) => {
          const name = norm(p.name);
          const phoneDigits = p.phone.replace(/\D/g, "");
          const codeAlnum = alnum(p.shareCode);
          let score = -1;
          if (name === q) score = 0;
          else if (name.startsWith(q)) score = 1;
          else if (name.includes(q)) score = 2;
          else if (phoneNeedles.some((n) => phoneDigits.includes(n))) score = 3;
          else if (qAlnum.length >= 4 && codeAlnum && codeAlnum.includes(qAlnum)) score = 4;
          return { p, score };
        })
        .filter((x) => x.score >= 0)
        .sort((a, b) => (a.score - b.score) || a.p.name.localeCompare(b.p.name))
        .slice(0, 20);
      return {
        shopName: account.shopName,
        currency: account.currency,
        matches: scored.map(({ p }) => ({
          partyId: p.id,
          name: p.name,
          phone: p.phone,
          balance: balance.get(p.id) ?? 0,
          entries: entries
            .filter((e) => e.partyId === p.id)
            .slice(0, 50)
            .map((e) => ({ direction: e.direction, amount: e.amount, detail: e.detail, date: e.date })),
        })),
      };
    },
  }),

  parseVoiceEntry: defineAction({
    description: "Parse a spoken/typed sentence like 'Ali ko 5000 udhaar diya' into a khata entry draft for confirmation.",
    request: z.object({ token: tokenField, text: z.string().trim().min(1).max(500), language: languageEnum.default("en") }),
    response: z.object({ partyName: z.string(), partyId: z.number().nullable(), amount: z.number(), direction: z.enum(["diya", "liya"]), detail: z.string() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const { parties } = await partyBalances(ctx, account.id);
      const schemaOut = z.object({ partyName: z.string(), amount: z.number(), direction: z.enum(["diya", "liya"]), detail: z.string() });
      const prompt = `Parse this shopkeeper sentence into a khata (credit ledger) entry. "diya" means gave goods/money on credit (party owes more). "liya" means received payment. Existing parties: ${parties.map((p) => p.name).join(", ") || "(none)"}. Sentence: "${args.text}". Return partyName (match an existing party name if clearly the same person, else the name as spoken), amount as a number, direction, and a short detail.`;
      let parsed: z.infer<typeof schemaOut>;
      const gate = await aiGate(ctx, account);
      if (!gate.key && gate.reason === "limit") throw new Error(aiMsg(AI_LIMIT_MSG, args.language));
      const builtInParse = (): z.infer<typeof schemaOut> | null => {
        const text = args.text;
        const amountMatch = text.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(hazaar|hazar|thousand|lakh|lac)?/i);
        if (!amountMatch) return null;
        let amount = Number(amountMatch[1]);
        const unit = (amountMatch[2] || "").toLowerCase();
        if (unit === "hazaar" || unit === "hazar" || unit === "thousand") amount *= 1000;
        if (unit === "lakh" || unit === "lac") amount *= 100000;
        if (!(amount > 0)) return null;
        const lower = text.toLowerCase();
        const received = /(liya|mila|received|wapas|payment aayi|payment ayi|jama)/.test(lower);
        const gave = /(diya|udhaar|udhar|gave|credit|baqi)/.test(lower);
        const direction = received && !gave ? "liya" as const : "diya" as const;
        const known = parties.find((p) => p.name.trim().length >= 3 && lower.includes(p.name.trim().toLowerCase()));
        let partyName = known?.name ?? "";
        if (!partyName) {
          const m = text.match(/^\s*([A-Za-z][A-Za-z ]{1,40}?)\s+(ko|ne|se|from|to)\b/i);
          partyName = m ? m[1].trim() : "";
        }
        if (!partyName) return null;
        return { partyName, amount, direction, detail: text.trim().slice(0, 120) };
      };
      if (gate.key) {
        try {
          const text = await geminiGenerate(gate.key, `${prompt}\nReply with ONLY a JSON object: {"partyName":"...","amount":0,"direction":"diya","detail":"..."}`);
          parsed = schemaOut.parse(extractJson(text));
        } catch (e) {
          const b = builtInParse();
          if (b) parsed = b;
          else throw new Error(geminiProblemNote(e, args.language));
        }
      } else {
        const b = builtInParse();
        if (b) parsed = b;
        else {
          try {
            parsed = await ctx.inference.complete(prompt, { schema: schemaOut });
          } catch {
            throw new Error(aiMsg(AI_SETUP_MSG, args.language));
          }
        }
      }
      const match = parties.find((p) => p.name.trim().toLowerCase() === parsed.partyName.trim().toLowerCase());
      return { partyName: parsed.partyName, partyId: match?.id ?? null, amount: parsed.amount, direction: parsed.direction, detail: parsed.detail };
    },
  }),

  analyzeBill: defineAction({
    description: "Extract items and amounts from a bill photo into a draft for confirmation (app-level Gemini key, else built-in AI).",
    request: z.object({ token: tokenField, dataBase64: z.string().min(10).max(8000000), mimeType: z.string().max(40), language: languageEnum.default("en") }),
    response: z.object({ customerName: z.string(), items: z.array(z.object({ name: z.string(), qty: z.number(), rate: z.number() })), total: z.number(), note: z.string() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      if (args.mimeType !== "image/jpeg" && args.mimeType !== "image/png") throw new Error("Please upload a JPG or PNG bill photo.");
      const schemaOut = z.object({ customerName: z.string(), items: z.array(z.object({ name: z.string(), qty: z.number(), rate: z.number() })), total: z.number(), note: z.string() });
      const prompt = "Read this bill/invoice photo. Extract customer name if visible (else empty), line items with name, quantity and rate/price each, the total amount, and a short note. Do not invent items that are not visible.";
      const gate = await aiGate(ctx, account);
      if (!gate.key && gate.reason === "limit") throw new Error(aiMsg(AI_LIMIT_MSG, args.language));
      if (gate.key) {
        try {
          const text = await geminiGenerate(gate.key, `${prompt}\nReply with ONLY a JSON object: {"customerName":"...","items":[{"name":"...","qty":1,"rate":0}],"total":0,"note":"..."}`, { dataBase64: args.dataBase64, mimeType: args.mimeType });
          return schemaOut.parse(extractJson(text));
        } catch (e) {
          throw new Error(geminiProblemNote(e, args.language));
        }
      }
      try {
        return await ctx.inference.complete(prompt, { schema: schemaOut, images: [{ dataBase64: args.dataBase64, mimeType: args.mimeType as "image/jpeg" | "image/png" }] });
      } catch {
        throw new Error(aiMsg(AI_SETUP_MSG, args.language));
      }
    },
  }),

  setAppPin: defineAction({
    description: "Set or change the optional 4-digit app PIN lock (empty pin removes it).",
    request: z.object({ token: tokenField, pin: z.string().regex(/^(\d{4})?$/, "PIN must be exactly 4 digits.") }),
    response: z.object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const salt = args.pin ? crypto.randomUUID() : "";
      const appPinHash = args.pin ? await sha256(`${salt}:${args.pin}`) : "";
      const updated = await db.update(schema.accounts)
        .set({ appPinHash, appPinSalt: salt, appPinAttempts: 0, appPinLockedUntil: 0 })
        .where(eq(schema.accounts.id, account.id)).returning();
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, updated[0] ?? account) };
    },
  }),

  verifyAppPin: defineAction({
    description: "Verify the 4-digit app PIN to unlock the app. Five wrong tries lock PIN entry for 5 minutes (lockedSeconds says how long is left); Forgot PIN email/Google recovery still works during the lock.",
    request: z.object({ token: tokenField, pin: z.string().regex(/^\d{4}$/) }),
    response: z.object({ ok: z.boolean(), lockedSeconds: z.number() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      if (!account.appPinHash) return { ok: true, lockedSeconds: 0 };
      const nowSec = Math.floor(Date.now() / 1000);
      const lockedUntil = account.appPinLockedUntil ?? 0;
      if (lockedUntil > nowSec) return { ok: false, lockedSeconds: lockedUntil - nowSec };
      const ok = timingSafeEqual(await sha256(`${account.appPinSalt}:${args.pin}`), account.appPinHash);
      const db = ctx.db<typeof schema>();
      if (ok) {
        if ((account.appPinAttempts ?? 0) > 0 || lockedUntil) {
          await db.update(schema.accounts).set({ appPinAttempts: 0, appPinLockedUntil: 0 })
            .where(eq(schema.accounts.id, account.id));
        }
        return { ok: true, lockedSeconds: 0 };
      }
      const attempts = (account.appPinAttempts ?? 0) + 1;
      const lock = attempts >= PIN_MAX_ATTEMPTS;
      await db.update(schema.accounts)
        .set({ appPinAttempts: lock ? 0 : attempts, appPinLockedUntil: lock ? nowSec + PIN_LOCK_SECONDS : 0 })
        .where(eq(schema.accounts.id, account.id));
      return { ok: false, lockedSeconds: lock ? PIN_LOCK_SECONDS : 0 };
    },
  }),

  requestPinReset: defineAction({
    description: "Forgot PIN step 1 (signed-in account, PIN lock screen): email a 6-digit code (valid 15 minutes, hashed, 60-second cooldown, max 5 per hour) to the account's own email so the user can set a new app PIN. configured=false means the owner has not set up email yet — the app then offers account-password or Google verification instead. The old PIN is never shown or emailed.",
    request: z.object({ token: tokenField }),
    response: z.object({ ok: z.boolean(), configured: z.boolean(), emailHint: z.string() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const emailHint = maskEmail(account.email);
      const config = await emailConfig(ctx);
      if (!emailConfigured(config)) return { ok: true, configured: false, emailHint };
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      const recent = (await db.select().from(schema.pinResets)
        .where(eq(schema.pinResets.accountId, account.id))
        .orderBy(desc(schema.pinResets.id))).slice(0, 20);
      const lastHour = recent.filter((r) => now - new Date(r.createdAt).getTime() < 60 * 60 * 1000);
      const latest = recent[0];
      if (lastHour.length >= RESET_MAX_PER_HOUR
          || (latest && now - new Date(latest.createdAt).getTime() < RESET_COOLDOWN_MS)) {
        return { ok: true, configured: true, emailHint };
      }
      await db.update(schema.pinResets).set({ usedAt: new Date(now) })
        .where(eq(schema.pinResets.accountId, account.id));
      const code = String((crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) % 1_000_000).padStart(6, "0");
      const inserted = await db.insert(schema.pinResets).values({
        accountId: account.id, email: account.email,
        codeHash: await sha256(`pin:${account.id}:${code}`),
        expiresAt: new Date(now + RESET_CODE_TTL_MS),
      }).returning();
      try {
        await sendEmail(ctx, account.email, account.name, "Your SmartKhata PIN reset code",
          `Assalam-o-Alaikum ${account.name},\n\nYour SmartKhata app PIN reset code is: ${code}\n\nIt works for 15 minutes and can be used once to set a new app PIN. It does not change your account password.\n\nIf you did not ask for this, ignore this email — your PIN stays unchanged.\n\n— SmartKhata`);
      } catch {
        const row = inserted[0];
        if (row) await db.update(schema.pinResets).set({ usedAt: new Date() })
          .where(eq(schema.pinResets.id, row.id));
      }
      return { ok: true, configured: true, emailHint };
    },
  }),

  resetAppPin: defineAction({
    description: "Forgot PIN step 2: verify the emailed 6-digit code and set a new 4-digit app PIN. Wrong/expired codes get one generic error; max 5 attempts per code. This only changes the app PIN lock, never the account password or staff PINs.",
    request: z.object({
      token: tokenField,
      code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your email."),
      newPin: z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits."),
    }),
    response: z.object({ ok: z.boolean(), account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const generic = new Error("That code is wrong or has expired. Please request a new code.");
      const row = (await db.select().from(schema.pinResets)
        .where(eq(schema.pinResets.accountId, account.id))
        .orderBy(desc(schema.pinResets.id)).limit(1))[0];
      if (!row || !row.codeHash || row.usedAt
          || new Date(row.expiresAt).getTime() <= Date.now()
          || row.attempts >= RESET_MAX_ATTEMPTS) {
        throw generic;
      }
      const hash = await sha256(`pin:${account.id}:${args.code}`);
      if (!timingSafeEqual(hash, row.codeHash)) {
        const attempts = row.attempts + 1;
        await db.update(schema.pinResets)
          .set({ attempts, ...(attempts >= RESET_MAX_ATTEMPTS ? { usedAt: new Date() } : {}) })
          .where(eq(schema.pinResets.id, row.id));
        throw generic;
      }
      await db.update(schema.pinResets).set({ usedAt: new Date() })
        .where(eq(schema.pinResets.accountId, account.id));
      const salt = crypto.randomUUID();
      const updated = await db.update(schema.accounts)
        .set({ appPinHash: await sha256(`${salt}:${args.newPin}`), appPinSalt: salt, appPinAttempts: 0, appPinLockedUntil: 0 })
        .where(eq(schema.accounts.id, account.id)).returning();
      ctx.invalidateQueries();
      return { ok: true, account: await accountOut(ctx, updated[0] ?? account) };
    },
  }),

  resetAppPinWithPassword: defineAction({
    description: "Forgot PIN fallback (email not set up, or user prefers it): verify the account password and set a new 4-digit app PIN. Wrong passwords share the PIN lockout counter (5 wrong tries lock PIN entry for 5 minutes). Google-only accounts have no usable password — they use the email code or Google verification.",
    request: z.object({
      token: tokenField,
      password: z.string().min(1).max(72),
      newPin: z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits."),
    }),
    response: z.object({ ok: z.boolean(), account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const nowSec = Math.floor(Date.now() / 1000);
      if ((account.appPinLockedUntil ?? 0) > nowSec) {
        throw new Error("Too many wrong tries. Please wait a few minutes, or use the email code / Google option.");
      }
      const hash = await sha256(`${account.salt}:${args.password}`);
      if (!timingSafeEqual(hash, account.passwordHash)) {
        const attempts = (account.appPinAttempts ?? 0) + 1;
        const lock = attempts >= PIN_MAX_ATTEMPTS;
        await db.update(schema.accounts)
          .set({ appPinAttempts: lock ? 0 : attempts, appPinLockedUntil: lock ? nowSec + PIN_LOCK_SECONDS : 0 })
          .where(eq(schema.accounts.id, account.id));
        throw new Error("That password is wrong. Please try again, or use the email code / Google option.");
      }
      const salt = crypto.randomUUID();
      const updated = await db.update(schema.accounts)
        .set({ appPinHash: await sha256(`${salt}:${args.newPin}`), appPinSalt: salt, appPinAttempts: 0, appPinLockedUntil: 0 })
        .where(eq(schema.accounts.id, account.id)).returning();
      ctx.invalidateQueries();
      return { ok: true, account: await accountOut(ctx, updated[0] ?? account) };
    },
  }),

  resetAppPinWithGoogle: defineAction({
    description: "Forgot PIN fallback: verify a fresh Google sign-in for this same account (linked Google account, or verified Google email matching the account email) and set a new 4-digit app PIN.",
    request: z.object({
      token: tokenField,
      credential: z.string().trim().min(20).max(4000),
      newPin: z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits."),
    }),
    response: z.object({ ok: z.boolean(), account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const clientId = await appGoogleClientId(ctx);
      if (!clientId) throw new Error("Google login is not set up yet. Please use the email code or your account password.");
      const profile = await verifyGoogleIdToken(args.credential, clientId);
      const sameGoogle = Boolean(account.googleSub) && profile.sub === account.googleSub;
      const sameEmail = !account.googleSub && profile.email === account.email;
      if (!sameGoogle && !sameEmail) {
        throw new Error("That Google account does not match this SmartKhata account. Please use the email code or your account password.");
      }
      const db = ctx.db<typeof schema>();
      const salt = crypto.randomUUID();
      const updated = await db.update(schema.accounts)
        .set({
          appPinHash: await sha256(`${salt}:${args.newPin}`), appPinSalt: salt,
          appPinAttempts: 0, appPinLockedUntil: 0,
          ...(sameEmail ? { googleSub: profile.sub } : {}),
        })
        .where(eq(schema.accounts.id, account.id)).returning();
      ctx.invalidateQueries();
      return { ok: true, account: await accountOut(ctx, updated[0] ?? account) };
    },
  }),

  setPartyPhoto: defineAction({
    description: "Upload or remove a customer/supplier photo (stored as an owned blob; empty data removes it).",
    request: z.object({ token: tokenField, partyId: z.number().int().positive(), dataBase64: z.string().max(3000000).default(""), mimeType: z.string().max(40).default("image/jpeg") }),
    response: z.object({ photoUrl: z.string() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.parties).where(and(eq(schema.parties.id, args.partyId), eq(schema.parties.accountId, account.id))).limit(1);
      const party = rows[0];
      if (!party) throw new Error("Party not found.");
      if (!args.dataBase64) {
        if (party.photoBlobKey) { try { await ctx.blobs.delete(party.photoBlobKey); } catch { /* ignore */ } }
        await db.update(schema.parties).set({ photoBlobKey: "" }).where(eq(schema.parties.id, party.id));
        ctx.invalidateQueries();
        return { photoUrl: "" };
      }
      if (args.mimeType !== "image/jpeg" && args.mimeType !== "image/png" && args.mimeType !== "image/webp") throw new Error("Please upload a JPG or PNG photo.");
      const binary = atob(args.dataBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const ext = args.mimeType === "image/png" ? "png" : args.mimeType === "image/webp" ? "webp" : "jpg";
      const key = `party-photos/${account.id}-${party.id}-${crypto.randomUUID()}.${ext}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      if (party.photoBlobKey) { try { await ctx.blobs.delete(party.photoBlobKey); } catch { /* ignore */ } }
      await db.update(schema.parties).set({ photoBlobKey: key }).where(eq(schema.parties.id, party.id));
      ctx.invalidateQueries();
      return { photoUrl: await partyPhotoUrl(ctx, key) };
    },
  }),

  storePdfForDownload: defineAction({
    description: "Store a generated invoice/khata PDF in the account's own blob storage and return a real download URL (phone webviews silently block blob: downloads and file sharing, so the buttons need an https link as a reliable path).",
    request: z.object({
      token: tokenField,
      filename: z.string().trim().min(1).max(120),
      dataBase64: z.string().min(100).max(12000000),
    }),
    response: z.object({ url: z.string(), filename: z.string() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const binary = atob(args.dataBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const head = String.fromCharCode(...bytes.subarray(0, 5));
      if (head !== "%PDF-") throw new Error("That file is not a PDF.");
      const safeName = (args.filename.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "smartkhata.pdf")
        .slice(0, 80);
      const filename = safeName.toLowerCase().endsWith(".pdf") ? safeName : `${safeName}.pdf`;
      const key = `pdf-downloads/${account.id}/${crypto.randomUUID()}-${filename}`;
      // Public blob: the returned link is sent to the customer on
      // WhatsApp and must open the PDF with no login. The key carries
      // a random UUID, so the link is unguessable.
      await ctx.blobs.put(key, bytes, { contentType: "application/pdf", public: true });
      // Keep only this account's most recent few stored PDFs.
      try {
        const mine = (await ctx.blobs.list(`pdf-downloads/${account.id}/`))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        for (const old of mine.slice(8)) {
          try { await ctx.blobs.delete(old.key); } catch { /* ignore */ }
        }
      } catch { /* cleanup is best-effort */ }
      // Public blob URL: opens the PDF with no login, so the link can
      // be sent to the customer on WhatsApp. 7 days gives the customer
      // time to open it; only the account's most recent PDFs are kept.
      const url = await ctx.blobs.getUrl(key, { expiresInSeconds: 604800, public: true });
      return { url, filename };
    },
  }),

  toggleStockFavorite: defineAction({
    description: "Mark or unmark a stock item as favorite (favorites appear as one-tap chips on invoices).",
    request: z.object({ token: tokenField, id: z.number().int().positive(), isFavorite: z.boolean() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.update(schema.stockItems).set({ isFavorite: args.isFavorite ? 1 : 0 }).where(and(eq(schema.stockItems.id, args.id), eq(schema.stockItems.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),


  applyFinance: defineAction({
    description: "Save a stock-finance or utility-bill-finance application. Financing activates when a lending partner is connected; this records the application with applied/coming-soon status, no approval is promised.",
    request: z.object({
      token: tokenField,
      kind: z.enum(["stock", "utility"]),
      businessName: z.string().trim().min(1).max(120),
      amount: z.number().positive().max(1000000000),
      purpose: z.string().trim().max(300).default(""),
      billType: z.string().trim().max(60).default(""),
    }),
    response: z.object({ id: z.number(), status: z.string() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const inserted = await db.insert(schema.financeApplications).values({
        accountId: account.id, kind: args.kind, businessName: args.businessName,
        amount: args.amount, purpose: args.purpose, billType: args.billType, status: "applied",
      }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0, status: "applied" };
    },
  }),

  listFinanceApplications: defineAction({
    description: "List saved financing applications with their status.",
    request: z.object({ token: tokenField }),
    response: z.object({ applications: z.array(z.object({
      id: z.number(), kind: z.enum(["stock", "utility"]), businessName: z.string(),
      amount: z.number(), purpose: z.string(), billType: z.string(), status: z.string(),
      createdAt: z.number(),
    })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.financeApplications)
        .where(eq(schema.financeApplications.accountId, account.id))
        .orderBy(desc(schema.financeApplications.id));
      return { applications: rows.map((r) => ({
        id: r.id, kind: r.kind, businessName: r.businessName, amount: r.amount,
        purpose: r.purpose, billType: r.billType, status: r.status,
        createdAt: r.createdAt.getTime(),
      })) };
    },
  }),

  listRecycleBin: defineAction({
    description: "List deleted customers/suppliers, khata entries and invoices waiting in the Recycle Bin.",
    request: z.object({ token: tokenField }),
    response: z.object({ items: z.array(z.object({
      kind: z.enum(["party", "entry", "invoice"]), id: z.number(), title: z.string(),
      detail: z.string(), amount: z.number(), deletedAt: z.number(),
    })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const parties = await db.select().from(schema.parties).where(eq(schema.parties.accountId, account.id));
      const entries = await db.select().from(schema.khataEntries).where(eq(schema.khataEntries.accountId, account.id));
      const invoices = await db.select().from(schema.invoices).where(eq(schema.invoices.accountId, account.id));
      const partyName = new Map(parties.map((x) => [x.id, x.name]));
      const items: { kind: "party" | "entry" | "invoice"; id: number; title: string; detail: string; amount: number; deletedAt: number }[] = [];
      for (const x of parties) if (x.deletedAt) items.push({ kind: "party", id: x.id, title: x.name, detail: x.kind, amount: 0, deletedAt: x.deletedAt.getTime() });
      for (const x of entries) if (x.deletedAt) items.push({ kind: "entry", id: x.id, title: partyName.get(x.partyId) ?? "—", detail: `${x.direction === "diya" ? "Gave" : "Received"} • ${x.date}${x.detail ? ` • ${x.detail}` : ""}`, amount: x.amount, deletedAt: x.deletedAt.getTime() });
      for (const x of invoices) if (x.deletedAt) items.push({ kind: "invoice", id: x.id, title: `Invoice #${x.number} — ${x.customerName}`, detail: x.date, amount: x.total, deletedAt: x.deletedAt.getTime() });
      items.sort((a, b) => b.deletedAt - a.deletedAt);
      return { items };
    },
  }),

  restoreRecycleItem: defineAction({
    description: "Restore a deleted party, khata entry or invoice from the Recycle Bin.",
    request: z.object({ token: tokenField, kind: z.enum(["party", "entry", "invoice"]), id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      if (args.kind === "party") {
        await db.update(schema.parties).set({ deletedAt: null })
          .where(and(eq(schema.parties.id, args.id), eq(schema.parties.accountId, account.id)));
      } else if (args.kind === "entry") {
        await db.update(schema.khataEntries).set({ deletedAt: null })
          .where(and(eq(schema.khataEntries.id, args.id), eq(schema.khataEntries.accountId, account.id)));
      } else {
        await db.update(schema.invoices).set({ deletedAt: null })
          .where(and(eq(schema.invoices.id, args.id), eq(schema.invoices.accountId, account.id)));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  purgeRecycleItem: defineAction({
    description: "Permanently delete a party (with entries), khata entry or invoice from the Recycle Bin.",
    request: z.object({ token: tokenField, kind: z.enum(["party", "entry", "invoice"]), id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      if (args.kind === "party") {
        const rows = await db.select().from(schema.parties)
          .where(and(eq(schema.parties.id, args.id), eq(schema.parties.accountId, account.id))).limit(1);
        const party = rows[0];
        if (party?.photoBlobKey) { try { await ctx.blobs.delete(party.photoBlobKey); } catch { /* ignore */ } }
        await db.delete(schema.khataEntries)
          .where(and(eq(schema.khataEntries.partyId, args.id), eq(schema.khataEntries.accountId, account.id)));
        await db.delete(schema.parties)
          .where(and(eq(schema.parties.id, args.id), eq(schema.parties.accountId, account.id)));
      } else if (args.kind === "entry") {
        await db.delete(schema.khataEntries)
          .where(and(eq(schema.khataEntries.id, args.id), eq(schema.khataEntries.accountId, account.id)));
      } else {
        await db.delete(schema.invoices)
          .where(and(eq(schema.invoices.id, args.id), eq(schema.invoices.accountId, account.id)));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  creditCheck: defineAction({
    description: "Customer payment-behaviour scores computed from this account's own khata history: total credit, repaid, on-time vs overdue dues and current balance. Bureau credit check needs a partner and is not included.",
    request: z.object({ token: tokenField, today: dateField }),
    response: z.object({ customers: z.array(z.object({
      partyId: z.number(), name: z.string(), phone: z.string(), photoUrl: z.string(),
      score: z.number(), grade: z.string(), totalCredit: z.number(), totalRepaid: z.number(),
      balance: z.number(), overdueCount: z.number(), overdueAmount: z.number(),
      dueCount: z.number(), entryCount: z.number(), lastDate: z.string(),
    })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const { parties, entries, balance, entryCount, lastDate } = await partyBalances(ctx, account.id);
      const customers = [];
      for (const party of parties) {
        const mine = entries.filter((e) => e.partyId === party.id);
        const totalCredit = mine.filter((e) => e.direction === "diya").reduce((sum, e) => sum + e.amount, 0);
        const totalRepaid = mine.filter((e) => e.direction === "liya").reduce((sum, e) => sum + e.amount, 0);
        const dues = mine.filter((e) => e.direction === "diya" && e.dueDate);
        const overdue = dues.filter((e) => e.dueDate < args.today && (balance.get(party.id) ?? 0) > 0);
        const bal = balance.get(party.id) ?? 0;
        // Behaviour score 0-100 from own khata only: repayment ratio is the
        // base; overdue dues and a long-standing balance pull it down.
        let score: number;
        if (totalCredit <= 0) score = 50;
        else {
          const repaidRatio = Math.min(1, totalRepaid / totalCredit);
          score = Math.round(35 + repaidRatio * 60);
          score -= Math.min(25, overdue.length * 8);
          if (bal > 0 && overdue.length > 0) score -= 10;
          score = Math.max(5, Math.min(98, score));
        }
        const grade = totalCredit <= 0 ? "new" : score >= 80 ? "excellent" : score >= 60 ? "good" : score >= 40 ? "average" : "risky";
        customers.push({
          partyId: party.id, name: party.name, phone: party.phone,
          photoUrl: await partyPhotoUrl(ctx, party.photoBlobKey),
          score, grade, totalCredit, totalRepaid, balance: bal,
          overdueCount: overdue.length,
          overdueAmount: overdue.reduce((sum, e) => sum + e.amount, 0),
          dueCount: dues.length, entryCount: entryCount.get(party.id) ?? 0,
          lastDate: lastDate.get(party.id) ?? "",
        });
      }
      customers.sort((a, b) => b.totalCredit - a.totalCredit);
      return { customers };
    },
  }),
} satisfies ActionsModule;
