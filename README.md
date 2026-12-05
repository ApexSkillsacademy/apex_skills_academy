# Certificate Verification Site

A static website (plain HTML / CSS / JavaScript – no Node.js, no build step) to
verify certificates by Verification ID or QR code.

## Pages
| File | Purpose |
|------|---------|
| `index.html`  | Home – hero with Verification ID search, "how it works", contact footer |
| `verify.html` | Result page – `verify.html?id=XXXXXXXXXX` shows Genuine / Expired / Revoked / Not Found, details and the certificate preview with QR code, plus Download (print → Save as PDF) |
| `admin.html`  | Admin register (PIN) – add / edit / delete, photo, revoke, print, copy link, CSV import, export |

## Company profile & certificate design (no code editing)
Open `admin.html` > **Company Profile & Certificate Design** tab. Everything is edited there with a live preview:
organisation name, logo image, CIN, website, email, phone, address, signatory names / designations / signature
images, approval logos (MSME, ISO, Skill India...), theme colour and the certificate wording.
Then click **Export certificates.js** – it contains both the certificates and the profile – and replace `data/certificates.js`.

## Setup
1. Edit `assets/js/config.js` – organisation name, logo letters, contact details, signatories, admin PIN.
2. Set `siteUrl` in the same file to your live address (e.g. `https://my-cert-site.onrender.com`)
   so the QR codes on printed certificates point to the live site.
3. Upload the folder to GitHub and deploy it as a **Static Site** (Render static site, GitHub Pages, Netlify…).
   It also works by double-clicking `index.html` on your PC.

## Issuing certificates
1. Open `admin.html`, enter the PIN.
2. Add certificates (or **Import CSV** – see `assets/sample-import.csv`; dates can be dd/mm/yyyy).
3. Click **Export certificates.js** and replace `data/certificates.js` with the downloaded file.
4. Commit / upload → the new certificates are live and verifiable.
5. Use **Print** to produce the certificate (choose "Save as PDF", A4 landscape, margins none).

Admin changes are kept in your browser until you export, so always export after editing.

## Security notes
- The admin PIN is checked in the browser only – it hides the page, it does not protect the data.
  Real protection comes from the fact that only you can change `data/certificates.js` in GitHub.
- `data/certificates.js` is public (needed for verification). Keep only what a verifier should see –
  no mobile numbers or ID numbers.
- For a fully server-side version (database + login), the same pages can be moved onto a backend later.
