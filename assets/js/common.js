/* Shared helpers: header/footer, dates, certificate rendering, QR */
(function () {
  const C = Object.assign({}, window.SITE_CONFIG || {}, window.SITE_SETTINGS || {});
  const ICON = {
    mail: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    phone: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
    pin: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s-8-6-8-12a8 8 0 0 1 16 0c0 6-8 12-8 12z"/><circle cx="12" cy="10" r="3"/></svg>',
    clock: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    shield: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/></svg>',
    x: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/></svg>',
    warn: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18h.01"/></svg>',
    dl: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12m-5-5 5 5 5-5M4 21h16"/></svg>',
    doc: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 8 5-3 5 3-1.5-8"/></svg>',
    search: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    share: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>'
  };

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // yyyy-mm-dd -> dd/mm/yyyy
  const fmtDate = (d) => {
    if (!d) return "";
    const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : d;
  };

  const todayISO = () => {
    const t = new Date();
    return new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };

  // valid | revoked | expired
  const statusOf = (c) => {
    if (!c) return "missing";
    if (c.status === "revoked") return "revoked";
    if (c.expiryDate && c.expiryDate < todayISO()) return "expired";
    return "valid";
  };

  const baseUrl = () => {
    if (C.siteUrl) return C.siteUrl.replace(/\/+$/, "") + "/";
    return location.href.replace(/[^/]*([?#].*)?$/, "");
  };
  const verifyUrl = (id) => baseUrl() + "verify.html?id=" + encodeURIComponent(id);

  // Logo style: "peak" (built-in Apex mark, follows the theme colour) | "image" (uploaded) | "letter"
  const logoStyle = () => C.logoStyle || (C.logoImage ? "image" : "peak");
  const themeHex = () => /^#[0-9a-f]{6}$/i.test(C.themeColor || "") ? C.themeColor : "#4b2a7b";
  const GOLD = "#E5B450";
  const peakSVG = (w, fg, inner, star) => `<svg width="${w}" height="${w}" viewBox="0 0 120 120" aria-hidden="true">
      <path d="M60 6 L114 112 L88 112 L60 56 L32 112 L6 112 Z" fill="${fg}"/>
      <path d="M60 70 L81 112 L69 112 L60 94 L51 112 L39 112 Z" fill="${inner}"/>
      ${star ? `<path d="M92 10 L95 19 L104 22 L95 25 L92 34 L89 25 L80 22 L89 19 Z" fill="${inner}"/>` : ""}</svg>`;
  // "APEX SKILLS ACADEMY" -> big "APEX" + small "SKILLS ACADEMY"
  const brandParts = () => {
    const w = String(C.orgShort || "").trim().split(/\s+/);
    return { big: w[0] || "", small: w.slice(1).join(" ") };
  };
  const logoBox = () => {
    const st = logoStyle();
    if (st === "image" && C.logoImage) return `<div class="logo img"><img src="${esc(C.logoImage)}" alt=""></div>`;
    if (st === "letter") return `<div class="logo">${esc(C.logoMark)}</div>`;
    return `<div class="logo peak" style="background:${themeHex()}">${peakSVG(30, "#fff", GOLD, false)}</div>`;
  };
  const certLogo = () => {
    const st = logoStyle();
    if (st === "image" && C.logoImage) return `<img class="limg" src="${esc(C.logoImage)}" alt="">`;
    if (st === "letter") return `<div class="mk"><div class="bars"><i></i><i></i><i></i></div><div class="ltr">${esc(C.logoMark)}</div></div><b>${esc(C.orgShort)}</b>`;
    const b = brandParts();
    return `<div class="pk">${peakSVG(72, "var(--pu)", GOLD, true)}
      <div class="pkt"><div class="pkb">${esc(b.big)}</div>${b.small ? `<div class="pks">${esc(b.small)}</div>` : ""}</div></div>`;
  };
  const mix = (hex, t, k) => {
    const n = parseInt(hex.slice(1), 16);
    return "#" + [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * k).toString(16).padStart(2, "0")).join("");
  };

  // Signature brightness (%) – 100 = original, lower = darker ink, higher = lighter
  const sigBright = (p) => {
    const v = parseInt(p && p.bright, 10);
    return isNaN(v) ? 100 : Math.min(200, Math.max(20, v));
  };
  const sigFilter = (p) => sigBright(p) === 100 ? "" : `filter:brightness(${sigBright(p) / 100})`;

  function layout(active) {
    const header = `
      <div class="topbar"><div class="wrap">
        <span>${ICON.mail}${esc(C.email)}</span><span>${ICON.phone}${esc(C.phone)}</span>
      </div></div>
      <nav class="nav"><div class="wrap">
        <a class="brand" href="index.html">${logoBox()}
          <div><b>${esc(C.orgName)}</b><small>${esc(C.orgShort)}</small></div></a>
        <div class="menu" id="menu">
          <a href="index.html" class="${active === "home" ? "active" : ""}">Home</a>
          <a href="verify.html" class="${active === "verify" ? "active" : ""}">Verify Certificate</a>
          <a href="index.html#how">How it works</a>
          <a href="index.html#contact">Contact</a>
        </div>
        <a class="btn btn-gold cta" href="verify.html">${ICON.shield}Verify Now</a>
        <button class="menu-toggle" aria-label="Menu" onclick="document.getElementById('menu').classList.toggle('open')">&#9776;</button>
      </div></nav>`;
    const footer = `
      <footer id="contact"><div class="wrap">
        <div class="fgrid">
          <div>
            <a class="brand" href="index.html">${logoBox()}
              <div><b>${esc(C.orgName)}</b><small>${esc(C.orgShort)}</small></div></a>
            <p style="margin-top:16px;max-width:320px">${esc(C.tagline)}</p>
          </div>
          <div><h4>Quick Links</h4><ul>
            <li><a href="index.html">Home</a></li>
            <li><a href="verify.html">Verify Certificate</a></li>
            <li><a href="index.html#how">How it works</a></li>
          </ul></div>
          <div><h4>Contact Us</h4>
            <div class="ci"><div class="ic">${ICON.phone}</div><div><b>Phone</b>${esc(C.phone)}</div></div>
            <div class="ci"><div class="ic">${ICON.mail}</div><div><b>Email</b>${esc(C.email)}</div></div>
            <div class="ci"><div class="ic">${ICON.pin}</div><div><b>Location</b>${esc(C.address)}</div></div>
            <div class="ci"><div class="ic">${ICON.clock}</div><div><b>Office Time</b>${esc(C.officeHours)}</div></div>
          </div>
        </div>
        <div class="copy">© ${new Date().getFullYear()} ${esc(C.orgName)}. All rights reserved.</div>
      </div></footer>`;
    const h = document.getElementById("site-header");
    const f = document.getElementById("site-footer");
    if (h) h.outerHTML = header;
    if (f) f.outerHTML = footer;
    document.title = document.title.replace("{ORG}", C.orgName);
  }

  function certificateHTML(c) {
    const s = (C.signatories || []).slice(0, 3);
    const sign = (p) => p ? `<div class="sign"><div class="sg">${p.image ? `<img class="sig" src="${esc(p.image)}" alt="" style="${sigFilter(p)}">` : ""}</div><div class="sl">${esc(p.name)}</div><small>(${esc(p.title)})</small></div>` : "<div class='sign'></div>";
    const photo = c.photo ? `style="background-image:url('${c.photo}')"` : "";
    const site = C.website || baseUrl().replace(/^https?:\/\//, "").replace(/\/+$/, "");
    const th = /^#[0-9a-f]{6}$/i.test(C.themeColor || "") ? C.themeColor : "#4b2a7b";
    return `
    <div class="cert" style="--pu:${th};--pu2:${mix(th, 0, .22)};--pu3:${mix(th, 255, .3)}">
      <div class="wm">${esc(brandParts().big)}</div>
      <svg class="swoosh" viewBox="0 0 430 290" preserveAspectRatio="none">
        <defs><linearGradient id="swg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--pu2)"/><stop offset="1" style="stop-color:var(--pu3)"/></linearGradient></defs>
        <path d="M356,0 L426,0 C386,150 210,262 0,282 L0,268 C190,244 330,140 356,0 Z" fill="url(#swg)"/>
      </svg>
      <div class="b1"></div><div class="b2"></div>
      <div class="logo-c">${certLogo()}</div>
      <div class="reg">Reg. No. : ${esc(c.regNo)}</div>
      <div class="photo" ${photo}>${c.photo ? "" : "PHOTO"}</div>
      <div class="body">
        <h1>${esc(C.certTitle || "Certificate")}</h1>
        <div class="of">${esc(C.certSubtitle || "OF COMPLETION")}</div>
        <div class="certify">This is to certify that</div>
        <div class="name">${esc(String(c.name || "").toUpperCase())}</div>
        ${c.parentName ? `<div class="parent">S/o - ${esc(c.parentName)}</div>` : ""}
        ${c.completionDate ? `<div class="on">on</div><div class="on-date">${fmtDate(c.completionDate)}</div>` : ""}
        <div class="txt">${esc(C.certBody || "has successfully completed the Professional Certification Course")}</div>
        <div class="course">${esc(c.course)}</div>
      </div>
      <div class="doi">Date of Issue : <span>${fmtDate(c.issueDate)}</span></div>
      <div class="approvals">${(C.approvals || []).map(a => `<img src="${esc(a.image)}" alt="${esc(a.alt)}">`).join("")}</div>
      <div class="signs">${sign(s[0])}${sign(s[1])}${sign(s[2])}</div>
      <div class="org">${esc(C.orgName)}</div>
      <div class="contact">${[C.phone && "Phone No. : " + esc(C.phone), C.email && "Email ID : " + esc(C.email), C.cin && "CIN : " + esc(C.cin)].filter(Boolean).map(x => `<span>${x}</span>`).join("")}</div>
      <div class="verify-line">Verify the authenticity of the certificate at <b>${esc(site)}</b> (ID: <b>${esc(c.id)}</b>) or Scan the QR Code</div>
      <div class="qr" data-qr="${esc(verifyUrl(c.id))}"></div>
    </div>`;
  }

  function drawQRs(root) {
    (root || document).querySelectorAll("[data-qr]").forEach((el) => {
      if (el.dataset.done) return;
      el.dataset.done = "1";
      if (window.QRCode) {
        new QRCode(el, { text: el.dataset.qr, width: 80, height: 80, correctLevel: QRCode.CorrectLevel.M });
      } else {
        el.innerHTML = '<div style="font:9px Inter,Arial;color:#888;text-align:center;padding-top:28px">QR</div>';
      }
    });
  }

  // Render certificate into a .cert-frame and keep it scaled to the frame width
  function mountCertificate(frame, c) {
    frame.innerHTML = `<div class="cert-scale">${certificateHTML(c)}</div>`;
    const inner = frame.firstElementChild;
    const fit = () => {
      const k = frame.clientWidth / 1123;
      inner.style.transform = `scale(${k})`;
      frame.style.height = 794 * k + "px";
    };
    fit();
    if (frame._fit) window.removeEventListener("resize", frame._fit);
    frame._fit = fit;
    window.addEventListener("resize", fit);
    drawQRs(frame);
  }

  // Print just one certificate (save as PDF from the print dialog)
  function printCertificate(c) {
    let area = document.querySelector(".print-area");
    if (!area) { area = document.createElement("div"); area.className = "print-area"; document.body.appendChild(area); }
    area.innerHTML = certificateHTML(c);
    drawQRs(area);
    const old = document.title;
    document.title = `Certificate_${c.id}`;
    setTimeout(() => { window.print(); document.title = old; }, 350);
  }

  function toast(msg) {
    let t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ================= Data source: Firebase (live) or data/certificates.js (file) ================= */
  const FBC = window.FIREBASE_CONFIG || {};
  let fdb = null, fauth = null;
  if (FBC.apiKey && FBC.projectId && window.firebase) {
    try {
      if (!firebase.apps.length) firebase.initializeApp(FBC);
      fdb = firebase.firestore();
      fauth = firebase.auth ? firebase.auth() : null;
    } catch (e) { console.error("Firebase init failed", e); fdb = null; }
  }
  const okId = (id) => /^[0-9A-Za-z\-]{1,40}$/.test(String(id || ""));
  const certCol = () => fdb.collection("certificates");
  const setDoc = () => fdb.collection("site").doc("settings");
  const clean = (o) => JSON.parse(JSON.stringify(o, (k, v) => v === undefined ? "" : v));

  const data = {
    mode: fdb ? "firebase" : "file",
    auth: fauth,
    settingsInDB: false,
    async getCert(id) {
      id = String(id || "").trim();
      if (!fdb) return (window.CERTIFICATES || []).find(c => String(c.id) === id) || null;
      if (!okId(id)) return null;
      const d = await certCol().doc(id).get();
      return d.exists ? d.data() : null;
    },
    async listCerts() {
      const q = await certCol().get();
      return q.docs.map(d => d.data());
    },
    saveCert(rec, oldId) {
      const b = fdb.batch();
      if (oldId && oldId !== rec.id) b.delete(certCol().doc(oldId));
      b.set(certCol().doc(rec.id), clean(rec));
      return b.commit();
    },
    async saveMany(recs) {
      for (let i = 0; i < recs.length; i += 400) {
        const b = fdb.batch();
        recs.slice(i, i + 400).forEach(r => b.set(certCol().doc(r.id), clean(r)));
        await b.commit();
      }
    },
    deleteCert(id) { return certCol().doc(id).delete(); },
    saveSettings(o) { return setDoc().set(clean(o)); }
  };

  // Load the live company profile before the page draws its header/footer
  let readyP = null;
  function ready() {
    if (readyP) return readyP;
    if (!fdb) return (readyP = Promise.resolve());
    const load = setDoc().get().then(s => {
      if (s.exists) { Object.assign(C, s.data()); data.settingsInDB = true; }
    }).catch(e => console.warn("Could not load settings", e));
    const timeout = new Promise(r => setTimeout(r, 8000));
    return (readyP = Promise.race([load, timeout]));
  }

  window.CV = { data, ready, okId, C, ICON, esc, fmtDate, todayISO, statusOf, verifyUrl, baseUrl, layout, sigBright, sigFilter,
    certificateHTML, mountCertificate, printCertificate, drawQRs, toast };
})();
