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
    var NS = "http://www.w3.org/2000/svg", C = 260, R_IN = 168, R_OUT = 232, N = 72, TAU = Math.PI * 2, step = TAU / N;
    var col = { jet: "#ff7a3d", photon: "#2fd39b", muon: "#5aa2ff", met: "#a08cff", soft: "rgba(190,205,230,.45)" };
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 520 520");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Illustrative collision event in a particle detector, transverse view: jets, photons, a muon and missing transverse energy");
    var el = function (n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
    var pt = function (r, phi) { return [C + r * Math.cos(phi), C - r * Math.sin(phi)]; };

    /* soft glow for tracks */
    var defs = el("defs", {});
    var f = el("filter", { id: "glow", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feGaussianBlur", { stdDeviation: "2.2", result: "b" }, f);
    var m = el("feMerge", {}, f); el("feMergeNode", { "in": "b" }, m); el("feMergeNode", { "in": "SourceGraphic" }, m);

    /* static detector */
    var cells = [];
    for (var i = 0; i < N; i++) {
      var a0 = i * step + 0.004, a1 = (i + 1) * step - 0.004;
      var p0 = pt(R_IN, a0), p1 = pt(R_OUT, a0), p2 = pt(R_OUT, a1), p3 = pt(R_IN, a1);
      cells.push(el("path", { "class": "cal", d: "M" + p0 + " L" + p1 + " A" + R_OUT + " " + R_OUT + " 0 0 0 " + p2 + " L" + p3 + " A" + R_IN + " " + R_IN + " 0 0 1 " + p0 + "Z" }));
    }
    [34, 64, 96, 128, 156].forEach(function (r) { el("circle", { "class": "ring", cx: C, cy: C, r: r }); });
    el("circle", { "class": "pipe", cx: C, cy: C, r: 14 });
    var layer = el("g", { filter: "url(#glow)" });
    el("circle", { "class": "vtx", cx: C, cy: C, r: 3.2 });
    host.insertBefore(svg, host.firstChild);

    var seed = 7;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var hexA = function (hex, a) { var h = parseInt(hex.slice(1), 16); return "rgba(" + (h >> 16) + "," + ((h >> 8) & 255) + "," + (h & 255) + "," + a.toFixed(2) + ")"; };
    var timers = [];

    function draw(animate) {
      timers.forEach(clearTimeout); timers = [];
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      cells.forEach(function (c) { c.style.fill = ""; });
      var tracks = [], deposits = [], px = 0, py = 0;
      var add = function (phi, w) { px += w * Math.cos(phi); py += w * Math.sin(phi); };
      var arc = function (phi, curv, len, color, cls) {
        var pts = [], x = C, y = C, a = phi;
        for (var t = 0; t < len; t += 3) { x += 3 * Math.cos(a); y -= 3 * Math.sin(a); a += curv * 3; pts.push(x.toFixed(1) + "," + y.toFixed(1)); }
        tracks.push(el("polyline", { "class": "trk " + (cls || ""), points: C + "," + C + " " + pts.join(" "), stroke: color }, layer));
      };
      var hit = function (phi, color, spread, w) {
        var k0 = Math.floor((((phi % TAU) + TAU) % TAU) / step);
        for (var d = -spread; d <= spread; d++) deposits.push([cells[(k0 + d + N) % N], color, w * (1 - Math.abs(d) / (spread + 1))]);
      };

      /* hard process: two (sometimes three) jets */
      var j1 = rnd() * TAU, nj = rnd() < 0.35 ? 3 : 2;
      var jets = [[j1, 0.8 + rnd() * 0.4], [j1 + Math.PI + (rnd() - 0.5) * 0.9, 0.6 + rnd() * 0.4]];
      if (nj === 3) jets.push([j1 + Math.PI / 2 + (rnd() - 0.5), 0.35 + rnd() * 0.25]);
      jets.forEach(function (j) {
        var n = 4 + Math.round(j[1] * 5);
        for (var k = 0; k < n; k++) arc(j[0] + (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.007, R_IN - 4, col.jet);
        hit(j[0], col.jet, 3, j[1]); add(j[0], j[1]);
      });
      /* photons: no track, energy in the calorimeter */
      var ng = rnd() < 0.7 ? 2 : 1;
      for (var g = 0; g < ng; g++) {
        var gp = rnd() * TAU, gw = 0.45 + rnd() * 0.4, q = pt(R_IN, gp);
        tracks.push(el("line", { "class": "trk", x1: C, y1: C, x2: q[0], y2: q[1], stroke: col.photon, "stroke-dasharray": "2 6" }, layer));
        hit(gp, col.photon, 1, gw); add(gp, gw);
      }
      /* a muon crosses everything */
      if (rnd() < 0.8) { var mp = rnd() * TAU; arc(mp, (rnd() - 0.5) * 0.0025, 268, col.muon, "big"); add(mp, 0.5); }
      /* underlying event */
      for (var u = 0; u < 10; u++) arc(rnd() * TAU, (rnd() - 0.5) * 0.035, 36 + rnd() * 80, col.soft);
      /* missing transverse energy balances the visible momentum */
      var mphi = Math.atan2(-py, -px), mag = Math.min(150, 60 + 70 * Math.hypot(px, py));
      var m0 = pt(18, mphi), m1 = pt(mag, mphi), al = pt(mag - 13, mphi + 0.08), ar = pt(mag - 13, mphi - 0.08);
      tracks.push(el("line", { "class": "trk big", x1: m0[0], y1: m0[1], x2: m1[0], y2: m1[1], stroke: col.met, "stroke-dasharray": "7 6" }, layer));
      var head = el("path", { d: "M" + m1 + " L" + al + " L" + ar + "Z", fill: col.met }, layer);

      var light = function () {
        deposits.forEach(function (d) {
          var cur = parseFloat(d[0].dataset.w || 0);
          if (d[2] > cur) { d[0].dataset.w = d[2]; d[0].style.fill = hexA(d[1], 0.18 + 0.82 * d[2]); }
        });
        cells.forEach(function (c) { delete c.dataset.w; });
        head.style.opacity = 1;
      };
      if (!animate || reduce) { light(); return; }
      head.style.opacity = 0; head.style.transition = "opacity .4s";
      tracks.forEach(function (t, i) {
        var L = t.getTotalLength ? t.getTotalLength() : 300, dash = t.getAttribute("stroke-dasharray");
        t.style.strokeDasharray = L; t.style.strokeDashoffset = L; t.getBoundingClientRect();
        var delay = 150 + (i % 14) * 45;
        t.style.transition = "stroke-dashoffset 1s cubic-bezier(.3,.7,.2,1) " + delay + "ms";
        requestAnimationFrame(function () { t.style.strokeDashoffset = 0; });
        if (dash) timers.push(setTimeout(function () { t.style.transition = "none"; t.style.strokeDasharray = dash; }, delay + 1050));
      });
      timers.push(setTimeout(light, 950));
    }
    draw(true);
    var btn = document.getElementById("replay");
    if (btn) btn.addEventListener("click", function () { seed = 1 + Math.floor(Math.random() * 2147483000); draw(true); });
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
