/* Admin page: manage the certificate register.
   LIVE mode (Firebase configured): every change is saved online immediately.
   FILE mode (no Firebase): changes stay in this browser until exported as data/certificates.js */
CV.ready().then(function () {
  CV.layout("");
  const DB = CV.data, LIVE = DB.mode === "firebase";
  const { esc, fmtDate, statusOf, toast } = CV;
  const KEY = "cv_working_copy";
  const $ = (id) => document.getElementById(id);

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { toast("Browser storage is full or blocked"); } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  const published = JSON.stringify(window.CERTIFICATES || []);
  const browserList = () => { try { return JSON.parse(store.get(KEY) || published); } catch (e) { return []; } };
  let list = LIVE ? [] : browserList();
  let editingId = null;
  let photoData = "";

  /* ---------- login ---------- */
  const showApp = (on) => { $("lock").hidden = on; $("app").hidden = !on; };
  let unlock;
  if (LIVE) {
    // Email + password login (Firebase Authentication)
    $("email").hidden = false;
    const pw = $("pin");
    pw.removeAttribute("inputmode"); pw.removeAttribute("maxlength");
    pw.placeholder = "Password"; pw.classList.add("pw");
    $("unlock").textContent = "Log in";
    $("logoutBtn").hidden = false;
    $("exportBtn").textContent = "⬇ Backup (certificates.js)";
    $("livebar").hidden = false;
    $("setHelp").textContent = "Changes are saved online automatically.";
    unlock = () => {
      $("pinErr").textContent = "";
      $("unlock").disabled = true;
      DB.auth.signInWithEmailAndPassword($("email").value.trim(), pw.value)
        .catch(e => {
          const c = e && e.code || "";
          $("pinErr").textContent = /wrong-password|invalid-credential|user-not-found|invalid-email|invalid-login/.test(c)
            ? "Wrong email or password" : /network/.test(c) ? "No internet connection" : (e.message || "Login failed");
        })
        .finally(() => { $("unlock").disabled = false; });
    };
    $("email").addEventListener("keydown", (e) => { if (e.key === "Enter") pw.focus(); });
    $("logoutBtn").onclick = () => DB.auth.signOut();
    DB.auth.onAuthStateChanged(async (user) => {
      if (!user) { showApp(false); pw.value = ""; return; }
      showApp(true);
      $("tbody").innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:30px">Loading certificates…</td></tr>`;
      try { list = await DB.listCerts(); }
      catch (e) {
        console.error(e);
        toast(/permission/i.test(e.code || e.message) ? "This account is not allowed to manage certificates" : "Could not load certificates");
        list = [];
      }
      render(); checkMigration(); preview();
    });
  } else {
    unlock = () => {
      if ($("pin").value === String(CV.C.adminPin)) {
        sessionStorage.setItem("cv_admin", "1");
        showApp(true); render();
      } else $("pinErr").textContent = "Wrong PIN";
    };
    try { if (sessionStorage.getItem("cv_admin")) showApp(true); } catch (e) {}
  }
  $("unlock").onclick = unlock;
  $("pin").addEventListener("keydown", (e) => { if (e.key === "Enter") unlock(); });

  /* ---------- helpers ---------- */
  const save = () => { if (!LIVE) store.set(KEY, JSON.stringify(list)); render(); };
  const dirty = () => !LIVE && (JSON.stringify(list) !== published || settingsDirty());
  const fail = (e) => {
    console.error(e);
    toast(/permission/i.test((e && (e.code || e.message)) || "") ? "Not allowed – check you are logged in as the admin" : "Could not save – check your internet");
  };

  const newId = () => {
    let id;
    do { id = String(Math.floor(1e9 + Math.random() * 9e9)); } while (list.some(c => c.id === id));
    return id;
  };
  const nextReg = () => {
    const y = new Date().getFullYear();
    const prefix = (CV.C.orgShort || "CERT").slice(0, 4).toUpperCase() + "/" + y + "/";
    const n = list.filter(c => (c.regNo || "").startsWith(prefix))
      .map(c => parseInt(c.regNo.slice(prefix.length), 10) || 0);
    return prefix + String((n.length ? Math.max(...n) : 0) + 1).padStart(4, "0");
  };

  /* ---------- table ---------- */
  function render() {
    const q = $("q").value.toLowerCase().trim();
    const fs = $("fStatus").value;
    const st = list.map(statusOf);
    $("kTotal").textContent = list.length;
    $("kValid").textContent = st.filter(s => s === "valid").length;
    $("kExp").textContent = st.filter(s => s === "expired").length;
    $("kRev").textContent = st.filter(s => s === "revoked").length;
    if ($("notice")) $("notice").classList.toggle("show", dirty());

    const rows = list
      .filter(c => !fs || statusOf(c) === fs)
      .filter(c => !q || [c.id, c.regNo, c.name, c.course].join(" ").toLowerCase().includes(q))
      .sort((a, b) => (b.issueDate || "").localeCompare(a.issueDate || ""));

    $("tbody").innerHTML = rows.length ? rows.map(c => {
      const s = statusOf(c);
      return `<tr>
        <td><b style="color:var(--gold2);letter-spacing:1px">${esc(c.id)}</b></td>
        <td>${esc(c.regNo)}</td>
        <td>${esc(c.name)}</td>
        <td class="wrapc">${esc(c.course)}</td>
        <td>${fmtDate(c.issueDate)}</td>
        <td><span class="pill ${s}">${s}</span></td>
        <td style="display:flex;gap:6px">
          <a class="btn btn-ghost btn-sm" href="verify.html?id=${encodeURIComponent(c.id)}" target="_blank">View</a>
          <button class="btn btn-ghost btn-sm" data-act="print" data-id="${esc(c.id)}">Print</button>
          <button class="btn btn-ghost btn-sm" data-act="link" data-id="${esc(c.id)}">Link</button>
          <button class="btn btn-ghost btn-sm" data-act="edit" data-id="${esc(c.id)}">Edit</button>
          <button class="btn btn-red btn-sm" data-act="del" data-id="${esc(c.id)}">Delete</button>
        </td></tr>`;
    }).join("") : `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:30px">No certificates found</td></tr>`;

    $("courseList").innerHTML = [...new Set(list.map(c => c.course))].map(c => `<option value="${esc(c)}">`).join("");
  }
  $("q").oninput = render;
  $("fStatus").onchange = render;

  $("tbody").onclick = (e) => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const c = list.find(x => x.id === b.dataset.id);
    if (b.dataset.act === "edit") openModal(c);
    if (b.dataset.act === "print") CV.printCertificate(c);
    if (b.dataset.act === "link") navigator.clipboard?.writeText(CV.verifyUrl(c.id)).then(() => toast("Verification link copied"));
    if (b.dataset.act === "del" && confirm(`Delete certificate ${c.id} (${c.name})?`)) {
      const done = () => { list = list.filter(x => x.id !== c.id); save(); toast("Deleted"); };
      if (LIVE) DB.deleteCert(c.id).then(done).catch(fail); else done();
    }
  };

  /* ---------- modal ---------- */
  const form = $("form");
  function openModal(c) {
    editingId = c ? c.id : null;
    photoData = c ? (c.photo || "") : "";
    $("mTitle").textContent = c ? "Edit Certificate" : "New Certificate";
    form.reset(); $("photo").value = "";
    const d = c || { id: newId(), regNo: nextReg(), issueDate: CV.todayISO(), completionDate: CV.todayISO(), status: "valid" };
    [...form.elements].forEach(el => { if (el.name) el.value = d[el.name] || (el.tagName === "SELECT" ? "valid" : ""); });
    $("modal").classList.add("show");
  }
  const closeModal = () => $("modal").classList.remove("show");
  $("addBtn").onclick = () => openModal(null);
  $("cancel").onclick = closeModal;
  $("modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
  $("genId").onclick = () => form.elements.id.value = newId();

  // Resize photo to keep the data file small
  $("photo").onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const W = 200, H = 240, cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      const k = Math.max(W / img.width, H / img.height);
      const w = img.width * k, h = img.height * k;
      cv.getContext("2d").drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      photoData = cv.toDataURL("image/jpeg", 0.75);
      URL.revokeObjectURL(img.src);
      toast("Photo ready");
    };
    img.src = URL.createObjectURL(f);
  };

  $("save").onclick = () => {
    if (!form.reportValidity()) return;
    const d = Object.fromEntries(new FormData(form).entries());
    Object.keys(d).forEach(k => d[k] = String(d[k]).trim());
    if (list.some(c => c.id === d.id && c.id !== editingId)) return alert("This Verification ID already exists.");
    const rec = {
      id: d.id, regNo: d.regNo, name: d.name, parentName: d.parentName, course: d.course,
      duration: d.duration, grade: d.grade, completionDate: d.completionDate, issueDate: d.issueDate,
      expiryDate: d.expiryDate, status: d.status, photo: photoData
    };
    const done = () => {
      if (editingId) list = list.map(c => c.id === editingId ? rec : c);
      else list.push(rec);
      save(); closeModal(); toast(editingId ? "Updated" : "Certificate added");
    };
    if (!LIVE) return done();
    $("save").disabled = true; $("save").textContent = "Saving…";
    DB.saveCert(rec, editingId).then(done).catch(fail)
      .finally(() => { $("save").disabled = false; $("save").textContent = "Save"; });
  };

  /* ---------- export / import ---------- */
  $("exportBtn").onclick = () => {
    const txt = "/* Certificate register – generated by admin.html on " + new Date().toLocaleString() +
      ".\n   Replace data/certificates.js with this file, then upload it. */\nwindow.CERTIFICATES = " +
      JSON.stringify(list, null, 2) + ";\n\n/* Company profile & certificate design */\nwindow.SITE_SETTINGS = " +
      JSON.stringify(pickSettings(), null, 2) + ";\n";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/javascript" }));
    a.download = "certificates.js"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("certificates.js downloaded");
  };

  $("resetBtn").onclick = () => {
    if (!confirm("Discard all unpublished changes and reload the published register?")) return;
    store.del(KEY); store.del(SKEY); list = JSON.parse(published); location.reload();
  };

  // CSV columns: name,course,parentName,regNo,id,duration,grade,completionDate,issueDate,expiryDate,status
  // Dates may be yyyy-mm-dd or dd/mm/yyyy. Blank id/regNo are generated.
  const parseCSV = (t) => {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) { if (ch === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cur); cur = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim()));
  };
  const toISO = (d) => {
    d = (d || "").trim(); const m = d.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
    return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : d;
  };
  $("csvFile").onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(async t => {
      const rows = parseCSV(t.replace(/^﻿/, ""));
      const head = rows.shift().map(h => h.trim());
      let added = 0, skipped = 0;
      const fresh = [];
      rows.forEach(r => {
        const o = {}; head.forEach((h, i) => o[h] = (r[i] || "").trim());
        if (!o.name || !o.course) { skipped++; return; }
        const id = o.id || newId();
        if (list.some(c => c.id === id)) { skipped++; return; }
        const rec = {
          id, regNo: o.regNo || nextReg(), name: o.name, parentName: o.parentName || "", course: o.course,
          duration: o.duration || "", grade: o.grade || "", completionDate: toISO(o.completionDate),
          issueDate: toISO(o.issueDate) || CV.todayISO(), expiryDate: toISO(o.expiryDate),
          status: o.status === "revoked" ? "revoked" : "valid", photo: ""
        };
        list.push(rec); fresh.push(rec);
        added++;
      });
      e.target.value = "";
      if (LIVE && fresh.length) {
        toast("Uploading…");
        try { await DB.saveMany(fresh); }
        catch (err) { list = list.filter(c => !fresh.includes(c)); render(); return fail(err); }
      }
      save();
      toast(`Imported ${added}${skipped ? `, skipped ${skipped}` : ""}`);
    });
  };

  /* ================= Company profile & certificate design ================= */
  const SKEY = "cv_settings_copy";
  const SET_KEYS = ["orgName", "orgShort", "logoStyle", "logoMark", "logoImage", "tagline", "cin", "website", "email", "phone",
    "address", "officeHours", "siteUrl", "themeColor", "certTitle", "certSubtitle", "certBody", "signatories", "approvals"];
  function pickSettings() {
    const o = {};
    SET_KEYS.forEach(k => o[k] = CV.C[k] === undefined ? (k === "signatories" || k === "approvals" ? [] : "") : CV.C[k]);
    return o;
  }
  const pubSnap = JSON.stringify(pickSettings());
  function settingsDirty() { return JSON.stringify(pickSettings()) !== pubSnap; }
  const browserSettings = () => { try { return JSON.parse(store.get(SKEY) || "null"); } catch (e) { return null; } };
  if (!LIVE) { const w = browserSettings(); if (w) Object.assign(CV.C, w); }
  CV.C.signatories = Array.isArray(CV.C.signatories) ? CV.C.signatories : [];
  while (CV.C.signatories.length < 3) CV.C.signatories.push({ name: "", title: "", image: "", bright: 100 });
  CV.C.signatories = CV.C.signatories.slice(0, 3);
  CV.C.approvals = Array.isArray(CV.C.approvals) ? CV.C.approvals : [];

  let pt;
  function preview() {
    clearTimeout(pt);
    pt = setTimeout(() => {
      if ($("setPanel").hidden) return;
      const sample = list[0] || { id: "1234567890", regNo: "REG/2026/0001", name: "Student Name", parentName: "Parent Name",
        course: "Course Name", completionDate: CV.todayISO(), issueDate: CV.todayISO(), status: "valid", photo: "" };
      CV.mountCertificate($("setFrame"), sample);
    }, 150);
  }
  let st;
  function saveSet() {
    preview();
    if (!LIVE) {
      store.set(SKEY, JSON.stringify(pickSettings()));
      $("notice").classList.toggle("show", dirty());
      return;
    }
    $("saveState").textContent = "Saving…";
    clearTimeout(st);
    st = setTimeout(() => {
      const o = pickSettings();
      if (JSON.stringify(o).length > 950000) {
        $("saveState").textContent = "Not saved – images too large";
        return toast("Images are too large – use smaller logo / signature images");
      }
      DB.saveSettings(o)
        .then(() => { $("saveState").textContent = "Saved ✓"; })
        .catch(e => { $("saveState").textContent = "Not saved"; fail(e); });
    }, 800);
  }

  // image -> resized PNG data URL (optionally turns a white background transparent)
  const imgToData = (file, o) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, o.maxW / img.width, o.maxH / img.height);
      const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const x = cv.getContext("2d"); x.drawImage(img, 0, 0, w, h);
      if (o.transparent) {
        const d = x.getImageData(0, 0, w, h), a = d.data;
        for (let i = 0; i < a.length; i += 4) {
          const mn = Math.min(a[i], a[i + 1], a[i + 2]);
          a[i + 3] = Math.min(a[i + 3], Math.max(0, Math.min(255, (250 - mn) / 120 * 255)));
        }
        x.putImageData(d, 0, 0);
      }
      URL.revokeObjectURL(img.src);
      resolve(cv.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("bad image"));
    img.src = URL.createObjectURL(file);
  });

  // plain fields
  document.querySelectorAll("#setPanel [data-k]").forEach(el => {
    const k = el.dataset.k;
    let v = CV.C[k] || "";
    if (k === "themeColor" && !/^#[0-9a-f]{6}$/i.test(v)) v = "#4b2a7b";
    if (k === "logoStyle" && !v) v = CV.C.logoImage ? "image" : "peak";
    el.value = v;
    el.oninput = el.onchange = () => { CV.C[k] = el.value; saveSet(); };
  });

  // logo
  function logoUI() {
    $("logoPrev").hidden = !CV.C.logoImage;
    if (CV.C.logoImage) $("logoPrev").src = CV.C.logoImage;
  }
  $("logoFile").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { CV.C.logoImage = await imgToData(f, { maxW: 480, maxH: 320 }); CV.C.logoStyle = "image";
      document.querySelector('[data-k="logoStyle"]').value = "image"; logoUI(); saveSet(); toast("Logo updated"); }
    catch (err) { toast("Could not read that image"); }
    e.target.value = "";
  };
  $("logoClear").onclick = () => { CV.C.logoImage = ""; logoUI(); saveSet(); };

  // signatories
  function renderSigs() {
    $("sigList").innerHTML = CV.C.signatories.map((p, i) => `
      <div class="sigrow">
        <div class="form">
          <label>Name<input data-sig="${i}" data-f="name" value="${esc(p.name)}"></label>
          <label>Designation<input data-sig="${i}" data-f="title" value="${esc(p.title)}"></label>
          <label class="full">Signature brightness: <b data-bv="${i}">${CV.sigBright(p)}%</b>
            <input type="range" class="range" min="20" max="200" step="5" data-sig="${i}" data-f="bright" value="${CV.sigBright(p)}"></label>
        </div>
        <div class="up">
          <div class="sigprev">${p.image ? `<img src="${esc(p.image)}" alt="" style="${CV.sigFilter(p)}" data-bimg="${i}">` : "No signature"}</div>
          <label class="btn btn-ghost btn-sm" style="margin:0">Upload signature / stamp<input type="file" accept="image/*" hidden data-sigfile="${i}"></label>
          ${p.image ? `<button type="button" class="btn btn-ghost btn-sm" data-sigclear="${i}">Remove</button>` : ""}
        </div>
      </div>`).join("");
  }
  $("sigList").oninput = (e) => {
    const t = e.target; if (t.dataset.sig === undefined) return;
    const i = +t.dataset.sig, sg = CV.C.signatories[i];
    if (t.dataset.f === "bright") {
      sg.bright = +t.value;
      const lbl = document.querySelector(`[data-bv="${i}"]`); if (lbl) lbl.textContent = sg.bright + "%";
      const im = document.querySelector(`[data-bimg="${i}"]`); if (im) im.setAttribute("style", CV.sigFilter(sg));
    } else sg[t.dataset.f] = t.value;
    saveSet();
  };
  $("sigList").onchange = async (e) => {
    const t = e.target; if (t.dataset.sigfile === undefined) return;
    const f = t.files[0]; if (!f) return;
    try {
      CV.C.signatories[+t.dataset.sigfile].image = await imgToData(f, { maxW: 480, maxH: 240, transparent: $("sigTransp").checked });
      renderSigs(); saveSet(); toast("Signature updated");
    } catch (err) { toast("Could not read that image"); }
  };
  $("sigList").onclick = (e) => {
    const b = e.target.closest("[data-sigclear]"); if (!b) return;
    CV.C.signatories[+b.dataset.sigclear].image = ""; renderSigs(); saveSet();
  };

  // approval logos
  function renderAps() {
    $("apList").innerHTML = CV.C.approvals.map((a, i) => `
      <div class="aprow">
        <div class="ap"><img src="${esc(a.image)}" alt=""></div>
        <input data-ap="${i}" value="${esc(a.alt || "")}" placeholder="Logo name (e.g. ISO 9001:2015)">
        <button type="button" class="btn btn-red btn-sm" data-apdel="${i}">Remove</button>
      </div>`).join("") || `<p class="note">No logos yet.</p>`;
    $("apAdd").hidden = CV.C.approvals.length >= 5;
  }
  $("apList").oninput = (e) => {
    const t = e.target; if (t.dataset.ap === undefined) return;
    CV.C.approvals[+t.dataset.ap].alt = t.value; saveSet();
  };
  $("apList").onclick = (e) => {
    const b = e.target.closest("[data-apdel]"); if (!b) return;
    CV.C.approvals.splice(+b.dataset.apdel, 1); renderAps(); saveSet();
  };
  $("apAdd").onclick = () => $("apFile").click();
  $("apFile").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const image = await imgToData(f, { maxW: 300, maxH: 300 });
      CV.C.approvals.push({ alt: f.name.replace(/\.[^.]+$/, ""), image });
      renderAps(); saveSet(); toast("Logo added");
    } catch (err) { toast("Could not read that image"); }
    e.target.value = "";
  };

  /* ---------- one-time move: browser data -> online database ---------- */
  let migCerts = [], migSettings = null;
  function checkMigration() {
    if (!LIVE) return;
    const have = new Set(list.map(c => c.id));
    // the old browser copy; if there is none, the published file minus the 3 demo certificates
    const SAMPLES = ["4827163950", "5391027746", "6602914483"];
    const src = store.get(KEY) ? browserList() : (window.CERTIFICATES || []).filter(c => !SAMPLES.includes(String(c.id)));
    migCerts = src.filter(c => c && CV.okId(c.id) && !have.has(String(c.id)));
    const bs = browserSettings();
    migSettings = !DB.settingsInDB
      ? Object.assign({}, window.SITE_CONFIG || {}, window.SITE_SETTINGS || {}, bs || {})
      : null;
    $("migN").textContent = migCerts.length;
    $("migrate").classList.toggle("show", migCerts.length > 0 || !!migSettings);
  }
  $("migrateBtn").onclick = async () => {
    if (!confirm(`Upload ${migCerts.length} certificate(s)${migSettings ? " and the company profile" : ""} to the online database?`)) return;
    $("migrateBtn").disabled = true;
    try {
      if (migCerts.length) await DB.saveMany(migCerts.map(c => Object.assign({}, c, { id: String(c.id) })));
      if (migSettings) {
        SET_KEYS.forEach(k => { if (migSettings[k] !== undefined) CV.C[k] = migSettings[k]; });
        await DB.saveSettings(pickSettings());
        DB.settingsInDB = true;
      }
      store.del(KEY); store.del(SKEY);
      toast("Moved online ✓");
      setTimeout(() => location.reload(), 900);
    } catch (e) { fail(e); $("migrateBtn").disabled = false; }
  };

  // tabs
  document.querySelectorAll(".tabs2 .tab").forEach(b => b.onclick = () => {
    const set = b.dataset.tab === "set";
    document.querySelectorAll(".tabs2 .tab").forEach(x => x.classList.toggle("on", x === b));
    $("regPanel").hidden = set; $("setPanel").hidden = !set;
    if (set) preview();
  });

  logoUI(); renderSigs(); renderAps();

  render();
});
