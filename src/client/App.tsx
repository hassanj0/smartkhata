import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { OFFLINE_EVENT, SafeAreaTopScrim, fileToBase64, flushOfflineQueue, offlineQueue, removeQueuedByTempId, type QueuedItem } from "./shim";
import {
ArrowDownLeft, ArrowLeft, ArrowUpRight, BarChart3, Barcode, BookOpenText, Bot,
Building2, Calculator, Camera, Check, ChevronDown, ChevronRight, ContactRound, Copy, Delete, Download, Eye, EyeOff, FileText, Gauge, HandCoins, Home, Landmark,
Languages, Laptop, Mail, LayoutDashboard, Lock, LogOut, MessageCircle, Mic, MonitorSmartphone, Moon, Package, Palette, Pencil, Plus, Printer, QrCode, ReceiptText, RefreshCw,
RotateCcw, Search, Send, Settings, Share2, ShieldCheck, Smartphone, Sparkles, Star, Store, Sun, Trash2, Undo2, UserRound,
Users, Wallet, Wifi, WifiOff, X, Zap,
} from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { actionFields } from "./shim";
import type { Actions } from "../server/actions";
import { api, type ApiResponse } from "./api";
import { LANGUAGES, fill, isLang, langMeta, translate, type DictKey, type ExtraKey, type Lang } from "./i18n";
import QRCode from "qrcode";
import { logoFull, logoMark } from "./logoAssets";
import { PRIVACY_SECTIONS, PRIVACY_UPDATED, PRIVACY_URL } from "./privacyContent";
import { assertPdfBlob, assertPhotoBlob, blobToBase64, buildInvoiceImage, buildInvoicePdf, buildKhataImage, buildKhataPdf, clickDownloadLink, createPdfFile, createPhotoFile, downloadBlob, pdfFileShareUnsupportedReason, sharePdfAndPhoto, sharePdfFile } from "./pdfShare";

const FIELDS = actionFields<typeof Actions>();

type Account = NonNullable<ApiResponse<typeof api, "me">["account"]>;
type Invoice = ApiResponse<typeof api, "listInvoices">["invoices"][number];
type InvoiceItem = Invoice["items"][number];
type Unit = InvoiceItem["unit"];
type ThemeName = Invoice["theme"];
type BusinessType = Account["businessType"];
type TKey = DictKey | ExtraKey;

const TOKEN_KEY = "smartkhata-token";
const THEME_KEY = "smartkhata-app-theme";
const LANG_KEY = "smartkhata-language";
const SHOP_KEY = "smartkhata-shop";
const CACHE_KEY = "smartkhata-query-cache";

const APP_THEMES = [
  { value: "hara", labelKey: "themeGreen" as TKey, swatch: "linear-gradient(135deg,#12834c,#064e2a 62%,#f2b33d 135%)" },
  { value: "royal", labelKey: "themeRoyal" as TKey, swatch: "linear-gradient(135deg,#3b82f6,#1e3a8a 70%,#f2b33d 140%)" },
  { value: "sunset", labelKey: "themeSunset" as TKey, swatch: "linear-gradient(135deg,#fb923c,#9a3412 72%,#f2b33d 140%)" },
  { value: "gulabi", labelKey: "themeRose" as TKey, swatch: "linear-gradient(135deg,#f472b6,#9d174d 72%,#f2b33d 145%)" },
  { value: "sunehra", labelKey: "themeGold" as TKey, swatch: "linear-gradient(135deg,#f7c948,#b45309 68%,#064e2a 145%)" },
] as const;
type AppTheme = (typeof APP_THEMES)[number]["value"];

const CURRENCIES = [
  { code: "PKR", symbol: "Rs", label: "PKR — Pakistani Rupee (Rs)", decimals: 2 },
  { code: "AED", symbol: "د.إ", label: "AED — UAE Dirham (د.إ)", decimals: 2 },
  { code: "SAR", symbol: "ر.س", label: "SAR — Saudi Riyal (ر.س)", decimals: 2 },
  { code: "QAR", symbol: "ر.ق", label: "QAR — Qatari Riyal (ر.ق)", decimals: 2 },
  { code: "KWD", symbol: "د.ك", label: "KWD — Kuwaiti Dinar (د.ك)", decimals: 3 },
  { code: "OMR", symbol: "ر.ع.", label: "OMR — Omani Rial (ر.ع.)", decimals: 3 },
  { code: "BHD", symbol: "د.ب", label: "BHD — Bahraini Dinar (د.ب)", decimals: 3 },
  { code: "USD", symbol: "$", label: "USD — US Dollar ($)", decimals: 2 },
  { code: "GBP", symbol: "£", label: "GBP — British Pound (£)", decimals: 2 },
  { code: "EUR", symbol: "€", label: "EUR — Euro (€)", decimals: 2 },
  { code: "INR", symbol: "₹", label: "INR — Indian Rupee (₹)", decimals: 2 },
  { code: "BDT", symbol: "৳", label: "BDT — Bangladeshi Taka (৳)", decimals: 2 },
  { code: "AFN", symbol: "؋", label: "AFN — Afghan Afghani (؋)", decimals: 2 },
  { code: "TRY", symbol: "₺", label: "TRY — Turkish Lira (₺)", decimals: 2 },
  { code: "MYR", symbol: "RM", label: "MYR — Malaysian Ringgit (RM)", decimals: 2 },
  { code: "IDR", symbol: "Rp", label: "IDR — Indonesian Rupiah (Rp)", decimals: 2 },
  { code: "CNY", symbol: "¥", label: "CNY — Chinese Yuan (¥)", decimals: 2 },
  { code: "RUB", symbol: "₽", label: "RUB — Russian Ruble (₽)", decimals: 2 },
] as const;
const currencySymbol = (code: string) => CURRENCIES.find((c) => c.code === code)?.symbol ?? code;
const currencyDecimals = (code: string) => CURRENCIES.find((c) => c.code === code)?.decimals ?? 2;

/* Countries: Pakistan (default), the Gulf (Khaleeji) states, and the other
   countries whose languages the app already supports. Choosing a country
   sets the phone code, default currency and default VAT rate. */
const COUNTRIES = [
  { code: "PK", name: "Pakistan", nameAr: "باكستان", flag: "🇵🇰", dial: "92", currency: "PKR", taxRate: 0, gulf: false },
  { code: "AE", name: "UAE (Dubai)", nameAr: "الإمارات (دبي)", flag: "🇦🇪", dial: "971", currency: "AED", taxRate: 5, gulf: true },
  { code: "SA", name: "Saudi Arabia", nameAr: "السعودية", flag: "🇸🇦", dial: "966", currency: "SAR", taxRate: 15, gulf: true },
  { code: "QA", name: "Qatar", nameAr: "قطر", flag: "🇶🇦", dial: "974", currency: "QAR", taxRate: 0, gulf: true },
  { code: "KW", name: "Kuwait", nameAr: "الكويت", flag: "🇰🇼", dial: "965", currency: "KWD", taxRate: 0, gulf: true },
  { code: "OM", name: "Oman", nameAr: "عُمان", flag: "🇴🇲", dial: "968", currency: "OMR", taxRate: 5, gulf: true },
  { code: "BH", name: "Bahrain", nameAr: "البحرين", flag: "🇧🇭", dial: "973", currency: "BHD", taxRate: 10, gulf: true },
  { code: "IN", name: "India", nameAr: "الهند", flag: "🇮🇳", dial: "91", currency: "INR", taxRate: 0, gulf: false },
  { code: "BD", name: "Bangladesh", nameAr: "بنغلاديش", flag: "🇧🇩", dial: "880", currency: "BDT", taxRate: 0, gulf: false },
  { code: "AF", name: "Afghanistan", nameAr: "أفغانستان", flag: "🇦🇫", dial: "93", currency: "AFN", taxRate: 0, gulf: false },
  { code: "TR", name: "Türkiye", nameAr: "تركيا", flag: "🇹🇷", dial: "90", currency: "TRY", taxRate: 0, gulf: false },
  { code: "MY", name: "Malaysia", nameAr: "ماليزيا", flag: "🇲🇾", dial: "60", currency: "MYR", taxRate: 0, gulf: false },
  { code: "ID", name: "Indonesia", nameAr: "إندونيسيا", flag: "🇮🇩", dial: "62", currency: "IDR", taxRate: 0, gulf: false },
] as const;
type CountryCode = (typeof COUNTRIES)[number]["code"];
const countryOf = (code: string) => COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0];
const isGulf = (code: string) => countryOf(code).gulf;

/* Split a stored phone into (country, local digits). Stored numbers are
   canonical "+971501234567"; legacy local numbers ("0300-…") belong to the
   account's country. */
function parsePhone(value: string, defaultCountry: string): { country: CountryCode; local: string } {
  const raw = value.trim();
  const digits = raw.replace(/\D/g, "");
  if (raw.startsWith("+") || digits.startsWith("00")) {
    const intl = digits.startsWith("00") ? digits.slice(2) : digits;
    const match = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length).find((c) => intl.startsWith(c.dial));
    if (match) return { country: match.code, local: intl.slice(match.dial.length) };
    return { country: countryOf(defaultCountry).code, local: intl };
  }
  if (digits && COUNTRIES.some((c) => digits.startsWith(c.dial) && digits.length > c.dial.length + 6 && !digits.startsWith("0"))) {
    const match = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length).find((c) => digits.startsWith(c.dial));
    if (match && match.code === defaultCountry) return { country: match.code, local: digits.slice(match.dial.length) };
  }
  return { country: countryOf(defaultCountry).code, local: digits.replace(/^0+/, "") };
}
const composePhone = (country: string, local: string): string => {
  const digits = local.replace(/\D/g, "").replace(/^0+/, "");
  return digits ? `+${countryOf(country).dial}${digits}` : "";
};

/* Units for stock, invoice and quotation items. Existing values are kept
   (old data stays valid) and merged with the owner's full unit list —
   pieces, bags, bundle, kg, gram, milligram, litre, meter, tola, foot,
   box, packet, carton, dozen, rim, bottles, pound, roll, gallon,
   quarter, can, than, mann, ton, crate, yards, hours, quintal — plus
   quantity, ml and sq. feet. Users can also add their own custom unit
   (name + short code), saved per account; items store it as
   "Name (code)" so print/PDF/WhatsApp always show it. */
const UNITS: { value: string; name: string; code: string; labelKey: TKey }[] = [
  { value: "qty", name: "Quantity", code: "qty", labelKey: "unitQty" },
  { value: "piece", name: "Pieces", code: "pcs", labelKey: "unitPiece" },
  { value: "bag", name: "Bags", code: "bags", labelKey: "unitBag" },
  { value: "bundle", name: "Bundle", code: "bdl", labelKey: "unitBundle" },
  { value: "kg", name: "Kilogram", code: "kg", labelKey: "unitKg" },
  { value: "gram", name: "Gram", code: "gm", labelKey: "unitGram" },
  { value: "milligram", name: "Milligram", code: "mg", labelKey: "unitMilligram" },
  { value: "liter", name: "Litre", code: "ltr", labelKey: "unitLiter" },
  { value: "ml", name: "Milliliter", code: "ml", labelKey: "unitMl" },
  { value: "meter", name: "Meter", code: "m", labelKey: "unitMeter" },
  { value: "tola", name: "Tola", code: "tola", labelKey: "unitTola" },
  { value: "feet", name: "Foot", code: "ft", labelKey: "unitFeet" },
  { value: "sqft", name: "Sq. Feet", code: "sqft", labelKey: "unitSqft" },
  { value: "box", name: "Box", code: "box", labelKey: "unitBox" },
  { value: "packet", name: "Packet", code: "pkt", labelKey: "unitPacket" },
  { value: "carton", name: "Carton", code: "ctn", labelKey: "unitCarton" },
  { value: "dozen", name: "Dozen", code: "dzn", labelKey: "unitDozen" },
  { value: "rim", name: "Rim", code: "rim", labelKey: "unitRim" },
  { value: "bottles", name: "Bottles", code: "btl", labelKey: "unitBottles" },
  { value: "pound", name: "Pound", code: "lbs", labelKey: "unitPound" },
  { value: "roll", name: "Roll", code: "roll", labelKey: "unitRoll" },
  { value: "gallon", name: "Gallon", code: "gln", labelKey: "unitGallon" },
  { value: "quarter", name: "Quarter", code: "qtr", labelKey: "unitQuarter" },
  { value: "can", name: "Can", code: "can", labelKey: "unitCan" },
  { value: "than", name: "Than", code: "than", labelKey: "unitThan" },
  { value: "mann", name: "Mann", code: "mann", labelKey: "unitMann" },
  { value: "ton", name: "Ton", code: "ton", labelKey: "unitTon" },
  { value: "crate", name: "Crate", code: "crt", labelKey: "unitCrate" },
  { value: "yards", name: "Yards", code: "yd", labelKey: "unitYards" },
  { value: "hours", name: "Hours", code: "hrs", labelKey: "unitHours" },
  { value: "quintal", name: "Quintal", code: "qtl", labelKey: "unitQuintal" },
];
type Translate = (key: TKey, vars?: Record<string, string>) => string;
// Short label shown next to quantities (stock list, invoice, print, PDF,
// WhatsApp). Custom units are stored as "Name (code)" and shown as-is.
function unitLabelOf(t: Translate, u: string): string {
  const def = UNITS.find((x) => x.value === u);
  return def ? t(def.labelKey) : u;
}
// Chip label in the picker: "Tola (tola)", "Kilogram (kg)"…
function unitChipLabel(t: Translate, lang: Lang, u: { name: string; code: string; labelKey?: TKey }): string {
  const name = u.labelKey && lang !== "en" && lang !== "roman-ur" ? t(u.labelKey) : u.name;
  return `${name} (${u.code})`;
}
const BUSINESS_TYPES: { value: BusinessType; labelKey: TKey }[] = [
  { value: "shopkeeper", labelKey: "shopkeeper" }, { value: "wholesaler", labelKey: "wholesaler" },
  { value: "trader", labelKey: "trader" }, { value: "manufacturer", labelKey: "manufacturer" },
  { value: "other", labelKey: "other" },
];

type StaffMode = { name: string; permissions: Record<string, boolean> } | null;

type AppCtx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TKey, vars?: Record<string, string>) => string;
  money: (n: number) => string;
  currency: string;
  sym: string;
  country: string;
  shopId: number;
  setShopId: (id: number) => void;
  staff: StaffMode;
  account: Account | null;
  can: (key: string) => boolean;
  online: boolean;
  showUndo: (label: string, undo: () => Promise<void>) => void;
};
const Ctx = createContext<AppCtx>({
  lang: "en", setLang: () => {}, t: (k) => translate("en", k),
  money: (n) => `Rs ${n}`, currency: "PKR", sym: "Rs", country: "PK", shopId: 0, setShopId: () => {},
  staff: null, account: null, can: () => true, online: true, showUndo: () => {},
});
const useApp = () => useContext(Ctx);

function moneyFmt(n: number, currency: string): string {
  const decimals = currencyDecimals(currency);
  const factor = 10 ** decimals;
  const rounded = Math.round(n * factor) / factor;
  // Lakh grouping for PKR/INR/BDT; thousand grouping for Gulf and others.
  const locale = ["PKR", "INR", "BDT"].includes(currency) ? "en-IN" : "en-US";
  const showDecimals = decimals === 3 || !Number.isInteger(rounded);
  const text = rounded.toLocaleString(locale, showDecimals
    ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
    : { maximumFractionDigits: 0 });
  return `${currencySymbol(currency)} ${text}`;
}
function hijriDate(iso: string, lang: Lang): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-SA-u-ca-islamic-umalqura" : "en-u-ca-islamic-umalqura",
      { day: "numeric", month: "long", year: "numeric" }).format(d);
  } catch { return ""; }
}
function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, "0")}-${`${d.getDate()}`.padStart(2, "0")}`;
}
function fmtDate(iso: string, lang: Lang): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return d.toLocaleDateString(langMeta(lang).locale, { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
}
/* Normalise a saved phone number to WhatsApp's international digits
   (country code + number, no +/0). Handles 0300…, +92 300…, 0092… and
   a bare local mobile like 300… (no trunk 0, no country code). Returns
   null when there is no usable number, so callers can fall back to
   WhatsApp's choose-a-contact share instead of a broken chat link. */
function waDigits(phone: string, defaultDial = "92"): string | null {
  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `${defaultDial}${digits.slice(1)}`;
  else if (!digits.startsWith(defaultDial) && digits.length <= 10) digits = `${defaultDial}${digits}`;
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}
function waLink(phone: string, text: string, defaultDial = "92"): string {
  const digits = waDigits(phone, defaultDial);
  const base = digits ? `https://wa.me/${digits}` : "https://wa.me/";
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
function errMsg(e: unknown, fallback = "Something went wrong, please try again."): string {
  return e instanceof Error ? e.message : fallback;
}

const inputCls = "sk-input w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-[var(--text)] outline-none focus:border-[var(--accent)]";
const labelCls = "mb-1.5 block text-sm font-semibold text-[var(--dim)]";
const primaryBtn = "btn-primary font-display flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-4 py-3.5 font-extrabold tracking-tight text-[var(--accent-ink)] disabled:opacity-50";
const ghostBtn = "sk-ghost flex items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-semibold text-[var(--text)] disabled:opacity-50";
const cardCls = "sk-card rounded-[1.75rem] bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]";

/* Logo 1 (owner's final choice) — the actual chosen logo image:
   emerald open ledger/khata book on an emerald shield, gold coin, gold
   rising arrow, bold dark-green "SmartKhata" wordmark. Embedded in the
   bundle as data URIs (see logoAssets.ts — separate asset files did not
   load on a real phone inside the shell, leaving a blank box) and shown
   large on the login hero and splash, and as the mark in headers, PIN
   lock, welcome guide, profile, Business Card and invoice branding. */
function BrandMark({ size = 64, className = "" }: { size?: number; className?: string }) {
  return (
    <img src={logoMark} alt="SmartKhata logo" width={size} height={size}
      className={`brand-ring shrink-0 rounded-[26%] bg-white object-contain ${className}`}
      style={{ width: size, height: size }} />
  );
}
function BrandLogoFull({ className = "" }: { className?: string }) {
  return (
    <span className={`brand-ring block overflow-hidden rounded-[1.75rem] bg-white px-4 py-3 ${className}`}>
      <img src={logoFull} alt="SmartKhata logo" className="mx-auto block h-auto w-full max-w-[300px] object-contain" />
    </span>
  );
}
function BrandWordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-extrabold tracking-tight ${className}`}>SmartKhata</span>
  );
}
function Splash({ error, onRetry, onLogout }: { error?: boolean; onRetry?: () => void; onLogout?: () => void }) {
  const { t } = useApp();
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 py-10 text-center">
      <BrandLogoFull className="w-full max-w-[320px]" />
      <p className="mt-2 max-w-xs text-sm text-[var(--dim)]">{t("tagline")}</p>
      {error ? (
        <>
          <p className="mt-6 max-w-xs text-sm text-[var(--red)]">{t("wrong")}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={onRetry} className="flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-[var(--accent-ink)]">
              <RefreshCw size={17} /> {t("tryAgain")}
            </button>
            <button type="button" onClick={onLogout} className={`${ghostBtn} px-5 py-3`}><LogOut size={17} /> {t("logout")}</button>
          </div>
        </>
      ) : (
        <p className="mt-8 flex items-center gap-2.5 text-sm font-medium text-[var(--dim)]" role="status">
          <span aria-hidden className="h-5 w-5 animate-spin rounded-full border-[3px] border-[var(--border)] border-t-[var(--accent)]" />
          {t("loading")}
        </p>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (<label className="block"><span className={labelCls}>{label}</span>{children}</label>);
}

/* Password / PIN field with a show-hide eye button. The eye is a real
   button inside the field; preventDefault stops the surrounding
   <label> from forwarding the tap to the input instead. */
function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const { t } = useApp();
  const [show, setShow] = useState(false);
  return (
    <span className="relative block min-w-0 flex-1">
      <input {...props} type={show ? "text" : "password"} className={`${props.className ?? inputCls} pe-14`} />
      <button type="button" aria-label={show ? t("hidePassword") : t("showPassword")} aria-pressed={show}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShow((v) => !v); }}
        className="absolute end-1.5 top-1/2 flex h-10 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[var(--dim)]">
        {show ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </span>
  );
}
function ErrorNote({ text }: { text: string | null }) {
  if (!text) return null;
  return <p className="rounded-xl bg-[var(--red-bg)] px-3 py-2.5 text-sm font-semibold text-[var(--red)]">{text}</p>;
}
/* SmartKhata is totally free for everyone forever: no registration
   fee, no monthly subscription, all features unlocked. */
function FreeBadge() {
  const { t } = useApp();
  return <span className="gold-badge inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold"><Sparkles size={11} />{t("free")}</span>;
}
function FreeForeverCard() {
  const { t } = useApp();
  return (
    <section aria-label={t("freeAll")} className="gold-card flex w-full items-center gap-3 rounded-3xl p-4 text-start">
      <Sparkles size={24} className="shrink-0 text-[#b45309]" />
      <span className="min-w-0 flex-1">
        <span className="block font-display font-extrabold text-[var(--text)]">{t("freeAll")}</span>
        <span className="block text-sm text-[var(--dim)]">{t("freeForeverText")}</span>
      </span>
      <FreeBadge />
    </section>
  );
}
function PermNote() {
  const { t } = useApp();
  return (
    <div className="gold-card rounded-3xl p-5 text-center">
      <Lock size={28} className="mx-auto text-[#b45309]" />
      <p className="mt-2 font-bold text-[var(--text)]">{t("permissions")}</p>
    </div>
  );
}

function LanguagePicker({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useApp();
  return (
    <label className={compact ? "block" : "block w-full"}>
      {!compact && <span className="mb-1 flex items-center gap-1 text-sm font-semibold text-[var(--text)]"><Languages size={16} /> {t("language")}</span>}
      <select
        aria-label={t("language")}
        className={inputCls}
        value={lang}
        onChange={(e) => { if (isLang(e.target.value)) setLang(e.target.value); }}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.flag} {l.native} — {l.english} ({l.country})
          </option>
        ))}
      </select>
      {!compact && <span className="mt-1 block text-xs text-[var(--dim)]">{t("languageNote")}</span>}
    </label>
  );
}

function CountryPicker({ value, onChange }: { value: string; onChange: (code: CountryCode) => void }) {
  const { t, lang } = useApp();
  return (
    <label className="block">
      <span className={labelCls}>{t("country")}</span>
      <select aria-label={t("country")} className={inputCls} value={value}
        onChange={(e) => onChange(countryOf(e.target.value).code)}>
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>{c.flag} {lang === "ar" ? c.nameAr : c.name} (+{c.dial} • {c.currency})</option>
        ))}
      </select>
      <span className="mt-1 block text-xs text-[var(--dim)]">{t("countryNote")}</span>
    </label>
  );
}

/* For Gulf countries, suggest Arabic + English (never forced). */
function GulfLangSuggest({ country }: { country: string }) {
  const { t, lang, setLang } = useApp();
  if (!isGulf(country)) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-[var(--dim)]">{t("suggestedLang")}:</span>
      {([["ar", "🇦🇪 العربية"], ["en", "🌐 English"]] as const).map(([code, label]) => (
        <button key={code} type="button" aria-label={`${t("language")} ${label}`} aria-pressed={lang === code}
          onClick={() => setLang(code)}
          className={`rounded-full px-3.5 py-2 text-sm font-semibold ring-1 ${lang === code ? "bg-[var(--accent)] text-[var(--accent-ink)] ring-[var(--accent)]" : "bg-[var(--surface)] text-[var(--text)] ring-[var(--border)]"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

/* Mobile field with a country-code picker; stores canonical +971… numbers
   so WhatsApp reminders reach Gulf (and Pakistani) numbers correctly. */
function PhoneInput({ value, onChange, defaultCountry, ariaLabel, required = false, autoComplete, field }: {
  value: string; onChange: (v: string) => void; defaultCountry: string; ariaLabel: string;
  required?: boolean; autoComplete?: string;
  field?: import("react").InputHTMLAttributes<HTMLInputElement>;
}) {
  const { t } = useApp();
  const [country, setCountry] = useState<CountryCode>(() => parsePhone(value, defaultCountry).country);
  useEffect(() => {
    if (!value) { setCountry(countryOf(defaultCountry).code); return; }
    const parsed = parsePhone(value, defaultCountry);
    if (value.trim().startsWith("+") && parsed.country !== country) setCountry(parsed.country);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, defaultCountry]);
  const local = parsePhone(value, country).local;
  return (
    <div className="flex gap-2" dir="ltr">
      <select aria-label={t("countryCode")} value={country}
        className="w-[7.25rem] shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 text-[var(--text)] outline-none focus:border-[var(--accent)]"
        onChange={(e) => { const c = countryOf(e.target.value).code; setCountry(c); onChange(composePhone(c, local)); }}>
        {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.flag} +{c.dial}</option>)}
      </select>
      <input {...field} aria-label={ariaLabel} className={inputCls} type="tel" inputMode="tel"
        autoComplete={autoComplete} value={local} required={required}
        placeholder={ariaLabel}
        onChange={(e) => {
          const v = e.target.value;
          if (v.trim().startsWith("+") || v.trim().startsWith("00")) {
            const parsed = parsePhone(v, country);
            setCountry(parsed.country);
            onChange(composePhone(parsed.country, parsed.local));
          } else {
            onChange(composePhone(country, v));
          }
        }} />
    </div>
  );
}

function ThemePicker({ value, onChange }: { value: AppTheme; onChange: (t: AppTheme) => void }) {
  const { t } = useApp();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1 text-sm font-semibold text-[var(--text)]"><Palette size={16} /> {t("appColor")}</span>
      {APP_THEMES.map((th) => (
          <button key={th.value} type="button" aria-label={`${t("theme")} ${t(th.labelKey)}`}
            aria-pressed={value === th.value} title={t(th.labelKey)}
            onClick={() => onChange(th.value)}
            className={`relative flex h-10 w-10 items-center justify-center rounded-full text-white ring-2 ring-offset-2 ring-offset-[var(--bg)] ${value === th.value ? "ring-[var(--text)]" : "ring-transparent"}`}
            style={{ background: th.swatch }}>
            {value === th.value && <Check size={18} />}
          </button>
      ))}
    </div>
  );
}

/* Bottom sheet, always portalled to the app root. Pickers that live
   inside a <label> or <form> (the invoice/stock unit picker, the
   calculator next to an amount field) must never render their sheet
   in place: on a real phone the label forwards the tap to its own
   control, so choosing a unit re-opened the sheet and the user was
   stuck with no way forward. The portal keeps the theme/dark/RTL
   tokens (they sit on #smartkhata-root) while escaping the label.
   An optional footer stays pinned below the scrolling content, so a
   big OK button is always visible and tappable. */
function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const { t } = useApp();
  if (typeof document === "undefined") return null;
  const host = document.getElementById("smartkhata-root") ?? document.body;
  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl bg-[var(--bg)] pb-safe sm:rounded-3xl">
        <div className="flex shrink-0 items-center justify-between px-5 pb-4 pt-5">
          <h2 className="font-display text-lg font-bold text-[var(--text)]">{title}</h2>
          <button type="button" aria-label={t("close")} onClick={onClose} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--text)]"><X size={20} /></button>
        </div>
        <div className="min-h-0 overflow-y-auto px-5">
          {children}
          <div aria-hidden className="h-5" />
        </div>
        {footer && (
          <div className="shrink-0 border-t border-[var(--border)] bg-[var(--bg)] px-5 pb-5 pt-3">
            {footer}
          </div>
        )}
      </div>
    </div>,
    host,
  );
}

/* Pinned Cancel + big OK row for picker sheets: select, then OK. */
function OkFooter({ onCancel, onOk, okLabel, okDisabled = false }: {
  onCancel: () => void; onOk: () => void; okLabel: string; okDisabled?: boolean;
}) {
  const { t } = useApp();
  return (
    <div className="flex items-stretch gap-2.5">
      <button type="button" onClick={onCancel} className={`${ghostBtn} shrink-0 px-5 py-3.5`}>{t("cancelWord")}</button>
      <button type="button" onClick={onOk} disabled={okDisabled} className={`${primaryBtn} min-w-0 flex-1 text-base`}>
        <Check size={20} className="shrink-0" /> <span className="min-w-0 truncate">{okLabel}</span>
      </button>
    </div>
  );
}

/* Unit picker: searchable chip grid (SmartKhata emerald/gold) with all
   built-in units plus the account's own custom units, and an
   "Add New Unit" form (name + short code) saved per account. Used for
   stock items and invoice/quotation items alike. */
function UnitPicker({ token, value, onChange, ariaLabel }: {
  token: string; value: string; onChange: (unit: string) => void; ariaLabel: string;
}) {
  const { t, lang } = useApp();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  // Tapped-but-not-confirmed unit; the big OK button applies it and
  // moves forward (owner: "unit select krta ho tu ok ka button nhi h").
  const [pending, setPending] = useState(value);
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const customQ = useQuery({
    queryKey: ["customUnits", token],
    queryFn: () => api.listCustomUnits({ token }),
    enabled: open,
  });
  const custom = customQ.data?.units ?? [];
  const add = useMutation({
    mutationFn: () => api.addCustomUnit({ token, name: name.trim(), code: code.trim() }),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ["customUnits", token] });
      onChange(r.unit.value);
      setOpen(false); setAdding(false); setName(""); setCode(""); setError(null); setSearch("");
    },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const currentDef = UNITS.find((u) => u.value === value);
  const currentLabel = currentDef ? unitChipLabel(t, lang, currentDef) : value;
  const needle = search.trim().toLowerCase();
  const matches = (nameText: string, codeText: string, extra = "") =>
    !needle || nameText.toLowerCase().includes(needle) || codeText.toLowerCase().includes(needle) || extra.toLowerCase().includes(needle);
  const shownBuiltin = UNITS.filter((u) => matches(u.name, u.code, `${t(u.labelKey)} ${u.value}`));
  const shownCustom = custom.filter((u) => matches(u.name, u.code));
  const close = () => { setOpen(false); setSearch(""); setError(null); setAdding(false); };
  const confirm = () => { onChange(pending); close(); };
  const pendingDef = UNITS.find((u) => u.value === pending);
  const pendingCustom = custom.find((u) => u.value === pending);
  const pendingLabel = pendingDef
    ? unitChipLabel(t, lang, pendingDef)
    : pendingCustom ? `${pendingCustom.name} (${pendingCustom.code})` : pending;
  const submitNew = () => {
    const n = name.trim();
    if (!n) { setError(t("unitNameReq")); return; }
    const c = code.trim() || n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
    const taken = new Set<string>();
    for (const u of UNITS) { taken.add(u.value); taken.add(u.code); taken.add(u.name.toLowerCase()); }
    for (const u of custom) { taken.add(u.name.toLowerCase()); taken.add(u.code.toLowerCase()); }
    if (taken.has(n.toLowerCase()) || taken.has(c.toLowerCase())) { setError(t("unitExists")); return; }
    setError(null);
    add.mutate();
  };
  const chipCls = (selected: boolean, mine = false) =>
    `flex min-h-11 items-center justify-center rounded-full px-2 py-2.5 text-center text-[13px] font-semibold leading-tight ring-2 transition-colors ${
      selected
        ? "bg-[var(--accent)] text-[var(--accent-ink)] ring-[var(--brand-gold)]"
        : mine
          ? "bg-[var(--amber-bg)] text-[var(--amber)] ring-[var(--amber)]"
          : "bg-[var(--surface)] text-[var(--text)] ring-[var(--border)]"
    }`;
  return (
    <>
      <button type="button" aria-label={ariaLabel} aria-haspopup="dialog"
        onClick={() => { setPending(value); setOpen(true); setError(null); }}
        className={`${inputCls} flex items-center justify-between gap-1 text-start`}>
        <span className="min-w-0 truncate">{currentLabel}</span>
        <ChevronDown size={16} className="shrink-0 text-[var(--dim)]" />
      </button>
      {open && (
        <Sheet title={t("selectUnit")} onClose={close}
          footer={adding ? undefined : (
            <OkFooter onCancel={close} onOk={confirm} okLabel={`${t("okWord")} — ${pendingLabel}`} />
          )}>
          <div className="space-y-4">
            {!adding && <p className="-mt-1 text-sm font-medium text-[var(--dim)]">{t("pickThenOk")}</p>}
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
                <input aria-label={t("searchUnit")} className={`${inputCls} ps-10`} value={search}
                  onChange={(e) => setSearch(e.target.value)} placeholder={t("searchUnit")} />
              </div>
              <button type="button" onClick={() => { setAdding((v) => !v); setError(null); }}
                className="gold-btn flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2.5 font-display text-sm font-extrabold">
                <Plus size={17} /> {t("addNewUnit")}
              </button>
            </div>
            {adding && (
              <div className="space-y-3 rounded-3xl bg-[var(--surface)] p-4 ring-2 ring-[var(--amber)]">
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t("unitName")}>
                    <input {...FIELDS.addCustomUnit.name} aria-label={t("unitName")} className={inputCls} value={name}
                      onChange={(e) => setName(e.target.value)} placeholder={t("unitName")}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submitNew(); } }} />
                  </Field>
                  <Field label={t("unitCode")}>
                    <input {...FIELDS.addCustomUnit.code} aria-label={t("unitCode")} className={inputCls} value={code}
                      onChange={(e) => setCode(e.target.value)} placeholder={t("unitCode")}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submitNew(); } }} />
                  </Field>
                </div>
                <ErrorNote text={error} />
                <button type="button" onClick={submitNew} disabled={add.isPending} className={primaryBtn}>
                  <Plus size={18} /> {add.isPending ? t("saving") : t("addNewUnit")}
                </button>
              </div>
            )}
            {!adding && <ErrorNote text={error} />}
            {customQ.isPending && <p className="text-sm text-[var(--dim)]">{t("loading")}</p>}
            {shownCustom.length > 0 && (
              <div>
                <h3 className="mb-2 font-display text-sm font-extrabold text-[var(--amber)]">{t("myUnits")}</h3>
                <div className="grid grid-cols-3 gap-2">
                  {shownCustom.map((u) => (
                    <button key={u.id} type="button" aria-label={`${t("unitWord")} ${u.name} (${u.code})`} aria-pressed={pending === u.value}
                      onClick={() => setPending(u.value)} className={chipCls(pending === u.value, true)}>
                      {pending === u.value && <Check size={15} className="me-1 shrink-0" />}{u.name} ({u.code})
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              {shownCustom.length > 0 && <h3 className="mb-2 font-display text-sm font-extrabold text-[var(--text)]">{t("allUnits")}</h3>}
              <div className="grid grid-cols-3 gap-2">
                {shownBuiltin.map((u) => (
                  <button key={u.value} type="button" aria-label={`${t("unitWord")} ${unitChipLabel(t, lang, u)}`} aria-pressed={pending === u.value}
                    onClick={() => setPending(u.value)} className={chipCls(pending === u.value)}>
                    {pending === u.value && <Check size={15} className="me-1 shrink-0" />}{unitChipLabel(t, lang, u)}
                  </button>
                ))}
              </div>
              {shownBuiltin.length === 0 && shownCustom.length === 0 && (
                <p className="py-4 text-center text-sm text-[var(--dim)]">{t("noResult")}</p>
              )}
            </div>
          </div>
        </Sheet>
      )}
    </>
  );
}

/* --------------------- Avatar / Calculator / Photo --------------------- */

const AVATAR_COLORS = ["#0b6b3a", "#1d4ed8", "#c2410c", "#be185d", "#0f766e", "#b45309", "#6d28d9", "#0369a1"];
function PartyAvatar({ name, photoUrl, size = 44 }: { name: string; photoUrl?: string; size?: number }) {
  if (photoUrl) {
    return <img src={photoUrl} alt={name} className="shrink-0 rounded-full object-cover ring-1 ring-[var(--border)]" style={{ width: size, height: size }} />;
  }
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  const bg = AVATAR_COLORS[hash % AVATAR_COLORS.length] ?? AVATAR_COLORS[0];
  return (
    <span aria-hidden className="font-display flex shrink-0 items-center justify-center rounded-full font-extrabold text-white"
      style={{ width: size, height: size, background: bg, fontSize: Math.round(size * 0.42) }}>
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

async function resizePhoto(file: File): Promise<{ dataBase64: string; mimeType: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("photo"));
      i.src = url;
    });
    const max = 512;
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight, 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const g = canvas.getContext("2d");
    if (!g) throw new Error("photo");
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    return { dataBase64: dataUrl.split(",")[1] ?? "", mimeType: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function evalCalc(expr: string): number | null {
  const matched = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").match(/(\d+\.?\d*|\.\d+|[+\-*/%()])/g);
  if (!matched || matched.join("") !== expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/\s/g, "")) return null;
  const tokens: string[] = matched;
  let pos = 0;
  const peek = () => tokens[pos];
  function parseExpr(): number {
    let v = parseTerm();
    while (peek() === "+" || peek() === "-") { const op = tokens[pos++]; const r = parseTerm(); v = op === "+" ? v + r : v - r; }
    return v;
  }
  function parseTerm(): number {
    let v = parseFactor();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = tokens[pos++]; const r = parseFactor();
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  }
  function parseFactor(): number {
    const tok = tokens[pos++];
    if (tok === undefined) return NaN;
    if (tok === "-") return -parseFactor();
    if (tok === "(") { const v = parseExpr(); if (tokens[pos] === ")") pos++; return v; }
    return Number(tok);
  }
  const result = parseExpr();
  if (pos !== tokens.length || !Number.isFinite(result)) return null;
  return Math.round(result * 100) / 100;
}

function CalculatorSheet({ onClose, onUse }: { onClose: () => void; onUse?: (value: string) => void }) {
  const { t } = useApp();
  const [expr, setExpr] = useState("");
  const result = expr ? evalCalc(expr) : null;
  const keys = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "%", "+", "(", ")", "C", "="];
  const press = (k: string) => {
    if (k === "C") { setExpr(""); return; }
    if (k === "=") { if (result !== null) setExpr(String(result)); return; }
    setExpr((e) => (e.length < 40 ? e + k : e));
  };
  return (
    <Sheet title={t("calculator")} onClose={onClose}
      footer={onUse ? (
        <OkFooter onCancel={onClose} okDisabled={result === null || result < 0}
          okLabel={result !== null && result >= 0 ? `${t("okWord")} — ${t("useAmount")} (${result.toLocaleString("en-IN")})` : `${t("okWord")} — ${t("useAmount")}`}
          onOk={() => { if (result !== null) { onUse(String(result)); onClose(); } }} />
      ) : (
        <button type="button" onClick={onClose} className={`${primaryBtn} text-base`}><Check size={20} /> {t("okWord")}</button>
      )}>
      <div className="rounded-2xl bg-[var(--surface)] p-4 text-end ring-1 ring-[var(--border)]">
        <p className="min-h-7 break-all text-lg text-[var(--dim)]">{expr || "0"}</p>
        <p className="font-display text-3xl font-extrabold tabular-nums text-[var(--text)]">{result !== null ? result.toLocaleString("en-IN") : "—"}</p>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {keys.map((k) => (
          <button key={k} type="button" aria-label={`${t("calculator")} ${k}`} onClick={() => press(k)}
            className={`rounded-2xl py-3.5 text-lg font-bold ${k === "=" ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "bg-[var(--surface)] text-[var(--text)] ring-1 ring-[var(--border)]"}`}>{k}</button>
        ))}
        <button type="button" aria-label={t("deleteBtn")} onClick={() => setExpr((e) => e.slice(0, -1))}
          className="col-span-4 flex items-center justify-center gap-1 rounded-2xl bg-[var(--surface)] py-3.5 font-bold text-[var(--red)] ring-1 ring-[var(--border)]"><Delete size={20} /></button>
      </div>
    </Sheet>
  );
}

function CalcButton({ onUse }: { onUse: (value: string) => void }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={t("calculator")} onClick={() => setOpen(true)}
        className="flex shrink-0 items-center gap-1 rounded-xl bg-[var(--surface-alt)] px-3 font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
        <Calculator size={18} /> {t("calculator")}
      </button>
      {open && <CalculatorSheet onClose={() => setOpen(false)} onUse={onUse} />}
    </>
  );
}

/* ---------------------------------- Auth ---------------------------------- */

/* Public (logged-out) balance view: customer code ONLY. Name search
   here would leak balances across shops, so it lives in the logged-in
   CustomerBalanceSearch below, scoped to the owner's own customers. */
function CustomerCodeView() {
  const { t, lang } = useApp();
  const [code, setCode] = useState("");
  const [submitted, setSubmitted] = useState("");
  const q = useQuery({ queryKey: ["customerView", submitted], queryFn: () => api.getCustomerView({ code: submitted }), enabled: submitted.length >= 4 });
  const d = q.data;
  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--dim)]">{t("publicCodeHint")}</p>
      <div className="flex gap-2">
        <input {...FIELDS.getCustomerView.code} aria-label={t("enterCode")} className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} placeholder={t("enterCode")} />
        <button type="button" className="shrink-0 rounded-xl bg-[var(--accent)] px-4 font-semibold text-[var(--accent-ink)] disabled:opacity-50" disabled={code.trim().length < 4} onClick={() => setSubmitted(code.trim())}>{t("viewBalance")}</button>
      </div>
      {q.isPending && submitted && <p className="text-sm text-[var(--dim)]">{t("loading")}</p>}
      {d && !d.found && <ErrorNote text={t("noResult")} />}
      {d?.found && (
        <div className={cardCls}>
          <p className="text-sm text-[var(--dim)]">{d.shopName}</p>
          <h3 className="font-display text-lg font-bold text-[var(--text)]">{d.partyName}</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">{d.balance > 0 ? t("toReceive") : d.balance < 0 ? t("toPay") : t("settled")}</p>
          <p className="font-display text-3xl font-extrabold tabular-nums text-[var(--text)]">{moneyFmt(Math.abs(d.balance), d.currency)}</p>
          <div className="mt-3 divide-y divide-[var(--border)]">
            {d.entries.map((e, i) => (
              <div key={i} className="flex items-center justify-between py-2 text-sm">
                <span className="text-[var(--text)]">{e.detail || t(e.direction === "diya" ? "gave" : "received")} <span className="text-[var(--dim)]">• {fmtDate(e.date, lang)}</span></span>
                <span className={`font-bold tabular-nums ${e.direction === "diya" ? "text-[var(--amber)]" : "text-[var(--accent)]"}`}>{moneyFmt(e.amount, d.currency)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* Logged-in Customer Balance View: search the owner's OWN customers
   by name (partial), phone number or customer code. One match shows
   its balance + entries directly; several matches show a tappable
   list first. The server scopes this to the session's account only. */
function CustomerBalanceSearch({ token }: { token: string }) {
  const { t, lang } = useApp();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const q = useQuery({
    queryKey: ["customerBalanceSearch", submitted],
    queryFn: () => api.searchCustomerBalance({ token, query: submitted }),
    enabled: submitted.length >= 1,
  });
  const matches = q.data?.matches ?? [];
  const selected = matches.find((m) => m.partyId === selectedId) ?? (matches.length === 1 ? matches[0] : undefined);
  const currency = q.data?.currency ?? "PKR";
  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--dim)]">{t("customerSearchHint")}</p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const value = query.trim();
          if (!value) return;
          setSelectedId(null);
          setSubmitted(value);
        }}
      >
        <input {...FIELDS.searchCustomerBalance.query} aria-label={t("searchCustomerName")} className={inputCls} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchCustomerName")} />
        <button type="submit" className="shrink-0 rounded-xl bg-[var(--accent)] px-4 font-semibold text-[var(--accent-ink)] disabled:opacity-50" disabled={query.trim().length < 1}>{t("viewBalance")}</button>
      </form>
      {q.isPending && submitted && <p className="text-sm text-[var(--dim)]">{t("loading")}</p>}
      {q.isError && submitted && <ErrorNote text={q.error instanceof Error ? q.error.message : t("noResult")} />}
      {q.data && matches.length === 0 && <ErrorNote text={t("noResult")} />}
      {matches.length > 1 && !selected && (
        <div className="divide-y divide-[var(--border)] rounded-2xl ring-1 ring-[var(--border)]">
          {matches.map((m) => (
            <button key={m.partyId} type="button" onClick={() => setSelectedId(m.partyId)}
              aria-label={`${m.name} — ${t("viewBalance")}`}
              className="flex w-full items-center justify-between gap-3 px-3 py-3 text-start">
              <span className="min-w-0">
                <span className="block truncate font-semibold text-[var(--text)]">{m.name}</span>
                {m.phone && <span className="block text-sm text-[var(--dim)]">{m.phone}</span>}
              </span>
              <span className="shrink-0 text-end">
                <span className="block text-xs text-[var(--dim)]">{m.balance > 0 ? t("toReceive") : m.balance < 0 ? t("toPay") : t("settled")}</span>
                <span className="font-display font-extrabold tabular-nums text-[var(--text)]">{moneyFmt(Math.abs(m.balance), currency)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      {selected && (
        <div className={cardCls}>
          {matches.length > 1 && (
            <button type="button" onClick={() => setSelectedId(null)} className="mb-2 flex items-center gap-1 text-sm font-semibold text-[var(--accent)]">
              <ArrowLeft size={16} className="rtl:rotate-180" /> {t("chooseCustomer")}
            </button>
          )}
          <p className="text-sm text-[var(--dim)]">{q.data?.shopName}</p>
          <h3 className="font-display text-lg font-bold text-[var(--text)]">{selected.name}</h3>
          {selected.phone && <p className="text-sm text-[var(--dim)]">{selected.phone}</p>}
          <p className="mt-1 text-sm text-[var(--dim)]">{selected.balance > 0 ? t("toReceive") : selected.balance < 0 ? t("toPay") : t("settled")}</p>
          <p className="font-display text-3xl font-extrabold tabular-nums text-[var(--text)]">{moneyFmt(Math.abs(selected.balance), currency)}</p>
          {selected.entries.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--dim)]">{t("khataEmpty")}</p>
          ) : (
            <div className="mt-3 divide-y divide-[var(--border)]">
              {selected.entries.map((e, i) => (
                <div key={i} className="flex items-center justify-between py-2 text-sm">
                  <span className="text-[var(--text)]">{e.detail || t(e.direction === "diya" ? "gave" : "received")} <span className="text-[var(--dim)]">• {fmtDate(e.date, lang)}</span></span>
                  <span className={`font-bold tabular-nums ${e.direction === "diya" ? "text-[var(--amber)]" : "text-[var(--accent)]"}`}>{moneyFmt(e.amount, currency)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* Continue with Google. On the website this uses Google Identity
   Services with the owner's OAuth Client ID from the server
   (getGoogleConfig). Inside the Android app (WebView) Google's web
   sign-in cannot be used — Google blocks OAuth in embedded WebViews
   and sending it to the phone browser logs the user in on the web,
   not in the app — so the app exposes a native bridge
   (window.SmartKhataAndroid, Credential Manager) and this button
   calls it instead; the returned ID token goes through the exact
   same server googleLogin exchange. When no Client ID is configured
   yet, a clear setup note shows instead of a broken button;
   email/password keeps working. */
type SmartKhataAndroidBridge = {
  isNativeGoogleSignIn?: () => boolean;
  signInWithGoogle: (serverClientId: string) => void;
};
function androidGoogleBridge(): SmartKhataAndroidBridge | null {
  const bridge = (window as unknown as { SmartKhataAndroid?: SmartKhataAndroidBridge }).SmartKhataAndroid;
  try {
    return bridge && bridge.isNativeGoogleSignIn?.() ? bridge : null;
  } catch {
    return null;
  }
}
function GoogleGIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
    </svg>
  );
}

function GoogleSignInButton({ onCredential, busy }: { onCredential: (credential: string) => void; busy: boolean }) {
  const { t } = useApp();
  const configQ = useQuery({ queryKey: ["googleConfig"], queryFn: () => api.getGoogleConfig({}) });
  const holderRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;
  const [scriptFailed, setScriptFailed] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [nativeBusy, setNativeBusy] = useState(false);
  const [nativeFailed, setNativeFailed] = useState(false);
  const clientId = configQ.data?.configured ? configQ.data.clientId : "";
  const bridge = typeof window !== "undefined" ? androidGoogleBridge() : null;
  // Old Android app builds have no bridge: their WebView would send
  // Google sign-in to the phone browser, so show the setup note
  // (email/password still works) instead of the web Google button.
  const inOldAndroidApp = !bridge && typeof navigator !== "undefined"
    && navigator.userAgent.includes("SmartKhataAndroid");

  useEffect(() => {
    if (!bridge) return;
    const w = window as unknown as {
      __smartKhataGoogleCredential?: (credential: string) => void;
      __smartKhataGoogleError?: (message: string) => void;
    };
    w.__smartKhataGoogleCredential = (credential: string) => {
      setNativeBusy(false);
      setNativeFailed(false);
      if (credential) callbackRef.current(credential);
    };
    w.__smartKhataGoogleError = () => {
      setNativeBusy(false);
      setNativeFailed(true);
    };
    return () => {
      delete w.__smartKhataGoogleCredential;
      delete w.__smartKhataGoogleError;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (bridge || inOldAndroidApp) return;
    if (!clientId || !holderRef.current) return;
    let cancelled = false;
    const render = () => {
      if (cancelled || !holderRef.current) return;
      const google = (window as unknown as { google?: { accounts: { id: {
        initialize: (opts: Record<string, unknown>) => void;
        renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
      } } } }).google;
      if (!google) { setScriptFailed(true); return; }
      google.accounts.id.initialize({
        client_id: clientId,
        callback: (resp: { credential?: string }) => {
          if (resp.credential) callbackRef.current(resp.credential);
        },
      });
      holderRef.current.innerHTML = "";
      google.accounts.id.renderButton(holderRef.current, {
        type: "standard", theme: "outline", size: "large",
        text: "continue_with", shape: "pill",
        width: Math.min(400, Math.max(240, holderRef.current.clientWidth || 320)),
      });
    };
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      if ((window as unknown as { google?: unknown }).google) render();
      else {
        existing.addEventListener("load", render);
        existing.addEventListener("error", () => setScriptFailed(true));
      }
    } else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = render;
      script.onerror = () => setScriptFailed(true);
      document.head.appendChild(script);
    }
    return () => { cancelled = true; };
  }, [clientId]);

  if (configQ.isPending) {
    return <p className="py-1 text-center text-sm text-[var(--dim)]">{t("loading")}</p>;
  }
  if (bridge && clientId) {
    return (
      <div className="space-y-2">
        <button type="button" aria-label={t("continueGoogle")} disabled={busy || nativeBusy}
          onClick={() => {
            setNativeFailed(false);
            setNativeBusy(true);
            try {
              bridge.signInWithGoogle(clientId);
            } catch {
              setNativeBusy(false);
              setNativeFailed(true);
            }
          }}
          className="flex w-full items-center justify-center gap-2.5 rounded-full border border-[var(--border)] bg-white px-4 py-3 font-semibold text-[#1f1f1f] shadow-sm disabled:opacity-60">
          <GoogleGIcon /> {t("continueGoogle")}
        </button>
        {(busy || nativeBusy) && <p className="text-center text-sm text-[var(--dim)]">{t("wait")}</p>}
        {nativeFailed && (
          <p role="status" className="rounded-xl bg-[var(--amber-bg)] px-3 py-2.5 text-sm font-medium text-[var(--text)]">{t("googleFailed")}</p>
        )}
      </div>
    );
  }
  if (!clientId || scriptFailed || inOldAndroidApp) {
    return (
      <div className="space-y-2">
        <button type="button" aria-label={t("continueGoogle")} onClick={() => setShowNote(true)}
          className="flex w-full items-center justify-center gap-2.5 rounded-full border border-[var(--border)] bg-white px-4 py-3 font-semibold text-[#1f1f1f] shadow-sm">
          <GoogleGIcon /> {t("continueGoogle")}
        </button>
        {(showNote || scriptFailed) && (
          <p role="status" className="rounded-xl bg-[var(--amber-bg)] px-3 py-2.5 text-sm font-medium text-[var(--text)]">{t("googleSetupNote")}</p>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <div ref={holderRef} aria-label={t("continueGoogle")} className="flex min-h-[44px] w-full justify-center [&>div]:mx-auto" />
      {busy && <p className="text-center text-sm text-[var(--dim)]">{t("wait")}</p>}
    </div>
  );
}


/* ------------------------- Privacy Policy (public) -------------------------
   English only, no personal email address. Same content as
   https://smartkhata.site/privacy (Play Console URL), readable without
   login: direct /privacy route, login/signup footer link and Profile
   link all open this page. */
function isPrivacyRoute(): boolean {
  if (typeof window === "undefined") return false;
  return /\/(privacy|privacy-policy)\/?$/.test(window.location.pathname)
    || window.location.hash === "#privacy" || window.location.hash === "#privacy-policy";
}

function PrivacyPage({ onClose }: { onClose: () => void }) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-12 pt-4" dir="ltr" lang="en">
      <button type="button" onClick={onClose} className="mb-3 flex items-center gap-1.5 font-semibold text-[var(--accent)]">
        <ArrowLeft size={18} className="rtl:rotate-180" /> SmartKhata
      </button>
      <div className="brand-band relative overflow-hidden rounded-[2rem] px-5 pb-6 pt-6 text-center shadow-lg">
        <div aria-hidden className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10" />
        <div className="relative">
          <BrandMark size={72} className="mx-auto" />
          <h1 className="font-display mt-3 text-2xl font-extrabold text-white">Privacy Policy</h1>
          <p className="mt-1 text-sm text-white/90">SmartKhata — Last updated: {PRIVACY_UPDATED}</p>
          <p className="mt-1 text-sm text-white/90" dir="ltr">{PRIVACY_URL}</p>
        </div>
      </div>
      <div className="mt-4 space-y-5 rounded-[1.75rem] bg-[var(--surface)] p-5 shadow-sm ring-1 ring-[var(--border)]">
        {PRIVACY_SECTIONS.map((section) => (
          <section key={section.heading}>
            <h2 className="font-display text-lg font-bold text-[var(--text)]">{section.heading}</h2>
            {(section.paragraphs ?? []).map((text) => (
              <p key={text.slice(0, 40)} className="mt-1.5 leading-relaxed text-[var(--dim)]">{text}</p>
            ))}
            {section.bullets && (
              <ul className="mt-1.5 list-disc space-y-1.5 ps-5 leading-relaxed text-[var(--dim)]">
                {section.bullets.map((text) => <li key={text.slice(0, 40)}>{text}</li>)}
              </ul>
            )}
          </section>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-[var(--dim)]">SmartKhata — khata, invoice and AI assistant in one app.</p>
    </div>
  );
}

/* Visible build marker: lets the owner confirm a fresh deploy is live
   (login footer). Bump this date on every hosting redeploy. */
export const APP_VERSION = "v2026.12.22";

function PrivacyFooterLink({ onShowPrivacy }: { onShowPrivacy: () => void }) {
  const { t } = useApp();
  return (
    <div className="mt-5 text-center">
      <button type="button" onClick={onShowPrivacy}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-[var(--accent)] underline decoration-[var(--brand-gold)] decoration-2 underline-offset-4">
        <ShieldCheck size={16} /> {t("privacyPolicy")}
      </button>
      <p className="text-xs font-medium text-[var(--dim)]" dir="ltr">SmartKhata {APP_VERSION}</p>
    </div>
  );
}

function AuthScreen({ onToken, appTheme, setAppTheme, onShowPrivacy }: { onToken: (token: string) => void; appTheme: AppTheme; setAppTheme: (t: AppTheme) => void; onShowPrivacy: () => void }) {
  const { t, lang } = useApp();
  const [mode, setMode] = useState<"signup" | "login" | "customer" | "forgot">("signup");
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", shopName: "", businessType: "shopkeeper" as BusinessType, businessDetail: "", purpose: "", city: "", country: "PK" as CountryCode });
  const setCountry = (code: CountryCode) => setForm((f) => ({ ...f, country: code, phone: composePhone(code, parsePhone(f.phone, f.country).local) }));
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const errorRef = useRef<HTMLDivElement>(null);
  // Always show auth errors where the user is looking (the form is long
  // on mobile; a message above the button can sit off-screen).
  const showError = (msg: string) => {
    setError(msg);
    window.setTimeout(() => errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  };
  const authError = (e: unknown) => {
    const msg = errMsg(e, t("wrong"));
    if (!navigator.onLine || /fetch|network|offline/i.test(msg)) { showError("Offline — login ke liye internet chahiye."); return; }
    if (/already exists/i.test(msg)) { setMode("login"); showError(t("accountExists")); return; }
    if (/no account found/i.test(msg)) { setMode("signup"); showError(t("noAccountYet")); return; }
    if (/wrong password/i.test(msg)) { showError(t("wrongPassword")); return; }
    showError(msg);
  };
  const signup = useMutation({
    mutationFn: () => api.signup({ ...form, name: form.name.trim(), email: form.email.trim().toLowerCase(), shopName: form.shopName.trim(), language: lang }),
    onSuccess: (r) => onToken(r.token), onError: authError,
  });
  const login = useMutation({
    mutationFn: () => api.login({ email: form.email.trim().toLowerCase(), password: form.password }),
    onSuccess: (r) => onToken(r.token), onError: authError,
  });
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const requestReset = useMutation({
    mutationFn: () => api.requestPasswordReset({ email: form.email.trim().toLowerCase() }),
    onSuccess: (r) => {
      if (!r.configured) { showError(t("emailSetupNote")); return; }
      setError(null); setNotice(t("codeSentNote")); setForgotStep(2);
    },
    onError: (e) => showError(errMsg(e, t("wrong"))),
  });
  const resetPassword = useMutation({
    mutationFn: () => api.resetPassword({ email: form.email.trim().toLowerCase(), code: resetCode.trim(), newPassword }),
    onSuccess: () => {
      setResetCode(""); setNewPassword(""); setForgotStep(1);
      setForm((f) => ({ ...f, password: "" }));
      setMode("login"); setError(null); setNotice(t("passwordResetDone"));
    },
    onError: (e) => {
      const msg = errMsg(e, t("wrong"));
      showError(/wrong or has expired/i.test(msg) ? t("codeWrongExpired") : msg);
    },
  });
  const google = useMutation({
    mutationFn: (credential: string) => api.googleLogin({ credential, country: form.country, language: lang }),
    onSuccess: (r) => onToken(r.token),
    onError: () => showError(t("googleFailed")),
  });
  // Client-side checks with clear messages: native browser validation
  // silently blocks submit on mobile when the bad field is off-screen.
  const validate = (): string | null => {
    if (mode === "signup" && form.name.trim().length < 2) return t("nameShort");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return t("emailInvalid");
    if (mode === "signup" && form.phone.replace(/\D/g, "").length < 10) return t("phoneShort");
    if (form.password.length < (mode === "signup" ? 6 : 1)) return t("passwordShort");
    if (mode === "signup" && form.shopName.trim().length < 2) return t("shopShort");
    return null;
  };
  const busy = signup.isPending || login.isPending || google.isPending;
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== "undefined" && !navigator.onLine);
  useEffect(() => {
    const on = () => setIsOffline(false);
    const off = () => setIsOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  return (
    <div className="mx-auto w-full max-w-lg px-4 pb-10 pt-4">
      <div className="brand-band relative overflow-hidden rounded-[2rem] px-5 pb-6 pt-7 text-center shadow-lg">
        <div aria-hidden className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10" />
        <div aria-hidden className="absolute -bottom-14 -left-6 h-32 w-32 rounded-full bg-black/15" />
        <div className="relative">
          <h1><BrandLogoFull className="mx-auto w-full max-w-[320px]" /></h1>
          <p className="mx-auto mt-3 max-w-xs text-sm text-white/90">{t("tagline")}</p>
          <div aria-hidden className="mx-auto mt-3.5 h-1 w-14 rounded-full bg-[var(--brand-gold)]" />
          <p className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-bold text-white ring-1 ring-[var(--brand-gold)]"><Sparkles size={15} className="brand-gold" />{t("freeAll")}</p>
        </div>
      </div>

      {isOffline && (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-[var(--amber-bg)] px-4 py-3 text-sm font-semibold text-[var(--amber)]" role="status">
          <WifiOff size={17} className="shrink-0" />
          Offline — pehli dafa login ke liye internet chahiye. Ek dafa login ho jaye to app offline bhi chalegi.
        </p>
      )}
      <section aria-label={t("features")} className="mt-4 grid grid-cols-4 gap-2 text-center">
        {[
          { icon: <BookOpenText size={22} />, label: t("khata") },
          { icon: <ReceiptText size={22} />, label: t("invoice") },
          { icon: <Sparkles size={22} />, label: t("aiAssistant") },
          { icon: <MessageCircle size={22} />, label: t("whatsapp") },
        ].map((f) => (
          <div key={f.label} className="sk-tile rounded-3xl bg-[var(--surface)] px-1 py-3.5 ring-1 ring-[var(--border)]">
            <span className="sk-tile-icon mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--green-bg)] text-[var(--accent)]">{f.icon}</span>
            <span className="mt-1 block text-xs font-semibold text-[var(--text)]">{f.label}</span>
          </div>
        ))}
      </section>
      <p className="mt-3 text-center text-xs text-[var(--dim)]">{t("unitsNote")}</p>

      <div className="sk-card mt-4 space-y-3 rounded-[1.75rem] bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]">
        <LanguagePicker />
        <ThemePicker value={appTheme} onChange={setAppTheme} />
      </div>

      <div className="sk-card mt-5 grid grid-cols-3 gap-1 rounded-3xl bg-[var(--surface-alt)] p-1.5 ring-1 ring-[var(--border)]">
        {([["signup", t("signup")], ["login", t("login")], ["customer", t("customerView")]] as const).map(([m, label]) => (
          <button key={m} type="button" onClick={() => { setMode(m); setError(null); setNotice(null); }}
            className={`font-display rounded-xl px-1 py-2.5 text-sm font-bold ${(mode === m || (mode === "forgot" && m === "login")) ? "sk-tab-active" : "text-[var(--dim)]"}`}>{label}</button>
        ))}
      </div>

      {notice && mode !== "forgot" && (
        <p role="status" className="mt-5 rounded-2xl bg-[var(--green-bg)] px-4 py-3 text-sm font-semibold text-[var(--text)]">{notice}</p>
      )}

      {mode === "forgot" ? (
        <form noValidate className="sk-card mt-5 space-y-4 rounded-[1.75rem] bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]"
          onSubmit={(e) => {
            e.preventDefault();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { showError(t("emailInvalid")); return; }
            if (forgotStep === 1) { setError(null); requestReset.mutate(); return; }
            if (!/^\d{6}$/.test(resetCode.trim())) { showError(t("codeWrongExpired")); return; }
            if (newPassword.length < 6) { showError(t("passwordShort")); return; }
            setError(null); resetPassword.mutate();
          }}>
          <h2 className="flex items-center gap-2 font-display font-bold text-[var(--text)]"><Mail size={18} /> {t("forgotTitle")}</h2>
          <p className="text-sm text-[var(--dim)]">{t("forgotText")}</p>
          <Field label={t("email")}><input {...FIELDS.requestPasswordReset.email} aria-label={t("email")} className={inputCls} type="email" autoComplete="email" value={form.email} onChange={(e) => set("email")(e.target.value)} placeholder={t("email")} required /></Field>
          {forgotStep === 2 && (
            <>
              <Field label={t("resetCode")}><input {...FIELDS.resetPassword.code} aria-label={t("resetCode")} className={inputCls} type="text" inputMode="numeric" autoComplete="one-time-code" dir="ltr" value={resetCode} onChange={(e) => setResetCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" required /></Field>
              <Field label={t("newPassword")}><PasswordInput {...FIELDS.resetPassword.newPassword} aria-label={t("newPassword")} className={inputCls} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={t("newPassword")} required /></Field>
            </>
          )}
          {notice && <p role="status" className="rounded-xl bg-[var(--green-bg)] px-3 py-2.5 text-sm font-medium text-[var(--text)]">{notice}</p>}
          <div ref={errorRef} role="alert"><ErrorNote text={error} /></div>
          <button type="submit" className={primaryBtn} disabled={requestReset.isPending || resetPassword.isPending}>
            {requestReset.isPending || resetPassword.isPending ? t("wait") : forgotStep === 1 ? t("sendCode") : t("resetPasswordBtn")}
          </button>
          {forgotStep === 2 && (
            <button type="button" disabled={requestReset.isPending} onClick={() => { setError(null); requestReset.mutate(); }}
              className="w-full text-center text-sm font-semibold text-[var(--accent)]">{t("resendCode")}</button>
          )}
          <p className="text-center text-xs text-[var(--dim)]">{t("googleOnlyNote")}</p>
          <button type="button" onClick={() => { setMode("login"); setError(null); setNotice(null); setForgotStep(1); }}
            className="w-full text-center text-sm font-semibold text-[var(--dim)]">{t("backToLogin")}</button>
        </form>
      ) : mode === "customer" ? (
        <div className="sk-card mt-5 rounded-[1.75rem] bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
          <h2 className="font-display mb-3 font-bold text-[var(--text)]">{t("customerView")}</h2>
          <CustomerCodeView />
        </div>
      ) : (
        <form noValidate className="sk-card mt-5 space-y-4 rounded-[1.75rem] bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]"
          onSubmit={(e) => { e.preventDefault(); const problem = validate(); if (problem) { showError(problem); return; } setError(null); if (mode === "signup") signup.mutate(); else login.mutate(); }}>
          <GoogleSignInButton busy={google.isPending} onCredential={(credential) => { setError(null); google.mutate(credential); }} />
          <div className="flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-[var(--border)]" />
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">{t("orWord")}</span>
            <span className="h-px flex-1 bg-[var(--border)]" />
          </div>
          {mode === "signup" && (
            <Field label={t("yourName")}><input {...FIELDS.signup.name} aria-label={t("yourName")} className={inputCls} value={form.name} onChange={(e) => set("name")(e.target.value)} placeholder={t("name")} required /></Field>
          )}
          <Field label={t("email")}><input {...FIELDS.signup.email} aria-label={t("email")} className={inputCls} type="email" autoComplete="email" value={form.email} onChange={(e) => set("email")(e.target.value)} placeholder={t("email")} required /></Field>
          {mode === "signup" && (
            <>
              <CountryPicker value={form.country} onChange={setCountry} />
              <GulfLangSuggest country={form.country} />
              <p className="-mt-1 text-xs font-semibold text-[var(--dim)]">
                {countryOf(form.country).flag} {countryOf(form.country).currency} • {t("vat")} {countryOf(form.country).taxRate}%
              </p>
              <Field label={t("mobile")}>
                <PhoneInput value={form.phone} onChange={set("phone")} defaultCountry={form.country}
                  ariaLabel={t("mobile")} required autoComplete="tel" field={FIELDS.signup.phone} />
              </Field>
            </>
          )}
          <Field label={t("password")}><PasswordInput {...FIELDS.signup.password} aria-label={t("password")} className={inputCls} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={form.password} onChange={(e) => set("password")(e.target.value)} placeholder={t("password")} required /></Field>
          {mode === "login" && (
            <button type="button" onClick={() => { setMode("forgot"); setError(null); setNotice(null); setForgotStep(1); }}
              className="-mt-2 text-sm font-semibold text-[var(--accent)]">{t("forgotPassword")}</button>
          )}
          {mode === "signup" && (
            <>
              <div className="flex items-center gap-2 pt-1 text-sm font-semibold text-[var(--text)]"><Store size={16} /> {t("businessDetails")}</div>
              <Field label={t("shopName")}><input {...FIELDS.signup.shopName} aria-label={t("shopName")} className={inputCls} value={form.shopName} onChange={(e) => set("shopName")(e.target.value)} placeholder={t("shopName")} required /></Field>
              <Field label={t("businessType")}>
                <select {...FIELDS.signup.businessType} aria-label={t("businessType")} className={inputCls} value={form.businessType} onChange={(e) => set("businessType")(e.target.value)}>
                  {BUSINESS_TYPES.map((b) => <option key={b.value} value={b.value}>{t(b.labelKey)}</option>)}
                </select>
              </Field>
              <Field label={t("businessWhat")}><input {...FIELDS.signup.businessDetail} aria-label={t("businessWhat")} className={inputCls} value={form.businessDetail} onChange={(e) => set("businessDetail")(e.target.value)} placeholder={t("businessDetails")} /></Field>
              <Field label={t("purpose")}><input {...FIELDS.signup.purpose} aria-label={t("purpose")} className={inputCls} value={form.purpose} onChange={(e) => set("purpose")(e.target.value)} placeholder={t("purpose")} /></Field>
              <Field label={t("city")}><input {...FIELDS.signup.city} aria-label={t("city")} className={inputCls} value={form.city} onChange={(e) => set("city")(e.target.value)} placeholder={t("city")} /></Field>
            </>
          )}
          <div ref={errorRef} role="alert"><ErrorNote text={error} /></div>
          <button type="submit" className={primaryBtn} disabled={busy}>{busy ? t("wait") : mode === "signup" ? t("createAccount") : t("loginBtn")}</button>
          <p className="text-center text-xs text-[var(--dim)]">{t("ownDataNote")}</p>
        </form>
      )}
      <PrivacyFooterLink onShowPrivacy={onShowPrivacy} />
    </div>
  );
}

/* --------------------- Quick entry + Search everywhere --------------------- */

function QuickEntrySheet({ token, direction, onClose, goParty }: {
  token: string; direction: "diya" | "liya"; onClose: () => void; goParty: (id: number) => void;
}) {
  const { t, money, sym, shopId, showUndo } = useApp();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [party, setParty] = useState<{ id: number; name: string; photoUrl: string } | null>(null);
  const [amount, setAmount] = useState(""); const [detail, setDetail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const partiesQ = useQuery({ queryKey: ["parties", token, shopId], queryFn: () => api.listParties({ token, shopId }) });
  const parties = (partiesQ.data?.parties ?? []).filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));
  const add = useMutation({
    mutationFn: () => api.addEntry({ token, partyId: party?.id ?? 0, direction, amount: Number(amount), detail, date: todayStr(), dueDate: "" }),
    onSuccess: (r) => {
      void qc.invalidateQueries();
      showUndo(`${t("entrySaved")} — ${party?.name ?? ""} ${money(Number(amount))}`, async () => {
        await api.deleteEntry({ token, entryId: r.id });
        void qc.invalidateQueries();
      });
      onClose();
    },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  return (
    <Sheet title={t(direction === "diya" ? "quickGive" : "quickReceive")} onClose={onClose}>
      {!party ? (
        <div className="space-y-3">
          <p className="font-semibold text-[var(--text)]">{t("chooseCustomer")}</p>
          <div className="relative">
            <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
            <input aria-label={t("searchName")} className={`${inputCls} ps-10`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchName")} />
          </div>
          {partiesQ.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
          {partiesQ.data && parties.length === 0 && <p className="text-sm text-[var(--dim)]">{search ? t("noResult") : t("khataEmpty")}</p>}
          <div className="max-h-[50dvh] overflow-y-auto rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
            {parties.map((p) => (
              <button key={p.id} type="button" onClick={() => setParty({ id: p.id, name: p.name, photoUrl: p.photoUrl })}
                className="flex w-full items-center gap-3 border-b border-[var(--border)] px-3 py-2.5 text-start last:border-0">
                <PartyAvatar name={p.name} photoUrl={p.photoUrl} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-[var(--text)]">{p.name}</span>
                  <span className="block text-xs text-[var(--dim)]">{t(p.kind)}</span>
                </span>
                <span className={`font-bold tabular-nums ${p.balance > 0 ? "text-[var(--amber)]" : p.balance < 0 ? "text-[var(--red)]" : "text-[var(--dim)]"}`}>{money(Math.abs(p.balance))}</span>
                <ChevronRight size={16} className="shrink-0 text-[var(--dim)] rtl:rotate-180" />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setAdding(true)} className={ghostBtn + " w-full"}><Plus size={18} /> {t("newParty")}</button>
          {adding && <AddPartySheet token={token} onClose={() => setAdding(false)} onDone={(id) => { setAdding(false); goParty(id); }} />}
        </div>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!(Number(amount) > 0)) { setError(t("amountRequired")); return; } add.mutate(); }}>
          <button type="button" onClick={() => setParty(null)} className="flex items-center gap-3 rounded-2xl bg-[var(--surface)] px-3 py-2.5 ring-1 ring-[var(--border)]">
            <PartyAvatar name={party.name} photoUrl={party.photoUrl} size={40} />
            <span className="font-bold text-[var(--text)]">{party.name}</span>
            <span className="text-sm text-[var(--accent)]">{t("chooseCustomer")}</span>
          </button>
          <Field label={`${t("amount")} (${sym})`}>
            <div className="flex gap-2">
              <input {...FIELDS.addEntry.amount} aria-label={`${t("amount")} (${sym})`} className={inputCls} type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`${t("amount")} (${sym})`} required autoFocus />
              <CalcButton onUse={setAmount} />
            </div>
          </Field>
          <Field label={t("detail")}><input {...FIELDS.addEntry.detail} aria-label={t("detail")} className={inputCls} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder={t("detail")} /></Field>
          <ErrorNote text={error} />
          <button type="submit" className={primaryBtn} disabled={add.isPending}>{add.isPending ? t("saving") : t("saveEntry")}</button>
        </form>
      )}
    </Sheet>
  );
}

function GlobalSearch({ token, goParty, goInvoice, nav }: {
  token: string; goParty: (id: number) => void; goInvoice: (id: number) => void; nav: Nav;
}) {
  const { t, money, shopId } = useApp();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const partiesQ = useQuery({ queryKey: ["parties", token, shopId], queryFn: () => api.listParties({ token, shopId }), enabled: q.length > 0 });
  const invoicesQ = useQuery({ queryKey: ["invoices", token, shopId], queryFn: () => api.listInvoices({ token, shopId }), enabled: q.length > 0 });
  const stockQ = useQuery({ queryKey: ["stock", token, shopId], queryFn: () => api.listStock({ token, shopId }), enabled: q.length > 0 });
  const parties = (partiesQ.data?.parties ?? []).filter((p) => p.name.toLowerCase().includes(q) || p.phone.includes(q)).slice(0, 5);
  const invoices = (invoicesQ.data?.invoices ?? []).filter((i) => i.customerName.toLowerCase().includes(q) || String(i.number).includes(q)).slice(0, 5);
  const items = (stockQ.data?.items ?? []).filter((i) => i.name.toLowerCase().includes(q) || i.barcode.includes(q)).slice(0, 5);
  const empty = q.length > 0 && !partiesQ.isPending && parties.length === 0 && invoices.length === 0 && items.length === 0;
  return (
    <section aria-label={t("searchAll")}>
      <div className="relative">
        <Search size={20} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[var(--accent)]" />
        <input aria-label={t("searchAll")} className="w-full rounded-2xl border-2 border-[var(--accent)] bg-[var(--surface)] py-3.5 pe-3 ps-11 text-[var(--text)] shadow-sm outline-none"
          value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchAll")} />
      </div>
      {q.length > 0 && (
        <div className="mt-2 overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
          {empty && <p className="p-4 text-center text-sm text-[var(--dim)]">{t("noResult")}</p>}
          {parties.map((p) => (
            <button key={`p${p.id}`} type="button" onClick={() => goParty(p.id)} className="flex w-full items-center gap-3 border-b border-[var(--border)] px-3 py-2.5 text-start last:border-0">
              <PartyAvatar name={p.name} photoUrl={p.photoUrl} size={38} />
              <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[var(--text)]">{p.name}</span><span className="block text-xs text-[var(--dim)]">{t(p.kind)} • {t("khata")}</span></span>
              <span className="font-bold tabular-nums text-[var(--text)]">{money(Math.abs(p.balance))}</span>
            </button>
          ))}
          {invoices.map((i) => (
            <button key={`i${i.id}`} type="button" onClick={() => goInvoice(i.id)} className="flex w-full items-center gap-3 border-b border-[var(--border)] px-3 py-2.5 text-start last:border-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--green-bg)] text-[var(--accent)]"><ReceiptText size={19} /></span>
              <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[var(--text)]">#{i.number} • {i.customerName}</span><span className="block text-xs text-[var(--dim)]">{t("invoice")}</span></span>
              <span className="font-bold tabular-nums text-[var(--text)]">{money(i.total)}</span>
            </button>
          ))}
          {items.map((i) => (
            <button key={`s${i.id}`} type="button" onClick={() => nav("more", "stock")} className="flex w-full items-center gap-3 border-b border-[var(--border)] px-3 py-2.5 text-start last:border-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-alt)] text-[var(--accent)]"><Package size={19} /></span>
              <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[var(--text)]">{i.name}{i.isFavorite ? " ★" : ""}</span><span className="block text-xs text-[var(--dim)]">{t("stock")} • {i.qty} {unitLabelOf(t, i.unit)}</span></span>
              <span className="font-bold tabular-nums text-[var(--text)]">{money(i.salePrice)}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/* -------------------------------- Dashboard -------------------------------- */

type Nav = (tab: Tab, module?: Module) => void;
type Tab = "home" | "khata" | "invoices" | "ai" | "more" | "profile";
type Module = "stock" | "cash" | "expenses" | "reports" | "staff" | "quotations" | "dues" | "payments" | "shops" | "staffAccess" | "customerView" | "voice" | "qr" | "stockFinance" | "utilityFinance" | "multiDevices" | "businessCard" | "creditCheck" | "recycleBin" | "calculator";

function Dashboard({ token, account, goParty, nav, goInvoice, quickInvoice }: {
  token: string; account: Account; goParty: (id: number) => void; nav: Nav;
  goInvoice: (id: number) => void; quickInvoice: () => void;
}) {
  const [quickDir, setQuickDir] = useState<"diya" | "liya" | null>(null);
  const [addingKind, setAddingKind] = useState<"customer" | "supplier" | null>(null);
  const { t, money, lang, shopId, setShopId, can, online } = useApp();
  const q = useQuery({ queryKey: ["dashboard", token, shopId], queryFn: () => api.getDashboard({ token, today: todayStr(), shopId }) });
  const shopsQ = useQuery({ queryKey: ["shops", token], queryFn: () => api.listShops({ token }) });
  const duesQ = useQuery({ queryKey: ["dues", token, shopId], queryFn: () => api.listDues({ token, today: todayStr(), shopId }) });
  const d = q.data;
  const mask = (n: number) => (can("balances") ? money(n) : "•••");
  const tiles: { icon: ReactNode; label: string; onClick: () => void }[] = [
    { icon: <Users size={22} />, label: t("khata"), onClick: () => nav("khata") },
    { icon: <ReceiptText size={22} />, label: t("invoice"), onClick: () => nav("invoices") },
    { icon: <Package size={22} />, label: t("stock"), onClick: () => nav("more", "stock") },
    { icon: <Wallet size={22} />, label: t("cash"), onClick: () => nav("more", "cash") },
    { icon: <Sparkles size={22} />, label: t("aiAssistant"), onClick: () => nav("ai") },
    { icon: <Mic size={22} />, label: t("voiceEntry"), onClick: () => nav("more", "voice") },
    { icon: <BarChart3 size={22} />, label: t("reports"), onClick: () => nav("more", "reports") },
    { icon: <ContactRound size={22} />, label: t("businessCard"), onClick: () => nav("more", "businessCard") },
  ];
  return (
    <div className="space-y-5">
      <header className="brand-band relative overflow-hidden rounded-[2rem] px-5 py-5 shadow-lg">
        <div aria-hidden className="absolute -right-8 -top-12 h-36 w-36 rounded-full bg-white/10" />
        <div className="relative flex items-center gap-3.5">
          <BrandMark size={60} />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <BrandWordmark className="text-base text-white" />
              <FreeBadge />
            </p>
            <p className="mt-1 text-sm text-white/85">{t("hello")}, {account.name}</p>
            <h1 className="font-display truncate text-2xl font-extrabold text-white">{account.shopName}</h1>
            <p className="flex flex-wrap items-center gap-2 text-sm text-white/85">
              <span>{t(BUSINESS_TYPES.find((b) => b.value === account.businessType)?.labelKey ?? "other")}{account.city ? ` • ${account.city}` : ""}</span>
              <span className="inline-flex items-center gap-1 text-xs">{online ? <Wifi size={13} /> : <WifiOff size={13} />}{t(online ? "online" : "offline")}</span>
            </p>
            {account.showHijri && (
              <p className="mt-1 text-sm text-white/85">{fmtDate(todayStr(), lang)} • {hijriDate(todayStr(), lang)}</p>
            )}
          </div>
        </div>
      </header>

      <FreeForeverCard />

      <section aria-label={t("quickActions")} className="grid grid-cols-4 gap-2.5">
        <button type="button" onClick={() => setQuickDir("diya")}
          className="sk-quick rounded-3xl bg-[var(--amber-bg)] px-2 py-4 text-center ring-2 ring-[var(--amber)]">
          <ArrowUpRight size={28} className="mx-auto text-[var(--amber)]" />
          <span className="mt-1 block font-display text-sm font-extrabold leading-tight text-[var(--amber)]">{t("quickGive")}</span>
        </button>
        <button type="button" onClick={() => setQuickDir("liya")}
          className="sk-quick rounded-3xl bg-[var(--green-bg)] px-2 py-4 text-center ring-2 ring-[var(--accent)]">
          <ArrowDownLeft size={28} className="mx-auto text-[var(--accent)]" />
          <span className="mt-1 block font-display text-sm font-extrabold leading-tight text-[var(--accent)]">{t("quickReceive")}</span>
        </button>
        <button type="button" onClick={quickInvoice}
          className="hero-band rounded-3xl px-2 py-4 text-center text-[var(--on-accent)] shadow-md">
          <ReceiptText size={28} className="mx-auto" />
          <span className="mt-1 block font-display text-sm font-extrabold leading-tight">{t("makeInvoice")}</span>
        </button>
        <button type="button" onClick={() => nav("more", "qr")}
          className="brand-band relative rounded-3xl px-2 py-4 text-center shadow-md">
          <QrCode size={28} className="mx-auto text-[var(--brand-gold-soft)]" />
          <span className="mt-1 block font-display text-sm font-extrabold leading-tight">{t("qrTitle")}</span>
        </button>
      </section>
      {quickDir && <QuickEntrySheet token={token} direction={quickDir} onClose={() => setQuickDir(null)} goParty={(id) => { setQuickDir(null); goParty(id); }} />}

      <section aria-label={t("addCustomer")} className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => setAddingKind("customer")}
          className="btn-primary flex items-center justify-center gap-2 rounded-3xl bg-[var(--accent)] px-3 py-3.5 font-display font-extrabold text-[var(--accent-ink)]">
          <Plus size={20} /> {t("addCustomer")}
        </button>
        <button type="button" onClick={() => setAddingKind("supplier")}
          className="sk-tile flex items-center justify-center gap-2 rounded-3xl bg-[var(--surface)] px-3 py-3.5 font-display font-extrabold text-[var(--accent)] ring-2 ring-[var(--accent)]">
          <Plus size={20} /> {t("addSupplier")}
        </button>
      </section>
      {addingKind && <AddPartySheet token={token} initialKind={addingKind} onClose={() => setAddingKind(null)} onDone={(id) => { setAddingKind(null); goParty(id); }} />}

      <GlobalSearch token={token} goParty={goParty} goInvoice={goInvoice} nav={nav} />

      <div className="grid gap-3 sm:grid-cols-2">
        <LanguagePicker compact />
        {(shopsQ.data?.shops.length ?? 0) > 1 ? (
          <label className="block">
            <select aria-label={t("switchShop")} className={inputCls} value={shopId} onChange={(e) => setShopId(Number(e.target.value))}>
              {(shopsQ.data?.shops ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}{s.city ? ` — ${s.city}` : ""}</option>)}
            </select>
          </label>
        ) : (
          <button type="button" onClick={() => nav("more", "shops")} className={`${ghostBtn} w-full`}><Store size={18} /> {t("shops")}</button>
        )}
      </div>

      <section aria-label={t("quickActions")} className="grid grid-cols-4 gap-2 text-center">
        {tiles.map((a) => (
          <button key={a.label} type="button" onClick={a.onClick} className="sk-tile relative rounded-3xl bg-[var(--surface)] px-1 py-3.5 ring-1 ring-[var(--border)]">
            <span className="sk-tile-icon mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--green-bg)] text-[var(--accent)]">{a.icon}</span>
            <span className="mt-1 block text-[11px] font-semibold leading-tight text-[var(--text)]">{a.label}</span>
          </button>
        ))}
      </section>

      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.error && <ErrorNote text={errMsg(q.error, t("wrong"))} />}
      {d && (
        <>
          <section aria-label={t("balanceWord")} className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => nav("khata")} className="hero-band relative overflow-hidden rounded-3xl p-4 text-start text-[var(--accent-ink)] shadow-md">
              <span className="flex items-center gap-1 text-sm font-medium opacity-90"><ArrowDownLeft size={16} /> {t("toReceive")}</span>
              <span className="font-display mt-1 block text-2xl font-extrabold tabular-nums">{mask(d.lena)}</span>
              <span className="text-xs opacity-80">{t("peopleOwe")}</span>
            </button>
            <button type="button" onClick={() => nav("khata")} className="sk-tile rounded-3xl bg-[var(--surface)] p-4 text-start ring-1 ring-[var(--border)]">
              <span className="flex items-center gap-1 text-sm font-medium text-[var(--red)]"><ArrowUpRight size={16} /> {t("toPay")}</span>
              <span className="font-display mt-1 block text-2xl font-extrabold tabular-nums text-[var(--text)]">{mask(d.dena)}</span>
              <span className="text-xs text-[var(--dim)]">{t("youOwe")}</span>
            </button>
          </section>

          <section aria-label={t("dashboard")} className="space-y-3">
            <h2 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><LayoutDashboard size={20} className="text-[var(--accent)]" /> {t("dashboard")}</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: t("todaySale"), value: mask(d.todaySale), onClick: () => nav("invoices") },
                { label: t("monthSale"), value: mask(d.monthSale), onClick: () => nav("invoices") },
                { label: t("todayCashIn"), value: mask(d.todayCashIn), onClick: () => nav("more", "cash") },
                { label: t("todayCashOut"), value: mask(d.todayCashOut), onClick: () => nav("more", "cash") },
                { label: t("todayExpense"), value: mask(d.todayExpense), onClick: () => nav("more", "expenses") },
                { label: t("monthExpense"), value: mask(d.monthExpense), onClick: () => nav("more", "expenses") },
                { label: t("cashInHand"), value: mask(d.cashBalance), onClick: () => nav("more", "cash") },
                { label: `${t("pendingInvoices")} (${d.pendingInvoiceCount})`, value: mask(d.unpaidInvoiceTotal), onClick: () => nav("invoices") },
                { label: t("customersSuppliers"), value: `${d.customerCount} / ${d.supplierCount}`, onClick: () => nav("khata") },
                { label: `${t("dues")} (${d.duesCount})`, value: `${d.overdueCount} ${t("overdue")}`, onClick: () => nav("more", "dues") },
              ].map((x) => (
                <button key={x.label} type="button" onClick={x.onClick} className="sk-tile rounded-3xl bg-[var(--surface)] px-4 py-3.5 text-start ring-1 ring-[var(--border)]">
                  <span className="block text-xs font-medium text-[var(--dim)]">{x.label}</span>
                  <span className="font-display mt-0.5 block truncate text-lg font-extrabold tabular-nums text-[var(--text)]">{x.value}</span>
                </button>
              ))}
            </div>
            {d.lowStockCount > 0 && (
              <button type="button" onClick={() => nav("more", "stock")} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[var(--amber-bg)] px-4 py-3 text-start ring-1 ring-[var(--amber)]">
                <span className="min-w-0">
                  <span className="block font-bold text-[var(--amber)]">{t("lowStock")}: {d.lowStockCount}</span>
                  <span className="block truncate text-sm text-[var(--amber)]">{d.lowStockItems.map((x) => `${x.name} (${x.qty} ${unitLabelOf(t, x.unit)})`).join(", ")}</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-[var(--amber)] rtl:rotate-180" />
              </button>
            )}
            <div className={cardCls}>
              <p className="font-display font-bold text-[var(--text)]">{t("last7Days")}</p>
              <div className="mt-3 flex h-28 items-end gap-2" role="img" aria-label={t("last7Days")}>
                {d.last7Days.map((day) => {
                  const max = Math.max(1, ...d.last7Days.map((x) => Math.max(x.sale, x.cashIn)));
                  return (
                    <div key={day.date} className="flex flex-1 flex-col items-center gap-1">
                      <div className="flex h-20 w-full items-end justify-center gap-1">
                        <div title={`${t("todaySale")} ${money(day.sale)}`} className="w-2.5 rounded-t bg-[var(--accent)]" style={{ height: `${Math.max(3, (day.sale / max) * 100)}%` }} />
                        <div title={`${t("cashIn")} ${money(day.cashIn)}`} className="w-2.5 rounded-t bg-[var(--brand-gold)]" style={{ height: `${Math.max(3, (day.cashIn / max) * 100)}%` }} />
                      </div>
                      <span className="text-[10px] font-medium text-[var(--dim)]">{new Date(`${day.date}T00:00:00`).toLocaleDateString(lang === "roman-ur" ? "en-GB" : undefined, { weekday: "short" }).slice(0, 2)}</span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--dim)]">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent)]" />{t("sales")}</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[var(--brand-gold)]" />{t("cashIn")}</span>
              </p>
              <p className="font-display mt-4 font-bold text-[var(--text)]">{t("lenaVsDena")}</p>
              <div className="mt-2 space-y-2">
                {[{ label: t("toReceive"), value: d.lena, color: "var(--accent)" }, { label: t("toPay"), value: d.dena, color: "var(--red)" }].map((x) => (
                  <div key={x.label} className="flex items-center gap-2 text-sm">
                    <span className="w-24 shrink-0 text-[var(--dim)]">{x.label}</span>
                    <div className="h-4 flex-1 overflow-hidden rounded-full bg-[var(--surface-alt)]">
                      <div className="h-full rounded-full" style={{ width: `${Math.max(2, (x.value / Math.max(1, d.lena, d.dena)) * 100)}%`, background: x.color }} />
                    </div>
                    <span className="shrink-0 font-bold tabular-nums text-[var(--text)]">{mask(x.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <button type="button" onClick={() => nav("more", "qr")} className="brand-band relative block w-full overflow-hidden rounded-[2rem] p-5 text-start shadow-lg">
            <QrCode aria-hidden size={120} className="absolute -end-4 -top-4 text-white/10" />
            <span className="relative flex items-center gap-2">
              <span className="font-display text-2xl font-extrabold">{t("qrTitle")}</span>
            </span>
            <span className="relative mt-1 block text-sm text-white/85">{t("qrCardText")}</span>
          </button>

          <section aria-label={t("financing")} className="space-y-3">
            <h2 className="font-display text-lg font-extrabold tracking-wide text-[var(--text)]">{t("financing")}</h2>
            <button type="button" onClick={() => nav("more", "stockFinance")} className="sk-tile flex w-full items-center gap-3.5 rounded-3xl bg-[var(--surface)] p-4 text-start ring-1 ring-[var(--border)]">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--green-bg)] text-[var(--accent)]"><HandCoins size={26} /></span>
              <span className="min-w-0 flex-1">
                <span className="font-display flex flex-wrap items-center gap-2 font-extrabold text-[var(--text)]">{t("stockFinance")}</span>
                <span className="block text-sm text-[var(--dim)]">{t("stockFinanceText")}</span>
              </span>
              <ChevronRight size={20} className="shrink-0 text-[var(--accent)] rtl:rotate-180" />
            </button>
            <button type="button" onClick={() => nav("more", "utilityFinance")} className="sk-tile flex w-full items-center gap-3.5 rounded-3xl bg-[var(--surface)] p-4 text-start ring-1 ring-[var(--border)]">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--amber-bg)] text-[var(--amber)]"><Zap size={26} /></span>
              <span className="min-w-0 flex-1">
                <span className="font-display flex flex-wrap items-center gap-2 font-extrabold text-[var(--text)]">{t("utilityFinance")}</span>
                <span className="block text-sm text-[var(--dim)]">{t("utilityFinanceText")}</span>
              </span>
              <ChevronRight size={20} className="shrink-0 text-[var(--accent)] rtl:rotate-180" />
            </button>
          </section>

          {d.frequentParties.length > 0 && (
            <section aria-label={t("recentCustomers")}>
              <h2 className="font-display mb-2 text-base font-bold text-[var(--text)]">{t("recentCustomers")}</h2>
              <div className="flex flex-wrap gap-2">
                {d.frequentParties.map((p) => (
                  <button key={p.partyId} type="button" onClick={() => goParty(p.partyId)}
                    className="flex items-center gap-2 rounded-full bg-[var(--surface)] py-1.5 pe-4 ps-1.5 ring-1 ring-[var(--border)]">
                    <PartyAvatar name={p.name} photoUrl={p.photoUrl} size={34} />
                    <span className="max-w-28 truncate font-semibold text-[var(--text)]">{p.name}</span>
                    <span className={`text-sm font-bold tabular-nums ${p.balance > 0 ? "text-[var(--amber)]" : p.balance < 0 ? "text-[var(--red)]" : "text-[var(--dim)]"}`}>{mask(Math.abs(p.balance))}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section aria-label={t("dailyReport")} className="hero-band relative overflow-hidden rounded-3xl p-5 text-[var(--accent-ink)] shadow-md">
            <div aria-hidden className="absolute -right-8 -top-12 h-32 w-32 rounded-full bg-white/15" />
            <div className="relative">
              <p className="font-display text-lg font-extrabold">{t("dailyReport")}</p>
              <p className="text-sm opacity-90">{account.shopName} • {fmtDate(todayStr(), lang)}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-white/15 px-1 py-3">
                  <p className="text-xs opacity-90">{t("todaySale")}</p>
                  <p className="font-display mt-0.5 font-extrabold tabular-nums">{mask(d.todaySale)}</p>
                </div>
                <div className="rounded-2xl bg-white/15 px-1 py-3">
                  <p className="text-xs opacity-90">{t("todayReceived")}</p>
                  <p className="font-display mt-0.5 font-extrabold tabular-nums">{mask(d.todayReceived)}</p>
                </div>
                <div className="rounded-2xl bg-white/15 px-1 py-3">
                  <p className="text-xs opacity-90">{t("todayUdhaar")}</p>
                  <p className="font-display mt-0.5 font-extrabold tabular-nums">{mask(d.todayUdhaar)}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <a href={waLink("", `*${t("dailyReport")} — ${account.shopName}*\n${fmtDate(todayStr(), lang)}\n${t("todaySale")}: ${money(d.todaySale)}\n${t("todayReceived")}: ${money(d.todayReceived)}\n${t("todayUdhaar")}: ${money(d.todayUdhaar)}\n${t("toReceive")}: ${money(d.lena)}`)}
                  target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-xl bg-white px-3 py-2.5 font-bold text-[#0b6b3a]">
                  <MessageCircle size={18} /> {t("shareWhatsApp")}
                </a>
                <a href={waLink("", t("inviteMsg"))} target="_blank" rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-black/25 px-3 py-2.5 font-bold text-white ring-1 ring-white/40">
                  <Share2 size={18} /> {t("inviteFriend")}
                </a>
              </div>
            </div>
          </section>

          {(duesQ.data?.dues.length ?? 0) > 0 && (
            <button type="button" onClick={() => nav("more", "dues")} className="flex w-full items-center justify-between rounded-2xl bg-[var(--amber-bg)] px-4 py-3 text-start ring-1 ring-[var(--amber)]">
              <span className="font-semibold text-[var(--amber)]">{t("dues")}: {duesQ.data?.dues.length} ({duesQ.data?.dues.filter((x) => x.overdue).length} {t("overdue")})</span>
              <ChevronRight size={18} className="text-[var(--amber)] rtl:rotate-180" />
            </button>
          )}

          {d.partyCount === 0 && d.invoiceCount === 0 && (
            <section className={cardCls + " p-5"}>
              <h2 className="font-display text-lg font-bold text-[var(--text)]">{t("getStarted")}</h2>
              <p className="mt-1 text-sm text-[var(--dim)]">{t("getStartedText")}</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button type="button" className={primaryBtn} onClick={() => nav("khata")}><Users size={18} /> {t("openKhata")}</button>
                <button type="button" className={ghostBtn} onClick={() => nav("invoices")}><ReceiptText size={18} /> {t("createInvoice")}</button>
              </div>
            </section>
          )}

          {d.topDebtors.length > 0 && can("balances") && (
            <section>
              <h2 className="font-display mb-2 text-base font-bold text-[var(--text)]">{t("mostCredit")}</h2>
              <div className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
                {d.topDebtors.map((x) => (
                  <button key={x.partyId} type="button" onClick={() => goParty(x.partyId)} className="flex w-full items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3 text-start last:border-0">
                    <span className="flex min-w-0 items-center gap-3"><PartyAvatar name={x.name} photoUrl={x.photoUrl} size={38} /><span className="truncate font-medium text-[var(--text)]">{x.name}</span></span>
                    <span className="flex items-center gap-1 font-semibold tabular-nums text-[var(--amber)]">{money(x.balance)} <ChevronRight size={16} className="text-[var(--dim)] rtl:rotate-180" /></span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {d.recent.length > 0 && (
            <section>
              <h2 className="font-display mb-2 text-base font-bold text-[var(--text)]">{t("recentEntries")}</h2>
              <div className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
                {d.recent.map((e) => (
                  <button key={e.id} type="button" onClick={() => goParty(e.partyId)} className="flex w-full items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3 text-start last:border-0">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-[var(--text)]">{e.partyName}</span>
                      <span className="block truncate text-xs text-[var(--dim)]">{fmtDate(e.date, lang)}{e.detail ? ` • ${e.detail}` : ""}</span>
                    </span>
                    <span className={`shrink-0 font-semibold tabular-nums ${e.direction === "diya" ? "text-[var(--amber)]" : "text-[var(--accent)]"}`}>{e.direction === "diya" ? "+" : "−"} {mask(e.amount)}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/* ---------------------------------- Khata ---------------------------------- */

function AddPartySheet({ token, onClose, onDone, initialKind = "customer" }: {
  token: string; onClose: () => void; onDone: (id: number) => void;
  initialKind?: "customer" | "supplier";
}) {
  const { t, shopId, country } = useApp();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [kind, setKind] = useState<"customer" | "supplier">(initialKind);
  const [address, setAddress] = useState("");
  const [note, setNote] = useState(""); const [opening, setOpening] = useState("");
  const [openingDir, setOpeningDir] = useState<"diya" | "liya">("diya");
  const [photo, setPhoto] = useState<{ dataBase64: string; mimeType: string } | null>(null);
  const add = useMutation({
    mutationFn: async () => {
      const r = await api.addParty({ token, name, phone, kind, address, note, openingBalance: Number(opening) || 0, openingDirection: openingDir, date: todayStr(), shopId });
      if (photo) await api.setPartyPhoto({ token, partyId: r.id, dataBase64: photo.dataBase64, mimeType: photo.mimeType }).catch(() => {});
      return r;
    },
    onSuccess: (r) => { void qc.invalidateQueries(); onDone(r.id); },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  return (
    <Sheet title={t(kind === "customer" ? "addCustomer" : "addSupplier")} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) { setError(t("nameRequired")); return; } add.mutate(); }}>
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--surface-alt)] p-1">
          {([["customer", t("customer")], ["supplier", t("supplier")]] as const).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setKind(k)} className={`rounded-xl py-2.5 font-semibold ${kind === k ? "bg-[var(--surface)] text-[var(--text)] shadow-sm" : "text-[var(--dim)]"}`}>{label}</button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-[var(--surface-alt)] px-3 py-2.5">
          {photo ? <img src={`data:${photo.mimeType};base64,${photo.dataBase64}`} alt="" className="h-11 w-11 rounded-full object-cover" /> : <PartyAvatar name={name || "?"} size={44} />}
          <span className="flex items-center gap-2 font-semibold text-[var(--accent)]"><Camera size={18} /> {photo ? t("changePhoto") : t("addPhoto")}</span>
          <input aria-label={t("addPhoto")} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void resizePhoto(f).then(setPhoto).catch(() => setError(t("wrong"))); }} />
        </label>
        <Field label={t("name")}><input {...FIELDS.addParty.name} aria-label={t("name")} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder={t("name")} required /></Field>
        <Field label={t("mobileWhatsapp")}><PhoneInput value={phone} onChange={setPhone} defaultCountry={country} ariaLabel={t("mobile")} field={FIELDS.addParty.phone} /></Field>
        <Field label={t("customerAddress")}><input {...FIELDS.addParty.address} aria-label={t("customerAddress")} className={inputCls} value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t("customerAddress")} /></Field>
        <Field label={t("oldBalance")}><input {...FIELDS.addParty.openingBalance} aria-label={t("oldBalance")} className={inputCls} type="number" inputMode="decimal" value={opening} onChange={(e) => setOpening(e.target.value)} placeholder={t("oldBalance")} /></Field>
        {Number(opening) > 0 && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setOpeningDir("diya")} className={`rounded-xl px-3 py-2.5 font-medium ring-1 ${openingDir === "diya" ? "bg-[var(--amber-bg)] text-[var(--amber)] ring-[var(--amber)]" : "bg-[var(--surface)] text-[var(--dim)] ring-[var(--border)]"}`}>{t("theyOwe")}</button>
            <button type="button" onClick={() => setOpeningDir("liya")} className={`rounded-xl px-3 py-2.5 font-medium ring-1 ${openingDir === "liya" ? "bg-[var(--green-bg)] text-[var(--accent)] ring-[var(--accent)]" : "bg-[var(--surface)] text-[var(--dim)] ring-[var(--border)]"}`}>{t("iOwe")}</button>
          </div>
        )}
        <Field label={t("noteOpt")}><input {...FIELDS.addParty.note} aria-label={t("noteOpt")} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("noteOpt")} /></Field>
        <ErrorNote text={error} />
        <button type="submit" className={primaryBtn} disabled={add.isPending}><Plus size={18} />{add.isPending ? t("saving") : t(kind === "customer" ? "addCustomer" : "addSupplier")}</button>
      </form>
    </Sheet>
  );
}

function KhataList({ token, account, goParty }: { token: string; account: Account; goParty: (id: number) => void }) {
  const { t, money, lang, shopId, can } = useApp();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "customer" | "supplier">("all");
  const [adding, setAdding] = useState<"customer" | "supplier" | null>(null);
  const [printing, setPrinting] = useState(false);
  const q = useQuery({ queryKey: ["parties", token, shopId], queryFn: () => api.listParties({ token, shopId }) });
  const needle = search.trim().toLowerCase();
  const parties = (q.data?.parties ?? []).filter((p) => (filter === "all" || p.kind === filter)
    && (!needle || p.name.toLowerCase().includes(needle) || p.phone.replace(/\D/g, "").includes(needle.replace(/\D/g, "") || needle) || p.address.toLowerCase().includes(needle)));
  const lena = (q.data?.parties ?? []).reduce((s, p) => s + Math.max(0, p.balance), 0);
  const dena = (q.data?.parties ?? []).reduce((s, p) => s + Math.max(0, -p.balance), 0);
  const mask = (n: number) => (can("balances") ? money(n) : "•••");
  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--text)]">{t("khata")}</h1>
          <p className="text-sm text-[var(--dim)]">{t("toReceive")} <span className="font-semibold text-[var(--amber)]">{mask(lena)}</span>{"  •  "}{t("toPay")} <span className="font-semibold text-[var(--red)]">{mask(dena)}</span></p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {can("balances") && (
            <button type="button" aria-label={t("printKhataList")} onClick={() => setPrinting(true)} disabled={!q.data || q.data.parties.length === 0}
              className="flex items-center gap-1 rounded-xl bg-[var(--surface)] px-3 py-2.5 font-semibold text-[var(--accent)] ring-1 ring-[var(--border)] disabled:opacity-50">
              <Printer size={18} /> {t("print")}
            </button>
          )}
        </div>
      </header>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => setAdding("customer")} className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-3 py-3.5 font-display font-extrabold text-[var(--accent-ink)] shadow-md"><Plus size={20} /> {t("addCustomer")}</button>
        <button type="button" onClick={() => setAdding("supplier")} className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--surface)] px-3 py-3.5 font-display font-extrabold text-[var(--accent)] ring-2 ring-[var(--accent)]"><Plus size={20} /> {t("addSupplier")}</button>
      </div>
      <div className="relative">
        <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
        <input aria-label={t("searchName")} className={`${inputCls} ps-10`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchName")} />
      </div>
      <div className="flex gap-2">
        {([["all", t("all")], ["customer", t("customers")], ["supplier", t("suppliers")]] as const).map(([f, label]) => (
          <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ${filter === f ? "bg-[var(--accent)] text-[var(--accent-ink)] ring-[var(--accent)]" : "bg-[var(--surface)] text-[var(--dim)] ring-[var(--border)]"}`}>{label}</button>
        ))}
      </div>
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.error && <ErrorNote text={errMsg(q.error, t("wrong"))} />}
      {q.data && parties.length === 0 && (
        <div className="rounded-3xl bg-[var(--surface)] p-6 text-center ring-1 ring-[var(--border)]">
          <Users size={32} className="mx-auto text-[var(--dim)]" />
          <p className="mt-2 font-medium text-[var(--text)]">{search || filter !== "all" ? t("noResult") : t("khataEmpty")}</p>
          <p className="text-sm text-[var(--dim)]">{t("addFirst")}</p>
        </div>
      )}
      <div className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
        {parties.map((p) => (
          <button key={p.id} type="button" onClick={() => goParty(p.id)} className="flex w-full items-center gap-3 border-b border-[var(--border)] px-4 py-3 text-start last:border-0">
            <PartyAvatar name={p.name} photoUrl={p.photoUrl} size={44} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-[var(--text)]">{p.name}</span>
              <span className="block truncate text-xs text-[var(--dim)]">{t(p.kind)}{p.phone ? ` • ${p.phone}` : ""}{p.address ? ` • ${p.address}` : ""}{p.lastDate ? ` • ${fmtDate(p.lastDate, lang)}` : ""}</span>
            </span>
            <span className="text-end">
              <span className={`block font-bold tabular-nums ${p.balance > 0 ? "text-[var(--amber)]" : p.balance < 0 ? "text-[var(--red)]" : "text-[var(--dim)]"}`}>{mask(Math.abs(p.balance))}</span>
              <span className="block text-xs text-[var(--dim)]">{p.balance > 0 ? t("toReceive") : p.balance < 0 ? t("toPay") : t("settled")}</span>
            </span>
          </button>
        ))}
      </div>
      {adding && <AddPartySheet token={token} initialKind={adding} onClose={() => setAdding(null)} onDone={(id) => { setAdding(null); goParty(id); }} />}
      {printing && q.data && <KhataListPrint account={account} parties={q.data.parties} onClose={() => setPrinting(false)} />}
    </div>
  );
}

function PartyDetail({ token, partyId, account, back, goInvoice, makeInvoice }: {
  token: string; partyId: number; account: Account; back: () => void; nav: Nav;
  goInvoice: (id: number) => void; makeInvoice: (partyId: number) => void;
}) {
  const { t, money, sym, lang, showUndo, can } = useApp();
  const qc = useQueryClient();
  const [entryDir, setEntryDir] = useState<"diya" | "liya" | null>(null);
  const [amount, setAmount] = useState(""); const [detail, setDetail] = useState("");
  const [date, setDate] = useState(todayStr()); const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [shareCode, setShareCode] = useState("");
  const [printing, setPrinting] = useState(false);
  const q = useQuery({ queryKey: ["party", token, partyId], queryFn: () => api.getParty({ token, partyId }), enabled: partyId > 0 });
  const addEntry = useMutation({
    mutationFn: () => api.addEntry({ token, partyId, direction: entryDir ?? "diya", amount: Number(amount), detail, date, dueDate: entryDir === "diya" ? dueDate : "" }),
    onSuccess: (r) => {
      void qc.invalidateQueries();
      showUndo(`${t("entrySaved")} — ${money(Number(amount))}${r.offlineQueued ? ` • ${t("queuedOffline")}` : ""}`, async () => {
        if (r.id < 0) { removeQueuedByTempId(r.id); void qc.invalidateQueries(); return; }
        await api.deleteEntry({ token, entryId: r.id }); void qc.invalidateQueries();
      });
      setEntryDir(null); setAmount(""); setDetail(""); setDueDate(""); setError(null);
    },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const deleteEntry = useMutation({ mutationFn: (entryId: number) => api.deleteEntry({ token, entryId }), onSuccess: () => void qc.invalidateQueries(), onError: (e) => setError(errMsg(e, t("wrong"))) });
  const deleteParty = useMutation({ mutationFn: () => api.deleteParty({ token, partyId }), onSuccess: () => { void qc.invalidateQueries(); back(); }, onError: (e) => setError(errMsg(e, t("wrong"))) });
  const genCode = useMutation({ mutationFn: () => api.generateCustomerCode({ token, partyId }), onSuccess: (r) => setShareCode(r.code), onError: (e) => setError(errMsg(e, t("wrong"))) });
  const setPhoto = useMutation({ mutationFn: (v: { dataBase64: string; mimeType: string }) => api.setPartyPhoto({ token, partyId, dataBase64: v.dataBase64, mimeType: v.mimeType }), onSuccess: () => void qc.invalidateQueries(), onError: (e) => setError(errMsg(e, t("wrong"))) });
  const pdfShare = usePdfShare({ expectPrepare: true });
  const party = q.data?.party;
  const balance = party?.balance ?? 0;
  const code = shareCode || party?.shareCode || "";
  // Pre-build the khata PDF File as soon as the page opens, so the
  // Share tap can share the file directly inside the tap gesture.
  const khataKey = party && q.data ? khataPdfCacheKey(account, party, q.data.entries, "all", lang) : "";
  useEffect(() => {
    if (!khataKey || !party || !q.data || !can("balances")) return;
    const entries = q.data.entries;
    pdfShare.prepare(khataKey, () => khataPdfBlob(account, party, entries, "all", t, money, lang), `smartkhata-khata-${pdfSlug(party.name)}.pdf`, () => khataPhotoBlob(account, party, entries, "all", t, money, lang), `smartkhata-khata-${pdfSlug(party.name)}.png`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [khataKey]);
  return (
    <div className="space-y-4">
      <button type="button" onClick={back} className="flex items-center gap-1 font-medium text-[var(--accent)]"><ArrowLeft size={18} className="rtl:rotate-180" /> {t("khata")}</button>
      {q.isPending && partyId > 0 && !q.data && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.error && !q.data && <ErrorNote text={errMsg(q.error, t("wrong"))} />}
      {party && q.data && (
        <>
          <header className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
            <div className="flex items-center gap-3">
              <PartyAvatar name={party.name} photoUrl={party.photoUrl} size={56} />
              <div className="min-w-0">
                <h1 className="font-display truncate text-xl font-extrabold text-[var(--text)]">{party.name}</h1>
                <p className="text-sm text-[var(--dim)]">{t(party.kind)}{party.phone ? ` • ${party.phone}` : ""}{party.note ? ` • ${party.note}` : ""}</p>
                {party.address && <p className="text-sm text-[var(--dim)]">{party.address}</p>}
                <div className="mt-1 flex flex-wrap gap-3">
                  <label className="flex cursor-pointer items-center gap-1 text-sm font-semibold text-[var(--accent)]">
                    <Camera size={15} /> {party.photoUrl ? t("changePhoto") : t("addPhoto")}
                    <input aria-label={t("addPhoto")} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void resizePhoto(f).then((v) => setPhoto.mutate(v)).catch(() => setError(t("wrong"))); }} />
                  </label>
                  {party.photoUrl && <button type="button" onClick={() => setPhoto.mutate({ dataBase64: "", mimeType: "image/jpeg" })} className="text-sm font-semibold text-[var(--red)]">{t("removePhoto")}</button>}
                </div>
              </div>
            </div>
            <p className="mt-3 text-sm text-[var(--dim)]">{balance > 0 ? t("youReceive") : balance < 0 ? t("youPay") : t("balanceSettled")}</p>
            <p className={`font-display text-3xl font-extrabold tabular-nums ${balance > 0 ? "text-[var(--amber)]" : balance < 0 ? "text-[var(--red)]" : "text-[var(--text)]"}`}>{money(Math.abs(balance))}</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setEntryDir("diya")} className="flex items-center justify-center gap-1 rounded-xl bg-[var(--amber-bg)] px-3 py-3 font-semibold text-[var(--amber)] ring-1 ring-[var(--amber)]"><ArrowUpRight size={18} /> {t("gaveCredit")}</button>
              <button type="button" onClick={() => setEntryDir("liya")} className="flex items-center justify-center gap-1 rounded-xl bg-[var(--green-bg)] px-3 py-3 font-semibold text-[var(--accent)] ring-1 ring-[var(--accent)]"><ArrowDownLeft size={18} /> {t("receivedPay")}</button>
            </div>
            {balance > 0 && !can("balances") && (
              <a href={waLink(party.phone, t("reminderMsg", { name: party.name, shop: account.shopName, amount: money(balance) }), countryOf(account.country).dial)} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-[#1faa55] px-3 py-3 font-semibold text-white"><MessageCircle size={18} /> {t("waReminder")}</a>
            )}
            {can("balances") && (
              <div className="mt-3">
                <PdfActionRow
                  shareState={pdfShare.preparedStateFor(khataKey)}
                  onShareClick={pdfShare.shareTap({
                    cacheKey: khataKey,
                    makePdf: () => khataPdfBlob(account, party, q.data.entries, "all", t, money, lang),
                    filename: `smartkhata-khata-${pdfSlug(party.name)}.pdf`,
                    makePhoto: () => khataPhotoBlob(account, party, q.data.entries, "all", t, money, lang),
                    photoFilename: `smartkhata-khata-${pdfSlug(party.name)}.png`,
                    phone: party.phone, dial: countryOf(account.country).dial,
                  })}
                  onShareRetry={() => pdfShare.prepare(khataKey, () => khataPdfBlob(account, party, q.data.entries, "all", t, money, lang), `smartkhata-khata-${pdfSlug(party.name)}.pdf`, () => khataPhotoBlob(account, party, q.data.entries, "all", t, money, lang), `smartkhata-khata-${pdfSlug(party.name)}.png`)}
                  downloadHref={pdfShare.downloadHrefFor(khataKey)}
                  downloadFilename={`smartkhata-khata-${pdfSlug(party.name)}.pdf`}
                  onDownloadClick={() => pdfShare.markDownloadTapped(khataKey, `smartkhata-khata-${pdfSlug(party.name)}.pdf`)}
                  downloadBusy={pdfShare.downloading}
                  onDownload={() => pdfShare.download({
                    cacheKey: khataKey,
                    makePdf: () => khataPdfBlob(account, party, q.data.entries, "all", t, money, lang),
                    filename: `smartkhata-khata-${pdfSlug(party.name)}.pdf`,
                  })}
                  onDownloadPhoto={() => pdfShare.downloadPhoto({
                    cacheKey: khataKey,
                    makePhoto: () => khataPhotoBlob(account, party, q.data.entries, "all", t, money, lang),
                    photoFilename: `smartkhata-khata-${pdfSlug(party.name)}.png`,
                  })}
                />
              </div>
            )}
            <div className="mt-3"><PdfShareNote note={pdfShare.note} /></div>
            <div className={`mt-3 grid gap-3 ${party.kind === "customer" && can("balances") ? "grid-cols-2" : "grid-cols-1"}`}>
              {party.kind === "customer" && (
                <button type="button" onClick={() => makeInvoice(party.id)} className="flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-3 py-3 font-semibold text-[var(--accent-ink)]"><ReceiptText size={18} /> {t("makeInvoiceFor")}</button>
              )}
              {can("balances") && (
                <button type="button" onClick={() => setPrinting(true)} className="flex items-center justify-center gap-2 rounded-xl bg-[var(--surface-alt)] px-3 py-3 font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]"><Printer size={18} /> {t("printStatement")}</button>
              )}
            </div>
            <div className="mt-3 rounded-2xl bg-[var(--surface-alt)] p-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]"><Share2 size={16} /> {t("customerView")}</p>
              {code ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <code className="rounded-lg bg-[var(--surface)] px-2 py-1 font-bold text-[var(--text)]">{code}</code>
                  <a href={waLink(party.phone, `${account.shopName} — ${t("customerView")}: ${t("code")} ${code}. SmartKhata > ${t("customerView")} > ${t("enterCode")}.`, countryOf(account.country).dial)} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-lg bg-[#1faa55] px-3 py-1.5 text-sm font-semibold text-white"><MessageCircle size={15} /> {t("shareCode")}</a>
                </div>
              ) : (
                <button type="button" disabled={genCode.isPending} onClick={() => genCode.mutate()} className="mt-2 rounded-lg bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">{t("shareCode")}</button>
              )}
            </div>
          </header>
          <ErrorNote text={error} />
          <section aria-label={t("creditScoreWord")} className={cardCls}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display flex items-center gap-2 font-bold text-[var(--text)]"><Gauge size={19} className="text-[var(--accent)]" /> {t("creditScoreWord")}</h2>
              <span className="font-display text-2xl font-extrabold tabular-nums text-[var(--text)]">{q.data.credit.score}<span className="text-sm font-bold text-[var(--dim)]">/100</span></span>
            </div>
            <>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface-alt)]">
                  <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${q.data.credit.score}%` }} />
                </div>
                <p className="mt-2 text-sm text-[var(--dim)]">
                  {t(q.data.credit.grade === "excellent" ? "gradeExcellent" : q.data.credit.grade === "good" ? "gradeGood" : q.data.credit.grade === "average" ? "gradeAverage" : q.data.credit.grade === "risky" ? "gradeRisky" : "gradeNew")}
                  {" • "}{t("totalCredit")}: {money(q.data.credit.totalCredit)}
                  {" • "}{t("totalRepaid")}: {money(q.data.credit.totalRepaid)}
                  {q.data.credit.overdueCount > 0 && <>{" • "}<span className="font-semibold text-[var(--red)]">{t("overdueDues")}: {q.data.credit.overdueCount} ({money(q.data.credit.overdueAmount)})</span></>}
                </p>
              </>
          </section>
          {q.data.entries.some((e) => e.direction === "diya" && e.dueDate) && balance > 0 && (
            <section aria-label={t("remindersWord")}>
              <h2 className="font-display mb-2 text-base font-bold text-[var(--text)]">{t("remindersWord")}</h2>
              <div className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
                {q.data.entries.filter((e) => e.direction === "diya" && e.dueDate).map((e) => {
                  const overdue = e.dueDate < todayStr();
                  return (
                    <div key={e.id} className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0">
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-[var(--text)]">{e.detail || t("gave")}</span>
                        <span className={`block text-xs font-semibold ${overdue ? "text-[var(--red)]" : "text-[var(--dim)]"}`}>{t("dueDate")}: {fmtDate(e.dueDate, lang)}{overdue ? ` • ${t("overdue")}` : ""}</span>
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-[var(--amber)]">{money(e.amount)}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          <section aria-label={t("customerInvoices")}>
            <h2 className="font-display mb-2 text-base font-bold text-[var(--text)]">{t("customerInvoices")} ({q.data.invoices.length})</h2>
            {q.data.invoices.length === 0
              ? <p className="rounded-2xl bg-[var(--surface)] p-4 text-sm text-[var(--dim)] ring-1 ring-[var(--border)]">{t("noCustomerInvoices")}</p>
              : (
                <div className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
                  {q.data.invoices.map((inv) => {
                    const invDue = inv.total - inv.paid;
                    return (
                      <button key={inv.id} type="button" onClick={() => goInvoice(inv.id)} className="flex w-full items-center gap-3 border-b border-[var(--border)] px-4 py-3 text-start last:border-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--green-bg)] text-[var(--accent)]"><ReceiptText size={19} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-[var(--text)]">{t("invoice")} #{inv.number} • {inv.customerName}</span>
                          <span className="block text-xs text-[var(--dim)]">{fmtDate(inv.date, lang)} • {inv.items.length} {t("item")}</span>
                        </span>
                        <span className="text-end">
                          <span className="block font-bold tabular-nums text-[var(--text)]">{money(inv.total)}</span>
                          <span className={`block text-xs font-medium ${invDue > 0 ? "text-[var(--amber)]" : "text-[var(--accent)]"}`}>{invDue > 0 ? `${t("due")} ${money(invDue)}` : t("paid")}</span>
                        </span>
                        <ChevronRight size={16} className="shrink-0 text-[var(--dim)] rtl:rotate-180" />
                      </button>
                    );
                  })}
                </div>
              )}
          </section>
          <section>
            <h2 className="font-display mb-2 text-base font-bold text-[var(--text)]">{t("history")}</h2>
            {q.data.entries.length === 0 && <p className="rounded-2xl bg-[var(--surface)] p-4 text-sm text-[var(--dim)] ring-1 ring-[var(--border)]">{t("noEntries")}</p>}
            <div className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
              {q.data.entries.map((e) => (
                <div key={e.id} className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${e.direction === "diya" ? "bg-[var(--amber-bg)] text-[var(--amber)]" : "bg-[var(--green-bg)] text-[var(--accent)]"}`}>{e.direction === "diya" ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-[var(--text)]">{e.detail || t(e.direction === "diya" ? "gave" : "received")}</span>
                    <span className="block text-xs text-[var(--dim)]">{fmtDate(e.date, lang)} • {t("balanceWord")} {money(Math.abs(e.runningBalance))}{e.dueDate ? ` • ${t("dueDate")}: ${fmtDate(e.dueDate, lang)}` : ""}</span>
                  </span>
                  <span className={`font-bold tabular-nums ${e.direction === "diya" ? "text-[var(--amber)]" : "text-[var(--accent)]"}`}>{money(e.amount)}</span>
                  <button type="button" aria-label={t("deleteEntry")} onClick={() => deleteEntry.mutate(e.id)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--dim)]"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          </section>
          {confirmDelete ? (
            <div className="rounded-2xl bg-[var(--red-bg)] p-4">
              <p className="text-sm font-medium text-[var(--red)]">{t("deletePartyQ", { name: party.name })}</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button type="button" className={ghostBtn} onClick={() => setConfirmDelete(false)}>{t("keepIt")}</button>
                <button type="button" className="flex items-center justify-center gap-2 rounded-xl bg-[var(--red)] px-4 py-2.5 font-semibold text-white disabled:opacity-50" disabled={deleteParty.isPending} onClick={() => deleteParty.mutate()}><Trash2 size={16} /> {t("deleteBtn")}</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="mx-auto flex items-center gap-1 text-sm font-medium text-[var(--red)]"><Trash2 size={15} /> {t("deleteParty")}</button>
          )}
        </>
      )}
      {entryDir && party && (
        <Sheet title={t(entryDir === "diya" ? "gaveTo" : "receivedFrom", { name: party.name })} onClose={() => setEntryDir(null)}>
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            if (!(Number(amount) > 0)) { setError(t("amountRequired")); return; }
            addEntry.mutate();
          }}>
            <Field label={`${t("amount")} (${sym})`}><div className="flex gap-2"><input {...FIELDS.addEntry.amount} aria-label={`${t("amount")} (${sym})`} className={inputCls} type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`${t("amount")} (${sym})`} required autoFocus /><CalcButton onUse={setAmount} /></div></Field>
            <Field label={t("detail")}><input {...FIELDS.addEntry.detail} aria-label={t("detail")} className={inputCls} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder={t("detail")} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("date")}><input {...FIELDS.addEntry.date} aria-label={t("date")} className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></Field>
              {entryDir === "diya" && (
                <Field label={t("dueDate")}><input {...FIELDS.addEntry.dueDate} aria-label={t("dueDate")} className={inputCls} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
              )}
            </div>
            <ErrorNote text={error} />
            <button type="submit" className={primaryBtn} disabled={addEntry.isPending}>{addEntry.isPending ? t("saving") : t("saveEntry")}</button>
          </form>
        </Sheet>
      )}
      {printing && party && q.data && (
        <KhataStatementPrint account={account} party={party} entries={q.data.entries} onClose={() => setPrinting(false)} />
      )}
    </div>
  );
}

/* ------------------------- Barcode scanner ------------------------- */

function BarcodeScanner({ token, onClose, onCode }: { token: string; onClose: () => void; onCode: (code: string, item: { name: string; salePrice: number; unit: string } | null) => void }) {
  const { t } = useApp();
  const [manual, setManual] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const lookup = async (code: string) => {
    try {
      const r = await api.lookupBarcode({ token, code });
      onCode(code, r.item ? { name: r.item.name, salePrice: r.item.salePrice, unit: r.item.unit } : null);
    } catch {
      onCode(code, null);
    }
  };

  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    const Detector = (window as unknown as { BarcodeDetector?: new (o?: object) => { detect: (v: HTMLVideoElement) => Promise<{ rawValue?: string }[]> } }).BarcodeDetector;
    if (!navigator.mediaDevices?.getUserMedia || !Detector) {
      setMsg(t("manualCode"));
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
      .then(async (stream) => {
        if (cancelled) { stream.getTracks().forEach((x) => x.stop()); return; }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play().catch(() => {});
        const detector = new Detector({ formats: ["ean_13", "ean_8", "code_128", "code_39", "qr_code", "upc_a", "upc_e"] });
        const tick = async () => {
          if (cancelled) return;
          try {
            const codes = await detector.detect(video);
            const value = codes[0]?.rawValue;
            if (value) { void lookup(value); return; }
          } catch { /* keep scanning */ }
          raf = requestAnimationFrame(() => void tick());
        };
        void tick();
      })
      .catch(() => setMsg(t("manualCode")));
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      streamRef.current?.getTracks().forEach((x) => x.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Sheet title={t("scanBarcode")} onClose={onClose}
      footer={<button type="button" onClick={onClose} className={`${ghostBtn} w-full py-3.5`}>{t("cancelWord")}</button>}>
      <div className="space-y-4">
        <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full rounded-2xl bg-black object-cover" aria-label={t("scanBarcode")} />
        {msg && <p className="text-sm text-[var(--dim)]">{msg}</p>}
        <Field label={t("manualCode")}>
          <div className="flex gap-2">
            <input {...FIELDS.lookupBarcode.code} aria-label={t("manualCode")} className={inputCls} value={manual} onChange={(e) => setManual(e.target.value)} placeholder={t("manualCode")} />
            <button type="button" className="shrink-0 rounded-xl bg-[var(--accent)] px-4 font-semibold text-[var(--accent-ink)] disabled:opacity-50" disabled={!manual.trim()} onClick={() => void lookup(manual.trim())}>{t("add")}</button>
          </div>
        </Field>
      </div>
    </Sheet>
  );
}

/* --------------------------------- Invoices -------------------------------- */

const THEMES: { value: ThemeName; labelKey: TKey; head: string; headText: string; accent: string; soft: string }[] = [
  { value: "green", labelKey: "themeGreen", head: "#0b6b3a", headText: "#ffffff", accent: "#0b6b3a", soft: "#e3f2e7" },
  { value: "royal", labelKey: "themeRoyal", head: "#1d4ed8", headText: "#ffffff", accent: "#1d4ed8", soft: "#e0e9fd" },
  { value: "sunset", labelKey: "themeSunset", head: "#c2410c", headText: "#ffffff", accent: "#c2410c", soft: "#fdeadd" },
  { value: "rose", labelKey: "themeRose", head: "#be185d", headText: "#ffffff", accent: "#be185d", soft: "#fbe7ef" },
  { value: "teal", labelKey: "themeTeal", head: "#0f766e", headText: "#ffffff", accent: "#0f766e", soft: "#d9f0ec" },
  { value: "gold", labelKey: "themeGold", head: "#92400e", headText: "#ffffff", accent: "#b45309", soft: "#f7ecd4" },
  { value: "classic", labelKey: "themeClassic", head: "#1f2937", headText: "#ffffff", accent: "#1f2937", soft: "#f3f4f6" },
  { value: "minimal", labelKey: "themeMinimal", head: "#ffffff", headText: "#111111", accent: "#111111", soft: "#f7f7f7" },
];
const themeOf = (th: ThemeName) => THEMES.find((x) => x.value === th) ?? THEMES[0]!;

function paymentLines(account: Account, t: AppCtx["t"]): string[] {
  const lines: string[] = [];
  if (account.easypaisa) lines.push(`${t("easypaisa")}: ${account.easypaisa}`);
  if (account.jazzcash) lines.push(`${t("jazzcash")}: ${account.jazzcash}`);
  if (account.bankName) lines.push(`${t("bankName")}: ${account.bankName}`);
  if (account.accountTitle) lines.push(`${t("accountTitle")}: ${account.accountTitle}`);
  if (account.iban) lines.push(`${t("iban")}: ${account.iban}`);
  if (account.bankDetails) lines.push(`${t("bankDetails")}: ${account.bankDetails}`);
  return lines;
}
const taxLabelOf = (account: Account, t: AppCtx["t"]) =>
  isGulf(account.country) || account.taxNumber ? t("vat") : t("tax");

/* ---------------- WhatsApp PDF sharing ----------------
   Invoice and khata WhatsApp shares go as a DIRECT PDF FILE (Logo 1,
   shop name, items/entries, Paid/Baqaya stamp, payment details) —
   never a link and never with any words. The PDF File is built and
   cached the moment the page opens; the Share tap then calls
   navigator.share({ files: [pdfFile] }) synchronously inside the tap
   gesture, so Android Chrome opens the share sheet and WhatsApp
   receives the file itself. A server-hosted PDF link is kept only as
   a last-resort fallback for a device/browser that truly cannot
   share files (canShare({files}) === false / no share API), and for
   the Download button. */

const pdfSlug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "khata";

function shopSubLines(account: Account, t: AppCtx["t"]): string[] {
  return [
    [account.businessAddress, account.city].filter(Boolean).join(", "),
    account.phone,
    account.taxNumber ? `${t("taxNumber")}: ${account.taxNumber}` : "",
  ].filter(Boolean);
}

function invoicePdfData(invoice: Invoice, account: Account, t: AppCtx["t"], money: AppCtx["money"], lang: Lang) {
  const th = themeOf(invoice.theme);
  const due = invoice.total - invoice.paid;
  const taxLabel = taxLabelOf(account, t);
  const vatAmount = ((invoice.subtotal - invoice.discount) * invoice.taxPercent) / 100;
  return {
    logoSrc: logoMark,
    shopName: account.shopName,
    shopSubLines: shopSubLines(account, t),
    docTitle: `${t("invoice")} #${invoice.number}`,
    dateLine: fmtDate(invoice.date, lang),
    hijriLine: account.showHijri ? hijriDate(invoice.date, lang) : undefined,
    customerLabel: t("customer"),
    customerName: invoice.customerName,
    customerPhone: invoice.customerPhone,
    stampText: due > 0 ? t("due") : t("paid"),
    stampPaid: due <= 0,
    columns: { item: t("item"), qty: t("qty"), rate: t("rate"), amount: t("amount") },
    items: invoice.items.map((i) => ({
      name: i.name,
      qtyText: `${i.qty} ${unitLabelOf(t, i.unit)}`,
      rateText: money(i.rate),
      amountText: money(i.qty * i.rate),
    })),
    totals: [
      { label: t("subtotal"), value: money(invoice.subtotal) },
      ...(invoice.discount > 0 ? [{ label: t("discount"), value: `−${money(invoice.discount)}` }] : []),
      ...(invoice.taxPercent > 0 ? [{ label: `${taxLabel} ${invoice.taxPercent}%`, value: money(vatAmount) }] : []),
      { label: t("total"), value: money(invoice.total), bold: true, accent: true },
      { label: t("paid"), value: money(invoice.paid) },
      { label: t("due"), value: money(due) },
    ],
    note: invoice.note || undefined,
    paymentTitle: t("paymentDetails"),
    paymentLines: paymentLines(account, t),
    thanks: t("thanks"),
    head: th.head, headText: th.headText, accent: th.accent, soft: th.soft,
  };
}
function invoicePdfBlob(invoice: Invoice, account: Account, t: AppCtx["t"], money: AppCtx["money"], lang: Lang): Promise<Blob> {
  return buildInvoicePdf(invoicePdfData(invoice, account, t, money, lang));
}
function invoicePhotoBlob(invoice: Invoice, account: Account, t: AppCtx["t"], money: AppCtx["money"], lang: Lang): Promise<Blob> {
  return buildInvoiceImage(invoicePdfData(invoice, account, t, money, lang));
}

function khataStatementData(entries: PartyEntry[], range: "month" | "all") {
  const chrono = [...entries].reverse();
  const monthStart = `${todayStr().slice(0, 7)}-01`;
  const shown = range === "month" ? chrono.filter((e) => e.date >= monthStart) : chrono;
  const opening = range === "month"
    ? chrono.filter((e) => e.date < monthStart).reduce((s, e) => s + (e.direction === "diya" ? e.amount : -e.amount), 0)
    : 0;
  const totalGave = shown.filter((e) => e.direction === "diya").reduce((s, e) => s + e.amount, 0);
  const totalReceived = shown.filter((e) => e.direction === "liya").reduce((s, e) => s + e.amount, 0);
  return { shown, opening, totalGave, totalReceived };
}

function khataPdfData(account: Account, party: PartyInfo, entries: PartyEntry[], range: "month" | "all", t: AppCtx["t"], money: AppCtx["money"], lang: Lang) {
  const { shown, opening, totalGave, totalReceived } = khataStatementData(entries, range);
  const balLabel = (b: number) => (b > 0 ? t("toReceive") : b < 0 ? t("toPay") : t("settled"));
  const balText = (b: number) => `${b < 0 ? "−" : ""}${money(Math.abs(b))}`;
  return {
    logoSrc: logoMark,
    shopName: account.shopName,
    shopSubLines: shopSubLines(account, t),
    docTitle: t("khataStatement"),
    dateLine: fmtDate(todayStr(), lang),
    rangeLine: range === "month" ? t("thisMonth") : undefined,
    partyName: party.name,
    partySubLine: [t(party.kind), party.phone].filter(Boolean).join(" • "),
    closingLabel: t("closingBalance"),
    closingValue: money(Math.abs(party.balance)),
    closingSub: balLabel(party.balance),
    balanceColor: party.balance > 0 ? "#b97a08" : party.balance < 0 ? "#c0392b" : "#5c6b60",
    columns: { date: t("date"), gave: t("gave"), received: t("received"), balance: t("balanceWord") },
    openingRow: opening !== 0 ? { label: t("openingBalance"), balanceText: balText(opening) } : undefined,
    rows: shown.map((e) => ({
      dateText: fmtDate(e.date, lang),
      detail: e.detail,
      gaveText: e.direction === "diya" ? money(e.amount) : "",
      receivedText: e.direction === "liya" ? money(e.amount) : "",
      balanceText: balText(e.runningBalance),
    })),
    emptyText: t("noEntries"),
    totals: [
      { label: t("totalGave"), value: money(totalGave) },
      { label: t("totalReceived"), value: money(totalReceived) },
      { label: t("closingBalance"), value: money(Math.abs(party.balance)), bold: true, accent: true },
    ],
    paymentTitle: t("paymentDetails"),
    paymentLines: paymentLines(account, t),
    thanks: t("thanks"),
  };
}
function khataPdfBlob(account: Account, party: PartyInfo, entries: PartyEntry[], range: "month" | "all", t: AppCtx["t"], money: AppCtx["money"], lang: Lang): Promise<Blob> {
  return buildKhataPdf(khataPdfData(account, party, entries, range, t, money, lang));
}
function khataPhotoBlob(account: Account, party: PartyInfo, entries: PartyEntry[], range: "month" | "all", t: AppCtx["t"], money: AppCtx["money"], lang: Lang): Promise<Blob> {
  return buildKhataImage(khataPdfData(account, party, entries, range, t, money, lang));
}

type PdfShareNoteData = { msg: string; waUrl?: string; pdfUrl?: string; filename?: string; kind?: "info" | "error" | "success" } | null;

/* Pre-generated PDF cache, shared across screens. Browsers only allow
   navigator.share during the tap gesture, so the PDF must already
   exist when "Share on WhatsApp" is tapped: invoice/khata pages call
   prepare() when they open, and the tap then opens the phone share
   sheet (WhatsApp with the PDF attached) synchronously. Keys are
   content signatures, so a changed invoice/khata never reuses a
   stale PDF. */
const pdfCache = new Map<string, { promise: Promise<Blob>; blob: Blob | null; file: File | null; photoBlob: Blob | null; photoFile: File | null; photoPromise: Promise<Blob> | null }>();

function preparePhoto(cacheKey: string, makePhoto?: () => Promise<Blob>, photoFilename?: string): Promise<Blob> | null {
  const entry = pdfCache.get(cacheKey);
  if (!entry || !makePhoto) return entry?.photoPromise ?? null;
  if (!entry.photoPromise) {
    entry.photoPromise = Promise.resolve().then(makePhoto).then(async (blob) => {
      await assertPhotoBlob(blob);
      entry.photoBlob = blob;
      if (photoFilename) entry.photoFile = createPhotoFile(blob, photoFilename);
      return blob;
    }).catch((e: unknown) => { entry.photoPromise = null; throw e; });
    void entry.photoPromise.catch(() => { /* photo is best-effort; PDF share still works */ });
  } else if (photoFilename && entry.photoBlob && !entry.photoFile) {
    entry.photoFile = createPhotoFile(entry.photoBlob, photoFilename);
  }
  return entry.photoPromise;
}

function preparePdf(cacheKey: string, makePdf: () => Promise<Blob>, filename?: string, makePhoto?: () => Promise<Blob>, photoFilename?: string): Promise<Blob> {
  const existing = pdfCache.get(cacheKey);
  if (existing) {
    if (filename && existing.blob && !existing.file) existing.file = createPdfFile(existing.blob, filename);
    void preparePhoto(cacheKey, makePhoto, photoFilename);
    return existing.promise;
  }
  const entry: { promise: Promise<Blob>; blob: Blob | null; file: File | null; photoBlob: Blob | null; photoFile: File | null; photoPromise: Promise<Blob> | null } = {
    blob: null,
    file: null,
    photoBlob: null,
    photoFile: null,
    photoPromise: null,
    promise: Promise.resolve()
      .then(makePdf)
      .then(async (blob) => {
        await assertPdfBlob(blob);
        entry.blob = blob;
        // The shareable File exists from this moment, long before
        // the tap — the tap itself does zero async work.
        if (filename) entry.file = createPdfFile(blob, filename);
        return blob;
      })
      .catch((e: unknown) => { pdfCache.delete(cacheKey); throw e; }),
  };
  pdfCache.set(cacheKey, entry);
  void preparePhoto(cacheKey, makePhoto, photoFilename);
  // Keep only the most recent few PDFs in memory.
  while (pdfCache.size > 6) {
    const oldest = pdfCache.keys().next().value;
    if (oldest === undefined || oldest === cacheKey) break;
    pdfCache.delete(oldest);
  }
  void entry.promise.catch(() => { /* surfaced when the user taps */ });
  return entry.promise;
}

const accountPdfSig = (account: Account) => [
  account.shopName, account.phone, account.businessAddress, account.city,
  account.taxNumber, account.easypaisa, account.jazzcash, account.bankName,
  account.accountTitle, account.iban, account.bankDetails, account.currency,
  account.country, account.showHijri,
];
const invoicePdfCacheKey = (invoice: Invoice, account: Account, lang: Lang) =>
  `invoice:${lang}:${JSON.stringify([accountPdfSig(account), invoice])}`;
const khataPdfCacheKey = (account: Account, party: PartyInfo, entries: PartyEntry[], range: "month" | "all", lang: Lang) =>
  `khata:${range}:${lang}:${todayStr()}:${JSON.stringify([accountPdfSig(account), party, entries])}`;

type PdfShareArgs = {
  cacheKey: string; makePdf: () => Promise<Blob>; filename: string;
  makePhoto?: () => Promise<Blob>; photoFilename?: string;
  phone: string; dial: string;
};

/* Server-stored copy of the PDF, shared across screens. Phone
   webviews (the Muse app) silently block blob: downloads and often
   refuse navigator.share file payloads, so alongside the in-browser
   PDF we keep a real https download URL in the account's own blob
   storage. Download/Open PDF then work as ordinary links. */
const pdfUrlCache = new Map<string, { promise: Promise<string | null>; url: string | null }>();

function uploadPdfForUrl(cacheKey: string, blob: Blob, filename: string): Promise<string | null> {
  const existing = pdfUrlCache.get(cacheKey);
  if (existing) return existing.promise;
  const entry: { promise: Promise<string | null>; url: string | null } = {
    url: null,
    promise: Promise.resolve(null),
  };
  entry.promise = (async () => {
    const token = typeof localStorage !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
    if (!token) return null;
    const dataBase64 = await blobToBase64(blob);
    const r = await api.storePdfForDownload({ token, filename, dataBase64 });
    // The server may hand back a path relative to the app; the link
    // sent to the customer on WhatsApp must be a full URL.
    entry.url = /^https?:\/\//i.test(r.url) ? r.url : new URL(r.url, document.baseURI).href;
    return entry.url;
  })().then((url) => {
    // A null result (no token / upload refused) must not stay cached,
    // or every later attempt would keep returning null forever.
    if (!url) pdfUrlCache.delete(cacheKey);
    return url;
  }).catch(() => { pdfUrlCache.delete(cacheKey); return null; });
  pdfUrlCache.set(cacheKey, entry);
  while (pdfUrlCache.size > 6) {
    const oldest = pdfUrlCache.keys().next().value;
    if (oldest === undefined || oldest === cacheKey) break;
    pdfUrlCache.delete(oldest);
  }
  return entry.promise;
}

const errReason = (e: unknown) => (e instanceof Error && e.message ? e.message : "unknown error");

type PreparedPdf = {
  cacheKey: string; filename: string;
  state: "preparing" | "ready" | "failed";
  pdfUrl: string | null;
};

function usePdfShare(opts?: { expectPrepare?: boolean }) {
  const { t } = useApp();
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  /* Status line under the buttons: always visible on invoice/khata
     pages (preparing → ready → opening WhatsApp / what failed), so a
     tap never fails silently. */
  const [note, setNote] = useState<PdfShareNoteData>(
    opts?.expectPrepare ? { msg: t("pdfPreparing"), kind: "info" } : null,
  );
  const [prepared, setPrepared] = useState<PreparedPdf | null>(null);
  const preparedKeyRef = useRef("");
  const busyRef = useRef(false);
  const downloadingRef = useRef(false);

  /* Build the PDF File ahead of the tap, called the moment the
     invoice/khata page opens. Share becomes ready as soon as the
     File itself exists — it does NOT wait for (and never depends on)
     the server-link upload, which now runs in the background only
     for the Download button / true no-file-share fallback. */
  const prepare = (cacheKey: string, makePdf: () => Promise<Blob>, filename?: string, makePhoto?: () => Promise<Blob>, photoFilename?: string) => {
    if (!cacheKey || !filename) return;
    preparedKeyRef.current = cacheKey;
    const cached = pdfCache.get(cacheKey);
    if (cached?.blob) {
      void preparePhoto(cacheKey, makePhoto, photoFilename);
      if (!cached.file) cached.file = createPdfFile(cached.blob, filename);
      setPrepared({ cacheKey, filename, state: "ready", pdfUrl: pdfUrlCache.get(cacheKey)?.url ?? null });
      setNote({ msg: t("pdfReadyShare"), kind: "success" });
      void uploadPdfForUrl(cacheKey, cached.blob, filename).then((url) => {
        if (url && preparedKeyRef.current === cacheKey) {
          setPrepared((prev) => (prev && prev.cacheKey === cacheKey ? { ...prev, pdfUrl: url } : prev));
        }
      });
      return;
    }
    setPrepared({ cacheKey, filename, state: "preparing", pdfUrl: null });
    setNote({ msg: t("pdfPreparing"), kind: "info" });
    void (async () => {
      try {
        const blob = await preparePdf(cacheKey, makePdf, filename, makePhoto, photoFilename);
        if (preparedKeyRef.current !== cacheKey) return;
        setPrepared({ cacheKey, filename, state: "ready", pdfUrl: pdfUrlCache.get(cacheKey)?.url ?? null });
        setNote({ msg: t("pdfReadyShare"), kind: "success" });
        // Background only: a failed/slow upload must never block or
        // break direct PDF file sharing.
        void uploadPdfForUrl(cacheKey, blob, filename).then((url) => {
          if (url && preparedKeyRef.current === cacheKey) {
            setPrepared((prev) => (prev && prev.cacheKey === cacheKey ? { ...prev, pdfUrl: url } : prev));
          }
        });
      } catch (e) {
        if (preparedKeyRef.current !== cacheKey) return;
        setPrepared({ cacheKey, filename, state: "failed", pdfUrl: null });
        setNote({ msg: t("pdfFailed", { reason: errReason(e) }), kind: "error" });
      }
    })();
  };

  const downloadHrefFor = (cacheKey: string): string | null =>
    prepared && prepared.cacheKey === cacheKey && prepared.state === "ready" ? prepared.pdfUrl : null;
  const preparedStateFor = (cacheKey: string): PreparedPdf["state"] =>
    prepared && prepared.cacheKey === cacheKey ? prepared.state : "preparing";

  /* Share tap: DIRECT PDF FILE, always. Synchronously inside the
     tap gesture this calls navigator.share({ files: [cachedFile] })
     — no text, no title, no URL, no wa.me link — whether or not a
     customer number is saved (the share sheet lets the user pick
     WhatsApp and the contact). The old flow navigated to a wa.me
     anchor carrying a PDF LINK whenever a number existed, which is
     exactly what sent a link instead of the file. Only when this
     device/browser truly cannot share files at all do we fall back
     to opening WhatsApp with the server PDF link. */
  const shareTap = (args: PdfShareArgs) => () => {
    const entry = pdfCache.get(args.cacheKey);
    const blob = entry?.blob ?? null;
    if (!blob) {
      // Not built yet (button is normally disabled until ready):
      // build it now and ask for one more tap once ready — never
      // share a link just because generation had not finished.
      setNote({ msg: t("pdfPreparing"), kind: "info" });
      prepare(args.cacheKey, args.makePdf, args.filename, args.makePhoto, args.photoFilename);
      return;
    }
    if (entry && !entry.file) entry.file = createPdfFile(blob, args.filename);
    const file = entry?.file ?? blob;
    const unsupported = pdfFileShareUnsupportedReason(file, args.filename);
    if (unsupported) {
      shareFallback(args, blob, unsupported);
      return;
    }
    setNote({ msg: t("pdfShared"), kind: "success" });
    const photoFile = entry?.photoFile ?? (entry?.photoBlob && args.photoFilename ? createPhotoFile(entry.photoBlob, args.photoFilename) : null);
    if (entry && photoFile) entry.photoFile = photoFile;
    const sharePromise = file instanceof File
      ? sharePdfAndPhoto(file, photoFile)
      : sharePdfFile(file, args.filename);
    void sharePromise.then((result) => {
      if (result.status === "shared" || result.status === "cancelled") return;
      if (result.status === "blocked") {
        // Gesture was refused this once; the File stays cached, so
        // a fresh tap shares it directly. Do not downgrade to a link.
        setNote({ msg: t("pdfReadyShare"), kind: "info" });
        return;
      }
      shareFallback(args, blob, result.reason);
    }).catch(() => {
      setNote({ msg: t("pdfReadyShare"), kind: "info" });
    });
  };

  const markDownloadTapped = (cacheKey: string, filename: string) => {
    const pdfUrl = pdfUrlCache.get(cacheKey)?.url ?? prepared?.pdfUrl ?? undefined;
    setNote({ msg: t("pdfDownloadStarted", { name: filename }), pdfUrl, filename, kind: "success" });
  };

  /* File sharing is blocked/missing on this phone/browser (common in
     the app webview): immediately open the customer's WhatsApp chat
     with ONLY the server-hosted PDF link as the message — no words —
     so one tap still gets the PDF to WhatsApp. The note keeps an
     Open PDF link (and Open WhatsApp) in case the webview blocks the
     automatic open. The server PDF URL is a signed blob link that
     opens without any login. */
  function openWhatsAppWithPdf(args: PdfShareArgs, serverUrl: string) {
    const waUrl = waLink(args.phone, serverUrl, args.dial);
    try {
      const opened = window.open(waUrl, "_blank", "noopener,noreferrer");
      if (!opened) {
        const a = document.createElement("a");
        a.href = waUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        document.body.appendChild(a);
        a.click();
        setTimeout(() => a.remove(), 1000);
      }
    } catch { /* note links below still work */ }
    return waUrl;
  }

  function shareFallback(args: PdfShareArgs, blob: Blob, _reason: string) {
    const knownUrl = pdfUrlCache.get(args.cacheKey)?.url ?? null;
    if (knownUrl) {
      const waUrl = openWhatsAppWithPdf(args, knownUrl);
      // Never a "blocked" error box: file-share being unavailable on
      // this phone is normal (iPhone Safari) — WhatsApp simply opens
      // with only the PDF link, and the note says exactly that.
      setNote({ msg: t("pdfOpeningWhatsApp"), waUrl, pdfUrl: knownUrl, filename: args.filename, kind: "success" });
      return;
    }
    // Server copy not uploaded yet: show Open PDF right away, then as
    // soon as the upload lands open WhatsApp with that link (the note
    // links remain if the automatic open is blocked).
    let pdfUrl: string | undefined;
    try {
      pdfUrl = URL.createObjectURL(blob);
      const blobUrl = pdfUrl;
      setTimeout(() => URL.revokeObjectURL(blobUrl), 300000);
    } catch { pdfUrl = undefined; }
    setNote({ msg: t("pdfOpeningWhatsApp"), pdfUrl, filename: args.filename, kind: "success" });
    void uploadPdfForUrl(args.cacheKey, blob, args.filename).then((url) => {
      if (url) {
        const waUrl = openWhatsAppWithPdf(args, url);
        setNote((n) => (n && n.filename === args.filename ? { ...n, waUrl, pdfUrl: url } : n));
      } else {
        setNote((n) => (n && n.filename === args.filename
          ? { ...n, msg: t("pdfFailed", { reason: "PDF link could not be created" }), kind: "error" as const }
          : n));
      }
    });
  }

  const share = (args: PdfShareArgs) => {
    if (busyRef.current) return;
    setNote(null);
    const finish = () => { busyRef.current = false; setBusy(false); };
    const entry = pdfCache.get(args.cacheKey);
    const readyBlob = entry?.blob ?? null;
    busyRef.current = true;
    setBusy(true);
    if (readyBlob) {
      // PDF File already cached: share it synchronously inside this
      // tap — files only, no text/title/url. Link fallback only if
      // this device truly cannot share files.
      if (entry && !entry.file) entry.file = createPdfFile(readyBlob, args.filename);
      const file = entry?.file ?? readyBlob;
      const unsupported = pdfFileShareUnsupportedReason(file, args.filename);
      if (unsupported) {
        shareFallback(args, readyBlob, unsupported);
        finish();
        return;
      }
      void preparePhoto(args.cacheKey, args.makePhoto, args.photoFilename)?.catch(() => null);
      const readyPhoto = entry?.photoFile ?? null;
      void (file instanceof File ? sharePdfAndPhoto(file, readyPhoto) : sharePdfFile(file, args.filename))
        .then((result) => {
          if (result.status === "shared") { setNote({ msg: t("pdfShared"), kind: "success" }); return; }
          if (result.status === "cancelled") return;
          if (result.status === "blocked") { setNote({ msg: t("pdfReadyShare"), kind: "info" }); return; }
          shareFallback(args, readyBlob, result.reason);
        })
        .catch(() => setNote({ msg: t("pdfReadyShare"), kind: "info" }))
        .finally(finish);
      return;
    }
    // PDF not ready yet (first tap on a dues reminder): build and
    // cache the File now, then try the direct file share. If the
    // browser refuses because generation ate the tap gesture, the
    // File stays cached and the next tap shares it directly — we do
    // not downgrade to a link for that. Link only if file sharing
    // is truly unsupported on this device.
    void (async () => {
      try {
        const blob = await preparePdf(args.cacheKey, args.makePdf, args.filename, args.makePhoto, args.photoFilename);
        void uploadPdfForUrl(args.cacheKey, blob, args.filename);
        // Wait briefly for the photo so both files go together; if it
        // is slow/fails, share the PDF alone rather than nothing.
        const photoPromise = pdfCache.get(args.cacheKey)?.photoPromise;
        if (photoPromise) await Promise.race([photoPromise.catch(() => null), new Promise((r) => setTimeout(r, 4000))]);
        const file = pdfCache.get(args.cacheKey)?.file ?? blob;
        if (pdfFileShareUnsupportedReason(file, args.filename)) {
          shareFallback(args, blob, "unsupported");
          return;
        }
        const photoFile = pdfCache.get(args.cacheKey)?.photoFile ?? null;
        const result = file instanceof File ? await sharePdfAndPhoto(file, photoFile) : await sharePdfFile(file, args.filename);
        if (result.status === "shared") { setNote({ msg: t("pdfShared"), kind: "success" }); return; }
        if (result.status === "cancelled") return;
        if (result.status === "blocked") { setNote({ msg: t("pdfReadyShare"), kind: "info" }); return; }
        shareFallback(args, blob, result.reason);
      } catch (e) {
        setNote({ msg: t("pdfFailed", { reason: errReason(e) }), kind: "error" });
      } finally {
        finish();
      }
    })();
  };

  const download = (args: { cacheKey: string; makePdf: () => Promise<Blob>; filename: string }) => {
    if (downloadingRef.current) return;
    setNote(null);
    const doDownload = (blob: Blob) => {
      // Prefer the real server URL (works in phone webviews that
      // block blob: downloads); fall back to a blob anchor.
      const serverUrl = pdfUrlCache.get(args.cacheKey)?.url ?? null;
      const started = serverUrl
        ? clickDownloadLink(serverUrl, args.filename)
        : downloadBlob(blob, args.filename);
      let pdfUrl = serverUrl ?? undefined;
      if (!pdfUrl) {
        try {
          pdfUrl = URL.createObjectURL(blob);
          const blobUrl = pdfUrl;
          setTimeout(() => URL.revokeObjectURL(blobUrl), 300000);
        } catch { pdfUrl = undefined; }
        void uploadPdfForUrl(args.cacheKey, blob, args.filename).then((url) => {
          if (url) setNote((n) => (n && n.filename === args.filename ? { ...n, pdfUrl: url } : n));
        });
      }
      setNote({
        msg: started
          ? t("pdfDownloadStarted", { name: args.filename })
          : t("pdfFailed", { reason: "download-blocked" }),
        pdfUrl, filename: args.filename, kind: started ? "success" : "error",
      });
    };
    const readyBlob = pdfCache.get(args.cacheKey)?.blob ?? null;
    if (readyBlob) { doDownload(readyBlob); return; }
    downloadingRef.current = true;
    setDownloading(true);
    void preparePdf(args.cacheKey, args.makePdf, args.filename)
      .then((blob) => doDownload(blob))
      .catch((e: unknown) => setNote({ msg: t("pdfFailed", { reason: errReason(e) }), kind: "error" }))
      .finally(() => { downloadingRef.current = false; setDownloading(false); });
  };
  const downloadPhoto = (args: { cacheKey: string; makePhoto: () => Promise<Blob>; photoFilename: string }) => {
    const doIt = (blob: Blob) => {
      const started = downloadBlob(blob, args.photoFilename);
      setNote({
        msg: started ? t("pdfDownloadStarted", { name: args.photoFilename }) : t("pdfFailed", { reason: "download-blocked" }),
        filename: args.photoFilename, kind: started ? "success" : "error",
      });
    };
    const ready = pdfCache.get(args.cacheKey)?.photoBlob ?? null;
    if (ready) { doIt(ready); return; }
    // Ensure a cache entry exists, then build the photo.
    if (!pdfCache.has(args.cacheKey)) {
      pdfCache.set(args.cacheKey, { promise: Promise.resolve(new Blob()), blob: null, file: null, photoBlob: null, photoFile: null, photoPromise: null });
    }
    const promise = preparePhoto(args.cacheKey, args.makePhoto, args.photoFilename);
    if (!promise) return;
    setNote({ msg: t("pdfPreparing"), kind: "info" });
    void promise.then(doIt).catch((e: unknown) => setNote({ msg: t("pdfFailed", { reason: errReason(e) }), kind: "error" }));
  };
  return {
    busy, downloading, note, prepare, share, download, downloadPhoto,
    downloadHrefFor, preparedStateFor, shareTap, markDownloadTapped,
  };
}

function PdfShareNote({ note }: { note: PdfShareNoteData }) {
  const { t } = useApp();
  if (!note) return null;
  const box = note.kind === "error"
    ? "bg-[var(--red-bg)] text-[var(--red)]"
    : note.kind === "success"
      ? "bg-[var(--green-bg)] text-[var(--accent)]"
      : "bg-[var(--amber-bg)] text-[var(--amber)]";
  return (
    <div className={`flex w-full flex-col gap-2.5 rounded-xl px-3 py-2.5 ${box}`} role="status">
      <p className="w-full text-sm font-semibold leading-snug [overflow-wrap:break-word]">{note.msg}</p>
      {(note.pdfUrl || note.waUrl) && (
        <div dir="ltr" className="flex w-full flex-wrap gap-2">
          {note.pdfUrl && (
            <a href={note.pdfUrl} download={note.filename} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-center text-sm font-semibold text-[var(--accent-ink)]">
              <Download size={15} className="shrink-0" /> {t("pdfOpen")}
            </a>
          )}
          {note.waUrl && (
            <a href={note.waUrl} target="_blank" rel="noreferrer" className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1faa55] px-3 py-2 text-center text-sm font-semibold text-white">
              <MessageCircle size={15} className="shrink-0" /> {t("openWhatsApp")}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

/* Side-by-side PDF actions: LEFT Share on WhatsApp (green), RIGHT
   Download PDF — equal width, easy to tap on mobile. dir="ltr"
   keeps WhatsApp on the left even in RTL languages.
   Share is ALWAYS a button (never a wa.me anchor): its tap shares
   the pre-built PDF File directly via navigator.share({files}) —
   no link, no words. It stays disabled ("Preparing PDF…") until
   the File is cached, and becomes a retry after a failure. */
function PdfActionRow({ shareState, onShareClick, onShareRetry, downloadHref, downloadFilename, onDownloadClick, onDownload, downloadBusy, onDownloadPhoto }: {
  shareState: "preparing" | "ready" | "failed";
  onShareClick: () => void;
  onShareRetry: () => void;
  downloadHref: string | null;
  downloadFilename: string;
  onDownloadClick: () => void;
  onDownload: () => void;
  downloadBusy: boolean;
  onDownloadPhoto?: () => void;
}) {
  const { t } = useApp();
  const shareCls = "flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#1faa55] px-2 py-3 text-center font-semibold leading-tight text-white disabled:opacity-50";
  const downloadCls = "flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[var(--surface-alt)] px-2 py-3 text-center font-semibold leading-tight text-[var(--accent)] ring-1 ring-[var(--border)] disabled:opacity-50";
  return (
    <div className="space-y-3">
    <div dir="ltr" className="grid grid-cols-2 gap-3">
      <button type="button" disabled={shareState === "preparing"} aria-disabled={shareState === "preparing"}
        onClick={shareState === "failed" ? onShareRetry : onShareClick} aria-label={t("shareWhatsApp")} className={shareCls}>
        <MessageCircle size={18} className="shrink-0" /> {shareState === "preparing" ? t("pdfPreparing") : t("shareWhatsApp")}
      </button>
      {downloadHref ? (
        <a href={downloadHref} download={downloadFilename} target="_blank" rel="noopener noreferrer" onClick={onDownloadClick} aria-label={t("downloadPdf")} className={downloadCls}>
          <Download size={18} className="shrink-0" /> {t("downloadPdf")}
        </a>
      ) : (
        <button type="button" disabled={downloadBusy} onClick={onDownload} aria-label={t("downloadPdf")} className={downloadCls}>
          <Download size={18} className="shrink-0" /> {downloadBusy ? t("pdfPreparing") : t("downloadPdf")}
        </button>
      )}
    </div>
    {onDownloadPhoto && (
      <button type="button" onClick={onDownloadPhoto} aria-label={t("downloadPhoto")} className={`${downloadCls} w-full`}>
        <Download size={18} className="shrink-0" /> {t("downloadPhoto")}
      </button>
    )}
    </div>
  );
}

/* ------------------------------ Print ------------------------------
   Easy printing for invoices and khata: a clean black-on-white preview
   (Logo 1 in colour) at A3 / A4 / A5 / Letter or thermal receipt
   width (80mm / 58mm); the last chosen size is remembered.
   Print opens the browser print dialog with matching @page size; the
   print stylesheet hides the whole app UI. Download PDF saves the same
   details as a text PDF. Actual paper output depends on the user's
   printer/browser. */

type PaperWidth = "a3" | "a4" | "a5" | "letter" | "80" | "58";
const PAPER: Record<PaperWidth, { previewWidth: string; pageSize: string; margin: string }> = {
  a3: { previewWidth: "277mm", pageSize: "A3 portrait", margin: "10mm" },
  a4: { previewWidth: "190mm", pageSize: "A4 portrait", margin: "10mm" },
  a5: { previewWidth: "132mm", pageSize: "A5 portrait", margin: "8mm" },
  letter: { previewWidth: "196mm", pageSize: "Letter portrait", margin: "10mm" },
  "80": { previewWidth: "72mm", pageSize: "80mm auto", margin: "4mm" },
  "58": { previewWidth: "48mm", pageSize: "58mm auto", margin: "5mm" },
};
const isThermal = (w: PaperWidth) => w === "80" || w === "58";
const PRINT_WIDTH_KEY = "smartkhata-print-width";

function PrintSheet({ title, pdfTitle, pdfLines, pdfFilename, extraControls, makePdf, makePhoto, pdfCacheKey, wa, onClose, children }: {
  title: string; pdfTitle: string; pdfLines: string[]; pdfFilename: string;
  extraControls?: ReactNode; onClose: () => void;
  /* Proper designed PDF (same layout as print) + WhatsApp PDF share,
     when the document supports it (invoice, khata statement). */
  makePdf?: () => Promise<Blob>;
  makePhoto?: () => Promise<Blob>;
  pdfCacheKey?: string;
  wa?: { phone: string; dial: string };
  children: (width: PaperWidth) => ReactNode;
}) {
  const { t } = useApp();
  const pdfShare = usePdfShare({ expectPrepare: true });
  // Pre-build the PDF File while the preview is open so the Share
  // tap can share the file directly inside the tap gesture.
  useEffect(() => {
    if (!makePdf || !wa || !pdfCacheKey) return;
    pdfShare.prepare(pdfCacheKey, makePdf, pdfFilename, makePhoto, pdfFilename.replace(/\.pdf$/i, ".png"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfCacheKey]);
  const doDownload = () => {
    if (!makePdf || !pdfCacheKey) { downloadReportPdf(pdfTitle, pdfLines, pdfFilename); return; }
    pdfShare.download({ cacheKey: pdfCacheKey, makePdf, filename: pdfFilename });
  };
  const [width, setWidth] = useState<PaperWidth>(() => {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem(PRINT_WIDTH_KEY) : null;
    return saved && saved in PAPER ? (saved as PaperWidth) : "a4";
  });
  useEffect(() => {
    document.body.classList.add("sk-printing");
    return () => document.body.classList.remove("sk-printing");
  }, []);
  const pick = (w: PaperWidth) => { localStorage.setItem(PRINT_WIDTH_KEY, w); setWidth(w); };
  const doPrint = () => {
    const style = document.createElement("style");
    style.id = "smartkhata-print-page";
    style.textContent = `@page { size: ${PAPER[width].pageSize}; margin: ${PAPER[width].margin}; }`;
    document.head.appendChild(style);
    const cleanup = () => { style.remove(); window.removeEventListener("afterprint", cleanup); };
    window.addEventListener("afterprint", cleanup);
    window.setTimeout(cleanup, 60000);
    window.setTimeout(() => { try { window.print(); } catch { /* preview stays open; PDF still works */ } }, 60);
  };
  const widths: { value: PaperWidth; label: string }[] = [
    { value: "a3", label: t("paperA3") },
    { value: "a4", label: t("paperA4") },
    { value: "a5", label: t("paperA5") },
    { value: "letter", label: t("paperLetter") },
    { value: "80", label: t("thermal80") },
    { value: "58", label: t("thermal58") },
  ];
  return (
    <div className="print-overlay fixed inset-0 z-[70] overflow-y-auto bg-[var(--bg)]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="sticky top-0 z-10 bg-[var(--bg)] px-4 pb-3 pt-4 shadow-md">
        <div className="mx-auto w-full max-w-2xl space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display flex items-center gap-2 text-lg font-extrabold text-[var(--text)]"><Printer size={20} /> {title}</h2>
            <button type="button" aria-label={t("close")} onClick={onClose} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--text)]"><X size={20} /></button>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("paperSize")}>
            <span className="text-sm font-medium text-[var(--dim)]">{t("paperSize")}:</span>
            {widths.map((w) => (
              <button key={w.value} type="button" aria-pressed={width === w.value} onClick={() => pick(w.value)}
                className={`rounded-full px-3.5 py-2 text-sm font-semibold ring-1 ${width === w.value ? "bg-[var(--accent)] text-[var(--accent-ink)] ring-[var(--accent)]" : "bg-[var(--surface)] text-[var(--dim)] ring-[var(--border)]"}`}>
                {w.label}
              </button>
            ))}
            {extraControls}
          </div>
          {wa && makePdf && pdfCacheKey ? (
            <>
              <PdfActionRow
                shareState={pdfShare.preparedStateFor(pdfCacheKey)}
                onShareClick={pdfShare.shareTap({ cacheKey: pdfCacheKey, makePdf, filename: pdfFilename, makePhoto, photoFilename: pdfFilename.replace(/\.pdf$/i, ".png"), phone: wa.phone, dial: wa.dial })}
                onShareRetry={() => pdfShare.prepare(pdfCacheKey, makePdf, pdfFilename, makePhoto, pdfFilename.replace(/\.pdf$/i, ".png"))}
                downloadHref={pdfShare.downloadHrefFor(pdfCacheKey)}
                downloadFilename={pdfFilename}
                onDownloadClick={() => pdfShare.markDownloadTapped(pdfCacheKey, pdfFilename)}
                downloadBusy={pdfShare.downloading}
                onDownload={doDownload}
                onDownloadPhoto={makePhoto ? () => pdfShare.downloadPhoto({ cacheKey: pdfCacheKey, makePhoto, photoFilename: pdfFilename.replace(/\.pdf$/i, ".png") }) : undefined}
              />
              <button type="button" onClick={doPrint} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 font-bold text-[var(--accent-ink)]"><Printer size={18} /> {t("print")}</button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={doPrint} className="flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 font-bold text-[var(--accent-ink)]"><Printer size={18} /> {t("print")}</button>
              <button type="button" onClick={doDownload} className={ghostBtn}><Download size={18} /> {t("downloadPdf")}</button>
            </div>
          )}
          <PdfShareNote note={pdfShare.note} />
          <p className="text-xs text-[var(--dim)]">{t("printHint")}</p>
        </div>
      </div>
      <div className="flex justify-center px-2 py-5">
        <div className="print-paper bg-white text-black shadow-xl" style={{ width: PAPER[width].previewWidth, maxWidth: "100%" }}>
          {children(width)}
        </div>
      </div>
      <div aria-hidden className="h-8" />
    </div>
  );
}

const printPad = (w: PaperWidth) =>
  w === "a3" ? "p-8" : w === "a4" || w === "letter" ? "p-6" : w === "a5" ? "p-4" : w === "80" ? "p-3" : "p-2";
const printText = (w: PaperWidth) =>
  w === "a3" ? "text-base" : w === "a4" || w === "letter" ? "text-sm" : w === "a5" || w === "80" ? "text-xs" : "text-[11px] leading-snug";

function PrintHeader({ account, width, docTitle }: { account: Account; width: PaperWidth; docTitle: string }) {
  const { t } = useApp();
  return (
    <header className="border-b-2 border-black pb-3 text-center">
      <div className="flex items-center justify-center gap-2">
        <img src={logoMark} alt="SmartKhata logo" className="rounded-[26%] bg-white object-contain" style={{ width: width === "a3" ? 64 : isThermal(width) ? 38 : 52, height: width === "a3" ? 64 : isThermal(width) ? 38 : 52 }} />
        <div className="text-start">
          <p className={`font-display font-extrabold leading-tight ${width === "a3" ? "text-3xl" : isThermal(width) || width === "a5" ? "text-base" : "text-2xl"}`}>{account.shopName}</p>
          <p className="text-[11px] leading-snug text-neutral-600">
            {[account.businessAddress, account.city].filter(Boolean).join(", ")}
            {account.phone ? <span dir="ltr"> • {account.phone}</span> : null}
          </p>
          {account.taxNumber && <p className="text-[11px] leading-snug text-neutral-600">{t("taxNumber")}: {account.taxNumber}</p>}
        </div>
      </div>
      <p className={`mt-2 font-display font-extrabold uppercase tracking-wide ${width === "a3" ? "text-xl" : isThermal(width) || width === "a5" ? "text-sm" : "text-lg"}`}>{docTitle}</p>
    </header>
  );
}

function PrintFooter({ width }: { width: PaperWidth }) {
  const { t } = useApp();
  return (
    <footer className="mt-4 border-t border-neutral-300 pt-2 text-center">
      <p className="font-medium">{t("thanks")}</p>
      <p className="mt-1 flex items-center justify-center gap-1.5 text-[10px] text-neutral-500">
        <img src={logoMark} alt="" className="h-4 w-4 rounded bg-white object-contain" />
        SmartKhata{!isThermal(width) ? ` • ${fmtDate(todayStr(), "en")}` : ""}
      </p>
    </footer>
  );
}

function InvoicePrint({ invoice, account, onClose }: { invoice: Invoice; account: Account; onClose: () => void }) {
  const { t, money, lang, currency, sym } = useApp();
  const due = invoice.total - invoice.paid;
  const taxLabel = taxLabelOf(account, t);
  const vatAmount = ((invoice.subtotal - invoice.discount) * invoice.taxPercent) / 100;
  const unitLabel = (u: string) => unitLabelOf(t, u);
  const pdfMoney = (n: number) => `${currency} ${money(n).replace(sym, "").trim()}`;
  const pdfLines = [
    `${t("invoice")} #${invoice.number} - ${invoice.date}`,
    account.taxNumber ? `${t("taxNumber")}: ${account.taxNumber}` : "",
    `${t("customer")}: ${invoice.customerName}${invoice.customerPhone ? ` (${invoice.customerPhone})` : ""}`,
    "-".repeat(48),
    ...invoice.items.map((i) => `${i.name}: ${i.qty} ${unitLabel(i.unit)} x ${pdfMoney(i.rate)} = ${pdfMoney(i.qty * i.rate)}`),
    "-".repeat(48),
    `${t("subtotal")}: ${pdfMoney(invoice.subtotal)}`,
    invoice.discount > 0 ? `${t("discount")}: -${pdfMoney(invoice.discount)}` : "",
    invoice.taxPercent > 0 ? `${taxLabel} ${invoice.taxPercent}%: ${pdfMoney(vatAmount)}` : "",
    `${t("total")}: ${pdfMoney(invoice.total)}`,
    `${t("paid")}: ${pdfMoney(invoice.paid)}`,
    `${t("due")}: ${pdfMoney(due)}`,
    invoice.note ? `${t("noteOpt")}: ${invoice.note}` : "",
    ...paymentLines(account, t),
  ].filter(Boolean);
  return (
    <PrintSheet title={`${t("printInvoice")} #${invoice.number}`} pdfTitle={`${account.shopName} - ${t("invoice")} #${invoice.number}`}
      pdfLines={pdfLines} pdfFilename={`smartkhata-invoice-${invoice.number}.pdf`} onClose={onClose}
      makePdf={() => invoicePdfBlob(invoice, account, t, money, lang)} makePhoto={() => invoicePhotoBlob(invoice, account, t, money, lang)}
      pdfCacheKey={invoicePdfCacheKey(invoice, account, lang)}
      wa={{ phone: invoice.customerPhone, dial: countryOf(account.country).dial }}>
      {(width) => (
        <div className={`${printPad(width)} ${printText(width)}`}>
          <PrintHeader account={account} width={width} docTitle={`${t("invoice")} #${invoice.number}`} />
          <div className="mt-3 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">{t("customer")}</p>
              <p className="font-display font-bold">{invoice.customerName}</p>
              {invoice.customerPhone && <p dir="ltr" className="text-neutral-600">{invoice.customerPhone}</p>}
            </div>
            <div className="shrink-0 text-end">
              <p>{fmtDate(invoice.date, lang)}</p>
              {account.showHijri && <p className="text-neutral-600">{hijriDate(invoice.date, lang)}</p>}
              <p className={`mt-1 inline-block -rotate-3 rounded border-2 px-2 py-0.5 font-display font-extrabold uppercase tracking-wider ${due > 0 ? "border-red-600 text-red-600" : "border-green-700 text-green-700"}`}>
                {due > 0 ? t("due") : t("paid")}
              </p>
            </div>
          </div>
          <table className="mt-3 w-full border-collapse">
            <thead>
              <tr className="border-y-2 border-black text-start">
                <th className="py-1.5 pe-1 text-start font-bold">{t("item")}</th>
                {!isThermal(width) && <th className="py-1.5 px-1 text-end font-bold">{t("qty")}</th>}
                {!isThermal(width) && <th className="py-1.5 px-1 text-end font-bold">{t("rate")}</th>}
                <th className="py-1.5 ps-1 text-end font-bold">{t("amount")}</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((i, idx) => (
                <tr key={idx} className="border-b border-neutral-200 align-top">
                  <td className="py-1.5 pe-1 font-medium">
                    {i.name}
                    {isThermal(width) && <span className="block text-neutral-600">{i.qty} {unitLabel(i.unit)} × {money(i.rate)}</span>}
                  </td>
                  {!isThermal(width) && <td className="py-1.5 px-1 text-end tabular-nums">{i.qty} {unitLabel(i.unit)}</td>}
                  {!isThermal(width) && <td className="py-1.5 px-1 text-end tabular-nums">{money(i.rate)}</td>}
                  <td className="py-1.5 ps-1 text-end font-semibold tabular-nums">{money(i.qty * i.rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className={`mt-3 space-y-1 ${isThermal(width) ? "w-full" : "ms-auto w-64 max-w-full"}`}>
            <div className="flex justify-between"><dt className="text-neutral-600">{t("subtotal")}</dt><dd className="tabular-nums">{money(invoice.subtotal)}</dd></div>
            {invoice.discount > 0 && <div className="flex justify-between"><dt className="text-neutral-600">{t("discount")}</dt><dd className="tabular-nums">−{money(invoice.discount)}</dd></div>}
            {invoice.taxPercent > 0 && <div className="flex justify-between"><dt className="text-neutral-600">{taxLabel} {invoice.taxPercent}%</dt><dd className="tabular-nums">{money(vatAmount)}</dd></div>}
            <div className="flex justify-between border-t-2 border-black pt-1.5 font-display text-base font-extrabold"><dt>{t("total")}</dt><dd className="tabular-nums">{money(invoice.total)}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-600">{t("paid")}</dt><dd className="tabular-nums">{money(invoice.paid)}</dd></div>
            <div className="flex justify-between font-bold"><dt>{t("due")}</dt><dd className="tabular-nums">{money(due)}</dd></div>
          </dl>
          {invoice.note && <p className="mt-3 text-neutral-600">{invoice.note}</p>}
          {paymentLines(account, t).length > 0 && (
            <div className="mt-3 rounded border border-neutral-300 p-2">
              <p className="font-bold">{t("paymentDetails")}</p>
              {paymentLines(account, t).map((l) => <p key={l} className="break-words">{l}</p>)}
            </div>
          )}
          <PrintFooter width={width} />
        </div>
      )}
    </PrintSheet>
  );
}

type PartyInfo = ApiResponse<typeof api, "getParty">["party"];
type PartyEntry = ApiResponse<typeof api, "getParty">["entries"][number];

function KhataStatementPrint({ account, party, entries, onClose }: {
  account: Account; party: PartyInfo; entries: PartyEntry[]; onClose: () => void;
}) {
  const { t, money, lang, currency, sym } = useApp();
  const [range, setRange] = useState<"month" | "all">("all");
  const { shown, opening, totalGave, totalReceived } = khataStatementData(entries, range);
  const balLabel = (b: number) => (b > 0 ? t("toReceive") : b < 0 ? t("toPay") : t("settled"));
  const balText = (b: number) => `${b < 0 ? "−" : ""}${money(Math.abs(b))}`;
  const pdfMoney = (n: number) => `${currency} ${money(n).replace(sym, "").trim()}`;
  const pdfLines = [
    `${t("khataStatement")} - ${party.name}${party.phone ? ` (${party.phone})` : ""}`,
    `${t("date")}: ${todayStr()}${range === "month" ? ` (${t("thisMonth")})` : ""}`,
    "-".repeat(48),
    opening !== 0 ? `${t("openingBalance")}: ${pdfMoney(Math.abs(opening))} (${balLabel(opening)})` : "",
    ...shown.map((e) => `${e.date} ${e.detail || t(e.direction === "diya" ? "gave" : "received")} | ${e.direction === "diya" ? t("gave") : t("received")} ${pdfMoney(e.amount)} | ${t("balanceWord")} ${pdfMoney(Math.abs(e.runningBalance))}`),
    "-".repeat(48),
    `${t("totalGave")}: ${pdfMoney(totalGave)}`,
    `${t("totalReceived")}: ${pdfMoney(totalReceived)}`,
    `${t("closingBalance")}: ${pdfMoney(Math.abs(party.balance))} (${balLabel(party.balance)})`,
  ].filter(Boolean);
  return (
    <PrintSheet title={t("printStatement")} pdfTitle={`${account.shopName} - ${t("khataStatement")}`}
      pdfLines={pdfLines} pdfFilename={`smartkhata-khata-${pdfSlug(party.name)}.pdf`} onClose={onClose}
      makePdf={() => khataPdfBlob(account, party, entries, range, t, money, lang)} makePhoto={() => khataPhotoBlob(account, party, entries, range, t, money, lang)}
      pdfCacheKey={khataPdfCacheKey(account, party, entries, range, lang)}
      wa={{ phone: party.phone, dial: countryOf(account.country).dial }}
      extraControls={(
        <span className="flex items-center gap-2" role="group" aria-label={t("date")}>
          {([["month", t("thisMonth")], ["all", t("allTime")]] as const).map(([r, label]) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}
              className={`rounded-full px-3.5 py-2 text-sm font-semibold ring-1 ${range === r ? "bg-[var(--accent)] text-[var(--accent-ink)] ring-[var(--accent)]" : "bg-[var(--surface)] text-[var(--dim)] ring-[var(--border)]"}`}>
              {label}
            </button>
          ))}
        </span>
      )}>
      {(width) => (
        <div className={`${printPad(width)} ${printText(width)}`}>
          <PrintHeader account={account} width={width} docTitle={t("khataStatement")} />
          <div className="mt-3 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display font-bold">{party.name}</p>
              <p className="text-neutral-600">{t(party.kind)}{party.phone ? <span dir="ltr"> • {party.phone}</span> : null}</p>
              {range === "month" && <p className="text-neutral-600">{t("thisMonth")}</p>}
            </div>
            <p className="shrink-0 text-end">{fmtDate(todayStr(), lang)}</p>
          </div>
          <table className="mt-3 w-full table-fixed border-collapse">
            <colgroup><col style={{ width: "34%" }} /><col style={{ width: "22%" }} /><col style={{ width: "22%" }} /><col style={{ width: "22%" }} /></colgroup>
            <thead>
              <tr className="border-y-2 border-black">
                <th className="break-words py-1.5 pe-1 text-start font-bold">{t("date")}</th>
                <th className="break-words py-1.5 px-1 text-end font-bold">{t("gave")}</th>
                <th className="break-words py-1.5 px-1 text-end font-bold">{t("received")}</th>
                <th className="break-words py-1.5 ps-1 text-end font-bold">{t("balanceWord")}</th>
              </tr>
            </thead>
            <tbody>
              {opening !== 0 && (
                <tr className="border-b border-neutral-200">
                  <td className="py-1.5 pe-1 font-medium" colSpan={3}>{t("openingBalance")}</td>
                  <td className="py-1.5 ps-1 text-end font-semibold tabular-nums">{balText(opening)}</td>
                </tr>
              )}
              {shown.map((e) => (
                <tr key={e.id} className="border-b border-neutral-200 align-top">
                  <td className="py-1.5 pe-1">
                    <span className="whitespace-nowrap">{fmtDate(e.date, lang)}</span>
                    <span className="block text-neutral-600">{e.detail || t(e.direction === "diya" ? "gave" : "received")}</span>
                  </td>
                  <td className="py-1.5 px-1 text-end tabular-nums">{e.direction === "diya" ? money(e.amount) : "—"}</td>
                  <td className="py-1.5 px-1 text-end tabular-nums">{e.direction === "liya" ? money(e.amount) : "—"}</td>
                  <td className="py-1.5 ps-1 text-end font-semibold tabular-nums">{balText(e.runningBalance)}</td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr><td className="py-3 text-center text-neutral-600" colSpan={4}>{t("noEntries")}</td></tr>
              )}
            </tbody>
          </table>
          <dl className={`mt-3 space-y-1 ${isThermal(width) ? "w-full" : "ms-auto w-64 max-w-full"}`}>
            <div className="flex justify-between"><dt className="text-neutral-600">{t("totalGave")}</dt><dd className="tabular-nums">{money(totalGave)}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-600">{t("totalReceived")}</dt><dd className="tabular-nums">{money(totalReceived)}</dd></div>
            <div className="flex justify-between border-t-2 border-black pt-1.5 font-display text-base font-extrabold">
              <dt>{t("closingBalance")}</dt><dd className="tabular-nums">{money(Math.abs(party.balance))}</dd>
            </div>
            <p className="text-end font-semibold">{balLabel(party.balance)}</p>
          </dl>
          <PrintFooter width={width} />
        </div>
      )}
    </PrintSheet>
  );
}

type PartyListItem = ApiResponse<typeof api, "listParties">["parties"][number];

function KhataListPrint({ account, parties, onClose }: { account: Account; parties: PartyListItem[]; onClose: () => void }) {
  const { t, money, lang, currency, sym } = useApp();
  const lena = parties.reduce((s, p) => s + Math.max(0, p.balance), 0);
  const dena = parties.reduce((s, p) => s + Math.max(0, -p.balance), 0);
  const pdfMoney = (n: number) => `${currency} ${money(n).replace(sym, "").trim()}`;
  const pdfLines = [
    `${t("khataListWord")} - ${todayStr()}`,
    "-".repeat(48),
    ...parties.map((p) => `${p.name} (${t(p.kind)})${p.phone ? ` ${p.phone}` : ""}: ${pdfMoney(Math.abs(p.balance))} ${p.balance > 0 ? t("toReceive") : p.balance < 0 ? t("toPay") : t("settled")}`),
    "-".repeat(48),
    `${t("toReceive")}: ${pdfMoney(lena)}`,
    `${t("toPay")}: ${pdfMoney(dena)}`,
  ];
  return (
    <PrintSheet title={t("printKhataList")} pdfTitle={`${account.shopName} - ${t("khataListWord")}`}
      pdfLines={pdfLines} pdfFilename="smartkhata-khata-list.pdf" onClose={onClose}>
      {(width) => (
        <div className={`${printPad(width)} ${printText(width)}`}>
          <PrintHeader account={account} width={width} docTitle={t("khataListWord")} />
          <p className="mt-2 text-end text-neutral-600">{fmtDate(todayStr(), lang)}</p>
          <table className="mt-2 w-full border-collapse">
            <thead>
              <tr className="border-y-2 border-black">
                <th className="py-1.5 pe-1 text-start font-bold">{t("name")}</th>
                <th className="py-1.5 px-1 text-end font-bold">{t("balanceWord")}</th>
                <th className="py-1.5 ps-1 text-end font-bold">{t("toReceive")} / {t("toPay")}</th>
              </tr>
            </thead>
            <tbody>
              {parties.map((p) => (
                <tr key={p.id} className="border-b border-neutral-200 align-top">
                  <td className="py-1.5 pe-1 font-medium">
                    {p.name}
                    <span className="block text-neutral-600">{t(p.kind)}{p.phone ? <span dir="ltr"> • {p.phone}</span> : null}</span>
                  </td>
                  <td className="py-1.5 px-1 text-end font-semibold tabular-nums">{money(Math.abs(p.balance))}</td>
                  <td className="py-1.5 ps-1 text-end">{p.balance > 0 ? t("toReceive") : p.balance < 0 ? t("toPay") : t("settled")}</td>
                </tr>
              ))}
              {parties.length === 0 && (
                <tr><td className="py-3 text-center text-neutral-600" colSpan={3}>{t("khataEmpty")}</td></tr>
              )}
            </tbody>
          </table>
          <dl className={`mt-3 space-y-1 ${isThermal(width) ? "w-full" : "ms-auto w-64 max-w-full"}`}>
            <div className="flex justify-between border-t-2 border-black pt-1.5 font-bold"><dt>{t("toReceive")}</dt><dd className="tabular-nums">{money(lena)}</dd></div>
            <div className="flex justify-between font-bold"><dt>{t("toPay")}</dt><dd className="tabular-nums">{money(dena)}</dd></div>
          </dl>
          <PrintFooter width={width} />
        </div>
      )}
    </PrintSheet>
  );
}

function InvoiceView({ token, invoice, account, back }: { token: string; invoice: Invoice; account: Account; back: () => void }) {
  const { t, money, lang } = useApp();
  const qc = useQueryClient();
  const [paidInput, setPaidInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [printing, setPrinting] = useState(false);
  const th = themeOf(invoice.theme);
  const due = invoice.total - invoice.paid;
  const taxLabel = taxLabelOf(account, t);
  const vatAmount = ((invoice.subtotal - invoice.discount) * invoice.taxPercent) / 100;
  const unitLabel = (u: string) => unitLabelOf(t, u);
  const text = [
    `*${account.shopName}*`, `${t("invoice")} #${invoice.number} — ${fmtDate(invoice.date, lang)}`,
    account.showHijri ? hijriDate(invoice.date, lang) : "",
    account.taxNumber ? `${t("taxNumber")}: ${account.taxNumber}` : "",
    `${t("customer")}: ${invoice.customerName}`,
    ...invoice.items.map((i) => `• ${i.name}: ${i.qty} ${unitLabel(i.unit)} × ${money(i.rate)} = ${money(i.qty * i.rate)}`),
    invoice.discount > 0 ? `${t("discount")}: −${money(invoice.discount)}` : "",
    invoice.taxPercent > 0 ? `${taxLabel} ${invoice.taxPercent}%: ${money(vatAmount)}` : "",
    `*${t("total")}: ${money(invoice.total)}*`,
    invoice.paid > 0 ? `${t("paid")}: ${money(invoice.paid)}` : "",
    due > 0 ? `${t("due")}: ${money(due)}` : t("fullyPaidThanks"),
    ...paymentLines(account, t),
  ].filter(Boolean).join("\n");
  const pdfShare = usePdfShare({ expectPrepare: true });
  // Pre-build the invoice PDF File the moment the invoice opens, so
  // the Share tap shares the file directly — no link, no async gap.
  const invoiceKey = invoicePdfCacheKey(invoice, account, lang);
  useEffect(() => {
    pdfShare.prepare(invoiceKey, () => invoicePdfBlob(invoice, account, t, money, lang), `smartkhata-invoice-${invoice.number}.pdf`, () => invoicePhotoBlob(invoice, account, t, money, lang), `smartkhata-invoice-${invoice.number}.png`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceKey]);
  const updatePaid = useMutation({ mutationFn: (paid: number) => api.updateInvoicePaid({ token, invoiceId: invoice.id, paid }), onSuccess: () => { void qc.invalidateQueries(); setPaidInput(""); back(); }, onError: (e) => setError(errMsg(e, t("wrong"))) });
  const deleteInvoice = useMutation({ mutationFn: () => api.deleteInvoice({ token, invoiceId: invoice.id }), onSuccess: () => { void qc.invalidateQueries(); back(); }, onError: (e) => setError(errMsg(e, t("wrong"))) });
  return (
    <div className="space-y-4">
      <button type="button" onClick={back} className="flex items-center gap-1 font-medium text-[var(--accent)]"><ArrowLeft size={18} className="rtl:rotate-180" /> {t("invoices")}</button>
      <article className="overflow-hidden rounded-3xl bg-white text-[#14201a] shadow-sm ring-1 ring-black/10">
        <header className="relative overflow-hidden px-5 py-4" style={{ background: `linear-gradient(135deg, ${th.head} 0%, ${th.accent} 100%)`, color: th.headText }}>
          <div aria-hidden className="absolute -right-6 -top-10 h-28 w-28 rounded-full bg-white/15" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-xl font-extrabold">{account.shopName}</h1>
              <p className="text-sm opacity-85">{t(BUSINESS_TYPES.find((b) => b.value === account.businessType)?.labelKey ?? "other")}{account.city ? ` • ${account.city}` : ""}</p>
              <p className="text-sm opacity-85" dir="ltr">{account.phone}</p>
              {account.taxNumber && <p className="text-sm opacity-85">{t("taxNumber")}: {account.taxNumber}</p>}
            </div>
            <div className="text-end">
              <p className="font-display text-sm font-bold uppercase tracking-wide">{t("invoice")}</p>
              <p className="text-sm opacity-85">#{invoice.number}</p>
              <p className="text-sm opacity-85">{fmtDate(invoice.date, lang)}</p>
              {account.showHijri && <p className="text-sm opacity-85">{hijriDate(invoice.date, lang)}</p>}
              <p className={`mt-2 inline-block -rotate-3 rounded-md px-2 py-0.5 text-xs font-extrabold uppercase tracking-wider ring-2 ${due > 0 ? "bg-white/20 ring-white/60" : "bg-white text-[#0b6b3a] ring-white"}`}>{due > 0 ? t("due") : t("paid")}</p>
            </div>
          </div>
        </header>
        <div className="px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5c6b60]">{t("customer")}</p>
          <p className="font-display text-lg font-bold">{invoice.customerName}</p>
          {invoice.customerPhone && <p className="text-sm text-[#5c6b60]" dir="ltr">{invoice.customerPhone}</p>}
          <table className="mt-4 w-full text-sm">
            <thead><tr style={{ background: th.soft }}>
              <th className="px-2 py-2 text-start font-semibold">{t("item")}</th>
              <th className="px-2 py-2 text-end font-semibold">{t("qty")}</th>
              <th className="px-2 py-2 text-end font-semibold">{t("rate")}</th>
              <th className="px-2 py-2 text-end font-semibold">{t("amount")}</th>
            </tr></thead>
            <tbody>
              {invoice.items.map((i, idx) => (
                <tr key={idx} className="border-b border-[#e5eae5]">
                  <td className="px-2 py-2 font-medium">{i.name}</td>
                  <td className="px-2 py-2 text-end tabular-nums">{i.qty} {unitLabel(i.unit)}</td>
                  <td className="px-2 py-2 text-end tabular-nums">{money(i.rate)}</td>
                  <td className="px-2 py-2 text-end font-semibold tabular-nums">{money(i.qty * i.rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="ms-auto mt-4 w-56 space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-[#5c6b60]">{t("subtotal")}</dt><dd className="tabular-nums">{money(invoice.subtotal)}</dd></div>
            {invoice.discount > 0 && <div className="flex justify-between"><dt className="text-[#5c6b60]">{t("discount")}</dt><dd className="tabular-nums">−{money(invoice.discount)}</dd></div>}
            {invoice.taxPercent > 0 && <div className="flex justify-between"><dt className="text-[#5c6b60]">{taxLabel} {invoice.taxPercent}%</dt><dd className="tabular-nums">{money(vatAmount)}</dd></div>}
            <div className="flex justify-between border-t-2 pt-2 text-base font-extrabold" style={{ borderColor: th.accent, color: th.accent }}><dt>{t("total")}</dt><dd className="tabular-nums">{money(invoice.total)}</dd></div>
            <div className="flex justify-between"><dt className="text-[#5c6b60]">{t("paid")}</dt><dd className="tabular-nums">{money(invoice.paid)}</dd></div>
            <div className="flex justify-between font-bold"><dt>{t("due")}</dt><dd className="tabular-nums">{money(due)}</dd></div>
          </dl>
          {invoice.note && <p className="mt-4 text-sm text-[#5c6b60]">{invoice.note}</p>}
          {paymentLines(account, t).length > 0 && (
            <div className="mt-4 rounded-xl p-3 text-sm" style={{ background: th.soft }}>
              <p className="font-bold">{t("paymentDetails")}</p>
              {paymentLines(account, t).map((l) => <p key={l}>{l}</p>)}
            </div>
          )}
          <p className="mt-5 text-center text-sm font-medium" style={{ color: th.accent }}>{t("thanks")}</p>
          <div className="mt-4 flex items-center justify-center gap-2 border-t border-[#e5eae5] pt-3">
            <BrandMark size={30} />
            <BrandWordmark className="text-sm text-[#062e21]" />
          </div>
        </div>
      </article>
      <ErrorNote text={error} />
      <PdfActionRow
        shareState={pdfShare.preparedStateFor(invoiceKey)}
        onShareClick={pdfShare.shareTap({
          cacheKey: invoiceKey,
          makePdf: () => invoicePdfBlob(invoice, account, t, money, lang),
          filename: `smartkhata-invoice-${invoice.number}.pdf`,
          makePhoto: () => invoicePhotoBlob(invoice, account, t, money, lang),
          photoFilename: `smartkhata-invoice-${invoice.number}.png`,
          phone: invoice.customerPhone, dial: countryOf(account.country).dial,
        })}
        onShareRetry={() => pdfShare.prepare(invoiceKey, () => invoicePdfBlob(invoice, account, t, money, lang), `smartkhata-invoice-${invoice.number}.pdf`, () => invoicePhotoBlob(invoice, account, t, money, lang), `smartkhata-invoice-${invoice.number}.png`)}
        downloadHref={pdfShare.downloadHrefFor(invoiceKey)}
        downloadFilename={`smartkhata-invoice-${invoice.number}.pdf`}
        onDownloadClick={() => pdfShare.markDownloadTapped(invoiceKey, `smartkhata-invoice-${invoice.number}.pdf`)}
        downloadBusy={pdfShare.downloading}
        onDownload={() => pdfShare.download({
          cacheKey: invoiceKey,
          makePdf: () => invoicePdfBlob(invoice, account, t, money, lang),
          filename: `smartkhata-invoice-${invoice.number}.pdf`,
        })}
        onDownloadPhoto={() => pdfShare.downloadPhoto({
          cacheKey: invoiceKey,
          makePhoto: () => invoicePhotoBlob(invoice, account, t, money, lang),
          photoFilename: `smartkhata-invoice-${invoice.number}.png`,
        })}
      />
      <PdfShareNote note={pdfShare.note} />
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setPrinting(true)} className={primaryBtn}><Printer size={18} /> {t("printInvoice")}</button>
        <button type="button" className={ghostBtn} onClick={() => { void navigator.clipboard?.writeText(text).then(() => setCopied(true)).catch(() => setError(t("copyFail"))); }}>
          {copied ? <Check size={18} /> : <Copy size={18} />}{copied ? t("copied") : t("copyText")}
        </button>
      </div>
      {due > 0 && (
        <div className={cardCls}>
          <p className="font-medium text-[var(--text)]">{t("paymentDueQ", { amount: money(due) })}</p>
          <div className="mt-3 flex gap-2">
            <input {...FIELDS.updateInvoicePaid.paid} aria-label={t("enterAmount")} className={inputCls} type="number" inputMode="decimal" value={paidInput} onChange={(e) => setPaidInput(e.target.value)} placeholder={t("amount")} />
            <button type="button" className="shrink-0 rounded-xl bg-[var(--accent)] px-4 font-semibold text-[var(--accent-ink)] disabled:opacity-50" disabled={updatePaid.isPending || !(Number(paidInput) > 0)} onClick={() => updatePaid.mutate(invoice.paid + Number(paidInput))}>{t("addPay")}</button>
          </div>
          <button type="button" className="mt-2 text-sm font-semibold text-[var(--accent)]" disabled={updatePaid.isPending} onClick={() => updatePaid.mutate(invoice.total)}>{t("markPaid")}</button>
        </div>
      )}
      {confirmDelete ? (
        <div className="rounded-2xl bg-[var(--red-bg)] p-4">
          <p className="text-sm font-medium text-[var(--red)]">{t("deleteInvoiceQ", { number: String(invoice.number) })}</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button type="button" className={ghostBtn} onClick={() => setConfirmDelete(false)}>{t("keepIt")}</button>
            <button type="button" className="flex items-center justify-center gap-2 rounded-xl bg-[var(--red)] px-4 py-2.5 font-semibold text-white disabled:opacity-50" disabled={deleteInvoice.isPending} onClick={() => deleteInvoice.mutate()}><Trash2 size={16} /> {t("deleteBtn")}</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirmDelete(true)} className="mx-auto flex items-center gap-1 text-sm font-medium text-[var(--red)]"><Trash2 size={15} /> {t("deleteInvoice")}</button>
      )}
      {printing && <InvoicePrint invoice={invoice} account={account} onClose={() => setPrinting(false)} />}
    </div>
  );
}

type DraftItem = { name: string; qty: string; unit: Unit; rate: string };

function InvoiceBuilder({ token, account, back, onCreated, mode = "invoice", presetPartyId }: {
  token: string; account: Account; back: () => void; onCreated: (id: number) => void;
  mode?: "invoice" | "quotation"; presetPartyId?: number;
}) {
  const { t, money, sym, shopId } = useApp();
  const qc = useQueryClient();
  const [customerName, setCustomerName] = useState(""); const [customerPhone, setCustomerPhone] = useState("");
  const [date, setDate] = useState(todayStr()); const [theme, setTheme] = useState<ThemeName>("green");
  const [items, setItems] = useState<DraftItem[]>([{ name: "", qty: "1", unit: "qty", rate: "" }]);
  const [discount, setDiscount] = useState(""); const [taxPercent, setTaxPercent] = useState(account.taxRate > 0 ? String(account.taxRate) : "");
  const [paid, setPaid] = useState(""); const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  // Customer picker first: saved customer / write manually / walk-in.
  const [step, setStep] = useState<"pick" | "form">(mode === "invoice" && !presetPartyId ? "pick" : "form");
  const [pickMode, setPickMode] = useState<"saved" | "manual" | "walkin" | null>(null);
  const [pickedParty, setPickedParty] = useState<PartyListItem | null>(null);
  const [pickSearch, setPickSearch] = useState("");
  const [saveAsCustomer, setSaveAsCustomer] = useState(false);
  const [addBaqaya, setAddBaqaya] = useState(true);
  const [addingCustomer, setAddingCustomer] = useState(false);
  const partiesQ = useQuery({ queryKey: ["parties", token, shopId], queryFn: () => api.listParties({ token, shopId }), enabled: mode === "invoice" });
  const customers = (partiesQ.data?.parties ?? []).filter((x) => x.kind === "customer");
  const matchedCustomer = pickMode === "manual" && customerName.trim()
    ? customers.find((x) => x.name.trim().toLowerCase() === customerName.trim().toLowerCase()) ?? null
    : null;
  const pickSaved = (party: PartyListItem) => {
    setPickedParty(party); setPickMode("saved");
    setCustomerName(party.name); setCustomerPhone(party.phone);
    setStep("form"); setError(null);
  };
  useEffect(() => {
    if (mode !== "invoice" || !presetPartyId || pickedParty) return;
    const party = customers.find((x) => x.id === presetPartyId);
    if (party) pickSaved(party);
    else if (partiesQ.data) setStep("pick");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetPartyId, partiesQ.data]);
  const stockQ = useQuery({ queryKey: ["stock", token, shopId], queryFn: () => api.listStock({ token, shopId }) });
  const favoriteItems = (stockQ.data?.items ?? []).filter((i) => i.isFavorite);
  const subtotal = items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.rate) || 0), 0);
  const afterDiscount = Math.max(0, subtotal - (Number(discount) || 0));
  const total = afterDiscount + (afterDiscount * (Number(taxPercent) || 0)) / 100;
  const due = Math.max(0, total - (Number(paid) || 0));
  const cleanItems = items.filter((i) => i.name.trim()).map((i) => ({ name: i.name.trim(), qty: Number(i.qty) || 0, unit: i.unit, rate: Number(i.rate) || 0 }));
  const create = useMutation({
    mutationFn: async () => {
      if (mode === "quotation") {
        const r = await api.createQuotation({ token, shopId, customerName, customerPhone, date, theme, items: cleanItems, discount: Number(discount) || 0, taxPercent: Number(taxPercent) || 0, note });
        return r.id;
      }
      // Resolve which saved customer this invoice belongs to:
      // picked customer, a matched existing customer, or a manually
      // written name the user asked to save. Walk-in/manual = 0.
      let partyId = pickedParty?.id ?? 0;
      if (!partyId && pickMode === "manual" && matchedCustomer) partyId = matchedCustomer.id;
      if (!partyId && pickMode === "manual" && saveAsCustomer) {
        const created = await api.addParty({
          token, shopId, name: customerName.trim(), phone: customerPhone,
          kind: "customer", address: "", note: "",
          openingBalance: 0, openingDirection: "diya", date: todayStr(),
        });
        partyId = created.id;
      }
      const r = await api.createInvoice({
        token, shopId, partyId,
        customerName: pickMode === "walkin" ? "Walk-in Customer" : customerName,
        customerPhone: pickMode === "walkin" ? "" : customerPhone,
        date, theme, items: cleanItems,
        discount: Number(discount) || 0, taxPercent: Number(taxPercent) || 0,
        paid: Number(paid) || 0, note,
        khataPartyId: addBaqaya && partyId !== 0 && due > 0 ? partyId : null,
      });
      return r.invoice.id;
    },
    onSuccess: (id) => { void qc.invalidateQueries(); onCreated(id); },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const patchItem = (idx: number, patch: Partial<DraftItem>) => setItems((prev) => prev.map((i, j) => (j === idx ? { ...i, ...patch } : i)));
  if (mode === "invoice" && step === "pick") {
    const needle = pickSearch.trim().toLowerCase();
    const shown = customers.filter((x) => !needle
      || x.name.toLowerCase().includes(needle)
      || x.phone.replace(/\D/g, "").includes(needle.replace(/\D/g, "") || needle)
      || x.address.toLowerCase().includes(needle));
    return (
      <div className="space-y-4">
        <button type="button" onClick={back} className="flex items-center gap-1 font-medium text-[var(--accent)]"><ArrowLeft size={18} className="rtl:rotate-180" /> {t("invoices")}</button>
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--text)]">{t("invoiceForWhom")}</h1>
          <p className="mt-1 text-sm text-[var(--dim)]">{t("invoiceForWhomText")}</p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => { setPickMode("manual"); setPickedParty(null); setCustomerName(""); setCustomerPhone(""); setStep("form"); setError(null); }}
            className="rounded-3xl bg-[var(--amber-bg)] px-3 py-4 text-start ring-2 ring-[var(--amber)]">
            <span className="font-display block font-extrabold text-[var(--amber)]">{t("writeManually")}</span>
            <span className="mt-0.5 block text-xs text-[var(--amber)]">{t("writeManuallyText")}</span>
          </button>
          <button type="button" onClick={() => { setPickMode("walkin"); setPickedParty(null); setCustomerName("Walk-in Customer"); setCustomerPhone(""); setStep("form"); setError(null); }}
            className="rounded-3xl bg-[var(--surface)] px-3 py-4 text-start ring-2 ring-[var(--border)]">
            <span className="font-display block font-extrabold text-[var(--text)]">{t("walkInCustomer")}</span>
            <span className="mt-0.5 block text-xs text-[var(--dim)]">{t("walkInText")}</span>
          </button>
        </div>
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
          <input aria-label={t("searchCustomer")} className={`${inputCls} ps-10`} value={pickSearch} onChange={(e) => setPickSearch(e.target.value)} placeholder={t("searchCustomer")} />
        </div>
        <button type="button" onClick={() => setAddingCustomer(true)} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-3 py-3.5 font-display font-extrabold text-[var(--accent-ink)] shadow-md">
          <Plus size={20} /> {t("addCustomer")}
        </button>
        {partiesQ.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
        {partiesQ.error && <ErrorNote text={errMsg(partiesQ.error, t("wrong"))} />}
        {partiesQ.data && shown.length === 0 && (
          <div className="rounded-3xl bg-[var(--surface)] p-6 text-center ring-1 ring-[var(--border)]">
            <Users size={32} className="mx-auto text-[var(--dim)]" />
            <p className="mt-2 font-medium text-[var(--text)]">{needle ? t("noResult") : t("noCustomersYet")}</p>
          </div>
        )}
        {shown.length > 0 && (
          <>
            <h2 className="font-display text-base font-bold text-[var(--text)]">{t("recentCustomers")}</h2>
            <div className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
              {shown.map((party) => (
                <button key={party.id} type="button" onClick={() => pickSaved(party)} className="flex w-full items-center gap-3 border-b border-[var(--border)] px-4 py-3 text-start last:border-0">
                  <PartyAvatar name={party.name} photoUrl={party.photoUrl} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-[var(--text)]">{party.name}</span>
                    <span className="block truncate text-xs text-[var(--dim)]">{party.phone || party.address || t("customer")}</span>
                  </span>
                  <span className="text-end">
                    <span className={`block font-bold tabular-nums ${party.balance > 0 ? "text-[var(--amber)]" : party.balance < 0 ? "text-[var(--red)]" : "text-[var(--dim)]"}`}>{money(Math.abs(party.balance))}</span>
                    <span className="block text-xs text-[var(--dim)]">{party.balance > 0 ? t("toReceive") : party.balance < 0 ? t("toPay") : t("settled")}</span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-[var(--dim)] rtl:rotate-180" />
                </button>
              ))}
            </div>
          </>
        )}
        {addingCustomer && (
          <AddPartySheet token={token} initialKind="customer" onClose={() => setAddingCustomer(false)}
            onDone={(id) => {
              setAddingCustomer(false);
              void partiesQ.refetch().then((r) => {
                const party = r.data?.parties.find((x) => x.id === id);
                if (party) pickSaved(party);
              });
            }} />
        )}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <button type="button" onClick={back} className="flex items-center gap-1 font-medium text-[var(--accent)]"><ArrowLeft size={18} className="rtl:rotate-180" /> {mode === "quotation" ? t("quotations") : t("invoices")}</button>
      <h1 className="font-display text-2xl font-extrabold text-[var(--text)]">{mode === "quotation" ? t("quotations") : t("newInvoice")}</h1>
      <p className="-mt-2 text-sm text-[var(--dim)]">{t("fromShop", { shop: account.shopName })}</p>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        if (mode === "invoice" && !pickMode) { setStep("pick"); return; }
        if ((mode === "quotation" || pickMode === "manual") && !customerName.trim()) { setError(t("custNameReq")); return; }
        if (items.filter((i) => i.name.trim() && Number(i.qty) > 0).length === 0) { setError(t("itemReq")); return; }
        create.mutate();
      }}>
        <div className={`space-y-4 ${cardCls}`}>
          {mode === "invoice" && pickMode === "saved" && pickedParty ? (
            <div className="flex items-center gap-3 rounded-2xl bg-[var(--green-bg)] px-3 py-2.5">
              <PartyAvatar name={pickedParty.name} photoUrl={pickedParty.photoUrl} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display font-extrabold text-[var(--text)]">{pickedParty.name}</span>
                <span className="block truncate text-xs text-[var(--dim)]">{pickedParty.phone || pickedParty.address || t("customer")}</span>
              </span>
              <button type="button" onClick={() => setStep("pick")} className="shrink-0 rounded-lg bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--accent)] ring-1 ring-[var(--border)]">{t("changeCustomer")}</button>
            </div>
          ) : mode === "invoice" && pickMode === "walkin" ? (
            <div className="flex items-center gap-3 rounded-2xl bg-[var(--surface-alt)] px-3 py-2.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--dim)] ring-1 ring-[var(--border)]"><UserRound size={22} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-display font-extrabold text-[var(--text)]">{t("walkInCustomer")}</span>
                <span className="block text-xs text-[var(--dim)]">{t("walkInText")}</span>
              </span>
              <button type="button" onClick={() => setStep("pick")} className="shrink-0 rounded-lg bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--accent)] ring-1 ring-[var(--border)]">{t("changeCustomer")}</button>
            </div>
          ) : (
            <>
              <Field label={t("customerName")}><input {...FIELDS.createInvoice.customerName} aria-label={t("customerName")} className={inputCls} value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder={t("customerName")} required /></Field>
              <Field label={t("customerMobile")}><PhoneInput value={customerPhone} onChange={setCustomerPhone} defaultCountry={account.country} ariaLabel={t("customerMobile")} field={FIELDS.createInvoice.customerPhone} /></Field>
              {mode === "invoice" && matchedCustomer ? (
                <div className="rounded-2xl bg-[var(--amber-bg)] p-3 ring-1 ring-[var(--amber)]">
                  <p className="text-sm font-medium text-[var(--amber)]">{t("alreadyCustomer")}</p>
                  <button type="button" onClick={() => pickSaved(matchedCustomer)} className="mt-2 flex items-center gap-2 rounded-lg bg-[var(--surface)] px-3 py-2 font-bold text-[var(--accent)] ring-1 ring-[var(--border)]">
                    <PartyAvatar name={matchedCustomer.name} photoUrl={matchedCustomer.photoUrl} size={28} /> {t("useThisCustomer")}: {matchedCustomer.name}
                  </button>
                </div>
              ) : mode === "invoice" ? (
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-[var(--surface-alt)] px-3 py-3">
                  <input type="checkbox" aria-label={t("saveAsCustomer")} className="mt-0.5 h-5 w-5 shrink-0 accent-[#0b6b3a]" checked={saveAsCustomer} onChange={(e) => setSaveAsCustomer(e.target.checked)} />
                  <span>
                    <span className="block font-bold text-[var(--text)]">{t("saveAsCustomer")}</span>
                    <span className="block text-sm text-[var(--dim)]">{t("saveAsCustomerText")}</span>
                  </span>
                </label>
              ) : null}
              {mode === "invoice" && (
                <button type="button" onClick={() => setStep("pick")} className="text-sm font-bold text-[var(--accent)]">{t("changeCustomer")}</button>
              )}
            </>
          )}
          <Field label={t("date")}><input {...FIELDS.createInvoice.date} aria-label={t("date")} className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></Field>
          <Field label={t("invoiceDesign")}>
            <div className="grid grid-cols-4 gap-2">
              {THEMES.map((th) => {
                return (
                  <button key={th.value} type="button" aria-label={`${t("theme")} ${t(th.labelKey)}`} aria-pressed={theme === th.value}
                    onClick={() => setTheme(th.value)}
                    className={`relative overflow-hidden rounded-xl bg-white text-start ring-2 ${theme === th.value ? "ring-[var(--accent)]" : "ring-[var(--border)]"}`}>
                    <span className="flex h-6 items-center justify-between px-1.5" style={{ background: th.head }}>
                      <span className="h-1.5 w-5 rounded-full bg-white/70" />
                      {theme === th.value && <Check size={12} style={{ color: th.headText }} />}
                    </span>
                    <span className="block space-y-1 px-1.5 py-1.5">
                      <span className="block h-1 rounded-full" style={{ background: th.soft }} />
                      <span className="block h-1 w-2/3 rounded-full" style={{ background: th.soft }} />
                      <span className="block text-[10px] font-bold leading-tight text-[#334155]">{t(th.labelKey)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Field>
        </div>

        <div className={`space-y-3 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-[var(--text)]">{t("items")}</h2>
            <button type="button" onClick={() => setScanning(true)} className="flex items-center gap-1 rounded-lg bg-[var(--surface-alt)] px-2.5 py-1.5 text-sm font-semibold text-[var(--accent)]">
              <Barcode size={16} /> {t("scanBarcode")}
            </button>
          </div>
          {favoriteItems.length > 0 && (
            <div>
              <p className="mb-1.5 flex items-center gap-1 text-sm font-semibold text-[var(--text)]"><Star size={15} className="fill-[#f59e0b] text-[#f59e0b]" /> {t("favorites")}</p>
              <div className="flex flex-wrap gap-2">
                {favoriteItems.map((f) => (
                  <button key={f.id} type="button" aria-label={`${t("favorites")} ${f.name}`}
                    onClick={() => setItems((prev) => {
                      const next = { name: f.name, qty: "1", unit: f.unit || "qty", rate: String(f.salePrice) };
                      const blank = prev.findIndex((i) => !i.name.trim());
                      return blank >= 0 ? prev.map((i, j) => (j === blank ? next : i)) : [...prev, next];
                    })}
                    className="rounded-full bg-[var(--amber-bg)] px-3.5 py-2 font-semibold text-[var(--amber)] ring-1 ring-[var(--amber)]">
                    ★ {f.name} • {money(f.salePrice)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {items.map((item, idx) => (
            <div key={idx} className="space-y-2 rounded-2xl bg-[var(--surface-alt)] p-3">
              <div className="flex gap-2">
                <input {...FIELDS.createInvoice.items.name} aria-label={`${t("item")} ${idx + 1}`} className={inputCls} value={item.name} onChange={(e) => patchItem(idx, { name: e.target.value })} placeholder={t("item")} />
                {items.length > 1 && (
                  <button type="button" aria-label={t("removeItem", { n: String(idx + 1) })} onClick={() => setItems((prev) => prev.filter((_, j) => j !== idx))} className="flex w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--red)] ring-1 ring-[var(--border)]"><Trash2 size={16} /></button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="block"><span className={labelCls}>{t("qty")}</span>
                  <input {...FIELDS.createInvoice.items.qty} aria-label={`${t("qty")} ${idx + 1}`} className={inputCls} type="number" inputMode="decimal" value={item.qty} onChange={(e) => patchItem(idx, { qty: e.target.value })} placeholder={t("qty")} /></label>
                <div className="block"><span className={labelCls}>{t("unitWord")}</span>
                  <UnitPicker token={token} ariaLabel={`Unit ${idx + 1}`} value={item.unit} onChange={(unit) => patchItem(idx, { unit })} /></div>
                <label className="block"><span className={labelCls}>{t("rate")}</span>
                  <input {...FIELDS.createInvoice.items.rate} aria-label={`${t("rate")} ${idx + 1}`} className={inputCls} type="number" inputMode="decimal" value={item.rate} onChange={(e) => patchItem(idx, { rate: e.target.value })} placeholder={t("rate")} /></label>
              </div>
              <p className="text-end text-sm font-semibold tabular-nums text-[var(--text)]">{money((Number(item.qty) || 0) * (Number(item.rate) || 0))}</p>
            </div>
          ))}
          <button type="button" onClick={() => setItems((prev) => [...prev, { name: "", qty: "1", unit: "qty", rate: "" }])} className="flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--border)] py-3 font-semibold text-[var(--accent)]"><Plus size={18} /> {t("addItem")}</button>
        </div>

        <div className={`space-y-4 ${cardCls}`}>
          <div className={`grid gap-3 ${mode === "invoice" ? "grid-cols-3" : "grid-cols-2"}`}>
            <Field label={`${t("discount")} (${sym})`}><input {...FIELDS.createInvoice.discount} aria-label={t("discount")} className={inputCls} type="number" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder={`${t("discount")} (${sym})`} /></Field>
            <Field label={isGulf(account.country) || account.taxNumber ? `${t("vat")} %` : t("taxPct")}><input {...FIELDS.createInvoice.taxPercent} aria-label={isGulf(account.country) || account.taxNumber ? `${t("vat")} %` : t("taxPct")} className={inputCls} type="number" inputMode="decimal" value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} placeholder={isGulf(account.country) || account.taxNumber ? `${t("vat")} %` : t("taxPct")} /></Field>
            {mode === "invoice" && <Field label={`${t("paid")} (${sym})`}><input {...FIELDS.createInvoice.paid} aria-label={t("paid")} className={inputCls} type="number" inputMode="decimal" value={paid} onChange={(e) => setPaid(e.target.value)} placeholder={`${t("paid")} (${sym})`} /></Field>}
          </div>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between text-[var(--dim)]"><dt>{t("subtotal")}</dt><dd className="tabular-nums">{money(subtotal)}</dd></div>
            {(Number(discount) || 0) > 0 && <div className="flex justify-between text-[var(--dim)]"><dt>{t("discount")}</dt><dd className="tabular-nums">−{money(Number(discount) || 0)}</dd></div>}
            {(Number(taxPercent) || 0) > 0 && <div className="flex justify-between text-[var(--dim)]"><dt>{taxLabelOf(account, t)} {Number(taxPercent)}%</dt><dd className="tabular-nums">{money((afterDiscount * (Number(taxPercent) || 0)) / 100)}</dd></div>}
            <div className="flex justify-between text-base font-extrabold text-[var(--text)]"><dt>{t("total")}</dt><dd className="tabular-nums">{money(total)}</dd></div>
            {mode === "invoice" && <div className="flex justify-between font-semibold text-[var(--amber)]"><dt>{t("due")}</dt><dd className="tabular-nums">{money(due)}</dd></div>}
          </dl>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-[var(--dim)]">{t("calculator")}</span>
            <CalcButton onUse={mode === "invoice" ? setPaid : setDiscount} />
          </div>
          {mode === "invoice" && due > 0 && (pickedParty || matchedCustomer || (pickMode === "manual" && saveAsCustomer && customerName.trim())) && (
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-[var(--amber-bg)] px-3 py-3 ring-1 ring-[var(--amber)]">
              <input type="checkbox" aria-label={t("addBaqayaKhata", { amount: money(due), name: pickedParty?.name ?? matchedCustomer?.name ?? customerName.trim() })} className="mt-0.5 h-5 w-5 shrink-0 accent-[#b97a08]" checked={addBaqaya} onChange={(e) => setAddBaqaya(e.target.checked)} />
              <span className="font-bold text-[var(--amber)]">{t("addBaqayaKhata", { amount: money(due), name: pickedParty?.name ?? matchedCustomer?.name ?? customerName.trim() })}</span>
            </label>
          )}
          <Field label={t("noteOpt")}><input {...FIELDS.createInvoice.note} aria-label={t("noteOpt")} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("noteOpt")} /></Field>
        </div>
        <ErrorNote text={error} />
        <button type="submit" className={primaryBtn} disabled={create.isPending}><FileText size={18} />{create.isPending ? t("creating") : t("createInvoiceTotal", { amount: money(total) })}</button>
      </form>
      {scanning && (
        <BarcodeScanner token={token} onClose={() => setScanning(false)} onCode={(code, found) => {
          setScanning(false);
          const unitVal = found?.unit || "qty";
          setItems((prev) => {
            const blank = prev.findIndex((i) => !i.name.trim());
            const next = { name: found?.name ?? code, qty: "1", unit: unitVal, rate: found ? String(found.salePrice) : "" };
            return blank >= 0 ? prev.map((i, j) => (j === blank ? next : i)) : [...prev, next];
          });
        }} />
      )}
    </div>
  );
}

function Invoices({ token, account, intent, clearIntent }: {
  token: string; account: Account;
  intent: { type: "new"; partyId?: number } | { type: "view"; id: number } | null; clearIntent: () => void;
}) {
  const { t, money, lang, shopId } = useApp();
  const [view, setView] = useState<"list" | "new" | number>("list");
  const [presetPartyId, setPresetPartyId] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (!intent) return;
    if (intent.type === "new") { setPresetPartyId(intent.partyId); setView("new"); }
    else setView(intent.id);
    clearIntent();
  }, [intent, clearIntent]);
  const [search, setSearch] = useState("");
  const [printInv, setPrintInv] = useState<Invoice | null>(null);
  const q = useQuery({ queryKey: ["invoices", token, shopId], queryFn: () => api.listInvoices({ token, shopId }) });
  if (view === "new") return <InvoiceBuilder token={token} account={account} back={() => setView("list")} onCreated={(id) => setView(id)} presetPartyId={presetPartyId} />;
  if (typeof view === "number") {
    const inv = q.data?.invoices.find((i) => i.id === view);
    if (inv) return <InvoiceView token={token} invoice={inv} account={account} back={() => setView("list")} />;
  }
  const invoices = (q.data?.invoices ?? []).filter((i) => `${i.customerName} ${i.number}`.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--text)]">{t("invoices")}</h1>
          <p className="text-sm text-[var(--dim)]">{q.data ? `${q.data.invoices.length} ${t("invoice")}` : "…"}</p>
        </div>
        <button type="button" onClick={() => { setPresetPartyId(undefined); setView("new"); }} className="flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-2.5 font-semibold text-[var(--accent-ink)]"><Plus size={18} /> {t("newInvoice")}</button>
      </header>
      <div className="relative">
        <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
        <input aria-label={t("searchInvoice")} className={`${inputCls} ps-10`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchInvoice")} />
      </div>
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.error && <ErrorNote text={errMsg(q.error, t("wrong"))} />}
      {q.data && invoices.length === 0 && (
        <div className="rounded-3xl bg-[var(--surface)] p-6 text-center ring-1 ring-[var(--border)]">
          <ReceiptText size={32} className="mx-auto text-[var(--dim)]" />
          <p className="mt-2 font-medium text-[var(--text)]">{search ? t("noInvoiceSearch") : t("noInvoiceYet")}</p>
          <p className="text-sm text-[var(--dim)]">{t("invoiceEmptyText")}</p>
        </div>
      )}
      <div className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
        {invoices.map((inv) => {
          const due = inv.total - inv.paid;
          return (
            <div key={inv.id} className="flex w-full items-center gap-1 border-b border-[var(--border)] pe-2 last:border-0">
            <button type="button" onClick={() => setView(inv.id)} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-start">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: themeOf(inv.theme).head === "#ffffff" ? "#111111" : themeOf(inv.theme).head }}><ReceiptText size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-[var(--text)]">#{inv.number} • {inv.customerName}</span>
                <span className="block text-xs text-[var(--dim)]">{fmtDate(inv.date, lang)} • {inv.items.length} {t("item")}</span>
              </span>
              <span className="text-end">
                <span className="block font-bold tabular-nums text-[var(--text)]">{money(inv.total)}</span>
                <span className={`block text-xs font-medium ${due > 0 ? "text-[var(--amber)]" : "text-[var(--accent)]"}`}>{due > 0 ? `${t("due")} ${money(due)}` : t("paid")}</span>
              </span>
            </button>
            <button type="button" aria-label={`${t("printInvoice")} #${inv.number} ${inv.customerName}`} onClick={() => setPrintInv(inv)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-alt)] text-[var(--accent)] ring-1 ring-[var(--border)]">
              <Printer size={19} />
            </button>
            </div>
          );
        })}
      </div>
      {printInv && <InvoicePrint invoice={printInv} account={account} onClose={() => setPrintInv(null)} />}
    </div>
  );
}

function Quotations({ token, account, goInvoices }: { token: string; account: Account; goInvoices: () => void }) {
  const { t, money, lang, shopId } = useApp();
  const qc = useQueryClient();
  const [view, setView] = useState<"list" | "new">("list");
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["quotations", token, shopId], queryFn: () => api.listQuotations({ token, shopId }) });
  const convert = useMutation({ mutationFn: (id: number) => api.convertQuotation({ token, quotationId: id, date: todayStr() }), onSuccess: () => { void qc.invalidateQueries(); goInvoices(); }, onError: (e) => setError(errMsg(e, t("wrong"))) });
  const del = useMutation({ mutationFn: (id: number) => api.deleteQuotation({ token, id }), onSuccess: () => void qc.invalidateQueries(), onError: (e) => setError(errMsg(e, t("wrong"))) });
  if (view === "new") return <InvoiceBuilder token={token} account={account} back={() => setView("list")} onCreated={() => setView("list")} mode="quotation" />;
  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between">
        <h1 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[var(--text)]">{t("quotations")}</h1>
        <button type="button" onClick={() => setView("new")} className="flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-2.5 font-semibold text-[var(--accent-ink)]"><Plus size={18} /> {t("newBtn")}</button>
      </header>
      <ErrorNote text={error} />
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.data && q.data.quotations.length === 0 && <p className={`${cardCls} text-center text-[var(--dim)]`}>{t("quotationEmpty")}</p>}
      <div className="space-y-3">
        {(q.data?.quotations ?? []).map((x) => {
          const text = [`*${account.shopName}* — ${t("quotations")} #${x.number}`, `${t("customer")}: ${x.customerName}`,
            ...x.items.map((i) => `• ${i.name}: ${i.qty} ${unitLabelOf(t, i.unit)} × ${money(i.rate)} = ${money(i.qty * i.rate)}`),
            x.taxPercent > 0 ? `${taxLabelOf(account, t)} ${x.taxPercent}%: ${money(((x.subtotal - x.discount) * x.taxPercent) / 100)}` : "",
            `*${t("total")}: ${money(x.total)}*`].filter(Boolean).join("\n");
          return (
            <div key={x.id} className={cardCls}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-[var(--text)]">#{x.number} • {x.customerName}</p>
                  <p className="text-xs text-[var(--dim)]">{fmtDate(x.date, lang)} • {x.items.length} {t("item")}{x.convertedInvoiceId ? ` • ${t("invoice")} ✓` : ""}</p>
                </div>
                <p className="font-display text-lg font-extrabold tabular-nums text-[var(--text)]">{money(x.total)}</p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={waLink(x.customerPhone, text, countryOf(account.country).dial)} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-lg bg-[#1faa55] px-3 py-2 text-sm font-semibold text-white"><MessageCircle size={15} /> {t("sendWa")}</a>
                {!x.convertedInvoiceId && <button type="button" disabled={convert.isPending} onClick={() => convert.mutate(x.id)} className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-[var(--accent-ink)] disabled:opacity-50">{t("convertInvoice")}</button>}
                <button type="button" aria-label={t("deleteBtn")} onClick={() => del.mutate(x.id)} className="flex items-center gap-1 rounded-lg bg-[var(--red-bg)] px-3 py-2 text-sm font-semibold text-[var(--red)]"><Trash2 size={15} /> {t("deleteBtn")}</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* --------------------------- AI / Voice / Bill --------------------------- */

function VoiceEntry({ token, nav }: { token: string; nav: Nav }) {
  const { t, money, sym, lang, shopId } = useApp();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [draft, setDraft] = useState<{ partyName: string; partyId: number | null; amount: number; direction: "diya" | "liya"; detail: string } | null>(null);
  const parse = useMutation({ mutationFn: () => api.parseVoiceEntry({ token, text, language: lang }), onSuccess: (r) => { setDraft(r); setError(null); }, onError: (e) => setError(errMsg(e, t("wrong"))) });
  const save = useMutation({
    mutationFn: async () => {
      if (!draft) return;
      let partyId = draft.partyId;
      if (!partyId) {
        const created = await api.addParty({ token, name: draft.partyName, phone: "", kind: "customer", note: "", openingBalance: 0, openingDirection: "diya", date: todayStr(), shopId });
        partyId = created.id;
      }
      await api.addEntry({ token, partyId, direction: draft.direction, amount: draft.amount, detail: draft.detail || text, date: todayStr(), dueDate: "" });
    },
    onSuccess: () => { void qc.invalidateQueries(); setDraft(null); setText(""); nav("khata"); },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const startListening = () => {
    const SR = (window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
    if (!SR) { setError(t("speakNow")); return; }
    const rec = new SR();
    rec.lang = langMeta(lang).locale;
    rec.interimResults = false;
    rec.onresult = (ev) => { const said = ev.results[0]?.[0]?.transcript ?? ""; if (said) setText(said); };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    setListening(true);
    rec.start();
  };
  type SpeechRec = { lang: string; interimResults: boolean; onresult: ((ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start: () => void };
  return (
    <div className="space-y-4">
      <h1 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[var(--text)]"><Mic size={24} /> {t("voiceEntry")}</h1>
      <div className={cardCls + " space-y-3"}>
        <Field label={t("speakNow")}>
          <textarea {...FIELDS.parseVoiceEntry.text} aria-label={t("voiceEntry")} className={inputCls} rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("voiceEntry")} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={startListening} className={ghostBtn}><Mic size={18} /> {listening ? "…" : t("voiceEntry")}</button>
          <button type="button" disabled={parse.isPending || !text.trim()} onClick={() => parse.mutate()} className={primaryBtn}><Sparkles size={18} /> {parse.isPending ? t("thinking") : t("parseWithAi")}</button>
        </div>
        <ErrorNote text={error} />
      </div>
      {draft && (
        <div className="gold-card space-y-3 rounded-3xl p-4">
          <h2 className="font-display font-bold text-[var(--text)]">{t("confirmEntry")}</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("name")}><input {...FIELDS.addParty.name} aria-label={t("name")} className={inputCls} value={draft.partyName} onChange={(e) => setDraft({ ...draft, partyName: e.target.value, partyId: null })} placeholder={t("name")} /></Field>
            <Field label={`${t("amount")} (${sym})`}><input {...FIELDS.addEntry.amount} aria-label={`${t("amount")} (${sym})`} className={inputCls} type="number" inputMode="decimal" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) || 0 })} placeholder={`${t("amount")} (${sym})`} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setDraft({ ...draft, direction: "diya" })} className={`rounded-xl px-3 py-2.5 font-semibold ring-1 ${draft.direction === "diya" ? "bg-[var(--amber-bg)] text-[var(--amber)] ring-[var(--amber)]" : "bg-[var(--surface)] text-[var(--dim)] ring-[var(--border)]"}`}>{t("gaveCredit")}</button>
            <button type="button" onClick={() => setDraft({ ...draft, direction: "liya" })} className={`rounded-xl px-3 py-2.5 font-semibold ring-1 ${draft.direction === "liya" ? "bg-[var(--green-bg)] text-[var(--accent)] ring-[var(--accent)]" : "bg-[var(--surface)] text-[var(--dim)] ring-[var(--border)]"}`}>{t("receivedPay")}</button>
          </div>
          <Field label={t("detail")}><input {...FIELDS.addEntry.detail} aria-label={t("detail")} className={inputCls} value={draft.detail} onChange={(e) => setDraft({ ...draft, detail: e.target.value })} placeholder={t("detail")} /></Field>
          <p className="text-sm text-[var(--dim)]">{draft.partyName} • {money(draft.amount)} • {draft.partyId ? t("customer") : t("newBtn")}</p>
          <button type="button" disabled={save.isPending || !(draft.amount > 0) || !draft.partyName.trim()} onClick={() => save.mutate()} className={primaryBtn}>{save.isPending ? t("saving") : t("saveEntry")}</button>
        </div>
      )}
    </div>
  );
}

function Assistant({ token, account, nav }: { token: string; account: Account; nav: Nav }) {
  const { t, lang, shopId, money } = useApp();
  const qc = useQueryClient();
  const [messages, setMessages] = useState<{ role: "user" | "ai"; text: string }[]>([
    { role: "ai", text: t("aiGreeting", { name: account.name, shop: account.shopName }) },
  ]);
  const [input, setInput] = useState("");
  const [billDraft, setBillDraft] = useState<{ customerName: string; items: { name: string; qty: number; rate: number }[]; total: number; note: string } | null>(null);
  const [billError, setBillError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const ask = useMutation({
    mutationFn: (question: string) => api.askAssistant({ token, question, today: todayStr(), language: lang }),
    onSuccess: (r) => setMessages((m) => [...m, { role: "ai", text: r.answer }]),
    onError: (e) => setMessages((m) => [...m, { role: "ai", text: errMsg(e, t("wrong")) }]),
  });
  const analyze = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      return api.analyzeBill({ token, dataBase64, mimeType, language: lang });
    },
    onSuccess: (r) => { setBillDraft(r); setBillError(null); },
    onError: (e) => setBillError(errMsg(e, t("wrong"))),
  });
  const saveBill = useMutation({
    mutationFn: () => api.createInvoice({
      token, shopId, customerName: billDraft?.customerName || t("customer"), customerPhone: "", date: todayStr(), theme: "green",
      items: (billDraft?.items ?? []).filter((i) => i.name.trim()).map((i) => ({ name: i.name, qty: i.qty || 1, unit: "qty" as Unit, rate: i.rate || 0 })),
      discount: 0, taxPercent: 0, paid: 0, note: billDraft?.note ?? "", khataPartyId: null,
    }),
    onSuccess: () => { void qc.invalidateQueries(); setBillDraft(null); nav("invoices"); },
    onError: (e) => setBillError(errMsg(e, t("wrong"))),
  });
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, ask.isPending]);
  const send = (text: string) => {
    const q = text.trim();
    if (!q || ask.isPending) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    ask.mutate(q);
  };
  return (
    <div className="flex min-h-[calc(100dvh-11rem)] flex-col">
      <header className="mb-3 flex items-center gap-3">
        <span className="gold-btn flex h-11 w-11 items-center justify-center rounded-2xl"><Sparkles size={22} /></span>
        <div className="flex-1">
          <h1 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)]">{t("aiAssistant")}</h1>
          <p className="text-xs text-[var(--dim)]">{t("aiSubtitle")}{account.hasGeminiKey && !account.isDemo ? " • Gemini ✓" : ""}</p>
        </div>
        <button type="button" onClick={() => nav("more", "voice")} className="flex items-center gap-1 rounded-xl bg-[var(--surface)] px-3 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]"><Mic size={16} /> {t("voiceEntry")}</button>
      </header>

      {!account.hasGeminiKey && (
        <p className="mb-3 rounded-2xl bg-[var(--amber-bg)] px-4 py-3 text-sm font-medium text-[var(--amber)]">{t("aiSetupNote")}</p>
      )}

      <div className={`${cardCls} mb-3 space-y-2`}>
        <p className="flex items-center gap-2 font-semibold text-[var(--text)]"><Camera size={18} /> {t("billPhoto")}</p>
        <label className={`${ghostBtn} cursor-pointer`}>
          <Camera size={18} /> {analyze.isPending ? t("thinking") : t("billPhoto")}
          <input aria-label={t("billPhoto")} type="file" accept="image/jpeg,image/png" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) analyze.mutate(f); e.target.value = ""; }} />
        </label>
        <ErrorNote text={billError} />
        {billDraft && (
          <div className="space-y-2 rounded-2xl bg-[var(--surface-alt)] p-3">
            <p className="font-bold text-[var(--text)]">{t("confirmEntry")}: {billDraft.customerName || t("customer")} — {money(billDraft.total)}</p>
            {billDraft.items.map((i, idx) => <p key={idx} className="text-sm text-[var(--text)]">• {i.name}: {i.qty} × {money(i.rate)}</p>)}
            {billDraft.note && <p className="text-sm text-[var(--dim)]">{billDraft.note}</p>}
            <button type="button" disabled={saveBill.isPending || billDraft.items.length === 0} onClick={() => saveBill.mutate()} className={primaryBtn}>{saveBill.isPending ? t("saving") : t("createInvoice")}</button>
          </div>
        )}
      </div>

      <div className="flex-1 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-3xl px-4 py-3 text-[15px] leading-relaxed ${m.role === "user" ? "rounded-br-md bg-[var(--accent)] text-[var(--accent-ink)]" : "rounded-bl-md bg-[var(--surface)] text-[var(--text)] ring-1 ring-[var(--border)]"}`}>{m.text}</div>
          </div>
        ))}
        {ask.isPending && (
          <div className="flex justify-start"><div className="flex items-center gap-2 rounded-3xl rounded-bl-md bg-[var(--surface)] px-4 py-3 text-sm text-[var(--dim)] ring-1 ring-[var(--border)]"><Bot size={16} /> {t("thinking")}</div></div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {[t("sugg1"), t("sugg2"), t("sugg3"), t("sugg4")].map((s) => (
          <button key={s} type="button" onClick={() => send(s)} disabled={ask.isPending} className="rounded-full bg-[var(--surface)] px-3 py-2 text-sm font-medium text-[var(--accent)] ring-1 ring-[var(--border)] disabled:opacity-50">{s}</button>
        ))}
      </div>
      <form className="sticky bottom-24 mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input {...FIELDS.askAssistant.question} aria-label={t("questionField")} className={`${inputCls} shadow-sm`} value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("questionField")} />
        <button type="submit" aria-label={t("sendQ")} disabled={ask.isPending || !input.trim()} className="flex w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] disabled:opacity-50"><Send size={20} /></button>
      </form>
    </div>
  );
}

/* ------------------------------- Modules ------------------------------- */

function ModuleHeader({ title, onAdd }: { title: string; onAdd?: () => void }) {
  const { t } = useApp();
  return (
    <header className="flex items-end justify-between">
      <h1 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[var(--text)]">{title}</h1>
      {onAdd && <button type="button" onClick={onAdd} className="flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-2.5 font-semibold text-[var(--accent-ink)]"><Plus size={18} /> {t("newBtn")}</button>}
    </header>
  );
}

function StockBook({ token }: { token: string }) {
  const { t, money, shopId } = useApp();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<null | { id: number | null; name: string; qty: string; unit: Unit; costPrice: string; salePrice: string; lowStockAt: string; barcode: string; isFavorite: boolean }>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const q = useQuery({ queryKey: ["stock", token, shopId], queryFn: () => api.listStock({ token, shopId }) });
  const save = useMutation({
    mutationFn: () => api.saveStockItem({ token, id: editing?.id ?? null, shopId, name: editing?.name ?? "", qty: Number(editing?.qty) || 0, unit: editing?.unit ?? "qty", costPrice: Number(editing?.costPrice) || 0, salePrice: Number(editing?.salePrice) || 0, lowStockAt: Number(editing?.lowStockAt) || 0, barcode: editing?.barcode ?? "", isFavorite: editing?.isFavorite ?? false }),
    onSuccess: () => { void qc.invalidateQueries(); setEditing(null); },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const del = useMutation({ mutationFn: (id: number) => api.deleteStockItem({ token, id }), onSuccess: () => void qc.invalidateQueries(), onError: (e) => setError(errMsg(e, t("wrong"))) });
  const toggleFav = useMutation({ mutationFn: (v: { id: number; isFavorite: boolean }) => api.toggleStockFavorite({ token, id: v.id, isFavorite: v.isFavorite }), onSuccess: () => void qc.invalidateQueries(), onError: (e) => setError(errMsg(e, t("wrong"))) });
  const unitLabel = (u: string) => unitLabelOf(t, u);
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("stock")} onAdd={() => setEditing({ id: null, name: "", qty: "0", unit: "qty", costPrice: "", salePrice: "", lowStockAt: "5", barcode: "", isFavorite: false })} />
      <ErrorNote text={error} />
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.data && q.data.items.length === 0 && <p className={`${cardCls} text-center text-[var(--dim)]`}>{t("stockEmpty")}</p>}
      <div className="space-y-2">
        {(q.data?.items ?? []).map((i) => {
          const low = i.qty <= i.lowStockAt;
          return (
            <div key={i.id} className={`flex items-center gap-3 rounded-2xl p-3 ring-1 ${low ? "bg-[var(--red-bg)] ring-[var(--red)]" : "bg-[var(--surface)] ring-[var(--border)]"}`}>
              <button type="button" aria-label={`${t("favorite")} ${i.name}`} aria-pressed={i.isFavorite} disabled={toggleFav.isPending}
                onClick={() => toggleFav.mutate({ id: i.id, isFavorite: !i.isFavorite })}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-alt)]">
                <Star size={22} className={i.isFavorite ? "fill-[#f59e0b] text-[#f59e0b]" : "text-[var(--dim)]"} />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-[var(--text)]">{i.name} {low && <span className="rounded-full bg-[var(--red)] px-2 py-0.5 text-[11px] font-bold text-white">{t("lowStock")}</span>}</p>
                <p className="text-xs text-[var(--dim)]">{i.qty} {unitLabel(i.unit)} • {t("salePrice")} {money(i.salePrice)}{i.barcode ? ` • ${i.barcode}` : ""}</p>
              </div>
              <button type="button" onClick={() => setEditing({ id: i.id, name: i.name, qty: String(i.qty), unit: i.unit || "qty", costPrice: String(i.costPrice), salePrice: String(i.salePrice), lowStockAt: String(i.lowStockAt), barcode: i.barcode, isFavorite: i.isFavorite })} className="rounded-lg bg-[var(--surface-alt)] px-3 py-2 text-sm font-semibold text-[var(--accent)]">{t("save")}</button>
              <button type="button" aria-label={t("deleteBtn")} onClick={() => del.mutate(i.id)} className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--red)]"><Trash2 size={16} /></button>
            </div>
          );
        })}
      </div>
      {editing && (
        <Sheet title={t("addItemStock")} onClose={() => setEditing(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!editing.name.trim()) { setError(t("nameRequired")); return; } save.mutate(); }}>
            <Field label={t("name")}><input {...FIELDS.saveStockItem.name} aria-label={t("name")} className={inputCls} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required placeholder={t("name")} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("qty")}><input {...FIELDS.saveStockItem.qty} aria-label={t("qty")} className={inputCls} type="number" inputMode="decimal" value={editing.qty} onChange={(e) => setEditing({ ...editing, qty: e.target.value })} placeholder={t("qty")} /></Field>
              <div className="block"><span className={labelCls}>{t("unitWord")}</span><UnitPicker token={token} ariaLabel="Unit" value={editing.unit} onChange={(unit) => setEditing({ ...editing, unit })} /></div>
              <Field label={t("costPrice")}><input {...FIELDS.saveStockItem.costPrice} aria-label={t("costPrice")} className={inputCls} type="number" inputMode="decimal" value={editing.costPrice} onChange={(e) => setEditing({ ...editing, costPrice: e.target.value })} placeholder={t("costPrice")} /></Field>
              <Field label={t("salePrice")}><input {...FIELDS.saveStockItem.salePrice} aria-label={t("salePrice")} className={inputCls} type="number" inputMode="decimal" value={editing.salePrice} onChange={(e) => setEditing({ ...editing, salePrice: e.target.value })} placeholder={t("salePrice")} /></Field>
              <Field label={t("lowStock")}><input {...FIELDS.saveStockItem.lowStockAt} aria-label={t("lowStock")} className={inputCls} type="number" inputMode="decimal" value={editing.lowStockAt} onChange={(e) => setEditing({ ...editing, lowStockAt: e.target.value })} placeholder={t("lowStock")} /></Field>
              <Field label={t("code")}><input {...FIELDS.saveStockItem.barcode} aria-label={t("code")} className={inputCls} value={editing.barcode} onChange={(e) => setEditing({ ...editing, barcode: e.target.value })} placeholder={t("code")} /></Field>
            </div>
            <label className="flex cursor-pointer items-center gap-2 font-semibold text-[var(--text)]">
              <input aria-label={t("favorite")} type="checkbox" className="h-5 w-5 accent-[#f59e0b]" checked={editing.isFavorite} onChange={(e) => setEditing({ ...editing, isFavorite: e.target.checked })} />
              <Star size={18} className={editing.isFavorite ? "fill-[#f59e0b] text-[#f59e0b]" : "text-[var(--dim)]"} /> {t("favorite")}
            </label>
            <button type="button" onClick={() => setScanning(true)} className={ghostBtn + " w-full"}><Barcode size={18} /> {t("scanBarcode")}</button>
            <ErrorNote text={error} />
            <button type="submit" className={primaryBtn} disabled={save.isPending}>{save.isPending ? t("saving") : t("save")}</button>
          </form>
        </Sheet>
      )}
      {scanning && editing && (
        <BarcodeScanner token={token} onClose={() => setScanning(false)} onCode={(code) => { setScanning(false); setEditing({ ...editing, barcode: code }); }} />
      )}
    </div>
  );
}

function CashBook({ token, onExpenses }: { token: string; onExpenses?: () => void }) {
  const { t, money, sym, lang, shopId, showUndo } = useApp();
  const qc = useQueryClient();
  const [dir, setDir] = useState<"in" | "out" | null>(null);
  const [amount, setAmount] = useState(""); const [detail, setDetail] = useState(""); const [date, setDate] = useState(todayStr());
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["cash", token, shopId], queryFn: () => api.listCash({ token, shopId }) });
  const add = useMutation({ mutationFn: () => api.addCashEntry({ token, shopId, direction: dir ?? "in", amount: Number(amount), detail, date }), onSuccess: (r) => {
    void qc.invalidateQueries();
    showUndo(`${t("entrySaved")} — ${money(Number(amount))}${r.offlineQueued ? ` • ${t("queuedOffline")}` : ""}`, async () => {
      if (r.id < 0) { removeQueuedByTempId(r.id); void qc.invalidateQueries(); return; }
      await api.deleteCashEntry({ token, id: r.id }); void qc.invalidateQueries();
    });
    setDir(null); setAmount(""); setDetail("");
  }, onError: (e) => setError(errMsg(e, t("wrong"))) });
  const del = useMutation({ mutationFn: (id: number) => api.deleteCashEntry({ token, id }), onSuccess: () => void qc.invalidateQueries() });
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("cash")} />
      <div className="hero-band rounded-3xl p-5 text-[var(--accent-ink)] shadow-md">
        <p className="text-sm opacity-90">{t("cashInHand")}</p>
        <p className="font-display text-3xl font-extrabold tabular-nums">{money(q.data?.balance ?? 0)}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setDir("in")} className="flex items-center justify-center gap-1 rounded-xl bg-[var(--green-bg)] px-3 py-3 font-semibold text-[var(--accent)] ring-1 ring-[var(--accent)]"><ArrowDownLeft size={18} /> {t("cashIn")}</button>
        <button type="button" onClick={() => setDir("out")} className="flex items-center justify-center gap-1 rounded-xl bg-[var(--red-bg)] px-3 py-3 font-semibold text-[var(--red)] ring-1 ring-[var(--red)]"><ArrowUpRight size={18} /> {t("cashOut")}</button>
      </div>
      {onExpenses && (
        <button type="button" onClick={onExpenses} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--amber-bg)] px-3 py-3 font-semibold text-[var(--amber)] ring-1 ring-[var(--amber)]">
          <Wallet size={18} /> {t("dailyExpense")}
        </button>
      )}
      <ErrorNote text={error} />
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      <div className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
        {(q.data?.entries ?? []).map((e) => (
          <div key={e.id} className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0">
            <span className={`flex h-9 w-9 items-center justify-center rounded-full ${e.direction === "in" ? "bg-[var(--green-bg)] text-[var(--accent)]" : "bg-[var(--red-bg)] text-[var(--red)]"}`}>{e.direction === "in" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</span>
            <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[var(--text)]">{e.expenseTitle || e.detail || t(e.direction === "in" ? "cashIn" : "cashOut")}</span><span className="block text-xs text-[var(--dim)]">{e.expenseCategory ? `${t("dailyExpense")} • ${e.expenseCategory} • ` : ""}{fmtDate(e.date, lang)}{e.expenseTitle && e.detail ? ` • ${e.detail}` : ""}</span></span>
            <span className={`font-bold tabular-nums ${e.direction === "in" ? "text-[var(--accent)]" : "text-[var(--red)]"}`}>{e.direction === "in" ? "+" : "−"} {money(e.amount)}</span>
            <button type="button" aria-label={t("deleteBtn")} onClick={() => del.mutate(e.id)} className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--dim)]"><Trash2 size={16} /></button>
          </div>
        ))}
        {q.data && q.data.entries.length === 0 && <p className="p-4 text-center text-sm text-[var(--dim)]">{t("noEntries")}</p>}
      </div>
      {dir && (
        <Sheet title={t(dir === "in" ? "cashIn" : "cashOut")} onClose={() => setDir(null)}>
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            if (!(Number(amount) > 0)) { setError(t("amountRequired")); return; }
            add.mutate();
          }}>
            <Field label={`${t("amount")} (${sym})`}><div className="flex gap-2"><input {...FIELDS.addCashEntry.amount} aria-label={`${t("amount")} (${sym})`} className={inputCls} type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus placeholder={`${t("amount")} (${sym})`} /><CalcButton onUse={setAmount} /></div></Field>
            <Field label={t("detail")}><input {...FIELDS.addCashEntry.detail} aria-label={t("detail")} className={inputCls} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder={t("detail")} /></Field>
            <Field label={t("date")}><input {...FIELDS.addCashEntry.date} aria-label={t("date")} className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></Field>
            <ErrorNote text={error} />
            <button type="submit" className={primaryBtn} disabled={add.isPending}>{add.isPending ? t("saving") : t("saveEntry")}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}

/* Daily Expense: date-wise kharcha. An expense is a categorized
   Cash Out row in the Cash Book ledger (same entry, counted once),
   so cash-in-hand, dashboard and reports all agree. */
function DailyExpenses({ token }: { token: string }) {
  const { t, money, sym, lang, shopId } = useApp();
  const qc = useQueryClient();
  const [month, setMonth] = useState(todayStr().slice(0, 7));
  const [filterDate, setFilterDate] = useState(todayStr());
  const [view, setView] = useState<"date" | "month">("date");
  const [editing, setEditing] = useState<null | { id: number | null; amount: string; category: string; title: string; note: string; date: string }>(null);
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["expenses", token, shopId, month], queryFn: () => api.listExpenses({ token, shopId, month }) });
  const entries = q.data?.entries ?? [];
  const dayEntries = entries.filter((e) => e.date === filterDate);
  const dayTotal = dayEntries.reduce((s, e) => s + e.amount, 0);
  const categories = [...new Set(["Rent", "Electricity Bill", "Petrol", "Transport", "Food", "Salary", "Mobile Recharge", "Other", ...entries.map((e) => e.category)])];
  const save = useMutation({
    mutationFn: async () => {
      if (!editing) return { id: 0 };
      const payload = { amount: Number(editing.amount), category: editing.category.trim(), title: editing.title.trim(), note: editing.note.trim(), date: editing.date };
      return editing.id ? await api.updateExpense({ token, id: editing.id, ...payload }) : await api.addExpense({ token, shopId, ...payload });
    },
    onSuccess: () => { void qc.invalidateQueries(); setEditing(null); setError(null); },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const del = useMutation({ mutationFn: (id: number) => api.deleteExpense({ token, id }), onSuccess: () => void qc.invalidateQueries(), onError: (e) => setError(errMsg(e, t("wrong"))) });
  const expenseRow = (e: (typeof entries)[number]) => (
    <div key={e.id} className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--amber-bg)] text-[var(--amber)]"><Wallet size={16} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-[var(--text)]">{e.title}</span>
        <span className="block truncate text-xs text-[var(--dim)]">{e.category}{e.note ? ` • ${e.note}` : ""}</span>
      </span>
      <span className="shrink-0 font-bold tabular-nums text-[var(--red)]">− {money(e.amount)}</span>
      <button type="button" aria-label={`${t("editExpense")} ${e.title}`} onClick={() => setEditing({ id: e.id, amount: String(e.amount), category: e.category, title: e.title, note: e.note, date: e.date })} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--accent)]"><Pencil size={16} /></button>
      <button type="button" aria-label={`${t("deleteBtn")} ${e.title}`} onClick={() => del.mutate(e.id)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--dim)]"><Trash2 size={16} /></button>
    </div>
  );
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("dailyExpense")} onAdd={() => { setError(null); setEditing({ id: null, amount: "", category: "", title: "", note: "", date: filterDate }); }} />
      <p className="text-sm text-[var(--dim)]">{t("expenseCashNote")}</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl bg-[var(--amber-bg)] p-4 ring-1 ring-[var(--amber)]">
          <p className="text-xs font-medium text-[var(--amber)]">{t("dayExpenseTotal")}</p>
          <p className="text-xs text-[var(--amber)]">{fmtDate(filterDate, lang)}</p>
          <p className="font-display mt-0.5 text-2xl font-extrabold tabular-nums text-[var(--text)]">{money(dayTotal)}</p>
        </div>
        <div className={cardCls}>
          <p className="text-xs font-medium text-[var(--dim)]">{t("monthExpense")}</p>
          <p className="text-xs text-[var(--dim)]">{month}</p>
          <p className="font-display mt-0.5 text-2xl font-extrabold tabular-nums text-[var(--text)]">{money(q.data?.monthTotal ?? 0)}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("date")}>
          <input aria-label={t("date")} className={inputCls} type="date" value={filterDate}
            onChange={(e) => { const v = e.target.value; if (!v) return; setFilterDate(v); setMonth(v.slice(0, 7)); setView("date"); }} />
        </Field>
        <Field label={t("expenseMonth")}>
          <input aria-label={t("expenseMonth")} className={inputCls} type="month" value={month}
            onChange={(e) => { const v = e.target.value; if (!v) return; setMonth(v); setFilterDate(v === todayStr().slice(0, 7) ? todayStr() : `${v}-01`); setView("month"); }} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--surface-alt)] p-1">
        {([["date", t("date")], ["month", t("expenseMonth")]] as const).map(([v, label]) => (
          <button key={v} type="button" onClick={() => setView(v)}
            className={`rounded-xl px-2 py-2.5 text-sm font-semibold ${view === v ? "bg-[var(--surface)] text-[var(--text)] shadow-sm" : "text-[var(--dim)]"}`}>{label}</button>
        ))}
      </div>
      <ErrorNote text={error} />
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.error && <ErrorNote text={errMsg(q.error, t("wrong"))} />}
      {view === "date" ? (
        <div className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
          {dayEntries.map(expenseRow)}
          {q.data && dayEntries.length === 0 && <p className="p-4 text-center text-sm text-[var(--dim)]">{t("noExpense")}</p>}
        </div>
      ) : (
        <div className="space-y-3">
          {(q.data?.dailyTotals ?? []).map((day) => (
            <section key={day.date} aria-label={fmtDate(day.date, lang)} className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
              <button type="button" onClick={() => { setFilterDate(day.date); setView("date"); }}
                className="flex w-full items-center justify-between gap-3 bg-[var(--surface-alt)] px-4 py-2.5 text-start">
                <span className="font-display font-bold text-[var(--text)]">{fmtDate(day.date, lang)}</span>
                <span className="font-display font-extrabold tabular-nums text-[var(--red)]">{money(day.total)}</span>
              </button>
              {entries.filter((e) => e.date === day.date).map(expenseRow)}
            </section>
          ))}
          {q.data && entries.length === 0 && <p className={`${cardCls} text-center text-sm text-[var(--dim)]`}>{t("noEntries")}</p>}
        </div>
      )}
      {editing && (
        <Sheet title={editing.id ? t("editExpense") : t("addExpense")} onClose={() => setEditing(null)}>
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            if (!(Number(editing.amount) > 0)) { setError(t("amountRequired")); return; }
            if (!editing.category.trim() || !editing.title.trim()) { setError(t("nameRequired")); return; }
            if (!editing.date) { setError(t("date")); return; }
            setError(null);
            save.mutate();
          }}>
            <Field label={`${t("amount")} (${sym})`}><div className="flex gap-2"><input {...FIELDS.addExpense.amount} aria-label={`${t("amount")} (${sym})`} className={inputCls} type="number" inputMode="decimal" value={editing.amount} onChange={(e) => setEditing({ ...editing, amount: e.target.value })} required autoFocus placeholder={`${t("amount")} (${sym})`} /><CalcButton onUse={(v) => setEditing((cur) => (cur ? { ...cur, amount: v } : cur))} /></div></Field>
            <Field label={t("expenseCategory")}>
              <input {...FIELDS.addExpense.category} aria-label={t("expenseCategory")} className={inputCls} value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} required placeholder={t("expenseCategory")} list="expense-categories" />
              <datalist id="expense-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
            <Field label={t("expenseTitle")}><input {...FIELDS.addExpense.title} aria-label={t("expenseTitle")} className={inputCls} value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} required placeholder={t("expenseTitle")} /></Field>
            <Field label={t("expenseNote")}><input {...FIELDS.addExpense.note} aria-label={t("expenseNote")} className={inputCls} value={editing.note} onChange={(e) => setEditing({ ...editing, note: e.target.value })} placeholder={t("expenseNote")} /></Field>
            <Field label={t("date")}><input {...FIELDS.addExpense.date} aria-label={t("date")} className={inputCls} type="date" value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} required /></Field>
            <ErrorNote text={error} />
            <button type="submit" className={primaryBtn} disabled={save.isPending}>{save.isPending ? t("saving") : editing.id ? t("save") : t("addExpense")}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}

function downloadReportPdf(title: string, lines: string[], filename = "smartkhata-report.pdf") {
  const esc = (x: string) => x.replace(/[^\x20-\x7E]/g, "").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const wrapped: string[] = [];
  for (const line of lines) {
    const clean = line.replace(/[^\x20-\x7E]/g, "");
    if (clean.length <= 92) { wrapped.push(clean); continue; }
    let rest = clean;
    while (rest.length > 92) {
      const cut = rest.lastIndexOf(" ", 92);
      const at = cut > 40 ? cut : 92;
      wrapped.push(rest.slice(0, at));
      rest = rest.slice(at).trimStart();
    }
    if (rest) wrapped.push(rest);
  }
  const perPage = 34;
  const pages: string[][] = [];
  for (let i = 0; i < Math.max(1, wrapped.length); i += perPage) pages.push(wrapped.slice(i, i + perPage));
  const fontId = 3 + pages.length * 2;
  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + i * 2} 0 R`).join(" ")}] /Count ${pages.length} >>`,
  ];
  pages.forEach((pageLines, i) => {
    const content = [
      "BT /F1 16 Tf 50 800 Td", `(${esc(title)}) Tj`, "/F1 11 Tf",
      ...pageLines.map((l) => `0 -21 Td (${esc(l)}) Tj`), "ET",
    ].join("\n");
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${4 + i * 2} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`);
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  });
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((obj, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => { pdf += `${String(o).padStart(10, "0")} 00000 n \n`; });
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  downloadBlob(new Blob([pdf], { type: "application/pdf" }), filename);
}

function Reports({ token, account }: { token: string; account: Account }) {
  const { t, money, lang, shopId } = useApp();
  const q = useQuery({ queryKey: ["report", token, shopId], queryFn: () => api.getReport({ token, today: todayStr(), shopId }) });
  const d = q.data;
  const rows: [string, number][] = d ? [
    [t("todaySale"), d.todaySale], [t("monthSale"), d.monthSale], [t("paid"), d.monthReceived],
    [t("invoiceDue"), d.monthDue], [t("profit"), d.monthProfit], [t("cashIn"), d.cashIn],
    [t("cashOut"), d.cashOut], [t("todayExpense"), d.todayExpense], [t("monthExpense"), d.monthExpense],
    [t("cashInHand"), d.cashBalance], [t("toReceive"), d.lena], [t("toPay"), d.dena],
  ] : [];
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("reports")} />
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.error && <ErrorNote text={errMsg(q.error, t("wrong"))} />}
      {d && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {rows.map(([label, value]) => (
              <div key={label} className={cardCls}>
                <p className="text-xs text-[var(--dim)]">{label}</p>
                <p className="font-display mt-0.5 text-lg font-extrabold tabular-nums text-[var(--text)]">{money(value)}</p>
              </div>
            ))}
          </div>
          <p className="text-sm text-[var(--dim)]">{t("expenseCashNote")}</p>
          <div className={cardCls}>
            <h2 className="font-display mb-2 font-bold text-[var(--text)]">{t("monthSale")} • {d.invoiceCount} {t("invoice")} • {t("dailyExpense")}</h2>
            {d.daily.length === 0 && <p className="text-sm text-[var(--dim)]">{t("noInvoiceYet")}</p>}
            {d.daily.map((x) => {
              const max = Math.max(...d.daily.map((y) => Math.max(y.sale, y.expense)), 1);
              return (
                <div key={x.date} className="mb-2">
                  <div className="flex flex-wrap justify-between gap-x-3 text-sm">
                    <span className="text-[var(--dim)]">{fmtDate(x.date, lang)}</span>
                    <span className="font-semibold tabular-nums text-[var(--text)]">{t("sales")} {money(x.sale)}</span>
                    <span className="font-semibold tabular-nums text-[var(--red)]">{t("dailyExpense")} {money(x.expense)}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-[var(--surface-alt)]"><div className="h-2 rounded-full bg-[var(--accent)]" style={{ width: `${Math.max(4, (x.sale / max) * 100)}%` }} /></div>
                  <div className="mt-1 h-2 rounded-full bg-[var(--surface-alt)]"><div className="h-2 rounded-full bg-[var(--red)]" style={{ width: `${Math.max(4, (x.expense / max) * 100)}%` }} /></div>
                </div>
              );
            })}
          </div>
          <button type="button" className={primaryBtn} onClick={() => downloadReportPdf(`${account.shopName} - SmartKhata Report ${todayStr()}`, [
            ...rows.map(([label, value]) => `${label}: ${money(value)}`),
            `Invoices this month: ${d.invoiceCount}`,
            ...d.daily.map((x) => `${x.date}: Sale ${money(x.sale)} - Expense ${money(x.expense)}`),
          ])}><FileText size={18} /> {t("downloadPdf")}</button>
        </>
      )}
    </div>
  );
}

function StaffBook({ token }: { token: string }) {
  const { t, money, sym, shopId, country } = useApp();
  const qc = useQueryClient();
  const month = todayStr().slice(0, 7);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", role: "", salary: "" });
  const [recordFor, setRecordFor] = useState<{ id: number; name: string; type: "advance" | "salary" } | null>(null);
  const [recAmount, setRecAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["staff", token, shopId, month], queryFn: () => api.listStaff({ token, shopId, month }) });
  const add = useMutation({ mutationFn: () => api.addStaff({ token, shopId, name: form.name, phone: form.phone, role: form.role, salary: Number(form.salary) || 0 }), onSuccess: () => { void qc.invalidateQueries(); setAdding(false); setForm({ name: "", phone: "", role: "", salary: "" }); }, onError: (e) => setError(errMsg(e, t("wrong"))) });
  const record = useMutation({ mutationFn: (v: { staffId: number; type: "attendance" | "advance" | "salary"; status?: string; amount?: number }) => api.addStaffRecord({ token, staffId: v.staffId, type: v.type, status: v.status ?? "", amount: v.amount ?? 0, note: "", date: todayStr() }), onSuccess: () => { void qc.invalidateQueries(); setRecordFor(null); setRecAmount(""); }, onError: (e) => setError(errMsg(e, t("wrong"))) });
  const del = useMutation({ mutationFn: (id: number) => api.deleteStaff({ token, id }), onSuccess: () => void qc.invalidateQueries() });
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("staff")} onAdd={() => setAdding(true)} />
      <ErrorNote text={error} />
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.data && q.data.staff.length === 0 && <p className={`${cardCls} text-center text-[var(--dim)]`}>{t("staffEmpty")}</p>}
      <div className="space-y-3">
        {(q.data?.staff ?? []).map((s) => (
          <div key={s.id} className={cardCls}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold text-[var(--text)]">{s.name}</p>
                <p className="text-xs text-[var(--dim)]">{s.role}{s.phone ? ` • ${s.phone}` : ""} • {t("salary")} {money(s.salary)}</p>
                <p className="mt-1 text-sm text-[var(--text)]">{t("present")}: {s.presentDays} • {t("absent")}: {s.absentDays} • {t("advance")}: {money(s.advanceTotal)} • {t("paid")}: {money(s.salaryPaid)}</p>
              </div>
              <button type="button" aria-label={t("deleteBtn")} onClick={() => del.mutate(s.id)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--red)]"><Trash2 size={16} /></button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => record.mutate({ staffId: s.id, type: "attendance", status: "present" })} className="rounded-lg bg-[var(--green-bg)] px-3 py-2 text-sm font-semibold text-[var(--accent)]">{t("attendance")}: {t("present")}</button>
              <button type="button" onClick={() => record.mutate({ staffId: s.id, type: "attendance", status: "absent" })} className="rounded-lg bg-[var(--red-bg)] px-3 py-2 text-sm font-semibold text-[var(--red)]">{t("absent")}</button>
              <button type="button" onClick={() => setRecordFor({ id: s.id, name: s.name, type: "advance" })} className="rounded-lg bg-[var(--amber-bg)] px-3 py-2 text-sm font-semibold text-[var(--amber)]">{t("advance")}</button>
              <button type="button" onClick={() => setRecordFor({ id: s.id, name: s.name, type: "salary" })} className="rounded-lg bg-[var(--surface-alt)] px-3 py-2 text-sm font-semibold text-[var(--accent)]">{t("salary")}</button>
            </div>
          </div>
        ))}
      </div>
      {adding && (
        <Sheet title={t("staff")} onClose={() => setAdding(false)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!form.name.trim()) { setError(t("nameRequired")); return; } add.mutate(); }}>
            <Field label={t("name")}><input {...FIELDS.addStaff.name} aria-label={t("name")} className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder={t("name")} /></Field>
            <Field label={t("mobile")}><PhoneInput value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} defaultCountry={country} ariaLabel={t("mobile")} field={FIELDS.addStaff.phone} /></Field>
            <Field label={t("role")}><input {...FIELDS.addStaff.role} aria-label={t("role")} className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder={t("role")} /></Field>
            <Field label={t("salary")}><input {...FIELDS.addStaff.salary} aria-label={t("salary")} className={inputCls} type="number" inputMode="decimal" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} placeholder={t("salary")} /></Field>
            <ErrorNote text={error} />
            <button type="submit" className={primaryBtn} disabled={add.isPending}>{add.isPending ? t("saving") : t("add")}</button>
          </form>
        </Sheet>
      )}
      {recordFor && (
        <Sheet title={`${recordFor.name} — ${t(recordFor.type)}`} onClose={() => setRecordFor(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!(Number(recAmount) > 0)) { setError(t("amountRequired")); return; } record.mutate({ staffId: recordFor.id, type: recordFor.type, amount: Number(recAmount) }); }}>
            <Field label={`${t("amount")} (${sym})`}><input {...FIELDS.addStaffRecord.amount} aria-label={`${t("amount")} (${sym})`} className={inputCls} type="number" inputMode="decimal" value={recAmount} onChange={(e) => setRecAmount(e.target.value)} required autoFocus placeholder={`${t("amount")} (${sym})`} /></Field>
            <ErrorNote text={error} />
            <button type="submit" className={primaryBtn} disabled={record.isPending}>{record.isPending ? t("saving") : t("save")}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}

function Dues({ token, account, goParty }: { token: string; account: Account; goParty: (id: number) => void }) {
  const { t, money, lang, shopId } = useApp();
  const pdfShare = usePdfShare();
  // Fresh cache namespace per visit so a reminder PDF is never stale.
  const duesNonce = useRef(`${Date.now()}-${Math.random()}`);
  const q = useQuery({ queryKey: ["dues", token, shopId], queryFn: () => api.listDues({ token, today: todayStr(), shopId }) });
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("dues")} />
      <PdfShareNote note={pdfShare.note} />
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.data && q.data.dues.length === 0 && <p className={`${cardCls} text-center text-[var(--dim)]`}>{t("duesEmpty")}</p>}
      <div className="space-y-2">
        {(q.data?.dues ?? []).map((d) => (
          <div key={d.entryId} className={`rounded-2xl p-3 ring-1 ${d.overdue ? "bg-[var(--red-bg)] ring-[var(--red)]" : "bg-[var(--surface)] ring-[var(--border)]"}`}>
            <div className="flex items-start justify-between gap-3">
              <button type="button" onClick={() => goParty(d.partyId)} className="min-w-0 text-start">
                <p className="truncate font-semibold text-[var(--text)]">{d.partyName} {d.overdue && <span className="rounded-full bg-[var(--red)] px-2 py-0.5 text-[11px] font-bold text-white">{t("overdue")}</span>}</p>
                <p className="text-xs text-[var(--dim)]">{d.detail} • {t("dueDate")}: {fmtDate(d.dueDate, lang)}</p>
              </button>
              <p className="font-display font-extrabold tabular-nums text-[var(--amber)]">{money(d.amount)}</p>
            </div>
            <button type="button" disabled={pdfShare.busy}
              onClick={() => pdfShare.share({
                cacheKey: `dues:${duesNonce.current}:${d.entryId}`,
                makePdf: async () => {
                  const r = await api.getParty({ token, partyId: d.partyId });
                  return khataPdfBlob(account, r.party, r.entries, "all", t, money, lang);
                },
                filename: `smartkhata-khata-${pdfSlug(d.partyName)}.pdf`,
                makePhoto: async () => {
                  const r = await api.getParty({ token, partyId: d.partyId });
                  return khataPhotoBlob(account, r.party, r.entries, "all", t, money, lang);
                },
                photoFilename: `smartkhata-khata-${pdfSlug(d.partyName)}.png`,
                phone: d.phone, dial: countryOf(account.country).dial,
              })}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#1faa55] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              <MessageCircle size={15} /> {pdfShare.busy ? t("pdfPreparing") : t("waReminder")}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function PaymentRequests({ token, account }: { token: string; account: Account }) {
  const { t, money, sym, lang, shopId } = useApp();
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ customerName: "", customerPhone: "", amount: "", method: account.country === "PK" ? "Easypaisa" : "IBAN", note: "", partyId: "" });
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["paymentRequests", token, shopId], queryFn: () => api.listPaymentRequests({ token, shopId }) });
  const partiesQ = useQuery({ queryKey: ["parties", token, shopId], queryFn: () => api.listParties({ token, shopId }) });
  const create = useMutation({ mutationFn: () => api.createPaymentRequest({ token, shopId, partyId: form.partyId ? Number(form.partyId) : 0, customerName: form.customerName, customerPhone: form.customerPhone, amount: Number(form.amount), method: form.method, note: form.note, date: todayStr() }), onSuccess: () => { void qc.invalidateQueries(); setAdding(false); }, onError: (e) => setError(errMsg(e, t("wrong"))) });
  const received = useMutation({ mutationFn: (id: number) => api.markPaymentReceived({ token, id, date: todayStr() }), onSuccess: () => void qc.invalidateQueries(), onError: (e) => setError(errMsg(e, t("wrong"))) });
  const del = useMutation({ mutationFn: (id: number) => api.deletePaymentRequest({ token, id }), onSuccess: () => void qc.invalidateQueries() });
  const bankLine = [account.bankName, account.accountTitle, account.iban].filter(Boolean).join(" • ");
  const methodDetail = (method: string) => method === "Easypaisa" ? account.easypaisa
    : method === "JazzCash" ? account.jazzcash
    : method === "IBAN" ? (bankLine || account.bankDetails)
    : (account.bankDetails || bankLine);
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("paymentRequests")} onAdd={() => setAdding(true)} />
      <ErrorNote text={error} />
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.data && q.data.requests.length === 0 && <p className={`${cardCls} text-center text-[var(--dim)]`}>{t("requestsEmpty")}</p>}
      <div className="space-y-3">
        {(q.data?.requests ?? []).map((r) => {
          const text = [`${account.shopName} — ${t("requestPayment")}`, `${t("customer")}: ${r.customerName}`, `${t("amount")}: ${money(r.amount)}`, `${r.method}${methodDetail(r.method) ? `: ${methodDetail(r.method)}` : ""}`, r.note].filter(Boolean).join("\n");
          return (
            <div key={r.id} className={cardCls}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-[var(--text)]">{r.customerName}</p>
                  <p className="text-xs text-[var(--dim)]">{r.method} • {fmtDate(r.date, lang)} • {r.status === "received" ? t("paid") : t("due")}</p>
                  {r.note && <p className="text-sm text-[var(--dim)]">{r.note}</p>}
                </div>
                <p className="font-display text-lg font-extrabold tabular-nums text-[var(--text)]">{money(r.amount)}</p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={waLink(r.customerPhone, text, countryOf(account.country).dial)} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-lg bg-[#1faa55] px-3 py-2 text-sm font-semibold text-white"><MessageCircle size={15} /> {t("sendWa")}</a>
                {r.status === "pending" && <button type="button" disabled={received.isPending} onClick={() => received.mutate(r.id)} className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-[var(--accent-ink)] disabled:opacity-50">{t("markReceived")}</button>}
                <button type="button" aria-label={t("deleteBtn")} onClick={() => del.mutate(r.id)} className="flex items-center gap-1 rounded-lg bg-[var(--red-bg)] px-3 py-2 text-sm font-semibold text-[var(--red)]"><Trash2 size={15} /> {t("deleteBtn")}</button>
              </div>
            </div>
          );
        })}
      </div>
      {adding && (
        <Sheet title={t("requestPayment")} onClose={() => setAdding(false)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!form.customerName.trim() || !(Number(form.amount) > 0)) { setError(t("amountRequired")); return; } create.mutate(); }}>
            <Field label={t("customerName")}><input {...FIELDS.createPaymentRequest.customerName} aria-label={t("customerName")} className={inputCls} value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required placeholder={t("customerName")} /></Field>
            <Field label={t("customerMobile")}><PhoneInput value={form.customerPhone} onChange={(v) => setForm({ ...form, customerPhone: v })} defaultCountry={account.country} ariaLabel={t("customerMobile")} field={FIELDS.createPaymentRequest.customerPhone} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={`${t("amount")} (${sym})`}><input {...FIELDS.createPaymentRequest.amount} aria-label={`${t("amount")} (${sym})`} className={inputCls} type="number" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required placeholder={`${t("amount")} (${sym})`} /></Field>
              <Field label={t("paymentDetails")}><select {...FIELDS.createPaymentRequest.method} aria-label={t("paymentDetails")} className={inputCls} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}><option>Easypaisa</option><option>JazzCash</option><option>Bank</option><option>IBAN</option></select></Field>
            </div>
            {(partiesQ.data?.parties.length ?? 0) > 0 && (
              <Field label={t("khata")}><select aria-label={t("khata")} className={inputCls} value={form.partyId} onChange={(e) => setForm({ ...form, partyId: e.target.value })}><option value="">—</option>{(partiesQ.data?.parties ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            )}
            <Field label={t("noteOpt")}><input {...FIELDS.createPaymentRequest.note} aria-label={t("noteOpt")} className={inputCls} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder={t("noteOpt")} /></Field>
            <ErrorNote text={error} />
            <button type="submit" className={primaryBtn} disabled={create.isPending}>{create.isPending ? t("saving") : t("requestPayment")}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}

/* --------------------- Shops / Staff access --------------------- */

function Shops({ token }: { token: string }) {
  const { t, shopId, setShopId } = useApp();
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState(""); const [city, setCity] = useState("");
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["shops", token], queryFn: () => api.listShops({ token }) });
  const add = useMutation({ mutationFn: () => api.addShop({ token, name, city }), onSuccess: (r) => { void qc.invalidateQueries(); setAdding(false); setShopId(r.id); }, onError: (e) => setError(errMsg(e, t("wrong"))) });
  const del = useMutation({ mutationFn: (id: number) => api.deleteShop({ token, shopId: id }), onSuccess: () => { void qc.invalidateQueries(); setShopId(0); } });
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("shops")} onAdd={() => setAdding(true)} />
      <ErrorNote text={error} />
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      <div className="space-y-2">
        {(q.data?.shops ?? []).map((s) => (
          <div key={s.id} className={`flex items-center gap-3 rounded-2xl p-3 ring-1 ${shopId === s.id ? "bg-[var(--green-bg)] ring-[var(--accent)]" : "bg-[var(--surface)] ring-[var(--border)]"}`}>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--surface-alt)] text-[var(--accent)]"><Store size={20} /></span>
            <div className="min-w-0 flex-1"><p className="truncate font-semibold text-[var(--text)]">{s.name}</p><p className="text-xs text-[var(--dim)]">{s.city}</p></div>
            {shopId === s.id ? <Check size={20} className="text-[var(--accent)]" /> : (
              <button type="button" onClick={() => setShopId(s.id)} className="rounded-lg bg-[var(--surface-alt)] px-3 py-2 text-sm font-semibold text-[var(--accent)]">{t("switchShop")}</button>
            )}
            {s.id > 0 && <button type="button" aria-label={t("deleteBtn")} onClick={() => del.mutate(s.id)} className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--red)]"><Trash2 size={16} /></button>}
          </div>
        ))}
      </div>
      {adding && (
        <Sheet title={t("addShop")} onClose={() => setAdding(false)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) { setError(t("nameRequired")); return; } add.mutate(); }}>
            <Field label={t("shopName")}><input {...FIELDS.addShop.name} aria-label={t("shopName")} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required placeholder={t("shopName")} /></Field>
            <Field label={t("city")}><input {...FIELDS.addShop.city} aria-label={t("city")} className={inputCls} value={city} onChange={(e) => setCity(e.target.value)} placeholder={t("city")} /></Field>
            <ErrorNote text={error} />
            <button type="submit" className={primaryBtn} disabled={add.isPending}>{add.isPending ? t("saving") : t("add")}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}

const PERM_KEYS = [
  { key: "invoices", labelKey: "invoices" as TKey },
  { key: "khata", labelKey: "khata" as TKey },
  { key: "stock", labelKey: "stock" as TKey },
  { key: "cash", labelKey: "cash" as TKey },
  { key: "reports", labelKey: "reports" as TKey },
  { key: "balances", labelKey: "balanceWord" as TKey },
];

function StaffAccess({ token, nav, staff, setStaff }: { token: string; nav: Nav; staff: StaffMode; setStaff: (s: StaffMode) => void }) {
  const { t } = useApp();
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState(""); const [pin, setPin] = useState("");
  const [perms, setPerms] = useState<Record<string, boolean>>({ invoices: true, khata: true, stock: false, cash: false, reports: false, balances: false });
  const [enterPin, setEnterPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["staffAccess", token], queryFn: () => api.listStaffAccess({ token }) });
  const create = useMutation({ mutationFn: () => api.createStaffAccess({ token, name, pin, permissions: perms }), onSuccess: () => { void qc.invalidateQueries(); setAdding(false); setName(""); setPin(""); }, onError: (e) => setError(errMsg(e, t("wrong"))) });
  const del = useMutation({ mutationFn: (id: number) => api.deleteStaffAccess({ token, id }), onSuccess: () => void qc.invalidateQueries() });
  const verify = useMutation({
    mutationFn: () => api.verifyStaffPin({ token, pin: enterPin }),
    onSuccess: (r) => { if (r.ok) { setStaff({ name: r.name, permissions: r.permissions }); setEnterPin(""); nav("home"); } else setError(t("wrong")); },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("staffAccess")} onAdd={() => setAdding(true)} />
      <ErrorNote text={error} />
      {staff ? (
        <div className="gold-card rounded-3xl p-4">
          <p className="flex items-center gap-2 font-bold text-[var(--text)]"><ShieldCheck size={18} /> {staff.name}</p>
          <button type="button" onClick={() => setStaff(null)} className="mt-3 rounded-lg bg-[var(--surface)] px-3 py-2 text-sm font-semibold text-[var(--red)] ring-1 ring-[var(--border)]">{t("logout")}</button>
        </div>
      ) : (
        <div className={`${cardCls} space-y-3`}>
          <p className="font-semibold text-[var(--text)]">{t("staffPin")}</p>
          <div className="flex gap-2">
            <PasswordInput {...FIELDS.verifyStaffPin.pin} aria-label={t("staffPin")} className={inputCls} inputMode="numeric" value={enterPin} onChange={(e) => setEnterPin(e.target.value)} placeholder={t("staffPin")} />
            <button type="button" disabled={verify.isPending || enterPin.length < 4} onClick={() => verify.mutate()} className="shrink-0 rounded-xl bg-[var(--accent)] px-4 font-semibold text-[var(--accent-ink)] disabled:opacity-50">{t("loginBtn")}</button>
          </div>
        </div>
      )}
      <div className="space-y-2">
        {(q.data?.staff ?? []).map((s) => (
          <div key={s.id} className="flex items-center gap-3 rounded-2xl bg-[var(--surface)] p-3 ring-1 ring-[var(--border)]">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--surface-alt)] text-[var(--accent)]"><ShieldCheck size={20} /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-[var(--text)]">{s.name}</p>
              <p className="text-xs text-[var(--dim)]">{PERM_KEYS.filter((p) => s.permissions[p.key]).map((p) => t(p.labelKey)).join(", ") || "—"}</p>
            </div>
            <button type="button" aria-label={t("deleteBtn")} onClick={() => del.mutate(s.id)} className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--red)]"><Trash2 size={16} /></button>
          </div>
        ))}
      </div>
      {adding && (
        <Sheet title={t("staffAccess")} onClose={() => setAdding(false)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!name.trim() || pin.length < 4) { setError(t("nameRequired")); return; } create.mutate(); }}>
            <Field label={t("name")}><input {...FIELDS.createStaffAccess.name} aria-label={t("name")} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required placeholder={t("name")} /></Field>
            <Field label={t("staffPin")}><PasswordInput {...FIELDS.createStaffAccess.pin} aria-label={t("staffPin")} className={inputCls} inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} placeholder={t("staffPin")} required /></Field>
            <div>
              <p className="mb-2 text-sm font-semibold text-[var(--text)]">{t("permissions")}</p>
              <div className="grid grid-cols-2 gap-2">
                {PERM_KEYS.map((p) => (
                  <label key={p.key} className="flex items-center gap-2 rounded-xl bg-[var(--surface)] px-3 py-2.5 ring-1 ring-[var(--border)]">
                    <input type="checkbox" aria-label={t(p.labelKey)} checked={Boolean(perms[p.key])} onChange={(e) => setPerms({ ...perms, [p.key]: e.target.checked })} className="h-5 w-5 accent-[var(--accent)]" />
                    <span className="text-sm font-medium text-[var(--text)]">{t(p.labelKey)}</span>
                  </label>
                ))}
              </div>
            </div>
            <ErrorNote text={error} />
            <button type="submit" className={primaryBtn} disabled={create.isPending}>{create.isPending ? t("saving") : t("add")}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}

/* ---------------- QR / Financing / More-grid screens ---------------- */

function hasPaymentDetails(account: Account): boolean {
  return Boolean(account.easypaisa || account.jazzcash || account.iban || account.bankDetails);
}
function paymentText(account: Account, t: AppCtx["t"], money: (n: number) => string, amount?: number): string {
  const lines = [t("qrPayMsg", { shop: account.shopName })];
  if (amount && amount > 0) lines.push(`${t("amount")}: ${money(amount)}`);
  lines.push(...paymentLines(account, t));
  if (account.accountTitle && !account.iban) lines.push(`${t("accountTitle")}: ${account.accountTitle}`);
  return lines.join("\n");
}
function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
async function sharePng(dataUrl: string, filename: string, text: string) {
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], filename, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return;
    }
  } catch { /* fall through to download */ }
  downloadDataUrl(dataUrl, filename);
}
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image"));
    img.src = src;
  });
}

function QrScreen({ account, nav }: { account: Account; nav: Nav }) {
  const { t, money, sym } = useApp();
  const [amount, setAmount] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const amountNum = Number(amount) || 0;
  const payload = paymentText(account, t, money, amountNum > 0 ? amountNum : undefined);
  useEffect(() => {
    let alive = true;
    if (!hasPaymentDetails(account)) { setQrUrl(""); return; }
    QRCode.toDataURL(payload, { width: 720, margin: 2, errorCorrectionLevel: "M", color: { dark: "#064e2a", light: "#ffffff" } })
      .then((url) => { if (alive) setQrUrl(url); })
      .catch(() => { if (alive) setQrUrl(""); });
    return () => { alive = false; };
  }, [payload, account]);
  const composeCard = async (): Promise<string> => {
    const canvas = document.createElement("canvas");
    canvas.width = 900; canvas.height = 1180;
    const g = canvas.getContext("2d");
    if (!g) return qrUrl;
    const grad = g.createLinearGradient(0, 0, 900, 1180);
    grad.addColorStop(0, "#0e7a43"); grad.addColorStop(0.55, "#0b6b3a"); grad.addColorStop(1, "#064e2a");
    g.fillStyle = grad; g.fillRect(0, 0, 900, 1180);
    g.fillStyle = "#f2b33d"; g.fillRect(0, 0, 900, 14);
    g.textAlign = "center"; g.fillStyle = "#ffffff";
    g.font = "800 54px system-ui, sans-serif";
    g.fillText(account.shopName.slice(0, 34), 450, 110);
    g.font = "600 34px system-ui, sans-serif"; g.fillStyle = "#fcd34d";
    g.fillText(t("qrCardText"), 450, 165);
    if (qrUrl) {
      const img = await loadImage(qrUrl);
      g.fillStyle = "#ffffff";
      g.beginPath(); g.roundRect(150, 210, 600, 600, 36); g.fill();
      g.drawImage(img, 175, 235, 550, 550);
    }
    g.fillStyle = "#ffffff"; g.font = "700 38px system-ui, sans-serif";
    let y = 890;
    if (amountNum > 0) { g.fillText(`${t("amount")}: ${money(amountNum)}`, 450, y); y += 56; }
    g.font = "500 32px system-ui, sans-serif";
    for (const line of paymentLines(account, t).slice(0, 4)) { g.fillText(line.slice(0, 44), 450, y); y += 48; }
    g.font = "700 30px system-ui, sans-serif"; g.fillStyle = "#fcd34d";
    g.fillText("SmartKhata", 450, 1135);
    return canvas.toDataURL("image/png");
  };
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("qrTitle")} />
      {!hasPaymentDetails(account) ? (
        <section className={`${cardCls} space-y-3 text-center`}>
          <QrCode size={44} className="mx-auto text-[var(--accent)]" />
          <p className="text-[var(--text)]">{t("addPaymentDetailsFirst")}</p>
          <button type="button" onClick={() => nav("profile")} className={primaryBtn}>{t("addInProfile")}</button>
        </section>
      ) : (
        <>
          <section className="brand-band relative overflow-hidden rounded-[2rem] p-5 text-center shadow-lg">
            <p className="font-display text-xl font-extrabold">{account.shopName}</p>
            <p className="text-sm text-white/85">{t("qrCardText")}</p>
            <div className="mx-auto mt-4 w-fit rounded-3xl bg-white p-3">
              {qrUrl
                ? <img src={qrUrl} alt={`${t("qrTitle")} — ${account.shopName}`} className="h-60 w-60" />
                : <div className="flex h-60 w-60 items-center justify-center text-[var(--dim)]">{t("loading")}</div>}
            </div>
            {amountNum > 0 && <p className="font-display mt-3 text-2xl font-extrabold tabular-nums">{money(amountNum)}</p>}
            <div className="mt-3 space-y-0.5 text-sm text-white/90">
              {paymentLines(account, t).map((line) => <p key={line} dir="auto">{line}</p>)}
            </div>
          </section>
          <Field label={`${t("qrAmountOpt")} (${sym})`}>
            <input aria-label={t("qrAmountOpt")} className={inputCls} type="number" inputMode="decimal" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`${t("qrAmountOpt")} (${sym})`} />
          </Field>
          <p className="text-sm text-[var(--dim)]">{t("qrScanNote")}</p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" disabled={!qrUrl} onClick={() => { void composeCard().then((url) => downloadDataUrl(url, "smartkhata-qr.png")); }} className={ghostBtn}>
              <Download size={18} /> {t("downloadQr")}
            </button>
            <button type="button" disabled={!qrUrl} onClick={() => { void composeCard().then((url) => sharePng(url, "smartkhata-qr.png", payload)); }} className={ghostBtn}>
              <Share2 size={18} /> {t("shareQr")}
            </button>
          </div>
          <a href={waLink("", payload)} target="_blank" rel="noreferrer" className={primaryBtn}>
            <MessageCircle size={18} /> {t("shareWhatsApp")}
          </a>
        </>
      )}
    </div>
  );
}

function FinanceScreen({ token, account, kind }: { token: string; account: Account; kind: "stock" | "utility" }) {
  const { t, money, sym, lang } = useApp();
  const qc = useQueryClient();
  const [form, setForm] = useState({ businessName: account.shopName, amount: "", purpose: "", billType: "" });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const appsQ = useQuery({ queryKey: ["financeApps", token], queryFn: () => api.listFinanceApplications({ token }) });
  const apply = useMutation({
    mutationFn: () => api.applyFinance({
      token, kind, businessName: form.businessName.trim(),
      amount: Number(form.amount) || 0,
      purpose: kind === "stock" ? form.purpose.trim() : "",
      billType: kind === "utility" ? form.billType.trim() : "",
    }),
    onSuccess: () => { setSaved(true); setError(null); void qc.invalidateQueries({ queryKey: ["financeApps"] }); },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const mine = (appsQ.data?.applications ?? []).filter((a) => a.kind === kind);
  const submit = () => {
    if (!form.businessName.trim()) { setError(t("nameRequired")); return; }
    if (!(Number(form.amount) > 0)) { setError(t("amountRequired")); return; }
    setSaved(false);
    apply.mutate();
  };
  return (
    <div className="space-y-4">
      <ModuleHeader title={t(kind === "stock" ? "stockFinance" : "utilityFinance")} />
      <section className={`${cardCls} space-y-3`}>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--green-bg)] text-[var(--accent)]">
          {kind === "stock" ? <HandCoins size={26} /> : <Zap size={26} />}
        </span>
        <p className="text-[var(--text)]">{t(kind === "stock" ? "stockFinanceHow" : "utilityFinanceHow")}</p>
        <p className="rounded-xl bg-[var(--amber-bg)] px-3 py-2 text-sm font-medium text-[var(--amber)]">{t("financePartnerNote")}</p>
      </section>
      <form className={`${cardCls} space-y-3`} onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field label={t("shopName")}>
          <input {...FIELDS.applyFinance.businessName} aria-label={t("shopName")} className={inputCls} value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} required placeholder={t("shopName")} />
        </Field>
        <Field label={`${t("amountNeeded")} (${sym})`}>
          <input {...FIELDS.applyFinance.amount} aria-label={t("amountNeeded")} className={inputCls} type="number" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder={`${t("amountNeeded")} (${sym})`} required />
        </Field>
        {kind === "stock" ? (
          <Field label={t("purpose")}>
            <input {...FIELDS.applyFinance.purpose} aria-label={t("purpose")} className={inputCls} value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} placeholder={t("purpose")} />
          </Field>
        ) : (
          <Field label={t("billType")}>
            <input {...FIELDS.applyFinance.billType} aria-label={t("billType")} className={inputCls} value={form.billType} onChange={(e) => setForm({ ...form, billType: e.target.value })} placeholder={t("billType")} />
          </Field>
        )}
        <ErrorNote text={error} />
        {saved && <p className="flex items-center gap-2 rounded-xl bg-[var(--green-bg)] px-3 py-2 font-semibold text-[var(--accent)]"><Check size={18} /> {t("applicationSaved")} — {t("appliedStatus")}</p>}
        <button type="submit" disabled={apply.isPending} className={primaryBtn}>
          {apply.isPending ? t("saving") : t("applyNow")}
        </button>
      </form>
      {mine.length > 0 && (
        <section aria-label={t("myApplications")} className="space-y-2">
          <h2 className="font-display font-bold text-[var(--text)]">{t("myApplications")}</h2>
          {mine.map((a) => (
            <div key={a.id} className={`${cardCls} flex items-start justify-between gap-3`}>
              <div className="min-w-0">
                <p className="truncate font-semibold text-[var(--text)]">{a.businessName}</p>
                <p className="text-sm text-[var(--dim)]">
                  {a.billType || a.purpose || t(kind === "stock" ? "stockFinanceText" : "utilityFinanceText")} • {fmtDate(new Date(a.createdAt).toISOString().slice(0, 10), lang)}
                </p>
                <p className="mt-1 inline-block rounded-full bg-[var(--amber-bg)] px-2 py-0.5 text-xs font-bold text-[var(--amber)]">{t("appliedStatus")}</p>
              </div>
              <p className="font-display shrink-0 font-extrabold tabular-nums text-[var(--text)]">{money(a.amount)}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function MultiDevices({ account, nav }: { account: Account; nav: Nav }) {
  const { t, online } = useApp();
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const device = /iPhone|iPad/i.test(ua) ? "iPhone / iPad" : /Android/i.test(ua) ? "Android" : /Mac/i.test(ua) ? "Mac" : /Windows/i.test(ua) ? "Windows PC" : t("thisDevice");
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("multiDevices")} />
      <section className={`${cardCls} space-y-4`}>
        <div className="flex items-center justify-center gap-4 text-[var(--accent)]" aria-hidden>
          <Smartphone size={40} /><RefreshCw size={24} className="text-[var(--brand-gold-ink)]" /><Laptop size={44} />
        </div>
        <p className="text-[var(--text)]">{t("multiDevicesText")}</p>
        <dl className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-3"><dt className="text-[var(--dim)]">{t("thisDevice")}</dt><dd className="font-semibold text-[var(--text)]">{device}</dd></div>
          <div className="flex items-center justify-between gap-3"><dt className="text-[var(--dim)]">{t("loggedInAs")}</dt><dd className="min-w-0 truncate font-semibold text-[var(--text)]">{account.email}</dd></div>
          <div className="flex items-center justify-between gap-3"><dt className="text-[var(--dim)]">{t("shopName")}</dt><dd className="min-w-0 truncate font-semibold text-[var(--text)]">{account.shopName}</dd></div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[var(--dim)]">{t("freeAll")}</dt>
            <dd className="flex items-center gap-2"><FreeBadge />
              <span className="flex items-center gap-1 text-xs text-[var(--dim)]">{online ? <Wifi size={13} /> : <WifiOff size={13} />}{t(online ? "online" : "offline")}</span>
            </dd>
          </div>
        </dl>
      </section>
      <section className={`${cardCls} space-y-3`}>
        <p className="flex items-start gap-2 text-sm text-[var(--text)]"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" /> {t("staffPinReminder")}</p>
        <button type="button" onClick={() => nav("more", "staffAccess")} className={ghostBtn + " w-full"}>
          <ShieldCheck size={18} /> {t("staffAccess")}
        </button>
      </section>
    </div>
  );
}

/* 20 Business Card design themes: colours + layout accent. The chosen
   theme is saved per account (accounts.card_theme) and applies to the
   on-screen card, the downloaded/shared image and print. */
type CardThemeId = Account["cardTheme"];
type CardLayout = "bottom" | "top" | "left" | "frame" | "corner";
const CARD_THEMES: { id: CardThemeId; name: string; from: string; to: string; text: string; sub: string; muted: string; accent: string; layout: CardLayout }[] = [
  { id: "emerald-gold", name: "Emerald Gold", from: "#0e7a43", to: "#064e2a", text: "#ffffff", sub: "#fcd34d", muted: "#d9f2e2", accent: "#f2b33d", layout: "bottom" },
  { id: "royal-blue", name: "Royal Blue", from: "#2563eb", to: "#172554", text: "#ffffff", sub: "#bfdbfe", muted: "#dbeafe", accent: "#fbbf24", layout: "left" },
  { id: "sunset-orange", name: "Sunset Orange", from: "#f97316", to: "#9a3412", text: "#ffffff", sub: "#ffedd5", muted: "#fff7ed", accent: "#fde68a", layout: "corner" },
  { id: "rose-pink", name: "Rose Pink", from: "#ec4899", to: "#831843", text: "#ffffff", sub: "#fbcfe8", muted: "#fce7f3", accent: "#fda4af", layout: "top" },
  { id: "teal", name: "Teal", from: "#14b8a6", to: "#134e4a", text: "#ffffff", sub: "#99f6e4", muted: "#ccfbf1", accent: "#fbbf24", layout: "left" },
  { id: "classic-white", name: "Classic White", from: "#ffffff", to: "#e8eef5", text: "#111827", sub: "#0b6b3a", muted: "#475569", accent: "#0b6b3a", layout: "frame" },
  { id: "black-gold", name: "Black Gold Luxury", from: "#262626", to: "#000000", text: "#ffffff", sub: "#fcd34d", muted: "#e5e5e5", accent: "#d4af37", layout: "frame" },
  { id: "purple", name: "Purple", from: "#9333ea", to: "#3b0764", text: "#ffffff", sub: "#e9d5ff", muted: "#f3e8ff", accent: "#f0abfc", layout: "corner" },
  { id: "red", name: "Red", from: "#dc2626", to: "#7f1d1d", text: "#ffffff", sub: "#fecaca", muted: "#fee2e2", accent: "#fbbf24", layout: "bottom" },
  { id: "green-gradient", name: "Green Gradient", from: "#22c55e", to: "#14532d", text: "#ffffff", sub: "#bbf7d0", muted: "#dcfce7", accent: "#fef08a", layout: "top" },
  { id: "dark-navy", name: "Dark Navy", from: "#1e3a8a", to: "#020617", text: "#ffffff", sub: "#93c5fd", muted: "#bfdbfe", accent: "#38bdf8", layout: "left" },
  { id: "maroon", name: "Maroon", from: "#881337", to: "#450a0a", text: "#ffffff", sub: "#fda4af", muted: "#ffe4e6", accent: "#fbbf24", layout: "frame" },
  { id: "turquoise", name: "Turquoise", from: "#06b6d4", to: "#155e75", text: "#ffffff", sub: "#a5f3fc", muted: "#cffafe", accent: "#fef08a", layout: "corner" },
  { id: "brown-leather", name: "Brown Leather", from: "#92400e", to: "#451a03", text: "#ffffff", sub: "#fde68a", muted: "#fef3c7", accent: "#d97706", layout: "left" },
  { id: "silver-grey", name: "Silver Grey", from: "#f8fafc", to: "#cbd5e1", text: "#1e293b", sub: "#475569", muted: "#475569", accent: "#64748b", layout: "top" },
  { id: "yellow", name: "Yellow", from: "#facc15", to: "#eab308", text: "#422006", sub: "#713f12", muted: "#713f12", accent: "#111827", layout: "bottom" },
  { id: "indigo", name: "Indigo", from: "#6366f1", to: "#312e81", text: "#ffffff", sub: "#c7d2fe", muted: "#e0e7ff", accent: "#fbbf24", layout: "corner" },
  { id: "peach", name: "Peach", from: "#ffedd5", to: "#fdba74", text: "#431407", sub: "#9a3412", muted: "#7c2d12", accent: "#ea580c", layout: "frame" },
  { id: "mint", name: "Mint", from: "#a7f3d0", to: "#34d399", text: "#064e3b", sub: "#065f46", muted: "#065f46", accent: "#0b6b3a", layout: "top" },
  { id: "charcoal", name: "Charcoal", from: "#374151", to: "#111827", text: "#ffffff", sub: "#fbbf24", muted: "#e5e7eb", accent: "#f59e0b", layout: "left" },
];
const cardThemeOf = (id: CardThemeId) => CARD_THEMES.find((x) => x.id === id) ?? CARD_THEMES[0]!;

function CardFace({ theme, account, bizLabel, address }: {
  theme: (typeof CARD_THEMES)[number]; account: Account; bizLabel: string; address: string;
}) {
  const { t } = useApp();
  return (
    <section aria-label={t("businessCard")} className="relative overflow-hidden rounded-[1.75rem] p-5 shadow-lg"
      style={{ background: `linear-gradient(135deg, ${theme.from} 0%, ${theme.to} 100%)`, color: theme.text }}>
      {theme.layout === "corner" && <>
        <div aria-hidden className="absolute -end-10 -top-14 h-40 w-40 rounded-full" style={{ background: theme.accent, opacity: 0.22 }} />
        <div aria-hidden className="absolute -bottom-16 -start-8 h-32 w-32 rounded-full bg-white/10" />
      </>}
      {theme.layout === "frame" && <div aria-hidden className="pointer-events-none absolute inset-2 rounded-[1.4rem] border-2" style={{ borderColor: theme.accent }} />}
      {theme.layout === "left" && <div aria-hidden className="absolute inset-y-0 start-0 w-2" style={{ background: theme.accent }} />}
      {theme.layout === "top" && <div aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: theme.accent }} />}
      {theme.layout === "bottom" && <div aria-hidden className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: theme.accent }} />}
      <div className={`relative ${theme.layout === "left" ? "ps-2" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <BrandMark size={58} />
          <span style={{ color: theme.sub }}><BrandWordmark className="text-sm" /></span>
        </div>
        <h2 className="font-display mt-4 text-2xl font-extrabold">{account.shopName}</h2>
        <p className="font-semibold" style={{ color: theme.sub }}>
          {account.name} — {bizLabel}{account.businessDetail ? ` • ${account.businessDetail}` : ""}
        </p>
        <p className="mt-3 text-sm" style={{ color: theme.muted }} dir="ltr">{account.phone}</p>
        {address.trim() && <p className="text-sm" style={{ color: theme.muted }}>{address.trim()}</p>}
      </div>
    </section>
  );
}

function BusinessCard({ token, account }: { token: string; account: Account }) {
  const { t } = useApp();
  const qc = useQueryClient();
  const [address, setAddress] = useState(account.businessAddress || account.city);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [picked, setPicked] = useState<CardThemeId | null>(null);
  const [printing, setPrinting] = useState(false);
  const theme = cardThemeOf(picked ?? account.cardTheme);
  const save = useMutation({
    mutationFn: () => api.updateProfile({
      token, name: account.name, phone: account.phone, shopName: account.shopName,
      businessType: account.businessType, businessDetail: account.businessDetail,
      purpose: account.purpose, city: account.city, businessAddress: address.trim(),
    }),
    onSuccess: () => { setSaved(true); setError(null); void qc.invalidateQueries(); },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const saveTheme = useMutation({
    mutationFn: (cardTheme: CardThemeId) => api.updateSettings({ token, cardTheme }),
    onSuccess: () => { setError(null); void qc.invalidateQueries(); },
    onError: (e) => { setPicked(null); setError(errMsg(e, t("wrong"))); },
  });
  const bizLabel = t(BUSINESS_TYPES.find((b) => b.value === account.businessType)?.labelKey ?? "other");
  const cardText = [
    `*${account.shopName}*`,
    `${account.name} — ${bizLabel}${account.businessDetail ? ` (${account.businessDetail})` : ""}`,
    `${t("mobile")}: ${account.phone}`,
    address.trim() ? `${t("address")}: ${address.trim()}` : "",
    "SmartKhata",
  ].filter(Boolean).join("\n");
  const composeCard = async (): Promise<string> => {
    const canvas = document.createElement("canvas");
    canvas.width = 1050; canvas.height = 600;
    const g = canvas.getContext("2d");
    if (!g) return "";
    const grad = g.createLinearGradient(0, 0, 1050, 600);
    grad.addColorStop(0, theme.from); grad.addColorStop(1, theme.to);
    g.fillStyle = grad; g.fillRect(0, 0, 1050, 600);
    g.fillStyle = theme.accent;
    if (theme.layout === "bottom") g.fillRect(0, 586, 1050, 14);
    if (theme.layout === "top") g.fillRect(0, 0, 1050, 14);
    if (theme.layout === "left") g.fillRect(0, 0, 18, 600);
    if (theme.layout === "frame") {
      g.strokeStyle = theme.accent; g.lineWidth = 6;
      g.beginPath(); g.roundRect(18, 18, 1014, 564, 36); g.stroke();
    }
    if (theme.layout === "corner") {
      g.globalAlpha = 0.22;
      g.beginPath(); g.arc(990, 30, 190, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 0.14; g.fillStyle = "#ffffff";
      g.beginPath(); g.arc(30, 600, 150, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    }
    try {
      const logo = await loadImage(logoMark);
      g.fillStyle = "#ffffff";
      g.beginPath(); g.roundRect(56, 56, 150, 150, 36); g.fill();
      g.strokeStyle = theme.accent; g.lineWidth = 5;
      g.beginPath(); g.roundRect(56, 56, 150, 150, 36); g.stroke();
      g.drawImage(logo, 68, 68, 126, 126);
    } catch { /* logo optional on the card image */ }
    g.textAlign = "left"; g.fillStyle = theme.text;
    g.font = "800 58px system-ui, sans-serif";
    g.fillText(account.shopName.slice(0, 30), 56, 300);
    g.font = "600 36px system-ui, sans-serif"; g.fillStyle = theme.sub;
    g.fillText(`${account.name} — ${bizLabel}`.slice(0, 44), 56, 362);
    g.font = "500 34px system-ui, sans-serif"; g.fillStyle = theme.muted;
    let y = 432;
    if (account.businessDetail) { g.fillText(account.businessDetail.slice(0, 46), 56, y); y += 52; }
    g.fillText(account.phone, 56, y); y += 52;
    if (address.trim()) g.fillText(address.trim().slice(0, 46), 56, y);
    g.textAlign = "right"; g.font = "800 34px system-ui, sans-serif"; g.fillStyle = theme.sub;
    g.fillText("SmartKhata", 994, 110);
    return canvas.toDataURL("image/png");
  };
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("businessCard")} />
      <p className="text-sm text-[var(--dim)]">{t("businessCardText")}</p>
      <CardFace theme={theme} account={account} bizLabel={bizLabel} address={address} />
      <div>
        <p className="mb-2 text-sm font-semibold text-[var(--text)]">{t("cardDesign")} ({CARD_THEMES.length}) — {theme.name}</p>
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5" role="group" aria-label={t("cardDesign")}>
          {CARD_THEMES.map((th) => {
            const active = th.id === theme.id;
            return (
              <button key={th.id} type="button" aria-label={`${t("cardDesign")}: ${th.name}`} aria-pressed={active}
                disabled={saveTheme.isPending}
                onClick={() => { setPicked(th.id); saveTheme.mutate(th.id); }}
                className="text-start disabled:opacity-60">
                <span className={`relative block overflow-hidden rounded-xl p-2 shadow-sm ${active ? "ring-[3px] ring-[var(--accent)]" : "ring-1 ring-[var(--border)]"}`}
                  style={{ background: `linear-gradient(135deg, ${th.from} 0%, ${th.to} 100%)`, minHeight: 54 }}>
                  <span aria-hidden className="block h-1.5 w-8 rounded-full" style={{ background: th.accent }} />
                  <span aria-hidden className="mt-2 block h-1.5 w-4/5 rounded-full" style={{ background: th.text, opacity: 0.9 }} />
                  <span aria-hidden className="mt-1 block h-1.5 w-3/5 rounded-full" style={{ background: th.sub }} />
                  {active && (
                    <span className="absolute end-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">
                      <Check size={13} />
                    </span>
                  )}
                </span>
                <span className={`mt-1 block text-[11px] leading-tight ${active ? "font-bold text-[var(--text)]" : "font-medium text-[var(--dim)]"}`}>{th.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      <Field label={t("address")}>
        <input {...FIELDS.updateProfile.businessAddress} aria-label={t("address")} className={inputCls} value={address}
          onChange={(e) => { setAddress(e.target.value); setSaved(false); }} placeholder={t("address")} />
      </Field>
      <ErrorNote text={error} />
      <button type="button" disabled={save.isPending} onClick={() => save.mutate()} className={ghostBtn + " w-full"}>
        {saved && <Check size={18} />}{save.isPending ? t("saving") : saved ? t("saved") : t("save")}
      </button>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => { void composeCard().then((url) => { if (url) downloadDataUrl(url, "smartkhata-business-card.png"); }); }} className={ghostBtn}>
          <Download size={18} /> {t("downloadCard")}
        </button>
        <button type="button" onClick={() => { void composeCard().then((url) => { if (url) void sharePng(url, "smartkhata-business-card.png", cardText); }); }} className={ghostBtn}>
          <Share2 size={18} /> {t("shareCard")}
        </button>
      </div>
      <button type="button" onClick={() => setPrinting(true)} className={ghostBtn + " w-full"}>
        <Printer size={18} /> {t("printCard")}
      </button>
      <a href={waLink("", cardText)} target="_blank" rel="noreferrer" className={primaryBtn}>
        <MessageCircle size={18} /> {t("shareWhatsApp")}
      </a>
      {printing && (
        <PrintSheet title={t("printCard")} pdfTitle={`${account.shopName} - ${t("businessCard")}`}
          pdfLines={cardText.replace(/\*/g, "").split("\n")} pdfFilename="smartkhata-business-card.pdf"
          onClose={() => setPrinting(false)}>
          {(width) => (
            <div className={printPad(width)}>
              <CardFace theme={theme} account={account} bizLabel={bizLabel} address={address} />
            </div>
          )}
        </PrintSheet>
      )}
    </div>
  );
}

function CreditCheck({ token, goParty }: { token: string; goParty: (id: number) => void }) {
  const { t, money, lang } = useApp();
  const q = useQuery({ queryKey: ["creditCheck", token], queryFn: () => api.creditCheck({ token, today: todayStr() }) });
  const gradeLabel = (grade: string) =>
    grade === "excellent" ? t("gradeExcellent") : grade === "good" ? t("gradeGood")
    : grade === "average" ? t("gradeAverage") : grade === "risky" ? t("gradeRisky") : t("gradeNew");
  const gradeColor = (grade: string) =>
    grade === "excellent" || grade === "good" ? "var(--accent)" : grade === "average" ? "var(--amber)" : grade === "risky" ? "var(--red)" : "var(--dim)";
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("creditCheck")} />
      <p className="text-sm text-[var(--dim)]">{t("creditCheckText")}</p>
      <p className="rounded-xl bg-[var(--amber-bg)] px-3 py-2 text-sm font-medium text-[var(--amber)]">{t("bureauNote")}</p>
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.error && <ErrorNote text={errMsg(q.error, t("wrong"))} />}
      {q.data && q.data.customers.length === 0 && <p className={`${cardCls} text-[var(--dim)]`}>{t("khataEmpty")}</p>}
      <div className="space-y-3">
        {(q.data?.customers ?? []).map((c) => (
          <button key={c.partyId} type="button" onClick={() => goParty(c.partyId)} className={`${cardCls} block w-full text-start`}>
            <span className="flex items-center gap-3">
              <PartyAvatar name={c.name} photoUrl={c.photoUrl} size={46} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display font-bold text-[var(--text)]">{c.name}</span>
                <span className="block text-sm font-semibold" style={{ color: gradeColor(c.grade) }}>{gradeLabel(c.grade)}</span>
              </span>
              <span className="text-center">
                <span className="font-display block text-3xl font-extrabold tabular-nums" style={{ color: gradeColor(c.grade) }}>{c.score}</span>
                <span className="block text-[11px] font-medium text-[var(--dim)]">{t("scoreWord")} / 100</span>
              </span>
            </span>
            <span className="mt-3 block h-2 overflow-hidden rounded-full bg-[var(--surface-alt)]">
              <span className="block h-full rounded-full" style={{ width: `${c.score}%`, background: gradeColor(c.grade) }} />
            </span>
            {c.totalCredit <= 0 ? (
              <span className="mt-2 block text-sm text-[var(--dim)]">{t("noCreditHistory")}</span>
            ) : (
              <span className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                <span className="text-[var(--dim)]">{t("totalCredit")}</span>
                <span className="text-end font-bold tabular-nums text-[var(--text)]">{money(c.totalCredit)}</span>
                <span className="text-[var(--dim)]">{t("totalRepaid")}</span>
                <span className="text-end font-bold tabular-nums text-[var(--accent)]">{money(c.totalRepaid)}</span>
                <span className="text-[var(--dim)]">{t("balanceWord")}</span>
                <span className={`text-end font-bold tabular-nums ${c.balance > 0 ? "text-[var(--amber)]" : "text-[var(--text)]"}`}>{money(Math.abs(c.balance))}</span>
                <span className="text-[var(--dim)]">{t("overdueDues")}</span>
                <span className={`text-end font-bold tabular-nums ${c.overdueCount > 0 ? "text-[var(--red)]" : "text-[var(--text)]"}`}>{c.overdueCount}{c.overdueCount > 0 ? ` • ${money(c.overdueAmount)}` : ""}</span>
                {c.lastDate && <>
                  <span className="text-[var(--dim)]">{t("recentEntries")}</span>
                  <span className="text-end font-medium text-[var(--text)]">{fmtDate(c.lastDate, lang)}</span>
                </>}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function RecycleBin({ token }: { token: string }) {
  const { t, money, lang } = useApp();
  const qc = useQueryClient();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["recycleBin", token], queryFn: () => api.listRecycleBin({ token }) });
  const restore = useMutation({
    mutationFn: (x: { kind: "party" | "entry" | "invoice"; id: number }) => api.restoreRecycleItem({ token, kind: x.kind, id: x.id }),
    onSuccess: () => { setError(null); void qc.invalidateQueries(); },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const purge = useMutation({
    mutationFn: (x: { kind: "party" | "entry" | "invoice"; id: number }) => api.purgeRecycleItem({ token, kind: x.kind, id: x.id }),
    onSuccess: () => { setConfirmId(null); setError(null); void qc.invalidateQueries(); },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const kindLabel = (kind: string) => kind === "party" ? t("customersSuppliers") : kind === "invoice" ? t("invoice") : t("recentEntries");
  return (
    <div className="space-y-4">
      <ModuleHeader title={t("recycleBin")} />
      <p className="text-sm text-[var(--dim)]">{t("recycleNote")}</p>
      <ErrorNote text={error} />
      {q.isPending && <p className="text-[var(--dim)]">{t("loading")}</p>}
      {q.error && <ErrorNote text={errMsg(q.error, t("wrong"))} />}
      {q.data && q.data.items.length === 0 && (
        <section className={`${cardCls} space-y-2 text-center`}>
          <Trash2 size={36} className="mx-auto text-[var(--dim)]" />
          <p className="text-[var(--dim)]">{t("recycleEmpty")}</p>
        </section>
      )}
      <div className="space-y-3">
        {(q.data?.items ?? []).map((item) => {
          const key = `${item.kind}-${item.id}`;
          return (
            <section key={key} className={`${cardCls} space-y-3`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-display font-bold text-[var(--text)]">{item.title}</p>
                  <p className="text-sm text-[var(--dim)]">{kindLabel(item.kind)}{item.detail ? ` • ${item.detail}` : ""}</p>
                  <p className="text-xs text-[var(--dim)]">{fmtDate(new Date(item.deletedAt).toISOString().slice(0, 10), lang)}</p>
                </div>
                {item.amount > 0 && <p className="font-display shrink-0 font-extrabold tabular-nums text-[var(--text)]">{money(item.amount)}</p>}
              </div>
              {confirmId === key ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-[var(--red)]">{t("deleteForeverQ")}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setConfirmId(null)} className={ghostBtn}>{t("keepIt")}</button>
                    <button type="button" disabled={purge.isPending} onClick={() => purge.mutate({ kind: item.kind, id: item.id })}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[var(--red)] px-4 py-2.5 font-semibold text-white disabled:opacity-50">
                      <Trash2 size={16} /> {t("deleteForever")}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" disabled={restore.isPending} onClick={() => restore.mutate({ kind: item.kind, id: item.id })}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-50">
                    <RotateCcw size={16} /> {t("restoreWord")}
                  </button>
                  <button type="button" onClick={() => setConfirmId(key)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[var(--red-bg)] px-4 py-2.5 font-semibold text-[var(--red)]">
                    <Trash2 size={16} /> {t("deleteForever")}
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------- More ---------------------------------- */

function More({ token, account, nav, module, setModule, goParty, staff, setStaff }: {
  token: string; account: Account; nav: Nav; module: Module | null; setModule: (m: Module | null) => void;
  goParty: (id: number) => void; staff: StaffMode; setStaff: (s: StaffMode) => void;
}) {
  const { t, can } = useApp();
  const [calcOpen, setCalcOpen] = useState(false);
  if (module) {
    const permKey: Partial<Record<Module, string>> = { stock: "stock", cash: "cash", expenses: "cash", reports: "reports", customerView: "balances" };
    const permBlocked = permKey[module] ? !can(permKey[module]!) : false;
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => setModule(null)} className="flex items-center gap-1 font-medium text-[var(--accent)]"><ArrowLeft size={18} className="rtl:rotate-180" /> {t("more")}</button>
        {permBlocked ? <PermNote /> : (
          <>
            {module === "stock" && <StockBook token={token} />}
            {module === "cash" && <CashBook token={token} onExpenses={() => setModule("expenses")} />}
            {module === "expenses" && <DailyExpenses token={token} />}
            {module === "reports" && <Reports token={token} account={account} />}
            {module === "staff" && <StaffBook token={token} />}
            {module === "quotations" && <Quotations token={token} account={account} goInvoices={() => nav("invoices")} />}
            {module === "dues" && <Dues token={token} account={account} goParty={goParty} />}
            {module === "payments" && <PaymentRequests token={token} account={account} />}
            {module === "shops" && <Shops token={token} />}
            {module === "staffAccess" && <StaffAccess token={token} nav={nav} staff={staff} setStaff={setStaff} />}
            {module === "customerView" && (
              <div className="space-y-4">
                <ModuleHeader title={t("customerView")} />
                <div className={cardCls}><CustomerBalanceSearch token={token} /></div>
              </div>
            )}
            {module === "voice" && <VoiceEntry token={token} nav={nav} />}
            {module === "qr" && <QrScreen account={account} nav={nav} />}
            {module === "stockFinance" && <FinanceScreen token={token} account={account} kind="stock" />}
            {module === "utilityFinance" && <FinanceScreen token={token} account={account} kind="utility" />}
            {module === "multiDevices" && <MultiDevices account={account} nav={nav} />}
            {module === "businessCard" && <BusinessCard token={token} account={account} />}
            {module === "creditCheck" && <CreditCheck token={token} goParty={goParty} />}
            {module === "recycleBin" && <RecycleBin token={token} />}
            {module === "calculator" && <CalculatorSheet onClose={() => setModule(null)} />}
          </>
        )}
      </div>
    );
  }
  const tiles: { key: string; icon: ReactNode; label: string; onClick: () => void }[] = [
    { key: "invoices", icon: <ReceiptText size={24} />, label: t("invoices"), onClick: () => nav("invoices") },
    { key: "stock", icon: <Package size={24} />, label: t("stock"), onClick: () => setModule("stock") },
    { key: "cash", icon: <Wallet size={24} />, label: t("cash"), onClick: () => setModule("cash") },
    { key: "expenses", icon: <Wallet size={24} />, label: t("dailyExpense"), onClick: () => setModule("expenses") },
    { key: "reports", icon: <BarChart3 size={24} />, label: t("reports"), onClick: () => setModule("reports") },
    { key: "staff", icon: <Users size={24} />, label: t("staff"), onClick: () => setModule("staff") },
    { key: "quotations", icon: <FileText size={24} />, label: t("quotations"), onClick: () => setModule("quotations") },
    { key: "dues", icon: <MessageCircle size={24} />, label: t("dues"), onClick: () => setModule("dues") },
    { key: "payments", icon: <Landmark size={24} />, label: t("paymentRequests"), onClick: () => setModule("payments") },
    { key: "voice", icon: <Mic size={24} />, label: t("voiceEntry"), onClick: () => setModule("voice") },
    { key: "shops", icon: <Store size={24} />, label: t("shops"), onClick: () => setModule("shops") },
    { key: "staffAccess", icon: <ShieldCheck size={24} />, label: t("staffAccess"), onClick: () => setModule("staffAccess") },
    { key: "customerView", icon: <Share2 size={24} />, label: t("customerView"), onClick: () => setModule("customerView") },
  ];
  const moreTiles: { key: string; icon: ReactNode; label: string; onClick: () => void }[] = [
    { key: "multiDevices", icon: <MonitorSmartphone size={26} />, label: t("multiDevices"), onClick: () => setModule("multiDevices") },
    { key: "businessCard", icon: <ContactRound size={26} />, label: t("businessCard"), onClick: () => setModule("businessCard") },
    { key: "calculator", icon: <Calculator size={26} />, label: t("calculator"), onClick: () => setCalcOpen(true) },
    { key: "creditCheck", icon: <Gauge size={26} />, label: t("creditCheck"), onClick: () => setModule("creditCheck") },
    { key: "recycleBin", icon: <Trash2 size={26} />, label: t("recycleBin"), onClick: () => setModule("recycleBin") },
    { key: "qr", icon: <QrCode size={26} />, label: t("qrTitle"), onClick: () => setModule("qr") },
  ];
  const tileButton = (tile: { key: string; icon: ReactNode; label: string; onClick: () => void }) => (
      <button key={tile.key} type="button" onClick={tile.onClick}
        className="relative rounded-3xl bg-[var(--surface)] px-2 py-4 text-center ring-1 ring-[var(--border)]">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--green-bg)] text-[var(--accent)]">{tile.icon}</span>
        <span className="mt-2 block text-xs font-semibold leading-tight text-[var(--text)]">{tile.label}</span>
      </button>
  );
  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold text-[var(--text)]">{t("more")}</h1>
        <FreeBadge />
      </header>

      <button type="button" onClick={() => setModule("qr")} className="brand-band relative block w-full overflow-hidden rounded-[2rem] p-5 text-start shadow-lg">
        <QrCode aria-hidden size={110} className="absolute -end-4 -top-4 text-white/10" />
        <span className="relative flex items-center gap-2">
          <span className="font-display text-2xl font-extrabold">{t("qrTitle")}</span>
        </span>
        <span className="relative mt-1 block text-sm text-white/85">{t("qrCardText")}</span>
      </button>

      <section aria-label={t("financing")} className="space-y-3">
        <h2 className="font-display text-lg font-extrabold tracking-wide text-[var(--text)]">{t("financing")}</h2>
        <button type="button" onClick={() => setModule("stockFinance")} className="sk-tile flex w-full items-center gap-3.5 rounded-3xl bg-[var(--surface)] p-4 text-start ring-1 ring-[var(--border)]">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--green-bg)] text-[var(--accent)]"><HandCoins size={26} /></span>
          <span className="min-w-0 flex-1">
            <span className="font-display flex flex-wrap items-center gap-2 font-extrabold text-[var(--text)]">{t("stockFinance")}</span>
            <span className="block text-sm text-[var(--dim)]">{t("stockFinanceText")}</span>
          </span>
          <ChevronRight size={20} className="shrink-0 text-[var(--accent)] rtl:rotate-180" />
        </button>
        <button type="button" onClick={() => setModule("utilityFinance")} className="sk-tile flex w-full items-center gap-3.5 rounded-3xl bg-[var(--surface)] p-4 text-start ring-1 ring-[var(--border)]">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--amber-bg)] text-[var(--amber)]"><Zap size={26} /></span>
          <span className="min-w-0 flex-1">
            <span className="font-display flex flex-wrap items-center gap-2 font-extrabold text-[var(--text)]">{t("utilityFinance")}</span>
            <span className="block text-sm text-[var(--dim)]">{t("utilityFinanceText")}</span>
          </span>
          <ChevronRight size={20} className="shrink-0 text-[var(--accent)] rtl:rotate-180" />
        </button>
      </section>

      <section aria-label={t("more")} className="space-y-3">
        <h2 className="font-display text-lg font-extrabold tracking-wide text-[var(--text)]">{t("more")}</h2>
        <div className="grid grid-cols-3 gap-3">{moreTiles.map(tileButton)}</div>
      </section>

      <div className="grid grid-cols-3 gap-3">{tiles.map(tileButton)}</div>
      {calcOpen && <CalculatorSheet onClose={() => setCalcOpen(false)} />}
    </div>
  );
}


function Profile({ token, account, onLogout, appTheme, setAppTheme, onShowGuide, onLockNow, onPinSet, nav, onShowPrivacy }: {
  token: string; account: Account; onLogout: () => void; appTheme: AppTheme; setAppTheme: (t: AppTheme) => void;
  onShowGuide: () => void; onLockNow: () => void; onPinSet: () => void; nav: Nav; onShowPrivacy: () => void;
}) {
  const { t, lang } = useApp();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    name: account.name, phone: account.phone, shopName: account.shopName, businessType: account.businessType,
    businessDetail: account.businessDetail, purpose: account.purpose, city: account.city, businessAddress: account.businessAddress,
    country: countryOf(account.country).code,
    currency: account.currency, taxRate: account.taxRate > 0 ? String(account.taxRate) : "",
    taxNumber: account.taxNumber, bankName: account.bankName, iban: account.iban,
    accountTitle: account.accountTitle, showHijri: account.showHijri,
    easypaisa: account.easypaisa, jazzcash: account.jazzcash, bankDetails: account.bankDetails,
  });
  // Changing country applies its defaults (currency, VAT, phone code);
  // every value stays editable afterwards.
  const setCountry = (code: CountryCode) => {
    setSaved(false);
    setForm((f) => ({
      ...f, country: code,
      currency: countryOf(code).currency,
      taxRate: countryOf(code).taxRate > 0 ? String(countryOf(code).taxRate) : "",
      phone: composePhone(code, parsePhone(f.phone, f.country).local),
      showHijri: isGulf(code) ? true : f.showHijri,
    }));
  };
  const [geminiKey, setGeminiKey] = useState("");
  const set = (k: keyof typeof form) => (v: string) => { setSaved(false); setForm((f) => ({ ...f, [k]: v })); };
  const save = useMutation({
    mutationFn: () => api.updateProfile({ token, name: form.name, phone: form.phone, shopName: form.shopName, businessType: form.businessType, businessDetail: form.businessDetail, purpose: form.purpose, city: form.city, businessAddress: form.businessAddress, country: form.country, currency: form.currency, taxRate: Number(form.taxRate) || 0, taxNumber: form.taxNumber, bankName: form.bankName, iban: form.iban, accountTitle: form.accountTitle, showHijri: form.showHijri, easypaisa: form.easypaisa, jazzcash: form.jazzcash, bankDetails: form.bankDetails }),
    onSuccess: () => { void qc.invalidateQueries(); setSaved(true); setError(null); },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  // Owner only: the single shared Gemini key for all users.
  const [keyError, setKeyError] = useState<string | null>(null);
  const saveKey = useMutation({
    mutationFn: () => api.setOwnerGeminiKey({ token, key: geminiKey.trim() }),
    onSuccess: () => { void qc.invalidateQueries(); setGeminiKey(""); setKeyError(null); },
    onError: (e) => setKeyError(errMsg(e, t("wrong"))),
  });
  const removeKey = useMutation({
    mutationFn: () => api.setOwnerGeminiKey({ token, key: "" }),
    onSuccess: () => { void qc.invalidateQueries(); setKeyError(null); },
    onError: (e) => setKeyError(errMsg(e, t("wrong"))),
  });
  // Owner only: Google OAuth Client ID for Continue with Google.
  const googleConfigQ = useQuery({ queryKey: ["googleConfig"], queryFn: () => api.getGoogleConfig({}) });
  const [googleClientId, setGoogleClientId] = useState("");
  const [googleError, setGoogleError] = useState<string | null>(null);
  const saveGoogle = useMutation({
    mutationFn: () => api.setOwnerGoogleClientId({ token, clientId: googleClientId.trim() }),
    onSuccess: () => { void qc.invalidateQueries(); setGoogleClientId(""); setGoogleError(null); },
    onError: (e) => setGoogleError(errMsg(e, t("wrong"))),
  });
  const removeGoogle = useMutation({
    mutationFn: () => api.setOwnerGoogleClientId({ token, clientId: "" }),
    onSuccess: () => { void qc.invalidateQueries(); setGoogleError(null); },
    onError: (e) => setGoogleError(errMsg(e, t("wrong"))),
  });
  // Owner only: Brevo/Resend email for welcome + forgot-password codes.
  const emailConfigQ = useQuery({ queryKey: ["emailConfig"], queryFn: () => api.getEmailConfig({}) });
  const [emailProvider, setEmailProvider] = useState<"brevo" | "resend">("brevo");
  const [emailApiKey, setEmailApiKey] = useState("");
  const [emailFrom, setEmailFrom] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);
  useEffect(() => {
    const cfg = emailConfigQ.data;
    if (cfg?.configured) { setEmailProvider(cfg.provider === "resend" ? "resend" : "brevo"); setEmailFrom(cfg.from); }
  }, [emailConfigQ.data]);
  const saveEmail = useMutation({
    mutationFn: () => api.setOwnerEmailConfig({ token, provider: emailProvider, apiKey: emailApiKey.trim(), from: emailFrom.trim() }),
    onSuccess: () => { void qc.invalidateQueries(); setEmailApiKey(""); setEmailError(null); setEmailNotice(null); },
    onError: (e) => setEmailError(errMsg(e, t("wrong"))),
  });
  const removeEmail = useMutation({
    mutationFn: () => api.setOwnerEmailConfig({ token, provider: emailProvider, apiKey: "", from: "" }),
    onSuccess: () => { void qc.invalidateQueries(); setEmailApiKey(""); setEmailFrom(""); setEmailError(null); setEmailNotice(null); },
    onError: (e) => setEmailError(errMsg(e, t("wrong"))),
  });
  const testEmail = useMutation({
    mutationFn: () => api.sendOwnerTestEmail({ token }),
    onSuccess: () => { setEmailError(null); setEmailNotice(t("testEmailSent")); },
    onError: (e) => { setEmailNotice(null); setEmailError(errMsg(e, t("wrong"))); },
  });
  const [pinForm, setPinForm] = useState({ pin: "", confirm: "" });
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const appearanceMut = useMutation({ mutationFn: (appearance: Account["appearance"]) => api.updateSettings({ token, appearance }), onSuccess: () => void qc.invalidateQueries(), onError: (e) => setError(errMsg(e, t("wrong"))) });
  const bigFontMut = useMutation({ mutationFn: (bigFont: boolean) => api.updateSettings({ token, bigFont }), onSuccess: () => void qc.invalidateQueries(), onError: (e) => setError(errMsg(e, t("wrong"))) });
  const pinMut = useMutation({ mutationFn: (pin: string) => api.setAppPin({ token, pin }), onSuccess: (_r, pin) => { if (pin) onPinSet(); void qc.invalidateQueries(); setPinForm({ pin: "", confirm: "" }); setPinMsg(t("pinSaved")); }, onError: (e) => setPinMsg(errMsg(e, t("wrong"))) });
  const logout = useMutation({ mutationFn: () => api.logout({ token }), onSettled: () => onLogout() });
  return (
    <div className="space-y-4">
      <header className="flex items-center gap-3.5">
        <BrandMark size={56} />
        <div className="min-w-0 flex-1">
          <BrandWordmark className="brand-wordmark-ink text-sm" />
          <h1 className="font-display truncate text-xl font-extrabold text-[var(--text)]">{account.shopName || account.name}</h1>
          <p className="truncate text-sm text-[var(--dim)]">{account.email}</p>
        </div>
        <FreeBadge />
      </header>

      <FreeForeverCard />

      <section className={`${cardCls} space-y-4 shadow-sm`}>
        <h2 className="flex items-center gap-2 font-display font-bold text-[var(--text)]"><Settings size={18} /> {t("settings")}</h2>
        <LanguagePicker />
        <ThemePicker value={appTheme} onChange={setAppTheme} />
        <p className="-mt-2 text-sm text-[var(--dim)]">{t("appDesignText")}</p>
        <div>
          <p className="mb-1.5 flex items-center gap-1 text-sm font-semibold text-[var(--text)]"><Moon size={16} /> {t("appearance")} / {t("darkMode")}</p>
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--surface-alt)] p-1">
            {([["system", t("systemMode")], ["light", t("lightMode")], ["dark", t("darkMode")]] as const).map(([v, label]) => (
              <button key={v} type="button" aria-pressed={account.appearance === v} disabled={appearanceMut.isPending}
                onClick={() => appearanceMut.mutate(v)}
                className={`flex items-center justify-center gap-1 rounded-xl px-1 py-2.5 text-sm font-semibold ${account.appearance === v ? "bg-[var(--surface)] text-[var(--text)] shadow-sm" : "text-[var(--dim)]"}`}>
                {v === "dark" ? <Moon size={15} /> : v === "light" ? <Sun size={15} /> : null}{label}
              </button>
            ))}
          </div>
        </div>
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="font-display text-lg font-bold text-[var(--text)]">A<span className="text-2xl">A</span> {t("bigFont")}</span>
          <input aria-label={t("bigFont")} type="checkbox" className="h-6 w-6 accent-[var(--accent)]" checked={account.bigFont}
            onChange={(e) => bigFontMut.mutate(e.target.checked)} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onShowGuide} className={ghostBtn}><Sparkles size={17} /> {t("showGuide")}</button>
          <a href={waLink("", t("inviteMsg"))} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-xl bg-[#1faa55] px-4 py-2.5 font-semibold text-white"><Share2 size={17} /> {t("inviteFriend")}</a>
        </div>
        <Field label={t("currency")}>
          <select {...FIELDS.updateProfile.currency} aria-label={t("currency")} className={inputCls} value={form.currency}
            onChange={(e) => set("currency")(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
          </select>
        </Field>
      </section>

      <section className={`${cardCls} space-y-3 shadow-sm`}>
        <h2 className="flex items-center gap-2 font-display font-bold text-[var(--text)]"><Lock size={18} /> {t("appPin")}</h2>
        <p className="text-sm text-[var(--dim)]">{t("pinNote")}</p>
        <form className="space-y-3" onSubmit={(e) => {
          e.preventDefault();
          if (!/^\d{4}$/.test(pinForm.pin)) { setPinMsg(t("enterPin")); return; }
          if (pinForm.pin !== pinForm.confirm) { setPinMsg(t("pinMismatch")); return; }
          pinMut.mutate(pinForm.pin);
        }}>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("newPin")}><PasswordInput {...FIELDS.setAppPin.pin} aria-label={t("newPin")} className={inputCls} inputMode="numeric" autoComplete="off" value={pinForm.pin} onChange={(e) => setPinForm({ ...pinForm, pin: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder={t("newPin")} /></Field>
            <Field label={t("confirmPin")}><PasswordInput aria-label={t("confirmPin")} className={inputCls} inputMode="numeric" autoComplete="off" value={pinForm.confirm} onChange={(e) => setPinForm({ ...pinForm, confirm: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder={t("confirmPin")} /></Field>
          </div>
          {pinMsg && <p className="text-sm font-medium text-[var(--accent)]">{pinMsg}</p>}
          <button type="submit" className={primaryBtn} disabled={pinMut.isPending}>{pinMut.isPending ? t("saving") : account.hasAppPin ? t("changePin") : t("setPin")}</button>
        </form>
        {account.hasAppPin && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={onLockNow} className={ghostBtn}><Lock size={16} /> {t("lockNow")}</button>
            <button type="button" disabled={pinMut.isPending} onClick={() => pinMut.mutate("")} className="flex items-center justify-center gap-2 rounded-xl bg-[var(--red-bg)] px-4 py-2.5 font-semibold text-[var(--red)]">{t("removePin")}</button>
          </div>
        )}
      </section>

      {account.isOwner && (
        <section className="gold-card space-y-3 rounded-3xl p-4">
          <h2 className="flex items-center gap-2 font-display font-bold text-[var(--text)]"><Sparkles size={18} className="text-[#b45309]" /> {t("ownerGeminiKey")}</h2>
          <p className="text-sm font-medium text-[var(--text)]">{account.hasGeminiKey ? t("keySaved") : t("keyNotSaved")}</p>
          <p className="text-sm text-[var(--dim)]">{t("ownerKeyNote")}</p>
          <form className="space-y-3" onSubmit={(e) => {
            e.preventDefault();
            if (!geminiKey.trim()) { setKeyError(t("keyNotSaved")); return; }
            saveKey.mutate();
          }}>
            <PasswordInput {...FIELDS.setOwnerGeminiKey.key} aria-label={t("ownerGeminiKey")} className={inputCls} autoComplete="off" value={geminiKey} onChange={(e) => { setGeminiKey(e.target.value); setKeyError(null); }} placeholder={t("ownerGeminiKey")} />
            <ErrorNote text={keyError} />
            <button type="submit" className={primaryBtn} disabled={saveKey.isPending}>{saveKey.isPending ? t("saving") : t("saveKey")}</button>
          </form>
          {account.hasGeminiKey && (
            <button type="button" disabled={removeKey.isPending} onClick={() => removeKey.mutate()} className="text-sm font-semibold text-[var(--red)]">{t("removeKey")}</button>
          )}
        </section>
      )}

      {account.isOwner && (
        <section className="gold-card space-y-3 rounded-3xl p-4">
          <h2 className="flex items-center gap-2 font-display font-bold text-[var(--text)]"><GoogleGIcon /> {t("ownerGoogleClientId")}</h2>
          <p className="text-sm font-medium text-[var(--text)]">{googleConfigQ.data?.configured ? t("googleConfigured") : t("googleNotConfigured")}</p>
          <p className="text-sm text-[var(--dim)]">{t("ownerGoogleNote")}</p>
          <form className="space-y-3" onSubmit={(e) => {
            e.preventDefault();
            if (!googleClientId.trim()) { setGoogleError(t("googleNotConfigured")); return; }
            saveGoogle.mutate();
          }}>
            <input {...FIELDS.setOwnerGoogleClientId.clientId} aria-label={t("ownerGoogleClientId")} className={inputCls} type="text" autoComplete="off" dir="ltr" value={googleClientId} onChange={(e) => { setGoogleClientId(e.target.value); setGoogleError(null); }} placeholder={t("ownerGoogleClientId")} />
            <ErrorNote text={googleError} />
            <button type="submit" className={primaryBtn} disabled={saveGoogle.isPending}>{saveGoogle.isPending ? t("saving") : t("saveGoogleClientId")}</button>
          </form>
          {googleConfigQ.data?.configured && (
            <button type="button" disabled={removeGoogle.isPending} onClick={() => removeGoogle.mutate()} className="text-sm font-semibold text-[var(--red)]">{t("removeGoogleClientId")}</button>
          )}
        </section>
      )}

      {account.isOwner && (
        <section className="gold-card space-y-3 rounded-3xl p-4">
          <h2 className="flex items-center gap-2 font-display font-bold text-[var(--text)]"><Mail size={18} className="text-[#b45309]" /> {t("ownerEmail")}</h2>
          <p className="text-sm font-medium text-[var(--text)]">{emailConfigQ.data?.configured ? t("emailConfigured") : t("emailNotConfigured")}</p>
          <p className="text-sm text-[var(--dim)]">{t("ownerEmailNote")}</p>
          <form className="space-y-3" onSubmit={(e) => {
            e.preventDefault();
            if (!emailApiKey.trim()) { setEmailError(t("emailNotConfigured")); return; }
            if (!emailFrom.trim()) { setEmailError(t("emailFrom")); return; }
            saveEmail.mutate();
          }}>
            <Field label={t("emailProvider")}>
              <select aria-label={t("emailProvider")} className={inputCls} value={emailProvider} onChange={(e) => setEmailProvider(e.target.value === "resend" ? "resend" : "brevo")}>
                <option value="brevo">Brevo (brevo.com — 300 emails/day free)</option>
                <option value="resend">Resend (resend.com — 3,000 emails/month free)</option>
              </select>
            </Field>
            <Field label={t("emailFrom")}><input {...FIELDS.setOwnerEmailConfig.from} aria-label={t("emailFrom")} className={inputCls} type="text" autoComplete="off" dir="ltr" value={emailFrom} onChange={(e) => { setEmailFrom(e.target.value); setEmailError(null); }} placeholder="SmartKhata <no-reply@yourdomain.com>" /></Field>
            <Field label={t("emailApiKey")}><PasswordInput {...FIELDS.setOwnerEmailConfig.apiKey} aria-label={t("emailApiKey")} className={inputCls} autoComplete="off" value={emailApiKey} onChange={(e) => { setEmailApiKey(e.target.value); setEmailError(null); }} placeholder={t("emailApiKey")} /></Field>
            <ErrorNote text={emailError} />
            {emailNotice && <p role="status" className="rounded-xl bg-[var(--green-bg)] px-3 py-2.5 text-sm font-medium text-[var(--text)]">{emailNotice}</p>}
            <button type="submit" className={primaryBtn} disabled={saveEmail.isPending}>{saveEmail.isPending ? t("saving") : t("saveEmail")}</button>
          </form>
          {emailConfigQ.data?.configured && (
            <div className="flex flex-wrap items-center gap-4">
              <button type="button" disabled={testEmail.isPending} onClick={() => testEmail.mutate()} className="text-sm font-semibold text-[var(--accent)]">{testEmail.isPending ? t("wait") : t("sendTestEmail")}</button>
              <button type="button" disabled={removeEmail.isPending} onClick={() => removeEmail.mutate()} className="text-sm font-semibold text-[var(--red)]">{t("removeEmail")}</button>
            </div>
          )}
        </section>
      )}

      {account.googleLinked && (
        <p className="flex items-center gap-2 rounded-2xl bg-[var(--green-bg)] px-4 py-3 text-sm font-semibold text-[var(--text)]"><GoogleGIcon /> {t("googleLinkedNote")}</p>
      )}

      <form className={`space-y-4 ${cardCls}`} onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <h2 className="flex items-center gap-2 font-display font-bold text-[var(--text)]"><Building2 size={18} /> {t("businessDetails")}</h2>
        <CountryPicker value={form.country} onChange={setCountry} />
        <GulfLangSuggest country={form.country} />
        <Field label={t("yourName")}><input {...FIELDS.updateProfile.name} aria-label={t("yourName")} className={inputCls} value={form.name} onChange={(e) => set("name")(e.target.value)} required placeholder={t("name")} /></Field>
        <Field label={t("mobileOptional")}><PhoneInput value={form.phone} onChange={set("phone")} defaultCountry={form.country} ariaLabel={t("mobileOptional")} field={FIELDS.updateProfile.phone} /></Field>
        <Field label={t("shopNameOptional")}><input {...FIELDS.updateProfile.shopName} aria-label={t("shopNameOptional")} className={inputCls} value={form.shopName} onChange={(e) => set("shopName")(e.target.value)} placeholder={t("shopName")} /></Field>
        <Field label={t("businessType")}>
          <select {...FIELDS.updateProfile.businessType} aria-label={t("businessType")} className={inputCls} value={form.businessType} onChange={(e) => set("businessType")(e.target.value)}>
            {BUSINESS_TYPES.map((b) => <option key={b.value} value={b.value}>{t(b.labelKey)}</option>)}
          </select>
        </Field>
        <Field label={t("businessWhat")}><input {...FIELDS.updateProfile.businessDetail} aria-label={t("businessWhat")} className={inputCls} value={form.businessDetail} onChange={(e) => set("businessDetail")(e.target.value)} placeholder={t("businessDetails")} /></Field>
        <Field label={t("purpose")}><input {...FIELDS.updateProfile.purpose} aria-label={t("purpose")} className={inputCls} value={form.purpose} onChange={(e) => set("purpose")(e.target.value)} placeholder={t("purpose")} /></Field>
        <Field label={t("city")}><input {...FIELDS.updateProfile.city} aria-label={t("city")} className={inputCls} value={form.city} onChange={(e) => set("city")(e.target.value)} placeholder={t("city")} /></Field>
        <Field label={t("address")}><input {...FIELDS.updateProfile.businessAddress} aria-label={t("address")} className={inputCls} value={form.businessAddress} onChange={(e) => set("businessAddress")(e.target.value)} placeholder={t("address")} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("vatRate")}><input {...FIELDS.updateProfile.taxRate} aria-label={t("vatRate")} className={inputCls} type="number" inputMode="decimal" value={form.taxRate} onChange={(e) => set("taxRate")(e.target.value)} placeholder={t("vatRate")} /></Field>
          <Field label={t("taxNumber")}><input {...FIELDS.updateProfile.taxNumber} aria-label={t("taxNumber")} className={inputCls} value={form.taxNumber} onChange={(e) => set("taxNumber")(e.target.value)} placeholder={t("taxNumber")} /></Field>
        </div>
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="font-medium text-[var(--text)]">{t("showHijri")}</span>
          <input aria-label={t("showHijri")} type="checkbox" className="h-6 w-6 accent-[var(--accent)]" checked={form.showHijri}
            onChange={(e) => { setSaved(false); setForm((f) => ({ ...f, showHijri: e.target.checked })); }} />
        </label>
        <h3 className="flex items-center gap-2 pt-2 font-display font-bold text-[var(--text)]"><Landmark size={18} /> {t("paymentDetails")}</h3>
        <Field label={t("easypaisa")}><input {...FIELDS.updateProfile.easypaisa} aria-label={t("easypaisa")} className={inputCls} type="tel" value={form.easypaisa} onChange={(e) => set("easypaisa")(e.target.value)} placeholder={t("easypaisa")} /></Field>
        <Field label={t("jazzcash")}><input {...FIELDS.updateProfile.jazzcash} aria-label={t("jazzcash")} className={inputCls} type="tel" value={form.jazzcash} onChange={(e) => set("jazzcash")(e.target.value)} placeholder={t("jazzcash")} /></Field>
        <Field label={t("bankName")}><input {...FIELDS.updateProfile.bankName} aria-label={t("bankName")} className={inputCls} value={form.bankName} onChange={(e) => set("bankName")(e.target.value)} placeholder={t("bankName")} /></Field>
        <Field label={t("accountTitle")}><input {...FIELDS.updateProfile.accountTitle} aria-label={t("accountTitle")} className={inputCls} value={form.accountTitle} onChange={(e) => set("accountTitle")(e.target.value)} placeholder={t("accountTitle")} /></Field>
        <Field label={t("iban")}><input {...FIELDS.updateProfile.iban} aria-label={t("iban")} className={inputCls} dir="ltr" value={form.iban} onChange={(e) => set("iban")(e.target.value.toUpperCase())} placeholder={t("iban")} /></Field>
        <Field label={t("bankDetails")}><textarea {...FIELDS.updateProfile.bankDetails} aria-label={t("bankDetails")} className={inputCls} rows={2} value={form.bankDetails} onChange={(e) => set("bankDetails")(e.target.value)} placeholder={t("bankDetails")} /></Field>
        <ErrorNote text={error} />
        <button type="submit" className={primaryBtn} disabled={save.isPending}>{saved && <Check size={18} />}{save.isPending ? t("saving") : saved ? t("saved") : t("save")}</button>
      </form>

      <button type="button" onClick={() => logout.mutate()} disabled={logout.isPending} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--red-bg)] px-4 py-3 font-semibold text-[var(--red)] disabled:opacity-50"><LogOut size={18} /> {t("logout")}</button>
      <PrivacyFooterLink onShowPrivacy={onShowPrivacy} />
      <div className="flex flex-col items-center gap-1.5 pb-2 pt-1 text-center">
        <BrandMark size={44} />
        <BrandWordmark className="brand-wordmark-ink text-base" />
        <p className="max-w-xs text-xs text-[var(--dim)]">{t("footer")}</p>
      </div>
    </div>
  );
}

/* ------------------------- Welcome guide / PIN lock ------------------------- */

function WelcomeGuide({ onClose }: { onClose: () => void }) {
  const { t } = useApp();
  const [step, setStep] = useState(0);
  const touchX = useRef<number | null>(null);
  const slides = [
    { icon: <BookOpenText size={36} />, text: t("guide1") },
    { icon: <ReceiptText size={36} />, text: t("guide2") },
    { icon: <Search size={36} />, text: t("guide3") },
    { icon: <Sparkles size={36} />, text: t("guide4") },
  ];
  const slide = slides[step] ?? slides[0]!;
  const go = (v: number) => setStep(Math.min(slides.length - 1, Math.max(0, v)));
  /* Centered dialog, never a bottom sheet: inside the Muse shell the
     bottom of the page sits under the shell tab bar, so a bottom-anchored
     sheet hid the Skip/Next buttons on a real phone and the user could
     not move forward. Centered + capped height + scrollable content with
     the buttons pinned at the card's bottom keeps every control visible
     and tappable; backdrop tap and the X always dismiss it. */
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label={t("welcomeTitle")} onClick={onClose}>
      <div className="relative flex max-h-full w-full max-w-md flex-col rounded-[2rem] bg-[var(--bg)] text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null; }}
        onTouchEnd={(e) => {
          const start = touchX.current;
          touchX.current = null;
          const end = e.changedTouches[0]?.clientX;
          if (start === null || end === undefined) return;
          if (start - end > 48) go(step + 1);
          else if (end - start > 48) go(step - 1);
        }}>
        <button type="button" onClick={onClose} aria-label={t("close")}
          className="absolute end-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--dim)] ring-1 ring-[var(--border)]">
          <X size={19} />
        </button>
        <div className="overflow-y-auto px-6 pb-2 pt-6">
          {step === 0
            ? <BrandMark size={76} className="mx-auto" />
            : <div className="brand-band mx-auto flex h-[4.75rem] w-[4.75rem] items-center justify-center rounded-[1.6rem] shadow-md">{slide.icon}</div>}
          <h2 className="font-display mt-4 text-2xl font-extrabold text-[var(--text)]">{t("welcomeTitle")}</h2>
          <p className="mx-auto mt-2 max-w-sm text-[var(--dim)]">{slide.text}</p>
          <div className="mt-4 flex items-center justify-center gap-1">
            {slides.map((_, i) => (
              <button key={i} type="button" onClick={() => go(i)} aria-label={`${t("welcomeTitle")} ${i + 1}/${slides.length}`}
                className="flex h-8 items-center px-1">
                <span className={`h-2 rounded-full ${i === step ? "w-7 bg-[var(--accent)]" : "w-2 bg-[var(--border)]"}`} />
              </button>
            ))}
          </div>
        </div>
        <div className="grid shrink-0 grid-cols-3 gap-2 px-6 pb-6 pt-2">
          <button type="button" onClick={onClose} className={`${ghostBtn} py-3`}>{t("skip")}</button>
          <button type="button" disabled={step === 0} onClick={() => go(step - 1)} className={`${ghostBtn} py-3 disabled:opacity-40`}>{t("backWord")}</button>
          {step < slides.length - 1 ? (
            <button type="button" onClick={() => go(step + 1)} className="flex items-center justify-center gap-1 rounded-xl bg-[var(--accent)] px-4 py-3 font-bold text-[var(--accent-ink)]">{t("next")} <ChevronRight size={17} className="rtl:rotate-180" /></button>
          ) : (
            <button type="button" onClick={onClose} className="rounded-xl bg-[var(--accent)] px-4 py-3 font-bold text-[var(--accent-ink)]">{t("startWord")}</button>
          )}
        </div>
      </div>
    </div>
  );
}

function maskEmailClient(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  return `${local.slice(0, 2)}${"*".repeat(Math.max(3, local.length - 2))}@${domain}`;
}

function PinLock({ token, account, onUnlock, onLogout }: {
  token: string; account: Account; onUnlock: () => void; onLogout: () => void;
}) {
  const { t } = useApp();
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"lock" | "forgot">("lock");
  const [method, setMethod] = useState<"email" | "password" | "google">("email");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [code, setCode] = useState("");
  const [acctPassword, setAcctPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState(() => maskEmailClient(account.email));
  const [codeSent, setCodeSent] = useState(false);
  const verify = useMutation({
    mutationFn: (value: string) => api.verifyAppPin({ token, pin: value }),
    onSuccess: (r) => {
      if (r.ok) onUnlock();
      else {
        setError(r.lockedSeconds > 0
          ? fill(t("pinLockedNote"), { minutes: String(Math.max(1, Math.ceil(r.lockedSeconds / 60))) })
          : t("wrongPin"));
        setPin("");
      }
    },
    onError: () => { setError(t("wrongPin")); setPin(""); },
  });
  const press = (k: string) => {
    if (verify.isPending) return;
    setError(null);
    if (k === "del") { setPin((v) => v.slice(0, -1)); return; }
    const next = (pin + k).slice(0, 4);
    setPin(next);
    if (next.length === 4) verify.mutate(next);
  };
  const validNewPin = () => {
    if (!/^\d{4}$/.test(newPin)) { setError(t("newPin")); return false; }
    if (newPin !== confirmPin) { setError(t("pinMismatch")); return false; }
    setError(null);
    return true;
  };
  const resetDone = () => { setError(null); setNotice(t("pinResetDone")); onUnlock(); };
  const requestCode = useMutation({
    mutationFn: () => api.requestPinReset({ token }),
    onSuccess: (r) => {
      setEmailHint(r.emailHint);
      setError(null);
      if (r.configured) {
        setCodeSent(true);
        setNotice(fill(t("pinCodeSentNote"), { email: r.emailHint }));
      } else {
        setCodeSent(false);
        setMethod("password");
        setNotice(t("pinEmailOffNote"));
      }
    },
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const resetWithCode = useMutation({
    mutationFn: () => api.resetAppPin({ token, code, newPin }),
    onSuccess: resetDone,
    onError: (e) => setError(errMsg(e, t("codeWrongExpired"))),
  });
  const resetWithPassword = useMutation({
    mutationFn: () => api.resetAppPinWithPassword({ token, password: acctPassword, newPin }),
    onSuccess: resetDone,
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const resetWithGoogle = useMutation({
    mutationFn: (credential: string) => api.resetAppPinWithGoogle({ token, credential, newPin }),
    onSuccess: resetDone,
    onError: (e) => setError(errMsg(e, t("wrong"))),
  });
  const busy = requestCode.isPending || resetWithCode.isPending
    || resetWithPassword.isPending || resetWithGoogle.isPending;

  if (mode === "forgot") {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col px-6 pb-10 pt-8">
        <div className="flex flex-col items-center text-center">
          <BrandMark size={72} />
          <BrandWordmark className="brand-wordmark-ink mt-3 text-lg" />
          <h1 className="font-display mt-1 flex items-center gap-2 text-2xl font-extrabold text-[var(--text)]">
            <Lock size={20} className="text-[var(--dim)]" /> {t("forgotPinTitle")}
          </h1>
          <p className="mt-1 text-sm text-[var(--dim)]">
            {fill(t("forgotPinText"), { email: emailHint })}
          </p>
        </div>
        {notice && (
          <p role="status" className="mt-4 rounded-xl bg-[var(--green-bg)] px-3 py-2.5 text-sm font-semibold text-[var(--text)]">{notice}</p>
        )}
        <div className="mt-4"><ErrorNote text={error} /></div>
        <form className="mt-4 flex flex-col gap-3" onSubmit={(e) => {
          e.preventDefault();
          if (!validNewPin()) return;
          if (method === "email") {
            if (!codeSent) requestCode.mutate();
            else resetWithCode.mutate();
          } else if (method === "password") resetWithPassword.mutate();
        }}>
          <Field label={t("newPin")}>
            <PasswordInput {...FIELDS.resetAppPin.newPin} aria-label={t("newPin")} className={inputCls}
              inputMode="numeric" autoComplete="off" value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder={t("newPin")} required />
          </Field>
          <Field label={t("confirmPin")}>
            <PasswordInput aria-label={t("confirmPin")} className={inputCls}
              inputMode="numeric" autoComplete="off" value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder={t("confirmPin")} required />
          </Field>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={t("forgotPinTitle")}>
            {([
              ["email", t("pinUseEmailCode")],
              ["password", t("pinUsePassword")],
              ["google", t("pinUseGoogle")],
            ] as const).map(([m, label]) => (
              <button key={m} type="button" aria-pressed={method === m}
                onClick={() => { setMethod(m); setError(null); }}
                className={`rounded-xl px-2 py-2.5 text-xs font-bold ring-1 ${method === m ? "bg-[var(--accent)] text-[var(--accent-ink)] ring-[var(--accent)]" : "bg-[var(--surface)] text-[var(--text)] ring-[var(--border)]"}`}>
                {label}
              </button>
            ))}
          </div>
          {method === "email" && codeSent && (
            <Field label={t("resetCode")}>
              <input {...FIELDS.resetAppPin.code} aria-label={t("resetCode")} className={inputCls}
                type="text" inputMode="numeric" autoComplete="one-time-code" dir="ltr" value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456" required />
            </Field>
          )}
          {method === "password" && (
            <Field label={t("password")}>
              <PasswordInput {...FIELDS.resetAppPinWithPassword.password} aria-label={t("password")}
                className={inputCls} autoComplete="current-password" value={acctPassword}
                onChange={(e) => setAcctPassword(e.target.value)} placeholder={t("password")} required />
            </Field>
          )}
          {method === "google" ? (
            <GoogleSignInButton busy={busy} onCredential={(credential) => {
              if (validNewPin()) resetWithGoogle.mutate(credential);
            }} />
          ) : (
            <button type="submit" className={primaryBtn} disabled={busy}>
              {busy ? t("wait") : method === "email" && !codeSent ? t("sendCode") : t("pinResetBtn")}
            </button>
          )}
          {method === "email" && codeSent && (
            <button type="button" disabled={busy} onClick={() => requestCode.mutate()}
              className="text-sm font-semibold text-[var(--accent)]">{t("resendCode")}</button>
          )}
        </form>
        <button type="button" onClick={() => { setMode("lock"); setError(null); setNotice(null); }}
          className="mt-6 flex items-center justify-center gap-1 font-semibold text-[var(--accent)]">
          {t("pinBackToLock")}
        </button>
        <button type="button" onClick={onLogout}
          className="mt-3 flex items-center justify-center gap-1 font-semibold text-[var(--red)]">
          <LogOut size={16} /> {t("logout")}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center px-6 pb-10 pt-8 text-center">
      <BrandMark size={84} />
      <BrandWordmark className="brand-wordmark-ink mt-4 text-lg" />
      <h1 className="font-display mt-1 flex items-center gap-2 text-2xl font-extrabold text-[var(--text)]"><Lock size={20} className="text-[var(--dim)]" /> {account.shopName}</h1>
      <p className="mt-1 text-[var(--dim)]">{t("enterPin")}</p>
      <div className="mt-5 flex items-center gap-3" aria-label={t("enterPin")}>
        {[0, 1, 2, 3].map((i) => showPin ? (
          <span key={i} className="flex h-9 w-7 items-center justify-center rounded-lg font-display text-xl font-extrabold text-[var(--text)] ring-2 ring-[var(--border)]">{pin[i] ?? ""}</span>
        ) : (
          <span key={i} className={`h-4 w-4 rounded-full ring-2 ${pin.length > i ? "bg-[var(--accent)] ring-[var(--accent)]" : "bg-transparent ring-[var(--border)]"}`} />
        ))}
        <button type="button" aria-label={showPin ? t("hidePassword") : t("showPassword")} aria-pressed={showPin}
          onClick={() => setShowPin((v) => !v)}
          className="flex h-10 w-11 items-center justify-center rounded-xl text-[var(--dim)] ring-1 ring-[var(--border)]">
          {showPin ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
      <div className="mt-3 min-h-6"><ErrorNote text={error} /></div>
      <div className="mt-2 grid w-full max-w-xs grid-cols-3 gap-2.5">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k, i) => k === "" ? <span key={i} /> : (
          <button key={k} type="button" aria-label={k === "del" ? t("deleteBtn") : `${t("appPin")} ${k}`} onClick={() => press(k)}
            className="flex items-center justify-center rounded-2xl bg-[var(--surface)] py-4 font-display text-2xl font-extrabold text-[var(--text)] ring-1 ring-[var(--border)]">
            {k === "del" ? <Delete size={24} /> : k}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => { setMode("forgot"); setError(null); setPin(""); }}
        className="mt-6 font-semibold text-[var(--accent)]">{t("forgotPin")}</button>
      <button type="button" onClick={onLogout} className="mt-3 flex items-center gap-1 font-semibold text-[var(--red)]"><LogOut size={16} /> {t("logout")}</button>
    </div>
  );
}


/* ------------------------- Offline optimistic cache ------------------------ */

function pendingLabel(item: QueuedItem): string {
  const args = item.args ?? {};
  switch (item.action ?? item.type) {
    case "addEntry": case "khata":
      return `Khata entry — ${args.direction === "liya" || item.direction === "liya" ? "Received" : "Gave"}${args.detail ? ` • ${String(args.detail)}` : ""}`;
    case "addParty": return `New ${String(args.kind ?? "customer")} — ${String(args.name ?? "")}`;
    case "createInvoice": return `Invoice — ${String(args.customerName ?? "")}`;
    case "addCashEntry": case "cash": return `Cash ${args.direction === "out" || item.direction === "out" ? "out" : "in"}${args.detail ? ` • ${String(args.detail)}` : ""}`;
    case "addExpense": return `Expense — ${String(args.title ?? "")}`;
    case "updateExpense": return `Expense edit — ${String(args.title ?? "")}`;
    case "saveStockItem": return `Stock — ${String(args.name ?? "")}`;
    default: return "Pending entry";
  }
}

/* Patch cached query data for one newly queued offline add so it is
   visible immediately with updated balances. Server data replaces
   this on sync (queries invalidate after a successful flush). */
function patchOfflineCache(qc: ReturnType<typeof useQueryClient>, token: string | null, item: QueuedItem) {
  if (!token || !item.action) return;
  const args = item.args ?? {};
  const patchLists = (keyName: string, fn: (data: any) => any) => {
    for (const [key, data] of qc.getQueriesData({ queryKey: [keyName, token] })) {
      if (data) qc.setQueryData(key, fn(data));
    }
  };
  try {
    if (item.action === "addParty") {
      const opening = Number(args.openingBalance) || 0;
      const balance = args.openingDirection === "liya" ? -opening : opening;
      const party = {
        id: item.tempId, shopId: Number(args.shopId ?? 0), shareCode: "",
        name: String(args.name ?? ""), phone: String(args.phone ?? ""),
        kind: String(args.kind ?? "customer"), address: String(args.address ?? ""),
        note: String(args.note ?? ""), balance, lastDate: String(args.date ?? "") || null,
        photoUrl: "", entryCount: opening > 0 ? 1 : 0, lastEntryId: 0,
      };
      patchLists("parties", (data) => ({
        ...data,
        parties: data.parties.some((p: any) => p.id === item.tempId) ? data.parties : [party, ...data.parties],
      }));
      qc.setQueryData(["party", token, item.tempId], {
        party: { ...party, balance },
        invoices: [],
        credit: { score: 0, grade: "-", totalCredit: 0, totalRepaid: 0, overdueCount: 0, overdueAmount: 0, dueCount: 0 },
        entries: opening > 0 ? [{
          id: item.tempId, direction: String(args.openingDirection ?? "diya"), amount: opening,
          detail: "Opening balance", date: String(args.date ?? ""), dueDate: "", runningBalance: balance,
        }] : [],
      });
    } else if (item.action === "addEntry") {
      const partyId = Number(args.partyId);
      const delta = (args.direction === "liya" ? -1 : 1) * (Number(args.amount) || 0);
      patchLists("parties", (data) => ({
        ...data,
        parties: data.parties.map((p: any) => p.id === partyId
          ? { ...p, balance: p.balance + delta, lastDate: String(args.date ?? p.lastDate ?? ""), entryCount: (p.entryCount ?? 0) + 1 }
          : p),
      }));
      const detail = qc.getQueryData<any>(["party", token, partyId]);
      if (detail) {
        const entries = [...detail.entries, {
          id: item.tempId, direction: String(args.direction ?? "diya"),
          amount: Number(args.amount) || 0, detail: String(args.detail ?? ""),
          date: String(args.date ?? ""), dueDate: String(args.dueDate ?? ""),
          runningBalance: (detail.party.balance ?? 0) + delta,
        }];
        qc.setQueryData(["party", token, partyId], {
          ...detail, entries,
          party: { ...detail.party, balance: (detail.party.balance ?? 0) + delta },
        });
      }
    } else if (item.action === "createInvoice") {
      const items = Array.isArray(args.items) ? (args.items as any[]) : [];
      const subtotal = items.reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.rate) || 0), 0);
      const afterDiscount = Math.max(0, subtotal - (Number(args.discount) || 0));
      const total = afterDiscount + (afterDiscount * (Number(args.taxPercent) || 0)) / 100;
      const invoice = {
        id: item.tempId, shopId: Number(args.shopId ?? 0), number: 0,
        partyId: Number(args.partyId ?? 0), customerName: String(args.customerName ?? ""),
        customerPhone: String(args.customerPhone ?? ""), date: String(args.date ?? ""),
        theme: String(args.theme ?? "green"), items, subtotal,
        discount: Number(args.discount) || 0, taxPercent: Number(args.taxPercent) || 0,
        total, paid: Math.min(Number(args.paid) || 0, total), note: String(args.note ?? ""),
      };
      patchLists("invoices", (data) => ({
        ...data,
        invoices: data.invoices.some((inv: any) => inv.id === item.tempId) ? data.invoices : [invoice, ...data.invoices],
      }));
    } else if (item.action === "addCashEntry" || item.action === "addExpense") {
      const isExpense = item.action === "addExpense";
      const direction = isExpense ? "out" : String(args.direction ?? "in");
      const amount = Number(args.amount) || 0;
      patchLists("cash", (data) => ({
        balance: data.balance + (direction === "in" ? amount : -amount),
        entries: [{
          id: item.tempId, direction, amount,
          detail: String(isExpense ? args.note ?? "" : args.detail ?? ""),
          expenseCategory: isExpense ? String(args.category ?? "") : "",
          expenseTitle: isExpense ? String(args.title ?? "") : "",
          date: String(args.date ?? ""),
        }, ...data.entries],
      }));
      if (isExpense) {
        patchLists("expenses", (data) => {
          const month = String(args.date ?? "").slice(0, 7);
          const entries = [{ id: item.tempId, amount, category: String(args.category ?? ""), title: String(args.title ?? ""), note: String(args.note ?? ""), date: String(args.date ?? "") }, ...data.entries];
          return { ...data, entries, monthTotal: entries.filter((e: any) => e.date.startsWith(month)).reduce((sum: number, e: any) => sum + e.amount, 0) };
        });
      }
    } else if (item.action === "saveStockItem") {
      const id = typeof args.id === "number" && args.id ? args.id : item.tempId;
      const row = {
        id, name: String(args.name ?? ""), qty: Number(args.qty) || 0,
        unit: String(args.unit ?? "qty"), costPrice: Number(args.costPrice) || 0,
        salePrice: Number(args.salePrice) || 0, lowStockAt: Number(args.lowStockAt) || 0,
        barcode: String(args.barcode ?? ""), isFavorite: Boolean(args.isFavorite),
      };
      patchLists("stock", (data) => ({
        ...data,
        items: data.items.some((i: any) => i.id === id)
          ? data.items.map((i: any) => (i.id === id ? row : i))
          : [row, ...data.items],
      }));
    }
  } catch { /* optimistic patch is best-effort; queue is the truth */ }
}

/* ----------------------------------- Shell ---------------------------------- */


export function App() {
  const qc = useQueryClient();
  const [token, setToken] = useState<string | null>(() => (typeof localStorage !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null));
  const [tab, setTab] = useState<Tab>("home");
  const [module, setModule] = useState<Module | null>(null);
  const [partyId, setPartyId] = useState<number | null>(null);
  const [staff, setStaff] = useState<StaffMode>(null);
  const [invoiceIntent, setInvoiceIntent] = useState<{ type: "new"; partyId?: number } | { type: "view"; id: number } | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState<boolean>(() => isPrivacyRoute());
  const [profileBannerDismissedFor, setProfileBannerDismissedFor] = useState<number | null>(null);
  const [unlockedFor, setUnlockedFor] = useState<number | null>(() => {
    const saved = typeof sessionStorage !== "undefined" ? Number(sessionStorage.getItem("smartkhata-unlocked")) : 0;
    return saved > 0 ? saved : null;
  });
  const [undoToast, setUndoToast] = useState<{ label: string; undo: () => Promise<void> } | null>(null);
  const undoTimer = useRef<number | undefined>(undefined);
  const showUndo = (label: string, undo: () => Promise<void>) => {
    window.clearTimeout(undoTimer.current);
    setUndoToast({ label, undo });
    undoTimer.current = window.setTimeout(() => setUndoToast(null), 7000);
  };
  const [online, setOnline] = useState(() => (typeof navigator !== "undefined" ? navigator.onLine : true));
  const [pendingItems, setPendingItems] = useState<QueuedItem[]>(() => offlineQueue());
  const [pendingOpen, setPendingOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const pendingCount = pendingItems.length;
  const [appTheme, setAppThemeState] = useState<AppTheme>(() => {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem(THEME_KEY) : null;
    return APP_THEMES.some((x) => x.value === saved) ? (saved as AppTheme) : "hara";
  });
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem(LANG_KEY) : null;
    return isLang(saved) ? saved : "en"; // English is the common/default language
  });
  const [shopId, setShopIdState] = useState<number>(() => {
    const saved = typeof localStorage !== "undefined" ? Number(localStorage.getItem(SHOP_KEY)) : 0;
    return Number.isFinite(saved) && saved > 0 ? saved : 0;
  });
  const setAppTheme = (th: AppTheme) => { localStorage.setItem(THEME_KEY, th); setAppThemeState(th); };
  const setShopId = (id: number) => { localStorage.setItem(SHOP_KEY, String(id)); setShopIdState(id); };

  const me = useQuery({ queryKey: ["me", token], queryFn: () => api.me({ token: token ?? "" }), enabled: Boolean(token) });
  const account = me.data?.account ?? null;
  const currency = account?.currency ?? "PKR";

  const setLang = (l: Lang) => {
    localStorage.setItem(LANG_KEY, l);
    setLangState(l);
    if (token && account) {
      void api.updateLanguage({ token, language: l }).then(() => qc.invalidateQueries({ queryKey: ["me"] })).catch(() => {});
    }
  };

  // Account language wins after login (saved per user).
  useEffect(() => {
    if (account && isLang(account.language) && account.language !== lang) {
      localStorage.setItem(LANG_KEY, account.language);
      setLangState(account.language);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account?.id, account?.language]);

  useEffect(() => {
    if (token && me.data && !me.data.account) { localStorage.removeItem(TOKEN_KEY); setToken(null); }
  }, [token, me.data]);

  // Big font (saved per account) scales rem-based text.
  useEffect(() => {
    document.documentElement.style.fontSize = account?.bigFont ? "19px" : "";
    return () => { document.documentElement.style.fontSize = ""; };
  }, [account?.bigFont]);

  // First-login welcome guide.
  useEffect(() => {
    if (account && !account.guideSeen) setGuideOpen(true);
  }, [account?.id, account?.guideSeen]);

  // Each screen starts at the top (tab/module/party change must not
  // keep the previous screen's scroll position).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, module, partyId, privacyOpen]);

  // A loaded account proves the server is reachable, even when
  // navigator.onLine wrongly reports offline (some webviews do).
  useEffect(() => {
    if (account) setOnline(true);
  }, [account?.id]);

  // Offline status + queued entry sync. The queue lives in
  // localStorage (shim.tsx); flush on start, on reconnect, when the
  // app comes back to the foreground, and every 30s while pending.
  useEffect(() => {
    const refreshPending = () => setPendingItems(offlineQueue());
    const flush = () => {
      refreshPending();
      if (!token) return;
      setSyncing(true);
      void flushOfflineQueue(token).then(() => { refreshPending(); setSyncing(false); });
    };
    const onOnline = () => { setOnline(true); flush(); };
    const onOffline = () => setOnline(false);
    const onVisible = () => { if (document.visibilityState === "visible") flush(); };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener(OFFLINE_EVENT, refreshPending);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(() => { if (offlineQueue().length > 0) flush(); }, 30_000);
    flush();
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener(OFFLINE_EVENT, refreshPending);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [token]);

  // Optimistic cache patch for newly queued offline adds, so the
  // entry/customer/invoice is visible (with updated balance) before
  // it syncs. Items already queued at app start were patched into
  // the persisted cache when they were created.
  const seenQueueIds = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (seenQueueIds.current === null) {
      seenQueueIds.current = new Set(offlineQueue().map((item) => item.qid).filter(Boolean));
    }
    const onQueue = () => {
      const seen = seenQueueIds.current as Set<string>;
      for (const item of offlineQueue()) {
        if (!item.qid || seen.has(item.qid)) continue;
        seen.add(item.qid);
        patchOfflineCache(qc, token, item);
      }
    };
    window.addEventListener(OFFLINE_EVENT, onQueue);
    return () => window.removeEventListener(OFFLINE_EVENT, onQueue);
  }, [qc, token]);

  // Local cache so the app keeps showing data offline.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const cache = JSON.parse(raw) as Record<string, unknown>;
        for (const [key, data] of Object.entries(cache)) {
          try { qc.setQueryData(JSON.parse(key) as unknown[], data); } catch { /* ignore */ }
        }
      }
    } catch { /* ignore */ }
    const unsubscribe = qc.getQueryCache().subscribe(() => {
      try {
        const cache: Record<string, unknown> = {};
        for (const query of qc.getQueryCache().getAll()) {
          const key = JSON.stringify(query.queryKey);
          if (query.state.status === "success" && !/customerView|customerBalanceSearch|googleConfig/.test(key)) {
            cache[key] = query.state.data;
          }
        }
        localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      } catch { /* ignore */ }
    });
    return unsubscribe;
  }, [qc]);

  const handleToken = (tok: string) => {
    localStorage.setItem(TOKEN_KEY, tok);
    setToken(tok); setTab("home"); setModule(null); setPartyId(null);
    void qc.invalidateQueries();
  };
  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem("smartkhata-unlocked");
    setUnlockedFor(null);
    setToken(null); setTab("home"); setModule(null); setPartyId(null); setStaff(null);
    qc.clear();
  };
  const closeGuide = () => {
    setGuideOpen(false);
    if (token && account && !account.guideSeen) {
      void api.updateSettings({ token, guideSeen: true }).then(() => qc.invalidateQueries({ queryKey: ["me"] })).catch(() => {});
    }
  };
  const nav: Nav = (nextTab, nextModule) => {
    setTab(nextTab);
    setModule(nextModule ?? null);
    if (nextTab === "khata") setPartyId(null);
  };
  const goParty = (id: number) => { setPartyId(id); setTab("khata"); setModule(null); };
  const goInvoice = (id: number) => { setInvoiceIntent({ type: "view", id }); setTab("invoices"); setModule(null); };
  const quickInvoice = () => { setInvoiceIntent({ type: "new" }); setTab("invoices"); setModule(null); };
  const makeInvoiceFor = (id: number) => { setInvoiceIntent({ type: "new", partyId: id }); setTab("invoices"); setModule(null); };

  const ctxValue: AppCtx = {
    lang, setLang,
    t: (key, vars) => (vars ? fill(translate(lang, key), vars) : translate(lang, key)),
    money: (n) => moneyFmt(n, currency),
    currency, sym: currencySymbol(currency), country: account?.country ?? "PK",
    shopId, setShopId, staff, account,
    can: (key) => !staff || staff.permissions[key] === true,
    online,
    showUndo,
  };
  const t = ctxValue.t;
  const rtl = langMeta(lang).rtl;

  const tabs: { key: string; label: string; icon: ReactNode; active: boolean; onClick: () => void }[] = [
    { key: "home", label: t("home"), icon: <Home size={22} />, active: tab === "home", onClick: () => nav("home") },
    { key: "khata", label: t("khata"), icon: <BookOpenText size={22} />, active: tab === "khata", onClick: () => nav("khata") },
    { key: "qr", label: t("qrTitle"), icon: <QrCode size={22} />, active: tab === "more" && module === "qr", onClick: () => nav("more", "qr") },
    { key: "cash", label: t("cashShort"), icon: <Wallet size={22} />, active: tab === "more" && module === "cash", onClick: () => nav("more", "cash") },
    { key: "more", label: t("more"), icon: <Package size={22} />, active: tab === "more" && module !== "qr" && module !== "cash", onClick: () => nav("more") },
    { key: "profile", label: t("profile"), icon: <UserRound size={22} />, active: tab === "profile", onClick: () => nav("profile") },
  ];

  return (
    <Ctx.Provider value={ctxValue}>
      <div id="smartkhata-root" data-theme={appTheme} data-appearance={account?.appearance ?? "system"} data-big-font={account?.bigFont ? "true" : "false"} dir={rtl ? "rtl" : "ltr"} lang={lang} className="sk-app-bg min-h-dvh bg-[var(--bg)] text-[var(--text)]">
        <SafeAreaTopScrim backgroundColor="var(--bg)" />
        <div className="sticky top-0 z-40">
        {(!online || pendingCount > 0) && account && (
          <div className="flex items-center justify-center gap-2 bg-[#92400e] px-4 py-2 text-center text-sm font-semibold text-white">
            <WifiOff size={16} className="shrink-0" />
            <button type="button" onClick={() => setPendingOpen(true)} className="underline-offset-2 hover:underline">
              {!online ? t("offline") : "Online"}
              {pendingCount > 0 ? ` • ${pendingCount} pending sync` : ""}
            </button>
            {pendingCount > 0 && (
              <button type="button" disabled={syncing}
                onClick={() => { if (!token) return; setSyncing(true); void flushOfflineQueue(token).then(() => { setPendingItems(offlineQueue()); setSyncing(false); }); }}
                className="flex shrink-0 items-center gap-1 rounded-lg bg-white/20 px-2.5 py-1 text-xs font-bold disabled:opacity-60">
                <RefreshCw size={13} className={syncing ? "animate-spin" : ""} /> Sync now
              </button>
            )}
          </div>
        )}
        </div>
        {staff && account && (
          <div className="flex items-center justify-center gap-3 bg-[var(--surface-alt)] px-4 py-2 text-sm font-semibold text-[var(--text)]">
            <ShieldCheck size={16} /> {staff.name}
            <button type="button" onClick={() => setStaff(null)} className="text-[var(--red)]">{t("logout")}</button>
          </div>
        )}
        {privacyOpen ? (
          <PrivacyPage onClose={() => setPrivacyOpen(false)} />
        ) : !token || (me.data && !account) ? (
          <AuthScreen onToken={handleToken} appTheme={appTheme} setAppTheme={setAppTheme} onShowPrivacy={() => setPrivacyOpen(true)} />
        ) : !account ? (
          <Splash error={me.isError} onRetry={() => void me.refetch()} onLogout={handleLogout} />
        ) : account.hasAppPin && unlockedFor !== account.id ? (
          <PinLock token={token} account={account}
            onUnlock={() => { sessionStorage.setItem("smartkhata-unlocked", String(account.id)); setUnlockedFor(account.id); }}
            onLogout={handleLogout} />
        ) : (
          <>
            <main className="mx-auto w-full max-w-2xl px-4 pb-44 pt-4">
              {tab === "home" && account.googleLinked && (!account.phone || !account.shopName)
                && profileBannerDismissedFor !== account.id
                && (typeof localStorage === "undefined" || localStorage.getItem(`smartkhata-profile-banner-${account.id}`) !== "dismissed") && (
                <div className="mb-4 flex items-start gap-3 rounded-3xl bg-[var(--amber-bg)] p-4 ring-1 ring-[var(--border)]" role="status">
                  <Store size={20} className="mt-0.5 shrink-0 text-[var(--amber)]" />
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-bold text-[var(--text)]">{t("completeProfileTitle")}</p>
                    <p className="mt-0.5 text-sm text-[var(--dim)]">{t("profileDetailsOptional")}</p>
                    <button type="button" onClick={() => nav("profile")} className="mt-2 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-sm font-semibold text-[var(--accent-ink)]">{t("addInProfile")}</button>
                  </div>
                  <button type="button" aria-label={t("close")} onClick={() => { localStorage.setItem(`smartkhata-profile-banner-${account.id}`, "dismissed"); setProfileBannerDismissedFor(account.id); }}
                    className="shrink-0 rounded-full p-1.5 text-[var(--dim)]"><X size={18} /></button>
                </div>
              )}
              {tab === "home" && <Dashboard token={token} account={account} goParty={goParty} nav={nav} goInvoice={goInvoice} quickInvoice={quickInvoice} />}
              {tab === "khata" && (partyId !== null
                ? <PartyDetail token={token} partyId={partyId} account={account} back={() => setPartyId(null)} nav={nav} goInvoice={goInvoice} makeInvoice={makeInvoiceFor} />
                : <KhataList token={token} account={account} goParty={goParty} />)}
              {tab === "invoices" && <Invoices token={token} account={account} intent={invoiceIntent} clearIntent={() => setInvoiceIntent(null)} />}
              {tab === "ai" && <Assistant token={token} account={account} nav={nav} />}
              {tab === "more" && <More token={token} account={account} nav={nav} module={module} setModule={setModule} goParty={goParty} staff={staff} setStaff={setStaff} />}
              {tab === "profile" && <Profile token={token} account={account} nav={nav} onLogout={handleLogout} appTheme={appTheme} setAppTheme={setAppTheme}
                onShowGuide={() => setGuideOpen(true)}
                onLockNow={() => { sessionStorage.removeItem("smartkhata-unlocked"); setUnlockedFor(null); }}
                onPinSet={() => { sessionStorage.setItem("smartkhata-unlocked", String(account.id)); setUnlockedFor(account.id); }}
                onShowPrivacy={() => setPrivacyOpen(true)} />}
            </main>
            <button type="button" aria-label={t("aiAssistant")} aria-current={tab === "ai" ? "page" : undefined}
              onClick={() => nav("ai")}
              className="brand-band fixed bottom-safe-offset-24 end-4 z-30 flex h-14 w-14 items-center justify-center rounded-full shadow-xl ring-2 ring-[var(--brand-gold)]">
              <Sparkles size={26} className="text-[var(--brand-gold-soft)]" />
            </button>
            <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 pb-safe">
              <div className="sk-nav mx-auto mb-3 grid max-w-2xl grid-cols-6 rounded-[2rem] bg-[var(--surface)] px-2 py-2 max-sm:mx-3">
                {tabs.map((x) => (
                  <button key={x.key} type="button" aria-label={x.label} aria-current={x.active ? "page" : undefined}
                    onClick={x.onClick}
                    className={`flex min-w-0 flex-col items-center gap-0.5 rounded-3xl px-0.5 py-2 text-[11px] font-bold ${x.active ? "sk-nav-active" : "text-[var(--dim)]"}`}>
                    {x.icon}<span className="max-w-full truncate">{x.label}</span>
                  </button>
                ))}
              </div>
            </nav>
            {pendingOpen && (
              <Sheet title={`Pending sync (${pendingCount})`} onClose={() => setPendingOpen(false)}>
                <p className="text-sm text-[var(--dim)]">{t("queuedOffline")}. Ye entries phone mein save hain — internet ate hi khud server par chali jayengi, koi entry gayab nahi hogi.</p>
                <div className="mt-3 space-y-2">
                  {pendingItems.map((item) => (
                    <div key={item.qid ?? `${item.type}-${item.createdAt}`} className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--surface)] px-4 py-3 ring-1 ring-[var(--border)]">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-[var(--text)]">{pendingLabel(item)}</span>
                        <span className="block text-xs text-[var(--dim)]">{String(item.args?.date ?? item.date ?? "")}</span>
                      </span>
                      {typeof item.args?.amount === "number" && (
                        <span className="shrink-0 font-bold tabular-nums text-[var(--amber)]">{moneyFmt(item.args.amount as number, currency)}</span>
                      )}
                    </div>
                  ))}
                  {pendingCount === 0 && <p className="text-sm font-semibold text-[var(--accent)]">Sab sync ho gaya ✓</p>}
                </div>
                {pendingCount > 0 && (
                  <button type="button" disabled={syncing}
                    onClick={() => { if (!token) return; setSyncing(true); void flushOfflineQueue(token).then(() => { setPendingItems(offlineQueue()); setSyncing(false); }); }}
                    className={`${primaryBtn} mt-4 disabled:opacity-60`}>
                    <RefreshCw size={17} className={syncing ? "animate-spin" : ""} /> Sync now
                  </button>
                )}
              </Sheet>
            )}
            {guideOpen && <WelcomeGuide onClose={closeGuide} />}
            {undoToast && (
              <div className="fixed inset-x-0 bottom-44 z-50 flex justify-center px-4" role="status">
                <div className="flex items-center gap-3 rounded-2xl bg-[#14201a] px-4 py-3 text-white shadow-xl ring-1 ring-white/20">
                  <Check size={18} className="shrink-0 text-emerald-300" />
                  <span className="font-medium">{undoToast.label}</span>
                  <button type="button" onClick={() => { const u = undoToast.undo; setUndoToast(null); void u().catch(() => {}); }}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 font-bold text-amber-300">
                    <Undo2 size={16} /> {t("undo")}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Ctx.Provider>
  );
}
