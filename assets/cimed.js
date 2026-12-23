/* CIMED · interacción y movimiento
   Todo el movimiento se desactiva con prefers-reduced-motion. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Consentimiento y analítica ---------- */
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  window.dataLayer = window.dataLayer || [];
  function track(event, data) {
    if (store.get("cimed-consent") !== "all") return;
    var payload = { event: event, page: location.pathname };
    for (var k in data) payload[k] = data[k];
    window.dataLayer.push(payload);
  }
  window.cimedTrack = track;
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-track]");
    if (t) track(t.getAttribute("data-track"), { label: t.getAttribute("data-track-label") || t.textContent.trim().slice(0, 60) });
  });
  /* Google Analytics 4: solo se carga si existe <meta name="cimed-ga"> y el usuario ha aceptado. */
  function loadAnalytics() {
    var m = $('meta[name="cimed-ga"]');
    if (!m || !m.content || window.__cimedGA || store.get("cimed-consent") !== "all") return;
    window.__cimedGA = true;
    var sc = document.createElement("script");
    sc.async = true; sc.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(m.content);
    document.head.appendChild(sc);
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", m.content, { anonymize_ip: true });
  }
  loadAnalytics();
  var cookies = $(".cookies");
  if (cookies) {
    if (!store.get("cimed-consent")) cookies.hidden = false;
    $$("[data-consent]", cookies).forEach(function (b) {
      b.addEventListener("click", function () {
        var prev = store.get("cimed-consent"), val = b.getAttribute("data-consent");
        store.set("cimed-consent", val); cookies.hidden = true;
        if (val === "all") loadAnalytics();
        else if (prev === "all" && window.__cimedGA) {
          /* Retirada del consentimiento: borrar cookies de Analytics y recargar sin ellas. */
          document.cookie.split(";").forEach(function (c) {
            var n = c.split("=")[0].trim();
            if (/^_ga/.test(n)) {
              document.cookie = n + "=; Max-Age=0; path=/; domain=." + location.hostname.replace(/^www\./, "");
              document.cookie = n + "=; Max-Age=0; path=/";
            }
          });
          location.reload();
        }
      });
    });
  }
  $$("[data-open-cookies]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); if (cookies) cookies.hidden = false; }); });

  /* ---------- Cabecera ---------- */
  var head = $(".site-head");
  var lastY = 0;
  function onScrollHead(y) {
    if (!head) return;
    head.classList.toggle("is-solid", y > 40);
    var hide = y > 420 && y > lastY + 4 && !document.querySelector(".mega.is-open");
    var show = y < lastY - 4;
    if (hide) head.classList.add("is-hidden"); else if (show || y < 420) head.classList.remove("is-hidden");
    var wa = $(".wa");
    if (wa) wa.classList.toggle("is-tucked", y < 200 && doc.classList.contains("has-hero"));
    lastY = y;
  }

  /* Mega menú */
  $$(".has-mega").forEach(function (item) {
    var btn = $("button", item), panel = $(".mega", item), timer;
    function open(v) { btn.setAttribute("aria-expanded", v ? "true" : "false"); panel.classList.toggle("is-open", v); if (v) head.classList.add("is-solid"); else onScrollHead(window.scrollY); }
    btn.addEventListener("click", function () { open(btn.getAttribute("aria-expanded") !== "true"); });
    if (finePointer) {
      item.addEventListener("mouseenter", function () { clearTimeout(timer); open(true); });
      item.addEventListener("mouseleave", function () { timer = setTimeout(function () { open(false); }, 180); });
    }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel.classList.contains("is-open")) { open(false); btn.focus(); } });
  });

  /* Menú móvil */
  var drawer = $(".drawer");
  function setDrawer(v) {
    if (!drawer) return;
    drawer.classList.toggle("is-open", v);
    drawer.setAttribute("aria-hidden", v ? "false" : "true");
    $$("[data-drawer-open]").forEach(function (b) { b.setAttribute("aria-expanded", v ? "true" : "false"); });
    document.body.style.overflow = v ? "hidden" : "";
    if (window.__lenis) v ? window.__lenis.stop() : window.__lenis.start();
    if (v) setTimeout(function () { var c = $(".close-btn", drawer); if (c) c.focus(); }, 60);
  }
  $$("[data-drawer-open]").forEach(function (b) { b.addEventListener("click", function () { setDrawer(true); }); });
  $$("[data-drawer-close]").forEach(function (b) { b.addEventListener("click", function () { setDrawer(false); }); });
  if (drawer) {
    $$("a", drawer).forEach(function (a) { a.addEventListener("click", function () { setDrawer(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer.classList.contains("is-open")) setDrawer(false); });
  }

  /* ---------- Desplazamiento suave ---------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    window.__lenis = lenis;
    var raf = function (time) { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    lenis.on("scroll", function (e) { onScrollHead(e.scroll); if (window.ScrollTrigger) window.ScrollTrigger.update(); });
  }
  window.addEventListener("scroll", function () { if (!lenis) onScrollHead(window.scrollY); }, { passive: true });
  onScrollHead(window.scrollY);

  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id.length < 2) return;
    var target = document.getElementById(id.slice(1));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: -90 }); else target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true });
  });

  /* ---------- Transición entre páginas (si no hay View Transitions) ---------- */
  var curtain = $(".curtain");
  if (curtain && !reduce && !("onpagereveal" in window)) {
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
      var href = a.getAttribute("href");
      if (!/^[\w-]+\.html(#.*)?$/.test(href)) return;
      e.preventDefault();
      curtain.classList.add("is-on");
      setTimeout(function () { location.href = href; }, 480);
    });
    window.addEventListener("pageshow", function () { curtain.classList.remove("is-on"); });
  }

  /* ---------- Apariciones ---------- */
  var reveals = $$(".reveal, .reveal-clip");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) { el.style.transitionDelay = Math.min(i, 6) * 90 + "ms"; requestAnimationFrame(function () { el.classList.add("is-in"); }); }
      else io.observe(el);
    });
    setTimeout(function () { reveals.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in"); }); }, 2500);
  }

  /* ---------- Escenas con GSAP ---------- */
  if (!reduce && window.gsap && window.ScrollTrigger) {
    var gsap = window.gsap; gsap.registerPlugin(window.ScrollTrigger);

    // Entrada del titular
    var heroLines = $$(".hero .line-mask > span, .page-hero h1");
    if (heroLines.length) gsap.from(heroLines, { yPercent: 105, opacity: 0, duration: 1.3, ease: "expo.out", stagger: 0.09, delay: 0.1 });

    // Parallax ligero
    $$("[data-speed]").forEach(function (el) {
      var s = parseFloat(el.getAttribute("data-speed"));
      gsap.to(el, { yPercent: s * -20, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    });

    // Pista horizontal de especialidades
    var pin = $(".spec-pin"), specTrack = $(".spec-track");
    if (pin && specTrack) {
      var mm = gsap.matchMedia();
      mm.add("(min-width: 900px)", function () {
        pin.classList.add("is-pinned");
        var dist = function () { return Math.max(0, specTrack.scrollWidth - pin.clientWidth); };
        gsap.to(specTrack, { x: function () { return -dist(); }, ease: "none",
          scrollTrigger: { trigger: pin, start: "top top+=90", end: function () { return "+=" + dist(); }, scrub: 0.8, pin: true, invalidateOnRefresh: true, anticipatePin: 1 } });
      });
    }

    // Antes · Durante · Después
    var adp = $(".adp");
    if (adp && window.matchMedia("(min-width: 861px)").matches) {
      var words = $$(".adp-word span", adp), panels = $$(".adp-panel", adp);
      var setStep = function (i) { words.forEach(function (w, j) { w.classList.toggle("is-on", j === i); }); panels.forEach(function (p, j) { p.classList.toggle("is-on", j === i); }); };
      setStep(0);
      window.ScrollTrigger.create({ trigger: adp, start: "top top", end: "+=180%", pin: ".adp-stage", scrub: true,
        onUpdate: function (st) { setStep(Math.min(2, Math.floor(st.progress * 3))); } });
      gsap.to(".adp-ring", { rotate: 120, scale: 1.25, ease: "none", scrollTrigger: { trigger: adp, start: "top top", end: "+=180%", scrub: true } });
    } else if (adp) {
      $$(".adp-word span, .adp-panel", adp).forEach(function (el) { el.classList.add("is-on"); });
    }

    // Medidores de personalidad
    $$(".meter i").forEach(function (m) { gsap.from(m, { scaleX: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: m, start: "top 90%" } }); });
    if (lenis) window.ScrollTrigger.refresh();
  } else {
    $$(".adp-word span, .adp-panel").forEach(function (el) { el.classList.add("is-on"); });
  }

  /* ---------- Inclinación 3D de tarjetas ---------- */
  if (finePointer && !reduce) {
    $$("[data-tilt]").forEach(function (card) {
      var max = parseFloat(card.getAttribute("data-tilt")) || 6, raf2 = 0;
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf2);
        raf2 = requestAnimationFrame(function () {
          card.style.transform = "perspective(1000px) rotateX(" + ((0.5 - y) * max) + "deg) rotateY(" + ((x - 0.5) * max) + "deg) translateZ(0)";
          card.style.setProperty("--mx", x * 100 + "%"); card.style.setProperty("--my", y * 100 + "%");
        });
      });
      card.addEventListener("pointerleave", function () { card.style.transition = "transform .8s cubic-bezier(.16,1,.3,1)"; card.style.transform = ""; setTimeout(function () { card.style.transition = ""; }, 800); });
    });
  }

  /* ---------- Comparador ---------- */
  $$(".compare").forEach(function (c) {
    var input = $("input", c);
    var set = function () { c.style.setProperty("--pos", input.value + "%"); };
    input.addEventListener("input", set); set();
  });

  /* ---------- Copiar datos ---------- */
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var txt = b.getAttribute("data-copy"), label = b.textContent;
      var done = function () { b.textContent = "Copiado"; setTimeout(function () { b.textContent = label; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { done(); });
      else done();
    });
  });

  /* ---------- Formularios ---------- */
  $$("form[data-form]").forEach(function (form) {
    var msg = $(".form-msg", form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = null;
      $$("[required]", form).forEach(function (f) {
        var ok = f.type === "checkbox" ? f.checked : f.value.trim() !== "" && (!f.pattern || new RegExp("^(?:" + f.pattern + ")$").test(f.value.trim()));
        if (f.type === "email" && ok) ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim());
        f.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok && !bad) bad = f;
      });
      if (bad) {
        msg.hidden = false; msg.className = "form-msg err";
        msg.textContent = "Revisa los campos marcados: necesitamos tu nombre, un teléfono válido y tu aceptación de la política de privacidad.";
        bad.focus(); return;
      }
      var endpoint = form.getAttribute("data-endpoint");
      track("solicitud_valoracion", { origen: form.getAttribute("data-form") });
      msg.hidden = false; msg.className = "form-msg";
      if (!endpoint) {
        msg.textContent = "Versión de pruebas: este formulario todavía no envía datos. Mientras se conecta, puedes escribirnos por WhatsApp o llamar al +34 670 68 27 77.";
        return;
      }
      fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw 0; form.reset(); msg.textContent = "Hemos recibido tu solicitud. Te llamaremos para concretar tu valoración."; })
        .catch(function () { msg.className = "form-msg err"; msg.textContent = "No hemos podido enviar la solicitud. Inténtalo de nuevo o escríbenos por WhatsApp al +34 670 68 27 77."; });
    });
  });

  /* ---------- Filtros del blog ---------- */
  $$("[data-filter-group]").forEach(function (g) {
    var chips = $$(".chip", g), items = $$("[data-cat]");
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        chips.forEach(function (x) { x.setAttribute("aria-pressed", x === c ? "true" : "false"); });
        var cat = c.getAttribute("data-value");
        items.forEach(function (it) { it.hidden = cat !== "all" && it.getAttribute("data-cat") !== cat; });
      });
    });
  });

  /* ---------- Índice activo (fichas y especialidades) ---------- */
  var tocLinks = $$(".toc a[href^='#'], .jump a[href^='#']");
  if (tocLinks.length && "IntersectionObserver" in window) {
    var map = {};
    tocLinks.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var tio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          tocLinks.forEach(function (a) { a.classList.remove("is-active"); });
          map[en.target.id].classList.add("is-active");
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) tio.observe(el); });
  }

  /* ---------- Campo 3D de partículas (WebGL) ---------- */
  $$("canvas.field").forEach(function (canvas) { initField(canvas); });

  function initField(canvas) {
    var gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) return;
    var mode = canvas.getAttribute("data-field") === "wave" ? 1 : 0;
    var small = window.innerWidth < 700;
    var vs = [
      "attribute vec3 p; attribute float r;",
      "uniform float t, sc, asp, mode, dpr; uniform vec2 m;",
      "varying float vA;",
      "mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}",
      "mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}",
      "void main(){",
      " vec3 q=p;",
      " if(mode<0.5){",
      "  float n=sin(3.1*q.y+t*.55+r*6.283)*cos(2.3*q.x+t*.4)+.6*sin(4.0*q.z-t*.3);",
      "  q*=1.0+.085*n+sc*.55;",
      "  q=ry(t*.06+m.x*.35)*rx(.35+m.y*.2)*q;",
      "  q.x+=asp>1.0?.62:0.; q.y+=asp>1.0?.02:.38;",
      " } else {",
      "  q.y=.16*sin(q.x*2.6+t*.45)*cos(q.z*2.1+t*.33)+.05*sin(q.x*7.0-t*.6+r*3.);",
      "  q=rx(.42+m.y*.08)*ry(-.35+m.x*.12)*q; q.y-=.12-sc*.3; q.x+=.35;",
      " }",
      " vec4 v=vec4(q,1.); v.z-=3.0;",
      " float f=1.9;",
      " gl_Position=vec4(v.x*f/max(asp,.6)*(asp<1.0?1.25:1.0), v.y*f*(asp<1.0?asp*1.25:1.0), 0., -v.z);",
      " gl_PointSize=(mode<0.5?2.3:2.0)*dpr*(3.2/-v.z)*(.6+r*.8);",
      " vA=clamp((4.2+v.z)*.55,0.,1.)*(1.-sc*.8)*(.45+r*.55);",
      "}"
    ].join("\n");
    var fs = [
      "precision mediump float; varying float vA;",
      "void main(){ vec2 c=gl_PointCoord-.5; float d=dot(c,c); if(d>.25) discard;",
      " float a=smoothstep(.25,0.,d)*vA; gl_FragColor=vec4(mix(vec3(.72,.60,.39),vec3(.92,.86,.74),a*.5),a); }"
    ].join("\n");
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return;
    var prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    var pts = [], i;
    if (mode === 0) {
      var N = small ? 3200 : 7000, golden = Math.PI * (3 - Math.sqrt(5));
      for (i = 0; i < N; i++) {
        var y = 1 - (i / (N - 1)) * 2, rad = Math.sqrt(1 - y * y), th = golden * i;
        pts.push(Math.cos(th) * rad * .95, y * .95, Math.sin(th) * rad * .95, Math.random());
      }
    } else {
      var G = small ? 70 : 120, Z = small ? 34 : 52;
      for (i = 0; i < G; i++) for (var j = 0; j < Z; j++) pts.push((i / (G - 1)) * 4.4 - 2.2, 0, (j / (Z - 1)) * 2.4 - 1.2, Math.random());
    }
    var count = pts.length / 4;
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
    var aP = gl.getAttribLocation(prog, "p"), aR = gl.getAttribLocation(prog, "r");
    gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(aR); gl.vertexAttribPointer(aR, 1, gl.FLOAT, false, 16, 12);
    var U = {}; ["t", "sc", "asp", "mode", "dpr", "m"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.uniform1f(U.mode, mode);

    var dpr = Math.min(window.devicePixelRatio || 1, 1.75), mx = 0, my = 0, tx = 0, ty = 0, visible = true, start = performance.now();
    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(U.asp, w / Math.max(h, 1)); gl.uniform1f(U.dpr, dpr);
    }
    resize(); window.addEventListener("resize", resize);
    if (finePointer) window.addEventListener("pointermove", function (e) { tx = (e.clientX / window.innerWidth - .5) * 2; ty = (e.clientY / window.innerHeight - .5) * 2; }, { passive: true });

    function frame(now) {
      var t = reduce ? 8 : (now - start) / 1000;
      mx += (tx - mx) * .04; my += (ty - my) * .04;
      var host = canvas.parentElement.getBoundingClientRect();
      var sc = Math.min(1, Math.max(0, -host.top / Math.max(host.height, 1)));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.t, t); gl.uniform1f(U.sc, sc); gl.uniform2f(U.m, mx, my);
      gl.drawArrays(gl.POINTS, 0, count);
      if (!reduce && visible) requestAnimationFrame(frame);
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var was = visible; visible = en[0].isIntersecting;
        if (visible && !was && !reduce) requestAnimationFrame(frame);
      }).observe(canvas);
    }
    document.addEventListener("visibilitychange", function () { var was = visible; visible = !document.hidden; if (visible && !was && !reduce) requestAnimationFrame(frame); });
    requestAnimationFrame(frame);
  }


  /* ---------- Temporada festiva (automática por fecha, hora de Madrid) ----------
     Navidad: hasta el 24/12/2026 · Fin de año: 25-31/12/2026 · Reyes: 1-7/1/2027 · Normal desde el 8/1/2027.
     Vista previa: añadir ?tema=navidad | fin-de-ano | reyes a la URL. */
  (function () {
    var SEASONS = [
      { id: "navidad", from: "2026-12-01", to: "2026-12-24", greet: "Feliz Navidad", icon: "snow", fx: "snow" },
      { id: "fin-de-ano", from: "2026-12-25", to: "2026-12-31", greet: "Feliz 2027", icon: "spark", fx: "confetti" },
      { id: "reyes", from: "2027-01-01", to: "2027-01-07", greet: "Felices Reyes", icon: "star", fx: "stars" }
    ];
    function today() {
      try { return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
      catch (e) { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    }
    var forced = (location.search.match(/[?&]tema=([\w-]+)/) || [])[1];
    var day = today(), season = null;
    SEASONS.forEach(function (s) { if (forced ? forced === s.id : (day >= s.from && day <= s.to)) season = s; });
    if (!season) return;
    doc.classList.add("season", "season-" + season.id);

    var ICONS = {
      snow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.6 10.4l3.4-.9-.9-3.4M20.4 13.6l-3.4.9.9 3.4M3.6 13.6l3.4.9-.9 3.4M20.4 10.4l-3.4-.9.9-3.4"/></svg>',
      spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.5l1.6 6.9 6.9 1.6-6.9 1.6L12 18.5l-1.6-6.9L3.5 10l6.9-1.6z"/><path d="M19 15l.7 2.3 2.3.7-2.3.7L19 21l-.7-2.3-2.3-.7 2.3-.7z" opacity=".7"/></svg>',
      star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 6.9H22l-6 4.5 2.3 7.1L12 16.1l-6.3 4.4L8 13.4 2 8.9h7.6z"/></svg>'
    };
    /* Detalle junto al logotipo */
    $$(".site-head .brand-word b, .drawer .brand-word b").forEach(function (b) {
      var i = document.createElement("i"); i.className = "season-ico"; i.setAttribute("aria-hidden", "true"); i.innerHTML = ICONS[season.icon];
      b.appendChild(i);
    });
    /* Guirnalda de luces bajo la cabecera */
    var head = $(".site-head");
    if (head) { var g = document.createElement("div"); g.className = "season-lights"; g.setAttribute("aria-hidden", "true"); head.appendChild(g); }
    /* Saludo en la portada */
    var heroWrap = $(".hero .wrap");
    if (heroWrap) {
      var greet = document.createElement("p"); greet.className = "season-greet";
      greet.innerHTML = ICONS[season.icon] + "<span>" + season.greet + "</span>";
      heroWrap.insertBefore(greet, heroWrap.firstChild);
    }

    /* Partículas suaves: nieve, confeti dorado o estrellas */
    if (!reduce) {
      var cv = document.createElement("canvas"); cv.className = "season-fx"; cv.setAttribute("aria-hidden", "true");
      document.body.appendChild(cv);
      var ctx = cv.getContext("2d"), W, H, dpr = Math.min(window.devicePixelRatio || 1, 2), parts = [];
      var COLORS = season.fx === "snow" ? ["255,255,255", "217,199,161"] : season.fx === "confetti" ? ["184,154,99", "217,199,161", "255,255,255", "133,105,58"] : ["217,199,161", "184,154,99"];
      var size = function () { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px"; };
      size(); window.addEventListener("resize", size);
      var N = Math.round(Math.min(55, innerWidth / 24));
      var mk = function (top) { return { x: Math.random() * W, y: top ? -10 * dpr : Math.random() * H, r: (season.fx === "snow" ? 1 + Math.random() * 2.4 : 1.2 + Math.random() * 2) * dpr,
        vy: (.25 + Math.random() * .6) * dpr, vx: (Math.random() - .5) * .3 * dpr, a: .35 + Math.random() * .5, ph: Math.random() * 6.28, rot: Math.random() * 6.28,
        c: COLORS[Math.floor(Math.random() * COLORS.length)] }; };
      for (var k = 0; k < N; k++) parts.push(mk(false));
      var run = true;
      var tick = function (t) {
        if (!run) return;
        ctx.clearRect(0, 0, W, H);
        parts.forEach(function (p, i) {
          p.y += p.vy; p.x += p.vx + Math.sin(t / 1400 + p.ph) * .25 * dpr; p.rot += .02;
          if (p.y > H + 10 * dpr) parts[i] = mk(true);
          var a = season.fx === "stars" ? p.a * (.55 + .45 * Math.sin(t / 500 + p.ph)) : p.a;
          ctx.fillStyle = "rgba(" + p.c + "," + a + ")";
          if (season.fx === "confetti") { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r * .45, p.r * 2, p.r * .9); ctx.restore(); }
          else if (season.fx === "stars") { var s = p.r * 1.6; ctx.beginPath(); ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s * .3, p.y - s * .3); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x + s * .3, p.y + s * .3); ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s * .3, p.y + s * .3); ctx.lineTo(p.x - s, p.y); ctx.lineTo(p.x - s * .3, p.y - s * .3); ctx.fill(); }
          else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
        });
        requestAnimationFrame(tick);
      };
      document.addEventListener("visibilitychange", function () { var was = run; run = !document.hidden; if (run && !was) requestAnimationFrame(tick); });
      requestAnimationFrame(tick);
    }

    /* Navidad: dos muñecos de nieve aparecen cada cierto tiempo, se tiran bolas y se van */
    if (season.id === "navidad" && !reduce) {
      var snowman = function (flip) {
        return '<svg class="sm' + (flip ? ' sm-r' : ' sm-l') + '" viewBox="0 0 80 120" aria-hidden="true">' +
          '<g class="sm-arm-back"><path d="M18 64 L2 52 M8 56 L4 48" stroke="#5B4632" stroke-width="2.6" stroke-linecap="round" fill="none"/></g>' +
          '<circle cx="40" cy="92" r="26" fill="#FFFFFF"/><circle cx="40" cy="92" r="26" fill="url(#smShade)"/>' +
          '<circle cx="40" cy="54" r="19" fill="#FFFFFF"/><circle cx="40" cy="54" r="19" fill="url(#smShade)"/>' +
          '<circle cx="40" cy="25" r="15" fill="#FFFFFF"/><circle cx="40" cy="25" r="15" fill="url(#smShade)"/>' +
          '<circle cx="40" cy="48" r="2" fill="#0D2C35"/><circle cx="40" cy="57" r="2" fill="#0D2C35"/><circle cx="40" cy="86" r="2.2" fill="#0D2C35"/>' +
          '<circle cx="35" cy="22" r="1.9" fill="#0D2C35"/><circle cx="45" cy="22" r="1.9" fill="#0D2C35"/>' +
          '<path d="M41 26 L54 28.5 L41 30 Z" fill="#E07A2E"/>' +
          '<path d="M34 32 Q40 35 46 32" stroke="#0D2C35" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
          '<path d="M24 37 Q40 45 56 37 L57 42 Q40 50 23 42 Z" fill="#B89A63"/><path d="M47 42 L52 58 L45 58 L43 44 Z" fill="#9C8050"/>' +
          '<rect x="27" y="10" width="26" height="4" rx="1.5" fill="#0D2C35"/><rect x="31" y="-6" width="18" height="17" rx="2" fill="#0D2C35"/><rect x="31" y="5" width="18" height="3" fill="#B89A63"/>' +
          '<g class="sm-arm"><path d="M60 60 L76 46 M71 50 L74 41" stroke="#5B4632" stroke-width="2.6" stroke-linecap="round" fill="none"/></g>' +
          '</svg>';
      };
      var play = document.createElement("div");
      play.className = "snow-play"; play.setAttribute("aria-hidden", "true");
      play.innerHTML = '<svg width="0" height="0" style="position:absolute"><defs><radialGradient id="smShade" cx="35%" cy="30%" r="75%"><stop offset="60%" stop-color="#fff" stop-opacity="0"/><stop offset="100%" stop-color="#A7BBBC" stop-opacity=".55"/></radialGradient></defs></svg>' +
        snowman(false) + snowman(true) +
        '<span class="sb sb1"><i></i></span><span class="sb sb2"><i></i></span><span class="sb sb3"><i></i></span>' +
        '<span class="poof poof-r1"></span><span class="poof poof-l"></span><span class="poof poof-r2"></span>';
      document.body.appendChild(play);
      var playOnce = function () {
        if (document.hidden || doc.classList.contains("bono-lock")) return;
        play.classList.remove("is-on"); void play.offsetWidth; play.classList.add("is-on");
        setTimeout(function () { play.classList.remove("is-on"); }, 9600);
      };
      setTimeout(playOnce, 6000);
      setInterval(playOnce, 40000);
    }

    /* Bono de fiestas: se abre solo en la portada (una vez por visita; hay que cerrarla para navegar)
       y se puede volver a abrir en cualquier página con el botón flotante "Bonos de Navidad". */
    var isHome = !!$("section.hero");
    var wa = function (msg) { return "https://wa.me/34670682777?text=" + encodeURIComponent(msg); };
    var titles = { "navidad": "Bonos de Navidad", "fin-de-ano": "Bonos de fin de año", "reyes": "Bonos de Reyes" };
    var BONOS = [
      { name: "Hidratación de labios", plus: "+ limpieza facial", price: "340" },
      { name: "Arrugas de expresión", plus: "+ limpieza facial", price: "390" }
    ];
    var cards = BONOS.map(function (b) {
      return '<li class="bono-card"><p class="bono-name">' + b.name + '<small>' + b.plus + '</small></p><p class="bono-price"><b>' + b.price + '</b><span>€</span></p>' +
        '<a class="btn" href="' + wa("Hola, me interesa el bono de Navidad: " + b.name + " " + b.plus + " (" + b.price + " €).") + '" target="_blank" rel="noopener" data-track="click_bono" data-track-label="' + b.name + '">Lo quiero</a></li>';
    }).join("");
    var m = document.createElement("div");
    m.className = "bono"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", "bono-t");
    m.innerHTML = '<div class="bono-box">' +
      '<button class="bono-x" type="button" aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<p class="bono-kicker">' + ICONS[season.icon] + '<span>Solo estas fiestas</span></p>' +
      '<h2 id="bono-t">' + titles[season.id] + '</h2>' +
      '<p class="bono-lead">Un regalo para ti o para quien más quieres.</p>' +
      '<ul class="bono-list">' + cards + '</ul>' +
      '<p class="bono-note">Promoción válida hasta el 7 de enero de 2027. Tratamientos realizados por nuestro equipo médico, previa valoración.</p>' +
      '<button class="bono-close" type="button">Cerrar y ver la web</button>' +
      '</div>';
    var prevFocus = null;
    var close = function () {
      m.classList.remove("is-open"); doc.classList.remove("bono-lock");
      if (window.__lenis) window.__lenis.start();
      try { sessionStorage.setItem("cimed-bono-2026", "1"); } catch (e) {}
      setTimeout(function () { if (!m.classList.contains("is-open")) m.hidden = true; }, 450);
      if (fab) fab.classList.remove("is-away");
      if (prevFocus && prevFocus.focus) prevFocus.focus();
    };
    var open = function () {
      if (!m.parentNode) document.body.appendChild(m);
      m.hidden = false;
      prevFocus = document.activeElement;
      doc.classList.add("bono-lock");
      if (fab) fab.classList.add("is-away");
      if (window.__lenis) window.__lenis.stop();
      requestAnimationFrame(function () { requestAnimationFrame(function () { m.classList.add("is-open"); var x = $(".bono-x", m); if (x) x.focus({ preventScroll: true }); }); });
    };
    $$(".bono-x, .bono-close", m).forEach(function (b) { b.addEventListener("click", close); });
    m.addEventListener("click", function (e) { if (e.target === m) close(); });
    document.addEventListener("keydown", function (e) {
      if (!m.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") { var f = $$("a, button", m), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    });
    /* Botón flotante para volver a ver el bono */
    var fab = document.createElement("button");
    fab.type = "button"; fab.className = "bono-fab"; fab.setAttribute("data-track", "abrir_bono");
    fab.innerHTML = '<i aria-hidden="true">' + ICONS[season.icon] + '</i><span>' + titles[season.id] + '</span>';
    fab.addEventListener("click", open);
    document.body.appendChild(fab);
    var seen = false;
    try { seen = !!sessionStorage.getItem("cimed-bono-2026"); } catch (e) {}
    if (isHome && (forced || !seen)) setTimeout(open, 900);
  })();

  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
