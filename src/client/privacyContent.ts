/* SmartKhata Privacy Policy — single source of truth.
   English only, and it intentionally contains no personal email
   address: users reach the developer through the developer contact
   details shown on SmartKhata's Google Play store listing.
   Shown in-app (login/signup footer + Profile), served publicly at
   https://smartkhata.site/privacy by the standalone server, and
   copied into the Android / Play Store files. Keep all copies in sync. */

export const PRIVACY_UPDATED = "15 December 2026";
export const PRIVACY_URL = "https://smartkhata.site/privacy";

export type PrivacySection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    heading: "1. Introduction",
    paragraphs: [
      "SmartKhata is a digital ledger (khata) and invoicing app for shopkeepers, wholesalers, traders and manufacturers. This Privacy Policy explains what information SmartKhata collects, why it is collected, how it is used and shared, how long it is kept, and the choices you have. It applies to the SmartKhata Android app and the SmartKhata website.",
      "In short: your ledger and invoice data stays in your own account, other users cannot see it, we do not sell your data, SmartKhata shows no ads, and features such as Google sign-in, the AI assistant and WhatsApp sharing run only when you choose to use them.",
    ],
  },
  {
    heading: "2. Information we collect",
    bullets: [
      "Account information you enter: your name, email address, mobile number, shop or business name, business type and details, purpose, city, business address, country, language and currency. Only if you choose to save them: your tax or VAT number and payment details such as Easypaisa or JazzCash numbers, bank name, account title and IBAN.",
      "Business records you create in the app: customers and suppliers (name, phone number, address, note and a photo if you upload one), ledger entries and balances, invoices and quotations, stock items, cash book and daily expense entries, staff records, payment requests, business card details and financing applications.",
      "Photos and files you choose to add: a customer or supplier photo you upload, a bill photo you send to the AI bill-photo feature, and invoice or ledger PDFs you generate for download or sharing.",
      "Technical information needed to run the service: your login session, language, theme and appearance preferences, a daily AI usage count, and an offline cache of your own recent data stored on your device so the app can keep working without internet. Our hosting server may also process standard connection information, such as your IP address, to deliver the service and keep it secure.",
      "Passwords, app PINs, staff PINs and password-reset codes are never stored in plain text. Only salted hashes are kept.",
      "SmartKhata does not collect your precise location, does not read your phone contacts, call logs or messages, and contains no advertising or analytics tracking SDKs.",
    ],
  },
  {
    heading: "3. How we use your information",
    bullets: [
      "To provide the features you use: ledger, invoices, quotations, stock, cash book, daily expenses, reports, QR payment details, reminders, the customer balance view and the AI assistant.",
      "To create and secure your account, keep you signed in, and send account emails you ask for, such as a welcome email and a forgot-password code.",
      "To operate, protect and fix the service, for example by limiting daily AI requests and preventing misuse.",
      "We do not sell your data. We do not use your business data for advertising, and SmartKhata shows no ads and sends no marketing email.",
    ],
  },
  {
    heading: "4. Where your data is stored and who can see it",
    paragraphs: [
      "Your data is stored in the SmartKhata database on our hosting server and is sent between your device and the server over an encrypted HTTPS connection. Every account's data is separate: all records are tied to your account, and other users cannot see your customers, balances, invoices or any other business data. Only you, and staff you give a staff PIN to within the permissions you set, can access your account's data.",
      "Two sharing features work by link or code, so share them only with the intended person: (1) a customer balance code lets that customer view their own balance without logging in; (2) a shared invoice or ledger PDF link contains a random, hard-to-guess code, but anyone who has the link can open that PDF. Only your most recent shared PDFs are kept on the server and older ones are removed.",
    ],
  },
  {
    heading: "5. When information is shared with service providers",
    paragraphs: [
      "We share information only with the service providers needed to run a feature you use, as described in sections 6 to 9, and with our hosting provider that stores the SmartKhata database and files. We may also disclose information if required by law, or to protect the rights, safety and security of SmartKhata, its users or the public. We never sell personal or business data.",
    ],
  },
  {
    heading: "6. Google sign-in",
    paragraphs: [
      "If you choose \"Continue with Google\", Google confirms your identity to us and we receive your Google name, email address and Google account ID to create or open your SmartKhata account. We never receive your Google password. Signing up with an email address and password instead is always available.",
    ],
  },
  {
    heading: "7. AI assistant (Google Gemini)",
    paragraphs: [
      "SmartKhata's AI features (assistant chat, voice entry and bill-photo extraction) are powered by Google Gemini. When you use an AI feature, the text you type or speak, the bill photo you provide, and the relevant summary of your own business data needed to answer (for example customer balances, recent ledger entries and recent invoices) are sent to Google Gemini to generate the reply. AI is used only when you tap an AI feature. Please do not enter passwords, PINs or full bank card numbers into the AI chat.",
      "Voice entry uses your browser or device speech recognition where available, which may process your voice under that provider's own privacy terms; the resulting text is then handled as described above. The barcode scanner uses your camera only to read the code on screen, and camera images from the scanner are not stored.",
    ],
  },
  {
    heading: "8. Account email (Brevo / Resend)",
    paragraphs: [
      "Account emails, such as the welcome email and forgot-password codes, are sent through our email provider (Brevo, or Resend if configured instead). The provider receives your email address and the message content needed to deliver that email.",
    ],
  },
  {
    heading: "9. WhatsApp, printing and sharing",
    paragraphs: [
      "When you tap Share on WhatsApp, Download PDF or Print, the invoice or ledger PDF is created for you and shared only where you choose. SmartKhata does not message your customers by itself; every WhatsApp share is started by you, and WhatsApp handles that message under its own privacy policy.",
    ],
  },
  {
    heading: "10. App permissions",
    bullets: [
      "Internet and network state: to load SmartKhata, sync your account and show an offline message when there is no connection.",
      "Camera: only when you open the barcode scanner, and only after you allow it. Scanner images are not stored.",
      "Photos and files: only the photo or file you pick yourself, for example a customer photo or a bill photo.",
    ],
  },
  {
    heading: "11. Financing and credit check",
    paragraphs: [
      "Financing screens only save your application; no loan is approved in the app, no money is transferred by SmartKhata, and no bank or credit-bureau check is performed. The customer credit score is calculated only from your own ledger data inside your account.",
    ],
  },
  {
    heading: "12. Price and payments",
    paragraphs: [
      "SmartKhata is free for everyone, with no registration fee and no monthly subscription. There are no in-app purchases, and SmartKhata does not collect or store payment card details. Payment details you save (Easypaisa, JazzCash, bank or IBAN) are shown on your invoices and QR code only so your customers can pay you directly.",
    ],
  },
  {
    heading: "13. Data retention and deletion",
    paragraphs: [
      "Your data stays in your account until you delete it or ask us to delete your account. You can delete customers, entries and invoices in the app (Recycle Bin items can be permanently deleted) and edit your profile details at any time in Profile. Password-reset codes expire after a short time, and only your most recent shared PDFs are kept.",
      "To request deletion of your account and all of its data, contact the developer using the developer contact details shown on SmartKhata's Google Play store listing, and tell us the email address of the account. We will verify that the request is really yours and then delete the account and its data within 30 days, except where we must keep a limited record to meet a legal obligation. Deleting the app from your phone removes the offline cache on that device, but it does not by itself delete your account on the server.",
    ],
  },
  {
    heading: "14. Your choices",
    bullets: [
      "You can view and correct your profile and business records in the app at any time.",
      "You can use SmartKhata without Google sign-in, without the AI features and without WhatsApp sharing.",
      "You can refuse or later turn off the camera permission in your device settings; only the barcode scanner needs it.",
      "You can ask for your account and its data to be deleted, as described in section 13.",
    ],
  },
  {
    heading: "15. Children",
    paragraphs: [
      "SmartKhata is a business tool for adults and is not directed at children. We do not knowingly collect data from children. If you believe a child has created an account, contact the developer using the developer contact details shown on SmartKhata's Google Play store listing and we will delete it.",
    ],
  },
  {
    heading: "16. Security",
    paragraphs: [
      "We protect accounts with hashed passwords and PINs, per-account data isolation, login sessions and encrypted HTTPS connections. No online service can guarantee perfect security, so please use a strong password and do not share your login, staff PINs, customer codes or PDF links with people you do not trust.",
    ],
  },
  {
    heading: "17. Changes to this policy",
    paragraphs: [
      `If this policy changes, the updated version will be posted at ${PRIVACY_URL} with a new \"Last updated\" date. Continuing to use SmartKhata after a change means you accept the updated policy.`,
    ],
  },
  {
    heading: "18. Contact",
    paragraphs: [
      "For privacy questions, corrections or account deletion requests, contact the SmartKhata developer using the developer contact details shown on SmartKhata's Google Play store listing. Please include the email address of your SmartKhata account so we can find and verify it. Never send your password or PIN.",
    ],
  },
];
