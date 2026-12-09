document.querySelectorAll(".review-card").forEach((card) => {
  const buttons = [...card.querySelectorAll(".stars button")];
  const link = card.querySelector(".js-google-review");
  const url = card.dataset.google;

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const n = Number(btn.dataset.stars);
      buttons.forEach((b) => {
        b.classList.toggle("on", Number(b.dataset.stars) <= n);
      });
      if (link && url) {
        link.textContent = "Post " + n + "★ on Google";
      }
    });
  });
});
