/* The Walli product pages. Plain JavaScript, no dependencies, no build step.

   1. Downloads: reads /products/downloads.json and fills each download area.
      Without JavaScript, or when an entry is null, the page keeps the
      "in final signing" state that is already written in the HTML.
   2. Contact: one address per page (the footer link marked data-contact);
      links marked data-contact-ref are pointed at it.
   3. Small comforts: section reveal, the "you are here" marker in a table of contents. */
(function () {
  "use strict";

  var MANIFEST = "/products/downloads.json";

  var PLATFORM = {
    mac: { label: "Mac", unsigned: "Not yet code-signed. macOS will warn before it opens this app." },
    windows: {
      label: "Windows",
      unsigned: "Not yet code-signed. Windows SmartScreen will warn before it runs. Compare the SHA-256 below with the file you downloaded before you choose More info, then Run anyway."
    }
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function size(bytes) {
    if (typeof bytes !== "number" || !isFinite(bytes) || bytes <= 0) return "";
    var gb = bytes / 1e9;
    if (gb >= 1) return (gb >= 10 ? Math.round(gb) : gb.toFixed(1)) + " GB";
    var mb = bytes / 1e6;
    if (mb >= 1) return (mb >= 10 ? Math.round(mb) : mb.toFixed(1)) + " MB";
    return Math.max(1, Math.round(bytes / 1e3)) + " KB";
  }

  function longDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    var month = months[Number(m[2]) - 1];
    return month ? month + " " + Number(m[3]) + ", " + m[1] : "";
  }

  /* A published entry must point at an https download and carry a version. Anything else keeps the waiting state. */
  function usable(entry) {
    return !!entry && typeof entry === "object" &&
      typeof entry.url === "string" && /^https:\/\//.test(entry.url) &&
      typeof entry.version === "string" && entry.version.length > 0;
  }

  function copyButton(text) {
    var button = el("button", "dl-copy", "Copy");
    button.type = "button";
    button.setAttribute("aria-label", "Copy the SHA-256 checksum");
    button.addEventListener("click", function () {
      function done(ok) {
        button.textContent = ok ? "Copied" : "Select and copy";
        setTimeout(function () { button.textContent = "Copy"; }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
    return button;
  }

  function renderReady(area, entry, platform) {
    var info = PLATFORM[platform] || { label: platform, unsigned: "Not yet code-signed." };
    var product = area.getAttribute("data-name") || "Download";
    var card = el("div", "dl dl-ready");

    var top = el("div", "dl-top");
    var name = el("div", "dl-name");
    name.appendChild(el("b", null, product + " " + entry.version));
    var released = longDate(entry.released);
    name.appendChild(el("span", null, released ? "Released " + released : "For " + info.label));
    top.appendChild(name);
    top.appendChild(entry.signed === true ? el("span", "tag ok", "Code-signed") : el("span", "tag warn", "Not code-signed"));
    card.appendChild(top);

    var actions = el("div", "dl-actions");
    var link = el("a", "btn btn-primary btn-lg", "Download for " + info.label);
    link.href = entry.url;
    link.rel = "noopener";
    actions.appendChild(link);
    var meta = el("div", "dl-meta");
    [size(entry.size_bytes), entry.arch, entry.min_os ? entry.min_os + " or later" : ""].forEach(function (part) {
      if (part) meta.appendChild(el("span", null, part));
    });
    actions.appendChild(meta);
    card.appendChild(actions);

    if (entry.signed !== true) {
      var note = el("p", "dl-note");
      note.appendChild(el("span", "dot warn"));
      note.appendChild(el("span", null, info.unsigned));
      card.appendChild(note);
    }

    if (typeof entry.sha256 === "string" && /^[0-9a-fA-F]{64}$/.test(entry.sha256)) {
      var hash = el("div", "dl-hash");
      var head = el("div", "dl-hash-head");
      head.appendChild(el("span", null, "SHA-256"));
      head.appendChild(copyButton(entry.sha256.toLowerCase()));
      hash.appendChild(head);
      hash.appendChild(el("code", null, entry.sha256.toLowerCase()));
      card.appendChild(hash);
    }

    var waiting = area.querySelector(".dl");
    if (waiting) area.replaceChild(card, waiting); else area.insertBefore(card, area.firstChild);
    area.setAttribute("data-state", "ready");
  }

  function renderAlt(line, entry, platform) {
    var info = PLATFORM[platform] || { label: platform };
    line.textContent = "";
    line.appendChild(document.createTextNode("Also for " + info.label + ": "));
    var link = el("a", "inline-link", "download " + entry.version);
    link.href = entry.url;
    link.rel = "noopener";
    line.appendChild(link);
    var bits = [size(entry.size_bytes), entry.arch, entry.min_os ? entry.min_os + " or later" : ""].filter(Boolean).join(", ");
    line.appendChild(document.createTextNode(bits ? " (" + bits + ")." : "."));
  }

  function downloads() {
    var areas = document.querySelectorAll("[data-download]");
    var alts = document.querySelectorAll("[data-download-alt]");
    if (!areas.length && !alts.length) return;
    fetch(MANIFEST, { cache: "no-cache" })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (manifest) {
        if (!manifest || manifest.schema !== 1) return;
        Array.prototype.forEach.call(areas, function (area) {
          var product = manifest[area.getAttribute("data-download")] || {};
          var platform = area.getAttribute("data-platform");
          if (usable(product[platform])) renderReady(area, product[platform], platform);
        });
        Array.prototype.forEach.call(alts, function (line) {
          var product = manifest[line.getAttribute("data-download-alt")] || {};
          var platform = line.getAttribute("data-platform");
          if (usable(product[platform])) renderAlt(line, product[platform], platform);
        });
      })
      .catch(function () { /* the waiting state stays */ });
  }

  function contact() {
    var source = document.querySelector("a[data-contact]");
    if (!source) return;
    var address = source.textContent.trim();
    Array.prototype.forEach.call(document.querySelectorAll("a[data-contact-ref]"), function (link) {
      link.href = source.getAttribute("href");
      link.textContent = address;
    });
  }

  function reveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(items, function (item) { item.classList.add("in"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("in"); observer.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    Array.prototype.forEach.call(items, function (item) { observer.observe(item); });
  }

  function contents() {
    var links = document.querySelectorAll(".toc a[href^='#']");
    if (!links.length || !("IntersectionObserver" in window)) return;
    var byId = {};
    Array.prototype.forEach.call(links, function (link) { byId[link.getAttribute("href").slice(1)] = link; });
    var current = null;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var link = byId[entry.target.id];
        if (!link || link === current) return;
        if (current) current.classList.remove("here");
        link.classList.add("here");
        current = link;
      });
    }, { rootMargin: "-18% 0px -72% 0px" });
    Object.keys(byId).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  function start() { downloads(); contact(); reveal(); contents(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
