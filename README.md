# SmartKhata — Hostinger par deploy karne ki guide

Ye wohi SmartKhata app hai (khata, invoice, customer system, 28 units + custom
unit, bilkul free — No registration fee • No monthly subscription,
sab features sab users ke liye khule, WhatsApp par PDF share, Logo 1, Forgot Password (email code) + Forgot PIN (email code / account password / Google) + welcome email, aur Gmail se
"Continue with Google" signup/login). Login ke baad Customer Balance View mein
customer ka **naam likh kar** (ya number/code) balance dekh sakte ho — baghair
login ke sirf customer code chalta hai. **Daily Expense** (roz ka kharcha)
date-wise add hota hai aur Cash Out mein aik hi dafa count hota hai. Koi Try Demo
nahi, koi POS nahi.

ZIP ke andar app pehle se bani hui hai (`public/` + `server.js`). Hostinger par
sirf upload + settings karni hain, code build nahi karna.

> **Zaroori baat:** Ye nayi hosting par fresh database se shuru hogi. Muse
> wali app ke purane accounts/data is ZIP mein nahi hain (passwords aur data
> ZIP mein dalna safe nahi hota). Hosting par sab se pehle **aap khud signup
> karo ge** — pehla account hi owner banta hai. Is liye app ka link
> kisi ko dene se pehle apna account bana lena.

---

## Step 1 — MySQL database banao (recommended)

1. Hostinger **hPanel** kholo.
2. **Databases → MySQL Databases** par jao.
3. Naya database banao (maslan `smartkhata`) aur ek database user banao,
   mazboot password rakho.
4. Database name, user name aur password note kar lo — Step 4 mein chahiye
   honge. Password kisi ko mat bhejo, chat mein bhi nahi.

> Agar MySQL na use karna chaho to app SQLite file (`data/smartkhata.db`)
> mein bhi chalti hai, lekin us ke liye **Node.js 22 ya us se naya** version
> select karna hoga. Zyada users ke liye MySQL hi behtar hai.

## Step 2 — Web App deploy karo

1. hPanel mein **Websites → Add Website** par click karo.
2. **Deploy Web App** (ya "Node.js Web App") choose karo.
3. Apna **domain ya subdomain** select karo (maslan `app.smartkhata.pk` ya
   jo domain hosting ke saath hai). Subdomain banana ho to pehle
   **Domains → Subdomains** se bana lo.
4. **Upload ZIP** choose karke `SmartKhata-Hostinger-Deploy.zip` upload karo.
5. **Node.js version:** 20 ya 22 select karo (22 best hai).
6. Settings mein ye rakho:
   - **Start command / Entry file:** `server.js` (ya `npm start`)
   - **Build command:** khali chhoro — app prebuilt hai. Agar lazmi mange to
     `npm run build` likh do, wo sirf message print karta hai.
   - **Output / root folder:** khali / default (ZIP ki root hi app hai).

## Step 3 — Environment variables dalo

Web App ki settings mein **Environment Variables** mein ye dalo
(values apni Step 1 wali):

| Name | Value |
| --- | --- |
| `DB_HOST` | `localhost` (hPanel MySQL page par jo host likha ho, wohi) |
| `DB_PORT` | `3306` |
| `DB_NAME` | tumhara database name |
| `DB_USER` | tumhara database user |
| `DB_PASSWORD` | tumhara database password |
| `GEMINI_API_KEY` | (optional) apni Gemini API key — ya app ke andar owner Profile se save kar lo, dono mein se ek hi kaafi hai |
| `GOOGLE_CLIENT_ID` | (optional) Google login ke liye OAuth Client ID — Step 7 dekho; ya app ke andar owner Profile se save kar lo |
| `BREVO_API_KEY` | (optional) Forgot Password + welcome email ke liye Brevo API key — Step 8 dekho; ya app ke andar owner Profile se save kar lo |
| `EMAIL_FROM` | (optional) Verified sender, maslan `SmartKhata <no-reply@tumhara-domain.com>` |
| `RESEND_API_KEY` | (optional) Brevo ki jagah Resend use karna ho to uski API key |

`PORT` dalne ki zaroorat nahi — Hostinger khud deta hai, app
`process.env.PORT` par sunti hai.

## Step 4 — Deploy / Restart karo

1. **Deploy** (ya Save + Restart) dabao. Pehli dafa `npm install` chalega
   (sirf `mysql2` package), phir app start hogi. Tables database mein khud
   ban jayengi — alag se SQL chalane ki zaroorat nahi.
2. Browser mein apna domain kholo. SmartKhata login screen aani chahiye,
   upar "No registration fee • No monthly subscription" likha hoga.
   **Nayi file confirm karne ke liye login screen ke sab se neeche
   `SmartKhata v2027.01.02` likha ana chahiye** — agar ye na aye to purani
   file chal rahi hai, ZIP dobara upload karke Deploy dabao. Login tab par
   **Forgot password?** bhi nazar ana chahiye.
3. Check karna ho to `https://tumhara-domain/health` kholo —
   `{"ok":true,"app":"SmartKhata","version":"v2027.01.02","database":"mysql"}`
   ana chahiye.

## Step 5 — SSL (https) on karo

1. hPanel mein **Security → SSL** par jao.
2. Apne domain/subdomain ke liye free SSL certificate install karo aur
   **Force HTTPS** on kar do.
3. HTTPS zaroori hai taake login safe rahe aur WhatsApp par PDF file
   direct share ho (file share sirf https par chalta hai).

## Step 6 — Pehla account (owner) banao

1. App kholo aur **Sign Up** se apna account banao (Gmail, mobile, shop
   name, business type). Yehi owner account hoga.
2. Profile mein ja kar:
   - **Owner: Gemini API Key** mein apni Gemini key save karo (agar
     environment variable mein nahi dali). Ek hi key sab users ke AI ke
     liye chalegi; key kisi user ko nazar nahi ati.
   - Easypaisa/JazzCash/bank details save karo.
3. SmartKhata sab ke liye bilkul free hai — No registration fee •
   No monthly subscription. Koi plan ya payment setup nahi karna.

## Step 7 — Google (Gmail) login on karo — "Continue with Google"

App mein Gmail se direct signup/login ka button hai. Isay on karne ke liye
ek dafa apna **Google Cloud OAuth Client ID** banana hoga (free hai).
Client ID public ID hoti hai, password/secret nahi — **client secret ki
zaroorat nahi, aur apna Google password kisi ko mat do.**

1. Browser mein **console.cloud.google.com** kholo aur apne Gmail se
   login karo.
2. Upar project selector se **New Project** banao, naam `SmartKhata`
   rakho, Create karo. Phir wahi project select karo.
3. Left menu se **APIs & Services → OAuth consent screen** kholo:
   - User type: **External** → Create.
   - App name: `SmartKhata`, user support email: apna Gmail.
   - Developer contact email: apna Gmail. Save and Continue.
   - Scopes par kuch add karne ki zaroorat nahi — Save and Continue.
   - Test users mein apna Gmail add karke Save karo (shuru mein sirf
     test users login kar sakenge; sab users ke liye baad mein
     **Publish app** kar dena).
4. **APIs & Services → Credentials → Create Credentials → OAuth client
   ID** kholo:
   - Application type: **Web application**, naam `SmartKhata Web`.
   - **Authorized JavaScript origins** mein apni app ka address add
     karo — sirf domain, path nahi. Maslan:
     - `https://app.smartkhata.pk` (jo bhi tumhara domain/subdomain hai)
     - Agar `www` bhi use hota hai to `https://www.tumhara-domain` bhi
       add karo.
   - **Authorized redirect URIs** khali chhoro — is app ko redirect ki
     zaroorat nahi (button wala login hai).
   - Create dabao. Ek **Client ID** milega jo
     `.apps.googleusercontent.com` par khatam hota hai — copy kar lo.
5. Client ID app mein dalo — dono mein se **ek** tareeqa:
   - **App ke andar (asaan):** owner account se login karke
     **Profile → Owner: Google Login** mein Client ID paste
     karke **Save Client ID** dabao.
   - **Hosting par:** hPanel Web App ke Environment Variables mein
     `GOOGLE_CLIENT_ID` = tumhara Client ID dal kar Restart karo.
6. App logout karke login screen kholo — **Continue with Google**
   button se apna Gmail choose karo. Google se signup **direct** hoga:
   user seedha app mein chala jayega, koi form nahi rukega. Mobile
   number optional hai aur shop/business ka naam baad mein Profile
   se add/change ho sakta hai (shuru mein Google wala naam shop name
   ban jata hai). Manual Sign Up form pehle ki tarah pura bhara jata
   hai. Jis Gmail se pehle password wala account bana tha, Google
   login usi account mein le jayega — duplicate account nahi banega.

> Jab tak Client ID na dalo, button par "Google login is being set up"
> wala note ayega aur Gmail + password wala login hamesha ki tarah
> chalta rahega. Google login ke liye site par **HTTPS (SSL)** on hona
> zaroori hai (Step 5), warna Google button kaam nahi karega.
> Origin mismatch ka error aye to matlab Step 4 mein jo domain dala
> tha, app us se alag address par khuli hai — sahi `https://domain`
> add karo (path ya akhir mein `/` mat lagao).

---

## Step 8 — Email on karo (Forgot Password code + welcome email) — Brevo

Password bhoolne par user ko email par 6-digit code jata hai, aur naye
signup par welcome email. Is ke liye **Brevo** (free: roz 300 email)
lagana hai. Jab tak ye na lagao, Forgot Password par setup note ayega
aur koi email nahi jayegi — baaki app bilkul chalti rahegi.

1. **brevo.com** par free account banao (apne Gmail se).
2. Brevo mein **Senders & IP** mein apna sender email/domain verify
   karo (domain hai to domain verify karna best hai; warna apna email
   sender ke tor par verify kar lo).
3. Brevo mein **SMTP & API → API Keys → Generate a new API key** se
   API key banao aur copy kar lo.
4. Key app mein dalo — dono mein se **ek** tareeqa:
   - **App ke andar (asaan):** owner account se login karke
     **Profile → Owner: Email** mein provider **Brevo** rakho, sender
     email (jo Brevo mein verify kiya) aur API key paste karke
     **Save Email Settings** dabao. Phir **Send test email to me**
     dabakar check kar lo ke email aati hai.
   - **Hosting par:** hPanel Web App ke Environment Variables mein
     `BREVO_API_KEY` = tumhari key aur `EMAIL_FROM` =
     `SmartKhata <no-reply@tumhara-domain.com>` dal kar Restart karo.
5. **API key kisi ko mat bhejo, chat mein bhi nahi** — seedha app ya
   hPanel mein dalo. Key app mein kabhi show nahi hoti.

Code 15 minute valid hota hai, ek dafa use hota hai, aur password
change hote hi sab purane login session band ho jate hain. Google se
signup wale user Continue with Google se bhi aa sakte hain, ya isi
code se password set kar sakte hain. (Resend bhi supported hai:
provider Resend choose karke uski key dal do, ya `RESEND_API_KEY`
variable use karo.)

---

## Roz ka khayal / backup

- **Database backup:** hPanel → Databases → phpMyAdmin ya Backups se
  waqtan fawaqtan MySQL backup le liya karo.
- **Photos/PDFs:** Customer photos aur share ki gayi PDFs app folder ke
  `data/` folder mein save hoti hain. Redeploy/zip dobara upload karte
  waqt `data/` folder delete na karo, warna photos/PDF links khatam ho
  jayenge. (Khata/invoice ka asal data MySQL mein rehta hai.)
- `server.js` ke saath wali `app.mjs` + `chunk-*.mjs` files delete mat
  karo — server unhi se chalta hai.
- App update karna ho to nayi ZIP upload karke redeploy karo; database aur
  `data/` folder waisa hi rahega, users ka data nahi urega.

## Masla aye to

- **App start nahi hoti / 503:** Web App ke logs dekho. Aam wajah ghalat
  `DB_NAME`/`DB_USER`/`DB_PASSWORD` hoti hai. Values dobara check karke
  Restart karo.
- **`ERR_REQUIRE_ASYNC_MODULE` error:** Ye purani ZIP ka masla tha
  (entry file ES module thi, Hostinger usay `require()` se load karta
  hai). Is ZIP mein fix hai — `server.js` CommonJS hai. Nayi ZIP dobara
  upload karke redeploy/Restart karo, environment variables wohi rakho,
  database/data delete nahi hoga.
- **`/health` mein `"database":"sqlite"` araha hai:** Matlab DB wale
  environment variables nahi mile. Step 3 dobara check karo (naam bilkul
  wohi hon: `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`).
- **SQLite mode mein error:** Node version 22+ select karo, ya MySQL
  variables dal do (recommended).
- **Google button par setup note / origin error:** Step 7 dobara check
  karo — Client ID save hai, Authorized JavaScript origins mein bilkul
  wohi `https://domain` hai jis par app khulti hai, aur SSL on hai.
- **Forgot Password code nahi aa raha:** Step 8 check karo — Brevo key
  save hai, sender Brevo mein verified hai, aur Profile → Owner: Email
  se test email aati hai. User ko spam folder bhi check karne ko kaho.
- **AI jawab nahi de raha:** Gemini key save hai ya nahi check karo
  (Profile → Owner: Gemini API Key, ya `GEMINI_API_KEY` variable).
  Bina key ke baaki poori app chalti hai, sirf AI setup wala message deta
  hai.
- **WhatsApp PDF:** Invoice/khata se "Share on WhatsApp" dabane par PDF
  FILE direct share hoti hai (link nahi, koi words nahi) — share sheet
  mein WhatsApp choose karo, PDF attach ho kar jayegi. Sirf wohi
  phone/browser jo file share bilkul support nahi karta, wahan fallback
  ke tor par customer ki chat mein PDF ka link jata hai. Is liye SSL
  (https) on hona zaroori hai.

## Privacy Policy page (Play Console ke liye)

- Public page: **`https://smartkhata.site/privacy`** — bina login
  khulta hai, yehi link Play Console > Policy > App content >
  Privacy policy mein dalna hai.
- `https://smartkhata.site/privacy-policy` bhi wahi page kholta hai
  (redirect).
- Policy sirf **English** mein hai aur is mein **koi personal email
  nahi hai** — rabta Google Play store listing par diye gaye developer
  contact details se hota hai. Wahi policy is ZIP mein
  `PRIVACY-POLICY.md` mein bhi hai.
- Deploy ke baad browser mein link khol kar check kar lo ke page
  nazar aa raha hai. App ke andar bhi login/signup ke neeche aur
  Profile mein Privacy Policy ka link hai.

## Package ke andar kya hai

- `server.js` (CommonJS entry, Hostinger Express preset ke `require()`
  ke liye) + `app.mjs` + `chunk-*.mjs` — Node server (PORT environment
  se leta hai)
- `public/` — bani hui app (Logo 1 ke saath)
- `package.json` — `npm start` = `node server.js`, sirf `mysql2` dependency
- `.env.example` — environment variables ki misaal (asal values hPanel mein)
- `src/` — app ka source code (client + server), mustaqbil ki tabdeeli ke liye
- `build.mjs` — developer ke liye dobara build karne ki script (Bun chahiye;
  Hostinger par is ki zaroorat nahi)
- `data/` — SQLite file aur photos/PDFs ki jagah (khali shuru hota hai)
