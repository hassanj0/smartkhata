/* SmartKhata Privacy Policy — single source of truth.
   Shown in-app (login/signup footer + Profile), served publicly at
    https://smartkhata.site/privacy by the standalone server, shown in
   the SmartKhata Android app, and copied into the Play Store pack.
   Keep all copies in sync. */

export const PRIVACY_CONTACT_EMAIL = "sheikhmohsan20@gmail.com";
export const PRIVACY_UPDATED = "15 December 2026";
export const PRIVACY_URL = "https://smartkhata.site/privacy";

export type PrivacySection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    heading: "Roman Urdu summary (short mein)",
    paragraphs: [
      "SmartKhata aap ka khata aur invoice data sirf aap ke apne account mein rakhta hai — doosra user aap ka data nahi dekh sakta. Hum aap ka data bechte nahi hain aur ads ke liye istemal nahi karte. Google se login, AI (Gemini), email (Brevo) aur WhatsApp share sirf tab hota hai jab aap khud woh feature istemal karein. Account ya data delete karwana ho to neeche diye gaye email par likh dein. Ye policy SmartKhata website aur Android app dono par lagu hai — dono me wahi account aur wahi data khulta hai.",
    ],
  },
  {
    heading: "1. Who we are",
    paragraphs: [
      `SmartKhata is a digital khata (ledger) and invoicing app for shopkeepers, wholesalers, traders and manufacturers. This policy explains what data SmartKhata collects, why, and the choices you have. It covers the SmartKhata website at smartkhata.site and the SmartKhata Android app; both open the same account and the same data. For any privacy question or request, contact us at ${PRIVACY_CONTACT_EMAIL}.`,
    ],
  },
  {
    heading: "2. Data we collect",
    bullets: [
      "Account data you enter: your name, email (Gmail) address, mobile number, shop/business name, business type and details, purpose, city, country, language, currency, and — only if you save them — tax/VAT number and payment details such as Easypaisa/JazzCash numbers, bank name, account title and IBAN.",
      "Business data you create in the app: customers and suppliers (name, phone, address, note and photo if you upload one), khata entries and balances, invoices and quotations, stock items, cash book and daily expense entries, staff records, payment requests, business card details and financing applications.",
      "Photos and files you choose to add: a customer/supplier photo you upload, and a bill photo you send to the AI bill-photo feature. Invoice/khata PDFs you generate for download or WhatsApp sharing.",
      "Technical data needed to run the service: your login session, language/theme/appearance preferences, a daily AI usage count, and an offline cache of your own recent data stored on your device so the app keeps working without internet.",
      "Passwords, app PINs, staff PINs and password-reset codes are never stored in plain text — only salted hashes are kept.",
    ],
  },
  {
    heading: "3. How your data is used",
    bullets: [
      "To provide the features you use: khata, invoices, stock, cash book, daily expense, reports, QR payment details, reminders, customer balance view and the AI assistant.",
      "To keep your account secure and to send account emails you ask for, such as a welcome email and a forgot-password code.",
      "We do not sell your data. We do not use your business data for advertising, and SmartKhata shows no ads.",
    ],
  },
  {
    heading: "4. Where your data is stored and who can see it",
    paragraphs: [
      "Your data is stored in the SmartKhata database on our hosting server. Every account's data is separate: all records are tied to your account, and other users cannot see your customers, balances, invoices or any other business data. Only you (and staff you give a staff PIN to, within the permissions you set) can access your account's data.",
      "Two sharing features work by link/code, so share them only with the intended person: (1) a customer balance code lets that customer view their own balance without logging in; (2) a shared invoice/khata PDF link can be opened by anyone who has the link until it expires (links expire after 7 days, and only your most recent shared PDFs are kept).",
    ],
  },
  {
    heading: "5. Google sign-in",
    paragraphs: [
      "If you choose \"Continue with Google\", Google confirms your identity to us and we receive your Google name, email address and Google account ID to create or open your SmartKhata account. We never receive your Google password. Signing up with email and password instead is always available.",
    ],
  },
  {
    heading: "6. AI assistant (Google Gemini)",
    paragraphs: [
      "SmartKhata's AI features (assistant chat, voice entry and bill-photo extraction) are powered by Google Gemini using one app-level API key set by the app owner. When you use an AI feature, the text you type or speak, the bill photo you provide, and the relevant summary of your own business data needed to answer are sent to Google Gemini to generate the reply. AI is only used when you tap an AI feature. Please do not enter passwords, PINs or full bank card numbers into the AI chat.",
      "Voice entry uses your browser/device speech recognition, which may process your voice under that provider's own privacy terms; the resulting text is then handled as described above. The barcode scanner uses your camera only to read the code on screen; camera images are not stored.",
    ],
  },
  {
    heading: "7. Email (Brevo / Resend)",
    paragraphs: [
      "Account emails — the welcome email and forgot-password codes — are sent through our email provider (Brevo, or Resend if configured instead). The provider receives your email address and the message content needed to deliver that email. We do not send marketing email.",
    ],
  },
  {
    heading: "8. WhatsApp, printing and sharing",
    paragraphs: [
      "When you tap Share on WhatsApp, Download PDF or Print, the invoice/khata PDF is created for you and shared only where you choose. SmartKhata does not message your customers by itself; every WhatsApp share is started by you.",
    ],
  },
  {
    heading: "9. Financing and credit check",
    paragraphs: [
      "Financing screens only save your application; no loan is approved in the app and no bank or credit-bureau check is performed. The customer credit score is calculated only from your own khata data inside your account.",
    ],
  },
  {
    heading: "10. Price and payments",
    paragraphs: [
      "SmartKhata is free for everyone — no registration fee and no monthly subscription. There are no in-app purchases, and SmartKhata does not collect or store card details. Payment details you save (Easypaisa/JazzCash/bank/IBAN) are shown on your invoices and QR only so your customers can pay you directly.",
    ],
  },
  {
    heading: "11. Data retention and deletion",
    paragraphs: [
      "Your data stays in your account until you delete it or ask us to delete your account. You can delete customers, entries and invoices in the app (Recycle Bin items can be permanently deleted) and edit your profile details anytime in Profile.",
      `To request deletion of your account and all its data, email us at ${PRIVACY_CONTACT_EMAIL} from your account email address. We will verify the request and delete the account and its data within 30 days. Deleting the Android app from your phone does not delete your account or its data — to delete the account itself, email us as above.`,
    ],
  },
  {
    heading: "12. Children",
    paragraphs: [
      "SmartKhata is a business tool for adults and is not directed at children. We do not knowingly collect data from children.",
    ],
  },
  {
    heading: "13. Security",
    paragraphs: [
      "We protect accounts with hashed passwords and PINs, per-account data isolation, and login sessions. No online service can guarantee perfect security, so please use a strong password and do not share your login, staff PINs, customer codes or PDF links with people you do not trust.",
    ],
  },
  {
    heading: "14. Changes to this policy",
    paragraphs: [
      `If this policy changes, the updated version will be posted at ${PRIVACY_URL} with a new "Last updated" date.`,
    ],
  },
  {
    heading: "15. Contact",
    paragraphs: [
      `Questions, corrections or deletion requests: ${PRIVACY_CONTACT_EMAIL}`,
    ],
  },
];
