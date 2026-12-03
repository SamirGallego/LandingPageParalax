/* =========================================================
   Finca Orluz — movimiento
   GSAP + ScrollTrigger para parallax y entradas, Lenis para scroll suave.
   Si las librerías no cargan, la página funciona igual (sin animaciones).
   ========================================================= */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  var nav = document.querySelector("nav.menu");
  var links = document.querySelectorAll(".menu-links a");
  var toggle = document.querySelector(".menu-toggle");
  var menuLinks = document.getElementById("menu-links");

  /* ---------- Scroll suave (Lenis) ---------- */

  var lenis = null;
  if (!reduceMotion && typeof window.Lenis !== "undefined") {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
    if (hasGsap) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (time) {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      var raf = function (time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  function scrollToTarget(target) {
    var offset = -(nav ? nav.offsetHeight - 1 : 0);
    if (lenis) {
      lenis.scrollTo(target, { offset: offset, duration: 1.4 });
    } else {
      var y = target.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" });
    }
  }

  /* ---------- Navegación ---------- */

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      var target = id.length > 1 ? document.querySelector(id) : null;
      if (!target) return;
      e.preventDefault();
      cerrarMenu();
      scrollToTarget(target);
    });
  });

  function cerrarMenu() {
    if (!menuLinks) return;
    menuLinks.classList.remove("abierto");
    toggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    if (lenis) lenis.start();
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      var abierto = menuLinks.classList.toggle("abierto");
      toggle.setAttribute("aria-expanded", String(abierto));
      document.body.style.overflow = abierto ? "hidden" : "";
      if (lenis) abierto ? lenis.stop() : lenis.start();
    });
  }

  // Nav sólida al empezar a bajar + barra de progreso + enlace activo
  var barra = document.querySelector(".progreso span");
  var secciones = Array.prototype.map.call(links, function (a) {
    return document.querySelector(a.getAttribute("href"));
  });

  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("solida", y > 40);

    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (barra) barra.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";

    var linea = y + window.innerHeight * 0.4;
    var activo = -1;
    secciones.forEach(function (s, i) {
      if (s && s.offsetTop <= linea) activo = i;
    });
    links.forEach(function (a, i) {
      a.classList.toggle("activo", i === activo);
    });
  }

  if (lenis) lenis.on("scroll", onScroll);
  else window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Visor de galería ---------- */

  var visor = document.querySelector(".visor");
  var visorImg = visor.querySelector(".visor-img");
  var fotos = Array.prototype.slice.call(document.querySelectorAll(".galeria .foto"));
  var actual = 0;
  var ultimoFoco = null;

  function mostrar(i, dir) {
    actual = (i + fotos.length) % fotos.length;
    var img = fotos[actual].querySelector("img");
    if (hasGsap && !reduceMotion && dir) {
      gsap.to(visorImg, {
        x: -40 * dir,
        opacity: 0,
        duration: 0.2,
        ease: "power2.in",
        onComplete: function () {
          visorImg.src = img.src;
          visorImg.alt = img.alt;
          gsap.fromTo(visorImg, { x: 40 * dir }, { x: 0, opacity: 1, duration: 0.45, ease: "power3.out" });
        },
      });
    } else {
      visorImg.src = img.src;
      visorImg.alt = img.alt;
    }
  }

  function abrirVisor(i) {
    ultimoFoco = document.activeElement;
    mostrar(i);
    visor.hidden = false;
    if (lenis) lenis.stop();
    document.body.style.overflow = "hidden";
    visor.querySelector(".visor-cerrar").focus();

    if (hasGsap && !reduceMotion) {
      // La foto crece desde la miniatura pulsada
      var r = fotos[i].getBoundingClientRect();
      var cx = r.left + r.width / 2 - window.innerWidth / 2;
      var cy = r.top + r.height / 2 - window.innerHeight / 2;
      gsap.fromTo(visor, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power1.out" });
      gsap.fromTo(
        visorImg,
        { x: cx, y: cy, scale: 0.35, opacity: 0.4 },
        { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.7, ease: "expo.out" }
      );
    }
  }

  function cerrarVisor() {
    var fin = function () {
      visor.hidden = true;
      if (lenis) lenis.start();
      document.body.style.overflow = "";
      if (ultimoFoco) ultimoFoco.focus();
    };
    if (hasGsap && !reduceMotion) {
      gsap.to(visorImg, { scale: 0.92, opacity: 0, duration: 0.25, ease: "power2.in" });
      gsap.to(visor, { opacity: 0, duration: 0.3, delay: 0.05, onComplete: fin });
    } else {
      fin();
    }
  }

  fotos.forEach(function (f, i) {
    f.addEventListener("click", function () {
      abrirVisor(i);
    });
  });
  visor.querySelector(".visor-cerrar").addEventListener("click", cerrarVisor);
  visor.querySelector(".visor-prev").addEventListener("click", function () {
    mostrar(actual - 1, -1);
  });
  visor.querySelector(".visor-next").addEventListener("click", function () {
    mostrar(actual + 1, 1);
  });
  visor.addEventListener("click", function (e) {
    if (e.target === visor) cerrarVisor();
  });
  document.addEventListener("keydown", function (e) {
    if (visor.hidden) {
      if (e.key === "Escape") cerrarMenu();
      return;
    }
    if (e.key === "Escape") cerrarVisor();
    if (e.key === "ArrowRight") mostrar(actual + 1, 1);
    if (e.key === "ArrowLeft") mostrar(actual - 1, -1);
  });

  /* ---------- Animaciones GSAP ---------- */

  if (!hasGsap || reduceMotion) return;

  gsap.registerPlugin(ScrollTrigger);

  /* ---------------------------------------------------------
     Ritmo orgánico
     Nada se mueve al mismo compás: cada elemento recibe una duración
     ligeramente distinta, los escalonados aceleran o frenan, y cada capa
     del parallax tiene su propia inercia.
     --------------------------------------------------------- */

  // Duración variable por elemento: base ± porcentaje
  function vary(base, amt) {
    amt = amt === undefined ? 0.25 : amt;
    return function () {
      return gsap.utils.random(base * (1 - amt), base * (1 + amt));
    };
  }

  // Escalonado que no es metrónomo: el intervalo se estira o se comprime
  function cascada(each, ease, from) {
    return { each: each, ease: ease || "sine.in", from: from || "start" };
  }

  // Inercia distinta por capa (más alto = más lento en alcanzar el scroll)
  function capa(trigger, scrub, start, end) {
    return { trigger: trigger, start: start || "top bottom", end: end || "bottom top", scrub: scrub };
  }

  // Partir el título en letras enmascaradas
  document.querySelectorAll(".hero .nombre .palabra").forEach(function (palabra) {
    var texto = palabra.textContent.trim();
    palabra.innerHTML = texto
      .split("")
      .map(function (c) {
        return '<span class="letra-mask"><span class="letra">' + (c === " " ? "&nbsp;" : c) + "</span></span>";
      })
      .join("");
  });

  /* ---------- Entrada del hero ---------- */

  var marca = document.querySelector(".altimetro-marca");
  var numero = document.querySelector(".altimetro-num");
  var alt = { v: 1000 };
  var fmt = function (n) {
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  var intro = gsap.timeline();
  intro
    // La foto se abre lenta y pesada, como una persiana
    .fromTo(
      ".hero-foto-marco",
      { clipPath: "inset(100% 0% 0% 0%)" },
      { clipPath: "inset(0% 0% 0% 0%)", duration: 1.9, ease: "power4.inOut" },
      0
    )
    .from(".hero-foto-marco img", { scale: 1.4, duration: 3.2, ease: "power2.out" }, 0.15)
    // Las laderas suben a destiempo: la lejana tarda más
    .from(".ladera-lejos", { y: 160, duration: 2.6, ease: "power3.out" }, 0)
    .from(".ladera-cerca", { y: 120, duration: 1.7, ease: "power4.out" }, 0.25)
    .from(".hero-lugar", { opacity: 0, x: -18, duration: 1.3, ease: "power2.out" }, 0.35)
    // "El" entra rápido y ligero
    .from(".hero .el .letra", { yPercent: 120, duration: 0.9, ease: "power3.out", stagger: 0.09 }, 0.45)
    // "Jazmín": cada letra con su propia duración, giro y un leve rebote
    .from(
      ".hero .jazmin .letra",
      {
        yPercent: 120,
        rotate: function () {
          return gsap.utils.random(-4, 9);
        },
        duration: vary(1.35, 0.3),
        ease: "back.out(1.15)",
        stagger: cascada(0.075, "power1.in"),
      },
      0.6
    )
    .from(".hero-lead", { opacity: 0, y: 26, duration: 1.4, ease: "power3.out" }, 1.15)
    .from(".hero-acciones > *", { opacity: 0, y: 18, duration: vary(0.9), ease: "back.out(1.6)", stagger: 0.14 }, 1.45)
    .from(".hero-foto figcaption", { opacity: 0, y: 8, duration: 1.8, ease: "sine.out" }, 1.7)
    .from(
      ".menu-links a, .menu-toggle, nav.menu .marca",
      { opacity: 0, y: -12, duration: vary(0.8, 0.35), ease: "power2.out", stagger: cascada(0.07, "sine.out") },
      1.0
    )
    .from(".altimetro", { opacity: 0, duration: 1.2, ease: "sine.inOut" }, 0.9)
    .from(".altimetro-escala span", { opacity: 0, x: -8, duration: vary(0.7), ease: "power2.out", stagger: -0.11 }, 1.1)
    .from(".bajar", { scaleY: 0, transformOrigin: "top", duration: 1.4, ease: "power2.inOut" }, 2.1);

  // El altímetro trepa como una aguja: se pasa un poco y se asienta en 1.700
  if (marca && numero) {
    intro
      .fromTo(marca, { "--h": "0%" }, { "--h": "23.33%", duration: 2.6, ease: "back.out(1.3)" }, 1.25)
      .to(
        alt,
        {
          v: 1700,
          duration: 2.6,
          ease: "back.out(1.3)",
          onUpdate: function () {
            numero.textContent = fmt(alt.v);
          },
        },
        1.25
      );
  }

  // Respiración muy lenta de la foto, para que el hero nunca quede quieto del todo
  intro.add(function () {
    gsap.to(".hero-foto-marco", {
      scale: 1.025,
      duration: 7,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
    });
  }, 2.2);

  /* ---------- Parallax del hero: cada capa con su inercia ---------- */

  var heroTop = function (scrub) {
    return capa(".hero", scrub, "top top", "bottom top");
  };
  gsap.to(".hero-foto-marco img", { yPercent: -12, ease: "none", scrollTrigger: heroTop(1.4) });
  gsap.to(".hero-texto", { y: -110, ease: "none", scrollTrigger: heroTop(0.5) });
  gsap.to(".hero-foto", { y: -35, ease: "none", scrollTrigger: heroTop(1) });
  gsap.to(".altimetro", { y: -60, ease: "none", scrollTrigger: heroTop(0.8) });
  gsap.to(".ladera-lejos", { y: 45, ease: "none", scrollTrigger: heroTop(1.8) });

  var mm = gsap.matchMedia();

  mm.add("(min-width: 801px)", function () {
    // Acerca de: la foto arrastra más que la tarjeta
    gsap.fromTo(
      ".acerca-de .foto img",
      { yPercent: -12 },
      { yPercent: 0, ease: "none", scrollTrigger: capa(".acerca-de", 1.5) }
    );
    gsap.fromTo(".acerca-de article", { y: 130 }, { y: -40, ease: "none", scrollTrigger: capa(".acerca-de", 0.7) });

    // Galería: cada foto con recorrido e inercia propios
    gsap.utils.toArray(".galeria .foto img").forEach(function (img, i) {
      var r = gsap.utils.random(4, 8);
      gsap.fromTo(
        img,
        { yPercent: i % 2 ? -r : r },
        {
          yPercent: i % 2 ? r : -r,
          ease: "none",
          scrollTrigger: capa(".galeria", gsap.utils.random(0.6, 1.8)),
        }
      );
    });
  });

  /* ---------- Entradas por sección ---------- */

  // Acerca de: cortina que arranca lenta y termina suave
  gsap.fromTo(
    ".acerca-de .foto",
    { clipPath: "inset(0% 100% 0% 0%)" },
    {
      clipPath: "inset(0% 0% 0% 0%)",
      duration: 1.8,
      ease: "power4.inOut",
      scrollTrigger: { trigger: ".acerca-de", start: "top 75%" },
    }
  );

  // Productos: la categoría llega primero; los productos, con pausas irregulares
  gsap.utils.toArray(".main .menu article").forEach(function (art, i) {
    var tl = gsap.timeline({ scrollTrigger: { trigger: art, start: "top 82%" } });
    tl.from(art.querySelector(".categoria"), { opacity: 0, x: -24, duration: 1, ease: "power3.out" }, i * 0.08)
      .from(art.querySelector(".categoria-nota"), { opacity: 0, duration: 1.2, ease: "sine.out" }, "-=0.7")
      .from(
        art.querySelectorAll(".producto"),
        {
          opacity: 0,
          y: function () {
            return gsap.utils.random(16, 32);
          },
          duration: vary(0.95, 0.3),
          ease: "power3.out",
          stagger: cascada(0.13, "power1.out"),
        },
        "-=0.8"
      );
  });

  // Galería: las fichas se destapan en orden aleatorio, cada una a su ritmo
  gsap.fromTo(
    ".galeria .foto",
    { clipPath: "inset(100% 0% 0% 0%)" },
    {
      clipPath: "inset(0% 0% 0% 0%)",
      duration: vary(1.2, 0.35),
      ease: "expo.out",
      stagger: { each: 0.09, from: "random" },
      scrollTrigger: { trigger: ".galeria", start: "top 80%" },
    }
  );

  // Origen: la ladera se dibuja con el scroll y los hitos aparecen con un pequeño salto
  var linea = document.querySelector(".perfil-linea");
  if (linea) {
    var largo = linea.getTotalLength();
    gsap.set(linea, { strokeDasharray: largo, strokeDashoffset: largo });
    var perfilTl = gsap.timeline({
      scrollTrigger: { trigger: ".perfil", start: "top 85%", end: "bottom 55%", scrub: 1.2 },
    });
    perfilTl
      .to(linea, { strokeDashoffset: 0, ease: "power1.inOut", duration: 1 }, 0)
      .from(".perfil-area", { opacity: 0, ease: "sine.in", duration: 0.7 }, 0.15)
      .from(".finca-marca", { opacity: 0, y: 22, ease: "back.out(2)", duration: 0.22 }, 0.22)
      .from(".cima-marca", { opacity: 0, y: 18, ease: "back.out(2.5)", duration: 0.16 }, 0.84);
  }

  // Variedades: cada racimo madura a su propio ritmo, como en la mata
  gsap.utils.toArray(".variedad").forEach(function (v, i) {
    var maduro = getComputedStyle(v).getPropertyValue("--fruto").trim();
    var tl = gsap.timeline({
      scrollTrigger: { trigger: ".variedades-grid", start: "top 75%" },
    });
    tl.fromTo(
      v.querySelectorAll(".cerezas circle"),
      { fill: "#abbf60", scale: 0.55, transformOrigin: "50% 50%" },
      {
        fill: maduro,
        scale: 1,
        duration: vary(1.9, 0.35),
        ease: "back.out(1.8)",
        stagger: { each: 0.18, from: "random" },
        clearProps: "transform",
      },
      [0, 0.35, 0.15][i] || 0
    ).from(
      v.querySelectorAll("h4, p"),
      { opacity: 0, y: 18, duration: vary(0.9), ease: "power3.out", stagger: cascada(0.08, "sine.in") },
      "<0.3"
    );
  });

  // Procesos: la línea se traza con inercia; los pasos se encienden acelerando
  gsap.fromTo(
    ".pasos",
    { "--trazo": 0 },
    {
      "--trazo": 1,
      ease: "none",
      scrollTrigger: { trigger: ".pasos", start: "top 80%", end: "bottom 50%", scrub: 1 },
    }
  );
  gsap.from(".pasos li", {
    opacity: 0,
    y: 26,
    duration: vary(0.9, 0.3),
    ease: "power3.out",
    stagger: cascada(0.16, "power2.in"),
    scrollTrigger: { trigger: ".pasos", start: "top 78%" },
  });
  gsap.from(".paso-num", {
    scale: 0,
    duration: vary(0.8, 0.3),
    ease: "back.out(2.4)",
    stagger: cascada(0.16, "power2.in"),
    scrollTrigger: { trigger: ".pasos", start: "top 78%" },
  });
  gsap.from(".metodos article", {
    opacity: 0,
    y: function () {
      return gsap.utils.random(24, 44);
    },
    duration: vary(1.1, 0.3),
    ease: "power3.out",
    stagger: { each: 0.15, from: "center" },
    scrollTrigger: { trigger: ".metodos", start: "top 82%" },
  });

  // Recalcular cuando cargan imágenes y fuentes
  window.addEventListener("load", function () {
    ScrollTrigger.refresh();
  });
})();
