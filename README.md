# BST Shipment Tracker

Import container and shipment tracking for **Baniyas Spike Trading Co. L.L.C.**: Egypt road containers and BST Global import shipments.

- **Website / installable app:** https://bst-shipment-tracker.web.app/
- **Data:** Firebase (Firestore), protected by personal logins and user rights. No Google Sheets.
- **Apps:** iPhone / iPad (install from Safari), Android (APK), Windows (installer), Mac (DMG). Get them from the **Releases** page.

## One-time setup

### 1. Website address
The app is published to **https://bst-shipment-tracker.web.app** (Firebase Hosting) by the workflow *Publish to Firebase Hosting* after every change. It needs the repository secret `FIREBASE_SERVICE_ACCOUNT` (Firebase console → Project settings → Service accounts → Generate new private key; paste the whole JSON as the secret).

### 2. Create the Firebase database (free)
1. Go to https://console.firebase.google.com → **Add project** → name it `bst-shipment-tracker` → Google Analytics off → **Create**.
2. **Build → Authentication → Get started → Email/Password → Enable → Save.**
3. **Build → Firestore Database → Create database →** choose a location near the UAE → **Start in production mode → Create**.
4. Firestore **Rules** tab → delete everything → paste the whole file [`firestore.rules`](firestore.rules) → **Publish**.
5. **Project settings (⚙) → Your apps → Web (</>)** → nickname `BST Tracker` → **Register app** → copy the `firebaseConfig` values.
6. In this repository open [`web/js/config.js`](web/js/config.js) → ✏️ edit → paste the values (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId) → **Commit changes**.

These config values are not secret. The data is protected by the logins and the rules.

### 3. Create the main admin
Open the website. It shows **First-time setup**: enter your name, an admin user ID and a password. This works only once.

### 4. Move the data from the Google Sheets
1. In the old Google Apps Script project, add the `exportForNewApp` function (it is at the end of the latest Code.gs) → choose **exportForNewApp** → **Run** → allow access.
2. Open **View → Logs** (or Google Drive) → download the file `BST tracker export ….json`.
3. In the new app: **👤 My account → Settings, import & backup → Import data** → choose the file → **Import**.

### 5. Create the users
**👤 My account → Users & rights → + Add user:** name, user ID, password, then tick the rights:

| Right | Allows |
|---|---|
| Full admin | Everything, including creating other admins |
| Manage users | Add users, change rights, switch users off |
| Egypt: view / add & edit / delete | Egypt section |
| Global import: view / add & edit / delete | BST Global Import Shipments section |
| Inspections: add & edit | Inspection records in both sections |
| Matex payments: view / add & edit | Matex payments (Egypt) |
| Settings, import & backup | Dropdown lists, transit days, months, import and backup |

Switching a user **off** blocks them immediately. People change their own password under **👤 My account**.

**Edit a user:** Users & rights → **Edit**. You can change the name, rights and status. Type a **new password** (and, if you like, a **new user ID**) to reset someone's login. The old login stops working at once; their rights and entries stay.

**Sign-ins & activity:** Users & rights → **🕘 Sign-ins & activity** shows when each person signed in (date, time, device) and everything they added, edited or deleted, with filters and an Excel (CSV) download. The history cannot be edited or removed.

**Delete a user (full admin only):** Edit → **🗑 Delete user…**. The app first lists every entry that person added or changed (Egypt, Global import, inspections, Matex). Tick "I have checked the entries" → **Delete user**. Their entries are kept. You cannot delete yourself.

## Live ship positions (free)
The tracker map shows ships live using the free service aisstream.io. A GitHub job collects positions about every 15 minutes.
1. Sign up at https://aisstream.io (Sign in with GitHub) → **API Keys** → create a key.
2. In the app: **Users & rights → + Add user**: name `AIS live tracking (system)`, user ID `ais-bot`, a long password, right **Global import: view** only.
3. GitHub repository → **Settings → Secrets and variables → Actions → New repository secret**: `AISSTREAM_KEY` (the key) and `AIS_BOT_PASSWORD` (the ais-bot password).
4. Publish the latest `firestore.rules` in Firebase (Firestore → Rules → Publish).
5. Put the **MMSI** (or IMO) number on each shipment. IMO-only ships are matched to their MMSI automatically, which can take a few rounds.

**Exact live position (free):** for every shipment with an MMSI or IMO number, the tracker opens VesselFinder's live map of that ship (land and satellite receivers). The free aisstream.io feed has almost no receivers between India, Pakistan and the UAE, so it rarely has positions for our routes.

**Optional paid feed on our own map:** buy credits at VesselFinder (api.vesselfinder.com), then add the GitHub secret `VESSELFINDER_KEY`. The live-ship job then fetches each ship's position (at most once an hour per ship, only when no free position is available) and draws it on the real map with its track.

## Purchase orders / schedules, Excel, summary report
- **📋 Purchase orders / schedules** (both sections): enter POs and dispatch schedules made by Baniyas Spike. When the invoice comes, click **➜ Make container entry / Make shipment**: the form opens filled from the PO; add the invoice and container details. The PO shows how much has been shipped.
- **📊 Excel import / export**: export any table to Excel, edit or add rows, and import it back (rows keep their ID column for updates).
- **📄 Summary report**: date-wise, month-wise, item-wise, container-wise, supplier- and shipper-wise report for any period, ready to print or save as PDF.
- In the **product tracker**, click the details on the right to edit that shipment.

## Install the apps
- **iPhone / iPad:** open the website in **Safari** → Share → **Add to Home Screen**.
- **Android:** download `BST-Shipment-Tracker-Android.apk` from Releases → open it → allow "install unknown apps". (Or in Chrome: ⋮ → Install app.)
- **Windows:** download the `.exe` from Releases → run it → "More info → Run anyway" if SmartScreen asks.
- **Mac:** download the `.dmg` → drag the app to Applications → first time: right-click → Open.
- **Any PC browser:** open the website → install icon in the address bar.

All versions open the same live website, so every update reaches every device at once.

## Making a new app release
Push a tag such as `v1.0.1` (or **Actions → Build apps → Run workflow**). GitHub builds the APK, EXE and DMG and attaches them to a new Release.

## Automatic daily backup
Every night (about 2 am UAE time) GitHub saves all data (Egypt, Global import, inspections, Matex, settings, users and rights, activity history) as a password-protected zip, kept 90 days.
Setup once:
1. In the app: **Users & rights → + Add user**: name `Automatic backup (system)`, user ID `backup-bot`, a long password, rights **Egypt: view, Global import: view, Matex payments: view** only.
2. GitHub → **Settings → Secrets and variables → Actions**: add `BACKUP_BOT_PASSWORD` (the backup-bot password) and `BACKUP_PASSWORD` (a new password that locks the backup files; keep it safe).
3. Publish the latest `firestore.rules` in Firebase.

Copy to the company Google account (Drive folder + optional email): create an Apps Script project there with [`tools/backup/BackupReceiver.gs`](tools/backup/BackupReceiver.gs), deploy it as a web app (Execute as: Me, Who has access: Anyone), then add the GitHub secrets `BACKUP_DRIVE_URL` (the web app URL) and `BACKUP_DRIVE_SECRET` (the same secret as in the script).

To restore: GitHub → **Actions → Daily backup** → open a run → **Artifacts** → download → open the zip with **7-Zip** and `BACKUP_PASSWORD` → in the app **Settings, import & backup → Import data** → choose the `.json` file (tick "replace" to go back to exactly that day).

## Backups
**👤 My account → Settings, import & backup → Download backup** saves all data as one file. Keep a weekly copy.

## Folders
- `web/`: the app (website, installable app)
- `firestore.rules`: database security rules
- `desktop/`: Windows / Mac app (Electron)
- `mobile/`: Android app (Capacitor)
- `.github/workflows/`: automatic website publishing and app builds

## Reading purchase orders from PDF files and scans

In **📋 Purchase orders / schedules → ⬆ Bulk import from Excel** you can pick PDF files and photos (.pdf, .jpg, .png, .webp) as well as Excel files, several at once.
Text PDFs are read directly (pdf.js); scanned pages and photos are read with OCR (tesseract.js, runs in the browser, nothing is uploaded).
The PO / PI number, date, supplier, port, items, pack sizes and quantities are taken from the document. Every PO read from a PDF or scan shows **Review & save**: check the fields (OCR can misread numbers) and save. POs saved this way are skipped by **Import**.

## Filling a container entry from an invoice, packing list or B/L

The Egypt container entry form and the Global shipment form have a **📄 Fill from invoice / B/L (PDF or photo)** button at the top.
Pick one or more documents (commercial invoice, packing list, bill of lading). The app reads them in the browser and fills only the empty fields:
invoice no., supplier / shipper, origin, brand, batch / lot no., invoice amount (Egypt), container no. (checked with the ISO check digit), size, seal, B/L no., vessel and voyage, final port, and the item lines with pack size and CTN / quantity.
Filled fields are highlighted in yellow. Values that differ from what is already in the form are listed, not overwritten. Nothing is saved until you click Save.

## Egypt operations (rebuilt)

The Egypt section opens with an operations dashboard:
- **KPI tiles**: open shipments, on the road, at the borders, overdue, delivered, cartons, supplier and freight payments due.
- **Shipment pipeline**: every open shipment as a card in its current step: Planned → On the road to Egypt border → Ferry transit Egypt → KSA → At KSA border → On the road to Ghuwaifat → At Ghuwaifat border → On the road to warehouse → Delivered. The green button moves it to the next step and records the date; dispatch offers fields for the truck plate and container no.. Egypt container and truck numbers are short local numbers (e.g. 8253), so they are not checked as ISO container numbers.
- **Payments due** with *Mark paid*, **transit times** per leg (from the step dates), **supplier scorecard**, **monthly trend** and **Needs fixing** (data checks with a *Fix* button that opens the right part of the form).
- **🖨 Egypt report**: printable / PDF report (A4 landscape) for a month or all months.

Shipments entered before 17 Nov 2026 13:30 (Dubai) are start-up entries: no checks and nothing required for them. For newer shipments, nothing is compulsory while the shipment moves. Only marking **Purchase booked** requires the main details: supplier, invoice no. and amount, products with CTN, container no., truck plate no., freight amount, dispatch and delivery dates. Delivered shipments that still miss any of these appear in Needs fixing.
The entry form has five parts (Order & invoice, Products with batch per product, Truck & container, Journey & dates, Payments & notes). Picking a status fills its date and typing a date sets the status. Live checks are shown before saving.
New date fields on Egypt records: invDate, dPo, dSupPay, dFrPay, dKsaArr, dKsa, dGhuArr, dGhu, dPurchase. The existing status fields are kept, so older views and reports keep working.

## Track your shipment

**🔎 Track shipment** (red button at the top of the Egypt and Global sections) opens a courier-style tracking page.
Search by any detail: container no., truck plate, invoice, B/L, PO / PI, vessel, supplier, product, batch or SR no. Choose All, Egypt or Global.
One match shows the delivery status table and the movement timeline (newest first, expected steps dimmed); several matches show a list to pick from.
**Copy tracking link** gives a link like `https://bst-shipment-tracker.web.app/#track=TEMU0905735` that opens the page for a signed-in user.

### Reefer check at purchase booking (Egypt)
Marking a shipment **Purchase booked** (step button or form) asks for the **temperature (°C)**, the **reefer condition** (Reefer OK, Reefer Off, Reefer not working, Temperature confusion / unclear, Other reefer issue, Not a reefer (dry cargo)) and an optional note. The condition is required; the temperature is required unless it is dry cargo.
Shown in: the dashboard panel *Reefer & temperature at booking* (counts, average / coldest / warmest, issues first), the supplier scorecard (*Reefer issues*), the Egypt report, the shipment details, Track shipment (under *Delivered to warehouse*) and the Excel export.

### Several trucks / containers on one Egypt invoice
In the Egypt form, section *3 · Trucks & containers* has **+ Add another truck / container on this invoice**. Each extra truck gets its own truck plate, container no., driver, mobile, freight amount and products (batch, CTN, pallets).
On save every truck becomes its own shipment (own order no., pipeline card and step dates) linked by an invoice group (`grp`). Supplier, invoice no. / date, PO, brand, origin and supplier payment stay the same on every truck of the invoice; the invoice amount is kept once, on truck 1, so totals are not doubled, and the supplier payment is listed (and marked paid) once per invoice.
Pipeline cards show *Truck 1/2*, the details view and Track shipment list all trucks of the invoice. A PDF invoice listing several containers adds the extra trucks automatically.

### Egypt route
Dispatch → on the road to the Egypt border (port) → ferry Egypt → KSA (`ferry` = On Ferry, `dFerry` date) → KSA border (arrived / cleared) → on the road to Ghuwaifat → Ghuwaifat border (arrived / cleared) → on the road to the warehouse → delivered → purchase booked.
A truck only moves forward on a status or date for that step; an 'En Route' left in a later column (older sheet data) no longer moves it ahead.

## Products & barcodes
**🏷 Products & barcodes** (top of the Egypt and Global sections) is the product master: barcode, product name, pack size, brand, origin, supplier, unit, CTN per pallet, HS code and where it is used (Egypt / Global / both). Add products one by one, or download the **Empty template**, fill it in Excel and **Excel import** it (same barcode = update). **Excel export** downloads the list. Products are stored in the Firestore collection `products` (id `B<barcode>`) and included in backups.
In the entry forms every product line starts with a **Barcode** box: type it, use a USB barcode scanner, or tap 📷 to scan with the phone / laptop camera. The product name and pack size fill in (Egypt also fills supplier, brand and origin when empty; Global fills the description and unit), and the cursor moves to the quantity; then type the quantity and batch. An unknown barcode shows **add it** to create the product on the spot.
Egypt item lines store `[Barcode: …]` next to `[Batch: …]`; Global items have `barcode` and `batch` fields. Track shipment finds shipments by barcode.

### Egypt real route, ETD / ATD / ETA / ATA and free time (from 19 Nov 2026)
Route steps: planned (ETD) → on the road to Safaga port (ATD) → Egypt customs at Safaga (arrived / cleared) → ferry Safaga → Duba → KSA entry border at Duba (arrived / cleared) → crossing Saudi Arabia → KSA exit border at Al Batha (arrived / cleared) → Ghuwaifat, UAE customs (arrived / cleared) → on the road to the warehouse → delivered (ATA) → purchase booked.
ETD = planned dispatch (`sched`), ATD = actual dispatch (`actual`), ETA = typed ETA (`etaManual`) or ATD/ETD + transit days, ATA = delivery date (`delivered`).
Free time: each border has free days (default per border in settings `egFree`, changeable from the dashboard panel *Free time at borders*; a shipment can have its own free days `ft*` or end date `fe*`). Trucks at a border show days left / days over on their cards, in the lists, details and the Egypt report (with a summary of cleared borders and days over free time).
Fields added: egc, dEgcArr, dEgc, bat, dBatArr, dBat, etaManual, ftEgc/feEgc, ftKsa/feKsa, ftBat/feBat, ftGhu/feGhu. Past delivered shipments are unchanged; trucks already on the way continue from their current step.

## Driver updates on WhatsApp (morning round)

- Every truck on the way has a green **WhatsApp** button (pipeline card, details view, Morning round list). It opens WhatsApp to the driver with a ready Arabic + English message and the truck's own update link (`driver.html?t=…`).
- The driver mobile must include the country code (`+20…`, `+966…`, `+971…`). An Egyptian number typed as `01xxxxxxxxx` is turned into `+20` automatically.
- The driver opens the link (no login), taps where he is (Safaga customs, ferry, Duba, Al Batha, Ghuwaifat, warehouse, or "delay / problem"), can share his GPS location and a note, and sends.
- Replies arrive in **Driver updates** on the Egypt dashboard. **Apply ▸** moves the shipment forward to that step with the date (never backwards); **Dismiss** ignores it. 📍 Map opens the driver's location.
- **Morning round · 9:00 UAE** lists every truck on the way, who was asked today and the last driver update. From 9:00 Dubai time a banner shows how many trucks are not asked yet. "🔔 Remind me at 9:00" turns on a browser notification (while the app is open).
- Links are stored in `drvlinks`, replies in `driverUpdates` (see `firestore.rules`: anyone with a valid link can only add a new update for that truck).

## UAE and KSA gateways

- The home screen has two gateways. **UAE** opens Egypt and BST Global Import Shipments (as before). **KSA** opens **Riyadh · Global import** and **Makkah · Global import**.
- Riyadh and Makkah use the same Global screens (dashboard, entry form, POs, inspections, Excel, reports, tracker) with their own data: Firestore collections `rr` (Riyadh) and `rm` (Makkah); UAE Global stays in `rx`. Inspections and POs carry `sc` = `rr` / `rm`.
- Rights per branch (Users & rights): *KSA Riyadh Global: view / add & edit / delete* and *KSA Makkah Global: view / add & edit / delete*. The old Global rights are now labelled *UAE Global import*. A user with only one section's right goes straight into it.
- In Riyadh and Makkah the port and authority pick-lists are Saudi (Jeddah Islamic Port, King Abdulaziz Port Dammam, Riyadh Dry Port, airports, Al Batha, Al Haditha; ZATCA, SFDA, MEWA, SASO/SABER). Any other value can still be typed.
- The nightly backup includes Riyadh and Makkah.

## Month closing (view-only months)

- **Settings → 🔒 Month closing** (admin): pick a section (UAE Egypt, UAE Global, KSA Riyadh, KSA Makkah) and click a month to close or reopen it, or use *Close whole year* / *Reopen year*.
- A closed month stays in every month list, dashboard and report (marked 🔒). No new entries can be added to it, and its **finished** shipments (Global: delivered / purchase stage; Egypt: delivered or purchase booked) are view only. Shipments **not delivered yet** (carried over into the next month) stay editable until they are delivered; a shipment delivered in a month that is still open also stays editable until that month is closed.
- Stored in `settings/main.closed` as `{ eg: ['2026-11'], rx: [...], rr: [...], rm: [...] }`. Egypt uses the entry's month tab; Global uses the PI date month (else the month field, else ETA/ETD). Every change is in the activity log.

## Accounts: landed cost vs selling price (P&L per container)

- **💰 Accounts · P&L** button in each section's toolbar (Egypt, UAE Global, KSA Riyadh, KSA Makkah). Only users with an Accounts right see it.
- Rights (Users & rights): *Accounts · Egypt / UAE Global / KSA Riyadh / KSA Makkah*: **view costs & profit** and **enter costs & prices**. Selling prices on products are also only visible to users with an Accounts right.
- **Containers** tab: every container of the section comes from the tracker automatically (Egypt: each truck / container; Global: each container of a shipment, or the whole shipment if no containers are listed). Click one to open its cost sheet:
  - **Landed cost**: cost lines (supplier invoice, freight, insurance, customs duty, clearing, port/DO, transport, inspection, storage, bank charges, other), each in its own currency with a rate to the base currency (AED; SAR for Riyadh/Makkah). USD rates are pegged; other rates are remembered. Egypt suggests the tracker's invoice and freight amounts and the container's Matex payments with one click.
  - **Selling price**: product selling price × quantity (prices from *Products & barcodes*, new fields *Selling price AED / SAR*; a price can be changed for one container), or a typed total sales value. In Global, a shipment's quantities are shared equally over its containers.
  - Shows landed cost, cost per unit, sales, gross profit, GP % of sales and markup, with Profit / Loss.
- **P&L report** tab: totals, per-container landed cost vs selling price variance, by supplier, by month and landed cost make-up; month / result / search filters; print or PDF and Excel (CSV).
- Stored in Firestore `acct` (one doc per container, `sc` = eg / rx / rr / rm); included in the backup.

## Al Saih P&L (Egypt company, EGP)

- **🇪🇬 Al Saih P&L** button in the Egypt toolbar, for users with the rights *Al Saih (Egypt company) P&L: view* / *enter costs & invoice* (separate from the BST Accounts rights).
- **Loaded containers** tab: every Egypt truck / container that is dispatched (search also finds the others). Click one to enter:
  1. **Purchase cost, product wise**: per product line of the truck (from the tracker items), the supplier, the supplier invoice no., currency and price per carton. "Use last price" fills the last price paid for that product (same supplier first).
  2. **Other expenses in Egypt**: packing, cold storage, loading, transport to port, export customs, certificates, port, ferry / freight, bank charges, commission, other; any currency.
  3. **Al Saih invoice to BST**: price per carton per product (usually USD), or an invoice total (the tracker's invoice amount can be used).
  - Exchange rates (EGP for 1 USD etc.) are set per container and remembered on the device. Everything is in EGP.
  - Shows purchase cost, expenses, total cost, cost per carton, invoice value, profit, **margin %** (of the invoice) and **markup %** (on cost), and a product-wise per-carton result (expenses shared by cartons).
- **P&L report** tab: totals, per container, by product, by supplier, by month and the expenses make-up; filters, print / PDF and Excel (CSV, one line per product).
- Stored in Firestore `aspl` (one doc per Egypt truck); included in the backup.

## Monthly container arrival report

- **🧾 Arrival report** button in every section toolbar (Egypt, UAE Global, Riyadh, Makkah); anyone who can open the section can use it.
- Pick a month (it opens on last month early in a month, when that is the one to submit). Lists every container that reached the Baniyas Spike warehouse in that month: container no., truck / size, supplier, invoice, origin (and vessel / B/L for Global), departed origin (ATD; ETD marked when only planned), arrived warehouse, transit days, temperature °C and reefer condition at arrival (problems in red), items, remarks.
- Summary: containers arrived, cartons / quantity, average transit days, reefer / temperature issues, temperatures not entered. Signature lines for Prepared / Checked / Approved.
- **Print / PDF** (A4 landscape) or **Excel (CSV)**.
- Egypt uses the truck's delivered date and the temperature / reefer entered when the purchase is booked. Global containers have new fields in the entry form: **Arrived at warehouse** (defaults to the shipment's warehouse date), **Temp. at arrival (°C)** and **Reefer condition**.

## Egypt: payments & costs on each shipment

Part **5 · Payments & costs** of the Egypt entry form (also opened by **Enter payment** in *Payments due* and **enter / edit ›** in the shipment details) holds everything paid for the shipment:

- **A · Egypt supplier payment**: invoice currency (EGP / USD / EUR / AED) and amount, and every payment with its date, type (*Advance · proforma invoice*, *Advance · documents*, *Balance payment*, *Full payment*), amount and reference. Shared by all trucks on the same invoice.
- **B · Al Saih payment**: the same, for BST paying Al Saih For Investment & General Supply.
- **C · Packing & local costs (EGP)**: packing, carton, packing cover / bags, travel allowance, other.
- **D · Safaga border clearing agent (EGP)**: agent, amount, paid date, receipt.
- **E · Truck freight**: agreed freight in $; advances to the freight company (EGP with the EGP rate, or $); the balance paid to the driver in AED cash (the $ settled × AED rate, default 3.6725).
- **F · Matex payment (UAE clearing, AED)**: Matex invoices with amount, paid, dates, due date; entered at purchase booking.

Statuses fill themselves (Advance paid / Part paid / Paid; the supplier and freight status fields become *Completed* with the date when fully paid). The dashboard's **Payments due** shows balances per currency for supplier, truck freight and Al Saih.

The **Matex Payments report** on the Egypt page is built from F on every shipment (no separate entry form any more). Older Matex entries made separately still show as "older entry"; an admin can **Move them into their shipments** (matched by container number), and opening a shipment brings its older entries in.

The Al Saih P&L offers C, D and the freight advance as one-click expenses and uses B's amount as the invoice total; the BST Accounts sheet offers the Al Saih invoice, both parts of the freight and the Matex payments.

## Egypt suppliers (supplier list)

- **🏭 Suppliers** in the Egypt toolbar: add, edit, deactivate or delete Egypt suppliers with name (and Arabic name), contact person, phones, email, city, address, tax and commercial registry numbers, usual invoice currency, payment terms, bank and account / IBAN, products supplied and notes. Each supplier shows its shipments, cartons, last shipment, open supplier balance and latest shipments.
- Names already used in shipments but not in the list are shown with **Add them to the list**.
- The shipment form's **Supplier (Egypt)** is now a dropdown of the active suppliers, with **+ Add new supplier…** for a quick add. A shipment whose name is not in the list keeps it, marked "(not in the supplier list)".
- Stored in Firestore `suppliers` (`sc` = `eg`); readable with Egypt view, changed with Egypt edit / delete; included in the backup.
