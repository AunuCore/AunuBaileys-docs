// @aunucore/baileys Docs (v3) — UX helpers + REAL-TIME version data from the npm registry.
// Every version shown on the site (chip, downloads, footer, version table) is
// fetched live from registry.npmjs.org on each page load; the static HTML
// values are only a fallback if the registry can't be reached.
(function () {
  var burger = document.querySelector(".burger");
  var sidebar = document.querySelector(".sidebar");
  if (burger && sidebar) burger.addEventListener("click", function () { sidebar.classList.toggle("open"); });

  var path = location.pathname.replace(/\/$/, "") || "/";
  document.querySelectorAll(".sidebar a").forEach(function (a) {
    var href = a.getAttribute("href");
    if (href === path || (path === "/" && href === "/")) a.classList.add("active");
  });

  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = document.querySelector(btn.getAttribute("data-copy"));
      var text = target ? target.innerText.trim() : btn.getAttribute("data-text") || "";
      function done() { var old = btn.textContent; btn.textContent = "Copied ✓"; setTimeout(function () { btn.textContent = old; }, 1400); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
      else done();
    });
  });

  // ---- Live npm registry data ----
  function fmtDate(iso) {
    try {
      return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
    } catch (e) { return iso || ""; }
  }

  fetch("https://registry.npmjs.org/@aunucore%2Fbaileys", { headers: { "Accept": "application/json" } })
    .then(function (r) { if (!r.ok) throw new Error("registry " + r.status); return r.json(); })
    .then(function (data) {
      var latest = data["dist-tags"] && data["dist-tags"].latest;
      if (!latest) return;
      var tarball = "https://registry.npmjs.org/@aunucore/baileys/-/baileys-" + latest + ".tgz";

      document.querySelectorAll(".npm-latest").forEach(function (el) { el.textContent = latest; });
      document.querySelectorAll("[data-tarball]").forEach(function (a) { a.setAttribute("href", tarball); });
      document.querySelectorAll(".npm-live-dot").forEach(function (el) { el.textContent = "● live from npm"; el.style.color = "#4ade80"; });

      // Live versions table (changelog page)
      var tbody = document.querySelector("[data-npm-versions]");
      if (tbody && data.versions && data.time) {
        var rows = Object.keys(data.versions)
          .filter(function (v) { return v !== "0.0.0-stage" && data.time[v]; })
          .sort(function (a, b) { return new Date(data.time[b]) - new Date(data.time[a]); })
          .map(function (v) {
            var isLatest = v === latest;
            return "<tr><td><code>" + v + "</code>" + (isLatest ? ' <span class="ver-chip">latest</span>' : "") +
              "</td><td>" + fmtDate(data.time[v]) + "</td>" +
              '<td><a href="https://registry.npmjs.org/@aunucore/baileys/-/baileys-' + v + '.tgz">.tgz</a> · <a href="https://www.npmjs.com/package/@aunucore/baileys/v/' + v + '" target="_blank" rel="noopener">npm</a></td></tr>';
          });
        if (rows.length) tbody.innerHTML = rows.join("");
      }
      var stamp = document.querySelector("[data-npm-updated]");
      if (stamp && data.time && data.time.modified) stamp.textContent = "Registry last modified " + fmtDate(data.time.modified) + " — fetched live just now.";
    })
    .catch(function () { /* static fallback values stay */ });
})();

// ---- Theme toggle / nav search / on-this-page TOC (visual redesign) ----
(function () {
  // Theme toggle: flips [data-theme] on <html>, persisted in localStorage.
  var toggle = document.getElementById("theme-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("abdocs-theme", next); } catch (e) {}
    });
  }

  // Nav search: live-filters the sidebar links; Enter opens the first match.
  var input = document.getElementById("nav-search");
  var sidebar = document.querySelector(".sidebar");
  if (input && sidebar) {
    var links = Array.prototype.slice.call(sidebar.querySelectorAll("a"));
    var heads = Array.prototype.slice.call(sidebar.querySelectorAll("h4"));
    function applyFilter() {
      var q = input.value.trim().toLowerCase();
      links.forEach(function (a) {
        a.classList.toggle("nav-hidden", !!q && a.textContent.toLowerCase().indexOf(q) === -1);
      });
      heads.forEach(function (h) {
        if (!q) { h.classList.remove("nav-hidden"); return; }
        var visible = false, el = h.nextElementSibling;
        while (el && el.tagName !== "H4") {
          if (el.tagName === "A" && !el.classList.contains("nav-hidden")) { visible = true; break; }
          el = el.nextElementSibling;
        }
        h.classList.toggle("nav-hidden", !visible);
      });
    }
    input.addEventListener("input", applyFilter);
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        var first = links.filter(function (a) { return !a.classList.contains("nav-hidden"); })[0];
        if (first) location.href = first.getAttribute("href");
      } else if (ev.key === "Escape") {
        input.value = ""; applyFilter(); input.blur();
      }
    });
    document.addEventListener("keydown", function (ev) {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault(); input.focus(); input.select();
      }
    });
  }

  // "On this page": builds a TOC from the page's h2/h3 headings + scrollspy.
  var toc = document.querySelector(".toc");
  var tocNav = document.querySelector(".toc-nav");
  var main = document.querySelector("main");
  if (toc && tocNav && main) {
    var headings = Array.prototype.slice.call(main.querySelectorAll("h2, h3"))
      .filter(function (h) { return !h.closest(".pager"); });
    if (headings.length >= 2) {
      var used = {};
      headings.forEach(function (h) {
        if (!h.id) {
          var slug = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "section";
          var base = slug, n = 2;
          while (used[slug] || document.getElementById(slug)) { slug = base + "-" + n++; }
          h.id = slug;
        }
        used[h.id] = true;
        var a = document.createElement("a");
        a.href = "#" + h.id;
        a.textContent = h.textContent;
        if (h.tagName === "H3") a.className = "lvl3";
        a.dataset.target = h.id;
        tocNav.appendChild(a);
      });
      toc.classList.add("has-toc");
      var tocLinks = Array.prototype.slice.call(tocNav.querySelectorAll("a"));
      if ("IntersectionObserver" in window) {
        var current = null;
        var spy = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              current = en.target.id;
              tocLinks.forEach(function (a) { a.classList.toggle("active", a.dataset.target === current); });
            }
          });
        }, { rootMargin: "-80px 0px -70% 0px" });
        headings.forEach(function (h) { spy.observe(h); });
      }
    }
  }
})();
