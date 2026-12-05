/* Admin page: manage the certificate register and export data/certificates.js */
(function () {
  CV.layout("");
  const { esc, fmtDate, statusOf, toast } = CV;
  const KEY = "cv_working_copy";
  const $ = (id) => document.getElementById(id);

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { toast("Browser storage is full or blocked"); } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  const published = JSON.stringify(window.CERTIFICATES || []);
  let list = JSON.parse(store.get(KEY) || published);
  let editingId = null;
  let photoData = "";

  /* ---------- PIN ---------- */
  const unlock = () => {
    if ($("pin").value === String(CV.C.adminPin)) {
      sessionStorage.setItem("cv_admin", "1");
      $("lock").hidden = true; $("app").hidden = false; render();
    } else $("pinErr").textContent = "Wrong PIN";
  };
  $("unlock").onclick = unlock;
  $("pin").onkeydown = (e) => e.key === "Enter" && unlock();
  try { if (sessionStorage.getItem("cv_admin")) { $("lock").hidden = true; $("app").hidden = false; } } catch (e) {}

  /* ---------- helpers ---------- */
  const save = () => { store.set(KEY, JSON.stringify(list)); render(); };
  const dirty = () => JSON.stringify(list) !== published;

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
    $("notice").classList.toggle("show", dirty());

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
      list = list.filter(x => x.id !== c.id); save(); toast("Deleted");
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
  $("modal").onclick = (e) => e.target.id === "modal" && closeModal();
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
    if (editingId) list = list.map(c => c.id === editingId ? rec : c);
    else list.push(rec);
    save(); closeModal(); toast(editingId ? "Updated" : "Certificate added");
  };

  /* ---------- export / import ---------- */
  $("exportBtn").onclick = () => {
    const txt = "/* Certificate register – generated by admin.html on " + new Date().toLocaleString() +
      ".\n   Replace data/certificates.js with this file, then upload it. */\nwindow.CERTIFICATES = " +
      JSON.stringify(list, null, 2) + ";\n";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/javascript" }));
    a.download = "certificates.js"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("certificates.js downloaded");
  };

  $("resetBtn").onclick = () => {
    if (!confirm("Discard all unpublished changes and reload the published register?")) return;
    store.del(KEY); list = JSON.parse(published); render();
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
    f.text().then(t => {
      const rows = parseCSV(t.replace(/^﻿/, ""));
      const head = rows.shift().map(h => h.trim());
      let added = 0, skipped = 0;
      rows.forEach(r => {
        const o = {}; head.forEach((h, i) => o[h] = (r[i] || "").trim());
        if (!o.name || !o.course) { skipped++; return; }
        const id = o.id || newId();
        if (list.some(c => c.id === id)) { skipped++; return; }
        list.push({
          id, regNo: o.regNo || nextReg(), name: o.name, parentName: o.parentName || "", course: o.course,
          duration: o.duration || "", grade: o.grade || "", completionDate: toISO(o.completionDate),
          issueDate: toISO(o.issueDate) || CV.todayISO(), expiryDate: toISO(o.expiryDate),
          status: o.status === "revoked" ? "revoked" : "valid", photo: ""
        });
        added++;
      });
      save(); e.target.value = "";
      toast(`Imported ${added}${skipped ? `, skipped ${skipped}` : ""}`);
    });
  };

  render();
})();
