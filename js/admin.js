(function () {
  const notice = document.getElementById("lab-notice");
  const form = document.getElementById("lab-form");
  if (!form) return;

  function db() {
    return window.gandhiAuth && window.gandhiAuth.db;
  }

  function showNotice(text, kind) {
    notice.textContent = text;
    notice.className = "notice " + (kind || "show");
  }

  function fmtTime(value) {
    if (!value) return "—";
    if (value.toDate) return value.toDate().toLocaleString("en-IN");
    if (typeof value === "string") {
      const d = new Date(value);
      return isNaN(d) ? value : d.toLocaleString("en-IN");
    }
    return "—";
  }

  document.querySelectorAll(".admin-tabs [data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".admin-tabs [data-tab]").forEach((b) => b.classList.toggle("on", b === btn));
      ["tests", "patients", "visits"].forEach((id) => {
        const el = document.getElementById("tab-" + id);
        if (el) el.hidden = id !== btn.dataset.tab;
      });
    });
  });

  const preview = document.getElementById("lab-preview");
  document.getElementById("lab-pic").addEventListener("change", () => {
    const file = document.getElementById("lab-pic").files[0];
    if (!file) {
      preview.hidden = !preview.dataset.keep;
      return;
    }
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
  });

  function resetLabForm() {
    form.reset();
    document.getElementById("lab-id").value = "";
    preview.removeAttribute("src");
    preview.hidden = true;
    delete preview.dataset.keep;
  }
  document.getElementById("lab-reset").addEventListener("click", resetLabForm);

  async function uploadPic(id, file) {
    if (!file) return "";
    if (!firebase.storage) throw new Error("storage");
    const ref = firebase.storage().ref("labTests/" + id + "/" + Date.now() + "-" + file.name.replace(/[^\w.\-]/g, "_"));
    await ref.put(file);
    return ref.getDownloadURL();
  }

  async function loadTests() {
    const snap = await db().collection("labTests").orderBy("mainCategory").get();
    const tests = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const mains = [...new Set(tests.map((t) => t.mainCategory).filter(Boolean))];
    const cats = [...new Set(tests.map((t) => t.category).filter(Boolean))];
    document.getElementById("lab-main-list").innerHTML = mains.map((m) => "<option value=\"" + m.replace(/"/g, "") + "\">").join("");
    document.getElementById("lab-cat-list").innerHTML = cats.map((m) => "<option value=\"" + m.replace(/"/g, "") + "\">").join("");

    const host = document.getElementById("lab-admin-list");
    if (!tests.length) {
      host.innerHTML = "<p class='slot-note'>No lab tests yet. Add one above — it will show on the Lab tests page.</p>";
      return;
    }
    host.innerHTML = tests
      .map((t) => {
        const img = t.imageUrl
          ? "<img class='lab-thumb' alt='' src='" + t.imageUrl.replace(/'/g, "") + "' />"
          : "";
        return (
          "<article class='panel lab-admin-row'>" +
          img +
          "<div><p class='kicker'></p><h3></h3><p class='price'></p><p></p>" +
          "<div class='doc-actions'>" +
          "<button type='button' class='btn-ghost' data-edit></button>" +
          "<button type='button' class='btn-ghost' data-del>Delete</button>" +
          "</div></div></article>"
        );
      })
      .join("");
    [...host.querySelectorAll(".lab-admin-row")].forEach((row, i) => {
      const t = tests[i];
      row.querySelector(".kicker").textContent = (t.mainCategory || "") + " · " + (t.category || "");
      row.querySelector("h3").textContent = t.name || "";
      row.querySelector(".price").textContent = "₹" + (t.price || 0);
      row.querySelector("div > p:not(.kicker):not(.price)").textContent = t.description || "";
      row.querySelector("[data-edit]").textContent = "Edit";
      row.querySelector("[data-edit]").addEventListener("click", () => {
        document.getElementById("lab-id").value = t.id;
        document.getElementById("lab-main").value = t.mainCategory || "";
        document.getElementById("lab-cat").value = t.category || "";
        document.getElementById("lab-name").value = t.name || "";
        document.getElementById("lab-desc").value = t.description || "";
        document.getElementById("lab-price").value = t.price || "";
        if (t.imageUrl) {
          preview.src = t.imageUrl;
          preview.hidden = false;
          preview.dataset.keep = "1";
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      row.querySelector("[data-del]").addEventListener("click", async () => {
        if (!window.confirm("Remove this test from the website?")) return;
        await db().collection("labTests").doc(t.id).delete();
        loadTests();
      });
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!window.isClinicStaff()) {
      showNotice("Only clinic staff can add tests.", "warn");
      return;
    }
    const file = document.getElementById("lab-pic").files[0];
    const data = {
      mainCategory: document.getElementById("lab-main").value.trim(),
      category: document.getElementById("lab-cat").value.trim(),
      name: document.getElementById("lab-name").value.trim(),
      description: document.getElementById("lab-desc").value.trim(),
      price: Number(document.getElementById("lab-price").value),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    };
    showNotice("Saving…", "show");
    try {
      let id = document.getElementById("lab-id").value;
      if (!id) {
        const ref = await db().collection("labTests").add({
          ...data,
          imageUrl: "",
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
        id = ref.id;
      }
      if (file) {
        data.imageUrl = await uploadPic(id, file);
      }
      await db().collection("labTests").doc(id).set(data, { merge: true });
      resetLabForm();
      showNotice("Saved. It is now on the Lab tests page.", "show");
      loadTests();
    } catch (err) {
      showNotice(
        "Could not save. Publish Firestore labTests rules, and Storage rules if you added a picture. " +
          ((err && err.message) || ""),
        "warn"
      );
    }
  });

  async function loadPatients() {
    const tbody = document.querySelector("#patient-table tbody");
    tbody.innerHTML = "<tr><td colspan='6'>Loading…</td></tr>";
    try {
      const snap = await db().collection("users").get();
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
      if (!rows.length) {
        tbody.innerHTML = "<tr><td colspan='6'>No patients yet.</td></tr>";
        return;
      }
      tbody.innerHTML = "";
      rows.forEach((u) => {
        const tr = document.createElement("tr");
        [u.name, u.phone, u.age, u.gender, fmtTime(u.createdAt), fmtTime(u.lastLoginAt)].forEach((v) => {
          const td = document.createElement("td");
          td.textContent = v == null || v === "" ? "—" : String(v);
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    } catch (err) {
      tbody.innerHTML =
        "<tr><td colspan='6'>Could not load patients. Update Firestore users read rules for clinic staff.</td></tr>";
    }
  }

  async function loadVisits() {
    const tbody = document.querySelector("#visit-table tbody");
    tbody.innerHTML = "<tr><td colspan='10'>Loading…</td></tr>";
    try {
      const [usersSnap, apptSnap] = await Promise.all([
        db().collection("users").get(),
        db().collection("appointments").get(),
      ]);
      const users = {};
      usersSnap.forEach((d) => {
        users[d.id] = d.data();
      });
      const rows = apptSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      rows.sort((a, b) => {
        const da = String(a.date || "");
        const dbv = String(b.date || "");
        if (da !== dbv) return dbv.localeCompare(da);
        return String(b.slot || "").localeCompare(String(a.slot || ""));
      });
      if (!rows.length) {
        tbody.innerHTML = "<tr><td colspan='10'>No appointments yet.</td></tr>";
        return;
      }
      tbody.innerHTML = "";
      rows.forEach((a) => {
        const u = users[a.uid] || {};
        const tr = document.createElement("tr");
        [
          a.date,
          a.slot,
          a.name || u.name,
          a.phone || u.phone,
          u.age,
          u.gender,
          a.doctor,
          a.clinic,
          a.reason,
          fmtTime(a.createdAt),
        ].forEach((v) => {
          const td = document.createElement("td");
          td.textContent = v == null || v === "" ? "—" : String(v);
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    } catch (err) {
      tbody.innerHTML =
        "<tr><td colspan='10'>Could not load appointments. Update Firestore appointments read rules for clinic staff.</td></tr>";
    }
  }

  document.addEventListener("gandhi-auth", async () => {
    if (!window.isClinicStaff()) {
      document.querySelector(".app-body").innerHTML =
        "<div class='page-intro'><h1>Clinic desk</h1><p>Log in with a clinic mobile number to use this page (Hitesh, Mona, or the site admin number).</p></div>";
      return;
    }
    try {
      await loadTests();
    } catch (err) {
      document.getElementById("lab-admin-list").innerHTML =
        "<p class='slot-note'>Could not load tests. Add the labTests rules in Firestore.</p>";
    }
    loadPatients();
    loadVisits();
  });
})();
