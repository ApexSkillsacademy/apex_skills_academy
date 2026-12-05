/* =========================================================
   SITE CONFIGURATION  –  edit this file to brand the site
   ========================================================= */
window.SITE_CONFIG = {
  orgName: "YOUR NEW ORGANIZATION NAME PVT. LTD.",   // full name – shown on the certificate bottom bar
  orgShort: "YOURBRAND",                      // brand word under the logo mark
  logoMark: "Y",                             // 1 letter next to the logo bars
  tagline: "Professional training for engineers and technicians.",
  legalLine: "Training & Certification",

  cin: "U00000DL0000PTC000000",              // printed on the certificate (delete the line to hide)
  website: "www.yourwebsite.com",           // shown in "Verify the authenticity..." line
  email: "support@example.com",
  phone: "+00 000 000 0000",
  address: "Your office address, City, Country",
  officeHours: "Sun – Thu: 8 AM – 5 PM",

  // People who sign the certificate (max 3)
  signatories: [
    { name: "Rahul Koli",     title: "HR Admin", image: "assets/img/sign-1.png" },
    { name: "Sandeep Singh",  title: "COO",      image: "assets/img/sign-2.png" },
    { name: "Nishant Kumar",  title: "Director", image: "assets/img/sign-3.png" }
  ],

  // Approval / accreditation logos printed on the certificate (top-left)
  approvals: [
    { alt: "MSME",        image: "assets/img/logo-msme.png" },
    { alt: "ISO 9001:2015 Certified", image: "assets/img/logo-iso.png" },
    { alt: "Skill India", image: "assets/img/logo-skillindia.png" }
  ],

  // Public address of the site, used inside QR codes.
  // Leave "" to use the address the page is opened from.
  siteUrl: "",

  // Simple PIN for the admin page (client-side only – see README)
  adminPin: "1234"
};
