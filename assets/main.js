/* mdbkd.github.io */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* nav border on scroll */
  var nav = document.querySelector(".nav");
  if (nav) {
    var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  /* ---------------- event display (hero) ---------------- */
  var host = document.getElementById("event");
  if (host) {
    var NS = "http://www.w3.org/2000/svg", C = 260, R_IN = 168, R_OUT = 232, N = 72;
    var col = { jet: "#e5652d", photon: "#159f72", muon: "#2a78d6", met: "#6250d6" };
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 520 520");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Illustrative collision event: two jets, two photons, a muon and missing transverse energy");
    var el = function (n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
    var pt = function (r, phi) { return [C + r * Math.cos(phi), C - r * Math.sin(phi)]; };
    var TAU = Math.PI * 2, step = TAU / N;

    /* calorimeter cells */
    var cells = [];
    for (var i = 0; i < N; i++) {
      var a0 = i * step + 0.004, a1 = (i + 1) * step - 0.004;
      var p0 = pt(R_IN, a0), p1 = pt(R_OUT, a0), p2 = pt(R_OUT, a1), p3 = pt(R_IN, a1);
      cells.push(el("path", { "class": "cal", d: "M" + p0 + " L" + p1 + " A" + R_OUT + " " + R_OUT + " 0 0 0 " + p2 + " L" + p3 + " A" + R_IN + " " + R_IN + " 0 0 1 " + p0 + "Z" }));
    }
    /* tracker layers */
    [34, 64, 96, 128, 156].forEach(function (r) { el("circle", { "class": "ring", cx: C, cy: C, r: r }); });
    el("circle", { "class": "pipe", cx: C, cy: C, r: 14 });

    /* deterministic pseudo-random */
    var s = 7; var rnd = function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    var tracks = [];
    /* a charged track: helix in the transverse plane, drawn as a circular arc from the vertex */
    function arcTrack(phi, curv, len, color, cls) {
      var pts = [], x = C, y = C, a = phi, ds = 3;
      for (var t = 0; t < len; t += ds) { x += ds * Math.cos(a); y -= ds * Math.sin(a); a += curv * ds; pts.push(x.toFixed(1) + "," + y.toFixed(1)); }
      var e = el("polyline", { "class": "trk " + (cls || ""), points: C + "," + C + " " + pts.join(" "), stroke: color });
      tracks.push(e); return e;
    }
    function hit(phi, color, spread, strength) {
      var k0 = Math.round(((phi % TAU) + TAU) % TAU / step - 0.5);
      for (var d = -spread; d <= spread; d++) {
        var c = cells[(k0 + d + N) % N];
        var w = strength * (1 - Math.abs(d) / (spread + 1));
        c.dataset.color = color; c.dataset.w = w.toFixed(2);
      }
    }
    function mix(hex, w) { /* blend colour toward the cell grey */
      var h = parseInt(hex.slice(1), 16), r = h >> 16, g = (h >> 8) & 255, b = h & 255;
      var br = 238, bg = 241, bb = 245;
      return "rgb(" + Math.round(br + (r - br) * w) + "," + Math.round(bg + (g - bg) * w) + "," + Math.round(bb + (b - bb) * w) + ")";
    }

    /* two jets: sprays of curved tracks */
    [[0.42, 1], [3.55, 0.85]].forEach(function (j) {
      for (var n = 0; n < 7; n++) arcTrack(j[0] + (rnd() - 0.5) * 0.42, (rnd() - 0.5) * 0.006, R_IN - 4, col.jet);
      hit(j[0], col.jet, 3, j[1]);
    });
    /* two photons: no track, straight dashed lines to the calorimeter */
    [[1.78, 0.9], [5.05, 0.8]].forEach(function (g) {
      var p = pt(R_IN, g[0]);
      tracks.push(el("line", { "class": "trk", x1: C, y1: C, x2: p[0], y2: p[1], stroke: col.photon, "stroke-dasharray": "2 6" }));
      hit(g[0], col.photon, 1, g[1]);
    });
    /* a muon: stiff track that leaves the detector */
    arcTrack(4.3, 0.0011, 262, col.muon, "big");
    /* soft underlying-event tracks */
    for (var u = 0; u < 9; u++) arcTrack(rnd() * TAU, (rnd() - 0.5) * 0.03, 40 + rnd() * 70, "#a9b4c4");
    /* missing transverse energy */
    var m0 = pt(18, 1.15), m1 = pt(150, 1.15);
    var met = el("line", { "class": "trk big met", x1: m0[0], y1: m0[1], x2: m1[0], y2: m1[1], stroke: col.met });
    var ah = pt(150, 1.15), al = pt(136, 1.15 + 0.07), ar = pt(136, 1.15 - 0.07);
    var head = el("path", { d: "M" + ah + " L" + al + " L" + ar + "Z", fill: col.met });
    tracks.push(met);
    el("circle", { "class": "vtx", cx: C, cy: C, r: 3.2 });

    host.insertBefore(svg, host.firstChild);

    var lightCells = function () {
      cells.forEach(function (c) { if (c.dataset.color) { c.classList.add("hit"); c.style.fill = mix(c.dataset.color, 0.25 + 0.75 * c.dataset.w); } });
      head.style.opacity = 1;
    };
    if (reduce) { lightCells(); }
    else {
      head.style.opacity = 0; head.style.transition = "opacity .4s";
      tracks.forEach(function (t, i) {
        var L = t.getTotalLength ? t.getTotalLength() : 300;
        var dash = t.getAttribute("stroke-dasharray");
        t.style.strokeDasharray = L; t.style.strokeDashoffset = L;
        t.getBoundingClientRect();
        var delay = 250 + (i % 12) * 55;
        t.style.transition = "stroke-dashoffset 1.1s cubic-bezier(.3,.7,.2,1) " + delay + "ms";
        requestAnimationFrame(function () { t.style.strokeDashoffset = 0; });
        if (dash) setTimeout(function () { t.style.transition = "none"; t.style.strokeDasharray = dash; }, delay + 1150);
      });
      setTimeout(lightCells, 1050);
    }
  }

  /* ---------------- publications page ---------------- */
  var list = document.getElementById("pubs");
  if (list && window.PUBS) {
    var KIND = { j: "Journal", p: "Proceedings", x: "Preprint", c: "Collaboration report" };
    var state = { f: "all", q: "" };
    var esc = function (t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; };
    var render = function () {
      var q = state.q.trim().toLowerCase();
      var rows = window.PUBS.filter(function (p) {
        return (state.f === "all" || p.k === state.f) &&
          (!q || (p.t + " " + p.ref + " " + p.ax).toLowerCase().indexOf(q) > -1);
      });
      var years = {}; rows.forEach(function (p) { (years[p.y] = years[p.y] || []).push(p); });
      var ys = Object.keys(years).sort(function (a, b) { return b - a; });
      if (!ys.length) { list.innerHTML = '<p class="empty">No papers match this search.</p>'; return; }
      list.innerHTML = ys.map(function (y) {
        return '<section class="year"><h3>' + y + '</h3><ol>' + years[y].map(function (p) {
          var href = p.doi ? "https://doi.org/" + p.doi : "https://arxiv.org/abs/" + p.ax;
          var bits = ['<span class="k ' + p.k + '">' + KIND[p.k] + '</span>'];
          if (p.ref) bits.push('<span>' + esc(p.ref) + '</span>');
          if (p.ax) bits.push('<a href="https://arxiv.org/abs/' + p.ax + '">arXiv:' + p.ax + '</a>');
          if (p.doi) bits.push('<a href="https://doi.org/' + esc(p.doi) + '">DOI</a>');
          return '<li class="pub"><a class="t" href="' + esc(href) + '">' + esc(p.t) + '</a><div class="m">' + bits.join("") + '</div></li>';
        }).join("") + '</ol></section>';
      }).join("");
    };
    document.querySelectorAll(".chip").forEach(function (b) {
      b.addEventListener("click", function () {
        state.f = b.dataset.f;
        document.querySelectorAll(".chip").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        render();
      });
    });
    var box = document.getElementById("q");
    if (box) box.addEventListener("input", function () { state.q = box.value; render(); });
    var count = function (k) { return window.PUBS.filter(function (p) { return k === "all" || p.k === k; }).length; };
    document.querySelectorAll("[data-count]").forEach(function (n) { n.textContent = count(n.dataset.count); });
    render();
  }
})();
