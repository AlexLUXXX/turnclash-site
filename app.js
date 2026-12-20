// Turnclash: номер версії, посилання на файли і TestFlight, анімації сторінки.
// version.json дописує збирання (.github/workflows/site.yml), config.json — посилання TestFlight.
document.documentElement.classList.add("js");
// Тексти сторінки її мовою кладе build_site.py у window.TC.
const T = window.TC || {};

(async function () {
  async function load(name) {
    try {
      const r = await fetch(name, { cache: "no-store" });
      return r.ok ? await r.json() : {};
    } catch (e) {
      return {};
    }
  }
  const [ver, cfg] = await Promise.all([load("/version.json"), load("/config.json")]);

  if (ver.version) {
    const word = T.version_word || "Beta";
    document.getElementById("version").textContent = word + " " + ver.version;
    document.getElementById("foot-version").textContent =
      word + " " + ver.version + (ver.date ? (T.from_word ? " " + T.from_word + " " : " · ") + ver.date : "");
  }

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
      a.target = "_blank";
      a.rel = "noopener";
      note.textContent = T.tf_open || "TestFlight";
    } else {
      a.classList.add("off");
      note.textContent = T.soon || "Soon";
    }
  }
  testflight("tf-ios", cfg.testflight_ios);
  testflight("tf-mac", cfg.testflight_mac);

  // «Завантажити гру» сама визначає пристрій: iPhone/iPad і Mac — TestFlight, Android — APK, Windows — ZIP.
  // Не впізнали пристрій або файлу ще немає — просто гортаємо до «Встановити».
  (function () {
    const ua = navigator.userAgent || "";
    const touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1; // iPad з iPadOS видає себе за Mac
    const ok = function (el) { return el && !el.classList.contains("off") && /^https:/.test(el.href); };
    let pick = null;
    if (/iPhone|iPad|iPod/.test(ua) || touchMac) pick = document.getElementById("tf-ios");
    else if (/Android/.test(ua)) pick = document.querySelector('.dl[data-file$=".apk"]');
    else if (/Macintosh|Mac OS X/.test(ua)) {
      // На Маці питаємо: TestFlight чи архів ZIP. Якщо є лише одне — ведемо туди.
      const tf = document.getElementById("tf-mac");
      const zip = document.querySelector('.dl[data-file="Turnclash-Mac.zip"]');
      if (ok(tf) && ok(zip)) { macChoice(tf, zip); return; }
      pick = ok(tf) ? tf : zip;
    }
    else if (/Windows/.test(ua)) pick = document.querySelector('.dl[data-file*="Windows"]');
    if (!ok(pick)) return;
    document.querySelectorAll("[data-get]").forEach(function (b) {
      b.href = pick.href;
      if (pick.target) { b.target = pick.target; b.rel = "noopener"; }
    });
  })();

  function macChoice(tf, zip) {
    const box = document.getElementById("mac-pick");
    const tfA = document.getElementById("mac-pick-tf");
    const zipA = document.getElementById("mac-pick-zip");
    tfA.href = tf.href; tfA.target = "_blank"; tfA.rel = "noopener";
    zipA.href = zip.href;
    let back = null;
    function close() {
      box.classList.remove("show");
      document.removeEventListener("keydown", onKey);
      setTimeout(function () { box.hidden = true; if (back) back.focus(); }, 250);
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    box.querySelectorAll("[data-close]").forEach(function (el) { el.addEventListener("click", close); });
    [tfA, zipA].forEach(function (el) { el.addEventListener("click", function () { setTimeout(close, 150); }); });
    document.querySelectorAll("[data-get]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        back = b;
        box.hidden = false;
        requestAnimationFrame(function () { box.classList.add("show"); tfA.focus(); });
        document.addEventListener("keydown", onKey);
      });
    });
  }

  // Відгук. config.json: feedback_url — адреса, що приймає POST (JSON), або feedback_email — тоді
  // відкривається поштова програма з готовим листом. Без жодного — кнопка пояснює, що відгуки скоро.
  const form = document.getElementById("fb-form");
  const status = document.getElementById("fb-status");
  const send = form.querySelector(".fb-send");
  const fbUrl = /^https:\/\//.test(cfg.feedback_url || "") ? cfg.feedback_url : "";
  const fbMail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cfg.feedback_email || "") ? cfg.feedback_email : "";
  function say(t, cls) {
    status.textContent = t;
    status.className = "fb-status" + (cls ? " " + cls : "");
  }
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const d = new FormData(form);
    const text = String(d.get("text") || "").trim();
    const box = form.querySelector("textarea").parentElement;
    if (text.length < 3) {
      box.classList.add("bad");
      say(T.fb_short, "err");
      form.querySelector("textarea").focus();
      return;
    }
    box.classList.remove("bad");
    const kinds = { bug: T.fb_k1, idea: T.fb_k2, other: T.fb_k3 };
    const sel = function (name) { const o = form.elements[name]; return o.options[o.selectedIndex].text; };
    const data = {
      kind: d.get("kind"), lang: T.lang || "", game: d.get("game"), device: d.get("device"), text: text,
      contact: String(d.get("contact") || "").trim(), version: ver.version || "", page: location.href,
      agent: navigator.userAgent,
    };
    if (fbUrl) {
      send.disabled = true;
      say(T.fb_sending);
      try {
        const r = await fetch(fbUrl, {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(data),
        });
        if (!r.ok) throw new Error(r.status);
        form.reset();
        say(T.fb_ok, "ok");
      } catch (err) {
        say(T.fb_err, "err");
      }
      send.disabled = false;
    } else if (fbMail) {
      const body = kinds[data.kind] + " · " + sel("game") + " · " + sel("device") + " · " + (data.version || "—") +
        " · " + (T.lang || "") + (data.contact ? "\n" + data.contact : "") + "\n\n" + text;
      location.href = "mailto:" + fbMail + "?subject=" + encodeURIComponent("Turnclash: " + kinds[data.kind]) +
        "&body=" + encodeURIComponent(body);
      say(T.fb_mail, "ok");
    } else {
      say(T.fb_later, "err");
    }
  });
})();

(function () {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Поява блоків під час гортання; сусіди з'являються один за одним.
  const items = document.querySelectorAll(".reveal");
  if (still || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
  } else {
    items.forEach(function (el) {
      const sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains("reveal"); });
      el.style.setProperty("--d", Math.min(sibs.indexOf(el), 6) * 0.08 + "s");
    });
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach(function (el) {
      // Перший екран показуємо одразу, не чекаючи спостерігача.
      if (!el.closest(".hero")) io.observe(el);
    });
  }

  if (still || !fine) return;

  // Віяло кадрів ледь повертається за мишею.
  const hero = document.querySelector(".hero");
  const fan = document.querySelector(".fan");
  let raf = 0;
  hero.addEventListener("pointermove", function (e) {
    const r = hero.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      fan.style.setProperty("--mx", mx.toFixed(3));
      fan.style.setProperty("--my", my.toFixed(3));
    });
  });
  hero.addEventListener("pointerleave", function () {
    fan.style.setProperty("--mx", 0);
    fan.style.setProperty("--my", 0);
  });

  // Картки ігор нахиляються під мишею, по них біжить відблиск.
  document.querySelectorAll(".tilt").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--rx", ((x - 0.5) * 12).toFixed(2) + "deg");
      card.style.setProperty("--ry", ((0.5 - y) * 10).toFixed(2) + "deg");
      card.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
      card.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
    });
    card.addEventListener("pointerleave", function () {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });
})();

// Кнопка «Як грати» відкриває її опис і правила (ті самі, що у вікні «Як грати» в грі).
(function () {
  const modal = document.getElementById("rules-modal");
  const slot = document.getElementById("rules-slot");
  const store = document.querySelector(".rules-store");
  if (!modal || !slot || !store) return;
  let cur = null, back = null;
  function open(id, from) {
    const box = document.getElementById("rules-" + id);
    if (!box) return;
    if (cur) store.appendChild(cur);
    cur = box; box.hidden = false; slot.appendChild(box); slot.scrollTop = 0;
    modal.querySelector(".rules-box").setAttribute("aria-labelledby", "rules-" + id + "-h");
    back = from || null;
    modal.hidden = false;
    document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(function () { modal.classList.add("show"); modal.querySelector(".rules-x").focus({ preventScroll: true }); });
    if (location.hash !== "#rules-" + id) history.replaceState(null, "", "#rules-" + id);
  }
  function close() {
    if (modal.hidden) return;
    modal.classList.remove("show");
    document.documentElement.style.overflow = "";
    if (location.hash.indexOf("#rules-") === 0) history.replaceState(null, "", location.pathname + location.search);
    setTimeout(function () { modal.hidden = true; if (cur) { cur.hidden = true; store.appendChild(cur); cur = null; } if (back) back.focus({ preventScroll: true }); }, 300);
  }
  document.querySelectorAll("button[data-game]").forEach(function (button) {
    button.addEventListener("click", function () { open(button.dataset.game, button); });
  });
  modal.querySelectorAll("[data-close]").forEach(function (el) { el.addEventListener("click", close); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden && document.getElementById("mac-pick").hidden) close(); });
  // Кнопки внизу правил: «Грати в браузері» просто йде, «Завантажити» — закриває вікно й веде як зазвичай.
  store.querySelectorAll('.rules-cta a[href="#download"]').forEach(function (a) {
    a.addEventListener("click", function () { if (a.getAttribute("href") === "#download") close(); });
  });
  // Нарди: довгі й короткі.
  store.querySelectorAll(".rv-tabs").forEach(function (tabs) {
    tabs.addEventListener("click", function (e) {
      const b = e.target.closest("button[data-rv]");
      if (!b) return;
      tabs.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      tabs.parentElement.querySelectorAll(".rv").forEach(function (rv) { rv.hidden = rv.dataset.rv !== b.dataset.rv; });
    });
  });
  function fromHash() {
    const m = /^#rules-(\w+)$/.exec(location.hash);
    if (m) open(m[1]); else close();
  }
  window.addEventListener("hashchange", fromHash);
  if (/^#rules-/.test(location.hash)) fromHash();
})();
