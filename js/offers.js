(function () {
  const host = document.getElementById("lab-catalog");
  if (!host) return;

  function card(t) {
    const el = document.createElement("article");
    el.className = "panel lab-card";
    if (t.imageUrl) {
      const img = document.createElement("img");
      img.src = t.imageUrl;
      img.alt = "";
      el.appendChild(img);
    }
    if (t.category) {
      const k = document.createElement("p");
      k.className = "kicker";
      k.textContent = t.category;
      el.appendChild(k);
    }
    const h = document.createElement("h2");
    h.textContent = t.name || "Lab test";
    el.appendChild(h);
    const price = document.createElement("div");
    price.className = "price";
    price.textContent = "₹" + (t.price || 0);
    el.appendChild(price);
    const p = document.createElement("p");
    p.textContent = t.description || "";
    el.appendChild(p);
    return el;
  }

  async function render() {
    const g = window.gandhiAuth;
    if (!g || !g.db) return;
    try {
      const snap = await g.db.collection("labTests").orderBy("mainCategory").get();
      const tests = snap.docs.map((d) => d.data());
      if (!tests.length) return;
      host.innerHTML = "";
      const groups = {};
      tests.forEach((t) => {
        const main = t.mainCategory || "Lab tests";
        groups[main] = groups[main] || [];
        groups[main].push(t);
      });
      Object.keys(groups).forEach((main) => {
        const h = document.createElement("h2");
        h.className = "lab-main-title";
        h.textContent = main;
        host.appendChild(h);
        const grid = document.createElement("div");
        grid.className = "grid-3";
        groups[main].forEach((t) => grid.appendChild(card(t)));
        host.appendChild(grid);
      });
    } catch (err) {
      /* keep printed fallback */
    }
  }

  document.addEventListener("gandhi-auth", render);
})();
