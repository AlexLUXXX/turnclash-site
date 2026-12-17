// Turnclash: номер версії, посилання на файли і TestFlight.
// version.json дописує збирання (.github/workflows/site.yml), config.json — посилання TestFlight.
(async function () {
  async function load(name) {
    try {
      const r = await fetch(name, { cache: "no-store" });
      return r.ok ? await r.json() : {};
    } catch (e) {
      return {};
    }
  }
  const [ver, cfg] = await Promise.all([load("version.json"), load("config.json")]);

  const v = ver.version ? "Версія " + ver.version + (ver.date ? " від " + ver.date : "") : "";
  document.getElementById("version").textContent = v;
  document.getElementById("foot-version").textContent = v;

  // Файли лежать в останньому випуску відкритого репозиторію сайту, імена сталі.
  document.querySelectorAll(".dl[data-file]").forEach(function (a) {
    if (ver.repo) {
      a.href = "https://github.com/" + ver.repo + "/releases/latest/download/" + a.dataset.file;
    } else {
      a.classList.add("off");
    }
  });

  function testflight(id, url) {
    const a = document.getElementById(id);
    const note = document.getElementById(id + "-note");
    if (url && /^https:\/\/testflight\.apple\.com\//.test(url)) {
      a.href = url;
      note.textContent = "Відкрити в TestFlight";
    } else {
      a.classList.add("off");
      note.textContent = "Скоро";
    }
  }
  testflight("tf-ios", cfg.testflight_ios);
  testflight("tf-mac", cfg.testflight_mac);
})();
