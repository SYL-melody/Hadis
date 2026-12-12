document.querySelectorAll("[data-i]").forEach((el) => {
  el.innerHTML = ic(el.dataset.i, el.closest("aside") ? 20 : 15);
});
document.querySelectorAll("[data-mark]").forEach((el) => {
  el.innerHTML = logo(24);
});
