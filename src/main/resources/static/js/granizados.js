// @ts-nocheck
/**
 * FROST GLACIAL — 100% FRUTA NATURAL (CONECTADO A SPRING BOOT)
 * Diseño "Tropical Lush": Vaso SVG nativo, pulpa pura de frutas, pedidos y rastreo en vivo
 */

(function () {
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var R = document.documentElement;

  var fmt = function (n) {
    return "$" + Number(n).toLocaleString("es-CO");
  };

  // 1. Carrusel Interactivo & Dinámico en la Tarjeta Hero (Imagen 100% limpia sin sombras oscurecedoras)
  var heroCarouselState = {
    images: ["/img/granifresh-logo.jpg"],
    currentIndex: 0,
    timer: null,
    isPaused: false,
    ajuste: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 }
  };

  function renderizarHeroCarouselSlides() {
    var track = document.getElementById("hero-slider-track");
    var dotsContainer = document.getElementById("hero-carousel-dots");
    var prevBtn = document.getElementById("hero-carousel-prev");
    var nextBtn = document.getElementById("hero-carousel-next");
    var card = document.getElementById("hero-carousel-card");
    var wrap = document.getElementById("hero-carousel-wrap") || (card ? card.parentElement : null);
    var bottomNav = document.getElementById("hero-carousel-bottom-nav");
    if (!track) return;

    var imgs = heroCarouselState.images;
    if (!imgs || imgs.length === 0) imgs = ["/img/granifresh-logo.jpg"];
    var hasMultiple = imgs.length > 1;

    // Actualizar clase del contenedor para controlar cursores y controles
    if (card) {
      if (hasMultiple) {
        card.classList.add("has-multiple");
      } else {
        card.classList.remove("has-multiple");
      }
    }
    if (wrap) {
      if (hasMultiple) {
        wrap.classList.add("has-multiple");
      } else {
        wrap.classList.remove("has-multiple");
      }
    }
    if (bottomNav) {
      bottomNav.style.display = hasMultiple ? "flex" : "none";
    }

    var aj = heroCarouselState.ajuste || { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 };

    track.innerHTML = imgs.map(function (src, i) {
      var devKey = heroCarouselState.isMobile ? 'mobile' : 'desktop';
      var cal = (heroCarouselState.calibraciones && heroCarouselState.calibraciones[src] && heroCarouselState.calibraciones[src][devKey])
        ? heroCarouselState.calibraciones[src][devKey]
        : aj;

      var fit = cal.fit || 'cover';
      var zoom = (cal.zoom !== undefined && cal.zoom !== null) ? cal.zoom : 1.0;
      var posX = (cal.posX !== undefined && cal.posX !== null) ? cal.posX : 50;
      var posY = (cal.posY !== undefined && cal.posY !== null) ? cal.posY : 50;
      var individualStyle = 'object-fit:' + fit + ';object-position:' + posX + '% ' + posY + '%;transform:scale(' + zoom + ') translateZ(0);';

      return (
        '<div class="hero-slide' + (i === heroCarouselState.currentIndex ? " active" : "") + '" data-idx="' + i + '">' +
          '<img src="' + src + '" alt="Granifresh Portada ' + (i + 1) + '" class="hero-slide-img" style="' + individualStyle + '" />' +
        '</div>'
      );
    }).join("");

    if (dotsContainer) {
      if (hasMultiple) {
        dotsContainer.style.display = "flex";
        dotsContainer.innerHTML = imgs.map(function (_, i) {
          return '<span class="hero-carousel-dot' + (i === heroCarouselState.currentIndex ? " active" : "") + '" data-goto="' + i + '"></span>';
        }).join("");
      } else {
        dotsContainer.style.display = "none";
        dotsContainer.innerHTML = "";
      }
    }

    if (prevBtn && nextBtn) {
      var displayFlechas = hasMultiple ? "flex" : "none";
      prevBtn.style.display = displayFlechas;
      nextBtn.style.display = displayFlechas;
    }
  }

  function heroIrASlide(index) {
    var imgs = heroCarouselState.images;
    if (!imgs || imgs.length === 0) return;
    var total = imgs.length;
    heroCarouselState.currentIndex = (index + total) % total;

    var slides = document.querySelectorAll("#hero-slider-track .hero-slide");
    slides.forEach(function (sl, i) {
      if (i === heroCarouselState.currentIndex) {
        sl.classList.add("active");
      } else {
        sl.classList.remove("active");
      }
    });

    var dots = document.querySelectorAll("#hero-carousel-dots .hero-carousel-dot");
    dots.forEach(function (dt, i) {
      if (i === heroCarouselState.currentIndex) {
        dt.classList.add("active");
      } else {
        dt.classList.remove("active");
      }
    });
  }

  function heroSiguienteSlide() {
    heroIrASlide(heroCarouselState.currentIndex + 1);
  }

  function heroAnteriorSlide() {
    heroIrASlide(heroCarouselState.currentIndex - 1);
  }

  function iniciarRotacionHero() {
    if (heroCarouselState.timer) clearInterval(heroCarouselState.timer);
    if (!heroCarouselState.images || heroCarouselState.images.length <= 1) return;

    heroCarouselState.timer = setInterval(function () {
      if (!heroCarouselState.isPaused) {
        heroSiguienteSlide();
      }
    }, 4500);
  }

  function initHeroCarouselEvents() {
    var card = document.getElementById("hero-carousel-card");
    var prevBtn = document.getElementById("hero-carousel-prev");
    var nextBtn = document.getElementById("hero-carousel-next");
    var dotsContainer = document.getElementById("hero-carousel-dots");

    if (prevBtn) {
      prevBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        heroAnteriorSlide();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        heroSiguienteSlide();
      });
    }

    if (dotsContainer) {
      dotsContainer.addEventListener("click", function (e) {
        var dot = e.target.closest(".hero-carousel-dot");
        if (dot && dot.dataset.goto !== undefined) {
          e.stopPropagation();
          heroIrASlide(parseInt(dot.dataset.goto, 10));
        }
      });
    }

    if (card) {
      card.addEventListener("click", function (e) {
        // Al tocar la tarjeta pasa suavemente a la siguiente foto solo si hay más de 1 imagen
        if (heroCarouselState.images && heroCarouselState.images.length > 1) {
          if (!e.target.closest(".hero-carousel-btn") && !e.target.closest(".hero-carousel-dots")) {
            heroSiguienteSlide();
          }
        }
      });
      card.addEventListener("mouseenter", function () {
        heroCarouselState.isPaused = true;
      });
      card.addEventListener("mouseleave", function () {
        heroCarouselState.isPaused = false;
      });
    }
  }

  function actualizarHeroCarousel(cfg) {
    if (!cfg) return;

    var isMobileHero = (window.innerWidth <= 768) || (window.matchMedia && window.matchMedia("(max-width: 768px)").matches);
    var imgs = [];

    if (isMobileHero && Array.isArray(cfg.imagenesHeroMobile) && cfg.imagenesHeroMobile.length > 0) {
      imgs = cfg.imagenesHeroMobile;
    } else if (Array.isArray(cfg.imagenesHero) && cfg.imagenesHero.length > 0) {
      imgs = cfg.imagenesHero;
    } else if (cfg.imagenHeroPrincipal && cfg.imagenHeroPrincipal.trim()) {
      imgs = [cfg.imagenHeroPrincipal.trim()];
    } else {
      imgs = ["/img/granifresh-logo.jpg"];
    }

    var calibraciones = {};
    if (cfg.heroCalibracionesJson) {
      try {
        calibraciones = JSON.parse(cfg.heroCalibracionesJson);
      } catch (e) {
        console.warn("Error parseando heroCalibracionesJson:", e);
      }
    }

    heroCarouselState.images = imgs;
    heroCarouselState.currentIndex = 0;
    heroCarouselState.isMobile = isMobileHero;
    heroCarouselState.calibraciones = calibraciones;

    var fitHero = isMobileHero && cfg.heroAjusteFitMobile ? cfg.heroAjusteFitMobile : (cfg.heroAjusteFit || 'cover');
    var zoomHero = isMobileHero && cfg.heroAjusteZoomMobile !== undefined && cfg.heroAjusteZoomMobile !== null ? cfg.heroAjusteZoomMobile : (cfg.heroAjusteZoom !== undefined ? cfg.heroAjusteZoom : 1.0);
    var posXHero = isMobileHero && cfg.heroAjustePosXMobile !== undefined && cfg.heroAjustePosXMobile !== null ? cfg.heroAjustePosXMobile : (cfg.heroAjustePosX !== undefined ? cfg.heroAjustePosX : 50);
    var posYHero = isMobileHero && cfg.heroAjustePosYMobile !== undefined && cfg.heroAjustePosYMobile !== null ? cfg.heroAjustePosYMobile : (cfg.heroAjustePosY !== undefined ? cfg.heroAjustePosY : 50);

    heroCarouselState.ajuste = {
      fit: fitHero,
      zoom: zoomHero,
      posX: posXHero,
      posY: posYHero
    };
    renderizarHeroCarouselSlides();
    iniciarRotacionHero();
  }
  function actualizarHeroCard(cfg) {
    return actualizarHeroCarousel(cfg);
  }
  window.actualizarHeroCarousel = actualizarHeroCarousel;
  window.actualizarHeroCard = actualizarHeroCard;

  // Compatibilidad: Colores de Fondo del Hero
  function aplicarColoresGranizadoHero(c1, c2, c1Izq, c2Izq, c1Der, c2Der) {
    var col1 = c1 || "#E11D48";
    var col2 = c2 || "#FF007F";
    var col1Izq = c1Izq || "#10B981";
    var col2Izq = c2Izq || "#00E5FF";
    var col1Der = c1Der || "#FFB703";
    var col2Der = c2Der || "#FB8500";
    if (R) {
      R.style.setProperty("--t1", col1);
      R.style.setProperty("--t2", col1);
      R.style.setProperty("--t3", col1);
      R.style.setProperty("--t4", col2);
      R.style.setProperty("--t5", col2);
      R.style.setProperty("--t6", col2);
      R.style.setProperty("--t1-izq", col1Izq);
      R.style.setProperty("--t2-izq", col1Izq);
      R.style.setProperty("--t3-izq", col1Izq);
      R.style.setProperty("--t4-izq", col2Izq);
      R.style.setProperty("--t5-izq", col2Izq);
      R.style.setProperty("--t6-izq", col2Izq);
      R.style.setProperty("--t1-der", col1Der);
      R.style.setProperty("--t2-der", col1Der);
      R.style.setProperty("--t3-der", col1Der);
      R.style.setProperty("--t4-der", col2Der);
      R.style.setProperty("--t5-der", col2Der);
      R.style.setProperty("--t6-der", col2Der);
    }
  }
  window.aplicarColoresGranizadoHero = aplicarColoresGranizadoHero;

  // 2. Extraer emoji representativo según sabor, categoría o nombre
  function getFlavorEmoji(nombre, tipo, categoriaSlug) {
    var str = (nombre || "").toLowerCase();
    var cat = (categoriaSlug || "").toLowerCase();
    if (tipo === "COMBO") return "📦";
    if (str.includes("waffle") || cat.includes("waffle")) return "🧇";
    if (str.includes("snack") || str.includes("papa") || str.includes("crispeta") || str.includes("nacho") || cat.includes("snack")) return "🍿";
    if (str.includes("helad") || str.includes("paleta") || cat.includes("helad")) return "🍦";
    if (str.includes("cafe") || str.includes("café") || str.includes("capuchino") || cat.includes("bebida") || cat.includes("cafe")) return "☕";
    if (str.includes("torta") || str.includes("postre") || str.includes("brownie") || cat.includes("postre")) return "🍰";
    if (str.includes("hamburg") || str.includes("perro") || str.includes("sandwich") || cat.includes("comida")) return "🍔";
    if (str.includes("galleta") || str.includes("cookie")) return "🍪";
    if (str.includes("menta") || str.includes("hierbabuena")) return "🌿";
    if (str.includes("limon") || str.includes("lima")) return "🍋";
    if (str.includes("lulo")) return "🍈";
    if (str.includes("fresa")) return "🍓";
    if (str.includes("mango")) return "🥭";
    if (str.includes("maracuya")) return "🍊";
    if (str.includes("coco")) return "🥥";
    if (str.includes("piña") || str.includes("pina")) return "🍍";
    if (str.includes("mora") || str.includes("arandano") || str.includes("rojos") || str.includes("frambuesa")) return "🫐";
    if (str.includes("mandarina") || str.includes("naranja")) return "🍊";
    return "🥤";
  }

  // 3. Determinar categoría frutal para filtros
  function getFruitCategory(nombre, categoriaSlug) {
    if (categoriaSlug && categoriaSlug.trim() !== "") {
      return categoriaSlug.toLowerCase().trim();
    }
    var str = ((nombre || "")).toLowerCase();
    if (str.includes("fresa") || str.includes("mora") || str.includes("arandano") || str.includes("berries") || str.includes("rojos") || str.includes("frambuesa")) {
      return "berries";
    }
    if (str.includes("lulo") || str.includes("limon") || str.includes("lima") || str.includes("menta") || str.includes("hierbabuena") || str.includes("citric")) {
      return "citrus";
    }
    return "tropical"; // mango, maracuya, piña, coco, etc.
  }

  // 4. Determinar ajuste de encuadre según dispositivo (Desktop vs Móvil)
  function getAjusteImagenActivo(aj) {
    if (!aj) return { fit: "cover", zoom: 1.0, posX: 50, posY: 50 };
    var isMobile = (window.innerWidth <= 768) || (window.matchMedia && window.matchMedia("(max-width: 768px)").matches);
    if (isMobile && aj.mobile) {
      return {
        fit: aj.mobile.fit || aj.fit || "cover",
        zoom: (aj.mobile.zoom !== undefined && aj.mobile.zoom !== null) ? aj.mobile.zoom : (aj.zoom !== undefined && aj.zoom !== null ? aj.zoom : 1.0),
        posX: (aj.mobile.posX !== undefined && aj.mobile.posX !== null) ? aj.mobile.posX : (aj.posX !== undefined && aj.posX !== null ? aj.posX : 50),
        posY: (aj.mobile.posY !== undefined && aj.mobile.posY !== null) ? aj.mobile.posY : (aj.posY !== undefined && aj.posY !== null ? aj.posY : 50)
      };
    }
    if (!isMobile && aj.desktop) {
      return {
        fit: aj.desktop.fit || aj.fit || "cover",
        zoom: (aj.desktop.zoom !== undefined && aj.desktop.zoom !== null) ? aj.desktop.zoom : (aj.zoom !== undefined && aj.zoom !== null ? aj.zoom : 1.0),
        posX: (aj.desktop.posX !== undefined && aj.desktop.posX !== null) ? aj.desktop.posX : (aj.posX !== undefined && aj.posX !== null ? aj.posX : 50),
        posY: (aj.desktop.posY !== undefined && aj.desktop.posY !== null) ? aj.desktop.posY : (aj.posY !== undefined && aj.posY !== null ? aj.posY : 50)
      };
    }
    return {
      fit: aj.fit || "cover",
      zoom: (aj.zoom !== undefined && aj.zoom !== null) ? aj.zoom : 1.0,
      posX: (aj.posX !== undefined && aj.posX !== null) ? aj.posX : 50,
      posY: (aj.posY !== undefined && aj.posY !== null) ? aj.posY : 50
    };
  }

  // 5. Foto real con encuadre calibrado o logotipo de respaldo (Sin vasos ficticios ni emojis flotantes)
  function vis(x) {
    var imgSrc = (x.img && x.img.trim() !== "") ? x.img : "/img/granifresh-logo.jpg";
    var config = getAjusteImagenActivo(x.ajusteImagen);
    var imgStyle = "object-fit:" + config.fit + "; object-position:" + config.posX + "% " + config.posY + "%; transform:scale(" + config.zoom + ") translateZ(0);";
    return '<img class="pic" src="' + imgSrc + '" alt="' + (x.n || "Granizado") + '" style="' + imgStyle + '" loading="lazy" onerror="this.onerror=null; this.src=\'/img/granifresh-logo.jpg\';">';
  }

  // Estructuras de datos conectadas a la API con hidratación limpia (Sin datos ficticios predeterminados)
  var P = [];
  var rawCatalog = {
    granizados: [],
    categorias: [],
    configuracion: {
      costoEnvioBase: 5000,
      whatsappPedidos: "573013557467"
    }
  };
  var catalogoCargadoRemoto = false;
  var cart = [];

  // Función global para refrescar el enlace del Botón Flotante de WhatsApp
  function actualizarBotonFlotanteWhatsapp(numero) {
    var btn = $("#btn-whatsapp-flotante");
    var num = numero || (rawCatalog.configuracion && (rawCatalog.configuracion.whatsappPedidos || rawCatalog.configuracion.whatsappNegocio)) || "573013557467";
    num = String(num).replace(/\D/g, "");
    if (num.length === 10) num = "57" + num;
    if (!num) num = "573013557467";
    var msg = encodeURIComponent("¡Hola Granifresh! 🥤 Quiero consultar sobre los granizados 100% fruta natural y hacer un pedido");
    if (btn) btn.href = "https://wa.me/" + num + "?text=" + msg;

    var drawerWsp = document.getElementById("drawer-whatsapp-btn");
    if (drawerWsp) drawerWsp.href = "https://wa.me/" + num + "?text=" + msg;
  }
  window.actualizarBotonFlotanteWhatsapp = actualizarBotonFlotanteWhatsapp;

  // ==========================================================
  // SECCIÓN "NOSOTROS": REDES SOCIALES & MAPA GOOGLE MAPS CON LOGO
  // ==========================================================
  var publicNosotrosMap = null;
  var publicNosotrosMarker = null;

  function crearPublicLogoPinIcon() {
    return L.divIcon({
      className: 'custom-map-pin-badge',
      html: '<div class="map-brand-pin-marker">' +
        '<div class="pin-radar-ripple"></div>' +
        '<div class="pin-logo-bubble">' +
        '<img src="/img/granifresh-logo.jpg" alt="Granifresh Logo" />' +
        '</div>' +
        '<div class="pin-pointer-tip"></div>' +
        '<div class="pin-name-tag">GRANIFRESH</div>' +
        '</div>',
      iconSize: [64, 82],
      iconAnchor: [32, 68],
      popupAnchor: [0, -68]
    });
  }

  function renderizarSeccionNosotros(config) {
    config = config || {};

    // 1. Redes Sociales
    var igBtn = $("#btn-social-instagram");
    var igUser = $("#nosotros-instagram-user");
    var drawerIg = document.getElementById("drawer-instagram-link");
    if (igBtn || drawerIg) {
      var igUrl = config.instagramUrl || "https://instagram.com/granifresh";
      if (igBtn) igBtn.href = igUrl;
      if (drawerIg) drawerIg.href = igUrl;
      var cleanIg = igUrl.replace(/\/$/, "").split("/").pop();
      if (igUser) igUser.textContent = cleanIg ? "@" + cleanIg : "@granifresh";
    }

    var fbBtn = $("#btn-social-facebook");
    var fbUser = $("#nosotros-facebook-user");
    var drawerFb = document.getElementById("drawer-facebook-link");
    if (fbBtn || drawerFb) {
      var fbUrl = config.facebookUrl || "https://facebook.com/granifresh";
      if (fbBtn) fbBtn.href = fbUrl;
      if (drawerFb) drawerFb.href = fbUrl;
      if (fbUser) fbUser.textContent = config.nombreNegocio || "Granifresh Oficial";
    }

    var wspBtn = $("#btn-social-whatsapp");
    var wspUser = $("#nosotros-whatsapp-user");
    if (wspBtn) {
      var wspNum = config.whatsappPedidos || "573013557467";
      var rawNum = String(wspNum).replace(/\D/g, "");
      if (rawNum.length === 10) rawNum = "57" + rawNum;
      wspBtn.href = "https://wa.me/" + rawNum + "?text=" + encodeURIComponent("¡Hola Granifresh! 🥤 Quisiera información sobre la sede y hacer un pedido.");
      if (wspUser) wspUser.textContent = config.telefonoContacto || ("+" + rawNum);
    }

    // 2. Historia & Esencia
    var historiaEl = $("#nosotros-historia-txt");
    if (historiaEl && config.historiaNosotros) {
      historiaEl.textContent = config.historiaNosotros;
    }

    // 3. Dirección y Horario
    var dirTitulo = $("#nosotros-direccion-titulo");
    if (dirTitulo && config.direccionSede) {
      dirTitulo.textContent = config.direccionSede;
    }
    var dirPickupEl = $("#chk-pickup-direccion-desc");
    if (dirPickupEl && config.direccionSede) {
      dirPickupEl.textContent = "Recoge inmediatamente sin costo en " + config.direccionSede + ".";
    }
    var horarioSub = $("#nosotros-horario-sub");
    if (horarioSub && config.horarioAtencion) {
      horarioSub.innerHTML = "🕒 Horario: " + config.horarioAtencion + " &nbsp;·&nbsp; Cobertura en toda la ciudad";
    }

    // 4. Coordenadas y Mapa
    var lat = config.latitud !== undefined && config.latitud !== null ? Number(config.latitud) : 10.4075;
    var lng = config.longitud !== undefined && config.longitud !== null ? Number(config.longitud) : -75.5255;

    var gmapsLink = $("#nosotros-gmaps-link");
    if (gmapsLink) {
      gmapsLink.href = "https://www.google.com/maps/search/?api=1&query=" + lat + "," + lng;
    }

    var mapEl = $("#mapa-publico-nosotros");
    if (!mapEl || typeof L === "undefined") return;

    if (!publicNosotrosMap) {
      publicNosotrosMap = L.map("mapa-publico-nosotros", {
        center: [lat, lng],
        zoom: 16,
        scrollWheelZoom: false
      });

      L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        maxZoom: 20,
        attribution: "Leaflet | &copy; Google Maps"
      }).addTo(publicNosotrosMap);

      publicNosotrosMarker = L.marker([lat, lng], {
        icon: crearPublicLogoPinIcon()
      }).addTo(publicNosotrosMap);

      var nombreNegocioFinal = (config && config.nombreNegocio && !config.nombreNegocio.toUpperCase().includes("FROST"))
        ? config.nombreNegocio
        : "GRANIFRESH";

      publicNosotrosMarker.bindPopup(
        '<div style="text-align:center; font-family:Outfit,sans-serif; padding:4px;">' +
        '<b style="color:#00B4D8; font-size:1.05rem;">🍃 ' + nombreNegocioFinal + '</b><br>' +
        '<span style="font-size:0.85rem; color:#444;">' + (config.direccionSede || "Cra. 50 #31b, Olaya Herrera") + '</span><br>' +
        '<small style="color:#10B981; font-weight:700;">100% Fruta Natural Cosechada</small>' +
        '</div>'
      ).openPopup();
    } else {
      publicNosotrosMarker.setLatLng([lat, lng]);
      publicNosotrosMap.setView([lat, lng], 16);
      var nombreNegocioFinal = (config && config.nombreNegocio && !config.nombreNegocio.toUpperCase().includes("FROST"))
        ? config.nombreNegocio
        : "GRANIFRESH";
      publicNosotrosMarker.setPopupContent(
        '<div style="text-align:center; font-family:Outfit,sans-serif; padding:4px;">' +
        '<b style="color:#00B4D8; font-size:1.05rem;">🍃 ' + nombreNegocioFinal + '</b><br>' +
        '<span style="font-size:0.85rem; color:#444;">' + (config.direccionSede || "Cra. 50 #31b, Olaya Herrera") + '</span><br>' +
        '<small style="color:#10B981; font-weight:700;">100% Fruta Natural Cosechada</small>' +
        '</div>'
      );
    }

    setTimeout(function () {
      if (publicNosotrosMap) publicNosotrosMap.invalidateSize();
    }, 400);
  }
  window.renderizarSeccionNosotros = renderizarSeccionNosotros;

  function info(c) {
    var y = P[+c.dataset.i];
    var s = +c.dataset.s;
    return {
      id: y.id,
      nombreBase: y.n,
      n: y.n + " · " + y.sizes[s],
      tamano: y.sizes[s],
      p: y.priceList[s],
      img: y.img,
      e: y.e,
      qty: 1
    };
  }

  // Renderizar botón de acción de tarjeta (+ Añadir o [-] [qty] [+])
  function renderCardAction(prodIndex, sizeIndex) {
    var prod = P[prodIndex];
    if (!prod) return '<button type="button" class="add">+ Añadir</button>';
    var sIdx = sizeIndex !== undefined ? sizeIndex : 0;
    var size = (prod.sizes && prod.sizes[sIdx]) || "12oz";
    var inCart = cart.find(function (it) {
      return !it.esPremio && it.id === prod.id && it.tamano === size;
    });
    if (inCart && inCart.qty > 0) {
      return '<div class="card-qty-ctrl">' +
        '<button type="button" class="btn-card-qty-minus" onclick="modificarCantidadPorCard(' + prodIndex + ', -1)" aria-label="Disminuir cantidad">−</button>' +
        '<span class="card-qty-num">' + inCart.qty + '</span>' +
        '<button type="button" class="btn-card-qty-plus" onclick="modificarCantidadPorCard(' + prodIndex + ', 1)" aria-label="Aumentar cantidad">+</button>' +
        '</div>';
    }
    return '<button type="button" class="add" onclick="modificarCantidadPorCard(' + prodIndex + ', 1)">+ Añadir</button>';
  }
  window.renderCardAction = renderCardAction;

  // Modificar cantidad directamente desde la tarjeta del catálogo
  window.modificarCantidadPorCard = function (prodIndex, delta) {
    var prod = P[prodIndex];
    if (!prod) return;
    var cardEl = document.querySelector('.card[data-i="' + prodIndex + '"]');
    var sIdx = cardEl ? (+cardEl.dataset.s || 0) : 0;
    var tamano = (prod.sizes && prod.sizes[sIdx]) || "12oz";
    var precio = (prod.priceList && prod.priceList[sIdx]) || prod.p;

    var idx = cart.findIndex(function (it) {
      return !it.esPremio && it.id === prod.id && it.tamano === tamano;
    });

    if (idx !== -1) {
      cart[idx].qty = (cart[idx].qty || 1) + delta;
      if (cart[idx].qty <= 0) {
        cart.splice(idx, 1);
        if (window.showToast) window.showToast("Quitaste " + prod.n + " (" + tamano + ") del carrito", "info");
      } else if (delta > 0) {
        if (window.showToast) window.showToast("¡Agregaste otro " + prod.n + "! 🥤 (" + cart[idx].qty + " en carrito)", "success");
      }
    } else if (delta > 0) {
      cart.push({
        id: prod.id,
        nombreBase: prod.n,
        n: prod.n + " · " + tamano,
        tamano: tamano,
        p: precio,
        img: prod.img,
        e: prod.e,
        qty: 1
      });
      if (window.showToast) window.showToast("¡" + prod.n + " (" + tamano + ") añadido al carrito! 🥤", "success");
    }

    upd();
  };

  // Carga y procesamiento del catálogo desde Spring Boot con fallback
  function procesarDatosCatalogo(data) {
    if (!data) return;
    rawCatalog = data;
    var items = data.granizados || [];

    // Filtrar y omitir combos y productos inactivos (cero alcohol en la tienda)
    var reg = items.filter(function (g) {
      return g.tipo !== "COMBO" && g.activo !== false;
    });

    // Mapear productos a P directamente desde la base de datos
    P = reg.map(function (g) {
      var precios = g.preciosPorTamano && Object.keys(g.preciosPorTamano).length > 0
        ? g.preciosPorTamano
        : { "12oz": g.precioBase, "16oz": g.precioBase + 3500, "24oz": g.precioBase + 7000 };
      var sizes = Object.keys(precios);
      var priceList = Object.values(precios);
      var fruitCat = getFruitCategory(g.nombre, g.categoriaSlug);

      return {
        id: g.id,
        n: g.nombre,
        d: g.descripcion,
        p: priceList[0] || g.precioBase,
        a: "100% NATURAL",
        t: (g.insignia && g.insignia.trim()) ? g.insignia.trim() : "",
        c: g.coloresGradiente && g.coloresGradiente.length >= 2
          ? g.coloresGradiente
          : (fruitCat === "berries" ? ["#FF1E56", "#8A1C58"] : (fruitCat === "citrus" ? ["#10B981", "#34D399"] : ["#FFB703", "#FB8500"])),
        e: getFlavorEmoji(g.nombre, g.tipo, g.categoriaSlug),
        k: fruitCat,
        img: g.imagenUrl || "",
        ajusteImagen: g.ajusteImagen || null,
        sizes: sizes,
        priceList: priceList
      };
    });

    renderCatalog();

    // Configuración de negocio (portada hero, colores, marquesina, WhatsApp y costo de envío)
    if (data.configuracion) {
      try {
        actualizarHeroCard(data.configuracion);
      } catch (e) { }
      try {
        aplicarColoresGranizadoHero(
          data.configuracion.colorGranizado1,
          data.configuracion.colorGranizado2,
          data.configuracion.colorGranizado1Izq,
          data.configuracion.colorGranizado2Izq,
          data.configuracion.colorGranizado1Der,
          data.configuracion.colorGranizado2Der
        );
      } catch (e) { }
      try {
        if (data.configuracion.costoEnvioBase) {
          checkoutState.costoEnvio = data.configuracion.costoEnvioBase;
          var badgeEnv = $("#chk-delivery-cost-badge");
          if (badgeEnv) badgeEnv.textContent = fmt(data.configuracion.costoEnvioBase) + " COP";
          if (window.actualizarValoresTotales) actualizarValoresTotales();
        }
      } catch (e) { }
      try {
        if (data.configuracion.mensajeAlertaSuperior) {
          updateMarquee(data.configuracion.mensajeAlertaSuperior);
        }
      } catch (e) { }
      try {
        if (data.configuracion.whatsappPedidos) {
          actualizarBotonFlotanteWhatsapp(data.configuracion.whatsappPedidos);
        }
      } catch (e) { }
      try {
        renderizarSeccionNosotros(data.configuracion);
      } catch (e) { }
    }

    // Servicios y Eventos sincronizados en la misma carga para 0ms de espera
    try {
      if (data.servicios && Array.isArray(data.servicios) && data.servicios.length > 0) {
        listaServiciosPublicos = data.servicios;
        try { localStorage.setItem("granifresh_cache_servicios", JSON.stringify(data.servicios)); } catch (e) { }
        if (typeof renderizarServiciosPublicos === "function") {
          renderizarServiciosPublicos(listaServiciosPublicos);
        }
      }
    } catch (e) { console.warn("Aviso procesando servicios:", e); }

    // Teasers y Premios GraniPoints listos de inmediato
    try {
      if (typeof renderizarTeaserPremiosAuth === "function") {
        renderizarTeaserPremiosAuth();
      }
      if (typeof renderizarCatalogoPremiosModal === "function") {
        renderizarCatalogoPremiosModal();
      }
    } catch (e) { }
  }

  function guardarCacheCatalogoSeguro(data) {
    if (!data) return;
    try {
      var copia = {
        granizados: (data.granizados || []).map(function (g) {
          return {
            id: g.id,
            nombre: g.nombre,
            descripcion: g.descripcion,
            categoriaSlug: g.categoriaSlug,
            tipo: g.tipo,
            precioBase: g.precioBase,
            preciosPorTamano: g.preciosPorTamano,
            insignia: g.insignia,
            coloresGradiente: g.coloresGradiente,
            activo: g.activo,
            ajusteImagen: g.ajusteImagen,
            esPremio: g.esPremio,
            puntosCanje: g.puntosCanje,
            imagenUrl: (g.imagenUrl && g.imagenUrl.length < 50000) ? g.imagenUrl : ""
          };
        }),
        categorias: data.categorias || [],
        configuracion: data.configuracion || {},
        servicios: (data.servicios || []).map(function (s) {
          return {
            id: s.id,
            nombre: s.nombre,
            descripcion: s.descripcion,
            precioTexto: s.precioTexto,
            caracteristicas: s.caracteristicas,
            ajusteImagen: s.ajusteImagen,
            activo: s.activo,
            imagenUrl: (s.imagenUrl && s.imagenUrl.length < 50000) ? s.imagenUrl : ""
          };
        })
      };
      localStorage.setItem("granifresh_cache_catalogo", JSON.stringify(copia));
    } catch (e) {
      console.warn("Aviso al guardar caché segura:", e);
    }
  }

  // Generadores dinámicos de Siluetas (Skeleton Loaders con animación shimmer)
  function generarSkeletonsGranizadosHtml(cantidad) {
    var n = cantidad || 3;
    var html = "";
    for (var i = 0; i < n; i++) {
      html += (
        '<article class="skeleton-card" aria-hidden="true">' +
          '<div class="skeleton-art skeleton-shimmer"></div>' +
          '<div class="skeleton-cb">' +
            '<div class="skeleton-line skeleton-title skeleton-shimmer"></div>' +
            '<div class="skeleton-line skeleton-desc-1 skeleton-shimmer"></div>' +
            '<div class="skeleton-line skeleton-desc-2 skeleton-shimmer"></div>' +
            '<div class="skeleton-sizes">' +
              '<div class="skeleton-size-pill skeleton-shimmer"></div>' +
              '<div class="skeleton-size-pill skeleton-shimmer"></div>' +
              '<div class="skeleton-size-pill skeleton-shimmer"></div>' +
            '</div>' +
            '<div class="skeleton-footer">' +
              '<div class="skeleton-price skeleton-shimmer"></div>' +
              '<div class="skeleton-btn skeleton-shimmer"></div>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }
    return html;
  }

  function generarSkeletonsServiciosHtml(cantidad) {
    var n = cantidad || 2;
    var html = "";
    for (var i = 0; i < n; i++) {
      html += (
        '<div class="skeleton-servicio-card" aria-hidden="true">' +
          '<div class="skeleton-servicio-img skeleton-shimmer"></div>' +
          '<div class="skeleton-servicio-body">' +
            '<div class="skeleton-line skeleton-title skeleton-shimmer" style="height:24px; width:75%;"></div>' +
            '<div class="skeleton-line skeleton-desc-1 skeleton-shimmer" style="margin-top:4px;"></div>' +
            '<div class="skeleton-line skeleton-desc-2 skeleton-shimmer"></div>' +
            '<div style="display:flex; flex-direction:column; gap:8px; margin: 16px 0;">' +
              '<div class="skeleton-servicio-feat skeleton-shimmer"></div>' +
              '<div class="skeleton-servicio-feat skeleton-shimmer" style="width:70%;"></div>' +
              '<div class="skeleton-servicio-feat skeleton-shimmer" style="width:85%;"></div>' +
            '</div>' +
            '<div class="skeleton-btn skeleton-shimmer" style="width:100%; height:46px; border-radius:12px; margin-top:auto;"></div>' +
          '</div>' +
        '</div>'
      );
    }
    return html;
  }

  // Carga y sincronización ultra-rápida del catálogo desde Spring Boot (Sin Caché Obsoleta ni vasos predeterminados)
  async function cargarCatalogo(forzarRemoto) {
    try {
      var cached = localStorage.getItem("granifresh_cache_catalogo");
      if (cached && (!P || P.length === 0) && !forzarRemoto) {
        var parsed = JSON.parse(cached);
        if (parsed && Array.isArray(parsed.granizados) && parsed.granizados.length > 0) {
          // Solo usar caché previa si los productos tienen imagen real disponible (para no parpadear vasos predeterminados)
          var tieneFotos = parsed.granizados.every(function (g) {
            return g.imagenUrl && g.imagenUrl.trim() !== "";
          });
          if (tieneFotos) {
            procesarDatosCatalogo(parsed);
          }
        }
      }
    } catch (e) { }

    try {
      var res = await fetch("/api/public/catalogo?_t=" + Date.now(), {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache", "Pragma": "no-cache" }
      });
      if (!res.ok) throw new Error("Error HTTP " + res.status);
      var data = await res.json();
      catalogoCargadoRemoto = true;
      guardarCacheCatalogoSeguro(data);
      procesarDatosCatalogo(data);
    } catch (err) {
      catalogoCargadoRemoto = true;
      console.warn("Aviso al consultar catálogo remoto:", err);
      renderCatalog();
    }
  }

  // Puente de sincronización instantánea (0ms) con el Panel de Administración
  window.actualizarEstadoProductoPublico = function (id, activo, productoCompleto) {
    if (window.AdminState && Array.isArray(window.AdminState.granizados) && typeof window.sincronizarProductosDesdeAdmin === 'function') {
      window.sincronizarProductosDesdeAdmin(window.AdminState.granizados, window.AdminState.categorias);
      return;
    }
    if (!rawCatalog) rawCatalog = {};
    if (!Array.isArray(rawCatalog.granizados)) rawCatalog.granizados = [];

    var idx = rawCatalog.granizados.findIndex(function (g) { return g.id === id; });
    if (idx >= 0) {
      rawCatalog.granizados[idx].activo = activo;
    } else if (productoCompleto) {
      rawCatalog.granizados.push(Object.assign({}, productoCompleto, { activo: activo }));
    }
    catalogoCargadoRemoto = true;
    localStorage.removeItem("granifresh_cache_catalogo");
    procesarDatosCatalogo(rawCatalog);
  };

  window.sincronizarProductosDesdeAdmin = function (granizados, categorias) {
    if (!rawCatalog) rawCatalog = {};
    if (Array.isArray(granizados)) rawCatalog.granizados = granizados.slice();
    if (Array.isArray(categorias)) rawCatalog.categorias = categorias.slice();
    catalogoCargadoRemoto = true;
    localStorage.removeItem("granifresh_cache_catalogo");
    procesarDatosCatalogo(rawCatalog);
  };

  window.sincronizarServiciosDesdeAdmin = function (servicios) {
    if (!Array.isArray(servicios)) return;
    listaServiciosPublicos = servicios.filter(function (s) { return s.activo !== false; });
    renderizarServiciosPublicos(listaServiciosPublicos);
  };

  function renderCatalog() {
    var host = document.getElementById("catalog-sections-container") || document.getElementById("grid");
    if (!host) return;

    if (!P || P.length === 0) {
      var catPrevia = (rawCatalog && Array.isArray(rawCatalog.categorias) && rawCatalog.categorias.length > 0)
        ? (rawCatalog.categorias[0].nombre || rawCatalog.categorias[0].slug || "Granizados")
        : "Granizados";
      if (!catalogoCargadoRemoto) {
        // Durante la carga inicial: mantener siempre las siluetas shimmer
        if (!host.querySelector(".skeleton-card")) {
          host.innerHTML = (
            '<div class="store-catalog-section" id="sec-granizados">' +
              '<div class="store-section-divider">' +
                '<span class="store-divider-line"></span>' +
                '<h3 class="store-section-title">' + catPrevia + '</h3>' +
                '<span class="store-divider-line"></span>' +
              '</div>' +
              '<div class="carousel-wrapper">' +
                '<div class="grid carousel-track" id="grid">' +
                  generarSkeletonsGranizadosHtml(3) +
                '</div>' +
                '<div class="carousel-bottom-nav">' +
                  '<button type="button" class="carousel-bottom-btn" onclick="scrollCatalog(\'grid\', -1)" aria-label="Anterior">❮</button>' +
                  '<button type="button" class="carousel-bottom-btn" onclick="scrollCatalog(\'grid\', 1)" aria-label="Siguiente">❯</button>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }
      } else {
        // La API ya respondió y no hay productos disponibles (todos están pausados de la venta)
        host.innerHTML = (
          '<div class="store-catalog-section" id="sec-granizados">' +
            '<div class="store-section-divider">' +
              '<span class="store-divider-line"></span>' +
              '<h3 class="store-section-title">' + catPrevia + '</h3>' +
              '<span class="store-divider-line"></span>' +
            '</div>' +
            '<div style="text-align:center; padding: 48px 16px; color: var(--mut, #A0AEC0); width:100%;">' +
              '<span style="font-size: 2.4rem; display: block; margin-bottom: 8px;">❄️</span>' +
              '<h4 style="color: #FFF; margin-bottom: 6px; font-size:1.1rem; font-weight:700;">No hay granizados a la venta en este momento</h4>' +
              '<p style="font-size: 0.88rem; margin: 0; color: #94A3B8;">Estamos seleccionando la mejor fruta fresca. ¡Vuelve a consultar muy pronto!</p>' +
            '</div>' +
          '</div>'
        );
      }
      return;
    }

    // 1. Obtener lista ordenada de categorías disponibles
    var catsDefinidas = [];
    if (rawCatalog && Array.isArray(rawCatalog.categorias) && rawCatalog.categorias.length > 0) {
      catsDefinidas = rawCatalog.categorias.map(function (c) {
        return {
          slug: (typeof c === "string" ? c : (c.slug || c.nombre || "")).toLowerCase().trim(),
          nombre: typeof c === "string" ? c : (c.nombre || c.slug || "")
        };
      }).filter(function (c) { return c.slug; });
    }

    var seccionesParaRender = [];

    // Si la tienda tiene 1 categoría general o ninguna categoría múltiple creada,
    // TODOS los productos se presentan juntos en la vitrina principal unificada para que ninguno falte.
    if (catsDefinidas.length <= 1) {
      var catActual = catsDefinidas.length === 1 ? catsDefinidas[0] : null;
      var tituloSeccion = catActual && catActual.nombre ? catActual.nombre : "Granizados";
      seccionesParaRender.push({
        slug: (catActual ? catActual.slug : "granizados"),
        nombre: tituloSeccion,
        productos: P
      });
    } else {
      // Agrupar productos de P por categoría configurada
      var mapProdsPorCat = {};
      P.forEach(function (prod, i) {
        prod.globalIndex = i;
        var catSlug = (prod.k || "granizados").toLowerCase().trim();
        if (!mapProdsPorCat[catSlug]) mapProdsPorCat[catSlug] = [];
        mapProdsPorCat[catSlug].push(prod);
      });

      var slugsAgregados = {};
      catsDefinidas.forEach(function (cat) {
        if (slugsAgregados[cat.slug]) return;
        slugsAgregados[cat.slug] = true;
        var prods = mapProdsPorCat[cat.slug] || [];
        seccionesParaRender.push({
          slug: cat.slug,
          nombre: cat.nombre || cat.slug,
          productos: prods
        });
      });

      // Asegurar que si hay productos cuya categoría no coincide con catsDefinidas, no se queden perdidos
      var sobrantes = [];
      Object.keys(mapProdsPorCat).forEach(function (slug) {
        if (!slugsAgregados[slug]) {
          sobrantes = sobrantes.concat(mapProdsPorCat[slug]);
        }
      });
      if (sobrantes.length > 0) {
        if (seccionesParaRender.length > 0) {
          seccionesParaRender[0].productos = seccionesParaRender[0].productos.concat(sobrantes);
        } else {
          seccionesParaRender.push({
            slug: "granizados",
            nombre: "Granizados",
            productos: sobrantes
          });
        }
      }
    }

    function renderCardHtml(x) {
      var i = x.globalIndex !== undefined ? x.globalIndex : P.indexOf(x);
      return (
        '<article class="card" data-k="' + x.k + '" data-n="' + x.n.toLowerCase() + '" data-i="' + i + '" data-s="0">' +
        '<div class="art" style="--a:' + x.c[0] + ';--b:' + x.c[1] + '">' +
        (x.t ? '<span class="bd r">' + x.t + '</span>' : '') +
        vis(x) +
        "</div>" +
        '<div class="cb">' +
        "<h3>" + x.n + "</h3>" +
        "<p>" + x.d + "</p>" +
        '<div class="sz">' +
        x.sizes.map(function (s, j) {
          return '<button data-s="' + j + '" class="' + (j === 0 ? "on" : "") + '">' + s + "</button>";
        }).join("") +
        "</div>" +
        '<div class="ft" id="card-ft-' + i + '">' +
        '<div class="pr"><small>PRECIO</small><span>' + fmt(x.priceList[0]) + "</span></div>" +
        '<div class="card-action-box" id="card-act-' + i + '">' +
        renderCardAction(i, 0) +
        '</div>' +
        "</div>" +
        "</div>" +
        "</article>"
      );
    }

    // Renderizar secciones con divisor estilo Imagen 2 (— nombre de sección —)
    var htmlFinal = "";
    var tracksCreados = 0;
    seccionesParaRender.forEach(function (sec) {
      var prods = sec.productos || [];
      if (prods.length === 0) return; // Omitir secciones vacías en la vitrina

      var trackId = (tracksCreados === 0) ? "grid" : ("grid-" + sec.slug);
      tracksCreados++;
      var cardsHtml = prods.map(renderCardHtml).join("");

      htmlFinal += (
        '<div class="store-catalog-section" id="sec-' + sec.slug + '" data-cat="' + sec.slug + '">' +
          '<div class="store-section-divider">' +
            '<span class="store-divider-line"></span>' +
            '<h3 class="store-section-title">' + sec.nombre + '</h3>' +
            '<span class="store-divider-line"></span>' +
          '</div>' +
          '<div class="carousel-wrapper">' +
            '<div class="grid carousel-track" id="' + trackId + '" data-cat="' + sec.slug + '">' +
              cardsHtml +
            '</div>' +
            '<div class="carousel-bottom-nav">' +
              '<button type="button" class="carousel-bottom-btn" onclick="scrollCatalog(\'' + trackId + '\', -1)" aria-label="Anterior">❮</button>' +
              '<button type="button" class="carousel-bottom-btn" onclick="scrollCatalog(\'' + trackId + '\', 1)" aria-label="Siguiente">❯</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    });

    host.innerHTML = htmlFinal || '<div style="grid-column: 1 / -1; width:100%; text-align: center; padding: 48px 16px; color: var(--mut);"><span style="font-size: 2.2rem; display: block; margin-bottom: 8px;">🥤</span><h4 style="color: #fff; margin-bottom: 6px;">Catálogo de productos</h4><p style="font-size: 0.9rem; margin: 0;">No hay productos disponibles por ahora.</p></div>';

    filt();
    initCatalogMouseDrag();
  }

  // 5. Desplazamiento y Drag estilo Carrusel
  window.scrollCatalog = function (containerId, direction) {
    var container = document.getElementById(containerId);
    if (container) {
      var card = container.querySelector(".card") || container.querySelector(".servicio-card");
      var step = card ? (card.offsetWidth + 24) : 320;
      container.scrollBy({ left: direction * step, behavior: "smooth" });
    }
  };

  function initCatalogMouseDrag() {
    var tracks = document.querySelectorAll(".carousel-track");
    tracks.forEach(function (grid) {
      if (!grid || grid.dataset.mouseDragBound === "true") return;
      grid.dataset.mouseDragBound = "true";

      var isDown = false;
      var startX = 0;
      var scrollStart = 0;

      grid.addEventListener("mousedown", function (e) {
        if (e.button !== 0) return;
        if (e.target.closest("button, a, input, select, textarea")) return;
        isDown = true;
        startX = e.pageX - grid.offsetLeft;
        scrollStart = grid.scrollLeft;
        grid.style.userSelect = "none";
        grid.style.scrollBehavior = "auto";
        grid.style.scrollSnapType = "none";
        grid.classList.add("is-dragging");
      });

      window.addEventListener("mousemove", function (e) {
        if (!isDown) return;
        var x = e.pageX - grid.offsetLeft;
        grid.scrollLeft = scrollStart - (x - startX);
      });

      var endDrag = function () {
        if (!isDown) return;
        isDown = false;
        grid.style.userSelect = "";
        grid.style.scrollBehavior = "";
        grid.style.scrollSnapType = "";
        grid.classList.remove("is-dragging");
      };

      window.addEventListener("mouseup", endDrag);
      window.addEventListener("mouseleave", endDrag);
    });
  }

  // 6. Sistema de Notificaciones Toast
  window.showToast = function (message, type) {
    var container = document.getElementById("toast-container");
    if (!container) return;
    var toast = document.createElement("div");
    var typeClass = type === "error" ? "toast-error" : (type === "success" ? "toast-success" : "");
    var icon = type === "error" ? "⚠️" : (type === "success" ? "🥭" : "🍃");
    toast.className = "toast-msg " + typeClass;
    toast.innerHTML = '<span style="font-size:18px;">' + icon + '</span>' +
      '<span style="flex:1; line-height:1.35;">' + message + '</span>' +
      '<button type="button" style="background:none; border:none; color:var(--mut, #888); font-size:16px; cursor:pointer; padding:0 4px; line-height:1;" onclick="this.parentElement.remove()">✕</button>';
    container.appendChild(toast);
    setTimeout(function () {
      toast.classList.add("hide");
      setTimeout(function () { if (toast.parentNode) toast.remove(); }, 320);
    }, 2800);
  };
  window.mostrarNotificacionFlash = window.showToast;

  // 7. Carrito y eventos de añadir
  function upd() {
    var count = cart.reduce(function (a, b) { return a + (b.qty || 1); }, 0);
    var t = cart.reduce(function (a, b) { return a + (b.p * (b.qty || 1)); }, 0);
    var cn = $("#cn");
    if (cn) cn.textContent = count;

    var fbar = $("#fbar");
    if (fbar) {
      fbar.classList.toggle("on", count > 0);
      var fbarCount = $("#fbar-count");
      var fbarTotal = $("#fbar-total");
      if (fbarCount && fbarTotal) {
        fbarCount.textContent = count + " granizado" + (count > 1 ? "s" : "");
        fbarTotal.textContent = fmt(t);
      } else {
        fbar.textContent = count + " granizado" + (count > 1 ? "s" : "") + " • " + fmt(t) + "   Ver Carrito ➜";
      }
    }

    $("#pl").innerHTML = cart.map(function (x, i) {
      var qty = x.qty || 1;
      var esPremio = x.esPremio === true;
      var itemPrice = (x.p !== undefined ? x.p : (x.precio || 0));
      var precioHtml = esPremio
        ? '<span style="color:#10B981; font-weight:800;">GRATIS</span> <small style="background:rgba(255,183,3,0.18); color:#FFB703; padding:2px 6px; border-radius:4px; font-weight:800; font-size:0.7rem; border:1px solid rgba(255,183,3,0.35);">🎁 PREMIO</small>'
        : fmt(itemPrice * qty);
      var nombreItem = x.n || x.nombre || "Granizado";
      return '<li><span>' + escapeHtmlText(nombreItem) + ' <small style="color:var(--cy); font-weight:800;">x' + qty + '</small></span><span>' + precioHtml + ' <button data-x="' + i + '" class="panel-del-btn" aria-label="Quitar del carrito" title="Quitar granizado">✕ Quitar</button></span></li>';
    }).join("");
    $("#pt").textContent = "Total: " + fmt(t);
    if (!cart.length) $("#panel").classList.remove("on");

    try {
      localStorage.setItem("frost_cart", JSON.stringify(cart));
    } catch (e) { }

    // Sincronizar controles en tarjetas del catálogo (todas las secciones)
    $$(".carousel-track .card").forEach(function (cardEl) {
      var pIdx = +cardEl.dataset.i;
      var sIdx = +cardEl.dataset.s || 0;
      var actBox = cardEl.querySelector(".card-action-box");
      if (actBox) {
        actBox.innerHTML = renderCardAction(pIdx, sIdx);
      }
    });

    window.actualizarCarrito = upd;
    window.abrirCarrito = function () { abrirCheckout(1); };

    var modalChk = $("#modal-checkout");
    if (modalChk && modalChk.classList.contains("active")) {
      renderCheckoutItems();
      if (typeof actualizarValoresTotales === "function") {
        actualizarValoresTotales();
      }
    }
  }

  function loadSavedCart() {
    try {
      var saved = localStorage.getItem("frost_cart");
      if (saved) {
        var parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          cart = parsed.map(function (it) {
            if (it.esPremio === true) {
              it.qty = 1;
              it.cantidad = 1;
              it.p = 0;
              it.precio = 0;
            } else {
              it.qty = it.qty && it.qty > 0 ? it.qty : 1;
            }
            return it;
          });
        } else {
          cart = [];
        }
        upd();
      }
    } catch (e) {
      cart = [];
    }
  }

  function tog() {
    abrirCheckout(1);
  }

  var fbarBtn = $("#fbar");
  if (fbarBtn) fbarBtn.onclick = tog;
  var cartbBtn = $("#cartb");
  if (cartbBtn) cartbBtn.onclick = tog;

  document.addEventListener("click", function (e) {
    var c = e.target.closest(".card");
    if (c && e.target.closest(".sz button")) {
      var sIdx = +e.target.dataset.s;
      c.dataset.s = sIdx;
      [].forEach.call(c.querySelectorAll(".sz button"), function (b) {
        b.classList.toggle("on", b === e.target);
      });
      c.querySelector(".pr span").textContent = fmt(info(c).p);
      var actBox = c.querySelector(".card-action-box");
      if (actBox) {
        actBox.innerHTML = renderCardAction(+c.dataset.i, sIdx);
      }
    }
    if (e.target.dataset.x !== undefined) {
      var removed = cart.splice(+e.target.dataset.x, 1);
      upd();
      if (removed && removed[0]) {
        window.showToast("Granizado retirado del carrito", "info");
      }
    }
    if (e.target.dataset.go) {
      mode(e.target.dataset.go);
    }
  });

  // 8. Filtros y Búsqueda de Productos Multi-sección (Si están activos)
  function filt() {
    var fltOn = $("#flt .on");
    var f = (fltOn && fltOn.dataset.f) || "all";
    var inputQ = $("#q");
    var q = inputQ ? inputQ.value.toLowerCase().trim() : "";
    var matchCount = 0;

    $$(".carousel-track .card").forEach(function (c) {
      var matchFilt = (f === "all" || c.dataset.k === f);
      var matchSearch = (q === "" || c.dataset.n.indexOf(q) > -1);
      var visible = matchFilt && matchSearch;
      c.style.display = visible ? "" : "none";
      if (visible) matchCount++;
    });

    // Ocultar o mostrar secciones completas según si tienen tarjetas visibles
    $$(".store-catalog-section").forEach(function (sec) {
      var secCat = sec.dataset.cat;
      var cards = [].slice.call(sec.querySelectorAll(".card"));
      var anyVisible = cards.some(function (card) {
        return card.style.display !== "none";
      });
      if (f !== "all" && secCat !== f) {
        sec.style.display = "none";
      } else {
        sec.style.display = anyVisible ? "" : "none";
      }
    });

    var host = document.getElementById("catalog-sections-container") || document.getElementById("grid");
    var emptyNotice = $("#catalog-empty-filter-notice");
    if (matchCount === 0 && P && P.length > 0 && (f !== "all" || q !== "")) {
      if (!emptyNotice && host) {
        emptyNotice = document.createElement("div");
        emptyNotice.id = "catalog-empty-filter-notice";
        emptyNotice.className = "grid-empty-notice";
        host.appendChild(emptyNotice);
      }
      if (emptyNotice) {
        var seccionActual = ($("#flt .on") && $("#flt .on").textContent) || "esta sección";
        emptyNotice.innerHTML = '<span style="font-size:2.4rem; display:block; margin-bottom:10px;">✨</span><h4 style="color:#fff; margin-bottom:6px; font-size:1.15rem; font-weight:800;">Próximamente más productos</h4><p style="font-size:0.9rem; color:var(--mut); margin:0;">Estamos preparando deliciosas opciones para ' + seccionActual + '.</p>';
        emptyNotice.style.display = "block";
      }
    } else if (emptyNotice) {
      emptyNotice.style.display = "none";
    }
  }

  function initFilterEvents() {
    var fltBtns = $$("#flt button");
    if (!fltBtns || fltBtns.length === 0) return;
    fltBtns.forEach(function (b) {
      b.onclick = function () {
        $$("#flt button").forEach(function (o) { o.classList.toggle("on", o === b); });
        filt();
        var f = b.dataset.f;
        if (f && f !== "all") {
          var targetSec = document.getElementById("sec-" + f);
          if (targetSec && targetSec.style.display !== "none") {
            targetSec.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      };
    });
  }
  initFilterEvents();

  var inputSearchCatalog = $("#q");
  if (inputSearchCatalog) inputSearchCatalog.oninput = filt;

  // ==========================================================
  // 9. CHECKOUT MULTI-PASO SEGURO CON LÍNEA DE GRANIZADOS
  // ==========================================================
  var checkoutState = {
    pasoActual: 1,
    metodoEntrega: "DOMICILIO",
    metodoPago: "NEQUI",
    costoEnvio: 5000
  };

  // Renderizar la lista de granizados en el Paso 1
  function renderCheckoutItems() {
    var cont = $("#checkout-items-list");
    if (!cont) return;

    var subtotal = cart.reduce(function (a, b) { return a + (b.p * (b.qty || 1)); }, 0);
    var count = cart.reduce(function (a, b) { return a + (b.qty || 1); }, 0);

    var headerCount = $("#chk-header-count");
    if (headerCount) headerCount.textContent = count;
    var step1Count = $("#chk-step1-count-txt");
    if (step1Count) step1Count.textContent = count + " granizado" + (count !== 1 ? "s" : "");
    var step1Subtotal = $("#chk-step1-subtotal");
    if (step1Subtotal) step1Subtotal.textContent = fmt(subtotal);

    if (count === 0) {
      cont.innerHTML =
        '<div class="chk-empty-state">' +
        '<div class="chk-empty-cup-box">' +
        '<svg class="chk-granizado-svg" viewBox="0 0 100 135" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Vaso de granizado vacío">' +
        '<line x1="64" y1="6" x2="48" y2="46" stroke="#00B4D8" stroke-width="7" stroke-linecap="round"/>' +
        '<line x1="62" y1="10" x2="50" y2="42" stroke="#90E0EF" stroke-width="2.5" stroke-linecap="round"/>' +
        '<path d="M22 46 C22 26, 78 26, 78 46 Z" fill="url(#slushEmptyGrad)"/>' +
        '<polygon points="40,30 46,24 52,28 46,34" fill="#FFFFFF" fill-opacity="0.6"/>' +
        '<polygon points="56,32 62,26 68,31 61,36" fill="#FFFFFF" fill-opacity="0.5"/>' +
        '<polygon points="28,38 34,33 40,37 33,42" fill="#FFFFFF" fill-opacity="0.5"/>' +
        '<ellipse cx="50" cy="46" rx="30" ry="7.5" fill="#FFFFFF" fill-opacity="0.25" stroke="#FFFFFF" stroke-width="1.8"/>' +
        '<path d="M20 46 L32 116 Q33 124 42 124 L58 124 Q67 124 68 116 L80 46 Z" fill="url(#cupEmptyGlassGrad)" stroke="#FFFFFF" stroke-width="1.8" stroke-opacity="0.45"/>' +
        '<path d="M23 52 L33 114 Q34 120 42 120 L58 120 Q66 120 67 114 L77 52 Q64 56 50 52 Q36 48 23 52 Z" fill="url(#slushEmptyBodyGrad)"/>' +
        '<circle cx="42" cy="72" r="2" fill="#FFFFFF" fill-opacity="0.75"/>' +
        '<circle cx="58" cy="86" r="2.5" fill="#FFFFFF" fill-opacity="0.75"/>' +
        '<circle cx="48" cy="102" r="1.8" fill="#FFFFFF" fill-opacity="0.65"/>' +
        '<circle cx="38" cy="92" r="1.5" fill="#FFFFFF" fill-opacity="0.55"/>' +
        '<circle cx="63" cy="67" r="1.8" fill="#FFFFFF" fill-opacity="0.65"/>' +
        '<path d="M26 54 L35 112" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-opacity="0.45"/>' +
        '<defs>' +
        '<linearGradient id="slushEmptyGrad" x1="22" y1="26" x2="78" y2="46" gradientUnits="userSpaceOnUse">' +
        '<stop stop-color="#FFB703"/>' +
        '<stop offset="0.5" stop-color="#FB8500"/>' +
        '<stop offset="1" stop-color="#FF1E56"/>' +
        '</linearGradient>' +
        '<linearGradient id="slushEmptyBodyGrad" x1="23" y1="52" x2="77" y2="120" gradientUnits="userSpaceOnUse">' +
        '<stop stop-color="#FFB703"/>' +
        '<stop offset="0.4" stop-color="#FB8500"/>' +
        '<stop offset="0.75" stop-color="#FF1E56"/>' +
        '<stop offset="1" stop-color="#10B981"/>' +
        '</linearGradient>' +
        '<linearGradient id="cupEmptyGlassGrad" x1="20" y1="46" x2="80" y2="124" gradientUnits="userSpaceOnUse">' +
        '<stop stop-color="#FFFFFF" stop-opacity="0.18"/>' +
        '<stop offset="1" stop-color="#FFFFFF" stop-opacity="0.04"/>' +
        '</linearGradient>' +
        '</defs>' +
        '</svg>' +
        '</div>' +
        '<div class="chk-empty-title">Tu carrito está vacío</div>' +
        '<p class="chk-empty-sub">Aún no has añadido granizados 100% fruta natural. ¡Elige tus sabores favoritos recién batidos a -4°C!</p>' +
        '<button type="button" class="cta chk-empty-btn" onclick="cerrarModales()">¡Pedir Granizados Frescos! 🥤</button>' +
        '</div>';
      var nextBtn = $("#btn-chk-next");
      if (nextBtn && checkoutState.pasoActual === 1) nextBtn.disabled = true;
      return;
    }

    var nextBtn = $("#btn-chk-next");
    if (nextBtn) nextBtn.disabled = false;

    var html = "";
    cart.forEach(function (it, idx) {
      var thumb = it.img && it.img.trim() !== ""
        ? '<img src="' + it.img + '" alt="' + escapeHtmlText(it.n || "") + '" onerror="this.parentElement.textContent=\'' + (it.e || '🥤') + '\'">'
        : (it.e || '🥤');

      var esPremio = it.esPremio === true;
      if (esPremio) {
        it.qty = 1;
        it.cantidad = 1;
      }
      var qty = esPremio ? 1 : (it.qty || 1);
      var itemTotal = esPremio ? 0 : (it.p * qty);
      var subPrecioHtml = esPremio
        ? (it.tamano || '12oz') + ' · <b style="color:#10B981;">GRATIS</b> <span style="background:rgba(255,183,3,0.18); color:#FFB703; padding:2px 6px; border-radius:5px; font-weight:800; font-size:0.72rem; border:1px solid rgba(255,183,3,0.35);">⭐ ' + (it.puntosCanjeados || 100) + ' pts</span>'
        : (it.tamano || '12oz Frappé') + ' · <b style="color:var(--li);">' + fmt(itemTotal) + '</b>';

      var qtyControlHtml = esPremio
        ? '<div class="chk-qty-locked" title="Este premio equivale a 1 único granizado" style="display:inline-flex; align-items:center; gap:5px; background:rgba(255,183,3,0.14); border:1px solid rgba(255,183,3,0.4); border-radius:8px; padding:5px 10px; color:#FFB703; font-weight:800; font-size:12px; white-space:nowrap;">🎁 1 Premio</div>'
        : '<div class="chk-qty-selector" style="display:inline-flex; align-items:center; gap:6px; background:rgba(255,255,255,0.06); border:1px solid rgba(52,211,153,0.35); border-radius:8px; padding:3px 6px;">' +
          '<button type="button" class="chk-qty-btn chk-qty-minus" onclick="modificarCantidadCartItem(' + idx + ', -1)" aria-label="Restar una unidad" title="Restar uno" style="width:26px; height:26px; border:none; background:rgba(255,255,255,0.08); border-radius:6px; color:#fff; font-weight:800; cursor:pointer; font-size:15px; display:grid; place-items:center;">−</button>' +
          '<span class="chk-qty-val" style="min-width:20px; text-align:center; font-weight:800; color:#fff; font-size:13.5px;">' + qty + '</span>' +
          '<button type="button" class="chk-qty-btn chk-qty-plus" onclick="modificarCantidadCartItem(' + idx + ', 1)" aria-label="Sumar otra unidad" title="Sumar otro" style="width:26px; height:26px; border:none; background:rgba(255,255,255,0.08); border-radius:6px; color:#fff; font-weight:800; cursor:pointer; font-size:15px; display:grid; place-items:center;">+</button>' +
          '</div>';

      html +=
        '<div class="chk-item-card">' +
        '<div class="chk-item-thumb">' + thumb + '</div>' +
        '<div class="chk-item-info">' +
        '<h4 class="chk-item-name">' + escapeHtmlText(it.n || it.nombre || "Granizado") + '</h4>' +
        '<div class="chk-item-sub">' + subPrecioHtml + '</div>' +
        '</div>' +
        '<div class="chk-item-qty-wrap">' +
        qtyControlHtml +
        '<button type="button" class="chk-del-btn" onclick="quitarItemCart(' + idx + ')" title="Quitar este granizado del pedido" aria-label="Quitar este granizado">' +
        '<svg class="chk-del-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>' +
        '</svg>' +
        '<span>Quitar</span>' +
        '</button>' +
        '</div>' +
        '</div>';
    });

    cont.innerHTML = html;
    actualizarValoresTotales();
  }

  // Modificar cantidad directamente desde el Paso 1 del checkout
  window.modificarCantidadCartItem = function (index, delta) {
    if (index >= 0 && index < cart.length) {
      if (cart[index].esPremio === true) {
        cart[index].qty = 1;
        cart[index].cantidad = 1;
        if (window.showToast) {
          window.showToast("El premio corresponde a 1 único granizado 🎁", "warning");
        }
        return;
      }
      cart[index].qty = (cart[index].qty || 1) + delta;
      if (cart[index].qty <= 0) {
        var removed = cart.splice(index, 1);
        if (removed.length && window.showToast) {
          window.showToast("Quitaste " + removed[0].n + " del carrito", "info");
        }
      }
      upd();
      renderCheckoutItems();
    }
  };

  // Quitar ítem desde el checkout
  window.quitarItemCart = function (index) {
    if (index >= 0 && index < cart.length) {
      var removed = cart.splice(index, 1);
      upd();
      renderCheckoutItems();
      if (typeof window.renderizarCatalogoPremiosModal === "function") {
        window.renderizarCatalogoPremiosModal();
      }
      if (removed.length) {
        if (removed[0].esPremio === true) {
          window.showToast("Quitaste el premio del carrito (tus GraniPoints siguen intactos 🎁)", "info");
        } else {
          window.showToast("Quitaste " + removed[0].n + " del carrito", "info");
        }
      }
    }
  };

  // Cambiar método de entrega (Domicilio Express vs Recogida)
  window.cambiarMetodoEntrega = function (tipo) {
    checkoutState.metodoEntrega = tipo;
    var isDom = tipo === "DOMICILIO";

    var cardDom = $("#label-delivery-express");
    var cardRec = $("#label-delivery-pickup");
    if (cardDom) cardDom.classList.toggle("active", isDom);
    if (cardRec) cardRec.classList.toggle("active", !isDom);

    var dirWrap = $("#wrap-field-direccion");
    if (dirWrap) {
      dirWrap.style.display = isDom ? "block" : "none";
    }
    if (isDom) {
      setTimeout(function () {
        if (window.inicializarMapaCheckout) window.inicializarMapaCheckout();
      }, 150);
    }

    var baseEnvio = (rawCatalog.configuracion && rawCatalog.configuracion.costoEnvioBase) || 5000;
    checkoutState.costoEnvio = isDom ? baseEnvio : 0;

    var badgeStep2 = $("#chk-step2-dest-txt");
    if (badgeStep2) badgeStep2.textContent = isDom ? "Domicilio" : "Recogida en Local";

    var txtEnvio = $("#chk-resumen-envio-txt");
    if (txtEnvio) {
      txtEnvio.innerHTML = isDom
        ? fmt(checkoutState.costoEnvio) + " (Domicilio térmico)"
        : '<span style="color:#34D399; font-weight:800;">¡GRATIS! (Recogida en local)</span>';
    }

    var inputDir = $("#checkout-direccion");
    if (inputDir) {
      if (isDom) {
        if (inputDir.value.indexOf("Recogida") !== -1 || inputDir.value.indexOf("Punto Físico") !== -1 || inputDir.value.indexOf("Calle 45") !== -1) {
          inputDir.value = "";
        }
      } else {
        inputDir.value = "";
      }
    }

    // Método de pago en Efectivo (Solo disponible para Recogida en Local)
    var cardEfectivo = $("#pay-card-efectivo");
    if (cardEfectivo) {
      cardEfectivo.style.display = isDom ? "none" : "";
    }
    // Si era Efectivo y el cliente cambió a Domicilio, reasignar a NEQUI
    if (isDom && checkoutState.metodoPago === "EFECTIVO") {
      cambiarMetodoPago("NEQUI");
    }

    var dirPickupEl = $("#chk-pickup-direccion-desc");
    if (dirPickupEl && rawCatalog.configuracion && rawCatalog.configuracion.direccionSede) {
      dirPickupEl.textContent = "Recoge inmediatamente sin costo en " + rawCatalog.configuracion.direccionSede + ".";
    }

    actualizarValoresTotales();
  };

  // Copiar número de cuenta al portapapeles con feedback
  window.copiarCuenta = function (idElemento, btn) {
    var el = document.getElementById(idElemento);
    if (!el) return;
    var texto = el.textContent.trim();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(function () {
        var oldHtml = btn.innerHTML;
        btn.innerHTML = "✅ ¡Copiado!";
        btn.classList.add("copied");
        if (window.showToast) window.showToast("Copiado al portapapeles: " + texto + " 📋", "info");
        setTimeout(function () {
          btn.innerHTML = oldHtml;
          btn.classList.remove("copied");
        }, 2200);
      }).catch(function () {
        prompt("Copia el número:", texto);
      });
    } else {
      prompt("Copia el número:", texto);
    }
  };

  // Cambiar método de pago
  window.cambiarMetodoPago = function (metodo) {
    checkoutState.metodoPago = metodo;
    $$(".chk-payment-card").forEach(function (card) {
      var input = card.querySelector("input");
      if (input) card.classList.toggle("active", input.value === metodo);
    });

    actualizarValoresTotales();
  };

  // Calcular y refrescar totales
  function actualizarValoresTotales() {
    var subtotal = cart.reduce(function (a, b) { return a + (b.p * (b.qty || 1)); }, 0);
    var count = cart.reduce(function (a, b) { return a + (b.qty || 1); }, 0);
    var tienePremios = cart.some(function (b) { return b.esPremio === true; });
    var puntosPremios = cart.reduce(function (a, b) { return a + (b.esPremio === true ? (b.puntosCanjeados || 100) : 0); }, 0);
    var costoEnvio = checkoutState.metodoEntrega === "DOMICILIO" ? checkoutState.costoEnvio : 0;

    var descPuntos = (window.GraniClubState && window.GraniClubState.descuentoCalculado) || 0;
    var total = Math.max(0, (subtotal - descPuntos) + costoEnvio);
    var esGratisPuntos = (total === 0 && (descPuntos > 0 || tienePremios));

    var elSub = $("#checkout-subtotal-val");
    if (elSub) elSub.textContent = fmt(subtotal);
    var elStep1Sub = $("#chk-step1-subtotal");
    if (elStep1Sub) elStep1Sub.textContent = fmt(subtotal);

    var elDescRow = $("#chk-row-descuento-puntos");
    var elDescVal = $("#checkout-descuento-puntos-val");
    if (elDescRow && elDescVal) {
      if (descPuntos > 0) {
        elDescRow.style.display = "flex";
        elDescVal.textContent = "-" + fmt(descPuntos);
      } else {
        elDescRow.style.display = "none";
      }
    }

    var elTotal = $("#checkout-total-val");
    if (elTotal) elTotal.textContent = fmt(total);

    var pillTot = $("#chk-step3-total-pill");
    if (pillTot) pillTot.textContent = fmt(total) + " COP";
    var pillCashTot = $("#chk-step3-cash-total-pill");
    if (pillCashTot) pillCashTot.textContent = fmt(total) + " COP";

    var elCountRes = $("#chk-resumen-cant");
    if (elCountRes) elCountRes.textContent = count;

    var elCostBadge = $("#chk-delivery-cost-badge");
    if (elCostBadge) elCostBadge.textContent = fmt((rawCatalog && rawCatalog.configuracion && rawCatalog.configuracion.costoEnvioBase) || 5000) + " COP";

    // En Paso 2, si el pedido actual es 100% canje de premio ($0), ajustar texto del botón
    if (checkoutState.pasoActual === 2) {
      var btnStep2 = $("#btn-chk-next");
      if (btnStep2) {
        btnStep2.innerHTML = esGratisPuntos
          ? "Continuar a Canjear Premio ➔"
          : "Continuar al Pago ➔";
      }
    }

    // Si estamos en el paso 3, ajustar la vista según si es 100% gratis por puntos/premio o requiere pago
    if (checkoutState.pasoActual === 3) {
      var boxGratis = $("#chk-box-pedido-gratis-puntos");
      var headingPay = $("#chk-heading-metodo-pago");
      var gridPay = $("#chk-payments-grid");
      var guideTrans = $("#chk-steps-transferencia");
      var guideCash = $("#chk-steps-efectivo");
      var sub = $("#chk-step-subtitle");
      var btnNext = $("#btn-chk-next");

      if (esGratisPuntos) {
        if (boxGratis) {
          boxGratis.style.display = "block";
          var pDescGratis = boxGratis.querySelector("p");
          if (pDescGratis) {
            if (tienePremios && puntosPremios > 0) {
              pDescGratis.innerHTML =
                "Al presionar <strong>Canjear Premio</strong> se consumirán <strong>" + puntosPremios + " GraniPoints</strong> de tu cuenta. <strong>Total a pagar: $0 COP</strong>.<br>" +
                "No requieres transferir dinero ni pagar en efectivo. ¡Tus puntos solo se descuentan al confirmar!";
            } else {
              pDescGratis.innerHTML =
                "Has cubierto tu granizado con tus puntos acumulados. <strong>Total a pagar: $0 COP</strong>.<br>" +
                "No requieres transferir dinero ni pagar en efectivo. ¡Solo confirma y lo prepararemos de inmediato!";
            }
          }
        }
        if (headingPay) headingPay.style.display = "none";
        if (gridPay) gridPay.style.display = "none";
        if (guideTrans) guideTrans.style.display = "none";
        if (guideCash) guideCash.style.display = "none";
        if (sub) {
          sub.textContent = tienePremios
            ? "Paso 3 de 3: Confirma el canje de tu premio con GraniPoints 🎁"
            : "Paso 3 de 3: ¡Tu pedido es 100% Gratis con GraniPoints! 🎉";
        }
        if (btnNext) {
          btnNext.innerHTML = tienePremios
            ? ("🎁 Canjear Premio" + (puntosPremios > 0 ? " (" + puntosPremios + " pts)" : "") + " ➔")
            : "🎁 Confirmar Canje de Granizado Gratis ➔";
          btnNext.style.background = "linear-gradient(135deg, #10B981, #059669)";
          btnNext.style.boxShadow = "0 4px 18px rgba(16, 185, 129, 0.4)";
        }
      } else {
        if (boxGratis) boxGratis.style.display = "none";
        if (headingPay) headingPay.style.display = "flex";
        if (gridPay) gridPay.style.display = "grid";
        var esEfectivo = checkoutState.metodoPago === "EFECTIVO";
        if (guideTrans) guideTrans.style.display = esEfectivo ? "none" : "block";
        if (guideCash) guideCash.style.display = esEfectivo ? "block" : "none";
        if (sub) {
          sub.textContent = esEfectivo
            ? "Paso 3 de 3: Confirma tu pedido para pagar en caja al recoger"
            : "Paso 3 de 3: Transfiere a cuenta y envía comprobante";
        }
        if (btnNext) {
          if (tienePremios) {
            btnNext.innerHTML = esEfectivo
              ? "🎁 Canjear Premio y Confirmar Recogida ➔"
              : "🎁 Canjear Premio y Enviar Comprobante ➔";
          } else {
            btnNext.innerHTML = esEfectivo
              ? "📲 Confirmar Pedido para Recogida ➔"
              : "📲 Enviar Comprobante por WhatsApp ➔";
          }
          btnNext.style.background = "linear-gradient(135deg, #10B981, #059669)";
          btnNext.style.boxShadow = "0 4px 18px rgba(16, 185, 129, 0.4)";
        }
      }
    }
  }

  // Navegar entre los 3 pasos del checkout con los granizados
  window.irAPasoCheckout = function (paso) {
    if (paso < 1 || paso > 3) return;

    if (paso > 1 && cart.length === 0) {
      window.showToast("Agrega al menos un granizado para continuar 🥤", "error");
      return;
    }

    if (paso === 3) {
      var nom = $("#checkout-nombre").value.trim();
      var tel = $("#checkout-telefono").value.trim();
      var dir = $("#checkout-direccion").value.trim();

      if (!nom) {
        window.showToast("Ingresa el nombre de quien recibe 👤", "error");
        $("#checkout-nombre").focus();
        return;
      }
      if (!tel || tel.replace(/\D/g, "").length < 7) {
        window.showToast("Ingresa un número de WhatsApp de contacto válido 📱", "error");
        $("#checkout-telefono").focus();
        return;
      }
      if (checkoutState.metodoEntrega === "DOMICILIO" && !dir) {
        window.showToast("Ingresa la dirección exacta de entrega 📍", "error");
        $("#checkout-direccion").focus();
        return;
      }

      var resCli = $("#chk-resumen-cliente");
      if (resCli) resCli.textContent = nom;
      var resTel = $("#chk-resumen-contacto");
      if (resTel) resTel.textContent = tel;
      var resDir = $("#chk-resumen-destino");
      if (resDir) {
        var dirSede = (rawCatalog.configuracion && rawCatalog.configuracion.direccionSede) || "nuestro punto físico";
        resDir.textContent = checkoutState.metodoEntrega === "DOMICILIO"
          ? dir
          : ("Recogida en " + dirSede);
      }
    }

    checkoutState.pasoActual = paso;

    // 1. Subtítulo dinámico
    var sub = $("#chk-step-subtitle");
    if (sub) {
      if (paso === 1) sub.textContent = "Paso 1 de 3: Revisa tus granizados seleccionados";
      else if (paso === 2) sub.textContent = "Paso 2 de 3: Método de envío y datos de entrega";
      else if (paso === 3) {
        sub.textContent = checkoutState.metodoPago === "EFECTIVO"
          ? "Paso 3 de 3: Confirma tu pedido para pagar en caja al recoger"
          : "Paso 3 de 3: Transfiere a cuenta y envía comprobante";
      }
    }

    // Si entra al paso 3, refrescar cuentas bancarias e importe total en la guía
    if (paso === 3) {
      if (window.sincronizarCheckoutGraniPoints) window.sincronizarCheckoutGraniPoints();
      var esEfectivo = checkoutState.metodoPago === "EFECTIVO";
      var guideTrans = $("#chk-steps-transferencia");
      var guideCash = $("#chk-steps-efectivo");
      if (guideTrans) guideTrans.style.display = esEfectivo ? "none" : "block";
      if (guideCash) guideCash.style.display = esEfectivo ? "block" : "none";

      if (rawCatalog && rawCatalog.configuracion) {
        var cfg = rawCatalog.configuracion;
        var elN = $("#chk-num-nequi"); if (elN && cfg.numeroNequi) elN.textContent = cfg.numeroNequi;
        var elB = $("#chk-num-bancolombia"); if (elB && cfg.cuentaBancolombia) elB.textContent = cfg.cuentaBancolombia;
        var elD = $("#chk-num-daviplata"); if (elD && cfg.numeroDaviplata) elD.textContent = cfg.numeroDaviplata;
      }
      var subtotalStep3 = cart.reduce(function (a, b) { return a + (b.p * (b.qty || 1)); }, 0);
      var costoStep3 = checkoutState.metodoEntrega === "DOMICILIO" ? checkoutState.costoEnvio : 0;
      var descStep3 = (window.GraniClubState && window.GraniClubState.descuentoCalculado) || 0;
      var totStep3 = Math.max(0, (subtotalStep3 - descStep3) + costoStep3);
      var pillTot = $("#chk-step3-total-pill");
      if (pillTot) pillTot.textContent = fmt(totStep3) + " COP";
      var pillCashTot = $("#chk-step3-cash-total-pill");
      if (pillCashTot) pillCashTot.textContent = fmt(totStep3) + " COP";
    }

    // 2. Vasitos de Granizado (Step Tabs)
    [1, 2, 3].forEach(function (s) {
      var tab = $("#step-tab-" + s);
      if (!tab) return;
      tab.classList.remove("active", "completed");
      if (s < paso) {
        tab.classList.add("completed");
      } else if (s === paso) {
        tab.classList.add("active");
      }
    });

    // 3. Líneas conectoras de néctar
    var con1 = $("#connector-1-2");
    if (con1) con1.classList.toggle("filled", paso >= 2);
    var con2 = $("#connector-2-3");
    if (con2) con2.classList.toggle("filled", paso >= 3);

    // 4. Mostrar solo el panel activo
    [1, 2, 3].forEach(function (s) {
      var pane = $("#chk-pane-" + s);
      if (pane) pane.classList.toggle("active", s === paso);
    });

    // 5. Configurar botones del footer
    var btnPrev = $("#btn-chk-prev");
    var btnNext = $("#btn-chk-next");

    if (btnPrev && btnNext) {
      if (paso === 1) {
        btnPrev.textContent = "⬅ Seguir comprando";
        btnNext.innerHTML = "Continuar a Envío &amp; Datos ➔";
        btnNext.style.background = "";
        btnNext.style.boxShadow = "";
        btnNext.disabled = cart.length === 0;
      } else if (paso === 2) {
        btnPrev.textContent = "⬅ Volver a Ítems";
        btnNext.innerHTML = "Continuar al Pago ➔";
        btnNext.style.background = "";
        btnNext.style.boxShadow = "";
        btnNext.disabled = false;
        setTimeout(function () {
          if (window.inicializarMapaCheckout) window.inicializarMapaCheckout();
        }, 150);
      } else if (paso === 3) {
        var esEfectivo = checkoutState.metodoPago === "EFECTIVO";
        btnPrev.textContent = "⬅ Volver a Datos";
        btnNext.innerHTML = esEfectivo
          ? "📲 Confirmar Pedido para Recogida ➔"
          : "📲 Enviar Comprobante por WhatsApp ➔";
        btnNext.style.background = "linear-gradient(135deg, #10B981, #059669)";
        btnNext.style.boxShadow = "0 4px 18px rgba(16, 185, 129, 0.4)";
        btnNext.disabled = false;
      }
    }

    actualizarValoresTotales();
  };

  // Botón "Continuar" del footer
  window.avanzarPasoCheckout = function () {
    if (checkoutState.pasoActual === 1) {
      irAPasoCheckout(2);
    } else if (checkoutState.pasoActual === 2) {
      irAPasoCheckout(3);
    } else if (checkoutState.pasoActual === 3) {
      enviarPedidoFinal();
    }
  };

  // Botón "Volver" del footer
  window.retrocederPasoCheckout = function () {
    if (checkoutState.pasoActual === 1) {
      cerrarModales();
    } else if (checkoutState.pasoActual === 2) {
      irAPasoCheckout(1);
    } else if (checkoutState.pasoActual === 3) {
      irAPasoCheckout(2);
    }
  };

  // Formatear dirección completa uniendo Barrio y Dirección (ej: "pozon transversal 69 A")
  function formatearDireccionCompletaCliente(cl) {
    if (!cl) return "";
    var dir = (cl.direccionPredeterminada || "").trim();
    var bar = (cl.barrioPredeterminado || "").trim();

    if (bar && dir) {
      var dirLower = dir.toLowerCase();
      var barLower = bar.toLowerCase();
      // Si la dirección ya incluye el barrio, evitar duplicación
      if (dirLower.indexOf(barLower) !== -1) {
        return dir;
      }
      return bar + " " + dir;
    }
    return dir || bar || "";
  }

  function autoRellenarCheckoutCliente(cl, forzar) {
    if (!cl) return;
    var elN = $("#checkout-nombre") || document.getElementById("checkout-nombre");
    if (elN && (forzar || !elN.value || elN.value.trim() === "")) {
      elN.value = cl.nombre || "";
    }

    var elT = $("#checkout-telefono") || document.getElementById("checkout-telefono");
    if (elT && (forzar || !elT.value || elT.value.trim() === "")) {
      elT.value = cl.telefono || "";
    }

    var elD = $("#checkout-direccion") || document.getElementById("checkout-direccion");
    if (elD) {
      var dirCompleta = formatearDireccionCompletaCliente(cl);
      if (dirCompleta && (forzar || !elD.value || elD.value.trim() === "" || (cl.direccionPredeterminada && elD.value.trim() === cl.direccionPredeterminada.trim()))) {
        elD.value = dirCompleta;
      }
    }

    var elI = $("#checkout-indicaciones") || document.getElementById("checkout-indicaciones");
    if (elI && cl.indicacionesPredeterminadas) {
      if (forzar || !elI.value || elI.value.trim() === "") {
        elI.value = cl.indicacionesPredeterminadas;
      }
    }

    if (cl && cl.latitud && cl.longitud && checkoutMap && checkoutMarker) {
      var cLat = Number(cl.latitud);
      var cLng = Number(cl.longitud);
      var esDefaultBahia = (Math.abs(cLat - 10.4075) < 0.005 && Math.abs(cLng - (-75.5255)) < 0.005);
      if (!esDefaultBahia) {
        checkoutMap.setView([cLat, cLng], 16);
        checkoutMarker.setLatLng([cLat, cLng]);
        window.checkoutPinFueMovido = true;
      } else if (dirCompleta) {
        setTimeout(function () {
          geocodificarDireccionCheckout();
        }, 300);
      }
    } else if (dirCompleta) {
      setTimeout(function () {
        geocodificarDireccionCheckout();
      }, 300);
    }
  }
  window.autoRellenarCheckoutCliente = autoRellenarCheckoutCliente;
  window.formatearDireccionCompletaCliente = formatearDireccionCompletaCliente;

  // ==========================================================
  // MINI-MAPA INTERACTIVO EN CHECKOUT / CARRITO DE COMPRAS
  // ==========================================================
  var checkoutMap = null;
  var checkoutMarker = null;
  var checkoutGeocodeTimer = null;
  var isReverseGeocodingCheckout = false;

  window.inicializarMapaCheckout = function () {
    var mapContainer = document.getElementById("mapa-checkout-cliente");
    if (!mapContainer || typeof L === "undefined") return;

    var cl = (window.GraniClubState && window.GraniClubState.cliente) || null;
    var latDefault = (rawCatalog && rawCatalog.configuracion && rawCatalog.configuracion.latitud) || 10.4075;
    var lngDefault = (rawCatalog && rawCatalog.configuracion && rawCatalog.configuracion.longitud) || -75.5255;

    var lat = (cl && cl.latitud) ? Number(cl.latitud) : Number(latDefault);
    var lng = (cl && cl.longitud) ? Number(cl.longitud) : Number(lngDefault);

    if (!checkoutMap) {
      checkoutMap = L.map("mapa-checkout-cliente", {
        center: [lat, lng],
        zoom: 15,
        scrollWheelZoom: true
      });

      L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        maxZoom: 20,
        attribution: "Leaflet | &copy; Google Maps"
      }).addTo(checkoutMap);

      checkoutMarker = L.marker([lat, lng], { draggable: true }).addTo(checkoutMap);
      checkoutMarker.bindPopup('<b style="color:#00B4D8;">📍 Tu Ubicación de Entrega</b><br><small>Mueve el pin o toca el mapa para fijar tu dirección exacta</small>').openPopup();

      checkoutMarker.on("dragend", function (e) {
        window.checkoutPinFueMovido = true;
        var pos = e.target.getLatLng();
        reverseGeocodeCheckout(pos.lat, pos.lng);
      });

      checkoutMap.on("click", function (e) {
        window.checkoutPinFueMovido = true;
        checkoutMarker.setLatLng(e.latlng);
        reverseGeocodeCheckout(e.latlng.lat, e.latlng.lng);
      });

      var inpDir = document.getElementById("checkout-direccion");
      if (inpDir) {
        inpDir.addEventListener("input", function () {
          if (isReverseGeocodingCheckout) return;
          clearTimeout(checkoutGeocodeTimer);
          checkoutGeocodeTimer = setTimeout(function () {
            geocodificarDireccionCheckout();
          }, 600);
        });
      }
    } else {
      checkoutMap.setView([lat, lng], 15);
      checkoutMarker.setLatLng([lat, lng]);
    }

    setTimeout(function () {
      if (checkoutMap) checkoutMap.invalidateSize();
    }, 250);
  };

  async function reverseGeocodeCheckout(lat, lng) {
    var inpDir = document.getElementById("checkout-direccion");
    try {
      var url = "https://nominatim.openstreetmap.org/reverse?format=json&lat=" + lat + "&lon=" + lng;
      var res = await fetch(url, { headers: { "Accept-Language": "es" } });
      if (res.ok) {
        var data = await res.json();
        if (data) {
          var addr = data.address || {};
          var via = addr.road || addr.pedestrian || addr.footway || addr.street || addr.avenue || "";
          var num = addr.house_number ? " #" + addr.house_number : "";
          var dirTexto = "";
          if (via) {
            dirTexto = (via + num).trim();
          } else if (data.display_name) {
            var partes = data.display_name.split(",");
            dirTexto = partes[0] ? partes[0].trim() : "";
          }

          var barrioTexto = addr.suburb || addr.neighbourhood || addr.residential || addr.quarter || addr.city_district || "";
          if (!barrioTexto && data.display_name) {
            var partes = data.display_name.split(",");
            if (partes.length > 1) barrioTexto = partes[1].trim();
          }

          var direccionCompleta = dirTexto;
          if (barrioTexto && direccionCompleta) {
            direccionCompleta += ", " + barrioTexto;
          } else if (barrioTexto && !direccionCompleta) {
            direccionCompleta = barrioTexto;
          }

          if (!direccionCompleta && data.display_name) {
            var items = data.display_name.split(",");
            direccionCompleta = items.slice(0, 2).join(", ").trim();
          }

          if (inpDir && direccionCompleta) {
            isReverseGeocodingCheckout = true;
            inpDir.value = direccionCompleta;
            inpDir.dispatchEvent(new Event("input", { bubbles: true }));
            setTimeout(function () { isReverseGeocodingCheckout = false; }, 350);
          }

          if (checkoutMarker) {
            checkoutMarker.setPopupContent(
              '<b style="color:#00B4D8;">📍 ' + escapeHtmlText(direccionCompleta || "Ubicación fijada") + '</b><br>' +
              '<small style="color:#10B981; font-weight:700;">Dirección de entrega asignada</small>'
            ).openPopup();
          }
          if (window.showToast) window.showToast("Dirección actualizada desde el mapa 📍", "info");
          return;
        }
      }
    } catch (e) {
      console.warn("Error en reverseGeocodeCheckout:", e);
    }

    // Fallback amigable si la geocodificación externa tardó o fue bloqueada
    if (inpDir && (!inpDir.value || inpDir.value.trim() === "")) {
      inpDir.value = "Ubicación fija (" + Number(lat).toFixed(5) + ", " + Number(lng).toFixed(5) + ")";
      inpDir.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  // Buscador de barrio o dirección integrado en el mini-mapa del checkout
  window.buscarEnMapaCheckout = async function () {
    var inputSearch = document.getElementById("chk-map-search-input");
    var query = inputSearch ? inputSearch.value.trim() : "";
    if (!query) {
      var inputDir = document.getElementById("checkout-direccion");
      query = inputDir ? inputDir.value.trim() : "";
    }
    if (!query) {
      if (window.showToast) window.showToast("Escribe tu barrio o calle para buscar 🔍", "info");
      var elInp = document.getElementById("chk-map-search-input");
      if (elInp) elInp.focus();
      return;
    }

    if (window.showToast) window.showToast("Buscando en el mapa: " + query + "... 🔎", "info");

    var busqueda1 = query;
    if (busqueda1.toLowerCase().indexOf("cartagena") === -1 && busqueda1.toLowerCase().indexOf("colombia") === -1) {
      busqueda1 += ", Cartagena, Colombia";
    }

    try {
      var url1 = "https://nominatim.openstreetmap.org/search?format=json&q=" + encodeURIComponent(busqueda1) + "&limit=1";
      var res = await fetch(url1, { headers: { "Accept-Language": "es" } });
      if (res.ok) {
        var data = await res.json();
        if (data && data.length > 0) {
          var lat = parseFloat(data[0].lat);
          var lon = parseFloat(data[0].lon);
          aplicarCoordenadasCheckout(lat, lon, query);
          return;
        }
      }

      // Si no encuentra con sufijo Cartagena, buscar query en Colombia
      var busqueda2 = query + ", Colombia";
      var url2 = "https://nominatim.openstreetmap.org/search?format=json&q=" + encodeURIComponent(busqueda2) + "&limit=1";
      var res2 = await fetch(url2, { headers: { "Accept-Language": "es" } });
      if (res2.ok) {
        var data2 = await res2.json();
        if (data2 && data2.length > 0) {
          var lat2 = parseFloat(data2[0].lat);
          var lon2 = parseFloat(data2[0].lon);
          aplicarCoordenadasCheckout(lat2, lon2, query);
          return;
        }
      }

      if (window.showToast) window.showToast("No encontramos esa dirección exacta. Puedes arrastrar el pin libremente en el mapa 📍", "warning");
    } catch (e) {
      console.warn("Error buscando en mapa checkout:", e);
      if (window.showToast) window.showToast("Arrastra el pin en el mapa para marcar tu casa 📍", "info");
    }
  };

  function aplicarCoordenadasCheckout(lat, lon, textoEtiqueta) {
    window.checkoutPinFueMovido = true;
    if (!checkoutMap) {
      if (window.inicializarMapaCheckout) window.inicializarMapaCheckout();
    }
    if (checkoutMap && checkoutMarker) {
      checkoutMap.setView([lat, lon], 17);
      checkoutMarker.setLatLng([lat, lon]);
      checkoutMarker.setPopupContent('<b style="color:#00B4D8;">📍 ' + escapeHtmlText(textoEtiqueta || "Ubicación fijada") + '</b><br><small>Mueve el pin si deseas afinar tu casa</small>').openPopup();
      checkoutMap.invalidateSize();
    }
    reverseGeocodeCheckout(lat, lon);
    if (window.showToast) window.showToast("Ubicación encontrada en el mapa 🎯", "success");
  }

  async function geocodificarTextoAsync(texto) {
    if (!texto || texto.trim().length < 3) return null;
    var consultas = [];
    var t = texto.trim();

    // Consulta 1: Texto completo con Cartagena
    var q1 = t;
    if (q1.toLowerCase().indexOf("cartagena") === -1 && q1.toLowerCase().indexOf("colombia") === -1) {
      q1 += ", Cartagena, Colombia";
    }
    consultas.push(q1);

    // Consulta 2: Si tiene comas (ej: "Carrera 87, El Pozón"), intentar la última parte (barrio)
    if (t.indexOf(",") !== -1) {
      var partes = t.split(",");
      var ultimaParte = partes[partes.length - 1].trim();
      if (ultimaParte.length >= 3 && ultimaParte.toLowerCase().indexOf("cartagena") === -1) {
        consultas.push(ultimaParte + ", Cartagena, Colombia");
      }
    }

    for (var i = 0; i < consultas.length; i++) {
      try {
        var url = "https://nominatim.openstreetmap.org/search?format=json&q=" + encodeURIComponent(consultas[i]) + "&limit=1";
        var res = await fetch(url, { headers: { "Accept-Language": "es" } });
        if (res.ok) {
          var data = await res.json();
          if (data && data.length > 0) {
            var lat = parseFloat(data[0].lat);
            var lon = parseFloat(data[0].lon);
            if (!isNaN(lat) && !isNaN(lon)) {
              return { lat: lat, lng: lon, etiqueta: data[0].name || t };
            }
          }
        }
      } catch (e) {
        console.warn("Error geocodificando consulta:", consultas[i], e);
      }
    }
    return null;
  }

  async function geocodificarDireccionCheckout() {
    var dir = document.getElementById("checkout-direccion") ? document.getElementById("checkout-direccion").value.trim() : "";
    if (!dir || dir.length < 3) return;

    var geo = await geocodificarTextoAsync(dir);
    if (geo && geo.lat && geo.lng) {
      window.checkoutPinFueMovido = true;
      if (checkoutMap && checkoutMarker) {
        checkoutMap.setView([geo.lat, geo.lng], 16);
        checkoutMarker.setLatLng([geo.lat, geo.lng]);
        checkoutMarker.setPopupContent('<b style="color:#00B4D8;">📍 ' + escapeHtmlText(geo.etiqueta || dir) + '</b><br><small style="color:#10B981; font-weight:700;">Dirección localizada</small>').openPopup();
        checkoutMap.invalidateSize();
      }
    }
  }

  window.obtenerUbicacionGPSCheckout = function (elBtn) {
    var btn = elBtn || document.getElementById("btn-gps-checkout") || (window.event && window.event.target ? window.event.target.closest("button") : null);
    var oldText = btn ? btn.innerHTML : "📍 Usar mi GPS";

    if (btn) {
      btn.innerHTML = "⏳ Conectando GPS...";
      btn.disabled = true;
    }

    if (!checkoutMap) {
      if (window.inicializarMapaCheckout) window.inicializarMapaCheckout();
    }

    function restaurarBoton() {
      if (btn) {
        btn.innerHTML = oldText;
        btn.disabled = false;
      }
    }

    if (!navigator.geolocation) {
      restaurarBoton();
      if (window.showToast) window.showToast("Tu navegador no soporta GPS. Escribe tu barrio en el buscador del mapa 🔍", "warning");
      var inp = document.getElementById("chk-map-search-input");
      if (inp) inp.focus();
      return;
    }

    if (window.showToast) window.showToast("Solicitando coordenadas GPS reales a tu dispositivo... 🛰️", "info");

    // Solicitar GPS de alta precisión directo al hardware/dispositivo sin adivinanzas por IP
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        var lat = pos.coords.latitude;
        var lng = pos.coords.longitude;
        var accuracy = pos.coords.accuracy || 0;
        window.checkoutPinFueMovido = true;

        if (checkoutMap && checkoutMarker) {
          checkoutMap.setView([lat, lng], 17);
          checkoutMarker.setLatLng([lat, lng]);
          checkoutMarker.setPopupContent(
            '<b style="color:#10B981;">📍 Tu Ubicación GPS Actual</b><br>' +
            '<small>Precisión: ±' + Math.round(accuracy) + ' metros</small>'
          ).openPopup();
          checkoutMap.invalidateSize();
        }

        reverseGeocodeCheckout(lat, lng);

        if (btn) {
          btn.innerHTML = "✅ ¡Ubicado!";
          setTimeout(function () {
            btn.innerHTML = oldText;
            btn.disabled = false;
          }, 2200);
        }

        if (accuracy > 3000) {
          if (window.showToast) window.showToast("Ubicación aproximada detectada. Puedes arrastrar el pin hacia tu casa exacta 📍", "warning");
        } else {
          if (window.showToast) window.showToast("¡Ubicación GPS fijada con éxito! 🎯", "success");
        }
      },
      function (err) {
        console.warn("GPS error:", err.code, err.message);
        restaurarBoton();

        // Si el usuario ya tiene algo escrito en la dirección, ubicarlo ahí
        var dirActual = document.getElementById("checkout-direccion") ? document.getElementById("checkout-direccion").value.trim() : "";
        if (dirActual && dirActual.length >= 4) {
          if (window.showToast) window.showToast("No pudimos conectar al sensor GPS. Centrando el mapa en tu dirección escrita... 🔍", "info");
          buscarEnMapaCheckout();
          return;
        }

        // Si no pudo obtener GPS, centrar en la sede y enfocar el buscador
        var sedeLat = (rawCatalog && rawCatalog.configuracion && rawCatalog.configuracion.latitud) || 10.4075;
        var sedeLng = (rawCatalog && rawCatalog.configuracion && rawCatalog.configuracion.longitud) || -75.5255;
        if (checkoutMap && checkoutMarker) {
          checkoutMap.setView([sedeLat, sedeLng], 15);
          checkoutMarker.setLatLng([sedeLat, sedeLng]);
          checkoutMarker.setPopupContent(
            '<b style="color:#FFB703;">📍 Cobertura Granifresh</b><br>' +
            '<small>Escribe tu barrio en el buscador o arrastra el pin hacia tu casa</small>'
          ).openPopup();
        }

        if (err.code === 1) {
          if (window.showToast) window.showToast("Permiso de ubicación denegado en el navegador. Escribe tu barrio en el buscador arriba 📍", "warning");
        } else {
          if (window.showToast) window.showToast("Escribe tu barrio o calle en el buscador del mapa para ubicar tu casa fácilmente 🏠", "info");
        }

        var inpSearch = document.getElementById("chk-map-search-input");
        if (inpSearch) {
          inpSearch.focus();
          inpSearch.select();
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  // Apertura global del checkout
  window.abrirCheckout = function (pasoInicial) {
    var panel = $("#panel");
    if (panel) panel.classList.remove("on");

    renderCheckoutItems();
    var dirPickupEl = $("#chk-pickup-direccion-desc");
    if (dirPickupEl && rawCatalog.configuracion && rawCatalog.configuracion.direccionSede) {
      dirPickupEl.textContent = "Recoge inmediatamente sin costo en " + rawCatalog.configuracion.direccionSede + ".";
    }

    if (window.GraniClubState && window.GraniClubState.cliente) {
      autoRellenarCheckoutCliente(window.GraniClubState.cliente);
    }

    irAPasoCheckout(pasoInicial || 1);
    var modal = $("#modal-checkout");
    if (modal) modal.classList.add("active");
    document.body.classList.add("cart-open");
    document.body.classList.add("modal-open");
  };

  var btnOk = $("#ok");
  if (btnOk) btnOk.onclick = function () { abrirCheckout(1); };

  // Envío final del Pedido a Spring Boot
  async function enviarPedidoFinal() {
    var btn = $("#btn-chk-next");
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = "Batilizando tu pedido... 🧊";
    }

    var subtotal = cart.reduce(function (a, b) { return a + (b.p * (b.qty || 1)); }, 0);
    var isDom = checkoutState.metodoEntrega === "DOMICILIO";
    var costoEnvio = isDom
      ? ((rawCatalog.configuracion && rawCatalog.configuracion.costoEnvioBase) || 5000)
      : 0;

    var descPuntos = (window.GraniClubState && window.GraniClubState.descuentoCalculado) || 0;
    var puntosUsados = (window.GraniClubState && window.GraniClubState.puntosAUsar) || 0;
    var tienePremios = cart.some(function (b) { return b.esPremio === true; });
    var clienteId = (window.GraniClubState && window.GraniClubState.cliente && window.GraniClubState.cliente.id) || null;
    var total = Math.max(0, (subtotal - descPuntos) + costoEnvio);
    var esPuntosGratis = (total === 0 && (puntosUsados > 0 || tienePremios));
    var metodoPagoFinal = esPuntosGratis ? "GRANIPOINTS" : checkoutState.metodoPago;

    var dirSede = (rawCatalog.configuracion && rawCatalog.configuracion.direccionSede) || "el local comercial";
    var dirFinal = isDom
      ? $("#checkout-direccion").value.trim()
      : ("Recogida en " + dirSede);

    var cl = (window.GraniClubState && window.GraniClubState.cliente) || null;
    var barrioFinal = isDom
      ? ((cl && cl.barrioPredeterminado) ? cl.barrioPredeterminado : "Domicilio Express")
      : "Recogida Local";

    var coordLat = null;
    var coordLng = null;
    if (checkoutMarker && typeof checkoutMarker.getLatLng === "function") {
      var ll = checkoutMarker.getLatLng();
      if (ll && ll.lat && ll.lng) {
        var esDefaultBahia = (Math.abs(Number(ll.lat) - 10.4075) < 0.005 && Math.abs(Number(ll.lng) - (-75.5255)) < 0.005);
        if (window.checkoutPinFueMovido || !esDefaultBahia) {
          coordLat = Number(ll.lat);
          coordLng = Number(ll.lng);
        }
      }
    }
    if (!coordLat && cl && cl.latitud && cl.longitud) {
      var esClDefault = (Math.abs(Number(cl.latitud) - 10.4075) < 0.005 && Math.abs(Number(cl.longitud) - (-75.5255)) < 0.005);
      if (!esClDefault) {
        coordLat = Number(cl.latitud);
        coordLng = Number(cl.longitud);
      }
    }

    // Si es domicilio y aún no tiene coordenadas o estaban en la bahía por defecto, geocodificar preventivamente
    if (isDom && !coordLat && dirFinal && dirFinal.length >= 3) {
      try {
        var geoRapido = await geocodificarTextoAsync(dirFinal);
        if (geoRapido && geoRapido.lat && geoRapido.lng) {
          coordLat = Number(geoRapido.lat);
          coordLng = Number(geoRapido.lng);
        }
      } catch (errGeo) {
        console.warn("Geocodificación preventiva en checkout:", errGeo);
      }
    }

    var payload = {
      clienteNombre: $("#checkout-nombre").value.trim(),
      clienteTelefono: $("#checkout-telefono").value.trim(),
      clienteDireccion: dirFinal,
      tipoEntrega: isDom ? "DOMICILIO" : "RECOGIDA",
      barrio: barrioFinal,
      latitud: coordLat,
      longitud: coordLng,
      indicaciones: $("#checkout-indicaciones").value.trim() + (!isDom ? " [RECOGIDA EN LOCAL FÍSICO]" : ""),
      metodoPago: metodoPagoFinal,
      tipoCanje: (window.GraniClubState && window.GraniClubState.tipoCanje) || null,
      clienteId: clienteId,
      puntosUsados: puntosUsados,
      descuentoPuntos: descPuntos,
      subtotal: subtotal,
      costoEnvio: costoEnvio,
      total: total,
      items: cart.map(function (it) {
        var esPrem = it.esPremio === true;
        return {
          granizadoId: it.id,
          granizadoNombre: it.n || it.nombre,
          nombreGranizado: it.n || it.nombre,
          tamano: it.tamano || "12oz",
          precioUnitario: esPrem ? 0 : (it.p !== undefined ? it.p : (it.precio || 0)),
          cantidad: esPrem ? 1 : (it.qty || 1),
          toppingsSeleccionados: [],
          escarchadoSeleccionado: "Natural",
          esPremio: esPrem,
          puntosCanjeados: esPrem ? (it.puntosCanjeados || 0) : 0
        };
      })
    };

    try {
      var reqHeaders = { "Content-Type": "application/json" };
      if (window.GraniClubState && window.GraniClubState.token) {
        reqHeaders["Authorization"] = "Bearer " + window.GraniClubState.token;
      }

      var res = await fetch("/api/public/pedidos", {
        method: "POST",
        headers: reqHeaders,
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        var errData = await res.json().catch(function () { return {}; });
        throw new Error(errData.error || errData.message || "Error al procesar el pedido (" + res.status + ")");
      }

      var resJson = await res.json();
      var pedidoGuardado = resJson.pedido || resJson;

      // Limpiar Carrito
      cart = [];
      upd();
      localStorage.removeItem("frost_cart");

      // Resetear canje de puntos
      if (window.GraniClubState) {
        window.GraniClubState.puntosAUsar = 0;
        window.GraniClubState.descuentoCalculado = 0;
        window.GraniClubState.tipoCanje = null;
      }
      if (window.recargarPerfilClienteSiExiste) {
        window.recargarPerfilClienteSiExiste();
      }

      // Cerrar Checkout
      $("#modal-checkout").classList.remove("active");
      document.body.classList.remove("cart-open");
      document.body.classList.remove("modal-open");

      // Mostrar Éxito
      var cod = pedidoGuardado.codigoPedido || resJson.codigoPedido || "GRZ-" + Math.floor(10000 + Math.random() * 90000);
      try {
        localStorage.setItem("granifresh_ultimo_pedido", cod);
        var inputTc = $("#tc");
        if (inputTc) inputTc.value = cod;
      } catch (e) { }

      var totalGuardado = typeof pedidoGuardado.total === "number" ? pedidoGuardado.total : payload.total;
      var puntosGuardados = pedidoGuardado.puntosUsados !== undefined ? pedidoGuardado.puntosUsados : payload.puntosUsados;
      var descGuardado = pedidoGuardado.descuentoPuntos !== undefined ? pedidoGuardado.descuentoPuntos : payload.descuentoPuntos;
      var esTotalGratisPuntos = (totalGuardado === 0 && puntosGuardados > 0) || pedidoGuardado.metodoPago === "GRANIPOINTS";

      $("#exito-codigo-pedido").textContent = cod;
      $("#exito-cliente-nombre").textContent = pedidoGuardado.clienteNombre || payload.clienteNombre;
      $("#exito-direccion").textContent = pedidoGuardado.clienteDireccion || payload.clienteDireccion;

      var elExitoRowPuntos = $("#exito-row-puntos");
      var elExitoDescPuntos = $("#exito-descuento-puntos");
      if (elExitoRowPuntos && elExitoDescPuntos) {
        if (puntosGuardados > 0 || descGuardado > 0) {
          elExitoRowPuntos.style.display = "flex";
          elExitoDescPuntos.textContent = "-" + fmt(descGuardado) + " (" + puntosGuardados + " pts)";
        } else {
          elExitoRowPuntos.style.display = "none";
        }
      }

      // Mostrar premios canjeados con GraniPoints en el modal de éxito
      var premiosClaimed = (pedidoGuardado.items || payload.items || []).filter(function (it) {
        return it.esPremio === true || (it.puntosCanjeados && it.puntosCanjeados > 0);
      });
      var elRowPremios = $("#exito-row-premios-reclamados");
      var elTxtPremios = $("#exito-txt-premios-reclamados");
      if (elRowPremios && elTxtPremios) {
        if (premiosClaimed.length > 0) {
          elRowPremios.style.display = "block";
          elTxtPremios.innerHTML = premiosClaimed.map(function (it) {
            var pts = it.puntosCanjeados || 100;
            var nom = it.granizadoNombre || it.nombreGranizado || it.n || "Granizado";
            return "🎁 " + escapeHtmlText(nom) + " <small style='color:#34D399; font-weight:800;'>(Canjeado con " + pts + " GraniPoints - GRATIS)</small>";
          }).join("<br>");
        } else {
          elRowPremios.style.display = "none";
        }
      }

      var elExitoTotal = $("#exito-total");
      var elExitoLabelTotal = $("#exito-label-total");
      if (esTotalGratisPuntos) {
        if (elExitoLabelTotal) elExitoLabelTotal.textContent = "Total a Pagar:";
        if (elExitoTotal) {
          elExitoTotal.textContent = "$0 COP (¡Gratis con GraniPoints! 🎁)";
          elExitoTotal.style.color = "#10B981";
        }
      } else {
        if (elExitoLabelTotal) elExitoLabelTotal.textContent = "Total a Pagar:";
        if (elExitoTotal) {
          elExitoTotal.textContent = fmt(totalGuardado);
          elExitoTotal.style.color = "var(--li)";
        }
      }

      // Armar enlace de WhatsApp
      var whatsappNum = (rawCatalog.configuracion && (rawCatalog.configuracion.whatsappPedidos || rawCatalog.configuracion.whatsappNegocio)) || "573013557467";
      whatsappNum = String(whatsappNum).replace(/\D/g, "");
      if (whatsappNum.length === 10) whatsappNum = "57" + whatsappNum;
      if (!whatsappNum) whatsappNum = "573013557467";

      var itemsTxt = (pedidoGuardado.items || payload.items).map(function (it) {
        var cant = it.cantidad || it.qty || 1;
        var cantTxt = cant > 1 ? (" x" + cant) : "";
        var nom = it.nombreGranizado || it.granizadoNombre || it.n;
        if (it.esPremio) {
          return "• 🎁 " + nom + cantTxt + " [PREMIO GRATIS CANJEADO POR PUNTOS - $0 COP]";
        }
        return "• " + nom + cantTxt + " (" + fmt((it.precioUnitario || it.p) * cant) + ")";
      }).join("%0A");

      var entregaTxt = isDom ? "🛵 Domicilio Express a " + payload.clienteDireccion : ("🏪 Recogida en punto físico (" + dirSede + ")");

      var esEfectivo = payload.metodoPago === "EFECTIVO";
      var nomMetodo = esTotalGratisPuntos
        ? "🎁 Canje GraniPoints (100% Gratis - $0 COP)"
        : (esEfectivo
          ? "💵 Efectivo (Pago contra entrega en el punto físico)"
          : (payload.metodoPago === "BANCOLOMBIA"
            ? "Bancolombia Transferencia"
            : (payload.metodoPago === "DAVIPLATA" ? "Daviplata Móvil" : "Nequi")));

      var headerPago = esTotalGratisPuntos
        ? "🥤 *¡Acabo de canjear mi pedido 100% GRATIS con mis GraniPoints!* 🎁"
        : (esEfectivo
          ? "Acabo de realizar mi pedido web para recoger con pago en efectivo:"
          : "Acabo de realizar mi pedido web y transferir el pago:");

      var totalLabel = esTotalGratisPuntos
        ? "🎉 *Total a Pagar:* $0 COP (¡Cubierto con Puntos!)"
        : (esEfectivo ? "💰 *Total a Cancelar en Caja:* " + fmt(totalGuardado) : "💰 *Total Transferido:* " + fmt(totalGuardado));

      var puntosCanjeadosTxt = puntosGuardados > 0
        ? ("💎 *Puntos GraniClub Canjeados:* " + puntosGuardados + " pts (Descuento de -" + fmt(descGuardado) + ")%0A")
        : "";

      var cierreMsg = esTotalGratisPuntos
        ? "✨ *PEDIDO CANJEADO CON PUNTOS.* No requiere transferencia bancaria ni efectivo en caja. ¡Por favor confírmenme para pasar a recoger mi granizado fresco! Muchas gracias por premiar mi fidelidad 🚀"
        : (esEfectivo
          ? "💵 *PAGO EN EFECTIVO AL RECOGER EN EL LOCAL.* Por favor confirmarme que mi pedido esté recibido para pasar a recogerlo. ¡Muchas gracias! 🚀"
          : "📎 *ADJUNTO MI COMPROBANTE DE PAGO EN ESTE CHAT* para que rectifiquen mi transferencia e inicien el batido. ¡Muchas gracias! 🚀");

      var msgWp = "¡Hola *GRANIFRESH*! 🥤%0A%0A" +
        headerPago + "%0A" +
        "📌 *Código de Pedido:* " + cod + "%0A" +
        "👤 *Cliente:* " + payload.clienteNombre + "%0A" +
        "📱 *WhatsApp:* " + payload.clienteTelefono + "%0A" +
        "📍 *Modalidad:* " + entregaTxt + "%0A" +
        "💳 *Método de Pago:* " + nomMetodo + "%0A" +
        puntosCanjeadosTxt +
        totalLabel + "%0A%0A" +
        "🥤 *Granizados Solicitados:*%0A" + itemsTxt + "%0A%0A" +
        cierreMsg;

      var wpUrl = "https://wa.me/" + whatsappNum + "?text=" + msgWp;
      var wpBtn = $("#btn-whatsapp-confirmar");
      if (wpBtn) wpBtn.href = wpUrl;

      // Abrir WhatsApp en nueva pestaña para que el cliente adjunte el comprobante
      try {
        window.open(wpUrl, "_blank");
      } catch (e) { }

      $("#modal-exito-pedido").classList.add("active");

    } catch (err) {
      console.error(err);
      window.showToast("Error al procesar el pedido: " + err.message, "error");
    } finally {
      if (btn) {
        btn.disabled = false;
      }
      actualizarValoresTotales();
    }
  }

  // 11. Rastreo de Pedido
  async function track() {
    var inp = $("#tc");
    var raw = inp ? inp.value.trim().toUpperCase() : "";
    if (!raw) {
      window.showToast("Ingresa el código de pedido (ej: GRZ-12345)", "error");
      return;
    }

    // Permitir ingresar tanto el código completo "GRZ-82910" como solo los dígitos "82910"
    var c = raw;
    if (/^\d{4,8}$/.test(c)) {
      c = "GRZ-" + c;
      if (inp) inp.value = c;
    }

    $("#eta").textContent = "Buscando en la cámara de congelación...";

    try {
      var res = await fetch("/api/public/pedidos/rastreo/" + encodeURIComponent(c));
      if (!res.ok) {
        $("#eta").textContent = "Pedido no encontrado (" + c + "). Verifica el código de tu pedido.";
        $$(".st").forEach(function (e) { e.classList.remove("on"); });
        $("#bar").style.width = "0%";
        return;
      }

      var pedido = await res.json();
      var estado = (pedido.estado || pedido.estadoPedido || "").toUpperCase();

      var stepMap = {
        "RECIBIDO": 1,
        "PENDIENTE": 1,
        "PENDIENTE_VALIDACION": 1,
        "EN_PREPARACION": 1,
        "EN_CAMINO": 2,
        "ENTREGADO": 3,
        "CANCELADO": 0
      };

      var n = stepMap[estado] !== undefined ? stepMap[estado] : 1;

      if (n === 0) {
        $("#eta").innerHTML = "❌ <span style='color:#EF4444;'>Este pedido fue cancelado.</span> Comunícate por WhatsApp si tienes dudas.";
        $$(".st").forEach(function (e) { e.classList.remove("on"); });
        $("#bar").style.width = "0%";
        return;
      }

      $$(".st").forEach(function (e, i) {
        e.classList.toggle("on", i < n);
      });
      $("#bar").style.width = ((n - 1) / 2 * 90) + "%";

      var minEst = pedido.tiempoEstimadoMinutos || 35;
      var destino = pedido.clienteDireccion || (pedido.barrio ? ("Barrio " + pedido.barrio) : "tu dirección");
      var msgs = [
        "",
        "📥 Pedido recibido en sistema (" + c + "). Preparando empaque express.",
        "🛵 ¡En camino con empaque térmico antifusión! Llega en unos " + minEst + " min a " + destino + ".",
        "🎉 Pedido entregado con éxito. ¡Disfruta la frescura de la fruta real!"
      ];
      $("#eta").textContent = msgs[n];

    } catch (err) {
      console.error("Error al rastrear pedido:", err);
      $("#eta").textContent = "Error al conectar con el servidor de rastreo.";
    }
  }

  $("#tf").onsubmit = function (e) {
    e.preventDefault();
    track();
  };

  try {
    var ultCod = localStorage.getItem("granifresh_ultimo_pedido");
    var inpTc = $("#tc");
    if (inpTc && !inpTc.value && ultCod) {
      inpTc.value = ultCod;
    }
  } catch (e) { }

  // 12. Marquesina Botánica Infinita y Fluida
  function updateMarquee(customText) {
    var el = $("#mq");
    if (!el) return;
    var baseText = customText || "🍃 ¡Granifresh! Refresca tu día con granizados 100% fruta natural artesanal a domicilio · ⚡ Entrega en 35 min con empaque térmico antifusión · 🥭 Mango Biche Cítrico · 🍊 Maracuyá Silvestre · 🍓 Fresa Campesina · 🍈 Lulo Valluno · ";
    if (baseText.indexOf("FROST") !== -1) {
      baseText = "🍃 ¡Granifresh! Granizados 100% fruta natural artesanal a domicilio · ⚡ Entrega en 35 min con empaque térmico antifusión";
    }
    var chunk = baseText + " &nbsp;&nbsp;·&nbsp;&nbsp; ";
    // Generamos dos mitades idénticas para un loop infinito perfecto sin saltos ni espacios vacíos
    var half = chunk + chunk + chunk;
    el.innerHTML = half + half;
  }
  window.updateMarquee = updateMarquee;
  updateMarquee();

  // 13. Micro-Burbujas SVG Dinámicas en el Trío de Vasos
  var NS = "http://www.w3.org/2000/svg";
  ["#bubs", "#bubs-left", "#bubs-right"].forEach(function (sel) {
    var bu = $(sel);
    if (bu) {
      for (var i = 0; i < 10; i++) {
        var c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", 92 + Math.random() * 136);
        c.setAttribute("cy", 340);
        c.setAttribute("r", 1.8 + Math.random() * 3);
        c.setAttribute("class", "bub");
        c.style.setProperty("--d", (2.8 + Math.random() * 3) + "s");
        c.style.setProperty("--l", (-Math.random() * 5) + "s");
        bu.appendChild(c);
      }
    }
  });

  // 14. Motor Canvas 2D Ultra Ligero y Sedoso: "Aurora Néctar & Hielo Glacial"
  // Optimizado con texturas pre-renderizadas en GPU para flujo continuo a 60 FPS
  function initAmbientCanvas() {
    var canvas = document.getElementById("ambient-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var width = 0, height = 0;
    var animId = null;
    var isRunning = true;

    // Pre-renderizar orbes de néctar en un lienzo fuera de pantalla (0% cálculo de gradientes en vivo)
    function createGlowSprite(colorInner, colorMid) {
      var sc = document.createElement("canvas");
      sc.width = 256;
      sc.height = 256;
      var sctx = sc.getContext("2d");
      var g = sctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, colorInner);
      g.addColorStop(0.45, colorMid);
      g.addColorStop(1, "transparent");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 256, 256);
      return sc;
    }

    var spriteMango = createGlowSprite("rgba(255, 183, 3, 0.22)", "rgba(251, 133, 0, 0.12)");
    var spriteBerry = createGlowSprite("rgba(255, 30, 86, 0.20)", "rgba(201, 24, 74, 0.10)");
    var spriteMint = createGlowSprite("rgba(16, 185, 129, 0.18)", "rgba(52, 211, 153, 0.08)");

    function resize() {
      canvas.style.display = "block";
      if (!isRunning) {
        isRunning = true;
        startTime = performance.now();
        animId = requestAnimationFrame(render);
      }
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    // 16 Micro-cristales suaves de hielo (consumo de CPU prácticamente nulo)
    var bubbles = [];
    var bubbleColors = ["rgba(216, 251, 255, ", "rgba(255, 230, 0, ", "rgba(255, 117, 143, ", "rgba(167, 243, 208, "];
    for (var i = 0; i < 16; i++) {
      bubbles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.5 + Math.random() * 2,
        speedY: 0.35 + Math.random() * 0.45,
        swaySpeed: 0.001 + Math.random() * 0.0015,
        swayAmp: 12 + Math.random() * 15,
        alpha: 0.2 + Math.random() * 0.35,
        color: bubbleColors[i % bubbleColors.length],
        seed: Math.random() * 1000
      });
    }

    var startTime = performance.now();

    function render(now) {
      if (!isRunning) return;

      var t = now - startTime;

      // 1. Fondo base verde selva esmeralda
      ctx.fillStyle = "#04140B";
      ctx.fillRect(0, 0, width, height);

      // 2. Orbes de néctar flotante con dibujo directo de textura (GPU hardware blit)
      var size1 = Math.max(width, height) * 0.85;
      var x1 = width * 0.65 + Math.sin(t * 0.0004) * (width * 0.1);
      var y1 = height * 0.25 + Math.cos(t * 0.0003) * (height * 0.08);
      ctx.drawImage(spriteMango, x1 - size1 * 0.5, y1 - size1 * 0.5, size1, size1);

      var size2 = Math.max(width, height) * 0.8;
      var x2 = width * 0.2 + Math.cos(t * 0.0004) * (width * 0.08);
      var y2 = height * 0.7 + Math.sin(t * 0.0003) * (height * 0.1);
      ctx.drawImage(spriteBerry, x2 - size2 * 0.5, y2 - size2 * 0.5, size2, size2);

      var size3 = Math.max(width, height) * 0.7;
      var x3 = width * 0.5 + Math.sin(t * 0.0003 + 1) * (width * 0.08);
      var y3 = height * 0.5 + Math.cos(t * 0.0003 + 1) * (height * 0.08);
      ctx.drawImage(spriteMint, x3 - size3 * 0.5, y3 - size3 * 0.5, size3, size3);

      // 3. Cristales suaves ascendentes
      for (var b = 0; b < bubbles.length; b++) {
        var p = bubbles[b];
        p.y -= p.speedY;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        var curX = p.x + Math.sin(t * p.swaySpeed + p.seed) * p.swayAmp;
        ctx.beginPath();
        ctx.arc(curX, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color + p.alpha + ")";
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        isRunning = false;
        if (animId) cancelAnimationFrame(animId);
      } else {
        isRunning = true;
        startTime = performance.now();
        animId = requestAnimationFrame(render);
      }
    });

    animId = requestAnimationFrame(render);
  }

  // 15. Modal Helpers
  window.cerrarModales = function () {
    $$(".modal-overlay").forEach(function (m) { 
      m.classList.remove("active"); 
      m.style.display = "";
    });
    document.body.classList.remove("cart-open");
    document.body.classList.remove("modal-open");
  };

  $$(".modal-overlay").forEach(function (overlay) {
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) cerrarModales();
    });
  });

  // Acceso Secreto al Panel Admin (4 toques seguidos en el logo del header)
  var logoClicks = 0;
  var logoClickTimer = null;
  var headerLogo = document.getElementById("header-brand-logo");

  if (headerLogo) {
    headerLogo.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      logoClicks++;
      clearTimeout(logoClickTimer);

      if (logoClicks >= 4) {
        logoClicks = 0;
        if (window.navigator && window.navigator.vibrate) {
          window.navigator.vibrate([40, 50, 40]);
        }
        var token = localStorage.getItem("frost_admin_token");
        if (token && window.abrirPanelAdmin) {
          window.abrirPanelAdmin();
        } else {
          var modal = document.getElementById("modal-admin-login");
          if (modal) {
            var uInput = document.getElementById("admin-user-input");
            var pInput = document.getElementById("admin-pass-input");
            var errEl = document.getElementById("admin-login-error");
            if (uInput) uInput.value = "";
            if (pInput) pInput.value = "";
            if (errEl) { errEl.style.display = "none"; errEl.textContent = ""; }
            modal.classList.add("active");
          }
        }
      } else {
        logoClickTimer = setTimeout(function () {
          logoClicks = 0;
        }, 2200);
      }
    });
  }

  var btnAdmin = document.getElementById("btn-admin-modal-open");
  if (btnAdmin) {
    btnAdmin.addEventListener("click", function (e) {
      e.preventDefault();
      var token = localStorage.getItem("frost_admin_token");
      if (token && window.abrirPanelAdmin) {
        window.abrirPanelAdmin();
      } else {
        var modal = document.getElementById("modal-admin-login");
        if (modal) modal.classList.add("active");
      }
    });
  }

  // ==========================================================
  // 16. CLUB GRANIPOINTS & DINÁMICAS (RULETA & RASPA Y GANA)
  // ==========================================================
  var GraniClubState = {
    token: localStorage.getItem("granifresh_cliente_token") || null,
    cliente: null,
    configPublica: null,
    estadoJuegos: null,
    puntosAUsar: 0,
    descuentoCalculado: 0,
    ruletaGirando: false,
    ruletaAnguloActual: 0,
    raspaPremioActual: null,
    raspaCompletado: false
  };
  window.GraniClubState = GraniClubState;

  async function cargarConfigPublicaJuegos() {
    try {
      var res = await fetch("/api/cliente/config-publica");
      if (res.ok) {
        GraniClubState.configPublica = await res.json();
        var pts = (GraniClubState.configPublica.puntosBienvenidaRegistro !== undefined)
          ? GraniClubState.configPublica.puntosBienvenidaRegistro
          : GraniClubState.configPublica.puntosBienvenida;
        aplicarTextosPuntosBienvenida(pts);
        aplicarTextosFrecuenciaJuegos(GraniClubState.configPublica.diasIntervaloIntentos);
      }
    } catch (e) {
      console.warn("No se pudo cargar la config pública de juegos:", e);
    }
  }

  function aplicarTextosFrecuenciaJuegos(intervalo) {
    var num = (intervalo !== undefined && intervalo !== null && Number(intervalo) > 0) ? parseInt(intervalo, 10) : 1;
    try { localStorage.setItem("grani_dias_intervalo", num); } catch (e) { }

    var elPerkTiradas = document.getElementById("promo-perk-tiradas-txt");
    if (elPerkTiradas) {
      elPerkTiradas.textContent = (num > 1) ? ("Tiradas c/" + num + " Días") : "Tiradas Diarias";
    }

    if (!GraniClubState.cliente) {
      var hgbText = document.getElementById("hgb-text");
      if (hgbText) {
        if (num > 1) {
          hgbText.innerHTML = '<b>¡Gana con GraniPoints!</b> Únete al Club, gira la <b>Ruleta Glacial</b> o juega <b>Raspa y Gana</b> cada <b>' + num + ' días</b> para acumular puntos y reclamar granizados gratis.';
        } else {
          hgbText.innerHTML = '<b>¡Gana con GraniPoints!</b> Únete al Club, gira la <b>Ruleta Glacial</b> o juega <b>Raspa y Gana</b> para acumular puntos y reclamar granizados gratis.';
        }
      }
    }
  }

  function aplicarTextosPuntosBienvenida(pts) {
    var num = (pts !== undefined && pts !== null) ? pts : 20;
    try { localStorage.setItem("grani_pts_bienvenida", num); } catch (e) { }
    var elPromoTxt = document.getElementById("promo-pts-regalo-txt");
    if (elPromoTxt) elPromoTxt.textContent = "+" + num + " GraniPoints";
    var elPerkTxt = document.getElementById("promo-perk-pts-txt");
    if (elPerkTxt) elPerkTxt.textContent = "+" + num + " pts Regalo";
    var elTabBadge = document.getElementById("tab-auth-pts-badge");
    if (elTabBadge) elTabBadge.textContent = "+" + num + " pts";
    var elBtnRegTxt = document.getElementById("btn-reg-pts-txt");
    if (elBtnRegTxt) elBtnRegTxt.textContent = num;
  }

  async function inicializarGraniClub() {
    try {
      var cachedPts = localStorage.getItem("grani_pts_bienvenida");
      aplicarTextosPuntosBienvenida(cachedPts !== null ? parseInt(cachedPts, 10) : 20);
    } catch (e) {
      aplicarTextosPuntosBienvenida(20);
    }

    try {
      var cachedIntervalo = localStorage.getItem("grani_dias_intervalo");
      aplicarTextosFrecuenciaJuegos(cachedIntervalo !== null ? parseInt(cachedIntervalo, 10) : 1);
    } catch (e) {
      aplicarTextosFrecuenciaJuegos(1);
    }

    await cargarConfigPublicaJuegos();

    // Eventos de botones abrir club
    var btnClub = document.getElementById("btn-open-graniclub");
    if (btnClub) btnClub.addEventListener("click", abrirModalGraniClub);

    var bannerHero = document.getElementById("hero-granipoints-banner");
    if (bannerHero) {
      bannerHero.addEventListener("click", function () {
        abrirModalGraniClub();
      });
    }

    if (GraniClubState.token) {
      try {
        var res = await fetch("/api/cliente/perfil", {
          headers: { "Authorization": "Bearer " + GraniClubState.token }
        });
        if (res.ok) {
          GraniClubState.cliente = await res.json();
          actualizarUIPerfilCliente();
        } else {
          // Token inválido o expirado
          GraniClubState.token = null;
          GraniClubState.cliente = null;
          localStorage.removeItem("granifresh_cliente_token");
          actualizarUIPerfilCliente();
        }
      } catch (err) {
        console.warn("Error al verificar perfil cliente:", err);
      }
    } else {
      actualizarUIPerfilCliente();
    }
  }
  window.inicializarGraniClub = inicializarGraniClub;
  window.recargarPerfilClienteSiExiste = inicializarGraniClub;

  window.irAZonaJuegosPrincipal = function () {
    cerrarModales();
    var sec = document.getElementById("seccion-juegos-vip");
    if (sec) {
      sec.style.display = "block";
      sec.scrollIntoView({ behavior: "smooth", block: "start" });
      sec.classList.add("vip-games-highlight");
      setTimeout(function () { sec.classList.remove("vip-games-highlight"); }, 2000);
      inicializarJuegosVistaPrincipal();
    }
  };

  function actualizarUIPerfilCliente() {
    var cl = GraniClubState.cliente;
    var btnClub = document.getElementById("btn-open-graniclub");
    var iconNav = document.getElementById("nav-club-icon");
    var labelNav = document.getElementById("nav-club-label");
    var badgeNav = document.getElementById("nav-points-badge");
    var badgeHeader = document.getElementById("badge-points-header");
    var viewAuth = document.getElementById("club-view-auth");
    var viewPerfil = document.getElementById("club-view-perfil");

    var heroBanner = document.getElementById("hero-granipoints-banner");
    var hgbSparkle = document.getElementById("hgb-sparkle");
    var hgbText = document.getElementById("hgb-text");
    var hgbAction = document.getElementById("hgb-action");

    if (cl) {
      document.body.classList.add("cliente-vip-activo");

      if (btnClub) btnClub.classList.add("nav-club-vip");
      if (iconNav) iconNav.textContent = "👑";
      if (labelNav) {
        var primNombre = cl.nombre ? cl.nombre.split(" ")[0] : "Mi Perfil";
        labelNav.textContent = primNombre;
      }
      var ptsTxt = (cl.granipoints || 0).toLocaleString("es-CO") + " pts";
      if (badgeNav) {
        badgeNav.style.display = "inline-block";
        badgeNav.textContent = ptsTxt;
      }
      if (badgeHeader) {
        badgeHeader.style.display = "inline-block";
        badgeHeader.textContent = ptsTxt;
      }

      // Pase VIP personalizado en el Hero
      if (heroBanner) heroBanner.classList.add("hgb-vip-mode");
      if (hgbSparkle) hgbSparkle.textContent = "👑";
      if (hgbText) {
        var primNombre = cl.nombre ? cl.nombre.split(" ")[0] : "Miembro";
        var ptsFormatted = (cl.granipoints || 0).toLocaleString("es-CO");
        hgbText.innerHTML =
          '<div class="hgb-vip-content">' +
          '<div class="hgb-vip-header">' +
          '<span class="hgb-vip-name">¡Hola, ' + escapeHtmlText(primNombre) + '!</span>' +
          '<span class="hgb-vip-badge">Socio VIP GraniClub</span>' +
          '</div>' +
          '<div class="hgb-vip-details">' +
          '<span>🪙 Saldo: <b class="hgb-vip-points">' + ptsFormatted + ' GraniPoints</b></span>' +
          '<span class="hgb-vip-games" id="hgb-vip-games-status">🎁 Ver premios & minijuegos</span>' +
          '</div>' +
          '</div>';
      }
      if (hgbAction) {
        hgbAction.className = "hgb-action hgb-action-vip";
        hgbAction.textContent = "🎁 Reclamar Premios ➔";
        hgbAction.onclick = function() { abrirModalPremios("premios"); };
      }

      if (viewAuth) viewAuth.style.display = "none";
      if (viewPerfil) viewPerfil.style.display = "block";

      var elNom = document.getElementById("cl-perfil-nombre");
      if (elNom) elNom.textContent = cl.nombre || "Cliente";

      var elTel = document.getElementById("cl-perfil-telefono");
      if (elTel) elTel.textContent = "WhatsApp: +57 " + (cl.telefono || "");

      var elPts = document.getElementById("cl-perfil-puntos");
      if (elPts) elPts.textContent = (cl.granipoints || 0).toLocaleString("es-CO");

      var elDir = document.getElementById("cl-perfil-dir-resumen");
      if (elDir) {
        var d = cl.direccionPredeterminada || "Sin dirección registrada";
        var b = cl.barrioPredeterminado ? (" (" + cl.barrioPredeterminado + ")") : "";
        elDir.textContent = d + b;
      }

      renderizarCatalogoPremiosModal();
      autoRellenarCheckoutCliente(cl);
      refrescarEstadoJuegosCliente();

    } else {
      document.body.classList.remove("cliente-vip-activo");

      if (btnClub) btnClub.classList.remove("nav-club-vip");
      if (iconNav) iconNav.textContent = "🎁";
      if (labelNav) labelNav.textContent = "Premios & Club";
      if (badgeNav) badgeNav.style.display = "none";
      if (badgeHeader) badgeHeader.style.display = "none";

      if (heroBanner) heroBanner.classList.remove("hgb-vip-mode");
      if (hgbSparkle) hgbSparkle.textContent = "🎁";
      if (hgbText) {
        var num = (GraniClubState.configPublica && GraniClubState.configPublica.diasIntervaloIntentos) || 1;
        if (num > 1) {
          hgbText.innerHTML = '<b>¡Gana con GraniPoints!</b> Únete al Club, gira la <b>Ruleta Glacial</b> o juega <b>Raspa y Gana</b> cada <b>' + num + ' días</b> para acumular puntos y reclamar premios gratis.';
        } else {
          hgbText.innerHTML = '<b>¡Gana con GraniPoints!</b> Únete al Club, gira la <b>Ruleta Glacial</b> o juega <b>Raspa y Gana</b> para acumular puntos y reclamar premios gratis.';
        }
      }
      if (hgbAction) {
        hgbAction.className = "hgb-action";
        hgbAction.textContent = "¡Ver Premios! ➔";
        hgbAction.onclick = function() { abrirModalPremios("premios"); };
      }

      if (viewAuth) viewAuth.style.display = "block";
      if (viewPerfil) viewPerfil.style.display = "none";

      renderizarTeaserPremiosAuth();
    }
  }

  // ==========================================================
  // CENTRO DE PREMIOS RECLAMABLES POR PUNTOS DE STOCK
  // ==========================================================
  window.abrirModalPremios = function (tab) {
    var modal = document.getElementById("modal-graniclub");
    if (!modal) return;
    modal.classList.add("active");
    actualizarUIPerfilCliente();
    cambiarTabModalPremios(tab || "premios");
  };

  window.cambiarTabModalPremios = function (tab) {
    var tabs = ["premios", "juegos", "historial", "cuenta"];
    tabs.forEach(function (t) {
      var btn = document.getElementById("btn-tab-" + t);
      var pane = document.getElementById("pane-" + t);
      if (btn) {
        if (t === tab) {
          btn.style.background = "linear-gradient(135deg, #FFB703, #FB8500)";
          btn.style.color = "#051A10";
        } else {
          btn.style.background = "transparent";
          btn.style.color = "#FFF";
        }
      }
      if (pane) {
        pane.style.display = (t === tab) ? "block" : "none";
      }
    });

    if (tab === "premios") {
      renderizarCatalogoPremiosModal();
    } else if (tab === "juegos") {
      cambiarTabJuegoVip("ruleta");
      if (typeof sincronizarEstadoJuegosCliente === "function") {
        sincronizarEstadoJuegosCliente();
      }
    } else if (tab === "historial") {
      if (typeof window.cargarHistorialCliente === "function") {
        window.cargarHistorialCliente();
      }
    }
  };

  window.renderizarCatalogoPremiosModal = function () {
    var cont = document.getElementById("grid-premios-catalogo-modal");
    if (!cont) return;

    var prods = (rawCatalog && rawCatalog.granizados) || [];
    var premios = prods.filter(function (g) {
      return g.esPremio === true && g.activo !== false;
    });

    if (premios.length === 0) {
      cont.innerHTML =
        '<div style="grid-column: 1/-1; text-align: center; padding: 34px 20px; background: rgba(0,0,0,0.25); border-radius: 14px; border: 1px dashed rgba(255,183,3,0.3);">' +
        '<span style="font-size: 2.2rem; display: block; margin-bottom: 8px;">🎁</span>' +
        '<strong style="color: #FFF; font-size: 0.95rem; display:block;">Catálogo de Premios en Preparación</strong>' +
        '<p style="color: var(--mut); font-size: 0.8rem; margin: 6px 0 0 0;">El administrador está configurando los productos de stock que podrás reclamar gratis con tus GraniPoints.</p>' +
        '</div>';
      return;
    }

    var cl = GraniClubState.cliente || { granipoints: 0 };
    var misPuntos = cl.granipoints || 0;
    var puntosReservados = cart.reduce(function (acc, it) {
      return acc + (it.esPremio === true ? (it.puntosCanjeados || 100) : 0);
    }, 0);
    var puntosDisponibles = Math.max(0, misPuntos - puntosReservados);

    cont.innerHTML = premios.map(function (p) {
      var ptsReq = p.puntosCanje || 100;
      var yaEnCarrito = cart.some(function (it) { return it.esPremio === true && it.id === p.id; });
      var puedeReclamar = puntosDisponibles >= ptsReq;
      var stock = p.stockDisponible !== undefined ? p.stockDisponible : 99;
      var agotoStock = stock <= 0;
      var pct = Math.min(100, Math.round((misPuntos / ptsReq) * 100));
      var img = p.imagenUrl || "/img/granifresh-logo.jpg";
      var aj = p.ajusteImagen || {};
      var fit = aj.fit || "cover";
      var zoom = aj.zoom || 1.0;
      var posX = aj.posX !== undefined ? aj.posX : 50;
      var posY = aj.posY !== undefined ? aj.posY : 50;

      var btnHtml = "";
      if (yaEnCarrito) {
        btnHtml = '<button type="button" class="premio-btn-claim" style="background:linear-gradient(135deg,#059669,#10B981);" onclick="cerrarModales(); abrirCheckout(1);">✅ En tu Carrito (Ir a Canjear)</button>';
      } else if (agotoStock) {
        btnHtml = '<button type="button" class="premio-btn-disabled" disabled>⚠️ Sin Stock Temporal</button>';
      } else if (puedeReclamar) {
        btnHtml = '<button type="button" class="premio-btn-claim" onclick="reclamarPremioCliente(\'' + p.id + '\')">🎁 Reclamar Gratis</button>';
      } else {
        var faltan = ptsReq - puntosDisponibles;
        btnHtml = '<button type="button" class="premio-btn-disabled" disabled>🔒 ' + (puntosReservados > 0 ? 'Reservados en carrito' : ('Faltan ' + faltan + ' pts')) + '</button>';
      }

      var barColor = puedeReclamar ? "linear-gradient(90deg, #10B981, #34D399)" : "linear-gradient(90deg, #FFB703, #FB8500)";

      return (
        '<div class="premio-card-item">' +
        '<div class="premio-card-img-wrap">' +
        '<img src="' + escapeHtmlText(img) + '" alt="' + escapeHtmlText(p.nombre) + '" class="premio-card-img" style="object-fit:' + fit + '; transform:scale(' + zoom + '); object-position:' + posX + '% ' + posY + '%;">' +
        '<span class="premio-stock-badge">' + (stock > 0 ? (stock + ' en stock') : 'Agotado') + '</span>' +
        '</div>' +
        '<div class="premio-card-info">' +
        '<strong class="premio-card-name">' + escapeHtmlText(p.nombre) + '</strong>' +
        '<div class="premio-card-price-row">' +
        '<span class="premio-pts-tag">⭐ ' + ptsReq + ' pts</span>' +
        '<small class="premio-free-tag">100% GRATIS</small>' +
        '</div>' +
        '<div class="premio-progress-track">' +
        '<div class="premio-progress-bar" style="background: ' + barColor + '; width: ' + pct + '%;"></div>' +
        '</div>' +
        '<div class="premio-progress-labels">' +
        '<span>' + misPuntos + ' / ' + ptsReq + ' pts</span>' +
        '<span style="color:' + (puedeReclamar ? '#34D399' : '#FFB703') + '; font-weight:800;">' + pct + '%</span>' +
        '</div>' +
        btnHtml +
        '</div>' +
        '</div>'
      );
    }).join("");
  };

  window.renderizarTeaserPremiosAuth = function () {
    var cont = document.getElementById("auth-premios-teaser");
    if (!cont) return;

    var prods = (rawCatalog && rawCatalog.granizados) || [];
    var premios = prods.filter(function (g) {
      return g.esPremio === true && g.activo !== false;
    });

    if (premios.length === 0) {
      cont.innerHTML = '<small style="color:var(--mut);">Cargando catálogo de premios...</small>';
      return;
    }

    cont.innerHTML = premios.map(function (p) {
      var img = p.imagenUrl || "/img/granifresh-logo.jpg";
      var pts = p.puntosCanje || 100;
      return (
        '<div style="flex:0 0 115px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,183,3,0.25); border-radius:10px; padding:6px; text-align:center;">' +
        '<img src="' + escapeHtmlText(img) + '" style="width:100%; height:62px; object-fit:cover; border-radius:6px; margin-bottom:4px;">' +
        '<div style="font-size:0.75rem; color:#FFF; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' + escapeHtmlText(p.nombre) + '</div>' +
        '<small style="color:#FFB703; font-weight:800; font-size:0.72rem;">⭐ ' + pts + ' pts</small>' +
        '</div>'
      );
    }).join("");
  };

  window.reclamarPremioCliente = async function (granizadoId) {
    if (!GraniClubState.token || !GraniClubState.cliente) {
      window.showToast("Inicia sesión para reclamar tu premio", "warning");
      cambiarAuthTab("login");
      return;
    }

    var prods = (rawCatalog && rawCatalog.granizados) || [];
    var p = prods.find(function (x) { return x.id === granizadoId; });
    if (!p) return;

    // Si este premio ya está en el carrito, abrir directamente el carrito sin duplicarlo
    var yaEnCarrito = cart.some(function (it) { return it.esPremio === true && it.id === granizadoId; });
    if (yaEnCarrito) {
      window.showToast("Ya tienes \"" + p.nombre + "\" en tu carrito listo para canjear 🎁", "info");
      cerrarModales();
      setTimeout(function () { abrirCheckout(1); }, 200);
      return;
    }

    var ptsReq = p.puntosCanje || 100;
    var puntosReservados = cart.reduce(function (acc, it) {
      return acc + (it.esPremio === true ? (it.puntosCanjeados || 100) : 0);
    }, 0);
    var puntosDisponibles = Math.max(0, (GraniClubState.cliente.granipoints || 0) - puntosReservados);

    if (puntosDisponibles < ptsReq) {
      window.showToast("Puntos insuficientes (recuerda los puntos reservados por premios en tu carrito)", "warning");
      return;
    }

    if (!confirm("¿Deseas agregar \"" + p.nombre + "\" (1 granizado gratis por " + ptsReq + " GraniPoints) a tu carrito?\n\nTus puntos solo se descontarán cuando presiones \"Canjear Premio\" al finalizar.")) {
      return;
    }

    try {
      // Validar stock y saldo en vivo en el servidor SIN descontar puntos todavía
      var res = await fetch("/api/cliente/reclamar-premio", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + GraniClubState.token
        },
        body: JSON.stringify({ granizadoId: granizadoId })
      });

      var data = await res.json();
      if (!res.ok || !data.exito) {
        window.showToast(data.error || "No se pudo reclamar el premio", "error");
        return;
      }

      // Sincronizar saldo real (aún sin descontar: se consumen al confirmar el canje final)
      if (typeof data.saldoPuntos === "number") {
        GraniClubState.cliente.granipoints = data.saldoPuntos;
        actualizarUIPerfilCliente();
      }

      // Agregar al carrito como premio fijo de 1 unidad ($0 COP)
      var itemPremio = {
        id: p.id,
        n: p.nombre + " 🎁 (Premio)",
        nombre: p.nombre + " 🎁 (Premio)",
        tamano: "12oz",
        p: 0,
        precio: 0,
        precioOriginal: p.precioBase || 13000,
        qty: 1,
        cantidad: 1,
        escarchado: "Natural",
        toppings: [],
        notas: "🎁 PREMIO RECLAMADO CON PUNTOS (GRATIS)",
        esPremio: true,
        puntosCanjeados: data.puntosCanjeados || ptsReq,
        img: p.imagenUrl || ""
      };

      cart.push(itemPremio);
      upd();
      renderizarCatalogoPremiosModal();

      if (typeof lanzarConfetiCelebracion === "function") {
        lanzarConfetiCelebracion();
      }

      window.showToast("🎁 \"" + p.nombre + "\" añadido al carrito. Tus " + (data.puntosCanjeados || ptsReq) + " pts se descontarán al confirmar el canje.", "success");

      // Cerrar modal de premios y abrir el carrito con el premio de inmediato
      cerrarModales();
      setTimeout(function () {
        abrirCheckout(1);
      }, 250);

    } catch (e) {
      console.error("Error al reclamar premio:", e);
      window.showToast("Error de conexión al reclamar el premio", "error");
    }
  };

  window.sincronizarEstadoJuegosCliente = async function () {
    await refrescarEstadoJuegosCliente();
    if (typeof inicializarJuegosVistaPrincipal === "function") {
      await inicializarJuegosVistaPrincipal();
    }
  };

  async function refrescarEstadoJuegosCliente() {
    if (!GraniClubState.token) return;
    try {
      var res = await fetch("/api/cliente/juegos/estado", {
        headers: { "Authorization": "Bearer " + GraniClubState.token }
      });
      if (res.ok) {
        var est = await res.json();
        GraniClubState.estadoJuegos = est;

        var num = (GraniClubState.configPublica && GraniClubState.configPublica.diasIntervaloIntentos) || (est.diasIntervaloIntentos || 1);
        var cicloTxt = num > 1 ? ("cada " + num + " días") : "hoy";

        var totG = est.totalGirosDisponibles || 0;
        var totR = est.totalRaspasDisponibles || 0;
        var totT = totG + totR;

        var bRul = document.getElementById("badge-giros-disp");
        if (bRul) {
          var noDispRul = num > 1 ? ("0 giros (c/" + num + "d)") : "0 giros hoy";
          bRul.textContent = totG > 0 ? (totG + " disponible" + (totG > 1 ? "s" : "")) : noDispRul;
          bRul.className = "cgc-badge" + (totG > 0 ? " available" : "");
        }

        var bRas = document.getElementById("badge-raspas-disp");
        if (bRas) {
          var noDispRas = num > 1 ? ("0 raspas (c/" + num + "d)") : "0 raspas hoy";
          bRas.textContent = totR > 0 ? (totR + " disponible" + (totR > 1 ? "s" : "")) : noDispRas;
          bRas.className = "cgc-badge" + (totR > 0 ? " available" : "");
        }

        var bModalResumen = document.getElementById("badge-juegos-modal-resumen");
        if (bModalResumen) {
          if (totT > 0) {
            bModalResumen.textContent = totT + " partida" + (totT > 1 ? "s" : "") + " disponible" + (totT > 1 ? "s " : " ") + cicloTxt;
            bModalResumen.style.color = "#FFE600";
          } else {
            bModalResumen.textContent = "Ruleta y Raspa activos en pantalla principal";
            bModalResumen.style.color = "#A7F3D0";
          }
        }

        var cntR = document.getElementById("tab-counter-ruleta");
        if (cntR) cntR.textContent = totG;
        var cntP = document.getElementById("tab-counter-raspa");
        if (cntP) cntP.textContent = totR;

        var txtIntRul = document.getElementById("ruleta-intentos-txt");
        if (txtIntRul) {
          txtIntRul.textContent = "Giros disponibles: " + totG;
        }

        var btnSpin = document.getElementById("btn-spin-wheel");
        if (btnSpin && !GraniClubState.ruletaGirando) {
          btnSpin.disabled = totG <= 0;
          btnSpin.style.opacity = totG <= 0 ? "0.5" : "1";
        }

        var txtIntRas = document.getElementById("raspa-intentos-txt");
        if (txtIntRas) {
          txtIntRas.textContent = "Raspas disponibles: " + totR;
        }

        var cntR = document.getElementById("tab-counter-ruleta");
        if (cntR) cntR.textContent = totG;
        var cntP = document.getElementById("tab-counter-raspa");
        if (cntP) cntP.textContent = totR;

        var btnRas = document.getElementById("btn-iniciar-raspa");
        if (btnRas && (!GraniClubState.raspaPremioActual || GraniClubState.raspaCompletado)) {
          btnRas.disabled = totR <= 0;
          btnRas.style.opacity = totR <= 0 ? "0.5" : "1";
          btnRas.textContent = totR > 0 ? "❄️ ¡NUEVA TARJETA RASPA!" : "❄️ ¡Sin más raspadas hoy!";
        }

        var hgbGames = document.getElementById("hgb-vip-games-status");
        if (hgbGames) {
          if (totT > 0) {
            hgbGames.innerHTML = "🎯 <b>" + totT + " tirada" + (totT > 1 ? "s" : "") + " disponible" + (totT > 1 ? "s " : " ") + cicloTxt + "</b>";
            hgbGames.style.color = "#FFE600";
          } else {
            hgbGames.innerHTML = "🎁 Ver premios & historial";
            hgbGames.style.color = "#34D399";
          }
        }
      }
    } catch (e) {
      console.warn("Error al cargar estado de juegos:", e);
    }
  }

  window.abrirModalGraniClub = function () {
    var modal = document.getElementById("modal-graniclub");
    if (modal) modal.classList.add("active");
    if (GraniClubState.cliente) {
      actualizarUIPerfilCliente();
      cargarHistorialCliente();
    }
  };

  window.cambiarAuthTab = function (tab) {
    var btnL = document.getElementById("tab-auth-login");
    var btnR = document.getElementById("tab-auth-registro");
    var formL = document.getElementById("form-cliente-login");
    var formR = document.getElementById("form-cliente-registro");

    if (tab === "registro") {
      if (btnL) btnL.classList.remove("active");
      if (btnR) btnR.classList.add("active");
      if (formL) formL.style.display = "none";
      if (formR) formR.style.display = "block";
      setTimeout(function () {
        if (window.inicializarMapaRegistroCliente) window.inicializarMapaRegistroCliente();
      }, 150);
    } else {
      if (btnR) btnR.classList.remove("active");
      if (btnL) btnL.classList.add("active");
      if (formR) formR.style.display = "none";
      if (formL) formL.style.display = "block";
    }
  };

  var clienteRegMap = null;
  var clienteRegMarker = null;
  var regGeocodeTimer = null;

  window.inicializarMapaRegistroCliente = function () {
    var mapContainer = document.getElementById("mapa-registro-cliente");
    if (!mapContainer || typeof L === "undefined") return;

    var lat = parseFloat(document.getElementById("cl-reg-lat") ? document.getElementById("cl-reg-lat").value : "10.4075") || 10.4075;
    var lng = parseFloat(document.getElementById("cl-reg-lng") ? document.getElementById("cl-reg-lng").value : "-75.5255") || -75.5255;

    if (!clienteRegMap) {
      clienteRegMap = L.map("mapa-registro-cliente", {
        center: [lat, lng],
        zoom: 15,
        scrollWheelZoom: true
      });

      L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        maxZoom: 20,
        attribution: "Leaflet | &copy; Google Maps"
      }).addTo(clienteRegMap);

      clienteRegMarker = L.marker([lat, lng], { draggable: true }).addTo(clienteRegMap);

      clienteRegMarker.bindPopup('<b style="color:#00B4D8;">📍 Tu Ubicación de Entrega</b><br><small>Arrastra este pin para marcar tu casa exacta</small>').openPopup();

      clienteRegMarker.on("dragend", function (e) {
        var pos = e.target.getLatLng();
        var elLat = document.getElementById("cl-reg-lat");
        var elLng = document.getElementById("cl-reg-lng");
        if (elLat) elLat.value = pos.lat.toFixed(6);
        if (elLng) elLng.value = pos.lng.toFixed(6);
        reverseGeocodeRegistro(pos.lat, pos.lng);
      });

      clienteRegMap.on("click", function (e) {
        clienteRegMarker.setLatLng(e.latlng);
        var elLat = document.getElementById("cl-reg-lat");
        var elLng = document.getElementById("cl-reg-lng");
        if (elLat) elLat.value = e.latlng.lat.toFixed(6);
        if (elLng) elLng.value = e.latlng.lng.toFixed(6);
        reverseGeocodeRegistro(e.latlng.lat, e.latlng.lng);
      });

      // Escuchar cambios de escritura en los campos de Dirección y Barrio para mover el pin automáticamente
      var inpDir = document.getElementById("cl-reg-dir");
      var inpBar = document.getElementById("cl-reg-barrio");
      var onDirInput = function () {
        if (isReverseGeocodingRegistro) return;
        clearTimeout(regGeocodeTimer);
        regGeocodeTimer = setTimeout(function () {
          geocodificarDireccionRegistro();
        }, 550);
      };
      if (inpDir) inpDir.addEventListener("input", onDirInput);
      if (inpBar) inpBar.addEventListener("input", onDirInput);
    } else {
      clienteRegMap.setView([lat, lng], 15);
      clienteRegMarker.setLatLng([lat, lng]);
    }

    setTimeout(function () {
      if (clienteRegMap) clienteRegMap.invalidateSize();
    }, 250);
  };

  var isReverseGeocodingRegistro = false;

  async function geocodificarDireccionRegistro() {
    var dir = document.getElementById("cl-reg-dir") ? document.getElementById("cl-reg-dir").value.trim() : "";
    var bar = document.getElementById("cl-reg-barrio") ? document.getElementById("cl-reg-barrio").value.trim() : "";
    if (!dir && !bar) return;

    var query = dir + (bar ? ", " + bar : "") + ", Cartagena, Colombia";
    try {
      var url = "https://nominatim.openstreetmap.org/search?format=json&q=" + encodeURIComponent(query) + "&limit=1";
      var res = await fetch(url, { headers: { "Accept-Language": "es" } });
      if (res.ok) {
        var data = await res.json();
        if (data && data.length > 0) {
          var lat = parseFloat(data[0].lat);
          var lon = parseFloat(data[0].lon);
          var elLat = document.getElementById("cl-reg-lat");
          var elLng = document.getElementById("cl-reg-lng");
          if (elLat) elLat.value = lat.toFixed(6);
          if (elLng) elLng.value = lon.toFixed(6);
          if (clienteRegMap && clienteRegMarker) {
            clienteRegMap.setView([lat, lon], 16);
            clienteRegMarker.setLatLng([lat, lon]);
            clienteRegMarker.setPopupContent('<b style="color:#00B4D8;">📍 ' + escapeHtmlText(dir) + '</b><br><small>Barrio: ' + escapeHtmlText(bar) + '</small>').openPopup();
          }
        }
      }
    } catch (e) {
      console.warn("Geocodificación registro error:", e);
    }
  }

  async function reverseGeocodeRegistro(lat, lng) {
    try {
      var url = "https://nominatim.openstreetmap.org/reverse?format=json&lat=" + lat + "&lon=" + lng;
      var res = await fetch(url, { headers: { "Accept-Language": "es" } });
      if (res.ok) {
        var data = await res.json();
        if (data) {
          var addr = data.address || {};
          // Extraer la vía principal y número
          var via = addr.road || addr.pedestrian || addr.footway || addr.street || addr.avenue || "";
          var num = addr.house_number ? " #" + addr.house_number : "";
          var dirTexto = "";
          if (via) {
            dirTexto = (via + num).trim();
          } else if (data.display_name) {
            var partes = data.display_name.split(",");
            dirTexto = partes[0] ? partes[0].trim() : "";
          }

          // Extraer el barrio o sector
          var barrioTexto = addr.suburb || addr.neighbourhood || addr.residential || addr.quarter || addr.city_district || "";
          if (!barrioTexto && data.display_name) {
            var partes = data.display_name.split(",");
            if (partes.length > 1) barrioTexto = partes[1].trim();
          }

          var inpDir = document.getElementById("cl-reg-dir");
          var inpBar = document.getElementById("cl-reg-barrio");

          isReverseGeocodingRegistro = true;
          if (inpDir && dirTexto) {
            inpDir.value = dirTexto;
            inpDir.dispatchEvent(new Event('input', { bubbles: true }));
          }
          if (inpBar && barrioTexto) {
            inpBar.value = barrioTexto;
            inpBar.dispatchEvent(new Event('input', { bubbles: true }));
          }
          setTimeout(function () {
            isReverseGeocodingRegistro = false;
          }, 350);

          if (clienteRegMarker) {
            clienteRegMarker.setPopupContent(
              '<b style="color:#00B4D8;">📍 ' + escapeHtmlText(dirTexto || "Ubicación fijada") + '</b><br>' +
              '<small style="color:#10B981; font-weight:700;">Barrio: ' + escapeHtmlText(barrioTexto || "Cartagena") + '</small>'
            ).openPopup();
          }
        }
      }
    } catch (e) {
      console.warn("Error en reverseGeocodeRegistro:", e);
    }
  }

  window.obtenerUbicacionGPSRegistro = function (elBtn) {
    var btn = elBtn || (window.event && window.event.target ? window.event.target.closest("button") : null);
    var oldText = btn ? btn.innerHTML : "📍 Usar mi GPS";
    if (btn) {
      btn.innerHTML = "⏳ Conectando GPS...";
      btn.disabled = true;
    }

    function restaurarBoton() {
      if (btn) {
        btn.innerHTML = oldText;
        btn.disabled = false;
      }
    }

    if (!navigator.geolocation) {
      restaurarBoton();
      if (window.showToast) window.showToast("Tu navegador no soporta GPS. Escribe tu dirección manualmente 📝", "warning");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      function (pos) {
        var lat = pos.coords.latitude;
        var lng = pos.coords.longitude;
        var elLat = document.getElementById("cl-reg-lat");
        var elLng = document.getElementById("cl-reg-lng");
        if (elLat) elLat.value = Number(lat).toFixed(6);
        if (elLng) elLng.value = Number(lng).toFixed(6);
        if (clienteRegMap && clienteRegMarker) {
          clienteRegMap.setView([lat, lng], 17);
          clienteRegMarker.setLatLng([lat, lng]);
          clienteRegMarker.setPopupContent('<b style="color:#10B981;">📍 Tu Ubicación GPS Real</b>').openPopup();
          clienteRegMap.invalidateSize();
        }
        reverseGeocodeRegistro(lat, lng);
        if (btn) {
          btn.innerHTML = "✅ ¡Ubicado!";
          setTimeout(function () {
            btn.innerHTML = oldText;
            btn.disabled = false;
          }, 2200);
        }
        if (window.showToast) window.showToast("Ubicación GPS establecida con éxito 🎯", "success");
      },
      function (err) {
        restaurarBoton();
        if (err.code === 1) {
          if (window.showToast) window.showToast("Permiso de GPS no concedido. Por favor escribe tu dirección 📝", "warning");
        } else {
          if (window.showToast) window.showToast("No pudimos conectar con el GPS. Por favor escribe tu dirección 📝", "info");
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  window.registrarCliente = async function (e) {
    e.preventDefault();
    var nombre = document.getElementById("cl-reg-nombre").value.trim();
    var telefono = document.getElementById("cl-reg-tel").value.trim();
    var contrasena = document.getElementById("cl-reg-pass").value;
    var direccion = document.getElementById("cl-reg-dir").value.trim();
    var barrio = document.getElementById("cl-reg-barrio") ? document.getElementById("cl-reg-barrio").value.trim() : "";
    var indicaciones = document.getElementById("cl-reg-indicaciones") ? document.getElementById("cl-reg-indicaciones").value.trim() : "";
    var latitud = parseFloat(document.getElementById("cl-reg-lat") ? document.getElementById("cl-reg-lat").value : "10.4075") || 10.4075;
    var longitud = parseFloat(document.getElementById("cl-reg-lng") ? document.getElementById("cl-reg-lng").value : "-75.5255") || -75.5255;

    if (!nombre || !telefono || !contrasena || !direccion || !barrio || !indicaciones) {
      window.showToast("Por favor completa todos los campos obligatorios.", "error");
      return;
    }

    try {
      var res = await fetch("/api/cliente/auth/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombre,
          telefono: telefono,
          contrasena: contrasena,
          direccion: direccion,
          barrio: barrio,
          indicaciones: indicaciones,
          latitud: latitud,
          longitud: longitud
        })
      });
      var data = await res.json();
      if (!res.ok || !data.exito) {
        window.showToast(data.mensaje || "Error al crear la cuenta", "error");
        return;
      }

      GraniClubState.token = data.token;
      GraniClubState.cliente = data.cliente;
      localStorage.setItem("granifresh_cliente_token", data.token);

      // Auto rellenar checkout con los datos del perfil (incluyendo barrio + dirección completa)
      autoRellenarCheckoutCliente(data.cliente, true);

      var ptsRegalo = (GraniClubState.configPublica && GraniClubState.configPublica.puntosBienvenidaRegistro) || 20;
      window.showToast("¡Bienvenido al Club GraniPoints! 🎉 Has recibido " + ptsRegalo + " puntos de regalo.", "success");
      lanzarConfetiCelebracion();
      actualizarUIPerfilCliente();
      sincronizarCheckoutGraniPoints();

    } catch (err) {
      console.error("Error al registrar cliente:", err);
      window.showToast("Error de conexión al servidor.", "error");
    }
  };

  window.loginCliente = async function (e) {
    e.preventDefault();
    var telefono = document.getElementById("cl-login-tel").value.trim();
    var contrasena = document.getElementById("cl-login-pass").value;

    try {
      var res = await fetch("/api/cliente/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telefono: telefono, contrasena: contrasena })
      });
      var data = await res.json();
      if (!res.ok || !data.exito) {
        window.showToast(data.mensaje || "Número o contraseña incorrectos.", "error");
        return;
      }

      GraniClubState.token = data.token;
      GraniClubState.cliente = data.cliente;
      localStorage.setItem("granifresh_cliente_token", data.token);

      // Auto rellenar checkout con los datos del perfil
      autoRellenarCheckoutCliente(data.cliente, true);

      window.showToast("¡Hola de nuevo " + (data.cliente.nombre ? data.cliente.nombre.split(" ")[0] : "") + "! 🥤", "success");
      actualizarUIPerfilCliente();

    } catch (err) {
      console.error("Error al iniciar sesión:", err);
      window.showToast("Error al conectar con el servidor.", "error");
    }
  };

  window.cerrarSesionCliente = function () {
    GraniClubState.token = null;
    GraniClubState.cliente = null;
    GraniClubState.puntosAUsar = 0;
    GraniClubState.descuentoCalculado = 0;
    localStorage.removeItem("granifresh_cliente_token");
    actualizarUIPerfilCliente();
    actualizarValoresTotales();

    // Limpiar campos de checkout al cerrar sesión
    var elN = document.getElementById("checkout-nombre"); if (elN) elN.value = "";
    var elT = document.getElementById("checkout-telefono"); if (elT) elT.value = "";
    var elD = document.getElementById("checkout-direccion"); if (elD) elD.value = "";
    var elI = document.getElementById("checkout-indicaciones"); if (elI) elI.value = "";

    window.showToast("Sesión cerrada correctamente.", "info");
  };

  window.cargarHistorialCliente = async function () {
    var cont = document.getElementById("cl-historial-lista");
    if (!cont || !GraniClubState.token) return;

    try {
      var res = await fetch("/api/cliente/historial-puntos", {
        headers: { "Authorization": "Bearer " + GraniClubState.token }
      });
      if (!res.ok) return;
      var lista = await res.json();

      if (!lista || lista.length === 0) {
        cont.innerHTML = '<small style="color:var(--mut); text-align:center; padding:10px;">Aún no registras movimientos de puntos.</small>';
        return;
      }

      cont.innerHTML = lista.map(function (t) {
        var fechaStr = t.fecha ? new Date(t.fecha).toLocaleDateString("es-CO", { day: "2-digit", month: "short" }) : "";
        var esPos = t.puntos >= 0;
        var ptsColor = esPos ? "#10B981" : "#EF4444";
        var signo = esPos ? "+" : "";

        return `
          <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.03); padding:8px 10px; border-radius:8px; border:1px solid rgba(255,255,255,0.05);">
            <div>
              <div style="font-size:0.82rem; font-weight:700; color:#FFF;">${escapeHtmlText(t.motivo || t.tipo)}</div>
              <small style="color:var(--mut); font-size:0.72rem;">${fechaStr}</small>
            </div>
            <strong style="color:${ptsColor}; font-size:0.95rem;">${signo}${t.puntos}</strong>
          </div>
        `;
      }).join("");

    } catch (e) {
      console.warn("Error cargando historial de puntos:", e);
    }
  };

  // ==========================================
  // ZONA DE MINIJUEGOS VIP (VISTA PRINCIPAL)
  // ==========================================
  window.cambiarTabJuegoVip = function (tab) {
    var grid = document.querySelector(".vip-games-grid");
    if (grid) {
      grid.setAttribute("data-active-tab", tab);
    }
    var cardR = document.getElementById("card-game-ruleta");
    var cardP = document.getElementById("card-game-raspa");
    if (cardR && cardP) {
      if (tab === "ruleta") {
        cardR.style.display = "block";
        cardP.style.display = "none";
      } else {
        cardR.style.display = "none";
        cardP.style.display = "block";
      }
    }
    var btnR = document.getElementById("tab-btn-ruleta");
    var btnP = document.getElementById("tab-btn-raspa");
    if (btnR && btnP) {
      if (tab === "ruleta") {
        btnR.classList.add("active");
        btnP.classList.remove("active");
      } else {
        btnR.classList.remove("active");
        btnP.classList.add("active");
      }
    }
    if (tab === "raspa") {
      setTimeout(function () {
        if (!GraniClubState.raspaPremioActual || GraniClubState.raspaCompletado) {
          prepararCanvasRaspaInicial();
        }
      }, 50);
    } else {
      setTimeout(function () {
        var est = GraniClubState.estadoJuegos;
        var sectores = (est && est.premiosRuleta) || (GraniClubState.configPublica && GraniClubState.configPublica.premiosRuleta) || [];
        dibujarRuletaGlacial(sectores, GraniClubState.ruletaAnguloActual || 0);
      }, 50);
    }
  };

  window.abrirRuletaGlacial = function () {
    irAZonaJuegosPrincipal();
    cambiarTabJuegoVip("ruleta");
  };

  window.abrirRaspaGlacial = function () {
    irAZonaJuegosPrincipal();
    cambiarTabJuegoVip("raspa");
  };

  window.inicializarJuegosVistaPrincipal = async function () {
    if (!GraniClubState.cliente) return;
    await refrescarEstadoJuegosCliente();
    var est = GraniClubState.estadoJuegos;
    var sectores = (est && est.premiosRuleta) || (GraniClubState.configPublica && GraniClubState.configPublica.premiosRuleta) || [];

    dibujarRuletaGlacial(sectores, GraniClubState.ruletaAnguloActual || 0);

    var txtInt = document.getElementById("ruleta-intentos-txt");
    var totGiros = (est && est.totalGirosDisponibles) || 0;
    if (txtInt) txtInt.textContent = "Giros disponibles: " + totGiros;

    var btnSpin = document.getElementById("btn-spin-wheel");
    if (btnSpin && !GraniClubState.ruletaGirando) {
      btnSpin.disabled = totGiros <= 0;
      btnSpin.style.opacity = totGiros <= 0 ? "0.5" : "1";
    }

    var txtRaspa = document.getElementById("raspa-intentos-txt");
    var totRaspas = (est && est.totalRaspasDisponibles) || 0;
    if (txtRaspa) txtRaspa.textContent = "Raspas disponibles: " + totRaspas;

    var btnRaspa = document.getElementById("btn-iniciar-raspa");
    if (btnRaspa && (!GraniClubState.raspaPremioActual || GraniClubState.raspaCompletado)) {
      btnRaspa.disabled = totRaspas <= 0;
      btnRaspa.style.opacity = totRaspas <= 0 ? "0.5" : "1";
      btnRaspa.textContent = totRaspas > 0 ? "❄️ ¡NUEVA TARJETA RASPA!" : "❄️ ¡Sin más raspadas hoy!";
    }

    if (!GraniClubState.raspaPremioActual || GraniClubState.raspaCompletado) {
      prepararCanvasRaspaInicial();
    }
  };

  function dibujarRuletaGlacial(sectores, anguloRad) {
    var canvas = document.getElementById("canvas-ruleta");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var width = canvas.width;
    var height = canvas.height;
    var cx = width / 2;
    var cy = height / 2;
    var radius = cx - 10;
    var numSectores = sectores.length || 8;
    var arc = (2 * Math.PI) / numSectores;

    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(anguloRad);

    // Gajos de la ruleta
    for (var i = 0; i < numSectores; i++) {
      var sAngle = i * arc;
      var eAngle = sAngle + arc;
      var sec = sectores[i] || {};

      // Segmento
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, sAngle, eAngle);
      ctx.closePath();
      ctx.fillStyle = sec.color || (i % 2 === 0 ? "#FFB703" : "#10B981");
      ctx.fill();

      // Borde y separador del gajo
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(5, 26, 16, 0.85)";
      ctx.stroke();

      // Línea de brillo radial interno
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sAngle) * radius, Math.sin(sAngle) * radius);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Texto de alta legibilidad con contorno negro
      ctx.save();
      ctx.rotate(sAngle + arc / 2);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";

      var tit = sec.titulo || ("+" + (sec.puntos || 10));
      ctx.font = "800 13px 'Outfit', sans-serif";

      // Contorno oscuro para legibilidad 100% sobre cualquier color
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "rgba(5, 26, 16, 0.95)";
      ctx.strokeText(tit, radius - 22, 0);

      // Relleno blanco brillante
      ctx.fillStyle = (sec.tipo === "VACIO") ? "#E2E8F0" : "#FFFFFF";
      ctx.fillText(tit, radius - 22, 0);

      ctx.restore();
    }

    // Aro exterior dorado decorativo con remaches
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#FFB703";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius + 2.5, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#051A10";
    ctx.stroke();

    // Remaches metálicos en el perímetro
    for (var j = 0; j < numSectores; j++) {
      var dotAngle = j * arc;
      var dotX = Math.cos(dotAngle) * radius;
      var dotY = Math.sin(dotAngle) * radius;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 3, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#051A10";
      ctx.stroke();
    }

    ctx.restore();
  }

  window.ejecutarGiroRuleta = async function () {
    if (GraniClubState.ruletaGirando) return;
    if (!GraniClubState.cliente) {
      abrirModalGraniClub();
      return;
    }
    var btn = document.getElementById("btn-spin-wheel");
    if (btn) btn.disabled = true;

    try {
      var res = await fetch("/api/cliente/juegos/ruleta/girar", {
        method: "POST",
        headers: { "Authorization": "Bearer " + GraniClubState.token }
      });
      var data = await res.json();
      if (!res.ok || !data.exito) {
        window.showToast(data.mensaje || "No tienes más giros disponibles hoy.", "info");
        if (btn) btn.disabled = false;
        return;
      }

      GraniClubState.ruletaGirando = true;
      var sectores = GraniClubState.estadoJuegos ? GraniClubState.estadoJuegos.premiosRuleta : [];
      var numSectores = sectores.length || 8;
      var arc = (2 * Math.PI) / numSectores;

      // Calcular ángulo final para que el sector ganador quede en la aguja (arriba = 270 grados = 1.5 * PI)
      var indiceGanador = data.indiceSector || 0;
      var anguloSectorCentro = (indiceGanador * arc) + (arc / 2);
      var anguloAguja = 1.5 * Math.PI;
      var anguloDestino = (anguloAguja - anguloSectorCentro) + (Math.PI * 2 * 6); // 6 vueltas completas

      var anguloInicial = GraniClubState.ruletaAnguloActual || 0;
      var distancia = anguloDestino - (anguloInicial % (Math.PI * 2));
      var duracion = 4200; // 4.2 segundos
      var inicio = null;

      function animar(timestamp) {
        if (!inicio) inicio = timestamp;
        var progreso = (timestamp - inicio) / duracion;

        if (progreso < 1) {
          // Curva cubic ease-out
          var t = 1 - Math.pow(1 - progreso, 3);
          var anguloActual = anguloInicial + (distancia * t);
          dibujarRuletaGlacial(sectores, anguloActual);
          requestAnimationFrame(animar);
        } else {
          GraniClubState.ruletaAnguloActual = anguloInicial + distancia;
          dibujarRuletaGlacial(sectores, GraniClubState.ruletaAnguloActual);
          GraniClubState.ruletaGirando = false;

          // Actualizar puntos
          if (GraniClubState.cliente) {
            GraniClubState.cliente.granipoints = data.saldoActual;
            actualizarUIPerfilCliente();
          }

          // Mostrar resultado
          var resBox = document.getElementById("ruleta-result-box");
          var resIcon = document.getElementById("ruleta-res-icon");
          var resTitle = document.getElementById("ruleta-res-title");
          var resDesc = document.getElementById("ruleta-res-desc");

          if (resBox && resTitle && resDesc) {
            if (resIcon) resIcon.textContent = data.premio ? (data.premio.icono || "🎉") : "🎉";
            resTitle.textContent = data.premio ? data.premio.titulo : "¡Felicidades!";
            resDesc.textContent = data.mensaje;
            resBox.style.display = "block";
          }

          var txtInt = document.getElementById("ruleta-intentos-txt");
          var intRest = data.intentosRestantes || 0;
          if (txtInt) txtInt.textContent = "Giros disponibles: " + intRest;

          if (btn) {
            btn.disabled = intRest <= 0;
            btn.style.opacity = intRest <= 0 ? "0.5" : "1";
          }

          if (data.puntosGanados > 0) {
            lanzarConfetiCelebracion();
          }
        }
      }

      requestAnimationFrame(animar);

    } catch (err) {
      console.error("Error al girar ruleta:", err);
      GraniClubState.ruletaGirando = false;
      if (btn) btn.disabled = false;
    }
  };

  window.continuarDespuesDeRuleta = function () {
    var resBox = document.getElementById("ruleta-result-box");
    if (resBox) resBox.style.display = "none";
    refrescarEstadoJuegosCliente();
  };

  // ==========================================
  // RASPA Y GANA GLACIAL INTERACTIVO
  // ==========================================
  var logoRaspaImg = new Image();
  // Carga de imagen con origen estándar sin flag de crossOrigin para evitar bloqueos CORS
  logoRaspaImg.src = "/img/granifresh-logo.jpg";
  logoRaspaImg.onload = function () {
    var canvas = document.getElementById("canvas-raspa");
    if (canvas && !GraniClubState.raspaPremioActual) {
      prepararCanvasRaspaInicial();
    }
  };

  function renderSuperficieRaspa(ctx, modo) {
    var w = 620;
    var h = 440;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";

    // Fondo tropical con degradado rico en contraste y brillo
    var grad = ctx.createLinearGradient(0, 0, w, h);
    if (modo === "agotado") {
      grad.addColorStop(0, "#052014");
      grad.addColorStop(0.5, "#0A3320");
      grad.addColorStop(1, "#12472F");
    } else {
      grad.addColorStop(0, "#033B26");
      grad.addColorStop(0.28, "#059669");
      grad.addColorStop(0.68, "#D97706");
      grad.addColorStop(1, "#FFB703");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Destellos y micro-estrellas doradas y frutales
    ctx.fillStyle = modo === "agotado" ? "rgba(255, 255, 255, 0.18)" : "rgba(255, 255, 255, 0.35)";
    for (var i = 0; i < 90; i++) {
      ctx.beginPath();
      var px = ((i * 47) % (w - 30)) + 15;
      var py = ((i * 31) % (h - 30)) + 15;
      ctx.arc(px, py, (i % 3) + 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Marco interior dorado reflectivo
    ctx.strokeStyle = modo === "agotado" ? "rgba(148, 163, 184, 0.3)" : "rgba(255, 230, 0, 0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 16, w - 32, h - 32);

    // Cálculos de centrado matemático exacto
    var logoSize = 88;
    var logoRadius = logoSize / 2;
    var totalContentHeight = logoSize + 120;
    var startY = Math.max(16, Math.round((h - totalContentHeight) / 2));

    var logoX = Math.round((w - logoSize) / 2);
    var logoY = startY;

    // Dibujar logo circular con borde dorado reflectivo
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, logoY + logoRadius, logoRadius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    if (logoRaspaImg.complete && logoRaspaImg.naturalWidth > 0) {
      ctx.drawImage(logoRaspaImg, logoX, logoY, logoSize, logoSize);
    } else {
      ctx.fillStyle = "#FFB703";
      ctx.fillRect(logoX, logoY, logoSize, logoSize);
      ctx.fillStyle = "#042013";
      ctx.font = "bold 38px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🍃", w / 2, logoY + logoRadius);
    }
    ctx.restore();

    // Borde circular dorado con resplandor
    ctx.lineWidth = 5;
    ctx.strokeStyle = modo === "agotado" ? "#94A3B8" : "#FFB703";
    ctx.shadowColor = modo === "agotado" ? "rgba(0, 0, 0, 0.5)" : "rgba(255, 183, 3, 0.85)";
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.restore();

    // Textos oficiales Granifresh centrados con sombra de alto contraste
    ctx.save();
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;

    // Marca Granifresh
    ctx.fillStyle = modo === "agotado" ? "#94A3B8" : "#FFE600";
    ctx.font = "900 22px 'Fredoka', 'Outfit', sans-serif";
    ctx.fillText("GRANIFRESH OFICIAL", w / 2, logoY + logoSize + 30);

    // Título Raspa y Gana
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 36px 'Fredoka', 'Outfit', sans-serif";
    if (modo === "agotado") {
      ctx.fillText("¡VUELVE MAÑANA!", w / 2, logoY + logoSize + 70);
    } else {
      ctx.fillText("¡RASPA Y GANA!", w / 2, logoY + logoSize + 70);
    }

    // Subtítulo según modo
    ctx.fillStyle = modo === "agotado" ? "#E2E8F0" : "#A7F3D0";
    ctx.font = "bold 21px 'Outfit', sans-serif";
    if (modo === "activo") {
      ctx.fillText("✨ ¡Frota con tu dedo o cursor! ✨", w / 2, logoY + logoSize + 104);
    } else if (modo === "agotado") {
      ctx.fillText("Has usado tus raspadas de hoy ✨", w / 2, logoY + logoSize + 104);
    } else {
      ctx.fillText("Toca 'NUEVA TARJETA' para raspar", w / 2, logoY + logoSize + 104);
    }
    ctx.restore();
    ctx.restore();
  }

  function prepararCanvasRaspaInicial() {
    var canvas = document.getElementById("canvas-raspa");
    if (!canvas) return;

    // Forzar resolución nativa Retina HD fija (nunca 0)
    canvas.width = 620;
    canvas.height = 440;

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var est = GraniClubState.estadoJuegos;
    var tot = (est && est.totalRaspasDisponibles) || 0;
    var modo = tot <= 0 ? "agotado" : "inicial";

    renderSuperficieRaspa(ctx, modo);

    // Si hace clic sobre el canvas sin partida activa y tiene intentos, iniciar automáticamente
    canvas.onclick = function () {
      if (tot > 0 && !GraniClubState.raspaPremioActual) {
        iniciarNuevaPartidaRaspa();
      }
    };
  }

  window.iniciarNuevaPartidaRaspa = async function () {
    if (!GraniClubState.cliente) {
      abrirModalGraniClub();
      return;
    }

    // Respaldo de seguridad: si había una partida abierta y se presiona el botón, finalizarla
    if (GraniClubState.raspaPremioActual && !GraniClubState.raspaCompletado) {
      completarRaspaGlacial();
      return;
    }

    await refrescarEstadoJuegosCliente();
    var est = GraniClubState.estadoJuegos;
    var tot = (est && est.totalRaspasDisponibles) || 0;

    if (tot <= 0) {
      window.showToast("No tienes más raspadas hoy. ¡Vuelve mañana por tu raspa gratis!", "info");
      return;
    }

    var btn = document.getElementById("btn-iniciar-raspa");
    if (btn) {
      btn.textContent = "⏳ Preparando tarjeta...";
      btn.disabled = true;
    }

    try {
      var res = await fetch("/api/cliente/juegos/raspa/jugar", {
        method: "POST",
        headers: { "Authorization": "Bearer " + GraniClubState.token }
      });
      var data = await res.json();
      if (!res.ok || !data.exito) {
        window.showToast(data.mensaje || "No se pudo iniciar la partida de raspa.", "info");
        if (btn) {
          btn.textContent = "❄️ ¡NUEVA TARJETA RASPA!";
          btn.disabled = false;
        }
        return;
      }

      GraniClubState.raspaPremioActual = data;
      GraniClubState.raspaCompletado = false;

      // Inyectar datos del premio debajo de la escarcha
      var premio = data.premio || {};
      var elIco = document.getElementById("raspa-icon");
      if (elIco) elIco.textContent = premio.icono || "🍓";
      var elTit = document.getElementById("raspa-title");
      if (elTit) elTit.textContent = premio.titulo || "+25 GraniPoints";
      var elSub = document.getElementById("raspa-sub");
      if (elSub) elSub.textContent = premio.subtitulo || "¡Fruta natural artesanal!";

      var resBox = document.getElementById("raspa-result-box");
      if (resBox) resBox.style.display = "none";

      var txtInt = document.getElementById("raspa-intentos-txt");
      if (txtInt) txtInt.textContent = "Raspas disponibles: " + (data.intentosRestantes || 0);

      var cntP = document.getElementById("tab-counter-raspa");
      if (cntP) cntP.textContent = (data.intentosRestantes || 0);

      if (btn) {
        btn.textContent = "❄️ ¡Raspando tarjeta en curso!";
        btn.disabled = true;
        btn.style.opacity = "0.75";
      }

      prepararCanvasRaspa();

    } catch (err) {
      console.error("Error al preparar raspa:", err);
      window.showToast("Error de conexión al servidor.", "error");
      if (btn) {
        btn.textContent = "❄️ ¡NUEVA TARJETA RASPA!";
        btn.disabled = false;
      }
    }
  };

  function prepararCanvasRaspa() {
    var canvas = document.getElementById("canvas-raspa");
    if (!canvas) return;
    canvas.onclick = null; // Remover trigger de inicio

    // Forzar resolución fija 620x440
    canvas.width = 620;
    canvas.height = 440;

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var w = 620;
    var h = 440;

    renderSuperficieRaspa(ctx, "activo");

    // Grid de Cobertura 16x12 (192 celdas) para Detección Infalible de Raspado (Zero-Fail, Sin CORS, 60 FPS)
    var gridCols = 16;
    var gridRows = 12;
    var totalCells = gridCols * gridRows;
    var grid = new Uint8Array(totalCells);
    var cellsCleared = 0;
    var trazosCount = 0;
    var brushRadius = 55; // en escala interna 620x440

    var isRaspando = false;

    function raspar(x, y) {
      if (GraniClubState.raspaCompletado) return;
      trazosCount++;

      // Borrar trazo en el canvas
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, brushRadius, 0, Math.PI * 2);
      ctx.fill();

      // Mapear celdas raspadas en la cuadrícula de cobertura
      var cellW = w / gridCols;
      var cellH = h / gridRows;
      var minCol = Math.max(0, Math.floor((x - brushRadius) / cellW));
      var maxCol = Math.min(gridCols - 1, Math.floor((x + brushRadius) / cellW));
      var minRow = Math.max(0, Math.floor((y - brushRadius) / cellH));
      var maxRow = Math.min(gridRows - 1, Math.floor((y + brushRadius) / cellH));

      for (var r = minRow; r <= maxRow; r++) {
        for (var c = minCol; c <= maxCol; c++) {
          var idx = r * gridCols + c;
          if (grid[idx] === 0) {
            grid[idx] = 1;
            cellsCleared++;
          }
        }
      }

      var ratio = cellsCleared / totalCells;
      // Cuando se haya raspado el 28% o más, completar automáticamente
      if (ratio >= 0.28) {
        completarRaspaGlacial();
      }
    }

    function getCoords(e) {
      var rect = canvas.getBoundingClientRect();
      var clientX = (e.touches && e.touches.length) ? e.touches[0].clientX : e.clientX;
      var clientY = (e.touches && e.touches.length) ? e.touches[0].clientY : e.clientY;
      var scaleX = w / (rect.width || 1);
      var scaleY = h / (rect.height || 1);
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY
      };
    }

    canvas.onmousedown = function (e) {
      isRaspando = true;
      var c = getCoords(e);
      raspar(c.x, c.y);
    };
    canvas.onmousemove = function (e) {
      if (isRaspando) {
        var c = getCoords(e);
        raspar(c.x, c.y);
      }
    };
    window.onmouseup = function () {
      if (isRaspando) {
        isRaspando = false;
        if (!GraniClubState.raspaCompletado && (cellsCleared / totalCells >= 0.18 || trazosCount >= 12)) {
          completarRaspaGlacial();
        }
      }
    };

    canvas.ontouchstart = function (e) {
      isRaspando = true;
      var c = getCoords(e);
      raspar(c.x, c.y);
    };
    canvas.ontouchmove = function (e) {
      if (isRaspando) {
        var c = getCoords(e);
        raspar(c.x, c.y);
      }
    };
    canvas.ontouchend = function () {
      isRaspando = false;
      if (!GraniClubState.raspaCompletado && (cellsCleared / totalCells >= 0.18 || trazosCount >= 12)) {
        completarRaspaGlacial();
      }
    };

    // Respaldo de seguridad: si el usuario toca la tarjeta descubierta, finalizar
    canvas.onclick = function () {
      if (!GraniClubState.raspaCompletado && (cellsCleared / totalCells >= 0.15 || trazosCount >= 8)) {
        completarRaspaGlacial();
      }
    };
  }

  function completarRaspaGlacial() {
    if (GraniClubState.raspaCompletado) return;
    GraniClubState.raspaCompletado = true;

    var canvas = document.getElementById("canvas-raspa");
    if (canvas) {
      var c = canvas.getContext("2d");
      if (c) {
        c.save();
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.restore();
      }
      canvas.onclick = null;
      canvas.onmousedown = null;
      canvas.onmousemove = null;
      canvas.ontouchstart = null;
      canvas.ontouchmove = null;
      canvas.ontouchend = null;
    }

    var data = GraniClubState.raspaPremioActual;
    if (!data) return;

    // Actualizar puntos de inmediato en el perfil
    if (GraniClubState.cliente && data.saldoActual !== undefined) {
      GraniClubState.cliente.granipoints = data.saldoActual;
      actualizarUIPerfilCliente();
      sincronizarCheckoutGraniPoints();
    }

    // Mostrar caja de resultado
    var resBox = document.getElementById("raspa-result-box");
    var resTitle = document.getElementById("raspa-res-title");
    var resDesc = document.getElementById("raspa-res-desc");

    if (resBox && resTitle && resDesc) {
      resTitle.textContent = data.premio ? data.premio.titulo : "¡Premio Revelado!";
      resDesc.textContent = data.mensaje || "Puntos sumados a tu perfil con éxito.";
      resBox.style.display = "block";
    }

    var btn = document.getElementById("btn-iniciar-raspa");
    var intRest = (data.intentosRestantes !== undefined) ? data.intentosRestantes : 0;
    if (btn) {
      btn.textContent = (intRest > 0) ? "❄️ ¡Raspar otra tarjeta!" : "❄️ ¡Sin más raspadas hoy!";
      btn.disabled = intRest <= 0;
      btn.style.opacity = intRest <= 0 ? "0.5" : "1";
    }

    var txtInt = document.getElementById("raspa-intentos-txt");
    if (txtInt) txtInt.textContent = "Raspas disponibles: " + intRest;

    var cntP = document.getElementById("tab-counter-raspa");
    if (cntP) cntP.textContent = intRest;

    if (data.puntosGanados > 0 && typeof lanzarConfetiCelebracion === "function") {
      lanzarConfetiCelebracion();
    }
  }

  window.continuarDespuesDeRaspa = function () {
    var resBox = document.getElementById("raspa-result-box");
    if (resBox) resBox.style.display = "none";
    GraniClubState.raspaPremioActual = null;
    GraniClubState.raspaCompletado = false;
    refrescarEstadoJuegosCliente();
    prepararCanvasRaspaInicial();
  };

  // ==========================================
  // CANJE DE PUNTOS EN EL CHECKOUT
  // ==========================================
  window.sincronizarCheckoutGraniPoints = function () {
    var cardEl = document.getElementById("checkout-granipoints-card");
    if (!cardEl) return;
    var boxLogueado = document.getElementById("co-box-cliente-logueado");
    var boxDeslogueado = document.getElementById("co-box-cliente-deslogueado");
    var elPuntosDisp = document.getElementById("co-puntos-disponibles-txt");
    var chkUsar = document.getElementById("co-check-usar-puntos");
    var wrapExact = document.getElementById("co-exact-points-wrap");
    var bloqueGranizado = document.getElementById("co-bloque-granizado-gratis");
    var chkGranizado = document.getElementById("co-check-granizado-gratis");

    var cl = GraniClubState.cliente;
    var subtotal = cart.reduce(function (a, b) { return a + (b.p * (b.qty || 1)); }, 0);
    var puntosReservadosPremios = cart.reduce(function (a, b) {
      return a + (b.esPremio === true ? (b.puntosCanjeados || 100) : 0);
    }, 0);

    if (cl && cl.id) {
      var puntosDisponiblesExtra = Math.max(0, (cl.granipoints || 0) - puntosReservadosPremios);
      if (boxLogueado) boxLogueado.style.display = "block";
      if (boxDeslogueado) boxDeslogueado.style.display = "none";
      if (elPuntosDisp) {
        elPuntosDisp.textContent = puntosReservadosPremios > 0
          ? (puntosDisponiblesExtra.toLocaleString("es-CO") + " (+ " + puntosReservadosPremios + " en premio)")
          : (cl.granipoints || 0).toLocaleString("es-CO");
      }

      var cfg = GraniClubState.configPublica || {};
      var canjeDescHabilitado = cfg.canjePuntosHabilitado !== undefined ? cfg.canjePuntosHabilitado : true;
      var canjeGranHabilitado = !!cfg.canjePorGranizadoHabilitado;
      var ptsGranizado = cfg.puntosParaGranizadoGratis || 120;
      var minPuntos = cfg.puntosMinimosCanje || 20;
      var valPunto = cfg.valorPesosPorPunto || 20;
      var maxPorc = (cfg.maximoPorcentajeDescuentoPedido || 50) / 100.0;
      var maxPesosDesc = subtotal * maxPorc;
      var maxPuntosUsables = Math.floor(maxPesosDesc / valPunto);
      var maxFinal = Math.min(puntosDisponiblesExtra, maxPuntosUsables);

      // Bloque Descuento en Dinero
      var bloqueDesc = document.getElementById("co-bloque-canje-descuento");
      if (bloqueDesc) {
        bloqueDesc.style.display = (canjeDescHabilitado && subtotal > 0) ? "block" : "none";
      }

      if (maxFinal < minPuntos || !canjeDescHabilitado || subtotal <= 0) {
        if (chkUsar) {
          chkUsar.disabled = true;
          chkUsar.checked = false;
        }
        if (wrapExact) wrapExact.style.display = "none";
      } else {
        if (chkUsar) chkUsar.disabled = false;
      }

      // Bloque Granizado Gratis (solo si hay ítems pagos en el carrito)
      if (bloqueGranizado) {
        if (canjeGranHabilitado && subtotal > 0) {
          bloqueGranizado.style.display = "block";
          var txtPtsGran = document.getElementById("co-txt-granizado-gratis-pts");
          if (puntosDisponiblesExtra >= ptsGranizado) {
            if (chkGranizado) chkGranizado.disabled = false;
            if (txtPtsGran) txtPtsGran.textContent = "Cuesta " + ptsGranizado + " GraniPoints. Tienes " + puntosDisponiblesExtra + " pts disponibles.";
          } else {
            if (chkGranizado) {
              chkGranizado.disabled = true;
              chkGranizado.checked = false;
            }
            if (txtPtsGran) txtPtsGran.textContent = "Cuesta " + ptsGranizado + " GraniPoints (Tienes " + puntosDisponiblesExtra + " pts disponibles, te faltan " + (ptsGranizado - puntosDisponiblesExtra) + " pts).";
          }
        } else {
          bloqueGranizado.style.display = "none";
          if (chkGranizado) chkGranizado.checked = false;
        }
      }

      // Re-evaluar valores actuales
      if (chkGranizado && chkGranizado.checked) {
        toggleGranizadoGratisCanjeCheckout();
      } else if (chkUsar && chkUsar.checked) {
        actualizarInputPuntosExactosCheckout();
      } else {
        GraniClubState.puntosAUsar = 0;
        GraniClubState.descuentoCalculado = 0;
      }

    } else {
      if (boxLogueado) boxLogueado.style.display = "none";
      if (boxDeslogueado) boxDeslogueado.style.display = "block";
      if (elPuntosDisp) elPuntosDisp.textContent = "0";
      GraniClubState.puntosAUsar = 0;
      GraniClubState.descuentoCalculado = 0;
    }

    actualizarValoresTotales();
  };

  window.toggleUsarPuntosCheckout = function () {
    var chk = document.getElementById("co-check-usar-puntos");
    var wrap = document.getElementById("co-exact-points-wrap");
    var chkGranizado = document.getElementById("co-check-granizado-gratis");

    if (chk && chk.checked) {
      if (chkGranizado) chkGranizado.checked = false; // Mutuamente excluyentes
      if (wrap) wrap.style.display = "block";
      GraniClubState.tipoCanje = "DESCUENTO_DINERO";
      setExactPointsPreset('max');
    } else {
      if (wrap) wrap.style.display = "none";
      GraniClubState.tipoCanje = null;
      GraniClubState.puntosAUsar = 0;
      GraniClubState.descuentoCalculado = 0;
      actualizarValoresTotales();
    }
  };

  window.toggleGranizadoGratisCanjeCheckout = function () {
    var chkGranizado = document.getElementById("co-check-granizado-gratis");
    var chkUsar = document.getElementById("co-check-usar-puntos");
    var wrap = document.getElementById("co-exact-points-wrap");

    if (chkGranizado && chkGranizado.checked) {
      if (chkUsar) chkUsar.checked = false; // Apagar descuento por dinero
      if (wrap) wrap.style.display = "none";

      var cfg = GraniClubState.configPublica || {};
      var ptsGranizado = cfg.puntosParaGranizadoGratis || 120;
      var precio1Granizado = (cart.length > 0 && cart[0].p) ? cart[0].p : 12000;

      GraniClubState.tipoCanje = "GRANIZADO_GRATIS";
      GraniClubState.puntosAUsar = ptsGranizado;
      GraniClubState.descuentoCalculado = precio1Granizado;
    } else {
      GraniClubState.tipoCanje = null;
      GraniClubState.puntosAUsar = 0;
      GraniClubState.descuentoCalculado = 0;
    }
    actualizarValoresTotales();
  };

  window.setExactPointsPreset = function (preset) {
    var input = document.getElementById("co-input-puntos-exactos");
    var cl = GraniClubState.cliente;
    if (!input || !cl) return;

    var subtotal = cart.reduce(function (a, b) { return a + (b.p * (b.qty || 1)); }, 0);
    var cfg = GraniClubState.configPublica || {};
    var valPunto = cfg.valorPesosPorPunto || 20;
    var maxPorc = (cfg.maximoPorcentajeDescuentoPedido || 50) / 100.0;
    var maxPesosDesc = subtotal * maxPorc;
    var maxPuntosUsables = Math.floor(maxPesosDesc / valPunto);
    var maxFinal = Math.min(cl.granipoints || 0, maxPuntosUsables);

    var puntos = 0;
    if (preset === 'max') {
      puntos = maxFinal;
    } else if (preset === 'half') {
      puntos = Math.floor(maxFinal / 2);
    } else if (typeof preset === 'number') {
      puntos = Math.min(preset, maxFinal);
    }

    input.value = puntos;
    actualizarInputPuntosExactosCheckout();
  };

  window.actualizarInputPuntosExactosCheckout = function () {
    var input = document.getElementById("co-input-puntos-exactos");
    var txtDesc = document.getElementById("co-descuento-pesos-txt");
    var txtHint = document.getElementById("co-exact-hint");
    var cl = GraniClubState.cliente;

    if (!input || !cl) return;

    var subtotal = cart.reduce(function (a, b) { return a + (b.p * (b.qty || 1)); }, 0);
    var cfg = GraniClubState.configPublica || {};
    var valPunto = cfg.valorPesosPorPunto || 20;
    var maxPorc = (cfg.maximoPorcentajeDescuentoPedido || 50) / 100.0;
    var maxPesosDesc = subtotal * maxPorc;
    var maxPuntosUsables = Math.floor(maxPesosDesc / valPunto);
    var maxFinal = Math.min(cl.granipoints || 0, maxPuntosUsables);

    var puntos = parseInt(input.value, 10) || 0;
    if (puntos < 0) puntos = 0;
    if (puntos > maxFinal) {
      puntos = maxFinal;
      input.value = puntos;
    }

    var descPesos = puntos * valPunto;
    GraniClubState.puntosAUsar = puntos;
    GraniClubState.descuentoCalculado = descPesos;

    if (txtDesc) txtDesc.textContent = "-" + fmt(descPesos);
    if (txtHint) {
      var restantes = Math.max(0, (cl.granipoints || 0) - puntos);
      txtHint.textContent = "Aplicando " + puntos + " pts (-" + fmt(descPesos) + "). Te quedarán " + restantes + " pts.";
    }

    actualizarValoresTotales();
  };

  function lanzarConfetiCelebracion() {
    var duration = 2500;
    var end = Date.now() + duration;
    var colors = ["#FFB703", "#10B981", "#38BDF8", "#EC4899", "#FFFFFF"];

    (function frame() {
      var canvas = document.getElementById("ambient-canvas");
      if (canvas) {
        var ctx = canvas.getContext("2d");
        for (var i = 0; i < 6; i++) {
          ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
          ctx.beginPath();
          ctx.arc(Math.random() * canvas.width, Math.random() * canvas.height * 0.4, Math.random() * 5 + 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    })();
  }

  function escapeHtmlText(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // ==========================================================
  // 17. VENTANA PROMOCIONAL DE BIENVENIDA / REGISTRO
  // ==========================================================
  window.cerrarPromoRegistro = function (motivo) {
    var modal = document.getElementById("modal-promo-registro");
    if (modal) modal.classList.remove("active");
    try {
      sessionStorage.setItem("grani_promo_vista", "1");
    } catch (e) { }
  };

  window.irARegistroDesdePromo = function () {
    window.cerrarPromoRegistro("registro");
    abrirModalGraniClub();
    cambiarAuthTab("registro");
  };

  function evaluarMostrarPromoBienvenida() {
    if (GraniClubState.cliente || localStorage.getItem("granifresh_cliente_token")) {
      return;
    }

    // Actualizar textos de inmediato con caché si aún no ha llegado la respuesta del servidor
    try {
      var cachedPts = localStorage.getItem("grani_pts_bienvenida");
      if (cachedPts !== null) aplicarTextosPuntosBienvenida(parseInt(cachedPts, 10));
    } catch (e) { }

    // Actualizar textos con la cantidad configurada por el admin si ya cargó
    if (GraniClubState.configPublica) {
      var pts = (GraniClubState.configPublica.puntosBienvenidaRegistro !== undefined)
        ? GraniClubState.configPublica.puntosBienvenidaRegistro
        : GraniClubState.configPublica.puntosBienvenida;
      aplicarTextosPuntosBienvenida(pts);
    }

    setTimeout(function () {
      if (GraniClubState.cliente || localStorage.getItem("granifresh_cliente_token")) return;
      if (GraniClubState.configPublica) {
        var pts = (GraniClubState.configPublica.puntosBienvenidaRegistro !== undefined)
          ? GraniClubState.configPublica.puntosBienvenidaRegistro
          : GraniClubState.configPublica.puntosBienvenida;
        aplicarTextosPuntosBienvenida(pts);
      }
      var modal = document.getElementById("modal-promo-registro");
      if (modal && !modal.classList.contains("active")) {
        modal.classList.add("active");
      }
    }, 1200);
  }

  window.cargarCatalogoPublico = cargarCatalogo;

  // Escuchar cambios de resolución para aplicar encuadres Desktop vs Móvil al vuelo
  var lastEsMobile = (window.innerWidth <= 768);
  window.addEventListener('resize', function () {
    var ahoraEsMobile = (window.innerWidth <= 768);
    if (ahoraEsMobile !== lastEsMobile) {
      lastEsMobile = ahoraEsMobile;
      if (rawCatalog && rawCatalog.configuracion) {
        actualizarHeroCarousel(rawCatalog.configuracion);
      }
      if (typeof renderCatalog === 'function') {
        renderCatalog();
      }
    }
  });

  // Control y Eventos del Menú Lateral Hamburguesa
  function abrirMenuDrawer() {
    var drawer = document.getElementById("nav-drawer");
    var backdrop = document.getElementById("nav-drawer-backdrop");
    if (drawer) {
      drawer.classList.add("active");
      drawer.setAttribute("aria-hidden", "false");
    }
    if (backdrop) {
      backdrop.classList.add("active");
      backdrop.setAttribute("aria-hidden", "false");
    }
    document.body.style.overflow = "hidden";
  }

  function cerrarMenuDrawer() {
    var drawer = document.getElementById("nav-drawer");
    var backdrop = document.getElementById("nav-drawer-backdrop");
    if (drawer) {
      drawer.classList.remove("active");
      drawer.setAttribute("aria-hidden", "true");
    }
    if (backdrop) {
      backdrop.classList.remove("active");
      backdrop.setAttribute("aria-hidden", "true");
    }
    document.body.style.overflow = "";
  }

  window.abrirMenuDrawer = abrirMenuDrawer;
  window.cerrarMenuDrawer = cerrarMenuDrawer;

  function initHamburgerDrawerEvents() {
    var btnOpen = document.getElementById("btn-hamburger-menu");
    var btnClose = document.getElementById("btn-close-nav-drawer");
    var backdrop = document.getElementById("nav-drawer-backdrop");

    if (btnOpen) btnOpen.addEventListener("click", abrirMenuDrawer);
    if (btnClose) btnClose.addEventListener("click", cerrarMenuDrawer);
    if (backdrop) backdrop.addEventListener("click", cerrarMenuDrawer);

    // Cerrar al presionar Escape
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        cerrarMenuDrawer();
      }
    });

    // Cerrar al hacer clic en cualquier enlace interno de navegación
    var drawerLinks = document.querySelectorAll(".drawer-nav-list a");
    drawerLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        cerrarMenuDrawer();
      });
    });
  }

  // ==========================================================
  // 18. SERVICIOS & EVENTOS (ALQUILER DE MÁQUINAS Y CATERING)
  // ==========================================================
  var defaultServicios = [
    {
      id: "6b09afa78a7b44334c9f57b9",
      nombre: "Alquiler de Máquinas Granizadoras",
      descripcion: "Llevamos la experiencia glacial de fruta 100% natural a tus momentos más memorables. Alquila nuestras máquinas granizadoras profesionales para eventos, bodas, fiestas y catering empresarial en Cartagena.",
      precioTexto: "Desde $180.000 COP",
      caracteristicas: [
        "Máquina profesional sub-cero doble o triple tolva",
        "Instalación, puesta a punto y transporte en Cartagena",
        "Asesoría completa en mezclas y recetas de fruta natural",
        "Soporte técnico dedicado durante todo tu evento"
      ],
      imagenUrl: "",
      ajusteImagen: { fit: "cover", zoom: 1, posX: 50, posY: 50 }
    }
  ];
  var listaServiciosPublicos = defaultServicios.slice();

  async function cargarServiciosPublicos() {
    var cont = document.getElementById("grid-servicios-publicos");
    if (!cont) return;

    // Hidratación instantánea desde caché local para evitar esperas visuales
    try {
      var cachedServ = localStorage.getItem("granifresh_cache_servicios");
      if (cachedServ && (!listaServiciosPublicos || listaServiciosPublicos.length === 0)) {
        var parsedServ = JSON.parse(cachedServ);
        if (parsedServ && Array.isArray(parsedServ) && parsedServ.length > 0) {
          listaServiciosPublicos = parsedServ;
          renderizarServiciosPublicos(listaServiciosPublicos);
        }
      }
    } catch (e) { }

    // Si aún no hay servicios en la lista, asegurar que se rendericen los por defecto
    if (!listaServiciosPublicos || listaServiciosPublicos.length === 0) {
      listaServiciosPublicos = defaultServicios.slice();
      renderizarServiciosPublicos(listaServiciosPublicos);
    }

    try {
      var res = await fetch("/api/public/servicios?_t=" + Date.now());
      if (res.ok) {
        listaServiciosPublicos = await res.json();
        try { localStorage.setItem("granifresh_cache_servicios", JSON.stringify(listaServiciosPublicos)); } catch (e) { }
        renderizarServiciosPublicos(listaServiciosPublicos);
      } else if (rawCatalog && Array.isArray(rawCatalog.servicios) && rawCatalog.servicios.length > 0) {
        listaServiciosPublicos = rawCatalog.servicios;
        renderizarServiciosPublicos(listaServiciosPublicos);
      }
    } catch (err) {
      console.warn("Aviso al cargar servicios públicos:", err);
      if (rawCatalog && Array.isArray(rawCatalog.servicios) && rawCatalog.servicios.length > 0) {
        listaServiciosPublicos = rawCatalog.servicios;
        renderizarServiciosPublicos(listaServiciosPublicos);
      }
    }
  }

  function renderizarServiciosPublicos(servicios) {
    var cont = document.getElementById("grid-servicios-publicos");
    var sec = document.getElementById("servicios");
    if (!cont) return;

    if (!servicios || servicios.length === 0) {
      if (!catalogoCargadoRemoto) {
        if (!cont.querySelector(".skeleton-servicio-card")) {
          cont.innerHTML = generarSkeletonsServiciosHtml(2);
        }
      } else {
        if (sec) sec.style.display = "none";
        cont.innerHTML = "";
      }
      return;
    }
    if (sec) sec.style.display = "";

    cont.innerHTML = servicios.map(function (s) {
      var feats = Array.isArray(s.caracteristicas) ? s.caracteristicas : [];
      var featsHtml = feats.map(function (f) {
        return '<li class="servicio-feature-item"><span class="feat-icon">✓</span> <span>' + escapeHtmlText(f) + '</span></li>';
      }).join('');

      var config = getAjusteImagenActivo(s.ajusteImagen);
      var imgStyle = "object-fit:" + config.fit + "; object-position:" + config.posX + "% " + config.posY + "%; transform:scale(" + config.zoom + ") translateZ(0); transform-origin:center center;";

      var precioBadge = s.precioTexto ? '<div class="servicio-card-price-badge">' + escapeHtmlText(s.precioTexto) + '</div>' : '';
      var imgUrl = s.imagenUrl || '/img/granifresh-logo.jpg';
      var servDataAttr = encodeURIComponent(JSON.stringify({
        id: s.id,
        nombre: s.nombre,
        precioTexto: s.precioTexto || '',
        imagenUrl: imgUrl
      }));

      return '<div class="servicio-card" data-servicio-id="' + (s.id || '') + '">' +
        '<div class="servicio-card-img-wrap">' +
          '<img src="' + imgUrl + '" alt="' + escapeHtmlText(s.nombre) + '" class="servicio-card-img" style="' + imgStyle + '" loading="lazy" onerror="this.src=\'/img/granifresh-logo.jpg\'">' +
          precioBadge +
        '</div>' +
        '<div class="servicio-card-body">' +
          '<h3 class="servicio-card-title">' + escapeHtmlText(s.nombre) + '</h3>' +
          (s.descripcion ? '<p class="servicio-card-desc">' + escapeHtmlText(s.descripcion) + '</p>' : '') +
          '<ul class="servicio-card-features">' +
            featsHtml +
          '</ul>' +
          '<button type="button" class="btn-cotizar-servicio" onclick="abrirModalCotizarServicioDesdeCard(\'' + servDataAttr + '\')">' +
            '<span>🎉</span> Hacer solicitud y cotización' +
          '</button>' +
        '</div>' +
      '</div>';
    }).join('');

    initCatalogMouseDrag();
  }

  window.abrirModalCotizarServicioDesdeCard = function (encodedData) {
    try {
      var data = JSON.parse(decodeURIComponent(encodedData));
      abrirModalCotizarServicio(data.id, data.nombre, data.precioTexto, data.imagenUrl);
    } catch (e) {
      console.error("Error al abrir modal de cotización:", e);
    }
  };

  window.abrirModalCotizarServicio = function (id, nombre, precioTexto, imagenUrl) {
    var modal = document.getElementById("modal-cotizar-servicio");
    if (!modal) return;

    var inputId = document.getElementById("cotizar-servicio-id");
    var inputNombre = document.getElementById("cotizar-servicio-nombre");
    var subTitle = document.getElementById("cotizar-servicio-subtitulo");
    var imgPrev = document.getElementById("cotizar-servicio-img-preview");
    var nomPrev = document.getElementById("cotizar-servicio-nombre-preview");
    var precPrev = document.getElementById("cotizar-servicio-precio-preview");

    if (inputId) inputId.value = id || "";
    if (inputNombre) inputNombre.value = nombre || "";
    if (subTitle) subTitle.textContent = nombre || "Granifresh Eventos";
    if (nomPrev) nomPrev.textContent = nombre || "Servicio Seleccionado";
    if (precPrev) precPrev.textContent = precioTexto || "Cotización personalizada";
    if (imgPrev) imgPrev.src = imagenUrl || "/img/granifresh-logo.jpg";

    // Establecer fecha por defecto (mañana) y mínimo hoy
    var inputFecha = document.getElementById("cotizar-fecha-evento");
    if (inputFecha) {
      var d = new Date();
      d.setDate(d.getDate() + 1);
      inputFecha.value = d.toISOString().split("T")[0];
      inputFecha.min = new Date().toISOString().split("T")[0];
    }

    modal.classList.add("active");
  };

  window.enviarSolicitudServicio = async function (e) {
    if (e && e.preventDefault) e.preventDefault();

    var servicioId = document.getElementById("cotizar-servicio-id") ? document.getElementById("cotizar-servicio-id").value : "";
    var servicioNombre = document.getElementById("cotizar-servicio-nombre") ? document.getElementById("cotizar-servicio-nombre").value : "Servicio Especial";
    var nombre = document.getElementById("cotizar-cliente-nombre") ? document.getElementById("cotizar-cliente-nombre").value.trim() : "";
    var telefono = document.getElementById("cotizar-cliente-telefono") ? document.getElementById("cotizar-cliente-telefono").value.trim() : "";
    var fechaEvento = document.getElementById("cotizar-fecha-evento") ? document.getElementById("cotizar-fecha-evento").value.trim() : "";
    var lugarEvento = document.getElementById("cotizar-lugar-evento") ? document.getElementById("cotizar-lugar-evento").value.trim() : "";
    var descripcion = document.getElementById("cotizar-descripcion") ? document.getElementById("cotizar-descripcion").value.trim() : "";

    if (!nombre || !telefono || !fechaEvento || !lugarEvento || !descripcion) {
      if (window.showToast) window.showToast("Por favor completa todos los campos obligatorios.", "error");
      else alert("Por favor completa todos los campos obligatorios.");
      return;
    }

    var btnSubmit = document.getElementById("btn-enviar-cotizacion");
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<span>⏳</span> Registrando solicitud...';
    }

    try {
      // 1. Guardar solicitud en la base de datos MongoDB
      var payload = {
        servicioId: servicioId,
        servicioNombre: servicioNombre,
        clienteNombre: nombre,
        clienteTelefono: telefono,
        fechaEvento: fechaEvento,
        lugarEvento: lugarEvento,
        descripcion: descripcion
      };

      try {
        await fetch("/api/public/servicios/solicitud", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      } catch (errPost) {
        console.warn("Aviso al guardar solicitud en backend:", errPost);
      }

      // 2. Redireccionar al WhatsApp configurado en el panel administrativo
      var adminPhone = "573013557467";
      if (rawCatalog && rawCatalog.configuracion && rawCatalog.configuracion.whatsappPedidos) {
        var numLimpio = String(rawCatalog.configuracion.whatsappPedidos).replace(/\D/g, "");
        if (numLimpio) adminPhone = numLimpio;
      }
      if (!adminPhone.startsWith("57") && adminPhone.length === 10) {
        adminPhone = "57" + adminPhone;
      }

      var msg = "🍧 *SOLICITUD DE COTIZACIÓN - SERVICIO GRANIFRESH* 🎉\n" +
        "----------------------------------------\n" +
        "✨ *Servicio:* " + servicioNombre + "\n" +
        "👤 *Cliente:* " + nombre + "\n" +
        "📞 *Teléfono:* " + telefono + "\n" +
        "📅 *Fecha Evento:* " + fechaEvento + "\n" +
        "📍 *Lugar / Barrio:* " + lugarEvento + "\n" +
        "📝 *Detalles del Evento:* \n" + descripcion + "\n" +
        "----------------------------------------\n" +
        "_Enviado desde granifresh.co_";

      var waUrl = "https://wa.me/" + adminPhone + "?text=" + encodeURIComponent(msg);

      if (window.showToast) {
        window.showToast("¡Solicitud registrada! Abriendo WhatsApp...", "success");
      }

      setTimeout(function () {
        if (typeof window.cerrarModales === "function") window.cerrarModales();
        var form = document.getElementById("form-cotizar-servicio");
        if (form) form.reset();
        window.open(waUrl, "_blank");
      }, 700);

    } catch (err) {
      console.error("Error al procesar solicitud:", err);
      if (window.showToast) window.showToast("Error de conexión. Inténtalo de nuevo.", "error");
    } finally {
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<span>📲</span> Enviar Solicitud por WhatsApp';
      }
    }
  };

  window.cargarServiciosPublicos = cargarServiciosPublicos;

  // Inicializar
  document.addEventListener("DOMContentLoaded", function () {
    // 0. Comprobar si hay caché válida con fotos reales completas (nunca pintar vasos vacíos o productos obsoletos)
    try {
      var cachedCat = localStorage.getItem("granifresh_cache_catalogo");
      if (cachedCat) {
        var parsedCat = JSON.parse(cachedCat);
        if (parsedCat && Array.isArray(parsedCat.granizados) && parsedCat.granizados.length > 0) {
          var todosTienenFoto = parsedCat.granizados.every(function (g) {
            return g.imagenUrl && g.imagenUrl.trim() !== "";
          });
          if (todosTienenFoto) {
            procesarDatosCatalogo(parsedCat);
          }
        }
      }
      var cachedServ = localStorage.getItem("granifresh_cache_servicios");
      if (cachedServ && (!listaServiciosPublicos || listaServiciosPublicos.length === 0)) {
        var parsedServ = JSON.parse(cachedServ);
        if (parsedServ && Array.isArray(parsedServ) && parsedServ.length > 0) {
          var servsTienenFoto = parsedServ.every(function (s) {
            return s.imagenUrl && s.imagenUrl.trim() !== "";
          });
          if (servsTienenFoto) {
            listaServiciosPublicos = parsedServ;
            renderizarServiciosPublicos(listaServiciosPublicos);
          }
        }
      }
    } catch (e) { }

    if (P && P.length > 0) {
      renderCatalog();
    }
    initAmbientCanvas();
    initHeroCarouselEvents();
    initHamburgerDrawerEvents();
    if (window.renderizarSeccionNosotros) window.renderizarSeccionNosotros({});
    cargarCatalogo();
    cargarServiciosPublicos();
    loadSavedCart();
    actualizarBotonFlotanteWhatsapp();
    if (window.aplicarColoresGranizadoHero) window.aplicarColoresGranizadoHero();
    if (window.inicializarGraniClub) window.inicializarGraniClub();
    evaluarMostrarPromoBienvenida();
  });

  // Sincronización instantánea entre pestañas o al reenfocar la ventana
  window.addEventListener("storage", function (e) {
    if (e.key === "granifresh_cache_catalogo" && e.newValue) {
      try {
        var data = JSON.parse(e.newValue);
        if (data) procesarDatosCatalogo(data);
      } catch (err) { }
    }
  });
  window.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") {
      cargarCatalogo(true);
      cargarServiciosPublicos();
    }
  });
  window.addEventListener("focus", function () {
    cargarCatalogo(true);
    cargarServiciosPublicos();
  });
})();
