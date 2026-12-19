// Вибір мови з меню запам'ятовуємо: далі сайт відкриватиметься нею.
document.querySelectorAll(".lang-menu a, .foot-langs a").forEach(function (a) {
  a.addEventListener("click", function () {
    const code = a.dataset.lang;
    try { if (code) localStorage.setItem("tc-lang", code); } catch (e) {}
  });
});

// Меню мов закривається, коли натиснути поза ним.
document.addEventListener("click", function (e) {
  document.querySelectorAll("details.lang[open]").forEach(function (d) { if (!d.contains(e.target)) d.removeAttribute("open"); });
});

(function () {
  // Шапка стає склом, коли сторінку прогорнули.
  const top = document.getElementById("top");
  const onScroll = function () { top.classList.toggle("scrolled", window.scrollY > 24); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
