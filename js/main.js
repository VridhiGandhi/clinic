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

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();
