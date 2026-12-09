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

const FOOTER_HTML =
  page === "login"
    ? `<p class="footer-copy" style="margin:0;border:0;padding:0">© <span data-year></span> Gandhi Clinic</p>`
    : `
  <div class="footer-bar">
    <p>10 AM–1 PM · 6 PM–9 PM</p>
    <p><a href="tel:+919869999178">Hitesh 98699 99178</a></p>
    <p><a href="tel:+919867510576">Mona 98675 10576</a></p>
    <p><a href="locations.html">Maps</a></p>
  </div>
  <p class="footer-copy">© <span data-year></span> Gandhi Clinic</p>
`;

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

placeFooter();
