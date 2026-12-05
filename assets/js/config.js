/* =========================================================
   SITE CONFIGURATION  –  edit this file to brand the site
   ========================================================= */
window.SITE_CONFIG = {
  orgName: "Apex Skills Academy",            // shown in header, certificate, footer
  orgShort: "APEX",                          // short word under the logo mark
  logoMark: "A",                             // 1–2 letters inside the logo circle
  tagline: "Professional training for engineers and technicians.",
  legalLine: "Apex Skills Academy – Training & Certification",

  email: "support@example.com",
  phone: "+00 000 000 0000",
  address: "Your office address, City, Country",
  officeHours: "Sun – Thu: 8 AM – 5 PM",

  // People who sign the certificate (max 3)
  signatories: [
    { name: "Training Coordinator", title: "Training Coordinator" },
    { name: "Operations Manager", title: "Operations Manager" },
    { name: "Director", title: "Director" }
  ],

  // Public address of the site, used inside QR codes.
  // Leave "" to use the address the page is opened from.
  siteUrl: "",

  // Simple PIN for the admin page (client-side only – see README)
  adminPin: "1234"
};
