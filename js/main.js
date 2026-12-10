document.querySelectorAll(".menu-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelector(".links")?.classList.toggle("open");
  });
});

const page = document.body.dataset.page;
if (page) {
  document.querySelectorAll("nav.links a").forEach((a) => {
    if (a.dataset.page === page) a.classList.add("active");
  });
}

const year = String(new Date().getFullYear());
const FOOTER_HTML = `<p class="footer-copy" style="margin:0;border:0;padding:0">© <span data-year></span> Gandhi Clinic</p>`;

function placeFooter() {
  document.querySelectorAll(".foot").forEach((el) => el.remove());
  if (document.querySelector(".site-footer")) {
    document.querySelectorAll("[data-year]").forEach((el) => {
      el.textContent = year;
    });
    return;
  }
  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML = FOOTER_HTML;
  const host = document.querySelector(".app") || document.body;
  host.appendChild(footer);
  footer.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = year;
  });
}

function clinicStatus() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const hour = Number(parts.find((p) => p.type === "hour").value);
  const minute = Number(parts.find((p) => p.type === "minute").value);
  const mins = hour * 60 + minute;
  if (mins >= 10 * 60 && mins < 13 * 60) return { open: true, label: "OPD open now · morning" };
  if (mins >= 18 * 60 && mins < 21 * 60) return { open: true, label: "OPD open now · evening" };
  if (mins < 10 * 60) return { open: false, label: "Closed · opens 10 AM" };
  if (mins < 18 * 60) return { open: false, label: "Closed · opens 6 PM" };
  return { open: false, label: "Closed · opens 10 AM tomorrow" };
}

function placeOpenChip() {
  if (page === "login") return;
  const intro = document.querySelector(".page-intro") || document.querySelector(".app-body");
  if (!intro || document.querySelector(".open-chip")) return;
  const status = clinicStatus();
  const chip = document.createElement("p");
  chip.className = "open-chip" + (status.open ? " is-open" : "");
  chip.textContent = status.label;
  intro.prepend(chip);
}

function placeBookChrome() {
  if (page === "login") return;

  const nav = document.querySelector("nav.links");
  if (nav && !nav.querySelector("[data-page='appointment']")) {
    const tab = document.createElement("a");
    tab.href = "appointment.html";
    tab.dataset.page = "appointment";
    tab.className = "nav-book";
    tab.textContent = "Book appointment";
    nav.appendChild(tab);
  }
  const bookTab = document.querySelector("nav.links [data-page='appointment']");
  if (bookTab) {
    bookTab.classList.add("nav-book");
    if (page === "appointment") bookTab.classList.add("active");
  }

  const end = document.querySelector(".header-end");
  if (end) {
    let headerBook = end.querySelector("a[href='appointment.html'], a[href^='appointment.html']");
    if (!headerBook) {
      headerBook = document.createElement("a");
      headerBook.href = "appointment.html";
      headerBook.textContent = "Book appointment";
      end.appendChild(headerBook);
    }
    headerBook.classList.add("btn-book");
    headerBook.classList.remove("btn-pink");
    if (!headerBook.textContent.toLowerCase().includes("book")) {
      headerBook.textContent = "Book appointment";
    } else if (headerBook.textContent.trim() === "Book") {
      headerBook.textContent = "Book appointment";
    }
  }

  if (page !== "appointment" && page !== "admin" && !document.querySelector(".book-dock")) {
    const dock = document.createElement("a");
    dock.className = "book-dock";
    dock.href = "appointment.html";
    dock.innerHTML = "<strong>Book appointment</strong><span>10 AM–1 PM · 6 PM–9 PM</span>";
    document.body.appendChild(dock);
    document.body.classList.add("has-book-dock");
  }
}

placeFooter();
placeOpenChip();
placeBookChrome();
