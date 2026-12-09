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

const FOOTER_HTML = `
  <div class="footer-grid">
    <div>
      <h3>Gandhi Clinic</h3>
      <p>Family physicians in Andheri West since 1996.</p>
      <p>Morning 10 AM–1 PM<br />Evening 6 PM–9 PM</p>
    </div>
    <div>
      <h3>Dr. Hitesh P. Gandhi</h3>
      <p>Manmandir, Cooperative Housing Society, Sitladevi Chawl, D.N. Nagar, Andheri West, Mumbai 400058</p>
      <p><a href="tel:+919869999178">98699 99178</a></p>
      <p><a href="mailto:doctorhiteshgandhi@gmail.com">doctorhiteshgandhi@gmail.com</a></p>
      <p><a href="https://maps.app.goo.gl/azK8mMuyozDHp8Wc8" target="_blank" rel="noopener">Open his map</a></p>
    </div>
    <div>
      <h3>Dr. Mona Gandhi</h3>
      <p>Shop 4, Dhanashree Heights, Azad Nagar, Veera Desai Road, Andheri (W) 400058</p>
      <p><a href="tel:+919867510576">98675 10576</a></p>
      <p><a href="mailto:doctormonagandhi@gmail.com">doctormonagandhi@gmail.com</a></p>
      <p><a href="https://www.google.com/maps/search/?api=1&query=Dhanashree+Heights+Azad+Nagar+Andheri+West" target="_blank" rel="noopener">Open her map</a></p>
    </div>
    <div>
      <h3>Pages</h3>
      <ul>
        <li><a href="doctors.html">Doctors</a></li>
        <li><a href="appointment.html">Book a visit</a></li>
        <li><a href="locations.html">Maps</a></li>
        <li><a href="offers.html">Lab tests</a></li>
        <li><a href="reviews.html">Google reviews</a></li>
        <li><a href="contact.html">Contact</a></li>
        <li><a href="about.html">About</a></li>
      </ul>
    </div>
  </div>
  <p class="footer-copy">© <span data-year></span> Gandhi Clinic · Andheri West, Mumbai</p>
`;

function placeFooter() {
  document.querySelectorAll(".foot").forEach((el) => el.remove());
  if (document.querySelector(".site-footer")) {
    document.querySelectorAll("[data-year]").forEach((el) => {
      el.textContent = String(new Date().getFullYear());
    });
    return;
  }
  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML = FOOTER_HTML;
  const host = document.querySelector(".app") || document.body;
  host.appendChild(footer);
  footer.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
}

placeFooter();
