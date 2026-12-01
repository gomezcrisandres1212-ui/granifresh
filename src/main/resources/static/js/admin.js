// @ts-nocheck
/**
 * GRANIFRESH - Panel de Administración Ejecutivo & Centro de Control Maestro
 * Dashboard interactivo, KPIs en tiempo real, control de pedidos en vivo, finanzas,
 * catálogo con formulario integrado (INLINE - sin modales externos), historial y auditoría.
 */

const AdminState = {
    token: localStorage.getItem('frost_admin_token') || null,
    pedidos: [],
    granizados: [],
    categorias: JSON.parse(localStorage.getItem('grani_admin_categorias') || '[]'),
    configuracion: {},
    kpis: {},
    pestañaActiva: 'dashboard',
    filtroEstadoPedido: 'TODOS',
    busquedaPedido: '',
    filtroCategoriaGranizado: 'TODOS',
    busquedaGranizado: '',
    busquedaHistorial: '',
    admins: [],
    servicios: [],
    solicitudesServicios: [],
    pollingTimer: null,
    dispositivoCalibracionProducto: 'desktop',
    ajusteProdTemp: {
        desktop: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 },
        mobile: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 }
    },
    dispositivoCalibracionHero: 'desktop',
    heroAjusteDesktop: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 },
    heroAjusteMobile: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 },
    // Módulo Punto de Venta (POS)
    posTicket: {
        items: [],
        metodoPago: 'EFECTIVO',
        pagaCon: 0,
        clienteTel: '',
        clienteNombre: 'Cliente Mostrador'
    },
    posFiltroCat: 'TODOS',
    posFiltroBusqueda: '',
    posUltimoPedido: null
};

// Formato de moneda colombiana
function fmtMoney(n) {
    return '$' + Number(n || 0).toLocaleString('es-CO');
}

function getAuthHeaders() {
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${AdminState.token}`
    };
}

// Inicialización al cargar el DOM
document.addEventListener('DOMContentLoaded', () => {
    initAdminEvents();
    actualizarSaludoYFechaAdmin();
    const contTamanos = document.getElementById('contenedor-filas-tamanos');
    if (contTamanos && contTamanos.children.length === 0) {
        renderizarFilasTamanos({ "12oz": 13000, "16oz": 16500, "24oz": 22000 });
    }
});

function initAdminEvents() {
    // 1. Formulario de Login Admin
    const formLogin = document.getElementById('form-admin-login');
    if (formLogin) {
        formLogin.addEventListener('submit', async (e) => {
            e.preventDefault();
            const usuario = document.getElementById('admin-user-input').value.trim();
            const contrasena = document.getElementById('admin-pass-input').value;
            const errorMsg = document.getElementById('admin-login-error');
            const submitBtn = formLogin.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn ? submitBtn.innerHTML : 'Ingresar al Panel';

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = 'Verificando... ⏳';
            }
            if (errorMsg) {
                errorMsg.style.display = 'none';
                errorMsg.textContent = '';
            }

            try {
                const res = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ usuario, contrasena })
                });
                const data = await res.json();

                if (data.autenticado && data.token) {
                    AdminState.token = data.token;
                    localStorage.setItem('frost_admin_token', data.token);

                    const displayUser = document.getElementById('admin-display-username');
                    if (displayUser) displayUser.textContent = data.nombreCompleto || data.usuario || 'Admin';

                    // 1. Cerrar modal de login instantáneamente
                    if (window.cerrarModales) window.cerrarModales();

                    // 2. Abrir panel admin de inmediato con transición fluida
                    document.getElementById('admin-view').classList.add('active');
                    document.body.classList.add('admin-active');
                    const cNav = document.getElementById('client-store-nav');
                    if (cNav) cNav.style.display = 'none';
                    const promoEl = document.querySelector('.promo');
                    if (promoEl) promoEl.style.display = 'none';
                    cambiarPestanaAdmin(AdminState.pestañaActiva || 'dashboard');
                    iniciarAdminPolling();

                    if (window.showToast) window.showToast('¡Bienvenido al Panel de Administración! 🥭', 'success');
                } else {
                    if (errorMsg) {
                        errorMsg.style.display = 'block';
                        errorMsg.textContent = data.mensaje || 'Credenciales incorrectas.';
                    }
                }
            } catch (err) {
                if (errorMsg) {
                    errorMsg.style.display = 'block';
                    errorMsg.textContent = 'Error al conectar con el servidor de autenticación.';
                }
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnText;
                }
            }
        });
    }

    // 2. Cerrar sesión
    const btnLogout = document.getElementById('btn-admin-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            detenerAdminPolling();
            localStorage.removeItem('frost_admin_token');
            AdminState.token = null;
            document.getElementById('admin-view').classList.remove('active');
            document.body.classList.remove('admin-active');
            const cNavBack = document.getElementById('client-store-nav');
            if (cNavBack) cNavBack.style.display = '';
            const promoBack = document.querySelector('.promo');
            if (promoBack) promoBack.style.display = '';
            const cNavOut = document.getElementById('client-store-nav');
            if (cNavOut) cNavOut.style.display = '';
            const promoOut = document.querySelector('.promo');
            if (promoOut) promoOut.style.display = '';
            const uInput = document.getElementById('admin-user-input');
            const pInput = document.getElementById('admin-pass-input');
            if (uInput) uInput.value = '';
            if (pInput) pInput.value = '';
            if (window.showToast) window.showToast('Sesión administrativa cerrada', 'info');
        });
    }

    // 3. Volver a la tienda
    const btnVolver = document.getElementById('btn-admin-volver-tienda');
    if (btnVolver) {
        btnVolver.addEventListener('click', () => {
            detenerAdminPolling();
            document.getElementById('admin-view').classList.remove('active');
            document.body.classList.remove('admin-active');
            const cNavBack = document.getElementById('client-store-nav');
            if (cNavBack) cNavBack.style.display = '';
            const promoBack = document.querySelector('.promo');
            if (promoBack) promoBack.style.display = '';
        });
    }

    // 4. Botón Refrescar datos con giro suave
    const btnRefresh = document.getElementById('btn-refresh-admin');
    if (btnRefresh) {
        btnRefresh.addEventListener('click', () => {
            const icon = document.getElementById('admin-refresh-icon');
            if (icon) icon.style.transform = 'rotate(360deg)';
            actualizarDatosAdmin();
            setTimeout(() => { if (icon) icon.style.transform = 'none'; }, 600);
            if (window.showToast) window.showToast('Datos sincronizados con MongoDB en vivo', 'info');
        });
    }

    // 4b. Apertura y Cierre del Menú Lateral (Drawer Hamburguesa)
    const btnAdminHamburger = document.getElementById('btn-admin-hamburger');
    if (btnAdminHamburger) {
        btnAdminHamburger.addEventListener('click', (e) => {
            e.stopPropagation();
            abrirAdminDrawer();
        });
    }

    const btnCloseAdminDrawer = document.getElementById('btn-close-admin-drawer');
    if (btnCloseAdminDrawer) {
        btnCloseAdminDrawer.addEventListener('click', () => {
            cerrarAdminDrawer();
        });
    }

    const adminDrawerBackdrop = document.getElementById('admin-nav-drawer-backdrop');
    if (adminDrawerBackdrop) {
        adminDrawerBackdrop.addEventListener('click', () => {
            cerrarAdminDrawer();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            cerrarAdminDrawer();
        }
    });

    // 5. Navegación entre pestañas de la Barra Superior / Drawer
    document.querySelectorAll('.admin-nav-item button, .admin-nav-pill[data-tab], .admin-drawer-item[data-tab]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const btnTarget = e.currentTarget;
            const tab = btnTarget.getAttribute('data-tab');
            if (tab) {
                document.querySelectorAll('.admin-nav-pill[data-tab], .admin-drawer-item[data-tab], .admin-nav-item button').forEach(b => b.classList.remove('active'));
                btnTarget.classList.add('active');
                cambiarPestanaAdmin(tab);
            }
        });
    });

    // 6. Buscador y Filtros de Pedidos en Vivo
    const inputSearchPedidos = document.getElementById('filtro-pedidos-search');
    if (inputSearchPedidos) {
        inputSearchPedidos.addEventListener('input', (e) => {
            AdminState.busquedaPedido = e.target.value.toLowerCase().trim();
            renderizarTablaPedidos();
        });
    }

    document.querySelectorAll('#orders-status-filters .filter-pill').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('#orders-status-filters .filter-pill').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            AdminState.filtroEstadoPedido = e.currentTarget.getAttribute('data-status');
            renderizarTablaPedidos();
        });
    });

    // 7. Buscador y Filtros de Granizados
    const inputSearchGranizados = document.getElementById('filtro-granizados-search');
    if (inputSearchGranizados) {
        inputSearchGranizados.addEventListener('input', (e) => {
            AdminState.busquedaGranizado = e.target.value.toLowerCase().trim();
            renderizarTablaGranizados();
        });
    }

    document.querySelectorAll('#products-category-filters .filter-pill').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('#products-category-filters .filter-pill').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            AdminState.filtroCategoriaGranizado = e.currentTarget.getAttribute('data-cat');
            renderizarTablaGranizados();
        });
    });

    // 8. Buscador en Historial & Auditoría
    const inputSearchHist = document.getElementById('filtro-historial-search');
    if (inputSearchHist) {
        inputSearchHist.addEventListener('input', (e) => {
            AdminState.busquedaHistorial = e.target.value.toLowerCase().trim();
            cargarHistorialAdmin();
        });
    }

    // 9. Formulario y Estación de Trabajo de Granizados
    const formGranizado = document.getElementById('form-modal-granizado');
    if (formGranizado) {
        formGranizado.addEventListener('submit', guardarGranizadoAdmin);
    }

    // Reactividad en vivo para la vista previa de cliente (100% idéntica)
    const inputsLiveSync = [
        'granizado-form-nombre',
        'granizado-form-desc',
        'granizado-form-precio',
        'granizado-form-precio-regular',
        'granizado-form-insignia',
        'granizado-form-img',
        'granizado-form-tipo'
    ];
    inputsLiveSync.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => window.actualizarPreviewCliente());
            el.addEventListener('change', () => window.actualizarPreviewCliente());
        }
    });

    // Sliders de encuadre en tiempo real
    const slidersLiveSync = ['slider-img-zoom', 'slider-img-posx', 'slider-img-posy', 'slider-img-fit'];
    slidersLiveSync.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => window.actualizarPreviewCliente());
            el.addEventListener('change', () => window.actualizarPreviewCliente());
        }
    });

// Subida a Cloudinary
window.subirArchivoACloudinary = async function(file, carpeta = 'general') {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('carpeta', carpeta);

    const headers = {};
    if (AdminState && AdminState.token) {
        headers['Authorization'] = `Bearer ${AdminState.token}`;
    }

    const res = await fetch('/api/admin/upload-image', {
        method: 'POST',
        headers: headers,
        body: formData
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
        throw new Error(data.mensaje || 'Error al subir imagen a Cloudinary');
    }
    return data.url;
};

    // Subida de archivos de imagen para Granizados (Cloudinary CDN)
    const fileInputGranizado = document.getElementById('granizado-form-file');
    if (fileInputGranizado) {
        fileInputGranizado.addEventListener('change', async (e) => {
            const file = e.target.files && e.target.files[0];
            if (file) {
                if (window.showToast) window.showToast('☁️ Subiendo foto del producto a Cloudinary...', 'info');
                try {
                    const url = await window.subirArchivoACloudinary(file, 'productos');
                    const inputImgUrl = document.getElementById('granizado-form-img');
                    if (inputImgUrl) inputImgUrl.value = url;
                    window.actualizarPreviewCliente();
                    if (window.showToast) window.showToast('✅ ¡Foto subida a Cloudinary con éxito!', 'success');
                } catch (err) {
                    console.warn('Fallo subida Cloudinary, usando vista local:', err);
                    if (window.showToast) window.showToast(err.message, 'warning');
                    const reader = new FileReader();
                    reader.onload = function (evt) {
                        const inputImgUrl = document.getElementById('granizado-form-img');
                        if (inputImgUrl) inputImgUrl.value = evt.target.result;
                        window.actualizarPreviewCliente();
                    };
                    reader.readAsDataURL(file);
                }
            }
        });
    }

    // Subida local de archivo para la Portada Hero
    const fileInputHero = document.getElementById('cfg-hero-file');
    if (fileInputHero) {
        fileInputHero.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (evt) {
                    const urlInput = document.getElementById('cfg-hero-img-url');
                    if (urlInput) urlInput.value = evt.target.result;
                    const preview = document.getElementById('cfg-hero-preview');
                    if (preview) preview.src = evt.target.result;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // 10. Formulario Configuración Negocio
    const formConfig = document.getElementById('form-admin-config');
    if (formConfig) {
        formConfig.addEventListener('submit', guardarConfiguracionAdmin);
    }

    // 11. Formulario Crear Administrador
    const formCrearAdmin = document.getElementById('form-crear-admin');
    if (formCrearAdmin) {
        formCrearAdmin.addEventListener('submit', guardarNuevoAdministradorAdmin);
    }
}

// Saludo dinámico según la hora y fecha colombiana
function actualizarSaludoYFechaAdmin() {
    const now = new Date();
    const hours = now.getHours();
    let saludo = '¡Buenas tardes, Administrador! 🥭';
    if (hours >= 5 && hours < 12) saludo = '¡Buenos días, Administrador! ☕🥭';
    else if (hours >= 19 || hours < 5) saludo = '¡Buenas noches, Administrador! 🌙🥤';

    const greetingEl = document.getElementById('admin-greeting-text');
    if (greetingEl) greetingEl.textContent = saludo;

    const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateFormatted = new Intl.DateTimeFormat('es-CO', dateOptions).format(now);
    const dateLabel = document.getElementById('admin-current-date');
    if (dateLabel) dateLabel.textContent = dateFormatted.charAt(0).toUpperCase() + dateFormatted.slice(1);
}

// Abrir Modal de Login Admin con campos limpios
function abrirModalLoginAdmin() {
    const modal = document.getElementById('modal-admin-login');
    const uInput = document.getElementById('admin-user-input');
    const pInput = document.getElementById('admin-pass-input');
    const errorMsg = document.getElementById('admin-login-error');
    if (uInput) uInput.value = '';
    if (pInput) pInput.value = '';
    if (errorMsg) { errorMsg.style.display = 'none'; errorMsg.textContent = ''; }
    if (modal) modal.classList.add('active');
}
window.abrirModalLoginAdmin = abrirModalLoginAdmin;

// Abrir el Panel Administrativo
window.abrirPanelAdmin = async function () {
    if (!AdminState.token) {
        abrirModalLoginAdmin();
        return;
    }

    // 1. Mostrar de inmediato el panel para respuesta instantánea
    document.getElementById('admin-view').classList.add('active');
    document.body.classList.add('admin-active');
    const cNavIn = document.getElementById('client-store-nav');
    if (cNavIn) cNavIn.style.display = 'none';
    const promoIn = document.querySelector('.promo');
    if (promoIn) promoIn.style.display = 'none';
    cambiarPestanaAdmin(AdminState.pestañaActiva || 'dashboard');
    iniciarAdminPolling();

    try {
        const res = await fetch('/api/auth/me', { headers: getAuthHeaders() });
        if (!res.ok) {
            localStorage.removeItem('frost_admin_token');
            AdminState.token = null;
            document.getElementById('admin-view').classList.remove('active');
            document.body.classList.remove('admin-active');
            const cNavBack = document.getElementById('client-store-nav');
            if (cNavBack) cNavBack.style.display = '';
            const promoBack = document.querySelector('.promo');
            if (promoBack) promoBack.style.display = '';
            abrirModalLoginAdmin();
            return;
        }

        const user = await res.json();
        const displayUser = document.getElementById('admin-display-username');
        if (displayUser) displayUser.textContent = user.nombreCompleto || user.usuario || 'Admin';

    } catch (e) {
        document.getElementById('admin-view').classList.remove('active');
        document.body.classList.remove('admin-active');
        abrirModalLoginAdmin();
    }
};

// Polling en tiempo real cuidadoso (cada 30 segundos sin destruir el DOM activo)
function iniciarAdminPolling() {
    detenerAdminPolling();
    AdminState.pollingTimer = setInterval(() => {
        const adminView = document.getElementById('admin-view');
        if (adminView && adminView.classList.contains('active')) {
            actualizarDatosAdminSilencioso();
        }
    }, 30000);
}

function detenerAdminPolling() {
    if (AdminState.pollingTimer) {
        clearInterval(AdminState.pollingTimer);
        AdminState.pollingTimer = null;
    }
}

// Sincronización silenciosa en background sin interrumpir al usuario
async function actualizarDatosAdminSilencioso() {
    if (!AdminState.token) return;
    try {
        const [resKpis, resPedidos] = await Promise.all([
            fetch('/api/admin/dashboard/resumen', { headers: getAuthHeaders() }),
            fetch('/api/admin/pedidos', { headers: getAuthHeaders() })
        ]);
        if (resKpis && resKpis.ok) {
            AdminState.kpis = await resKpis.json();
            if (AdminState.pestañaActiva === 'dashboard') {
                renderizarKPIsDashboard(AdminState.kpis);
            }
        }
        if (resPedidos && resPedidos.ok) {
            const nuevosPedidos = await resPedidos.json();
            const prevSig = (AdminState.pedidos || []).map(p => `${p.id}:${p.estado}`).join('|');
            const newSig = nuevosPedidos.map(p => `${p.id}:${p.estado}`).join('|');
            AdminState.pedidos = nuevosPedidos;
            actualizarConteosFiltrosPedidos();
            actualizarBadgesNavegacion();

            // Solo refrescar la vista si hubo un cambio real en los pedidos
            if (prevSig !== newSig) {
                if (AdminState.pestañaActiva === 'dashboard') renderizarPedidosUrgentesDashboard();
                if (AdminState.pestañaActiva === 'pedidos') renderizarTablaPedidos();
                if (AdminState.pestañaActiva === 'historial') cargarHistorialAdmin();
                if (AdminState.pestañaActiva === 'pos') renderizarHistorialVentasPos();
            }
        }
    } catch (e) {
        // Silencioso
    }
}

function abrirAdminDrawer() {
    const drawer = document.getElementById('admin-nav-drawer');
    const backdrop = document.getElementById('admin-nav-drawer-backdrop');
    if (drawer) {
        drawer.classList.add('active');
        drawer.setAttribute('aria-hidden', 'false');
    }
    if (backdrop) {
        backdrop.classList.add('active');
        backdrop.setAttribute('aria-hidden', 'false');
    }
}

function cerrarAdminDrawer() {
    const drawer = document.getElementById('admin-nav-drawer');
    const backdrop = document.getElementById('admin-nav-drawer-backdrop');
    if (drawer) {
        drawer.classList.remove('active');
        drawer.setAttribute('aria-hidden', 'true');
    }
    if (backdrop) {
        backdrop.classList.remove('active');
        backdrop.setAttribute('aria-hidden', 'true');
    }
}

function cambiarPestanaAdmin(tabName) {
    AdminState.pestañaActiva = tabName;
    document.querySelectorAll('.admin-tab-pane').forEach(p => p.style.display = 'none');

    const pane = document.getElementById(`tab-content-${tabName}`);
    if (pane) pane.style.display = 'block';

    document.querySelectorAll('.admin-nav-item button, .admin-nav-pill[data-tab], .admin-drawer-item[data-tab]').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-tab') === tabName);
    });

    // Actualizar indicador visual de la sección activa en el Header Maestro
    const tabMeta = {
        dashboard: { icon: '📊', title: 'Dashboard General' },
        pos: { icon: '🏪', title: 'Local' },
        pedidos: { icon: '🛵', title: 'Pedidos en Vivo' },
        catalogo: { icon: '🥤', title: 'Productos & Inventario' },
        servicios: { icon: '🎪', title: 'Servicios & Eventos' },
        historial: { icon: '📜', title: 'Historial de Ventas' },
        config: { icon: '⚙️', title: 'Configuración Negocio' },
        admins: { icon: '👥', title: 'Administradores' },
        clientes: { icon: '🌟', title: 'Clientes & Puntos' },
        juegos: { icon: '🎮', title: 'Ruleta & Raspa' }
    };
    const meta = tabMeta[tabName] || { icon: '📋', title: tabName };
    const pillIcon = document.getElementById('admin-active-tab-icon');
    const pillTitle = document.getElementById('admin-active-tab-title');
    if (pillIcon) pillIcon.textContent = meta.icon;
    if (pillTitle) pillTitle.textContent = meta.title;

    // Cerrar automáticamente el menú drawer para enfocar el contenido
    cerrarAdminDrawer();

    if (tabName === 'dashboard') cargarDashboard();
    else if (tabName === 'pos') cargarPosAdmin();
    else if (tabName === 'pedidos') cargarPedidosAdmin();
    else if (tabName === 'catalogo') cargarGranizadosAdmin();
    else if (tabName === 'historial') cargarHistorialAdmin();
    else if (tabName === 'config') {
        cargarConfiguracionAdmin();
        setTimeout(() => { if (adminMap) adminMap.invalidateSize(); }, 250);
    }
    else if (tabName === 'admins') {
        cargarAdministradoresAdmin();
    }
    else if (tabName === 'clientes') {
        cargarClientesAdmin();
    }
    else if (tabName === 'juegos') {
        cargarConfigJuegosAdmin();
    }
    else if (tabName === 'servicios') {
        cargarServiciosAdmin();
    }
}

async function actualizarDatosAdmin() {
    await cargarDashboard();
}

// ==========================================================
// 1. DASHBOARD & FINANZAS EJECUTIVAS
// ==========================================================
async function cargarDashboard() {
    actualizarSaludoYFechaAdmin();

    const headers = getAuthHeaders();

    const pKpis = fetch('/api/admin/dashboard/resumen', { headers })
        .then(r => r.ok ? r.json() : null)
        .then(data => {
            if (data) {
                AdminState.kpis = data;
                renderizarKPIsDashboard(AdminState.kpis);
            }
        })
        .catch(err => console.error('Error al cargar KPIs:', err));

    const pPedidos = fetch('/api/admin/pedidos', { headers })
        .then(r => r.ok ? r.json() : null)
        .then(data => {
            if (data) {
                AdminState.pedidos = data;
                actualizarConteosFiltrosPedidos();
                actualizarBadgesNavegacion();
                renderizarPedidosUrgentesDashboard();
            }
        })
        .catch(err => console.error('Error al cargar pedidos dashboard:', err));

    const pGranizados = fetch('/api/admin/granizados', { headers })
        .then(r => r.ok ? r.json() : null)
        .then(data => {
            if (data) {
                AdminState.granizados = data;
                renderizarAlertasStockDashboard();
                actualizarBadgesNavegacion();
            }
        })
        .catch(err => console.error('Error al cargar granizados dashboard:', err));

    const pAdmins = fetch('/api/admin/usuarios', { headers })
        .then(r => r.ok ? r.json() : null)
        .then(data => {
            if (data) {
                AdminState.admins = data;
                actualizarBadgesNavegacion();
            }
        })
        .catch(err => console.error('Error al cargar administradores:', err));

    await Promise.allSettled([pKpis, pPedidos, pGranizados, pAdmins]);
}

function renderizarKPIsDashboard(kpis) {
    // 1. Ventas de Hoy
    const ventasHoy = kpis.ventasHoy || 0;
    const pedidosHoy = kpis.pedidosHoy || 0;
    const ticketPromedio = kpis.ticketPromedio || (pedidosHoy > 0 ? Math.round(ventasHoy / pedidosHoy) : 0);

    const elVentasHoy = document.getElementById('kpi-ventas-hoy');
    if (elVentasHoy) elVentasHoy.textContent = fmtMoney(ventasHoy);

    const elPedidosHoyBadge = document.getElementById('kpi-pedidos-hoy-badge');
    if (elPedidosHoyBadge) elPedidosHoyBadge.textContent = `⚡ ${pedidosHoy} pedido${pedidosHoy !== 1 ? 's' : ''} hoy`;

    const elTicket = document.getElementById('kpi-ticket-promedio');
    if (elTicket) elTicket.textContent = `Ticket: ${fmtMoney(ticketPromedio)}`;

    const elVentasHoyLocal = document.getElementById('kpi-ventas-hoy-local');
    if (elVentasHoyLocal) elVentasHoyLocal.textContent = `🏪 Local: ${fmtMoney(kpis.ventasHoyLocal || 0)}`;

    const elVentasHoyDomi = document.getElementById('kpi-ventas-hoy-domi');
    if (elVentasHoyDomi) elVentasHoyDomi.textContent = `🌐 Domicilios Web: ${fmtMoney(kpis.ventasHoyDomicilio || 0)}`;

    // 2. Ventas Totales y Mes
    const elVentasTotales = document.getElementById('kpi-ventas-totales');
    if (elVentasTotales) elVentasTotales.textContent = fmtMoney(kpis.ventasTotales || 0);

    const elVentasMes = document.getElementById('kpi-ventas-mes-badge');
    if (elVentasMes) elVentasMes.textContent = `Mes: ${fmtMoney(kpis.ventasMes || 0)}`;

    const elTotalCount = document.getElementById('kpi-total-pedidos-count');
    if (elTotalCount) elTotalCount.textContent = `${kpis.totalPedidos || AdminState.pedidos.length} órdenes`;

    const elVentasTotLocal = document.getElementById('kpi-ventas-totales-local');
    if (elVentasTotLocal) elVentasTotLocal.textContent = `🏪 Local: ${fmtMoney(kpis.ventasTotalesLocal || 0)}`;

    const elVentasTotDomi = document.getElementById('kpi-ventas-totales-domi');
    if (elVentasTotDomi) elVentasTotDomi.textContent = `🌐 Domicilios Web: ${fmtMoney(kpis.ventasTotalesDomicilio || 0)}`;

    // 2.1 Caja Mostrador Hoy (Arqueo)
    const elCajaHoy = document.getElementById('kpi-pos-caja-hoy');
    if (elCajaHoy) elCajaHoy.textContent = fmtMoney(kpis.ventasHoyLocal || 0);

    const elEfectivoSub = document.getElementById('kpi-pos-efectivo-sub');
    if (elEfectivoSub) elEfectivoSub.textContent = `💵 Efectivo: ${fmtMoney(kpis.cajaHoyEfectivo || 0)}`;

    const elDigitalSub = document.getElementById('kpi-pos-digital-sub');
    if (elDigitalSub) elDigitalSub.textContent = `📱 Digital: ${fmtMoney(kpis.cajaHoyDigital || 0)}`;

    // Header POS stats
    const elPosStatPedidos = document.getElementById('pos-stat-pedidos-count');
    if (elPosStatPedidos) elPosStatPedidos.textContent = kpis.pedidosHoyLocal || 0;

    const elPosStatTotal = document.getElementById('pos-stat-total-hoy');
    if (elPosStatTotal) elPosStatTotal.textContent = fmtMoney(kpis.ventasHoyLocal || 0);

    // 3. Pedidos Activos (Recibidos + En Preparación + En Camino)
    const activos = (kpis.pedidosPendientes || 0) + (kpis.pedidosEnPreparacion || 0) + (kpis.pedidosEnCamino || 0);
    const elActivos = document.getElementById('kpi-pedidos-activos-count');
    if (elActivos) elActivos.textContent = activos;

    const elPendientesSub = document.getElementById('kpi-pendientes-sub');
    if (elPendientesSub) elPendientesSub.textContent = `${kpis.pedidosPendientes || 0} por batir`;

    const elCaminoSub = document.getElementById('kpi-camino-sub');
    if (elCaminoSub) elCaminoSub.textContent = `${kpis.pedidosEnCamino || 0} en ruta`;

    // 4. Stock Bajo Alertas
    const stockBajoCount = (AdminState.granizados || []).filter(g => (g.stockDisponible ?? 25) <= 10).length;
    const elStockAlerta = document.getElementById('kpi-stock-alerta-count');
    if (elStockAlerta) elStockAlerta.textContent = stockBajoCount;

    // 4.1. Servicios & Eventos (Cotizaciones)
    const servPendientes = kpis.solicitudesServiciosPendientes || 0;
    const servTotal = kpis.totalSolicitudesServicios || 0;
    const elServCount = document.getElementById('kpi-servicios-pendientes-count');
    if (elServCount) elServCount.textContent = servPendientes;
    const elServSub = document.getElementById('kpi-servicios-pendientes-sub');
    if (elServSub) elServSub.textContent = `${servPendientes} pendiente${servPendientes !== 1 ? 's' : ''}`;
    const elServTot = document.getElementById('kpi-servicios-total-count');
    if (elServTot) elServTot.textContent = `${servTotal} cotizacion${servTotal !== 1 ? 'es' : ''}`;

    // 5. Resumen de Ventas con Gráfica de 7 Días (Imagen 4)
    renderizarResumenVentasDashboard(kpis);

    // 6. Stock Bajo / Reponer (Imagen 5)
    renderizarStockBajoDashboard();

    // 7. Ranking Real de Sabores Más Vendidos (Imagen 2)
    renderizarTopSabores();
}

function renderizarResumenVentasDashboard(kpis) {
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('dash-res-hoy', fmtMoney(kpis.ventasHoy || 0));
    setTxt('dash-res-semana', fmtMoney(kpis.ventasSemana || kpis.ventasHoy || 0));
    setTxt('dash-res-mes', fmtMoney(kpis.ventasMes || kpis.ventasTotales || 0));
    setTxt('dash-ticket-prom-pill', `Ticket prom: ${fmtMoney(kpis.ticketPromedio || 0)}`);
    setTxt('dash-res-subtotal-prod', fmtMoney(kpis.subtotalProductos || 0));
    setTxt('dash-res-total-envios', fmtMoney(kpis.totalEnvios || 0));

    // Gráfica de barras Últimos 7 Días
    const chartContainer = document.getElementById('dash-chart-7days');
    if (!chartContainer) return;

    let dias = kpis.ventasUltimos7Dias || [];
    if (!dias || dias.length === 0) {
        const hoy = new Date();
        const diasNombres = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        dias = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(hoy);
            d.setDate(hoy.getDate() - i);
            dias.push({ dia: diasNombres[d.getDay()], total: 0 });
        }
    }

    const maxVal = Math.max(...dias.map(d => d.total || 0), 10000);

    chartContainer.innerHTML = dias.map(d => {
        const tot = d.total || 0;
        const pct = tot > 0 ? Math.max(Math.round((tot / maxVal) * 100), 20) : 14;
        return `
            <div class="dash-chart-col" title="${d.dia}: ${fmtMoney(tot)}">
                <div class="dash-chart-capsule" style="height: ${pct}%;"></div>
                <span class="dash-chart-day-label">${d.dia}</span>
            </div>
        `;
    }).join('');
}

function renderizarStockBajoDashboard() {
    const container = document.getElementById('dash-low-stock-items-container');
    if (!container) return;

    const bajos = (AdminState.granizados || []).filter(g => (g.stockDisponible ?? 25) <= 3);

    if (bajos.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:28px 16px; color:var(--mut); background:rgba(255,255,255,0.02); border-radius:14px;">
                <div style="font-size:1.8rem; margin-bottom:6px;">✨🥤</div>
                <div style="font-weight:700; color:#fff;">¡Inventario Abastecido!</div>
                <small>Todos los granizados cuentan con más de 3 existencias disponibles.</small>
            </div>
        `;
        return;
    }

    container.innerHTML = bajos.map(g => {
        const esAgotado = (g.stockDisponible ?? 0) <= 0;
        const badgeClass = esAgotado ? 'dash-stock-badge-low empty' : 'dash-stock-badge-low';
        const badgeText = esAgotado ? 'Agotado' : `${g.stockDisponible} rest.`;
        const imgUrl = g.imagen || 'https://images.unsplash.com/photo-1546171753-97d7676e4602?auto=format&fit=crop&w=150&q=80';

        return `
            <div class="dash-stock-item-card">
                <img src="${imgUrl}" class="dash-stock-thumb" alt="${g.nombre}">
                <div class="dash-stock-info">
                    <div class="dash-stock-name">${g.nombre}</div>
                    <small class="dash-stock-meta">${fmtMoney(g.precio)} · ${g.categoria || 'Granizado'}</small>
                </div>
                <span class="${badgeClass}">${badgeText}</span>
                <button onclick="editarGranizadoInline('${g.id}')" class="btn-stock-quick-edit" title="Editar stock en catálogo">
                    ✏️
                </button>
            </div>
        `;
    }).join('');
}

function renderizarPedidosUrgentesDashboard() {
    const container = document.getElementById('dash-urgent-orders-list');
    if (!container) return;

    // En el Dashboard SOLO se muestran solicitudes web pendientes de validación de comprobante WhatsApp
    const solicitudesAccion = (AdminState.pedidos || []).filter(p => p.estado === 'PENDIENTE_VALIDACION');

    if (solicitudesAccion.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align:center; padding:36px 20px; color:var(--mut); background:rgba(255,255,255,0.02); border-radius:16px; border:1px dashed rgba(255,255,255,0.08);">
                <div style="font-size:2.2rem; margin-bottom:8px;">✨📱</div>
                <div style="font-weight:800; color:#fff; font-size:1.05rem;">¡Sin solicitudes pendientes por validar!</div>
                <small style="color:var(--mut);">No hay compras web que requieran verificación de comprobante. Las órdenes en curso están en la pestaña <b>Pedidos en Vivo</b>.</small>
            </div>
        `;
        return;
    }

    container.innerHTML = solicitudesAccion.map(p => {
        const fecha = new Date(p.fechaCreacion);
        const horaStr = fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const itemsStr = (p.items || []).map(i => {
            const esPrem = i.esPremio || (i.puntosCanjeados && i.puntosCanjeados > 0);
            return `${i.cantidad}x ${i.granizadoNombre || i.nombreGranizado || 'Granizado'} (${i.tamano || '12oz'})${esPrem ? ' [🎁 PREMIO]' : ''}`;
        }).join(' · ');

        let telLimpio = (p.clienteTelefono || '').replace(/[^0-9]/g, '');
        if (!telLimpio.startsWith('57') && telLimpio.length === 10) telLimpio = '57' + telLimpio;

        const esPuntos = p.metodoPago === 'GRANIPOINTS' || (p.total === 0 && (p.puntosUsados > 0 || p.descuentoPuntos > 0));
        const esEfectivo = p.metodoPago === 'EFECTIVO';
        const msgWpValidar = esPuntos
            ? encodeURIComponent(`¡Hola ${p.clienteNombre}! 🥤 Te contactamos de GRANIFRESH sobre tu pedido ${p.codigoPedido} canjeado con tus GraniPoints (100% Gratis). ¡Ya está entrando a preparación! Te avisaremos cuando esté listo. 🧊`)
            : (esEfectivo
            ? encodeURIComponent(`¡Hola ${p.clienteNombre}! 🥤 Te contactamos de GRANIFRESH sobre tu pedido ${p.codigoPedido} con pago en efectivo para recoger en el local. ¿Nos confirmas a qué hora pasas por tus granizados para tenerlos listos y recién batidos?`)
            : encodeURIComponent(`¡Hola ${p.clienteNombre}! 🥤 Te contactamos de GRANIFRESH sobre tu solicitud web ${p.codigoPedido}. ¿Nos puedes compartir tu comprobante de pago por aquí para validar tu pedido e iniciar el batido?`));

        return `
            <div class="dash-urgent-card">
                <div class="dash-urgent-header">
                    <span class="dash-urgent-code">${escapeHtmlAdmin(p.codigoPedido || '')}</span>
                    <span class="dash-urgent-time">🕒 ${horaStr}</span>
                </div>
                <div>
                    <div class="dash-urgent-client">${escapeHtmlAdmin(p.clienteNombre || '')}</div>
                    <div class="dash-urgent-addr">${(p.tipoEntrega === 'RECOGIDA' || p.costoEnvio === 0) ? '🛍️ Recogida en Local' : `📍 ${escapeHtmlAdmin(p.clienteDireccion || '')} ${p.barrio ? `(${escapeHtmlAdmin(p.barrio)})` : ''}`}</div>
                </div>
                <div class="dash-urgent-items">
                    🥤 ${itemsStr}
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(0,0,0,0.25); border-radius:8px; padding:6px 10px; margin:4px 0 10px 0;">
                    <span style="font-size:0.8rem; color:var(--mut);">${esPuntos ? '🎁 Fidelización:' : (esEfectivo ? 'Pago:' : 'Transferencia:')} <strong style="color:${esPuntos ? '#10B981' : (esEfectivo ? '#34D399' : '#fff')};">${esPuntos ? 'GRANIPOINTS (Gratis)' : (p.metodoPago || 'NEQUI')}</strong></span>
                    <strong style="color:${esPuntos ? '#10B981' : 'var(--li)'}; font-size:1.05rem;">${esPuntos ? '$0 (100% Puntos)' : fmtMoney(p.total)}</strong>
                </div>
                <div class="dash-urgent-footer" style="flex-wrap:wrap; gap:8px;">
                    <a href="https://wa.me/${telLimpio}?text=${msgWpValidar}" target="_blank" title="${esPuntos ? 'Notificar al Cliente' : (esEfectivo ? 'Abrir Chat de WhatsApp con el Cliente' : 'Abrir Chat de WhatsApp para Comprobante')}" style="background:#25D366; text-decoration:none; display:inline-flex; align-items:center; gap:5px; color:#fff; border-radius:8px; padding:7px 11px; font-weight:800; font-size:0.8rem;">
                        ${esPuntos ? '💬 Notificar Cliente' : (esEfectivo ? '💬 Contactar Cliente' : '💬 Ver Comprobante')}
                    </a>
                    <div style="display:flex; gap:6px; margin-left:auto;">
                        <button onclick="cambiarEstadoPedido('${p.id}', 'RECIBIDO')" class="btn-approve-req" title="Aprobar pedido y enviar a cocina para batido">
                            ✅ Aprobar Pedido
                        </button>
                        <button onclick="eliminarPedidoAdmin('${p.id}', '${p.codigoPedido}')" class="btn-reject-req" title="Descartar o rechazar solicitud no pagada">
                            🗑️ Rechazar
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function renderizarTopSabores() {
    const container = document.getElementById('dash-top-flavors-container');
    if (!container) return;

    // Contar ventas reales de pedidos no cancelados
    const conteo = {};
    (AdminState.pedidos || []).forEach(p => {
        if (p.estado !== 'CANCELADO') {
            (p.items || []).forEach(it => {
                const nombre = it.granizadoNombre || it.nombreGranizado || it.nombre;
                if (nombre) {
                    conteo[nombre] = (conteo[nombre] || 0) + (it.cantidad || 1);
                }
            });
        }
    });

    const items = Object.entries(conteo)
        .map(([nombre, cantidad]) => ({ nombre, cantidad }))
        .sort((a, b) => b.cantidad - a.cantidad);

    if (items.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:32px 16px; color:var(--mut); background:rgba(255,255,255,0.02); border-radius:14px;">
                <div style="font-size:2rem; margin-bottom:6px;">🥤📊</div>
                <div style="font-weight:700; color:#fff;">Aún no hay compras completadas</div>
                <small>En cuanto los clientes compren granizados desde la web, aquí verás el ranking real de sabores más vendidos.</small>
            </div>
        `;
        return;
    }

    const maxCant = Math.max(...items.map(i => i.cantidad), 1);

    container.innerHTML = items.slice(0, 5).map((it, idx) => {
        const pct = Math.round((it.cantidad / maxCant) * 100);
        return `
            <div class="top-flavor-row">
                <div class="top-flavor-info">
                    <span style="color:#fff; font-weight:800;">#${idx + 1} ${it.nombre}</span>
                    <span style="color:var(--cy); font-weight:900;">${it.cantidad} ${it.cantidad === 1 ? 'vaso' : 'vasos'}</span>
                </div>
                <div class="top-flavor-bar-wrap">
                    <div class="top-flavor-bar-fill" style="width: ${pct}%;"></div>
                </div>
            </div>
        `;
    }).join('');
}

function renderizarAlertasStockDashboard() {
    const stockBajos = (AdminState.granizados || []).filter(g => (g.stockDisponible ?? 25) <= 10);
    const elStockAlerta = document.getElementById('kpi-stock-alerta-count');
    if (elStockAlerta) elStockAlerta.textContent = stockBajos.length;
}

function actualizarBadgesNavegacion() {
    const pedidos = AdminState.pedidos || [];
    const granizados = AdminState.granizados || [];

    // 1. Contador del Dashboard: Solicitudes Web pendientes de acción / validación (PENDIENTE_VALIDACION)
    const solicitudesPendientes = pedidos.filter(p => p.estado === 'PENDIENTE_VALIDACION').length;
    const badgeDashboard = document.getElementById('badge-nav-dashboard') || document.getElementById('badge-nav-alertas');
    if (badgeDashboard) {
        badgeDashboard.textContent = solicitudesPendientes;
        badgeDashboard.classList.remove('hidden');
        if (solicitudesPendientes > 0) {
            badgeDashboard.style.background = '#FF0055';
            badgeDashboard.style.color = '#FFFFFF';
            badgeDashboard.style.boxShadow = '0 0 12px rgba(255, 0, 85, 0.7)';
        } else {
            badgeDashboard.style.background = 'rgba(255, 255, 255, 0.12)';
            badgeDashboard.style.color = 'var(--mut)';
            badgeDashboard.style.boxShadow = 'none';
        }
    }

    // 2. Contador de Pedidos: Todos los pedidos en proceso en vivo (excluye solo los archivados ENTREGADO y CANCELADO)
    const pedidosActivos = pedidos.filter(p => p.estado !== 'ENTREGADO' && p.estado !== 'CANCELADO').length;
    const badgePedidos = document.getElementById('badge-nav-pedidos-activos');
    if (badgePedidos) {
        badgePedidos.textContent = pedidosActivos;
        if (pedidosActivos > 0) {
            badgePedidos.style.background = '#00FF87';
            badgePedidos.style.color = '#04140B';
            badgePedidos.style.boxShadow = '0 0 10px rgba(0, 255, 135, 0.4)';
        } else {
            badgePedidos.style.background = 'rgba(255, 255, 255, 0.12)';
            badgePedidos.style.color = 'var(--mut)';
            badgePedidos.style.boxShadow = 'none';
        }
    }

    // Badge en botón de acceso rápido del Header
    const badgeHeaderPedidos = document.getElementById('badge-header-pedidos-activos');
    if (badgeHeaderPedidos) {
        badgeHeaderPedidos.textContent = pedidosActivos;
        badgeHeaderPedidos.style.display = pedidosActivos > 0 ? 'inline-flex' : 'none';
    }

    // 3. Contador de Productos & Inventario
    const badgeTotalProds = document.getElementById('badge-nav-total-productos');
    if (badgeTotalProds) {
        badgeTotalProds.textContent = granizados.length;
    }

    // 4. Contador de Historial (Pedidos completados/archivados)
    const badgeHistorial = document.getElementById('badge-nav-historial');
    if (badgeHistorial) {
        const historialCount = pedidos.filter(p => p.estado === 'ENTREGADO' || p.estado === 'CANCELADO').length;
        badgeHistorial.textContent = historialCount;
    }

    // 5. Contador de Administradores
    const badgeAdmins = document.getElementById('badge-nav-admins');
    if (badgeAdmins) {
        const countAdmins = (AdminState.admins && AdminState.admins.length) ? AdminState.admins.length : 1;
        badgeAdmins.textContent = countAdmins;
    }

    // 6. Contador de Servicios & Eventos (Solicitudes de cotización pendientes)
    const badgeServicios = document.getElementById('badge-nav-servicios');
    if (badgeServicios) {
        const pendientes = (AdminState.solicitudesServicios || []).filter(s => s.estado === 'PENDIENTE').length;
        const total = (AdminState.servicios || []).length;
        badgeServicios.textContent = pendientes > 0 ? `${pendientes} pend` : total;
        if (pendientes > 0) {
            badgeServicios.style.background = '#FFB703';
            badgeServicios.style.color = '#04140B';
            badgeServicios.style.boxShadow = '0 0 10px rgba(255, 183, 3, 0.5)';
        } else {
            badgeServicios.style.background = 'rgba(255, 255, 255, 0.12)';
            badgeServicios.style.color = 'var(--mut)';
            badgeServicios.style.boxShadow = 'none';
        }
    }
}

// ==========================================================
// 2. GESTOR DE PEDIDOS A DOMICILIO (TABLA & FILTROS)
// ==========================================================
async function cargarPedidosAdmin() {
    try {
        const res = await fetch('/api/admin/pedidos', { headers: getAuthHeaders() });
        if (!res.ok) return;
        AdminState.pedidos = await res.json();
        actualizarConteosFiltrosPedidos();
        renderizarTablaPedidos();
        actualizarBadgesNavegacion();
    } catch (err) {
        console.error('Error al cargar pedidos:', err);
    }
}

function actualizarConteosFiltrosPedidos() {
    const p = AdminState.pedidos || [];
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const activos = p.filter(x => x.estado !== 'ENTREGADO' && x.estado !== 'CANCELADO');
    setTxt('count-order-todos', activos.length);
    setTxt('count-order-recibido', p.filter(x => x.estado === 'RECIBIDO' || x.estado === 'PENDIENTE_VALIDACION').length);
    if (document.getElementById('count-order-prep')) {
        setTxt('count-order-prep', p.filter(x => x.estado === 'EN_PREPARACION').length);
    }
    setTxt('count-order-camino', p.filter(x => x.estado === 'EN_CAMINO').length);
}

function renderizarTablaPedidos() {
    const tbody = document.getElementById('tabla-pedidos-body');
    if (!tbody) return;

    // Solo se muestran pedidos activos en vivo (los entregados pasan automáticamente a Historial)
    let lista = (AdminState.pedidos || []).filter(p => p.estado !== 'ENTREGADO');

    // Filtro por Estado en Vivo
    if (AdminState.filtroEstadoPedido !== 'TODOS') {
        if (AdminState.filtroEstadoPedido === 'RECIBIDO') {
            lista = lista.filter(p => p.estado === 'RECIBIDO' || p.estado === 'PENDIENTE_VALIDACION');
        } else {
            lista = lista.filter(p => p.estado === AdminState.filtroEstadoPedido);
        }
    }

    // Buscador reactivo
    const q = AdminState.busquedaPedido;
    if (q) {
        lista = lista.filter(p => {
            const cod = (p.codigoPedido || '').toLowerCase();
            const nom = (p.clienteNombre || '').toLowerCase();
            const tel = (p.clienteTelefono || '').toLowerCase();
            const dir = (p.clienteDireccion || '').toLowerCase();
            const bar = (p.barrio || '').toLowerCase();
            return cod.includes(q) || nom.includes(q) || tel.includes(q) || dir.includes(q) || bar.includes(q);
        });
    }

    if (lista.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding:40px; color:var(--mut);">
                    <div style="font-size:2rem; margin-bottom:8px;">✨🛵</div>
                    <div style="font-weight:700; color:#fff;">No hay pedidos en este estado en cocina ni ruta</div>
                    <small>Los pedidos completados se archivan automáticamente en la pestaña <b>Historial & Auditoría</b>.</small>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = lista.map(p => {
        const fecha = new Date(p.fechaCreacion);
        const fechaStr = fecha.toLocaleDateString([], { month: 'short', day: 'numeric' });
        const horaStr = fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const itemsResumen = (p.items || []).map(it => {
            const esPrem = it.esPremio || (it.puntosCanjeados && it.puntosCanjeados > 0);
            const premBadge = esPrem ? ` <span style="background:rgba(255,183,3,0.18); color:#FFB703; border:1px solid rgba(255,183,3,0.4); padding:1px 6px; border-radius:4px; font-size:0.7rem; font-weight:800;">🎁 PREMIO (${it.puntosCanjeados || 100} pts)</span>` : '';
            return `<b>${it.cantidad}x</b> ${it.granizadoNombre} <small style="color:var(--cy);">(${it.tamano || '12oz'})</small>${premBadge}`;
        }).join('<br>');

        // Botón progresivo de estado: avanza solo al siguiente estado lógico
        let btnSiguiente = '';
        if (p.estado === 'PENDIENTE_VALIDACION') {
            btnSiguiente = `
                <button onclick="cambiarEstadoPedido('${p.id}', 'RECIBIDO')" class="btn-step-next prep" style="background:#10B981;" title="Validar comprobante y registrar orden">
                    ✅ Aprobar
                </button>
            `;
        } else if (p.estado === 'RECIBIDO' || p.estado === 'EN_PREPARACION') {
            btnSiguiente = `
                <button onclick="cambiarEstadoPedido('${p.id}', 'EN_CAMINO')" class="btn-step-next route" title="Despachar en ruta con domiciliario express">
                    🛵 Despachar
                </button>
            `;
        } else if (p.estado === 'EN_CAMINO') {
            btnSiguiente = `
                <button onclick="cambiarEstadoPedido('${p.id}', 'ENTREGADO')" class="btn-step-next done" title="Marcar como entregado (se archivará en Historial)">
                    ✅ Marcar Entregado
                </button>
            `;
        }

        return `
            <tr>
                <td>
                    <strong style="color:var(--cy); font-size:0.95rem;">${escapeHtmlAdmin(p.codigoPedido || '')}</strong>
                    <div style="font-size:0.75rem; color:var(--mut);">${fechaStr} · ${horaStr}</div>
                </td>
                <td>
                    <div style="font-weight:800; color:#fff;">${escapeHtmlAdmin(p.clienteNombre || '')}</div>
                    <a href="https://wa.me/${(p.clienteTelefono || '').replace(/[^0-9]/g, '')}" target="_blank" style="font-size:0.8rem; color:#25D366; text-decoration:none; font-weight:700;">
                        📱 ${escapeHtmlAdmin(p.clienteTelefono || '')}
                    </a>
                </td>
                <td>
                    <div style="color:#fff;">${(p.tipoEntrega === 'RECOGIDA' || p.costoEnvio === 0) ? '🛍️ Recogida en Local' : escapeHtmlAdmin(p.clienteDireccion || '')}</div>
                    <small style="color:var(--mut);">${p.barrio ? `Barrio: ${escapeHtmlAdmin(p.barrio)}` : ''} ${p.indicaciones ? `· ${escapeHtmlAdmin(p.indicaciones)}` : ''}</small>
                </td>
                <td style="font-size:0.84rem; line-height:1.4;">${itemsResumen}</td>
                <td>
                    <div style="font-weight:900; color:var(--li); font-size:1.05rem;">${fmtMoney(p.total)}</div>
                    <small style="color:var(--mut); font-weight:700;">${p.metodoPago || 'NEQUI'}</small>
                </td>
                <td>
                    <span class="status-badge status-${p.estado}">
                        ${p.estado.replace('_', ' ')}
                    </span>
                </td>
                <td style="text-align:right;">
                    <div style="display:flex; justify-content:flex-end; align-items:center; gap:8px;">
                        ${btnSiguiente}
                        <button onclick="abrirModalDetallePedido('${p.id}')" class="btn-icon-action btn-icon-view" title="Inspeccionar Ticket Digital">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                        </button>
                        <button onclick="notificarClienteWhatsApp('${p.id}')" class="btn-icon-action btn-icon-wa" title="Enviar Notificación por WhatsApp">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                        </button>
                        <button onclick="eliminarPedidoAdmin('${p.id}', '${p.codigoPedido}')" class="btn-icon-action btn-icon-del" title="Eliminar pedido permanentemente">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function renderizarPedidosCocinaYRuta() {
    actualizarConteosFiltrosPedidos();
    renderizarTablaPedidos();
}
window.renderizarPedidosCocinaYRuta = renderizarPedidosCocinaYRuta;

function renderizarHistorialAdmin() {
    if (typeof cargarHistorialAdmin === 'function') {
        cargarHistorialAdmin();
    }
}
window.renderizarHistorialAdmin = renderizarHistorialAdmin;

window.cambiarEstadoPedido = async function cambiarEstadoPedido(id, nuevoEstado, btnElement) {
    if (!id) return;

    const idStr = String(id);
    const pedido = (AdminState.pedidos || []).find(p => String(p.id) === idStr);

    if (btnElement) {
        btnElement.disabled = true;
        btnElement.style.opacity = '0.6';
    }

    try {
        const res = await fetch(`/api/admin/pedidos/${idStr}/estado`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ estado: nuevoEstado, notasAdmin: '' })
        });
        if (!res.ok) {
            throw new Error('Error al actualizar estado en servidor');
        }

        const data = await res.json().catch(() => ({}));
        const updated = data.pedido;

        const idx = (AdminState.pedidos || []).findIndex(p => String(p.id) === idStr);
        if (idx !== -1) {
            if (updated) {
                AdminState.pedidos[idx] = updated;
            } else if (pedido) {
                pedido.estado = nuevoEstado;
            }
        }

        let msgToast = `Pedido actualizado a ${nuevoEstado.replace(/_/g, ' ')}`;
        if (nuevoEstado === 'ENTREGADO') {
            msgToast = '🎉 Pedido entregado: Archivado en Historial & Auditoría';
        } else if (nuevoEstado === 'EN_CAMINO') {
            msgToast = '🛵 Pedido despachado en ruta con domiciliario express';
        } else if (nuevoEstado === 'RECIBIDO') {
            msgToast = '📥 Pedido recibido y confirmado';
        }
        if (window.showToast) window.showToast(msgToast, 'success');

        actualizarConteosFiltrosPedidos();
        renderizarTablaPedidos();
        renderizarHistorialVentasPos();
        renderizarPedidosUrgentesDashboard();
        if (AdminState.pestañaActiva === 'historial') {
            cargarHistorialAdmin();
        }
        actualizarBadgesNavegacion();

        if (AdminState.pestañaActiva === 'dashboard') {
            fetch('/api/admin/dashboard/resumen', { headers: getAuthHeaders() })
                .then(r => r.ok ? r.json() : null)
                .then(k => {
                    if (k) {
                        AdminState.kpis = k;
                        renderizarKPIsDashboard(k);
                    }
                })
                .catch(() => {});
        }
    } catch (e) {
        console.error('Error al actualizar estado del pedido:', e);
        if (window.showToast) window.showToast('Error al actualizar el estado del pedido', 'error');
        renderizarTablaPedidos();
        renderizarPedidosUrgentesDashboard();
    }
};

window.eliminarPedidoAdmin = async function (id, codigo) {
    if (!id) return;
    if (!confirm(`¿Estás seguro de eliminar el pedido ${codigo || ''}? Esta acción lo borrará permanentemente de los registros.`)) {
        return;
    }

    const idStr = String(id);
    try {
        const res = await fetch(`/api/admin/pedidos/${idStr}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (!res.ok) {
            throw new Error('No se pudo eliminar el pedido');
        }

        const idx = (AdminState.pedidos || []).findIndex(p => String(p.id) === idStr);
        if (idx !== -1) {
            AdminState.pedidos.splice(idx, 1);
        }

        if (window.showToast) window.showToast(`Pedido ${codigo || ''} eliminado permanentemente 🗑️`, 'info');

        actualizarConteosFiltrosPedidos();
        renderizarTablaPedidos();
        renderizarHistorialVentasPos();
        renderizarPedidosUrgentesDashboard();
        if (AdminState.pestañaActiva === 'historial') {
            cargarHistorialAdmin();
        }
        actualizarBadgesNavegacion();

        if (AdminState.pestañaActiva === 'dashboard') {
            fetch('/api/admin/dashboard/resumen', { headers: getAuthHeaders() })
                .then(r => r.ok ? r.json() : null)
                .then(k => {
                    if (k) {
                        AdminState.kpis = k;
                        renderizarKPIsDashboard(k);
                    }
                })
                .catch(() => {});
        }
    } catch (err) {
        console.error('Error al eliminar pedido:', err);
        alert('Error al conectar con el servidor para eliminar el pedido');
    }
};

function notificarClienteWhatsApp(id) {
    const pedido = AdminState.pedidos.find(p => p.id === id);
    if (!pedido) return;

    let tel = (pedido.clienteTelefono || '').replace(/[^0-9]/g, '');
    if (!tel.startsWith('57') && tel.length === 10) tel = '57' + tel;

    const msgs = {
        'RECIBIDO': `¡Hola ${pedido.clienteNombre}! 👋 En GRANIFRESH hemos recibido tu orden *${pedido.codigoPedido}*. Tus granizados 100% fruta natural están siendo preparados para entrega express.`,
        'EN_CAMINO': `¡Tu pedido va en camino! 🛵💨 El repartidor lleva tus granizados en maletín térmico antifusión. Código: *${pedido.codigoPedido}*. Tiempo estimado: unos ${pedido.tiempoEstimadoMinutos || 35} min.`,
        'ENTREGADO': `¡Que disfrutes tu granizado! ❄️🎉 Gracias por elegir GRANIFRESH. Fruta 100% natural sin jarabes artificiales.`
    };

    const texto = msgs[pedido.estado] || `Hola ${pedido.clienteNombre}, actualización de tu pedido *${pedido.codigoPedido}*: Estado ${pedido.estado}`;
    window.open(`https://wa.me/${tel}?text=${encodeURIComponent(texto)}`, '_blank');
}

// Modal Detalle / Ticket Digital con z-index superior
window.abrirModalDetallePedido = function (id) {
    const p = AdminState.pedidos.find(x => x.id === id);
    if (!p) return;

    document.getElementById('modal-ped-codigo').textContent = p.codigoPedido;
    const body = document.getElementById('modal-ped-body');

    const itemsHtml = (p.items || []).map(it => {
        const esPrem = it.esPremio || (it.puntosCanjeados && it.puntosCanjeados > 0);
        const precioBadge = esPrem
            ? `<div style="text-align:right;">
                   <strong style="color:#10B981; font-size:0.95rem;">$0 COP</strong>
                   <span style="display:block; background:rgba(255,183,3,0.18); color:#FFB703; border:1px solid rgba(255,183,3,0.4); padding:2px 8px; border-radius:6px; font-size:0.72rem; font-weight:800; margin-top:2px;">🎁 Reclamado con ${it.puntosCanjeados || 100} pts</span>
               </div>`
            : `<strong style="color:var(--li);">${fmtMoney(it.precioUnitario * it.cantidad)}</strong>`;

        return `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px dashed rgba(255,255,255,0.1); ${esPrem ? 'background:rgba(255,183,3,0.05); border-radius:8px; padding:8px 10px; margin:4px 0;' : ''}">
            <div>
                <strong style="color:#fff;">${it.cantidad}x ${it.granizadoNombre}</strong>
                <div style="font-size:0.8rem; color:var(--cy);">Tamaño: ${it.tamano || '12oz'} ${it.escarchado ? `· Escarchado: ${it.escarchado}` : ''}</div>
                ${esPrem ? `<small style="color:#FFD166; font-weight:700;">🎁 Producto de stock canjeado 100% gratis con GraniPoints</small>` : ''}
            </div>
            ${precioBadge}
        </div>
        `;
    }).join('');

    body.innerHTML = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; background:rgba(255,255,255,0.03); padding:16px; border-radius:16px; border:1px solid rgba(255,255,255,0.08);">
            <div>
                <small style="color:var(--mut);">Cliente:</small>
                <div style="font-weight:800; color:#fff; font-size:1.05rem;">${escapeHtmlAdmin(p.clienteNombre || '')}</div>
                <div style="color:#25D366; font-weight:700;">📱 ${escapeHtmlAdmin(p.clienteTelefono || '')}</div>
            </div>
            <div>
                <small style="color:var(--mut);">Destino de Entrega:</small>
                <div style="color:#fff; font-weight:700;">${(p.tipoEntrega === 'RECOGIDA' || p.costoEnvio === 0) ? '🛍️ Recogida en Local' : escapeHtmlAdmin(p.clienteDireccion || '')}</div>
                <div style="font-size:0.85rem; color:var(--cy);">${p.barrio ? `Barrio: ${escapeHtmlAdmin(p.barrio)}` : ''} ${p.indicaciones ? `· ${escapeHtmlAdmin(p.indicaciones)}` : ''}</div>
            </div>
        </div>

        <!-- MINIMAPA DE UBICACIÓN DE ENTREGA -->
        <div style="margin-top:12px; background:rgba(0,0,0,0.35); border:1px solid rgba(0,255,135,0.22); border-radius:14px; padding:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
                <span style="font-size:0.8rem; font-weight:800; color:#00FF87; letter-spacing:0.5px; text-transform:uppercase; display:flex; align-items:center; gap:6px;">
                    <span>📍</span> Ubicación de Entrega en Mapa
                </span>
                <a id="btn-modal-gmaps-link" href="#" target="_blank" style="font-size:0.75rem; color:#00F0FF; text-decoration:none; font-weight:700; background:rgba(0,240,255,0.1); border:1px solid rgba(0,240,255,0.3); padding:4px 10px; border-radius:8px; display:inline-flex; align-items:center; gap:4px; transition:all 0.15s ease;">
                    🗺️ Ver en Google Maps ↗
                </a>
            </div>
            <div id="modal-ped-minimap" style="width:100%; height:190px; border-radius:10px; overflow:hidden; border:1px solid rgba(255,255,255,0.08); background:#070C09; position:relative;"></div>
        </div>

        <div style="margin-top:14px;">
            <h5 style="color:var(--cy); text-transform:uppercase; font-size:0.8rem; letter-spacing:1px; margin-bottom:8px;">Granizados en la Orden</h5>
            ${itemsHtml}
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; background:rgba(0,240,255,0.06); padding:14px 18px; border-radius:14px; border:1px solid rgba(0,240,255,0.2); margin-top:14px;">
            <div>
                <span style="color:var(--mut); font-size:0.85rem;">Método de Pago:</span>
                <strong style="color:${(p.metodoPago === 'GRANIPOINTS' || (p.total === 0 && (p.puntosUsados > 0 || p.descuentoPuntos > 0))) ? '#10B981' : '#fff'}; display:block; font-size:1.05rem;">${(p.metodoPago === 'GRANIPOINTS' || (p.total === 0 && (p.puntosUsados > 0 || p.descuentoPuntos > 0))) ? '🎁 GraniPoints (100% Gratis)' : (p.metodoPago || 'EFECTIVO')}</strong>
                <span style="color:var(--mut); font-size:0.8rem;">Subtotal: ${fmtMoney(p.subtotal)}${p.descuentoPuntos > 0 ? ` · Canje: -${fmtMoney(p.descuentoPuntos)} (${p.puntosUsados || 0} pts)` : ''} · Envío: ${(p.tipoEntrega === 'RECOGIDA' || p.costoEnvio === 0) ? '$0 (Recogida)' : fmtMoney(p.costoEnvio)}</span>
            </div>
            <div style="text-align:right;">
                <span style="color:var(--mut); font-size:0.85rem;">Total a Cobrar:</span>
                <strong style="color:${(p.metodoPago === 'GRANIPOINTS' || (p.total === 0 && (p.puntosUsados > 0 || p.descuentoPuntos > 0))) ? '#10B981' : 'var(--li)'}; font-size:1.45rem; display:block;">${(p.metodoPago === 'GRANIPOINTS' || (p.total === 0 && (p.puntosUsados > 0 || p.descuentoPuntos > 0))) ? '$0 (100% Puntos)' : fmtMoney(p.total)}</strong>
            </div>
        </div>

        <div style="margin-top:16px; display:flex; align-items:center; justify-content:space-between; gap:12px; background:rgba(255,255,255,0.03); padding:12px 16px; border-radius:12px; border:1px solid rgba(255,255,255,0.06);">
            <span style="font-size:0.88rem; font-weight:700; color:var(--mut);">Estado del Pedido:</span>
            <span class="status-badge status-${p.estado}" style="font-size:0.92rem; padding:4px 14px; font-weight:800;">
                ${p.estado.replace('_', ' ')}
            </span>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px; gap:10px;">
            <button onclick="notificarClienteWhatsApp('${p.id}')" style="flex:1; background:#25D366; border:none; color:#fff; font-weight:800; padding:12px; border-radius:12px; cursor:pointer;">
                💬 Enviar WhatsApp al Cliente
            </button>
            <button onclick="cerrarModales()" class="btn-sidebar-secondary" style="padding:12px 20px;">
                Cerrar
            </button>
        </div>
    `;

    const modal = document.getElementById('modal-detalle-pedido');
    if (modal) {
        modal.classList.add('active');
        setTimeout(() => {
            inicializarMinimapaPedido(p);
        }, 150);
    }
};

let modalPedidoMapInstance = null;

function inicializarMinimapaPedido(p) {
    const mapContainer = document.getElementById('modal-ped-minimap');
    if (!mapContainer) return;

    if (modalPedidoMapInstance) {
        modalPedidoMapInstance.remove();
        modalPedidoMapInstance = null;
    }

    if (typeof L === 'undefined') {
        mapContainer.innerHTML = `<div style="display:grid; place-items:center; height:100%; color:var(--mut); font-size:0.85rem;">Cargando mapa interactivo...</div>`;
        return;
    }

    // Coordenadas preferidas:
    let lat = (p.latitud !== undefined && p.latitud !== null) ? Number(p.latitud) : null;
    let lng = (p.longitud !== undefined && p.longitud !== null) ? Number(p.longitud) : null;

    if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
        const cl = (AdminState.clientes || []).find(c => (c.id && c.id === p.clienteId) || (c.telefono && c.telefono === p.clienteTelefono));
        if (cl && cl.latitud && cl.longitud) {
            lat = Number(cl.latitud);
            lng = Number(cl.longitud);
        }
    }

    // Configuración de la tienda o centro de Cartagena
    const confLat = (AdminState.configuracion && AdminState.configuracion.latitud) ? Number(AdminState.configuracion.latitud) : 10.4075;
    const confLng = (AdminState.configuracion && AdminState.configuracion.longitud) ? Number(AdminState.configuracion.longitud) : -75.5255;
    const esDefaultBahia = (!lat || !lng || (Math.abs(lat - 10.4075) < 0.005 && Math.abs(lng - (-75.5255)) < 0.005));
    const finalLat = (lat && !isNaN(lat)) ? lat : confLat;
    const finalLng = (lng && !isNaN(lng)) ? lng : confLng;
    const tieneGpsExacto = (lat && !isNaN(lat) && lng && !isNaN(lng) && !esDefaultBahia);

    // Link a Google Maps
    const gmapsLink = document.getElementById('btn-modal-gmaps-link');
    if (gmapsLink) {
        if (tieneGpsExacto) {
            gmapsLink.href = `https://www.google.com/maps/search/?api=1&query=${finalLat},${finalLng}`;
        } else {
            const queryDir = encodeURIComponent(`${p.clienteDireccion || ''}, ${p.barrio || ''}, Cartagena, Colombia`);
            gmapsLink.href = `https://www.google.com/maps/search/?api=1&query=${queryDir}`;
        }
    }

    modalPedidoMapInstance = L.map(mapContainer, {
        center: [finalLat, finalLng],
        zoom: tieneGpsExacto ? 16 : 14,
        zoomControl: true,
        scrollWheelZoom: true
    });

    L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        attribution: '&copy; Google Maps'
    }).addTo(modalPedidoMapInstance);

    const pinHtml = `<div style="background:#00FF87; width:34px; height:34px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow:0 0 16px rgba(0,255,135,0.7); border:2.5px solid #000; font-size:1.1rem; cursor:pointer;">🛵</div>`;
    const pinIcon = L.divIcon({
        className: 'delivery-custom-pin',
        html: pinHtml,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
        popupAnchor: [0, -34]
    });

    const marker = L.marker([finalLat, finalLng], { icon: pinIcon }).addTo(modalPedidoMapInstance);
    
    const popupHtml = `
        <div style="font-family:'Outfit',sans-serif; color:#0b130e; min-width:180px; padding:2px;">
            <b style="color:#059669; font-size:0.92rem; display:block; margin-bottom:2px;">🛵 ${escapeHtmlAdmin(p.clienteNombre || 'Cliente')}</b>
            <span style="font-weight:700; font-size:0.86rem; color:#1F2937; display:block;">${escapeHtmlAdmin(p.clienteDireccion || 'Dirección de Entrega')}</span>
            <small style="color:#6B7280; font-weight:600;">${p.barrio ? escapeHtmlAdmin(p.barrio) : 'Domicilio'}</small>
        </div>
    `;
    marker.bindPopup(popupHtml).openPopup();

    // Si las coordenadas cayeron en la bahía por defecto o no son exactas, geocodificar dinámicamente la dirección del cliente
    if (!tieneGpsExacto && p.clienteDireccion && !p.clienteDireccion.toLowerCase().startsWith('recogida')) {
        geocodificarYCentrarMinimapaAdmin(p, marker, modalPedidoMapInstance, gmapsLink);
    }

    setTimeout(() => {
        if (modalPedidoMapInstance) {
            modalPedidoMapInstance.invalidateSize();
        }
    }, 200);
}

async function geocodificarYCentrarMinimapaAdmin(p, marker, mapInstance, gmapsLink) {
    const dir = (p.clienteDireccion || '').trim();
    if (!dir || dir.toLowerCase().startsWith('recogida') || dir.length < 3) return;

    const queries = [];
    const barrio = (p.barrio && !p.barrio.toLowerCase().includes('express') && !p.barrio.toLowerCase().includes('recogida')) ? p.barrio.trim() : '';

    // Consulta 1: Dirección completa con barrio y Cartagena
    let q1 = dir;
    if (barrio && !dir.toLowerCase().includes(barrio.toLowerCase())) {
        q1 += `, ${barrio}`;
    }
    if (!q1.toLowerCase().includes('cartagena')) {
        q1 += ', Cartagena, Colombia';
    }
    queries.push(q1);

    // Consulta 2: Si tiene comas (ej: "Carrera 87, El Pozón"), intentar la última parte (el barrio)
    if (dir.includes(',')) {
        const partes = dir.split(',');
        const ultimaParte = partes[partes.length - 1].trim();
        if (ultimaParte.length >= 3 && !ultimaParte.toLowerCase().includes('cartagena')) {
            queries.push(`${ultimaParte}, Cartagena, Colombia`);
        }
    }

    // Consulta 3: Solo el barrio si existe
    if (barrio && !queries.some(q => q.startsWith(barrio))) {
        queries.push(`${barrio}, Cartagena, Colombia`);
    }

    for (const q of queries) {
        try {
            const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`;
            const res = await fetch(url, { headers: { 'Accept-Language': 'es' } });
            if (res.ok) {
                const data = await res.json();
                if (data && data.length > 0) {
                    const newLat = parseFloat(data[0].lat);
                    const newLng = parseFloat(data[0].lon);
                    if (!isNaN(newLat) && !isNaN(newLng)) {
                        marker.setLatLng([newLat, newLng]);
                        mapInstance.setView([newLat, newLng], 16);
                        if (gmapsLink) {
                            gmapsLink.href = `https://www.google.com/maps/search/?api=1&query=${newLat},${newLng}`;
                        }
                        marker.setPopupContent(`
                            <div style="font-family:'Outfit',sans-serif; color:#0b130e; min-width:180px; padding:2px;">
                                <b style="color:#059669; font-size:0.92rem; display:block; margin-bottom:2px;">🛵 ${escapeHtmlAdmin(p.clienteNombre || 'Cliente')}</b>
                                <span style="font-weight:700; font-size:0.86rem; color:#1F2937; display:block;">${escapeHtmlAdmin(p.clienteDireccion || 'Dirección de Entrega')}</span>
                                <small style="color:#059669; font-weight:700;">🎯 Ubicación localizada (${escapeHtmlAdmin(data[0].name || barrio || 'Cartagena')})</small>
                            </div>
                        `).openPopup();
                        break;
                    }
                }
            }
        } catch (err) {
            console.warn("Fallo geocodificación minimapa admin:", err);
        }
    }
}

// ==========================================================
// 3. INVENTARIO & GRANIZADOS (ESTACIÓN PERMANENTE & CATEGORÍAS)
// ==========================================================
async function cargarGranizadosAdmin() {
    try {
        const res = await fetch('/api/admin/granizados', { headers: getAuthHeaders() });
        if (!res.ok) return;
        AdminState.granizados = await res.json();
        await cargarCategoriasAdmin();
        renderizarTablaGranizados();
        renderizarPremiosAdminEnJuegos();
        renderizarAlertasStockDashboard();
        renderizarCategoriasChipsAdmin();
        actualizarPreviewCliente();
        if (typeof window.sincronizarProductosDesdeAdmin === 'function') {
            window.sincronizarProductosDesdeAdmin(AdminState.granizados, AdminState.categorias);
        }
        const badgeTotal = document.getElementById('badge-nav-total-productos');
        if (badgeTotal) badgeTotal.textContent = AdminState.granizados.length;
    } catch (err) {
        console.error('Error al cargar granizados:', err);
    }
}

// Cargar categorías reales desde la base de datos
window.cargarCategoriasAdmin = async function () {
    try {
        const res = await fetch('/api/admin/categorias', { headers: getAuthHeaders() });
        if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
                AdminState.categorias = data;
                localStorage.setItem('grani_admin_categorias', JSON.stringify(data));
            }
        }
    } catch (e) {
        console.warn('Usando categorías locales:', e);
    }
    renderizarCategoriasChipsAdmin();
    renderizarFiltrosInventarioAdmin();
};

// ==========================================================
// GESTIÓN DE SECCIONES Y CATEGORÍAS DEL CATÁLOGO
// ==========================================================

// Renderizado de Chips de Secciones con conteos reales
window.renderizarCategoriasChipsAdmin = function () {
    const contenedor = document.getElementById('contenedor-chips-categorias');
    const selectCat = document.getElementById('granizado-form-tipo');
    if (!contenedor) return;

    // Calcular conteos por categoría
    const conteos = {};
    (AdminState.granizados || []).forEach(g => {
        const slug = (g.categoriaSlug || '').toLowerCase();
        if (slug) conteos[slug] = (conteos[slug] || 0) + 1;
    });

    contenedor.innerHTML = (AdminState.categorias || []).map(cat => {
        const slug = (cat.slug || '').toLowerCase();
        const count = conteos[slug] || 0;
        const nombre = cat.nombre || cat.slug || 'Sección';

        return `
            <div class="cat-chip-pill" data-slug="${cat.slug}">
                <span>${nombre}</span>
                <span class="cat-chip-count">(${count})</span>
                <button type="button" class="btn-del-cat-chip" onclick="eliminarCategoriaAdmin('${cat.slug}')" title="Eliminar sección ${nombre}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                </button>
            </div>
        `;
    }).join('');

    // Actualizar también el select del formulario si existe
    if (selectCat) {
        const valActual = selectCat.value;
        selectCat.innerHTML = (AdminState.categorias || []).map(cat => {
            const nombre = cat.nombre || cat.slug || 'Sección';
            return `<option value="${cat.slug}">${nombre}</option>`;
        }).join('');
        if (valActual && AdminState.categorias.some(c => c.slug === valActual)) {
            selectCat.value = valActual;
        }
    }
};

// Renderizar dinámicamente los botones de filtro de la tabla de inventario
window.renderizarFiltrosInventarioAdmin = function () {
    const cont = document.getElementById('products-category-filters');
    if (!cont) return;

    const catActual = AdminState.filtroCategoriaGranizado || 'TODOS';
    let html = `<button class="filter-pill ${catActual === 'TODOS' ? 'active' : ''}" data-cat="TODOS">Todos</button>`;
    (AdminState.categorias || []).forEach(c => {
        const nombre = c.nombre || c.slug || '';
        html += `<button class="filter-pill ${catActual === c.slug ? 'active' : ''}" data-cat="${c.slug}">${nombre}</button>`;
    });
    html += `
        <button class="filter-pill ${catActual === 'STOCK_BAJO' ? 'active' : ''}" data-cat="STOCK_BAJO">⚠️ Stock Bajo (&lt;10)</button>
        <button class="filter-pill ${catActual === 'AGOTADO' ? 'active' : ''}" data-cat="AGOTADO">❌ Agotados</button>
    `;
    cont.innerHTML = html;

    cont.querySelectorAll('.filter-pill').forEach(btn => {
        btn.addEventListener('click', (e) => {
            cont.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            AdminState.filtroCategoriaGranizado = e.currentTarget.getAttribute('data-cat');
            renderizarTablaGranizados();
        });
    });
};

// Agregar nueva sección
window.agregarCategoriaAdmin = async function () {
    const inputNombre = document.getElementById('cat-nueva-nombre');
    if (!inputNombre || !inputNombre.value.trim()) {
        if (window.showToast) window.showToast('Escribe el nombre de la sección 🏷️', 'warning');
        else alert('Escribe el nombre de la sección.');
        if (inputNombre) inputNombre.focus();
        return;
    }

    const nombreRaw = inputNombre.value.trim();
    const slug = nombreRaw.toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9\-]/g, '');

    const payload = {
        slug: slug || ('sec-' + Date.now()),
        nombre: nombreRaw,
        activo: true
    };

    try {
        const res = await fetch('/api/admin/categorias', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload)
        });
        if (res.ok) {
            const data = await res.json();
            const catGuardada = data.categoria || payload;

            const idx = AdminState.categorias.findIndex(c => c.slug === catGuardada.slug);
            if (idx >= 0) {
                AdminState.categorias[idx] = catGuardada;
            } else {
                AdminState.categorias.push(catGuardada);
            }
            localStorage.setItem('grani_admin_categorias', JSON.stringify(AdminState.categorias));

            inputNombre.value = '';
            renderizarCategoriasChipsAdmin();
            renderizarFiltrosInventarioAdmin();
            actualizarPreviewCliente();
            if (window.cargarCatalogoPublico) window.cargarCatalogoPublico();
            if (window.showToast) window.showToast(`¡Sección "${nombreRaw}" añadida! 🏷️`, 'success');
        } else {
            const err = await res.json().catch(() => ({}));
            alert(err.error || 'Error al guardar la sección.');
        }
    } catch (e) {
        console.warn('Fallback local:', e);
        AdminState.categorias.push(payload);
        localStorage.setItem('grani_admin_categorias', JSON.stringify(AdminState.categorias));
        inputNombre.value = '';
        renderizarCategoriasChipsAdmin();
        renderizarFiltrosInventarioAdmin();
        if (window.showToast) window.showToast(`Sección "${nombreRaw}" guardada 🏷️`, 'success');
    }
};

// Eliminar sección
window.eliminarCategoriaAdmin = async function (slug) {
    const cat = AdminState.categorias.find(c => c.slug === slug);
    const nombre = cat ? cat.nombre : slug;
    if (!confirm(`¿Eliminar la sección "${nombre}"?`)) return;

    try {
        await fetch(`/api/admin/categorias/${slug}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
    } catch (e) { }

    AdminState.categorias = AdminState.categorias.filter(c => c.slug !== slug);
    localStorage.setItem('grani_admin_categorias', JSON.stringify(AdminState.categorias));
    renderizarCategoriasChipsAdmin();
    renderizarFiltrosInventarioAdmin();
    actualizarPreviewCliente();
    if (window.cargarCatalogoPublico) window.cargarCatalogoPublico();
    if (window.showToast) window.showToast(`Sección eliminada`, 'info');
};

// GESTIÓN DINÁMICA DE MEDIDAS DE VASO (OZ) Y PRECIOS
window.obtenerTamanosFormulario = function () {
    const contenedor = document.getElementById('contenedor-filas-tamanos');
    const resultado = {};
    if (!contenedor) return { '12oz': 13000 };

    const filas = contenedor.querySelectorAll('.tamano-item-row');
    filas.forEach((fila, idx) => {
        const ozInput = fila.querySelector('.tamano-oz-input');
        const precioInput = fila.querySelector('.tamano-precio-input');
        const oz = (ozInput ? ozInput.value.trim() : '') || (idx === 0 ? '12oz' : `${(idx + 1) * 8}oz`);
        const precio = parseFloat(precioInput ? precioInput.value : 0) || 0;
        resultado[oz] = precio;
    });

    if (Object.keys(resultado).length === 0) {
        resultado['12oz'] = 13000;
    }
    return resultado;
};

window.renderizarFilasTamanos = function (preciosPorTamano) {
    const contenedor = document.getElementById('contenedor-filas-tamanos');
    if (!contenedor) return;
    contenedor.innerHTML = '';

    const entries = preciosPorTamano && Object.keys(preciosPorTamano).length > 0
        ? Object.entries(preciosPorTamano)
        : [['12oz', 13000], ['16oz', 16500], ['24oz', 22000]];

    entries.forEach(([oz, precio]) => {
        agregarFilaTamano(oz, precio);
    });
};

window.agregarFilaTamano = function (oz = '', precio = '') {
    const contenedor = document.getElementById('contenedor-filas-tamanos');
    if (!contenedor) return;

    if (!oz) {
        const count = contenedor.querySelectorAll('.tamano-item-row').length;
        oz = count === 0 ? '12oz' : (count === 1 ? '16oz' : (count === 2 ? '24oz' : '32oz'));
    }
    if (precio === '' || precio === undefined || precio === null) {
        const count = contenedor.querySelectorAll('.tamano-item-row').length;
        precio = count === 0 ? 13000 : (count === 1 ? 16500 : (count === 2 ? 22000 : 28000));
    }

    const row = document.createElement('div');
    row.className = 'tamano-item-row';
    row.style.cssText = 'display:grid; grid-template-columns: 1fr 1fr auto; gap:12px; align-items:center; background:rgba(2,12,7,0.7); border:1px solid rgba(52,211,153,0.18); padding:10px 14px; border-radius:10px; transition:all 0.2s ease;';
    row.innerHTML = `
        <div>
            <label style="font-size:0.74rem; font-weight:700; color:#A7F3D0; margin-bottom:4px; display:block;">Medida / Tamaño (oz o nombre)</label>
            <input type="text" class="form-control tamano-oz-input" value="${oz}" placeholder="Ej: 10oz, 12oz, 16oz, 24oz, 32oz..." oninput="actualizarPreviewCliente()">
        </div>
        <div>
            <label style="font-size:0.74rem; font-weight:700; color:#A7F3D0; margin-bottom:4px; display:block;">Precio ($ COP)</label>
            <input type="number" class="form-control tamano-precio-input" value="${precio}" placeholder="Ej: 13000" min="0" oninput="actualizarPreviewCliente()">
        </div>
        <div style="padding-top:18px;">
            <button type="button" class="btn-icon-action btn-icon-del" onclick="eliminarFilaTamano(this)" title="Eliminar este tamaño">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
            </button>
        </div>
    `;
    contenedor.appendChild(row);
    actualizarPreviewCliente();
};

window.eliminarFilaTamano = function (btn) {
    const contenedor = document.getElementById('contenedor-filas-tamanos');
    if (!contenedor) return;
    const filas = contenedor.querySelectorAll('.tamano-item-row');
    if (filas.length <= 1) {
        if (window.showToast) window.showToast('El producto debe tener al menos un tamaño de vaso configurado', 'error');
        else alert('El producto debe tener al menos un tamaño de vaso configurado.');
        return;
    }
    const row = btn.closest('.tamano-item-row');
    if (row) {
        row.remove();
        actualizarPreviewCliente();
    }
};

window.seleccionarTamanoPreview = function (btn, precio) {
    const parent = btn.parentElement;
    if (parent) {
        parent.querySelectorAll('button').forEach(b => b.classList.remove('on'));
    }
    btn.classList.add('on');
    const elPrice = document.getElementById('preview-price');
    if (elPrice) elPrice.textContent = fmtMoney(precio);
};

// Presets de encuadre rápido
window.setEncuadrePreset = function (preset) {
    const sFit = document.getElementById('slider-img-fit');
    const sZoom = document.getElementById('slider-img-zoom');
    const sPosX = document.getElementById('slider-img-posx');
    const sPosY = document.getElementById('slider-img-posy');

    if (preset === 'completo') {
        if (sFit) sFit.value = 'contain';
        if (sZoom) sZoom.value = '1.0';
        if (sPosX) sPosX.value = '50';
        if (sPosY) sPosY.value = '50';
    } else if (preset === 'cover') {
        if (sFit) sFit.value = 'cover';
        if (sZoom) sZoom.value = '1.05';
        if (sPosX) sPosX.value = '50';
        if (sPosY) sPosY.value = '50';
    } else {
        if (sFit) sFit.value = 'cover';
        if (sZoom) sZoom.value = '1.0';
        if (sPosX) sPosX.value = '50';
        if (sPosY) sPosY.value = '50';
    }
    actualizarPreviewCliente();
};

// Eliminar foto activa y volver a ilustración vectorial
window.eliminarFotoGranizado = function () {
    const imgInput = document.getElementById('granizado-form-img');
    if (imgInput) imgInput.value = '';
    const fileInput = document.getElementById('granizado-form-file');
    if (fileInput) fileInput.value = '';
    actualizarPreviewCliente();
    if (window.showToast) window.showToast('Foto removida. Se mostrará el vaso ilustrado neón 🥤', 'info');
};

// Limpiar formulario y preparar creación de nuevo producto
window.limpiarFormularioGranizado = function () {
    const form = document.getElementById('form-modal-granizado');
    if (form) form.reset();
    document.getElementById('granizado-form-id').value = '';
    document.getElementById('granizado-form-icon').textContent = '➕';
    document.getElementById('granizado-form-title-text').innerHTML = '<span id="granizado-form-icon">➕</span> CREAR NUEVO PRODUCTO O GRANIZADO';
    document.getElementById('granizado-form-stock').value = '25';
    const regularInput = document.getElementById('granizado-form-precio-regular');
    if (regularInput) regularInput.value = '';
    const insInput = document.getElementById('granizado-form-insignia');
    if (insInput) insInput.value = '';
    document.getElementById('granizado-form-color1').value = '#FFB703';
    document.getElementById('granizado-form-color2').value = '#FB8500';
    document.getElementById('granizado-form-color1-picker').value = '#FFB703';
    document.getElementById('granizado-form-color2-picker').value = '#FB8500';
    document.getElementById('granizado-form-activo').checked = true;
    document.getElementById('granizado-form-destacado').checked = true;
    const chkPremio = document.getElementById('granizado-form-es-premio');
    if (chkPremio) chkPremio.checked = false;
    const ptsCanje = document.getElementById('granizado-form-puntos-canje');
    if (ptsCanje) ptsCanje.value = 100;
    const grpPts = document.getElementById('grp-granizado-puntos-canje');
    if (grpPts) grpPts.style.display = 'none';
    setEncuadrePreset('reset');
    AdminState.ajusteProdTemp = {
        desktop: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 },
        mobile: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 }
    };
    AdminState.dispositivoCalibracionProducto = 'desktop';
    cambiarDispositivoPreviewProducto('desktop');
    renderizarFilasTamanos({ "12oz": 13000, "16oz": 16500, "24oz": 22000 });
    actualizarPreviewCliente();
    const workstation = document.getElementById('granizado-workstation-card');
    if (workstation) workstation.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

// Abrir para Editar (cargando datos en la estación permanente)
window.editarGranizadoInline = function (id) {
    const g = AdminState.granizados.find(item => item.id === id);
    if (!g) return;

    if (AdminState.pestañaActiva !== 'catalogo') {
        cambiarPestanaAdmin('catalogo');
    }

    const workstation = document.getElementById('granizado-workstation-card');

    document.getElementById('granizado-form-id').value = g.id;
    document.getElementById('granizado-form-nombre').value = g.nombre || '';
    document.getElementById('granizado-form-desc').value = g.descripcion || '';
    document.getElementById('granizado-form-tipo').value = g.categoriaSlug || 'tropical';

    const pz = g.preciosPorTamano && Object.keys(g.preciosPorTamano).length > 0
        ? g.preciosPorTamano
        : { "12oz": g.precioBase || 13000 };
    renderizarFilasTamanos(pz);

    document.getElementById('granizado-form-stock').value = g.stockDisponible ?? 25;
    document.getElementById('granizado-form-img').value = g.imagenUrl || '';
    document.getElementById('granizado-form-insignia').value = g.insignia || '';

    // Cargar ajustes de encuadre guardados con compatibilidad Desktop y Móvil independiente
    const aj = g.ajusteImagen || {};
    const defaultFit = aj.fit || 'cover';
    const defaultZoom = (aj.zoom !== undefined && aj.zoom !== null) ? aj.zoom : 1.0;
    const defaultPosX = (aj.posX !== undefined && aj.posX !== null) ? aj.posX : 50;
    const defaultPosY = (aj.posY !== undefined && aj.posY !== null) ? aj.posY : 50;

    AdminState.ajusteProdTemp = {
        desktop: aj.desktop ? {
            fit: aj.desktop.fit || defaultFit,
            zoom: (aj.desktop.zoom !== undefined && aj.desktop.zoom !== null) ? aj.desktop.zoom : defaultZoom,
            posX: (aj.desktop.posX !== undefined && aj.desktop.posX !== null) ? aj.desktop.posX : defaultPosX,
            posY: (aj.desktop.posY !== undefined && aj.desktop.posY !== null) ? aj.desktop.posY : defaultPosY
        } : { fit: defaultFit, zoom: defaultZoom, posX: defaultPosX, posY: defaultPosY },
        mobile: aj.mobile ? {
            fit: aj.mobile.fit || defaultFit,
            zoom: (aj.mobile.zoom !== undefined && aj.mobile.zoom !== null) ? aj.mobile.zoom : defaultZoom,
            posX: (aj.mobile.posX !== undefined && aj.mobile.posX !== null) ? aj.mobile.posX : defaultPosX,
            posY: (aj.mobile.posY !== undefined && aj.mobile.posY !== null) ? aj.mobile.posY : defaultPosY
        } : { fit: defaultFit, zoom: defaultZoom, posX: defaultPosX, posY: defaultPosY }
    };

    AdminState.dispositivoCalibracionProducto = 'desktop';
    cambiarDispositivoPreviewProducto('desktop');

    const c1 = (g.coloresGradiente && g.coloresGradiente[0]) || '#FFB703';
    const c2 = (g.coloresGradiente && g.coloresGradiente[1]) || '#FB8500';
    document.getElementById('granizado-form-color1').value = c1;
    document.getElementById('granizado-form-color1-picker').value = c1;
    document.getElementById('granizado-form-color2').value = c2;
    document.getElementById('granizado-form-color2-picker').value = c2;

    document.getElementById('granizado-form-activo').checked = g.activo !== false;
    document.getElementById('granizado-form-destacado').checked = g.destacado !== false;

    // Configuración de Premios de Fidelidad
    const chkPremio = document.getElementById('granizado-form-es-premio');
    if (chkPremio) chkPremio.checked = g.esPremio === true;
    const ptsCanje = document.getElementById('granizado-form-puntos-canje');
    if (ptsCanje) ptsCanje.value = g.puntosCanje || 100;
    const grpPts = document.getElementById('grp-granizado-puntos-canje');
    if (grpPts) grpPts.style.display = g.esPremio ? 'flex' : 'none';

    document.getElementById('granizado-form-title-text').innerHTML = `<span id="granizado-form-icon">✏️</span> EDITANDO: ${g.nombre}`;

    actualizarPreviewCliente();

    if (workstation) {
        workstation.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
};

// VISTA PREVIA DE CLIENTE 100% IDÉNTICA (Reacción en tiempo real)
window.actualizarPreviewCliente = function () {
    const nombre = document.getElementById('granizado-form-nombre')?.value || 'Nombre de Ejemplo';
    const desc = document.getElementById('granizado-form-desc')?.value || 'Pura fruta fresca batida a -4°C con textura frappé subcero artesanal.';
    const precio = parseFloat(document.getElementById('granizado-form-precio')?.value) || 13000;
    const precioReg = parseFloat(document.getElementById('granizado-form-precio-regular')?.value);
    const insignia = document.getElementById('granizado-form-insignia')?.value;
    const catSelect = document.getElementById('granizado-form-tipo');
    const catText = catSelect?.options[catSelect.selectedIndex]?.text || '';
    const c1 = document.getElementById('granizado-form-color1')?.value || '#FFB703';
    const c2 = document.getElementById('granizado-form-color2')?.value || '#FB8500';

    // Título y Descripción
    const elTitle = document.getElementById('preview-title');
    if (elTitle) elTitle.textContent = nombre;
    const elDesc = document.getElementById('preview-desc');
    if (elDesc) elDesc.textContent = desc;

    // Badges
    const elBadgeTag = document.getElementById('preview-badge-tag');
    if (elBadgeTag) {
        const insClean = (insignia || '').trim();
        if (insClean) {
            elBadgeTag.textContent = insClean.toUpperCase();
            elBadgeTag.style.display = '';
        } else {
            elBadgeTag.textContent = '';
            elBadgeTag.style.display = 'none';
        }
    }

    // Tamaños y Precios configurados dinámicamente
    const tamanosMap = typeof obtenerTamanosFormulario === 'function' ? obtenerTamanosFormulario() : { '12oz': 13000 };
    const sizeKeys = Object.keys(tamanosMap);
    const sizeValues = Object.values(tamanosMap);
    const primerPrecio = sizeValues[0] || 13000;

    const elHiddenPrice = document.getElementById('granizado-form-precio');
    if (elHiddenPrice) elHiddenPrice.value = primerPrecio;

    // Renderizar botones de tamaño en la tarjeta de previsualización
    const previewSizesRow = document.getElementById('preview-sizes-row');
    if (previewSizesRow) {
        previewSizesRow.innerHTML = sizeKeys.map((s, idx) => {
            return `<button class="${idx === 0 ? 'on' : ''}" type="button" onclick="seleccionarTamanoPreview(this, ${sizeValues[idx]})" style="padding:6px 6px; font-size:11px; white-space:nowrap;">${s}</button>`;
        }).join('');
    }

    // Precios
    const elPrice = document.getElementById('preview-price');
    if (elPrice) elPrice.textContent = fmtMoney(primerPrecio);
    const elOldPrice = document.getElementById('preview-old-price');
    if (elOldPrice) {
        if (precioReg && precioReg > primerPrecio) {
            elOldPrice.textContent = fmtMoney(precioReg);
            elOldPrice.style.display = 'inline';
        } else {
            elOldPrice.style.display = 'none';
        }
    }

    // Colores de gradiente de respaldo
    const elArt = document.getElementById('preview-art');
    if (elArt) {
        elArt.style.setProperty('--a', c1);
        elArt.style.setProperty('--b', c2);
    }

    // Sliders de encuadre y valores
    const modoActivo = AdminState.dispositivoCalibracionProducto || 'desktop';
    const fitMode = document.getElementById('slider-img-fit')?.value || 'cover';
    const zoom = parseFloat(document.getElementById('slider-img-zoom')?.value || '1.0');
    const posX = parseInt(document.getElementById('slider-img-posx')?.value || '50', 10);
    const posY = parseInt(document.getElementById('slider-img-posy')?.value || '50', 10);

    if (!AdminState.ajusteProdTemp) {
        AdminState.ajusteProdTemp = {
            desktop: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 },
            mobile: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 }
        };
    }
    AdminState.ajusteProdTemp[modoActivo] = {
        fit: fitMode,
        zoom: zoom,
        posX: posX,
        posY: posY
    };

    const lblZoom = document.getElementById('val-img-zoom');
    if (lblZoom) lblZoom.textContent = zoom.toFixed(2) + 'x';
    const lblPosX = document.getElementById('val-img-posx');
    if (lblPosX) lblPosX.textContent = posX + '%';
    const lblPosY = document.getElementById('val-img-posy');
    if (lblPosY) lblPosY.textContent = posY + '%';

    // Manejo de Imagen
    const imgTag = document.getElementById('preview-img-tag');
    const cupwFallback = document.getElementById('preview-cupw-fallback');
    const thumbImg = document.getElementById('granizado-thumb-img');
    const thumbPlaceholder = document.getElementById('granizado-thumb-placeholder');
    const currentImgUrl = document.getElementById('granizado-form-img')?.value?.trim();

    if (currentImgUrl && currentImgUrl !== '') {
        if (imgTag) {
            imgTag.src = currentImgUrl;
            imgTag.style.display = 'block';
            imgTag.style.objectFit = fitMode;
            imgTag.style.objectPosition = `${posX}% ${posY}%`;
            imgTag.style.transform = `scale(${zoom}) translateZ(0)`;
        }
        if (cupwFallback) cupwFallback.style.display = 'none';

        if (thumbImg) {
            thumbImg.src = currentImgUrl;
            thumbImg.style.display = 'block';
        }
        if (thumbPlaceholder) thumbPlaceholder.style.display = 'none';
    } else {
        if (imgTag) imgTag.style.display = 'none';
        if (cupwFallback) cupwFallback.style.display = 'block';

        if (thumbImg) thumbImg.style.display = 'none';
        if (thumbPlaceholder) thumbPlaceholder.style.display = 'block';
    }
};

function renderizarTablaGranizados() {
    const tbody = document.getElementById('tabla-granizados-body');
    if (!tbody) return;

    let lista = AdminState.granizados || [];

    // Filtro por categoría o stock
    const cat = (AdminState.filtroCategoriaGranizado || 'TODOS').trim().toLowerCase();
    if (cat === 'stock_bajo') {
        lista = lista.filter(g => (g.stockDisponible ?? 25) <= 10 && (g.stockDisponible ?? 25) > 0);
    } else if (cat === 'agotado') {
        lista = lista.filter(g => (g.stockDisponible ?? 25) === 0);
    } else if (cat !== 'todos') {
        lista = lista.filter(g => {
            const gCat = (g.categoriaSlug || g.categoria || '').trim().toLowerCase();
            const gNom = (g.nombre || '').trim().toLowerCase();
            if (gCat === cat || (g.categoriaSlug && g.categoriaSlug.toLowerCase() === cat)) return true;
            if (cat.includes('graniza')) {
                return !gNom.includes('empaque') && !gCat.includes('empaque') &&
                       (gNom.includes('granizado') || gNom.includes('maracumango') || ['tropical','berries','citrus','sin-alcohol','con-alcohol',''].includes(gCat) || !g.categoriaSlug);
            }
            if (cat.includes('empaq')) {
                return gNom.includes('empaque') || gCat.includes('empaque');
            }
            if (cat === 'tropical') return gCat.includes('tropical');
            if (cat === 'berries') return gCat.includes('berries') || gNom.includes('fresa') || gNom.includes('mora');
            if (cat === 'citrus') return gCat.includes('citrus') || gNom.includes('lulo') || gNom.includes('limon');
            return gNom.includes(cat) || gCat.includes(cat);
        });
    }

    // Buscador
    const q = AdminState.busquedaGranizado;
    if (q) {
        lista = lista.filter(g => {
            const nom = (g.nombre || '').toLowerCase();
            const lic = (g.licorBase || '').toLowerCase();
            const desc = (g.descripcion || '').toLowerCase();
            return nom.includes(q) || lic.includes(q) || desc.includes(q);
        });
    }

    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:34px; color:var(--mut);">No hay sabores en esta categoría o filtro.</td></tr>`;
        return;
    }

    tbody.innerHTML = lista.map(g => {
        const stock = g.stockDisponible ?? 25;
        let stockClass = 'stock-badge-ok';
        if (stock === 0) stockClass = 'stock-badge-out';
        else if (stock <= 10) stockClass = 'stock-badge-low';

        const precios = g.preciosPorTamano || { "12oz": g.precioBase };
        const preciosStr = Object.entries(precios).map(([sz, pr]) => `${sz}: ${fmtMoney(pr)}`).join(' · ');

        const imgTag = g.imagenUrl && g.imagenUrl.trim() !== ''
            ? `<img src="${g.imagenUrl}" style="width:48px; height:48px; border-radius:12px; object-fit:cover; border:1px solid rgba(255,255,255,0.1);">`
            : `<div style="width:48px; height:48px; border-radius:12px; background:linear-gradient(135deg, ${g.coloresGradiente ? g.coloresGradiente[0] : '#FFB703'}, ${g.coloresGradiente ? g.coloresGradiente[1] : '#10B981'}); display:grid; place-items:center; font-size:1.3rem;">🥤</div>`;

        const catObj = (AdminState.categorias || []).find(c => (c.slug || '').toLowerCase() === (g.categoriaSlug || '').toLowerCase());
        const catNombre = catObj ? catObj.nombre : (g.categoriaSlug ? (g.categoriaSlug.charAt(0).toUpperCase() + g.categoriaSlug.slice(1).replace(/-/g, ' ')) : 'General');

        return `
            <tr>
                <td>${imgTag}</td>
                <td>
                    <div style="font-weight:800; color:#fff; font-size:0.95rem;">${g.nombre}</div>
                    <small style="color:var(--cy); font-weight:700;">
                        🍃 100% Pulpa Frutal Natural
                    </small>
                    ${g.insignia ? `<span style="background:rgba(255,255,255,0.08); font-size:0.68rem; padding:1px 6px; border-radius:6px; margin-left:4px;">${g.insignia}</span>` : ''}
                </td>
                <td>
                    <div style="color:#fff; font-weight:700; font-size:0.9rem;">${catNombre}</div>
                    <small style="color:var(--cy); font-weight:600; font-size:0.75rem;">🍃 100% Natural</small>
                </td>
                <td style="font-size:0.82rem; color:#d2e4ff;">${preciosStr}</td>
                <td>
                    <!-- Control Inline de Stock -->
                    <div class="stock-inline-control">
                        <button class="stock-btn" onclick="ajustarStockInline('${g.id}', -5)" title="-5 unidades">-</button>
                        <span class="stock-val-badge ${stockClass}">${stock}</span>
                        <button class="stock-btn" onclick="ajustarStockInline('${g.id}', 5)" title="+5 unidades">+</button>
                    </div>
                </td>
                <td>
                    <button onclick="toggleActivoGranizado('${g.id}')" style="background:${g.activo ? 'rgba(0,245,160,0.12)' : 'rgba(255,0,127,0.12)'}; border:1px solid ${g.activo ? 'var(--li)' : 'var(--mg)'}; color:#fff; padding:5px 12px; border-radius:99px; font-size:0.75rem; font-weight:800; cursor:pointer; transition:all 0.15s ease;">
                        ${g.activo ? '✅ A la Venta' : '❌ Pausado'}
                    </button>
                </td>
                <td style="text-align:right;">
                    <div style="display:flex; justify-content:flex-end; gap:8px;">
                        <button onclick="editarGranizadoInline('${g.id}')" class="btn-icon-action btn-icon-edit" title="Editar sabor">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        </button>
                        <button onclick="eliminarGranizadoAdmin('${g.id}')" class="btn-icon-action btn-icon-del" title="Eliminar sabor">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Ajuste rápido de stock con 1 clic desde la tabla (Instantáneo con Toast)
window.ajustarStockInline = function (id, delta) {
    const g = AdminState.granizados.find(item => item.id === id);
    if (!g) return;

    const actual = g.stockDisponible ?? 25;
    const nuevoStock = Math.max(0, actual + delta);
    g.stockDisponible = nuevoStock;

    // Actualización visual inmediata 0ms
    renderizarTablaGranizados();
    if (window.showToast) {
        window.showToast(`Stock de "${g.nombre}": ${nuevoStock} unidades`, 'info');
    }

    const payload = Object.assign({}, g, { stockDisponible: nuevoStock });
    fetch(`/api/admin/granizados/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
    }).then(res => {
        if (res.ok) cargarDashboard();
    }).catch(err => {
        console.error('Error al actualizar stock:', err);
    });
};

// Alternar A la Venta / Pausado al instante con mensaje flotante (0ms lag)
window.toggleActivoGranizado = function (id) {
    const g = (AdminState.granizados || []).find(item => item.id === id);
    if (!g) return;

    const estadoPrevio = g.activo;
    const nuevoEstado = !estadoPrevio;
    g.activo = nuevoEstado;

    // Re-renderizado instantáneo en admin
    renderizarTablaGranizados();

    // Sincronizar la vista pública en el acto (0ms - Sin esperar llamadas de red ni mostrar vasos predeterminados)
    if (typeof window.sincronizarProductosDesdeAdmin === 'function') {
        window.sincronizarProductosDesdeAdmin(AdminState.granizados, AdminState.categorias);
    } else if (typeof window.actualizarEstadoProductoPublico === 'function') {
        window.actualizarEstadoProductoPublico(id, nuevoEstado, g);
    }

    // Mensaje flotante con la acción realizada
    if (window.showToast) {
        if (nuevoEstado) {
            window.showToast(`¡"${g.nombre}" puesto a la venta con éxito! ✅`, 'success');
        } else {
            window.showToast(`¡"${g.nombre}" pausado de la vitrina! ⏸️`, 'warning');
        }
    }

    // Sincronización asíncrona transparente en segundo plano con la base de datos
    fetch(`/api/admin/granizados/${id}/toggle-activo`, {
        method: 'PATCH',
        headers: getAuthHeaders()
    }).then(res => {
        if (!res.ok) throw new Error('Error al sincronizar estado');
    }).catch(err => {
        console.error('Error al alternar estado activo:', err);
        g.activo = estadoPrevio;
        renderizarTablaGranizados();
        if (typeof window.sincronizarProductosDesdeAdmin === 'function') {
            window.sincronizarProductosDesdeAdmin(AdminState.granizados, AdminState.categorias);
        } else if (typeof window.actualizarEstadoProductoPublico === 'function') {
            window.actualizarEstadoProductoPublico(id, estadoPrevio, g);
        }
        if (window.showToast) {
            window.showToast(`No se pudo cambiar el estado de "${g.nombre}". Revisa tu conexión.`, 'danger');
        }
    });
};

async function guardarGranizadoAdmin(e) {
    if (e && e.preventDefault) e.preventDefault();

    const saveBtn = document.querySelector('.btn-save-granizado-master');
    const originalBtnHtml = saveBtn ? saveBtn.innerHTML : '💾 Guardar Granizado / Producto';

    try {
        const id = document.getElementById('granizado-form-id')?.value || '';
        const nombreInput = document.getElementById('granizado-form-nombre');
        const nombre = nombreInput?.value?.trim() || '';

        if (!nombre) {
            if (window.showToast) window.showToast('⚠️ Por favor escribe el nombre del granizado', 'warning');
            else alert('Por favor escribe el nombre del granizado');
            if (nombreInput) {
                nombreInput.focus();
                nombreInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }

        const categoriaSlug = document.getElementById('granizado-form-tipo')?.value || 'tropical';

        const preciosPorTamano = (typeof window.obtenerTamanosFormulario === 'function')
            ? window.obtenerTamanosFormulario()
            : { '12oz': 13000 };

        const sizeValues = Object.values(preciosPorTamano);
        if (sizeValues.length === 0 || sizeValues.every(v => !v || v <= 0)) {
            if (window.showToast) window.showToast('⚠️ Agrega al menos un tamaño con su precio (ej: 12oz -> $13.000)', 'warning');
            else alert('Agrega al menos un tamaño con su precio.');
            return;
        }
        const precioBase = sizeValues[0] || 13000;

        const stock = parseInt(document.getElementById('granizado-form-stock')?.value) || 25;
        const desc = document.getElementById('granizado-form-desc')?.value?.trim() || '';
        const img = document.getElementById('granizado-form-img')?.value?.trim() || '';
        const insignia = document.getElementById('granizado-form-insignia')?.value?.trim() || '';
        const color1 = document.getElementById('granizado-form-color1')?.value || '#FFB703';
        const color2 = document.getElementById('granizado-form-color2')?.value || '#FB8500';
        const activo = document.getElementById('granizado-form-activo') ? document.getElementById('granizado-form-activo').checked : true;
        const destacado = document.getElementById('granizado-form-destacado') ? document.getElementById('granizado-form-destacado').checked : true;
        const esPremio = document.getElementById('granizado-form-es-premio') ? document.getElementById('granizado-form-es-premio').checked : false;
        const puntosCanje = parseInt(document.getElementById('granizado-form-puntos-canje')?.value, 10) || 100;

        const devActivo = AdminState.dispositivoCalibracionProducto || 'desktop';
        const fitMode = document.getElementById('slider-img-fit')?.value || 'cover';
        const zoom = parseFloat(document.getElementById('slider-img-zoom')?.value || '1.0');
        const posX = parseInt(document.getElementById('slider-img-posx')?.value || '50', 10);
        const posY = parseInt(document.getElementById('slider-img-posy')?.value || '50', 10);

        if (!AdminState.ajusteProdTemp) {
            AdminState.ajusteProdTemp = {
                desktop: { fit: fitMode, zoom: zoom, posX: posX, posY: posY },
                mobile: { fit: fitMode, zoom: zoom, posX: posX, posY: posY }
            };
        }
        AdminState.ajusteProdTemp[devActivo] = {
            fit: fitMode,
            zoom: zoom,
            posX: posX,
            posY: posY
        };

        const ajusteDesktop = AdminState.ajusteProdTemp.desktop || { fit: fitMode, zoom: zoom, posX: posX, posY: posY };
        const ajusteMobile = AdminState.ajusteProdTemp.mobile || { fit: fitMode, zoom: zoom, posX: posX, posY: posY };

        const payload = {
            nombre: nombre,
            descripcion: desc,
            tipo: 'SIN_ALCOHOL',
            categoriaSlug: categoriaSlug,
            precioBase: precioBase,
            preciosPorTamano: preciosPorTamano,
            stockDisponible: stock,
            imagenUrl: img,
            licorBase: '',
            graduacionAlcohol: '',
            insignia: insignia,
            coloresGradiente: [color1, color2],
            activo: activo,
            destacado: destacado,
            esPremio: esPremio,
            puntosCanje: puntosCanje,
            ajusteImagen: {
                desktop: ajusteDesktop,
                mobile: ajusteMobile,
                fit: ajusteDesktop.fit || fitMode,
                zoom: ajusteDesktop.zoom || zoom,
                posX: ajusteDesktop.posX || posX,
                posY: ajusteDesktop.posY || posY
            }
        };

        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '⏳ Guardando producto...';
        }

        const url = id ? `/api/admin/granizados/${id}` : '/api/admin/granizados';
        const method = id ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method: method,
            headers: getAuthHeaders(),
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            limpiarFormularioGranizado();
            if (window.showToast) window.showToast(`¡Granizado "${payload.nombre}" guardado con éxito! 🥭`, 'success');
            else alert(`¡Granizado "${payload.nombre}" guardado con éxito!`);
            await cargarGranizadosAdmin();
            await cargarDashboard();
            if (typeof window.sincronizarProductosDesdeAdmin === 'function') {
                window.sincronizarProductosDesdeAdmin(AdminState.granizados, AdminState.categorias);
            } else if (window.cargarCatalogoPublico) {
                window.cargarCatalogoPublico(true);
            }
        } else if (res.status === 401 || res.status === 403) {
            if (window.showToast) window.showToast('🔒 Sesión expirada o no autorizada. Inicia sesión nuevamente.', 'error');
            else alert('Sesión de administrador no autorizada. Por favor vuelve a iniciar sesión.');
            if (window.abrirModalLoginAdmin) window.abrirModalLoginAdmin();
            else {
                const modalLogin = document.getElementById('modal-admin-login');
                if (modalLogin) modalLogin.classList.add('active');
            }
        } else {
            const errData = await res.json().catch(() => ({}));
            const msg = errData.error || errData.mensaje || 'Error al guardar el granizado en la base de datos.';
            if (window.showToast) window.showToast('❌ ' + msg, 'error');
            else alert('Error: ' + msg);
        }
    } catch (err) {
        console.error('Error al guardar granizado:', err);
        if (window.showToast) window.showToast('❌ Error de conexión al guardar: ' + err.message, 'error');
        else alert('Error de conexión al guardar: ' + err.message);
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = originalBtnHtml;
        }
    }
}
window.guardarGranizadoAdmin = guardarGranizadoAdmin;

window.eliminarGranizadoAdmin = async function (id) {
    if (!confirm('¿Estás seguro de que deseas eliminar este sabor del catálogo?')) return;

    try {
        const res = await fetch(`/api/admin/granizados/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (res.ok) {
            if (window.showToast) window.showToast('Granizado eliminado del catálogo', 'info');
            if (typeof window.actualizarEstadoProductoPublico === 'function') {
                window.actualizarEstadoProductoPublico(id, false);
            }
            await cargarGranizadosAdmin();
            await cargarDashboard();
            if (window.cargarCatalogoPublico) window.cargarCatalogoPublico(true);
        }
    } catch (e) {
        alert('Error al eliminar producto');
    }
};

// ==========================================================
// 4. HISTORIAL DE REGISTROS & AUDITORÍA
// ==========================================================
function cargarHistorialAdmin() {
    const tbody = document.getElementById('tabla-historial-body');
    if (!tbody) return;

    const pedidos = AdminState.pedidos || [];
    const entregados = pedidos.filter(p => p.estado === 'ENTREGADO');
    const cancelados = pedidos.filter(p => p.estado === 'CANCELADO');

    const totalRecaudado = entregados.reduce((a, b) => a + (b.total || 0), 0);
    const subtotalProd = entregados.reduce((a, b) => a + (b.subtotal || 0), 0);
    const totalEnvios = entregados.reduce((a, b) => a + (b.costoEnvio || 0), 0);
    const tasaCancel = pedidos.length > 0 ? Math.round((cancelados.length / pedidos.length) * 100) : 0;

    // Actualizar KPIs de Historial
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('hist-pedidos-entregados-count', entregados.length);
    setTxt('hist-total-recaudado', fmtMoney(totalRecaudado));
    setTxt('hist-pedidos-cancelados-count', cancelados.length);
    setTxt('hist-tasa-cancelacion', `${tasaCancel}%`);
    setTxt('hist-subtotal-productos', fmtMoney(subtotalProd));
    setTxt('hist-total-envios', fmtMoney(totalEnvios));

    // Filtrar por búsqueda
    let lista = pedidos.filter(p => ['ENTREGADO', 'CANCELADO'].includes(p.estado));
    if (lista.length === 0) lista = pedidos;

    const q = AdminState.busquedaHistorial || '';
    if (q) {
        lista = lista.filter(p => {
            const cod = (p.codigoPedido || '').toLowerCase();
            const nom = (p.clienteNombre || '').toLowerCase();
            return cod.includes(q.toLowerCase()) || nom.includes(q.toLowerCase());
        });
    }

    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:34px; color:var(--mut);">No hay registros en el historial.</td></tr>`;
        return;
    }

    tbody.innerHTML = lista.map(p => {
        const fecha = new Date(p.fechaCreacion);
        const fechaStr = fecha.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
        const horaStr = fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const itemsStr = (p.items || []).map(i => `${i.cantidad}x ${i.granizadoNombre} (${i.tamano || '12oz'})`).join(', ');

        return `
            <tr>
                <td style="font-size:0.8rem; color:var(--mut);">${fechaStr} · ${horaStr}</td>
                <td><strong style="color:var(--cy); font-size:0.95rem;">${escapeHtmlAdmin(p.codigoPedido || '')}</strong></td>
                <td>
                    <div style="font-weight:800; color:#fff;">${escapeHtmlAdmin(p.clienteNombre || '')}</div>
                    <small style="color:#25D366;">📱 ${escapeHtmlAdmin(p.clienteTelefono || '')}</small>
                </td>
                <td style="font-size:0.82rem; max-width:240px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    ${itemsStr}
                </td>
                <td><span style="font-size:0.8rem; color:var(--mut);">${p.metodoPago || 'EFECTIVO'}</span></td>
                <td><strong style="color:var(--li); font-size:1rem;">${fmtMoney(p.total)}</strong></td>
                <td>
                    <span class="status-badge status-${p.estado}">
                        ${p.estado.replace('_', ' ')}
                    </span>
                </td>
                <td style="text-align:right;">
                    <div style="display:flex; justify-content:flex-end; align-items:center; gap:8px;">
                        <button onclick="abrirModalDetallePedido('${p.id}')" class="btn-icon-action btn-icon-view" title="Ver ticket completo">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                        </button>
                        <button onclick="eliminarPedidoAdmin('${p.id}', '${p.codigoPedido}')" class="btn-icon-action btn-icon-del" title="Eliminar registro permanentemente">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// ==========================================================
// 5. CONFIGURACIÓN DEL NEGOCIO & MAPA INTERACTIVO CON LOGO
// ==========================================================
let adminMap = null;
let adminMarker = null;

function crearLogoPinIcon() {
    return L.divIcon({
        className: 'custom-map-pin-badge',
        html: `
            <div class="map-brand-pin-marker">
                <div class="pin-radar-ripple"></div>
                <div class="pin-logo-bubble">
                    <img src="/img/granifresh-logo.jpg" alt="Granifresh Logo" />
                </div>
                <div class="pin-pointer-tip"></div>
                <div class="pin-name-tag">GRANIFRESH</div>
            </div>
        `,
        iconSize: [64, 82],
        iconAnchor: [32, 68],
        popupAnchor: [0, -68]
    });
}

let geocodeTimer = null;

async function geocodificarDireccionAdmin(query) {
    if (!query || query.trim().length < 3) return;
    const statusEl = document.getElementById('cfg-direccion-geocoding-status');
    if (statusEl) statusEl.style.display = 'inline-flex';

    try {
        let q = query.trim();
        // Si no incluye país o Colombia, agregar para mayor precisión geográfica
        if (!q.toLowerCase().includes('colombia')) {
            q += ', Colombia';
        }
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`;
        const res = await fetch(url, { headers: { 'Accept-Language': 'es' } });
        if (res.ok) {
            const data = await res.json();
            if (data && data.length > 0) {
                const lat = parseFloat(data[0].lat);
                const lng = parseFloat(data[0].lon);
                actualizarCoordenadasEnFormulario(lat, lng);
                if (adminMap && adminMarker) {
                    adminMarker.setLatLng([lat, lng]);
                    adminMap.setView([lat, lng], 16);
                }
                const badgeTxt = document.getElementById('admin-map-coords-txt');
                if (badgeTxt) badgeTxt.textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)} (${data[0].display_name.split(',')[0]})`;
            }
        }
    } catch (e) {
        console.warn('Error al geocodificar dirección:', e);
    } finally {
        if (statusEl) statusEl.style.display = 'none';
    }
}

function inicializarMapaAdminConfig(lat, lng) {
    const latNum = parseFloat(lat) || 10.4075;
    const lngNum = parseFloat(lng) || -75.5255;

    const mapContainer = document.getElementById('admin-map-preview');
    if (!mapContainer || typeof L === 'undefined') return;

    if (!adminMap) {
        adminMap = L.map('admin-map-preview', {
            center: [latNum, lngNum],
            zoom: 16,
            zoomControl: true
        });

        // Capa Google Maps Tiles
        L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
            maxZoom: 20,
            attribution: 'Leaflet | &copy; Google Maps'
        }).addTo(adminMap);

        // Marcador Draggable con el logo de Granifresh
        adminMarker = L.marker([latNum, lngNum], {
            icon: crearLogoPinIcon(),
            draggable: true
        }).addTo(adminMap);

        adminMarker.bindPopup('<b>🍃 Sede Principal GRANIFRESH</b><br>Arrastra este pin con el logo para mover la sede').openPopup();

        // Evento dragend
        adminMarker.on('dragend', function (e) {
            const pos = e.target.getLatLng();
            actualizarCoordenadasEnFormulario(pos.lat, pos.lng);
        });

        // Evento clic en mapa
        adminMap.on('click', function (e) {
            adminMarker.setLatLng(e.latlng);
            actualizarCoordenadasEnFormulario(e.latlng.lat, e.latlng.lng);
        });

        // Escuchar cambios de escritura en el campo de dirección para reposicionar el mapa automáticamente
        const inputDir = document.getElementById('cfg-direccion');
        if (inputDir && !inputDir.dataset.geolisten) {
            inputDir.dataset.geolisten = "true";
            inputDir.addEventListener('input', (e) => {
                clearTimeout(geocodeTimer);
                geocodeTimer = setTimeout(() => {
                    geocodificarDireccionAdmin(e.target.value);
                }, 550);
            });
            inputDir.addEventListener('change', (e) => {
                clearTimeout(geocodeTimer);
                geocodificarDireccionAdmin(e.target.value);
            });
        }
    } else {
        adminMarker.setLatLng([latNum, lngNum]);
        adminMap.setView([latNum, lngNum], 16);
    }

    actualizarCoordenadasBadge(latNum, lngNum);
    setTimeout(() => { if (adminMap) adminMap.invalidateSize(); }, 250);
}

function actualizarCoordenadasEnFormulario(lat, lng) {
    const elLat = document.getElementById('cfg-lat');
    const elLng = document.getElementById('cfg-lng');
    if (elLat) elLat.value = Number(lat).toFixed(6);
    if (elLng) elLng.value = Number(lng).toFixed(6);
    actualizarCoordenadasBadge(lat, lng);
}

function actualizarCoordenadasBadge(lat, lng) {
    const elBadge = document.getElementById('admin-map-coords-txt');
    if (elBadge) elBadge.textContent = `${Number(lat).toFixed(6)}, ${Number(lng).toFixed(6)}`;
}

window.localizarSedeAdminActual = function () {
    if (!navigator.geolocation) {
        if (window.showToast) window.showToast('Tu navegador no soporta geolocalización', 'warning');
        return;
    }
    if (window.showToast) window.showToast('Obteniendo coordenadas GPS... 🛰️', 'info');
    navigator.geolocation.getCurrentPosition(
        async function (pos) {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            if (adminMap && adminMarker) {
                adminMarker.setLatLng([lat, lng]);
                adminMap.setView([lat, lng], 17);
            }
            actualizarCoordenadasEnFormulario(lat, lng);

            // Reverse geocode para rellenar la dirección amigable
            try {
                const resRev = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`, {
                    headers: { 'Accept-Language': 'es' }
                });
                if (resRev.ok) {
                    const dataRev = await resRev.json();
                    if (dataRev && dataRev.display_name) {
                        const partes = dataRev.display_name.split(',');
                        const dirCorta = partes.slice(0, 3).join(',').trim();
                        const elDir = document.getElementById('cfg-direccion');
                        if (elDir) elDir.value = dirCorta;
                    }
                }
            } catch (errRev) {
                console.warn('Reverse geocode error:', errRev);
            }

            if (window.showToast) window.showToast('Ubicación GPS establecida con éxito 📍', 'success');
        },
        function (err) {
            console.warn('Error geolocalización:', err);
            if (window.showToast) window.showToast('No se pudo obtener el GPS actual. Revisa los permisos de ubicación.', 'warning');
        },
        { enableHighAccuracy: true, timeout: 8000 }
    );
};

async function cargarConfiguracionAdmin() {
    try {
        const res = await fetch('/api/admin/configuracion', { headers: getAuthHeaders() });
        if (!res.ok) return;
        const cfg = await res.json();
        AdminState.configuracion = cfg;

        let nombreNeg = cfg.nombreNegocio || 'GRANIFRESH';
        if (nombreNeg.toUpperCase().includes('FROST')) nombreNeg = 'GRANIFRESH';
        document.getElementById('cfg-nombre').value = nombreNeg;
        document.getElementById('cfg-slogan').value = cfg.slogan || 'FULL SABOR, FULL FRESCURA';
        document.getElementById('cfg-whatsapp').value = cfg.whatsappPedidos || '573013557467';
        document.getElementById('cfg-envio').value = cfg.costoEnvioBase || 5000;
        document.getElementById('cfg-minimo').value = cfg.pedidoMinimo || 15000;
        document.getElementById('cfg-horario').value = cfg.horarioAtencion || 'Lunes a Domingo 12:00 PM - 11:30 PM';
        document.getElementById('cfg-abierto').value = String(cfg.abiertoParaPedidos !== false);
        let msgAlerta = cfg.mensajeAlertaSuperior || '🍃 ¡Granifresh! Granizados 100% fruta natural artesanal a domicilio · ⚡ Entrega en 35 min con empaque térmico antifusión';
        if (msgAlerta.includes('FROST')) {
            msgAlerta = '🍃 ¡Granifresh! Granizados 100% fruta natural artesanal a domicilio · ⚡ Entrega en 35 min con empaque térmico antifusión';
        }
        document.getElementById('cfg-alerta').value = msgAlerta;
        document.getElementById('cfg-nequi').value = cfg.numeroNequi || '301 355 7467';
        document.getElementById('cfg-daviplata').value = cfg.numeroDaviplata || '301 355 7467';
        document.getElementById('cfg-bancolombia').value = cfg.cuentaBancolombia || 'Ahorros 245-883921-04';

        const elIg = document.getElementById('cfg-instagram');
        if (elIg) elIg.value = cfg.instagramUrl || 'https://instagram.com/granifresh';
        const elFb = document.getElementById('cfg-facebook');
        if (elFb) elFb.value = cfg.facebookUrl || 'https://facebook.com/granifresh';
        const elDir = document.getElementById('cfg-direccion');
        if (elDir) elDir.value = cfg.direccionSede || 'Cra. 50 #31b, Olaya Herrera';
        const elLat = document.getElementById('cfg-lat');
        if (elLat) elLat.value = cfg.latitud !== undefined && cfg.latitud !== null ? cfg.latitud : 10.4075;
        const elLng = document.getElementById('cfg-lng');
        if (elLng) elLng.value = cfg.longitud !== undefined && cfg.longitud !== null ? cfg.longitud : -75.5255;
        const elHist = document.getElementById('cfg-historia');
        if (elHist) elHist.value = cfg.historiaNosotros || 'En Granifresh transformamos la mejor fruta 100% natural en una experiencia glacial inolvidable. Cero concentrados artificiales, puro sabor y frescura en cada vaso.';

        // Portada Hero Administrable: Carrusel de Fotos y Ajustes de Encuadre Independientes
        AdminState.imagenesHero = Array.isArray(cfg.imagenesHero) && cfg.imagenesHero.length > 0
            ? cfg.imagenesHero
            : (cfg.imagenHeroPrincipal ? [cfg.imagenHeroPrincipal] : []);

        AdminState.imagenesHeroMobile = Array.isArray(cfg.imagenesHeroMobile)
            ? cfg.imagenesHeroMobile
            : [];

        // Calibraciones individuales por imagen (Desktop y Móvil)
        AdminState.heroCalibraciones = {};
        if (cfg.heroCalibracionesJson) {
            try {
                AdminState.heroCalibraciones = JSON.parse(cfg.heroCalibracionesJson);
            } catch (errJson) {
                console.warn('Error parseando heroCalibracionesJson:', errJson);
            }
        }

        AdminState.fotoHeroActivaIdx = 0;

        AdminState.heroAjusteDesktop = {
            fit: cfg.heroAjusteFit || 'cover',
            zoom: (cfg.heroAjusteZoom !== undefined && cfg.heroAjusteZoom !== null) ? cfg.heroAjusteZoom : 1.0,
            posX: (cfg.heroAjustePosX !== undefined && cfg.heroAjustePosX !== null) ? cfg.heroAjustePosX : 50,
            posY: (cfg.heroAjustePosY !== undefined && cfg.heroAjustePosY !== null) ? cfg.heroAjustePosY : 50
        };

        AdminState.heroAjusteMobile = {
            fit: cfg.heroAjusteFitMobile || AdminState.heroAjusteDesktop.fit,
            zoom: (cfg.heroAjusteZoomMobile !== undefined && cfg.heroAjusteZoomMobile !== null) ? cfg.heroAjusteZoomMobile : AdminState.heroAjusteDesktop.zoom,
            posX: (cfg.heroAjustePosXMobile !== undefined && cfg.heroAjustePosXMobile !== null) ? cfg.heroAjustePosXMobile : AdminState.heroAjusteDesktop.posX,
            posY: (cfg.heroAjustePosYMobile !== undefined && cfg.heroAjustePosYMobile !== null) ? cfg.heroAjustePosYMobile : AdminState.heroAjusteDesktop.posY
        };

        AdminState.dispositivoCalibracionHero = 'desktop';
        cambiarDispositivoPreviewHero('desktop');
        renderizarImagenesHeroAdmin();

        inicializarMapaAdminConfig(cfg.latitud, cfg.longitud);

    } catch (e) {
        console.error('Error al cargar configuración:', e);
    }
}

// Conmutadores de dispositivo Desktop vs Móvil con Calibración Independiente
window.cambiarDispositivoPreviewProducto = function(modo) {
    if (!modo) modo = 'desktop';

    // 1. Guardar ajustes actuales en el perfil del dispositivo que estaba activo
    const prevModo = AdminState.dispositivoCalibracionProducto || 'desktop';
    const sFit = document.getElementById('slider-img-fit');
    const sZoom = document.getElementById('slider-img-zoom');
    const sPosX = document.getElementById('slider-img-posx');
    const sPosY = document.getElementById('slider-img-posy');

    if (!AdminState.ajusteProdTemp) {
        AdminState.ajusteProdTemp = {
            desktop: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 },
            mobile: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 }
        };
    }

    if (sFit && sZoom && sPosX && sPosY) {
        AdminState.ajusteProdTemp[prevModo] = {
            fit: sFit.value || 'cover',
            zoom: parseFloat(sZoom.value || '1.0'),
            posX: parseInt(sPosX.value || '50', 10),
            posY: parseInt(sPosY.value || '50', 10)
        };
    }

    // 2. Establecer el nuevo dispositivo activo
    AdminState.dispositivoCalibracionProducto = modo;

    // 3. Cargar valores del nuevo dispositivo a los controles
    const nuevoAj = AdminState.ajusteProdTemp[modo] || { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 };
    if (sFit) sFit.value = nuevoAj.fit || 'cover';
    if (sZoom) sZoom.value = nuevoAj.zoom !== undefined ? nuevoAj.zoom : 1.0;
    if (sPosX) sPosX.value = nuevoAj.posX !== undefined ? nuevoAj.posX : 50;
    if (sPosY) sPosY.value = nuevoAj.posY !== undefined ? nuevoAj.posY : 50;

    // 4. Actualizar labels numéricos
    const lblZoom = document.getElementById('val-img-zoom');
    if (lblZoom) lblZoom.textContent = parseFloat(sZoom?.value || 1.0).toFixed(2) + 'x';
    const lblPosX = document.getElementById('val-img-posx');
    if (lblPosX) lblPosX.textContent = (sPosX?.value || 50) + '%';
    const lblPosY = document.getElementById('val-img-posy');
    if (lblPosY) lblPosY.textContent = (sPosY?.value || 50) + '%';

    // 5. Botones y badges visuales
    const btnDesk = document.getElementById('btn-device-prod-desktop');
    const btnMob = document.getElementById('btn-device-prod-mobile');
    const badgeCal = document.getElementById('badge-dispositivo-calibrando');
    const wrap = document.querySelector('.client-preview-box .preview-card-wrap');

    if (modo === 'mobile') {
        if (btnMob) { btnMob.style.background = '#10B981'; btnMob.style.color = '#fff'; }
        if (btnDesk) { btnDesk.style.background = 'transparent'; btnDesk.style.color = '#A7F3D0'; }
        if (badgeCal) {
            badgeCal.innerHTML = '📱 Calibrando Móvil';
            badgeCal.style.color = '#38BDF8';
            badgeCal.style.borderColor = 'rgba(56,189,248,0.4)';
            badgeCal.style.background = 'rgba(56,189,248,0.15)';
        }
        if (wrap) wrap.style.maxWidth = '250px';
    } else {
        if (btnDesk) { btnDesk.style.background = '#10B981'; btnDesk.style.color = '#fff'; }
        if (btnMob) { btnMob.style.background = 'transparent'; btnMob.style.color = '#A7F3D0'; }
        if (badgeCal) {
            badgeCal.innerHTML = '🖥️ Calibrando Desktop';
            badgeCal.style.color = '#34D399';
            badgeCal.style.borderColor = 'rgba(16,185,129,0.4)';
            badgeCal.style.background = 'rgba(16,185,129,0.18)';
        }
        if (wrap) wrap.style.maxWidth = '310px';
    }

    if (typeof window.actualizarPreviewCliente === 'function') {
        window.actualizarPreviewCliente();
    }
};

window.copiarEncuadreProducto = function(direccion) {
    if (!AdminState.ajusteProdTemp) return;
    const sFit = document.getElementById('slider-img-fit');
    const sZoom = document.getElementById('slider-img-zoom');
    const sPosX = document.getElementById('slider-img-posx');
    const sPosY = document.getElementById('slider-img-posy');

    if (direccion === 'desktop-to-mobile') {
        if (AdminState.dispositivoCalibracionProducto === 'desktop' && sFit) {
            AdminState.ajusteProdTemp.desktop = {
                fit: sFit.value || 'cover',
                zoom: parseFloat(sZoom?.value || '1.0'),
                posX: parseInt(sPosX?.value || '50', 10),
                posY: parseInt(sPosY?.value || '50', 10)
            };
        }
        AdminState.ajusteProdTemp.mobile = { ...AdminState.ajusteProdTemp.desktop };
        if (window.showToast) window.showToast('Encuadre Desktop copiado a Móvil ✅', 'success');
        if (AdminState.dispositivoCalibracionProducto === 'mobile') {
            window.cambiarDispositivoPreviewProducto('mobile');
        }
    } else if (direccion === 'mobile-to-desktop') {
        if (AdminState.dispositivoCalibracionProducto === 'mobile' && sFit) {
            AdminState.ajusteProdTemp.mobile = {
                fit: sFit.value || 'cover',
                zoom: parseFloat(sZoom?.value || '1.0'),
                posX: parseInt(sPosX?.value || '50', 10),
                posY: parseInt(sPosY?.value || '50', 10)
            };
        }
        AdminState.ajusteProdTemp.desktop = { ...AdminState.ajusteProdTemp.mobile };
        if (window.showToast) window.showToast('Encuadre Móvil copiado a Desktop ✅', 'success');
        if (AdminState.dispositivoCalibracionProducto === 'desktop') {
            window.cambiarDispositivoPreviewProducto('desktop');
        }
    }
};

function getListaHeroActual() {
    if (AdminState.dispositivoCalibracionHero === 'mobile') {
        return AdminState.imagenesHeroMobile || [];
    }
    return AdminState.imagenesHero || [];
}

function getFotoHeroActivaSrc() {
    const list = getListaHeroActual();
    const idx = AdminState.fotoHeroActivaIdx || 0;
    if (list[idx]) return list[idx];
    if (list[0]) return list[0];
    if (AdminState.dispositivoCalibracionHero === 'mobile') {
        const deskList = AdminState.imagenesHero || [];
        return deskList[idx] || deskList[0] || '/img/granifresh-logo.jpg';
    }
    return '/img/granifresh-logo.jpg';
}

function getCalibracionHeroImagen(src, dev) {
    if (!src) return { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 };
    if (!AdminState.heroCalibraciones) AdminState.heroCalibraciones = {};
    if (AdminState.heroCalibraciones[src] && AdminState.heroCalibraciones[src][dev]) {
        return AdminState.heroCalibraciones[src][dev];
    }
    const globalDefault = dev === 'mobile' ? (AdminState.heroAjusteMobile || {}) : (AdminState.heroAjusteDesktop || {});
    return {
        fit: globalDefault.fit || 'cover',
        zoom: globalDefault.zoom !== undefined ? globalDefault.zoom : 1.0,
        posX: globalDefault.posX !== undefined ? globalDefault.posX : 50,
        posY: globalDefault.posY !== undefined ? globalDefault.posY : 50
    };
}

window.cambiarDispositivoPreviewHero = function(modo) {
    if (!modo) modo = 'desktop';
    AdminState.dispositivoCalibracionHero = modo;

    const btnDesk = document.getElementById('btn-device-hero-desktop');
    const btnMob = document.getElementById('btn-device-hero-mobile');
    const tabDesk = document.getElementById('tab-hero-galeria-desktop');
    const tabMob = document.getElementById('tab-hero-galeria-mobile');
    const badgeHero = document.getElementById('badge-hero-dispositivo-calibrando');
    const lblSubida = document.getElementById('lbl-hero-dispositivo-subida');
    const wrap = document.getElementById('hero-preview-container-wrap');
    const card = document.getElementById('hero-admin-card-preview');

    if (modo === 'mobile') {
        if (btnMob) { btnMob.style.background = '#10B981'; btnMob.style.color = '#fff'; }
        if (btnDesk) { btnDesk.style.background = 'transparent'; btnDesk.style.color = '#A7F3D0'; }
        if (tabMob) { tabMob.style.background = '#10B981'; tabMob.style.color = '#fff'; }
        if (tabDesk) { tabDesk.style.background = 'transparent'; tabDesk.style.color = '#A7F3D0'; }
        if (badgeHero) {
            badgeHero.innerHTML = '📱 Calibrando Hero Móvil';
            badgeHero.style.color = '#38BDF8';
            badgeHero.style.borderColor = 'rgba(56,189,248,0.4)';
            badgeHero.style.background = 'rgba(56,189,248,0.15)';
        }
        if (lblSubida) {
            lblSubida.textContent = 'Móvil (Celular)';
            lblSubida.style.color = '#38BDF8';
        }
        if (wrap) wrap.style.maxWidth = '340px';
        if (card) {
            card.style.aspectRatio = '1 / 1.05';
            card.style.minHeight = '350px';
        }
    } else {
        if (btnDesk) { btnDesk.style.background = '#10B981'; btnDesk.style.color = '#fff'; }
        if (btnMob) { btnMob.style.background = 'transparent'; btnMob.style.color = '#A7F3D0'; }
        if (tabDesk) { tabDesk.style.background = '#10B981'; tabDesk.style.color = '#fff'; }
        if (tabMob) { tabMob.style.background = 'transparent'; tabMob.style.color = '#A7F3D0'; }
        if (badgeHero) {
            badgeHero.innerHTML = '🖥️ Calibrando Hero Desktop';
            badgeHero.style.color = '#34D399';
            badgeHero.style.borderColor = 'rgba(16,185,129,0.4)';
            badgeHero.style.background = 'rgba(16,185,129,0.18)';
        }
        if (lblSubida) {
            lblSubida.textContent = 'Desktop (PC)';
            lblSubida.style.color = '#10B981';
        }
        if (wrap) wrap.style.maxWidth = '390px';
        if (card) {
            card.style.aspectRatio = '1 / 1';
            card.style.minHeight = 'auto';
        }
    }

    const list = getListaHeroActual();
    if (AdminState.fotoHeroActivaIdx >= list.length) {
        AdminState.fotoHeroActivaIdx = Math.max(0, list.length - 1);
    }

    renderizarImagenesHeroAdmin();

    const currentSrc = getFotoHeroActivaSrc();
    const cal = getCalibracionHeroImagen(currentSrc, modo);
    const sFit = document.getElementById('slider-hero-fit');
    const sZoom = document.getElementById('slider-hero-zoom');
    const sPosX = document.getElementById('slider-hero-posx');
    const sPosY = document.getElementById('slider-hero-posy');

    if (sFit) sFit.value = cal.fit || 'cover';
    if (sZoom) sZoom.value = cal.zoom !== undefined ? cal.zoom : 1.0;
    if (sPosX) sPosX.value = cal.posX !== undefined ? cal.posX : 50;
    if (sPosY) sPosY.value = cal.posY !== undefined ? cal.posY : 50;

    actualizarPreviewHeroAdmin(false);
};

window.copiarEncuadreHero = function(direccion) {
    const src = getFotoHeroActivaSrc();
    if (!src) return;
    if (!AdminState.heroCalibraciones) AdminState.heroCalibraciones = {};
    if (!AdminState.heroCalibraciones[src]) AdminState.heroCalibraciones[src] = {};

    if (direccion === 'desktop-to-mobile') {
        const calDesk = getCalibracionHeroImagen(src, 'desktop');
        AdminState.heroCalibraciones[src]['mobile'] = { ...calDesk };
        if (window.showToast) window.showToast('Encuadre de esta foto copiado a Móvil ✅', 'success');
        if (AdminState.dispositivoCalibracionHero === 'mobile') {
            cambiarDispositivoPreviewHero('mobile');
        }
    } else if (direccion === 'mobile-to-desktop') {
        const calMob = getCalibracionHeroImagen(src, 'mobile');
        AdminState.heroCalibraciones[src]['desktop'] = { ...calMob };
        if (window.showToast) window.showToast('Encuadre de esta foto copiado a Desktop ✅', 'success');
        if (AdminState.dispositivoCalibracionHero === 'desktop') {
            cambiarDispositivoPreviewHero('desktop');
        }
    }
};

window.actualizarPreviewHeroAdmin = function(guardarEnCalibracion = true) {
    const dev = AdminState.dispositivoCalibracionHero || 'desktop';
    const fit = document.getElementById('slider-hero-fit')?.value || 'cover';
    const zoom = parseFloat(document.getElementById('slider-hero-zoom')?.value || '1.0');
    const posX = parseInt(document.getElementById('slider-hero-posx')?.value || '50', 10);
    const posY = parseInt(document.getElementById('slider-hero-posy')?.value || '50', 10);

    const lblZoom = document.getElementById('val-hero-zoom');
    if (lblZoom) lblZoom.textContent = zoom.toFixed(2) + 'x';
    const lblPosX = document.getElementById('val-hero-posx');
    if (lblPosX) lblPosX.textContent = posX + '%';
    const lblPosY = document.getElementById('val-hero-posy');
    if (lblPosY) lblPosY.textContent = posY + '%';

    const currentSrc = getFotoHeroActivaSrc();
    if (guardarEnCalibracion && currentSrc) {
        if (!AdminState.heroCalibraciones) AdminState.heroCalibraciones = {};
        if (!AdminState.heroCalibraciones[currentSrc]) AdminState.heroCalibraciones[currentSrc] = {};
        AdminState.heroCalibraciones[currentSrc][dev] = { fit: fit, zoom: zoom, posX: posX, posY: posY };
    }

    const prevImg = document.getElementById('hero-admin-preview-img');
    if (!prevImg) return;

    prevImg.src = currentSrc;
    prevImg.style.objectFit = fit;
    prevImg.style.objectPosition = `${posX}% ${posY}%`;
    prevImg.style.transform = `scale(${zoom}) translateZ(0)`;
};

window.setEncuadreHeroPreset = function(preset) {
    const sFit = document.getElementById('slider-hero-fit');
    const sZoom = document.getElementById('slider-hero-zoom');
    const sPosX = document.getElementById('slider-hero-posx');
    const sPosY = document.getElementById('slider-hero-posy');

    if (preset === 'contain') {
        if (sFit) sFit.value = 'contain';
        if (sZoom) sZoom.value = '1.0';
        if (sPosX) sPosX.value = '50';
        if (sPosY) sPosY.value = '50';
    } else if (preset === 'cover') {
        if (sFit) sFit.value = 'cover';
        if (sZoom) sZoom.value = '1.05';
        if (sPosX) sPosX.value = '50';
        if (sPosY) sPosY.value = '50';
    } else {
        if (sFit) sFit.value = 'cover';
        if (sZoom) sZoom.value = '1.0';
        if (sPosX) sPosX.value = '50';
        if (sPosY) sPosY.value = '50';
    }
    actualizarPreviewHeroAdmin(true);
};

window.seleccionarFotoHeroActiva = function(idx) {
    AdminState.fotoHeroActivaIdx = idx;
    const badgeActiva = document.getElementById('badge-hero-foto-activa');
    if (badgeActiva) badgeActiva.textContent = `Foto #${idx + 1}`;

    renderizarImagenesHeroAdmin();

    const dev = AdminState.dispositivoCalibracionHero || 'desktop';
    const currentSrc = getFotoHeroActivaSrc();
    const cal = getCalibracionHeroImagen(currentSrc, dev);

    const sFit = document.getElementById('slider-hero-fit');
    const sZoom = document.getElementById('slider-hero-zoom');
    const sPosX = document.getElementById('slider-hero-posx');
    const sPosY = document.getElementById('slider-hero-posy');

    if (sFit) sFit.value = cal.fit || 'cover';
    if (sZoom) sZoom.value = cal.zoom !== undefined ? cal.zoom : 1.0;
    if (sPosX) sPosX.value = cal.posX !== undefined ? cal.posX : 50;
    if (sPosY) sPosY.value = cal.posY !== undefined ? cal.posY : 50;

    actualizarPreviewHeroAdmin(false);
};

// Renderizado de las miniaturas de imágenes en el panel admin
function renderizarImagenesHeroAdmin() {
    const grid = document.getElementById('cfg-hero-images-grid');
    const countDeskEl = document.getElementById('cfg-hero-count-desktop');
    const countMobEl = document.getElementById('cfg-hero-count-mobile');
    const countLegacyEl = document.getElementById('cfg-hero-count');
    if (!grid) return;

    const listDesk = AdminState.imagenesHero || [];
    const listMob = AdminState.imagenesHeroMobile || [];
    if (countDeskEl) countDeskEl.textContent = String(listDesk.length);
    if (countMobEl) countMobEl.textContent = String(listMob.length);
    if (countLegacyEl) countLegacyEl.textContent = String(listDesk.length);

    const isMob = AdminState.dispositivoCalibracionHero === 'mobile';
    const list = isMob ? listMob : listDesk;
    const activeIdx = AdminState.fotoHeroActivaIdx || 0;

    const badgeActiva = document.getElementById('badge-hero-foto-activa');
    if (badgeActiva) badgeActiva.textContent = `Foto #${activeIdx + 1}`;

    if (list.length === 0) {
        if (isMob) {
            grid.innerHTML = '<div style="grid-column:1/-1; padding:18px; text-align:center; color:var(--mut); font-size:0.84rem; background:rgba(0,0,0,0.25); border-radius:10px;">No has subido fotos dedicadas para móvil. En celulares se mostrarán las fotos de Desktop automáticamente hasta que añadas fotos aquí.</div>';
        } else {
            grid.innerHTML = '<div style="grid-column:1/-1; padding:18px; text-align:center; color:var(--mut); font-size:0.84rem; background:rgba(0,0,0,0.25); border-radius:10px;">No hay imágenes agregadas en Desktop. Se mostrará el logo oficial de Granifresh.</div>';
        }
        return;
    }

    grid.innerHTML = list.map((src, idx) => `
        <div onclick="seleccionarFotoHeroActiva(${idx})" style="position:relative; width:100%; aspect-ratio:1/1; border-radius:10px; overflow:hidden; border:2.5px solid ${idx === activeIdx ? '#10B981' : 'rgba(255,255,255,0.2)'}; background:#000; cursor:pointer; box-shadow:${idx === activeIdx ? '0 0 12px rgba(16,185,129,0.7)' : 'none'};">
            <img src="${src}" alt="Foto Hero ${idx + 1}" style="width:100%; height:100%; object-fit:cover; display:block;" />
            <div style="position:absolute; top:4px; left:4px; background:${idx === activeIdx ? '#10B981' : 'rgba(0,0,0,0.7)'}; color:#fff; font-size:10px; font-weight:800; padding:2px 6px; border-radius:4px;">#${idx + 1}</div>
            <button type="button" onclick="event.stopPropagation(); eliminarImagenHeroAdmin(${idx})" style="position:absolute; top:4px; right:4px; background:rgba(239,68,68,0.9); border:none; color:#fff; width:22px; height:22px; border-radius:50%; display:flex; align-items:center; justify-content:center; cursor:pointer; font-size:11px;" title="Eliminar foto">✕</button>
        </div>
    `).join('');
}

// Subida de imagen para Hero Carrusel (Cloudinary CDN)
window.agregarImagenHeroAdmin = async function() {
    const fileInput = document.getElementById('cfg-hero-add-file');
    
    if (fileInput && fileInput.files && fileInput.files[0]) {
        const file = fileInput.files[0];
        const isMob = AdminState.dispositivoCalibracionHero === 'mobile';
        const labelTipo = isMob ? 'móvil' : 'desktop';
        if (window.showToast) window.showToast(`☁️ Subiendo foto hero ${labelTipo} a Cloudinary...`, 'info');
        try {
            const url = await window.subirArchivoACloudinary(file, 'hero');
            if (isMob) {
                if (!AdminState.imagenesHeroMobile) AdminState.imagenesHeroMobile = [];
                AdminState.imagenesHeroMobile.push(url);
                AdminState.fotoHeroActivaIdx = AdminState.imagenesHeroMobile.length - 1;
            } else {
                if (!AdminState.imagenesHero) AdminState.imagenesHero = [];
                AdminState.imagenesHero.push(url);
                AdminState.fotoHeroActivaIdx = AdminState.imagenesHero.length - 1;
            }
            if (!AdminState.heroCalibraciones) AdminState.heroCalibraciones = {};
            AdminState.heroCalibraciones[url] = {
                desktop: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 },
                mobile: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 }
            };
            fileInput.value = '';
            renderizarImagenesHeroAdmin();
            actualizarPreviewHeroAdmin(false);
            if (window.showToast) window.showToast(`✅ ¡Foto hero para ${labelTipo} subida con éxito!`, 'success');
        } catch (err) {
            console.warn('Fallo subida Cloudinary, usando vista local:', err);
            const reader = new FileReader();
            reader.onload = function(evt) {
                const url = evt.target.result;
                if (isMob) {
                    if (!AdminState.imagenesHeroMobile) AdminState.imagenesHeroMobile = [];
                    AdminState.imagenesHeroMobile.push(url);
                    AdminState.fotoHeroActivaIdx = AdminState.imagenesHeroMobile.length - 1;
                } else {
                    if (!AdminState.imagenesHero) AdminState.imagenesHero = [];
                    AdminState.imagenesHero.push(url);
                    AdminState.fotoHeroActivaIdx = AdminState.imagenesHero.length - 1;
                }
                if (!AdminState.heroCalibraciones) AdminState.heroCalibraciones = {};
                AdminState.heroCalibraciones[url] = {
                    desktop: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 },
                    mobile: { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 }
                };
                fileInput.value = '';
                renderizarImagenesHeroAdmin();
                actualizarPreviewHeroAdmin(false);
            };
            reader.readAsDataURL(file);
        }
    } else {
        alert('Por favor selecciona un archivo de imagen desde tu dispositivo.');
    }
};

// Eliminar imagen de la rotación
window.eliminarImagenHeroAdmin = function(idx) {
    const isMob = AdminState.dispositivoCalibracionHero === 'mobile';
    const list = isMob ? AdminState.imagenesHeroMobile : AdminState.imagenesHero;
    if (!list) return;
    list.splice(idx, 1);
    if (AdminState.fotoHeroActivaIdx >= list.length) {
        AdminState.fotoHeroActivaIdx = Math.max(0, list.length - 1);
    }
    renderizarImagenesHeroAdmin();
    actualizarPreviewHeroAdmin(false);
};

async function guardarConfiguracionAdmin(e) {
    e.preventDefault();

    const heroModoActivo = AdminState.dispositivoCalibracionHero || 'desktop';
    const sHeroFit = document.getElementById('slider-hero-fit')?.value || 'cover';
    const sHeroZoom = parseFloat(document.getElementById('slider-hero-zoom')?.value || '1.0');
    const sHeroPosX = parseInt(document.getElementById('slider-hero-posx')?.value || '50', 10);
    const sHeroPosY = parseInt(document.getElementById('slider-hero-posy')?.value || '50', 10);

    if (!AdminState.heroAjusteDesktop) AdminState.heroAjusteDesktop = { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 };
    if (!AdminState.heroAjusteMobile) AdminState.heroAjusteMobile = { fit: 'cover', zoom: 1.0, posX: 50, posY: 50 };

    if (heroModoActivo === 'mobile') {
        AdminState.heroAjusteMobile = { fit: sHeroFit, zoom: sHeroZoom, posX: sHeroPosX, posY: sHeroPosY };
    } else {
        AdminState.heroAjusteDesktop = { fit: sHeroFit, zoom: sHeroZoom, posX: sHeroPosX, posY: sHeroPosY };
    }

    const payload = {
        nombreNegocio: document.getElementById('cfg-nombre').value.trim(),
        slogan: document.getElementById('cfg-slogan').value.trim(),
        whatsappPedidos: document.getElementById('cfg-whatsapp').value.trim(),
        costoEnvioBase: parseFloat(document.getElementById('cfg-envio').value) || 5000,
        pedidoMinimo: parseFloat(document.getElementById('cfg-minimo').value) || 15000,
        horarioAtencion: document.getElementById('cfg-horario').value.trim(),
        abiertoParaPedidos: document.getElementById('cfg-abierto').value === 'true',
        mensajeAlertaSuperior: document.getElementById('cfg-alerta').value.trim(),
        numeroNequi: document.getElementById('cfg-nequi').value.trim(),
        numeroDaviplata: document.getElementById('cfg-daviplata').value.trim(),
        cuentaBancolombia: document.getElementById('cfg-bancolombia').value.trim(),
        instagramUrl: document.getElementById('cfg-instagram').value.trim(),
        facebookUrl: document.getElementById('cfg-facebook').value.trim(),
        direccionSede: document.getElementById('cfg-direccion').value.trim(),
        latitud: parseFloat(document.getElementById('cfg-lat').value) || 10.4075,
        longitud: parseFloat(document.getElementById('cfg-lng').value) || -75.5255,
        historiaNosotros: document.getElementById('cfg-historia').value.trim(),
        imagenesHero: AdminState.imagenesHero || [],
        imagenesHeroMobile: AdminState.imagenesHeroMobile || [],
        heroCalibracionesJson: JSON.stringify(AdminState.heroCalibraciones || {}),
        imagenHeroPrincipal: (AdminState.imagenesHero && AdminState.imagenesHero.length > 0) ? AdminState.imagenesHero[0] : '',
        heroAjusteFit: AdminState.heroAjusteDesktop.fit || sHeroFit,
        heroAjusteZoom: AdminState.heroAjusteDesktop.zoom !== undefined ? AdminState.heroAjusteDesktop.zoom : sHeroZoom,
        heroAjustePosX: AdminState.heroAjusteDesktop.posX !== undefined ? AdminState.heroAjusteDesktop.posX : sHeroPosX,
        heroAjustePosY: AdminState.heroAjusteDesktop.posY !== undefined ? AdminState.heroAjusteDesktop.posY : sHeroPosY,
        heroAjusteFitMobile: AdminState.heroAjusteMobile.fit || sHeroFit,
        heroAjusteZoomMobile: AdminState.heroAjusteMobile.zoom !== undefined ? AdminState.heroAjusteMobile.zoom : sHeroZoom,
        heroAjustePosXMobile: AdminState.heroAjusteMobile.posX !== undefined ? AdminState.heroAjusteMobile.posX : sHeroPosX,
        heroAjustePosYMobile: AdminState.heroAjusteMobile.posY !== undefined ? AdminState.heroAjusteMobile.posY : sHeroPosY,
        colorGranizado1: document.getElementById('cfg-color1') ? document.getElementById('cfg-color1').value.trim() : '#E11D48',
        colorGranizado2: document.getElementById('cfg-color2') ? document.getElementById('cfg-color2').value.trim() : '#FF007F',
        colorGranizado1Izq: document.getElementById('cfg-color1-izq') ? document.getElementById('cfg-color1-izq').value.trim() : '#10B981',
        colorGranizado2Izq: document.getElementById('cfg-color2-izq') ? document.getElementById('cfg-color2-izq').value.trim() : '#00E5FF',
        colorGranizado1Der: document.getElementById('cfg-color1-der') ? document.getElementById('cfg-color1-der').value.trim() : '#FFB703',
        colorGranizado2Der: document.getElementById('cfg-color2-der') ? document.getElementById('cfg-color2-der').value.trim() : '#FB8500'
    };

    try {
        const res = await fetch('/api/admin/configuracion', {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            if (window.showToast) window.showToast('¡Configuración comercial y ubicación actualizadas con éxito! ⚙️📍', 'success');
            // Actualizar marquesina pública en vivo
            if (typeof window.updateMarquee === 'function' && payload.mensajeAlertaSuperior) {
                window.updateMarquee(payload.mensajeAlertaSuperior);
            } else {
                const mq = document.getElementById('mq');
                if (mq && payload.mensajeAlertaSuperior) {
                    mq.innerHTML = Array(6).join(payload.mensajeAlertaSuperior + ' &nbsp;·&nbsp; ');
                }
            }
            // Actualizar botón flotante de WhatsApp en vivo
            if (typeof window.actualizarBotonFlotanteWhatsapp === 'function' && payload.whatsappPedidos) {
                window.actualizarBotonFlotanteWhatsapp(payload.whatsappPedidos);
            }
            // Sincronizar sección Nosotros pública en vivo
            if (typeof window.renderizarSeccionNosotros === 'function') {
                window.renderizarSeccionNosotros(payload);
            }
            // Sincronizar Carrusel y Tarjeta Hero pública en vivo
            if (typeof window.actualizarHeroCarousel === 'function') {
                window.actualizarHeroCarousel(payload);
            } else if (typeof window.actualizarHeroCard === 'function') {
                window.actualizarHeroCard(payload);
            }
        }
    } catch (err) {
        alert('Error al guardar la configuración.');
    }
}

// ==========================================================
// 8. GESTIÓN DE ADMINISTRADORES (USUARIOS Y CONTRASEÑAS)
// ==========================================================
async function cargarAdministradoresAdmin() {
    const contenedor = document.getElementById('contenedor-lista-admins');
    const badge = document.getElementById('badge-total-admins');
    if (!contenedor) return;

    try {
        const res = await fetch('/api/admin/usuarios', { headers: getAuthHeaders() });
        if (!res.ok) throw new Error('Error al consultar administradores');
        const admins = await res.json();
        AdminState.admins = admins;
        actualizarBadgesNavegacion();

        if (badge) badge.textContent = `${admins.length} Usuario${admins.length === 1 ? '' : 's'}`;

        if (!admins || admins.length === 0) {
            contenedor.innerHTML = '<div style="text-align:center; padding:30px; color:var(--mut);">No se encontraron administradores registrados.</div>';
            return;
        }

        const usuarioActual = document.getElementById('admin-display-username')?.textContent?.trim() || '';

        contenedor.innerHTML = admins.map(adm => {
            const esUsuarioActual = usuarioActual && adm.usuario.toLowerCase() === usuarioActual.toLowerCase();
            return `
                <div class="admin-item-row" style="display:flex; justify-content:space-between; align-items:center; background:rgba(4,20,11,0.65); border:1px solid rgba(52,211,153,0.18); border-radius:12px; padding:14px 18px; gap:14px; flex-wrap:wrap;">
                    <div style="display:flex; align-items:center; gap:14px;">
                        <div style="width:42px; height:42px; border-radius:10px; background:linear-gradient(135deg, rgba(16,185,129,0.2), rgba(0,240,255,0.15)); border:1px solid rgba(52,211,153,0.3); display:grid; place-items:center; font-size:1.25rem;">
                            👤
                        </div>
                        <div>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <strong style="color:#fff; font-size:0.95rem;">@${adm.usuario}</strong>
                                ${esUsuarioActual ? '<span style="background:rgba(0,240,255,0.15); border:1px solid rgba(0,240,255,0.3); color:#00F0FF; font-size:0.7rem; font-weight:800; padding:1px 8px; border-radius:99px;">Tú (Sesión actual)</span>' : ''}
                                <span style="background:rgba(52,211,153,0.12); color:#34D399; font-size:0.72rem; font-weight:800; padding:1px 8px; border-radius:99px;">${adm.rol || 'ROLE_ADMIN'}</span>
                            </div>
                            <span style="color:var(--mut); font-size:0.8rem; display:block; margin-top:2px;">${adm.nombreCompleto || 'Administrador General'}</span>
                        </div>
                    </div>
                    <div>
                        ${admins.length > 1 ? `
                            <button type="button" onclick="eliminarAdministradorAdmin('${adm.id}', '${adm.usuario}')" class="btn-cancel-action" style="padding:7px 14px; font-size:0.8rem; font-weight:700; background:rgba(239,68,68,0.12); color:#EF4444; border:1px solid rgba(239,68,68,0.3); border-radius:8px; cursor:pointer;" title="Eliminar acceso de @${adm.usuario}">
                                🗑️ Eliminar
                            </button>
                        ` : '<span style="color:var(--mut); font-size:0.75rem;">Administrador Principal</span>'}
                    </div>
                </div>
            `;
        }).join('');

    } catch (e) {
        console.error('Error al cargar administradores:', e);
        contenedor.innerHTML = '<div style="text-align:center; padding:20px; color:#EF4444;">Error al cargar lista de administradores.</div>';
    }
}

async function guardarNuevoAdministradorAdmin(e) {
    e.preventDefault();
    const usuarioEl = document.getElementById('nuevo-admin-usuario');
    const passwordEl = document.getElementById('nuevo-admin-password');
    const nombreEl = document.getElementById('nuevo-admin-nombre');

    const usuario = usuarioEl ? usuarioEl.value.trim() : '';
    const contrasena = passwordEl ? passwordEl.value.trim() : '';
    const nombreCompleto = nombreEl ? nombreEl.value.trim() : '';

    if (!usuario || !contrasena) {
        if (window.showToast) window.showToast('Debes ingresar usuario y contraseña', 'error');
        return;
    }

    try {
        const res = await fetch('/api/admin/usuarios', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ usuario, contrasena, nombreCompleto })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            alert(data.error || 'Error al crear administrador');
            return;
        }

        if (window.showToast) window.showToast(`¡Administrador @${usuario} creado exitosamente! 👥✨`, 'success');
        if (usuarioEl) usuarioEl.value = '';
        if (passwordEl) passwordEl.value = '';
        if (nombreEl) nombreEl.value = '';

        cargarAdministradoresAdmin();

    } catch (err) {
        console.error('Error al crear administrador:', err);
        alert('Error al comunicarse con el servidor.');
    }
}

window.eliminarAdministradorAdmin = async function (id, usuario) {
    if (!confirm(`¿Estás seguro de que deseas eliminar el acceso al administrador @${usuario}?`)) return;

    try {
        const res = await fetch(`/api/admin/usuarios/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            alert(data.error || 'No fue posible eliminar el administrador');
            return;
        }

        if (window.showToast) window.showToast(`Administrador @${usuario} eliminado.`, 'success');
        cargarAdministradoresAdmin();

    } catch (e) {
        console.error('Error al eliminar admin:', e);
        alert('Error al eliminar el administrador.');
    }
};


// ==========================================================
// 7. GESTOR DE CLIENTES & GRANIPOINTS (ADMIN)
// ==========================================================
AdminState.clientes = [];
AdminState.configJuegos = null;

async function cargarClientesAdmin() {
    try {
        const [resClientes, resResumen] = await Promise.all([
            fetch('/api/admin/clientes', { headers: getAuthHeaders() }),
            fetch('/api/admin/clientes/resumen', { headers: getAuthHeaders() })
        ]);

        if (resClientes.ok) {
            AdminState.clientes = await resClientes.json();
            renderizarTablaClientes(AdminState.clientes);

            const badgeClientes = document.getElementById('badge-nav-clientes');
            if (badgeClientes) badgeClientes.textContent = AdminState.clientes.length;
        }

        if (resResumen.ok) {
            const resumen = await resResumen.json();
            const elTotCl = document.getElementById('kpi-total-clientes');
            if (elTotCl) elTotCl.textContent = resumen.totalClientes || 0;
            const elPtsCirc = document.getElementById('kpi-total-puntos-circulacion');
            if (elPtsCirc) elPtsCirc.textContent = (resumen.totalPuntosCirculacion || 0).toLocaleString('es-CO');
            const elPtsCanj = document.getElementById('kpi-total-puntos-canjeados');
            if (elPtsCanj) elPtsCanj.textContent = (resumen.totalPuntosCanjeados || 0).toLocaleString('es-CO');
            const elTotTrans = document.getElementById('kpi-total-transacciones');
            if (elTotTrans) elTotTrans.textContent = resumen.totalTransacciones || 0;
        }
    } catch (err) {
        console.error('Error al cargar clientes:', err);
    }
}

function renderizarTablaClientes(clientes) {
    const tbody = document.getElementById('tabla-clientes-body');
    if (!tbody) return;

    if (!clientes || clientes.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--mut);">No se encontraron clientes registrados.</td></tr>`;
        return;
    }

    tbody.innerHTML = clientes.map(c => {
        const fechaReg = c.fechaRegistro ? new Date(c.fechaRegistro).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Reciente';
        const extras = (c.girosExtrasDisponibles || 0) + ' giros / ' + (c.raspasExtrasDisponibles || 0) + ' raspas';
        const pts = (c.granipoints || 0).toLocaleString('es-CO');
        const dir = c.direccionPredeterminada ? escapeHtmlAdmin(c.direccionPredeterminada) : 'Sin dirección';
        const barrio = c.barrioPredeterminado ? escapeHtmlAdmin(c.barrioPredeterminado) : '';

        return `
            <tr>
                <td>
                    <div style="font-weight:800; color:#FFFFFF;">${escapeHtmlAdmin(c.nombre || 'Sin nombre')}</div>
                    <small style="color:var(--mut);">${c.email ? escapeHtmlAdmin(c.email) : 'Cliente Registrado'}</small>
                </td>
                <td>
                    <a href="https://wa.me/57${c.telefono}" target="_blank" rel="noopener noreferrer" style="color:#10B981; font-weight:700; text-decoration:none;">
                        📱 +57 ${escapeHtmlAdmin(c.telefono || '')}
                    </a>
                </td>
                <td>
                    <div style="color:#FFFFFF; font-weight:600; font-size:0.85rem;">📍 ${dir}</div>
                    ${barrio ? `<small style="color:#38BDF8; font-weight:700;">🏘️ ${barrio}</small>` : ''}
                </td>
                <td>
                    <span class="admin-badge-granipoints">🌟 ${pts} pts</span>
                </td>
                <td>
                    <span style="font-size:0.8rem; color:#A7F3D0;">${extras}</span>
                </td>
                <td>
                    <small style="color:var(--mut);">${fechaReg}</small>
                </td>
                <td style="text-align:center;">
                    <div style="display:inline-flex; gap:6px; flex-wrap:wrap; justify-content:center;">
                        <button type="button" class="btn-action-small" style="background:rgba(14,165,233,0.18); border:1px solid rgba(14,165,233,0.4); color:#38BDF8;" onclick="abrirModalDetalleClienteAdmin('${c.id}')" title="Ver ficha completa y ubicación en mapa">
                            📍 Ficha &amp; Mapa
                        </button>
                        <button type="button" class="btn-action-small btn-action-adjust" onclick="abrirModalAjustarPuntosAdmin('${c.id}')" title="Sumar o restar GraniPoints">
                            ⚙️ Puntos
                        </button>
                        <button type="button" class="btn-action-small btn-action-historial" onclick="abrirModalHistorialClienteAdmin('${c.id}')" title="Ver movimientos">
                            📜 Historial
                        </button>
                        <button type="button" class="btn-action-small" style="background:rgba(239,68,68,0.18); border:1px solid rgba(239,68,68,0.45); color:#EF4444;" onclick="eliminarClienteAdmin('${c.id}', '${escapeHtmlAdmin(c.nombre || '')}', '${escapeHtmlAdmin(c.telefono || '')}')" title="Eliminar cliente">
                            🗑️ Eliminar
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

let adminClienteMap = null;
let adminClienteMarker = null;

window.abrirModalDetalleClienteAdmin = function (clienteId) {
    const cliente = (AdminState.clientes || []).find(c => c.id === clienteId);
    if (!cliente) return;

    document.getElementById('adm-det-nombre').textContent = cliente.nombre || 'Cliente';
    document.getElementById('adm-det-telefono').textContent = '+57 ' + (cliente.telefono || '');
    
    const wspLink = document.getElementById('adm-det-wsp-link');
    if (wspLink) {
        wspLink.href = 'https://wa.me/57' + (cliente.telefono || '') + '?text=' + encodeURIComponent('¡Hola ' + (cliente.nombre || '') + '! Te saludamos de Granifresh.');
    }

    document.getElementById('adm-det-puntos').textContent = (cliente.granipoints || 0).toLocaleString('es-CO') + ' pts';
    document.getElementById('adm-det-extras').textContent = (cliente.girosExtrasDisponibles || 0) + ' giros / ' + (cliente.raspasExtrasDisponibles || 0) + ' raspas';

    const fechaReg = cliente.fechaRegistro ? new Date(cliente.fechaRegistro).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Reciente';
    document.getElementById('adm-det-fecha').textContent = fechaReg;

    document.getElementById('adm-det-direccion').textContent = cliente.direccionPredeterminada || 'No registrada';
    document.getElementById('adm-det-barrio').textContent = cliente.barrioPredeterminado || 'No registrado';
    document.getElementById('adm-det-indicaciones').textContent = cliente.indicacionesPredeterminadas || 'Sin indicaciones registradas';

    // Coordenadas para el mapa (default Cartagena si no hay o son 0)
    const lat = (cliente.latitud !== null && cliente.latitud !== undefined && Number(cliente.latitud) !== 0) ? Number(cliente.latitud) : 10.4075;
    const lng = (cliente.longitud !== null && cliente.longitud !== undefined && Number(cliente.longitud) !== 0) ? Number(cliente.longitud) : -75.5255;

    const gmapsLink = document.getElementById('adm-det-gmaps-link');
    if (gmapsLink) {
        gmapsLink.href = 'https://www.google.com/maps/search/?api=1&query=' + lat + ',' + lng;
    }

    // Botones de acción rápida
    const btnAjustar = document.getElementById('adm-det-btn-ajustar');
    if (btnAjustar) {
        btnAjustar.onclick = function () {
            cerrarModales();
            abrirModalAjustarPuntosAdmin(cliente.id);
        };
    }
    const btnHistorial = document.getElementById('adm-det-btn-historial');
    if (btnHistorial) {
        btnHistorial.onclick = function () {
            cerrarModales();
            abrirModalHistorialClienteAdmin(cliente.id);
        };
    }
    const btnEliminar = document.getElementById('adm-det-btn-eliminar');
    if (btnEliminar) {
        btnEliminar.onclick = function () {
            eliminarClienteAdmin(cliente.id, cliente.nombre, cliente.telefono);
        };
    }

    const modal = document.getElementById('modal-admin-detalle-cliente');
    if (modal) modal.classList.add('active');

    // Inicializar o centrar mapa Leaflet con Google Maps tiles
    setTimeout(function () {
        const container = document.getElementById('admin-mapa-cliente');
        if (!container || typeof L === 'undefined') return;

        if (!adminClienteMap) {
            adminClienteMap = L.map('admin-mapa-cliente', {
                center: [lat, lng],
                zoom: 16,
                scrollWheelZoom: true
            });

            L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
                maxZoom: 20,
                attribution: 'Leaflet | &copy; Google Maps'
            }).addTo(adminClienteMap);

            adminClienteMarker = L.marker([lat, lng]).addTo(adminClienteMap);
        } else {
            adminClienteMap.setView([lat, lng], 16);
            adminClienteMarker.setLatLng([lat, lng]);
        }

        adminClienteMarker.bindPopup(
            '<div style="text-align:center; font-family:Outfit,sans-serif; padding:4px;">' +
            '<b style="color:#00B4D8; font-size:1rem;">👤 ' + escapeHtmlAdmin(cliente.nombre || 'Cliente') + '</b><br>' +
            '<span style="font-size:0.85rem; color:#222;">' + escapeHtmlAdmin(cliente.direccionPredeterminada || 'Cartagena') + '</span><br>' +
            '<small style="color:#059669; font-weight:700;">Barrio: ' + escapeHtmlAdmin(cliente.barrioPredeterminado || 'Centro') + '</small>' +
            '</div>'
        ).openPopup();

        adminClienteMap.invalidateSize();
    }, 250);
};

window.filtrarClientesAdmin = function () {
    const input = document.getElementById('admin-busqueda-clientes');
    const q = input ? input.value.trim().toLowerCase() : '';
    if (!q) {
        renderizarTablaClientes(AdminState.clientes);
        return;
    }
    const filtrados = (AdminState.clientes || []).filter(c => {
        const nom = (c.nombre || '').toLowerCase();
        const tel = (c.telefono || '').toLowerCase();
        const dir = (c.direccionPredeterminada || '').toLowerCase();
        const bar = (c.barrioPredeterminado || '').toLowerCase();
        return nom.includes(q) || tel.includes(q) || dir.includes(q) || bar.includes(q);
    });
    renderizarTablaClientes(filtrados);
};

window.abrirModalAjustarPuntosAdmin = function (clienteId) {
    const cliente = (AdminState.clientes || []).find(c => c.id === clienteId);
    if (!cliente) return;

    document.getElementById('adm-ajuste-cliente-id').value = cliente.id;
    document.getElementById('adm-ajuste-cliente-nombre').textContent = cliente.nombre || 'Cliente';
    document.getElementById('adm-ajuste-cliente-saldo').textContent = 'Saldo actual: ' + (cliente.granipoints || 0).toLocaleString('es-CO') + ' pts';
    document.getElementById('adm-ajuste-cantidad').value = '';
    document.getElementById('adm-ajuste-motivo').value = '';

    const modal = document.getElementById('modal-admin-ajustar-puntos');
    if (modal) modal.classList.add('active');
};

window.guardarAjustePuntosAdmin = async function (e) {
    e.preventDefault();
    const clienteId = document.getElementById('adm-ajuste-cliente-id').value;
    const operacion = document.getElementById('adm-ajuste-operacion').value;
    const cantVal = parseInt(document.getElementById('adm-ajuste-cantidad').value, 10);
    const motivo = document.getElementById('adm-ajuste-motivo').value.trim();

    if (isNaN(cantVal) || cantVal <= 0) {
        alert('Por favor ingresa una cantidad de puntos válida mayor a cero.');
        return;
    }

    const puntosFinales = operacion === 'RESTAR' ? -cantVal : cantVal;

    try {
        const res = await fetch(`/api/admin/clientes/${clienteId}/puntos`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ puntos: puntosFinales, motivo: motivo })
        });

        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            alert(errData.error || 'Error al ajustar los puntos.');
            return;
        }

        if (window.showToast) window.showToast('¡GraniPoints actualizados con éxito! 🌟', 'success');
        if (window.cerrarModales) window.cerrarModales();
        cargarClientesAdmin();

    } catch (err) {
        console.error('Error al guardar ajuste:', err);
        alert('Error de conexión al servidor.');
    }
};

window.abrirModalHistorialClienteAdmin = async function (clienteId) {
    const cliente = (AdminState.clientes || []).find(c => c.id === clienteId);
    const nom = cliente ? cliente.nombre : 'Cliente';
    document.getElementById('adm-historial-cliente-nombre').textContent = nom;

    const tbody = document.getElementById('tabla-admin-historial-body');
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:var(--mut);">Cargando historial de movimientos...</td></tr>';

    const modal = document.getElementById('modal-admin-historial-puntos');
    if (modal) modal.classList.add('active');

    try {
        const res = await fetch(`/api/admin/clientes/${clienteId}/historial`, { headers: getAuthHeaders() });
        if (!res.ok) return;
        const transacciones = await res.json();

        if (!transacciones || transacciones.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--mut);">Este cliente no registra movimientos de puntos aún.</td></tr>';
            return;
        }

        tbody.innerHTML = transacciones.map(t => {
            const fechaStr = t.fecha ? new Date(t.fecha).toLocaleString('es-CO') : '-';
            const esPositivo = t.puntos >= 0;
            const ptsColor = esPositivo ? '#10B981' : '#EF4444';
            const ptsSigno = esPositivo ? '+' : '';

            return `
                <tr>
                    <td><small style="color:var(--mut);">${fechaStr}</small></td>
                    <td><span style="font-weight:700; color:#FFF;">${escapeHtmlAdmin(t.tipo || '')}</span></td>
                    <td><b style="color:${ptsColor}; font-size:0.95rem;">${ptsSigno}${t.puntos}</b></td>
                    <td><span class="admin-badge-granipoints">${(t.saldoPosterior || 0).toLocaleString('es-CO')} pts</span></td>
                    <td><span style="font-size:0.82rem; color:#CBD5E1;">${escapeHtmlAdmin(t.motivo || '')}</span></td>
                </tr>
            `;
        }).join('');

    } catch (err) {
        console.error('Error al cargar historial:', err);
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:#EF4444;">Error al cargar historial.</td></tr>';
    }
};

window.eliminarClienteAdmin = async function (clienteId, nombre, telefono) {
    const ident = nombre ? `"${nombre}" (${telefono ? '+57 ' + telefono : ''})` : `con ID ${clienteId}`;
    if (!confirm(`⚠️ ¿Estás COMPLETAMENTE SEGURO de eliminar la cuenta del cliente ${ident}?\n\nEsta acción borrará definitivamente al usuario y todo su saldo e historial de GraniPoints de la base de datos de forma irreversible.`)) {
        return;
    }

    try {
        const res = await fetch(`/api/admin/clientes/${clienteId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        const data = await res.json();
        if (res.ok) {
            if (window.showToast) window.showToast('✅ Cuenta de cliente eliminada con éxito', 'success');
            if (window.cerrarModales) window.cerrarModales();
            await cargarClientesAdmin();
        } else {
            alert('Error al eliminar cliente: ' + (data.error || 'No se pudo completar la operación.'));
        }
    } catch (err) {
        console.error('Error al eliminar cliente:', err);
        alert('Error de conexión con el servidor al intentar eliminar cliente.');
    }
};

// ==========================================================
// 8. CONTROL MAESTRO DE DINÁMICAS (RULETA & RASPA Y GANA)
// ==========================================================
async function cargarConfigJuegosAdmin() {
    try {
        const res = await fetch('/api/admin/juegos/config', { headers: getAuthHeaders() });
        if (!res.ok) return;
        const cfg = await res.json();
        AdminState.configJuegos = cfg;

        // Llenar switches generales
        const chkRul = document.getElementById('cfg-ruleta-activa');
        if (chkRul) chkRul.checked = !!cfg.ruletaActiva;

        const chkRas = document.getElementById('cfg-raspa-activo');
        if (chkRas) chkRas.checked = !!cfg.raspaActivo;

        const chkComp = document.getElementById('cfg-puntos-por-compra');
        if (chkComp) chkComp.checked = !!cfg.acumularPuntosPorCompra;

        const chkGiroComp = document.getElementById('cfg-giros-por-compra');
        if (chkGiroComp) chkGiroComp.checked = !!cfg.otorgarGirosPorCompra;

        // Modalidad de asignación al comprar
        const elModo = document.getElementById('cfg-modo-puntos-compra');
        if (elModo) {
            elModo.value = cfg.modoPuntosCompra || 'POR_VALOR';
            elModo.onchange = function() {
                toggleModoPuntosCompraUI();
                actualizarLiveHelpAdmin();
            };
            toggleModoPuntosCompraUI();
        }
        const elPesosPto = document.getElementById('cfg-pesos-por-punto');
        if (elPesosPto) elPesosPto.value = cfg.pesosPorPuntoAcumulado || 1000;

        const elPtsFijos = document.getElementById('cfg-puntos-fijos-compra');
        if (elPtsFijos) elPtsFijos.value = cfg.puntosFijosPorCompra || 15;

        // Canje por Descuento en Dinero
        const elCanjeDesc = document.getElementById('cfg-canje-descuento-habilitado');
        if (elCanjeDesc) elCanjeDesc.checked = cfg.canjePuntosHabilitado !== undefined ? !!cfg.canjePuntosHabilitado : true;

        const elValCanje = document.getElementById('cfg-valor-peso-punto');
        if (elValCanje) elValCanje.value = (cfg.valorPesosPorPunto && cfg.valorPesosPorPunto > 0) ? cfg.valorPesosPorPunto : 20;

        const elMinCanje = document.getElementById('cfg-puntos-minimos-canje');
        if (elMinCanje) elMinCanje.value = cfg.puntosMinimosCanje || 50;

        const elMaxDesc = document.getElementById('cfg-max-porcentaje-descuento');
        if (elMaxDesc) elMaxDesc.value = cfg.maximoPorcentajeDescuentoPedido || 50;

        // Canje por Granizado Gratis
        const elCanjeGran = document.getElementById('cfg-canje-granizado-habilitado');
        if (elCanjeGran) elCanjeGran.checked = !!cfg.canjePorGranizadoHabilitado;

        const elPtsGran = document.getElementById('cfg-puntos-para-granizado');
        if (elPtsGran) elPtsGran.value = cfg.puntosParaGranizadoGratis || 120;

        // Intentos, frecuencia y bienvenida
        const elBienv = document.getElementById('cfg-puntos-bienvenida');
        if (elBienv) elBienv.value = cfg.puntosBienvenidaRegistro !== undefined ? cfg.puntosBienvenidaRegistro : 20;

        const elIntervalo = document.getElementById('cfg-dias-intervalo-intentos');
        if (elIntervalo) elIntervalo.value = cfg.diasIntervaloIntentos !== undefined ? cfg.diasIntervaloIntentos : 1;

        const elIntGratis = document.getElementById('cfg-intentos-gratis-diarios');
        if (elIntGratis) elIntGratis.value = cfg.intentosGratisRuletaDiarios !== undefined ? cfg.intentosGratisRuletaDiarios : 1;

        const elIntRaspa = document.getElementById('cfg-intentos-gratis-raspa');
        if (elIntRaspa) elIntRaspa.value = cfg.intentosGratisRaspaDiarios !== undefined ? cfg.intentosGratisRaspaDiarios : 1;

        // Actualizar explicaciones interactivas
        actualizarLiveHelpAdmin();

        // Renderizar Tablas de Premios
        renderizarTablaPremiosRuletaAdmin(cfg.premiosRuleta || []);
        renderizarTablaPremiosRaspaAdmin(cfg.premiosRaspa || []);
        renderizarPremiosAdminEnJuegos();

    } catch (err) {
        console.error('Error al cargar config juegos:', err);
    }
}

window.actualizarLiveHelpAdmin = function () {
    // 1. Bienvenida e Intentos
    const ptsBienv = parseInt(document.getElementById('cfg-puntos-bienvenida')?.value, 10) || 0;
    const intervalo = parseInt(document.getElementById('cfg-dias-intervalo-intentos')?.value, 10) || 1;
    const intRul = parseInt(document.getElementById('cfg-intentos-gratis-diarios')?.value, 10) || 0;
    const intRas = parseInt(document.getElementById('cfg-intentos-gratis-raspa')?.value, 10) || 0;
    const txtFrecuencia = intervalo === 1 ? 'cada 24 horas (diario)' : ('cada ' + intervalo + ' días');

    const elHelpBienv = document.getElementById('live-help-bienvenida');
    if (elHelpBienv) {
        elHelpBienv.innerHTML = `
            <strong>💡 Vista en vivo para el administrador:</strong><br>
            • Cada nuevo cliente recibirá automáticamente <b style="color:#FFD166;">+${ptsBienv} GraniPoints</b> de regalo al registrarse. Este valor se actualiza en vivo en el anuncio emergente y botones de la tienda.<br>
            • <b>Frecuencia configurada:</b> <b style="color:#38BDF8;">${txtFrecuencia}</b>. El anuncio del Hero y los textos del GraniClub se actualizan automáticamente.<br>
            • Cada cliente tendrá <b style="color:#34D399;">${intRul} tiro(s) gratis</b> de ruleta y <b style="color:#34D399;">${intRas} raspa(s) gratis</b> ${intervalo === 1 ? 'cada día' : ('cada ' + intervalo + ' días')}.
        `;
    }

    // 2. Acumulación por compra
    const modo = document.getElementById('cfg-modo-puntos-compra')?.value || 'POR_VALOR';
    const pesosPto = parseInt(document.getElementById('cfg-pesos-por-punto')?.value, 10) || 1000;
    const ptsFijos = parseInt(document.getElementById('cfg-puntos-fijos-compra')?.value, 10) || 15;
    const elHelpComp = document.getElementById('live-help-compra');
    if (elHelpComp) {
        if (modo === 'POR_VALOR') {
            const ejPts = Math.floor(25000 / (pesosPto || 1));
            elHelpComp.innerHTML = `
                <strong>💡 Modo Proporcional activo:</strong><br>
                El cliente gana 1 punto por cada <b style="color:#34D399;">$${pesosPto.toLocaleString('es-CO')} COP</b> gastados.<br>
                <em>Ejemplo en vivo:</em> En un pedido de <b>$25.000 COP</b>, el cliente recibirá automáticamente <b style="color:#FFD166;">${ejPts} GraniPoints</b>.
            `;
        } else {
            elHelpComp.innerHTML = `
                <strong>💡 Modo Puntos Fijos activo:</strong><br>
                Sin importar el monto de la orden (sea $12.000 o $50.000), el cliente recibirá exactamente <b style="color:#34D399;">${ptsFijos} GraniPoints</b> fijos al terminar su compra.
            `;
        }
    }

    // 3. Canjes y beneficios
    const canjeDesc = document.getElementById('cfg-canje-descuento-habilitado')?.checked ?? true;
    const valPeso = parseFloat(document.getElementById('cfg-valor-peso-punto')?.value) || 20;
    const minCanje = parseInt(document.getElementById('cfg-puntos-minimos-canje')?.value, 10) || 50;
    const maxPorc = parseInt(document.getElementById('cfg-max-porcentaje-descuento')?.value, 10) || 50;
    const canjeGran = document.getElementById('cfg-canje-granizado-habilitado')?.checked ?? false;
    const ptsGran = parseInt(document.getElementById('cfg-puntos-para-granizado')?.value, 10) || 120;
    const elHelpCanje = document.getElementById('live-help-canje');
    if (elHelpCanje) {
        let txt = `<strong>💡 Resumen en vivo de beneficios para el cliente:</strong><br>`;
        if (canjeDesc) {
            const ejDesc100 = 100 * valPeso;
            const ejMaxDesc = (30000 * maxPorc) / 100;
            txt += `• <b>Descuento en Dinero:</b> Cada punto descuenta <b style="color:#FFD166;">$${valPeso} COP</b> (100 puntos = <b>-$${ejDesc100.toLocaleString('es-CO')} COP</b>). Requiere mínimo <b>${minCanje} puntos</b> para canjear y puede cubrir hasta el <b>${maxPorc}%</b> de la orden (en un pedido de $30.000 COP descuenta máx <b>$${ejMaxDesc.toLocaleString('es-CO')} COP</b>).<br>`;
        } else {
            txt += `• <b>Descuento en Dinero:</b> Desactivado.<br>`;
        }
        if (canjeGran) {
            txt += `• <b>Granizado Gratis:</b> Activo. El cliente puede canjear 1 Granizado gratis en checkout si tiene <b style="color:#34D399;">${ptsGran} GraniPoints</b>.`;
        } else {
            txt += `• <b>Granizado Gratis:</b> Desactivado.`;
        }
        elHelpCanje.innerHTML = txt;
    }
};

function toggleModoPuntosCompraUI() {
    const modo = document.getElementById('cfg-modo-puntos-compra') ? document.getElementById('cfg-modo-puntos-compra').value : 'POR_VALOR';
    const grpPesos = document.getElementById('grp-pesos-por-punto');
    const grpFijos = document.getElementById('grp-puntos-fijos-compra');
    if (grpPesos && grpFijos) {
        if (modo === 'FIJO') {
            grpPesos.style.display = 'none';
            grpFijos.style.display = 'block';
        } else {
            grpPesos.style.display = 'block';
            grpFijos.style.display = 'none';
        }
    }
}

function renderizarTablaPremiosRuletaAdmin(premios) {
    const tbody = document.getElementById('tabla-admin-premios-ruleta');
    if (!tbody) return;

    tbody.innerHTML = (premios || []).map((p, idx) => `
        <tr data-idx="${idx}">
            <td><input type="text" class="form-control inp-rul-titulo" value="${escapeHtmlAdmin(p.titulo || '')}" style="font-size:0.85rem;" required></td>
            <td><input type="text" class="form-control inp-rul-sub" value="${escapeHtmlAdmin(p.subtitulo || '')}" style="font-size:0.85rem;"></td>
            <td>
                <select class="form-control inp-rul-tipo" style="font-size:0.85rem;">
                    <option value="PUNTOS" ${p.tipo === 'PUNTOS' ? 'selected' : ''}>Puntos Directos</option>
                    <option value="GRANIZADO_GRATIS" ${p.tipo === 'GRANIZADO_GRATIS' ? 'selected' : ''}>Granizado Gratis</option>
                    <option value="VACIO" ${p.tipo === 'VACIO' ? 'selected' : ''}>Sin Premio (Vacio)</option>
                </select>
            </td>
            <td><input type="number" class="form-control inp-rul-puntos" value="${p.puntos || 0}" min="0" step="5" style="width:80px; font-size:0.85rem;" required></td>
            <td><input type="color" class="form-control inp-rul-color" value="${p.color || '#FFB703'}" style="width:60px; height:36px; padding:2px; cursor:pointer;"></td>
            <td><input type="number" class="form-control inp-rul-peso" value="${p.pesoProbabilidad || 10}" min="1" step="1" style="width:75px; font-size:0.85rem;" title="Mayor peso = mayor probabilidad"></td>
            <td style="text-align:center;">
                <button type="button" class="btn-action-small" onclick="quitarSectorRuletaAdmin(${idx})" style="background:rgba(239,68,68,0.2); color:#FCA5A5;">✕</button>
            </td>
        </tr>
    `).join('');
}

function renderizarTablaPremiosRaspaAdmin(premios) {
    const tbody = document.getElementById('tabla-admin-premios-raspa');
    if (!tbody) return;

    tbody.innerHTML = (premios || []).map((p, idx) => `
        <tr data-idx="${idx}">
            <td><input type="text" class="form-control inp-ras-titulo" value="${escapeHtmlAdmin(p.titulo || '')}" style="font-size:0.85rem;" required></td>
            <td><input type="text" class="form-control inp-ras-sub" value="${escapeHtmlAdmin(p.subtitulo || '')}" style="font-size:0.85rem;"></td>
            <td><input type="text" class="form-control inp-ras-icono" value="${escapeHtmlAdmin(p.icono || '🍓')}" style="width:60px; font-size:1.1rem; text-align:center;" required></td>
            <td><input type="number" class="form-control inp-ras-puntos" value="${p.puntos || 0}" min="0" step="5" style="width:85px; font-size:0.85rem;" required></td>
            <td><input type="number" class="form-control inp-ras-peso" value="${p.pesoProbabilidad || 10}" min="1" step="1" style="width:80px; font-size:0.85rem;" title="Mayor peso = mayor probabilidad"></td>
            <td style="text-align:center;">
                <button type="button" class="btn-action-small" onclick="quitarPremioRaspaAdmin(${idx})" style="background:rgba(239,68,68,0.2); color:#FCA5A5;">✕</button>
            </td>
        </tr>
    `).join('');
}

window.agregarSectorRuletaAdmin = function () {
    if (!AdminState.configJuegos) AdminState.configJuegos = { premiosRuleta: [] };
    if (!AdminState.configJuegos.premiosRuleta) AdminState.configJuegos.premiosRuleta = [];

    AdminState.configJuegos.premiosRuleta.push({
        id: 'rul-' + (Date.now() % 10000),
        titulo: '+20 GraniPoints',
        subtitulo: '¡Suma puntos!',
        tipo: 'PUNTOS',
        puntos: 20,
        color: '#10B981',
        icono: '❄️',
        pesoProbabilidad: 20
    });
    renderizarTablaPremiosRuletaAdmin(AdminState.configJuegos.premiosRuleta);
};

window.quitarSectorRuletaAdmin = function (idx) {
    if (!AdminState.configJuegos || !AdminState.configJuegos.premiosRuleta) return;
    if (AdminState.configJuegos.premiosRuleta.length <= 3) {
        alert('La ruleta debe tener al menos 3 sectores.');
        return;
    }
    AdminState.configJuegos.premiosRuleta.splice(idx, 1);
    renderizarTablaPremiosRuletaAdmin(AdminState.configJuegos.premiosRuleta);
};

window.agregarPremioRaspaAdmin = function () {
    if (!AdminState.configJuegos) AdminState.configJuegos = { premiosRaspa: [] };
    if (!AdminState.configJuegos.premiosRaspa) AdminState.configJuegos.premiosRaspa = [];

    AdminState.configJuegos.premiosRaspa.push({
        id: 'ras-' + (Date.now() % 10000),
        titulo: '+25 GraniPoints',
        subtitulo: '¡Fruta Glacial!',
        tipo: 'PUNTOS',
        puntos: 25,
        icono: '🍉',
        pesoProbabilidad: 20
    });
    renderizarTablaPremiosRaspaAdmin(AdminState.configJuegos.premiosRaspa);
};

window.quitarPremioRaspaAdmin = function (idx) {
    if (!AdminState.configJuegos || !AdminState.configJuegos.premiosRaspa) return;
    if (AdminState.configJuegos.premiosRaspa.length <= 2) {
        alert('Debe haber al menos 2 premios configurados para Raspa y Gana.');
        return;
    }
    AdminState.configJuegos.premiosRaspa.splice(idx, 1);
    renderizarTablaPremiosRaspaAdmin(AdminState.configJuegos.premiosRaspa);
};

// ==========================================================
// PREMIOS DE STOCK RECLAMABLES POR PUNTOS
// ==========================================================
window.renderizarPremiosAdminEnJuegos = function () {
    const tbody = document.getElementById('tabla-admin-premios-stock');
    if (!tbody) return;

    const prods = AdminState.granizados || [];
    if (prods.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--mut);">No hay productos en el catálogo aún.</td></tr>`;
        return;
    }

    tbody.innerHTML = prods.map(g => {
        const esPremio = g.esPremio === true;
        const pts = g.puntosCanje || 100;
        const img = g.imagenUrl || '/img/granifresh-logo.jpg';
        const cat = (g.categoriaSlug || 'General').toUpperCase();
        const stock = g.stockDisponible !== undefined ? g.stockDisponible : 99;

        return `
            <tr id="row-premio-${g.id}" style="${esPremio ? 'background:rgba(255,183,3,0.06);' : ''}">
                <td>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <img src="${escapeHtmlAdmin(img)}" alt="${escapeHtmlAdmin(g.nombre)}" style="width:36px; height:36px; border-radius:8px; object-fit:cover; border:1px solid rgba(255,255,255,0.1);">
                        <div>
                            <strong style="color:#FFF; font-size:0.9rem; display:block;">${escapeHtmlAdmin(g.nombre)}</strong>
                            <small style="color:${g.activo ? '#10B981' : '#EF4444'}; font-size:0.75rem;">${g.activo ? '🟢 Activo en tienda' : '🔴 Inactivo'}</small>
                        </div>
                    </div>
                </td>
                <td><span style="color:#38BDF8; font-size:0.8rem; font-weight:700;">${escapeHtmlAdmin(cat)}</span></td>
                <td><span style="color:#FFF; font-weight:700;">${stock} un.</span></td>
                <td style="text-align:center;">
                    <label style="display:inline-flex; align-items:center; cursor:pointer;">
                        <input type="checkbox" id="chk-premio-inline-${g.id}" ${esPremio ? 'checked' : ''}
                            style="width:20px; height:20px; accent-color:#FFB703;">
                    </label>
                </td>
                <td>
                    <div style="display:flex; align-items:center; gap:6px;">
                        <input type="number" id="pts-premio-inline-${g.id}" value="${pts}" min="10" step="5"
                            style="width:80px; padding:5px 8px; border-radius:8px; background:#0F1F17; border:1px solid rgba(255,183,3,0.4); color:#FFD166; font-weight:800; font-size:0.9rem; text-align:center;">
                        <span style="color:#FFB703; font-weight:700; font-size:0.8rem;">pts</span>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
};

window.actualizarPremioInlineRapido = async function (id) {
    const chk = document.getElementById(`chk-premio-inline-${id}`);
    const inp = document.getElementById(`pts-premio-inline-${id}`);
    if (!chk || !inp) return;

    const esPremio = chk.checked;
    const puntosCanje = parseInt(inp.value, 10) || 100;

    try {
        const res = await fetch(`/api/admin/granizados/${id}/premio`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify({ esPremio: esPremio, puntosCanje: puntosCanje })
        });

        if (res.ok) {
            const data = await res.json();
            const g = (AdminState.granizados || []).find(x => x.id === id);
            if (g) {
                g.esPremio = esPremio;
                g.puntosCanje = puntosCanje;
            }
            const row = document.getElementById(`row-premio-${id}`);
            if (row) {
                row.style.background = esPremio ? 'rgba(255,183,3,0.06)' : '';
            }
            if (window.showToast) {
                window.showToast(esPremio ? `¡Premio activado (${puntosCanje} pts)! 🏆` : 'Premio deshabilitado', 'success');
            }
        } else {
            alert('Error al actualizar el premio');
        }
    } catch (e) {
        console.error('Error al actualizar premio inline:', e);
    }
};

window.guardarConfigJuegosAdmin = async function (e) {
    if (e) e.preventDefault();

    // Extraer sectores de la ruleta desde la tabla
    const filasRuleta = document.querySelectorAll('#tabla-admin-premios-ruleta tr');
    const nuevosSectores = [];
    filasRuleta.forEach((row, i) => {
        const tit = row.querySelector('.inp-rul-titulo').value.trim();
        const sub = row.querySelector('.inp-rul-sub').value.trim();
        const tipo = row.querySelector('.inp-rul-tipo').value;
        const pts = parseInt(row.querySelector('.inp-rul-puntos').value, 10) || 0;
        const col = row.querySelector('.inp-rul-color').value;
        const peso = parseInt(row.querySelector('.inp-rul-peso').value, 10) || 10;
        nuevosSectores.push({
            id: 'rul-' + (i + 1),
            titulo: tit,
            subtitulo: sub,
            tipo: tipo,
            puntos: pts,
            color: col,
            icono: '❄️',
            pesoProbabilidad: peso
        });
    });

    // Extraer premios de raspa desde la tabla
    const filasRaspa = document.querySelectorAll('#tabla-admin-premios-raspa tr');
    const nuevosPremiosRaspa = [];
    filasRaspa.forEach((row, i) => {
        const tit = row.querySelector('.inp-ras-titulo').value.trim();
        const sub = row.querySelector('.inp-ras-sub').value.trim();
        const ico = row.querySelector('.inp-ras-icono').value.trim() || '🍓';
        const pts = parseInt(row.querySelector('.inp-ras-puntos').value, 10) || 0;
        const peso = parseInt(row.querySelector('.inp-ras-peso').value, 10) || 10;
        nuevosPremiosRaspa.push({
            id: 'ras-' + (i + 1),
            titulo: tit,
            subtitulo: sub,
            tipo: pts > 0 ? 'PUNTOS' : 'VACIO',
            puntos: pts,
            color: '#10B981',
            icono: ico,
            pesoProbabilidad: peso
        });
    });

    const payload = {
        ruletaActiva: document.getElementById('cfg-ruleta-activa')?.checked ?? true,
        raspaActivo: document.getElementById('cfg-raspa-activo')?.checked ?? true,
        acumularPuntosPorCompra: document.getElementById('cfg-puntos-por-compra')?.checked ?? true,
        otorgarGirosPorCompra: document.getElementById('cfg-giros-por-compra')?.checked ?? true,
        modoPuntosCompra: document.getElementById('cfg-modo-puntos-compra')?.value || 'POR_VALOR',
        pesosPorPuntoAcumulado: parseInt(document.getElementById('cfg-pesos-por-punto')?.value, 10) || 1000,
        puntosFijosPorCompra: parseInt(document.getElementById('cfg-puntos-fijos-compra')?.value, 10) || 15,
        canjePuntosHabilitado: document.getElementById('cfg-canje-descuento-habilitado')?.checked ?? true,
        valorPesosPorPunto: parseFloat(document.getElementById('cfg-valor-peso-punto')?.value) || 20,
        puntosMinimosCanje: parseInt(document.getElementById('cfg-puntos-minimos-canje')?.value, 10) || 50,
        maximoPorcentajeDescuentoPedido: parseInt(document.getElementById('cfg-max-porcentaje-descuento')?.value, 10) || 50,
        canjePorGranizadoHabilitado: document.getElementById('cfg-canje-granizado-habilitado')?.checked ?? false,
        puntosParaGranizadoGratis: parseInt(document.getElementById('cfg-puntos-para-granizado')?.value, 10) || 120,
        puntosBienvenidaRegistro: !isNaN(parseInt(document.getElementById('cfg-puntos-bienvenida')?.value, 10)) ? parseInt(document.getElementById('cfg-puntos-bienvenida')?.value, 10) : 20,
        intentosGratisRuletaDiarios: parseInt(document.getElementById('cfg-intentos-gratis-diarios')?.value, 10) || 1,
        intentosGratisRaspaDiarios: parseInt(document.getElementById('cfg-intentos-gratis-raspa')?.value, 10) || 1,
        diasIntervaloIntentos: parseInt(document.getElementById('cfg-dias-intervalo-intentos')?.value, 10) || 1,
        premiosRuleta: nuevosSectores,
        premiosRaspa: nuevosPremiosRaspa
    };

    try {
        const res = await fetch('/api/admin/juegos/config', {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            alert('Error al guardar configuración de juegos.');
            return;
        }

        const guardado = await res.json();
        AdminState.configJuegos = guardado;

        // Guardar cambios en premios de stock de productos
        const prodsStock = AdminState.granizados || [];
        const promesasPremios = [];
        for (const g of prodsStock) {
            const chk = document.getElementById(`chk-premio-inline-${g.id}`);
            const inpPts = document.getElementById(`pts-premio-inline-${g.id}`);
            if (chk && inpPts) {
                const esPremio = chk.checked;
                const puntosCanje = parseInt(inpPts.value, 10) || 100;
                if (g.esPremio !== esPremio || g.puntosCanje !== puntosCanje) {
                    g.esPremio = esPremio;
                    g.puntosCanje = puntosCanje;
                    promesasPremios.push(
                        fetch(`/api/admin/granizados/${g.id}/premio`, {
                            method: 'PATCH',
                            headers: getAuthHeaders(),
                            body: JSON.stringify({ esPremio, puntosCanje })
                        })
                    );
                }
            }
        }
        if (promesasPremios.length > 0) {
            await Promise.all(promesasPremios);
            renderizarPremiosAdminEnJuegos();
        }

        if (window.showToast) window.showToast('¡Configuración y Premios guardados exitosamente! 🎮', 'success');

    } catch (err) {
        console.error('Error al guardar config juegos:', err);
        alert('Error al comunicarse con el servidor.');
    }
};

function escapeHtmlAdmin(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// ==========================================================
// 9. GESTIÓN DE SERVICIOS & EVENTOS (CATERING Y MÁQUINAS)
// ==========================================================
async function cargarServiciosAdmin() {
    try {
        let servicios = [];
        let solicitudes = [];
        try {
            const [resServicios, resSolicitudes] = await Promise.all([
                fetch('/api/admin/servicios', { headers: getAuthHeaders() }),
                fetch('/api/admin/servicios/solicitudes', { headers: getAuthHeaders() })
            ]);
            if (resServicios.ok) servicios = await resServicios.json();
            if (resSolicitudes.ok) solicitudes = await resSolicitudes.json();
        } catch (e) {}

        // Fallback al endpoint público para garantizar que la vista previa y catálogo siempre tengan la data real
        if (!servicios || servicios.length === 0) {
            try {
                const resPublic = await fetch('/api/public/servicios?_t=' + Date.now());
                if (resPublic.ok) servicios = await resPublic.json();
            } catch (e) {}
        }

        AdminState.servicios = servicios || [];
        AdminState.solicitudesServicios = solicitudes || [];
        renderizarTablaServiciosAdmin();
        renderizarTablaSolicitudesServicios();

        // Auto-cargar en el formulario y en la vista previa el servicio real existente
        const currentFormId = document.getElementById('servicio-form-id')?.value;
        if ((!currentFormId || (AdminState.servicios && AdminState.servicios.some(s => s.id === currentFormId))) && AdminState.servicios && AdminState.servicios.length > 0) {
            editarServicioAdmin(currentFormId || AdminState.servicios[0].id);
        } else {
            actualizarPreviewServicioAdmin();
        }

        actualizarBadgesNavegacion();
    } catch (err) {
        console.error('Error al cargar servicios admin:', err);
    }
}

function renderizarTablaServiciosAdmin() {
    const tbody = document.getElementById('tabla-servicios-admin-body');
    const badgeCount = document.getElementById('badge-servicios-activos-count');
    if (!tbody) return;

    const servicios = AdminState.servicios || [];
    if (badgeCount) badgeCount.textContent = `${servicios.length} Servicio${servicios.length === 1 ? '' : 's'}`;

    if (servicios.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center; padding:44px 20px; color:var(--mut);">
                    <div style="font-size:2.2rem; margin-bottom:8px;">🍧✨</div>
                    <div style="font-weight:700; color:#E5E7EB; font-size:1rem; margin-bottom:4px;">No hay servicios registrados aún</div>
                    <small style="color:var(--mut);">Configura y publica tu primer servicio arriba para comenzar a recibir solicitudes.</small>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = servicios.map((s, idx) => {
        const feats = Array.isArray(s.caracteristicas) ? s.caracteristicas : [];
        const featsPreview = feats.slice(0, 3).map(f => `• ${escapeHtmlAdmin(f)}`).join('<br>');
        const extraFeats = feats.length > 3 ? `<br><small style="color:var(--mut);">+ ${feats.length - 3} más...</small>` : '';
        const img = s.imagenUrl || '/img/granifresh-logo.jpg';
        const aj = s.ajusteImagen || {};
        const imgStyle = `object-fit:${aj.fit || 'cover'}; object-position:${aj.posX ?? 50}% ${aj.posY ?? 50}%; transform:scale(${aj.zoom || 1});`;
        const activoChecked = s.activo ? 'checked' : '';
        const activoLabel = s.activo ? '<span class="badge-status-pill" style="background:rgba(52,211,153,0.18); border:1px solid rgba(52,211,153,0.35); color:#34D399; margin-left:6px; font-weight:800; padding:2px 8px; border-radius:99px; font-size:0.75rem;">Activo</span>' : '<span class="badge-status-pill" style="background:rgba(239,68,68,0.18); border:1px solid rgba(239,68,68,0.35); color:#EF4444; margin-left:6px; font-weight:800; padding:2px 8px; border-radius:99px; font-size:0.75rem;">Pausado</span>';
        const bgRow = idx % 2 === 0 ? 'background: rgba(255,255,255,0.015);' : 'background: transparent;';

        return `
            <tr style="${bgRow} border-bottom: 1px solid rgba(255,255,255,0.06); transition: background 0.15s ease;">
                <td style="padding:14px 16px;">
                    <div style="width:52px; height:52px; border-radius:12px; overflow:hidden; border:1px solid rgba(255,255,255,0.12); display:grid; place-items:center; background:#0B130E;">
                        <img src="${img}" alt="${escapeHtmlAdmin(s.nombre)}" style="width:100%; height:100%; ${imgStyle}" onerror="this.src='/img/granifresh-logo.jpg'">
                    </div>
                </td>
                <td style="padding:14px 16px;">
                    <strong style="color:#FFF; display:block; font-size:0.95rem; font-weight:800;">${escapeHtmlAdmin(s.nombre)}</strong>
                    <span style="color:#00FF87; font-weight:800; font-size:0.9rem;">$ ${escapeHtmlAdmin(s.precioTexto || 'Cotización')}</span>
                </td>
                <td style="padding:14px 16px; font-size:0.82rem; color:#D1FAE5; max-width:280px; line-height:1.5;">
                    ${featsPreview}${extraFeats}
                </td>
                <td style="padding:14px 16px; text-align:center; font-weight:800; color:#FFB703;">
                    ${s.orden || 1}
                </td>
                <td style="padding:14px 16px; text-align:center;">
                    <label style="display:inline-flex; align-items:center; cursor:pointer;" title="Pausar o activar en tienda">
                        <input type="checkbox" ${activoChecked} onchange="toggleActivoServicio('${s.id}')" style="accent-color:#10B981; width:18px; height:18px; cursor:pointer;">
                        ${activoLabel}
                    </label>
                </td>
                <td style="padding:14px 16px; text-align:center; white-space:nowrap;">
                    <button type="button" class="btn-action-small" onclick="editarServicioAdmin('${s.id}')" style="margin-right:6px; padding:6px 12px; font-weight:700; border-radius:8px; cursor:pointer;" title="Editar servicio">
                        ✏️ Editar
                    </button>
                    <button type="button" class="btn-action-small" onclick="eliminarServicioAdmin('${s.id}')" style="background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.4); color:#EF4444; padding:6px 10px; border-radius:8px; cursor:pointer;" title="Eliminar servicio">
                        🗑️
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

window.actualizarPreviewServicioAdmin = function() {
    const nombre = document.getElementById('servicio-form-nombre')?.value?.trim() || 'alquiler de maquinas';
    const precioTexto = document.getElementById('servicio-form-precio-texto')?.value?.trim() || '110.000';
    let imgUrl = document.getElementById('servicio-form-img')?.value?.trim() || '';
    if (!imgUrl && AdminState.servicios && AdminState.servicios.length > 0 && AdminState.servicios[0].imagenUrl) {
        imgUrl = AdminState.servicios[0].imagenUrl;
        const imgInput = document.getElementById('servicio-form-img');
        if (imgInput && !imgInput.value) imgInput.value = imgUrl;
    }
    const fit = document.getElementById('slider-serv-fit')?.value || 'cover';
    const zoom = parseFloat(document.getElementById('slider-serv-zoom')?.value || '1.0');
    const posX = parseInt(document.getElementById('slider-serv-posx')?.value || '50', 10);
    const posY = parseInt(document.getElementById('slider-serv-posy')?.value || '50', 10);
    const caracteristicasRaw = document.getElementById('servicio-form-caracteristicas')?.value || '';

    // Update label text values
    const elZoomVal = document.getElementById('val-serv-zoom');
    if (elZoomVal) elZoomVal.textContent = zoom.toFixed(2) + 'x';
    const elPosXVal = document.getElementById('val-serv-posx');
    if (elPosXVal) elPosXVal.textContent = posX + '%';
    const elPosYVal = document.getElementById('val-serv-posy');
    if (elPosYVal) elPosYVal.textContent = posY + '%';

    // Update preview card elements
    const prevTitle = document.getElementById('admin-preview-serv-title');
    if (prevTitle) prevTitle.textContent = nombre;

    const prevPrice = document.getElementById('admin-preview-serv-price');
    if (prevPrice) {
        prevPrice.textContent = precioTexto;
        prevPrice.style.display = precioTexto ? 'block' : 'none';
    }

    const prevImg = document.getElementById('admin-preview-serv-img');
    if (prevImg) {
        prevImg.src = (imgUrl && imgUrl.trim() !== '') ? imgUrl : '/img/granifresh-logo.jpg';
        prevImg.style.objectFit = fit;
        prevImg.style.objectPosition = `${posX}% ${posY}%`;
        prevImg.style.transform = `scale(${zoom}) translateZ(0)`;
        prevImg.style.transformOrigin = 'center center';
    }

    const prevFeatures = document.getElementById('admin-preview-serv-features');
    if (prevFeatures) {
        const feats = caracteristicasRaw.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        if (feats.length > 0) {
            prevFeatures.innerHTML = feats.map(f => `<li class="servicio-feature-item"><span class="feat-icon">✓</span> <span>${escapeHtmlAdmin(f)}</span></li>`).join('');
        } else {
            prevFeatures.innerHTML = `
                <li class="servicio-feature-item"><span class="feat-icon">✓</span> <span>sabores totalmente unicos</span></li>
                <li class="servicio-feature-item"><span class="feat-icon">✓</span> <span>personal calificado</span></li>
                <li class="servicio-feature-item"><span class="feat-icon">✓</span> <span>tus eventos seran la sensacion</span></li>
            `;
        }
    }
};

window.setEncuadreServicioPreset = function(preset) {
    const selFit = document.getElementById('slider-serv-fit');
    const rngZoom = document.getElementById('slider-serv-zoom');
    const rngPosX = document.getElementById('slider-serv-posx');
    const rngPosY = document.getElementById('slider-serv-posy');

    if (preset === 'cover') {
        if (selFit) selFit.value = 'cover';
        if (rngZoom) rngZoom.value = '1.0';
        if (rngPosX) rngPosX.value = '50';
        if (rngPosY) rngPosY.value = '50';
    } else if (preset === 'completo') {
        if (selFit) selFit.value = 'contain';
        if (rngZoom) rngZoom.value = '0.95';
        if (rngPosX) rngPosX.value = '50';
        if (rngPosY) rngPosY.value = '50';
    } else if (preset === 'reset') {
        if (selFit) selFit.value = 'cover';
        if (rngZoom) rngZoom.value = '1.0';
        if (rngPosX) rngPosX.value = '50';
        if (rngPosY) rngPosY.value = '50';
    }

    actualizarPreviewServicioAdmin();
};

window.guardarServicioAdmin = async function(e) {
    if (e && e.preventDefault) e.preventDefault();

    const id = document.getElementById('servicio-form-id')?.value?.trim();
    const nombre = document.getElementById('servicio-form-nombre')?.value?.trim();
    const precioTexto = document.getElementById('servicio-form-precio-texto')?.value?.trim();
    const orden = parseInt(document.getElementById('servicio-form-orden')?.value, 10) || 1;
    const imagenUrl = document.getElementById('servicio-form-img')?.value?.trim();
    const activo = document.getElementById('servicio-form-activo')?.checked ?? true;
    const caracteristicasRaw = document.getElementById('servicio-form-caracteristicas')?.value || '';

    if (!nombre || !precioTexto || !imagenUrl) {
        alert('Por favor completa todos los campos requeridos (*).');
        return;
    }

    const caracteristicas = caracteristicasRaw
        .split('\n')
        .map(l => l.trim())
        .filter(l => l.length > 0);

    const ajusteImagen = {
        fit: document.getElementById('slider-serv-fit')?.value || 'cover',
        zoom: parseFloat(document.getElementById('slider-serv-zoom')?.value || '1.0'),
        posX: parseInt(document.getElementById('slider-serv-posx')?.value || '50', 10),
        posY: parseInt(document.getElementById('slider-serv-posy')?.value || '50', 10)
    };

    const payload = {
        id: id || null,
        nombre: nombre,
        precioTexto: precioTexto,
        precioReferencia: 0,
        orden: orden,
        imagenUrl: imagenUrl,
        activo: activo,
        caracteristicas: caracteristicas,
        ajusteImagen: ajusteImagen
    };

    const submitBtn = document.getElementById('btn-submit-servicio');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Guardando...';
    }

    try {
        const res = await fetch('/api/admin/servicios', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            alert(errData.error || 'Error al guardar el servicio');
            return;
        }

        if (window.showToast) {
            window.showToast(id ? '¡Servicio actualizado correctamente!' : '¡Nuevo servicio publicado con éxito! 🎉', 'success');
        }

        limpiarFormularioServicioAdmin();
        await cargarServiciosAdmin();

    } catch (err) {
        console.error('Error al guardar servicio:', err);
        alert('Error al conectar con el servidor.');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '💾 Guardar Servicio';
        }
    }
};

window.limpiarFormularioServicioAdmin = function() {
    const form = document.getElementById('form-admin-servicio');
    if (form) form.reset();
    const idEl = document.getElementById('servicio-form-id');
    if (idEl) idEl.value = '';
    const titleEl = document.getElementById('servicio-form-title');
    if (titleEl) titleEl.innerHTML = '<span>✨</span> Crear Nuevo Servicio o Paquete';
    const cancelBtn = document.getElementById('btn-cancelar-edicion-servicio');
    if (cancelBtn) cancelBtn.style.display = 'none';
    const submitBtn = document.getElementById('btn-submit-servicio');
    if (submitBtn) submitBtn.innerHTML = '💾 Guardar Servicio';
    const actCheck = document.getElementById('servicio-form-activo');
    if (actCheck) actCheck.checked = true;
    setEncuadreServicioPreset('reset');
    actualizarPreviewServicioAdmin();
};

window.editarServicioAdmin = function(id) {
    const s = (AdminState.servicios || []).find(x => x.id === id);
    if (!s) return;

    const idEl = document.getElementById('servicio-form-id');
    if (idEl) idEl.value = s.id;
    const nomEl = document.getElementById('servicio-form-nombre');
    if (nomEl) nomEl.value = s.nombre || '';
    const pTxtEl = document.getElementById('servicio-form-precio-texto');
    if (pTxtEl) pTxtEl.value = s.precioTexto || '';
    const ordEl = document.getElementById('servicio-form-orden');
    if (ordEl) ordEl.value = s.orden || 1;
    const imgEl = document.getElementById('servicio-form-img');
    if (imgEl) imgEl.value = s.imagenUrl || '';
    const actEl = document.getElementById('servicio-form-activo');
    if (actEl) actEl.checked = s.activo !== false;
    const featsEl = document.getElementById('servicio-form-caracteristicas');
    if (featsEl) featsEl.value = (s.caracteristicas || []).join('\n');

    const aj = s.ajusteImagen || {};
    const selFit = document.getElementById('slider-serv-fit');
    if (selFit) selFit.value = aj.fit || 'cover';
    const rngZoom = document.getElementById('slider-serv-zoom');
    if (rngZoom) rngZoom.value = (aj.zoom !== undefined && aj.zoom !== null) ? aj.zoom : 1.0;
    const rngPosX = document.getElementById('slider-serv-posx');
    if (rngPosX) rngPosX.value = (aj.posX !== undefined && aj.posX !== null) ? aj.posX : 50;
    const rngPosY = document.getElementById('slider-serv-posy');
    if (rngPosY) rngPosY.value = (aj.posY !== undefined && aj.posY !== null) ? aj.posY : 50;

    actualizarPreviewServicioAdmin();

    const titleEl = document.getElementById('servicio-form-title');
    if (titleEl) titleEl.innerHTML = '<span>✏️</span> Editando: ' + escapeHtmlAdmin(s.nombre);
    const cancelBtn = document.getElementById('btn-cancelar-edicion-servicio');
    if (cancelBtn) cancelBtn.style.display = 'inline-block';
    const submitBtn = document.getElementById('btn-submit-servicio');
    if (submitBtn) submitBtn.innerHTML = '💾 Actualizar Servicio';

    const card = document.querySelector('#tab-content-servicios .admin-cat-manager-card');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

window.toggleActivoServicio = async function(id) {
    try {
        const serv = (AdminState.servicios || []).find(s => s.id === id);
        const estadoPrevio = serv ? serv.activo : true;
        const nuevoEstado = !estadoPrevio;
        if (serv) serv.activo = nuevoEstado;
        renderizarTablaServiciosAdmin();

        if (typeof window.sincronizarServiciosDesdeAdmin === 'function') {
            window.sincronizarServiciosDesdeAdmin(AdminState.servicios);
        }

        const res = await fetch(`/api/admin/servicios/${id}/toggle-activo`, {
            method: 'PATCH',
            headers: getAuthHeaders()
        });
        if (res.ok) {
            const data = await res.json();
            if (serv) serv.activo = data.activo;
            renderizarTablaServiciosAdmin();
            if (typeof window.sincronizarServiciosDesdeAdmin === 'function') {
                window.sincronizarServiciosDesdeAdmin(AdminState.servicios);
            }
            if (window.showToast) {
                window.showToast(data.activo ? 'Servicio activado en la tienda' : 'Servicio pausado de la tienda', 'info');
            }
        } else {
            if (serv) serv.activo = estadoPrevio;
            renderizarTablaServiciosAdmin();
            if (typeof window.sincronizarServiciosDesdeAdmin === 'function') {
                window.sincronizarServiciosDesdeAdmin(AdminState.servicios);
            }
        }
    } catch (e) {
        console.error('Error al cambiar estado activo de servicio:', e);
    }
};

window.eliminarServicioAdmin = async function(id) {
    if (!confirm('¿Estás seguro de que deseas eliminar este servicio? Los clientes ya no podrán cotizarlo.')) return;

    try {
        const res = await fetch(`/api/admin/servicios/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (res.ok) {
            if (window.showToast) window.showToast('Servicio eliminado exitosamente', 'success');
            await cargarServiciosAdmin();
        }
    } catch (e) {
        console.error('Error al eliminar servicio:', e);
    }
};

window.subirImagenServicioAdmin = async function(input) {
    if (input && input.files && input.files[0]) {
        const file = input.files[0];
        if (window.showToast) window.showToast('☁️ Subiendo foto a Cloudinary...', 'info');
        try {
            const url = await window.subirArchivoACloudinary(file, 'servicios');
            const inputUrl = document.getElementById('servicio-form-img');
            if (inputUrl) {
                inputUrl.value = url;
                actualizarPreviewServicioAdmin();
            }
            if (window.showToast) window.showToast('✅ ¡Foto subida a Cloudinary con éxito!', 'success');
        } catch (err) {
            console.warn('Fallo subida Cloudinary, usando vista local:', err);
            if (window.showToast) window.showToast(err.message, 'warning');
            const reader = new FileReader();
            reader.onload = function(evt) {
                const inputUrl = document.getElementById('servicio-form-img');
                if (inputUrl) {
                    inputUrl.value = evt.target.result;
                    actualizarPreviewServicioAdmin();
                }
            };
            reader.readAsDataURL(file);
        }
    }
};

window.cargarSolicitudesServiciosAdmin = async function() {
    try {
        const res = await fetch('/api/admin/servicios/solicitudes', { headers: getAuthHeaders() });
        if (res.ok) {
            AdminState.solicitudesServicios = await res.json();
            renderizarTablaSolicitudesServicios();
            actualizarBadgesNavegacion();
        }
    } catch (err) {
        console.error('Error al cargar solicitudes de servicio:', err);
    }
};

function renderizarTablaSolicitudesServicios() {
    const tbody = document.getElementById('tabla-solicitudes-servicios-body');
    if (!tbody) return;

    const sols = AdminState.solicitudesServicios || [];
    if (sols.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding:44px 20px; color:var(--mut);">
                    <div style="font-size:2.2rem; margin-bottom:8px;">📋✨</div>
                    <div style="font-weight:700; color:#E5E7EB; font-size:1rem; margin-bottom:4px;">No se han recibido solicitudes de cotización aún</div>
                    <small style="color:var(--mut);">Cuando los clientes coticen un servicio o evento desde la tienda online, sus solicitudes aparecerán aquí organizadas.</small>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = sols.map((sol, idx) => {
        let fStr = 'Reciente';
        if (sol.fechaCreacion) {
            const d = new Date(sol.fechaCreacion);
            fStr = d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
        }

        // WhatsApp direct link to client
        let telLimpio = String(sol.clienteTelefono || '').replace(/\D/g, '');
        if (!telLimpio.startsWith('57') && telLimpio.length === 10) telLimpio = '57' + telLimpio;
        const msgResp = `¡Hola ${sol.clienteNombre}! 🍧 Te saludamos desde Granifresh. Vemos que solicitaste cotización para *${sol.servicioNombre || 'Servicio Granifresh'}* el día *${sol.fechaEvento}* en *${sol.lugarEvento}*. Cuéntanos más detalles para coordinar tu servicio.`;
        const waLink = `https://wa.me/${telLimpio}?text=${encodeURIComponent(msgResp)}`;

        const stColors = {
            'PENDIENTE': { bg: 'rgba(255, 183, 3, 0.2)', text: '#FFB703', border: 'rgba(255, 183, 3, 0.4)' },
            'CONTACTADO': { bg: 'rgba(0, 240, 255, 0.15)', text: '#00F0FF', border: 'rgba(0, 240, 255, 0.35)' },
            'CONFIRMADO': { bg: 'rgba(52, 211, 153, 0.2)', text: '#34D399', border: 'rgba(52, 211, 153, 0.4)' },
            'CANCELADO': { bg: 'rgba(239, 68, 68, 0.18)', text: '#EF4444', border: 'rgba(239, 68, 68, 0.4)' }
        };
        const curSt = sol.estado || 'PENDIENTE';
        const stStyle = stColors[curSt] || stColors['PENDIENTE'];
        const bgRow = idx % 2 === 0 ? 'background: rgba(255,255,255,0.015);' : 'background: transparent;';

        return `
            <tr style="${bgRow} border-bottom: 1px solid rgba(255,255,255,0.06); transition: background 0.15s ease;">
                <td style="padding:14px 16px; font-size:0.82rem; color:#D1D5DB; font-weight:700; white-space:nowrap;">
                    <span style="color:#9CA3AF;">🕒</span> ${fStr}
                </td>
                <td style="padding:14px 16px;">
                    <strong style="color:#FFB703; font-size:0.92rem; font-weight:800;">${escapeHtmlAdmin(sol.servicioNombre || 'Servicio Especial')}</strong>
                </td>
                <td style="padding:14px 16px;">
                    <div style="font-weight:700; color:#FFF;">${escapeHtmlAdmin(sol.clienteNombre || 'Cliente')}</div>
                    <a href="${waLink}" target="_blank" style="color:#25D366; font-size:0.82rem; font-weight:700; text-decoration:none; display:inline-flex; align-items:center; gap:4px; margin-top:2px;" title="Abrir chat de WhatsApp con el cliente">
                        📱 ${escapeHtmlAdmin(sol.clienteTelefono || '')}
                    </a>
                </td>
                <td style="padding:14px 16px;">
                    <div style="font-size:0.85rem; color:#34D399; font-weight:700;">📅 ${escapeHtmlAdmin(sol.fechaEvento || 'Fecha a convenir')}</div>
                    <div style="font-size:0.8rem; color:#9CA3AF; margin-top:2px;">📍 ${escapeHtmlAdmin(sol.lugarEvento || 'Lugar por definir')}</div>
                </td>
                <td style="padding:14px 16px; font-size:0.82rem; color:#E5E7EB; max-width:240px; line-height:1.4;">
                    ${escapeHtmlAdmin(sol.descripcion || 'Sin comentarios adicionales')}
                </td>
                <td style="padding:14px 16px; text-align:center;">
                    <select class="form-control" onchange="cambiarEstadoSolicitudServicio('${sol.id}', this.value)" style="padding:4px 8px; font-size:0.78rem; font-weight:800; border-radius:8px; background:${stStyle.bg}; color:${stStyle.text}; border:1px solid ${stStyle.border}; cursor:pointer;">
                        <option value="PENDIENTE" ${curSt === 'PENDIENTE' ? 'selected' : ''}>⏳ PENDIENTE</option>
                        <option value="CONTACTADO" ${curSt === 'CONTACTADO' ? 'selected' : ''}>💬 CONTACTADO</option>
                        <option value="CONFIRMADO" ${curSt === 'CONFIRMADO' ? 'selected' : ''}>✅ CONFIRMADO</option>
                        <option value="CANCELADO" ${curSt === 'CANCELADO' ? 'selected' : ''}>❌ CANCELADO</option>
                    </select>
                </td>
                <td style="padding:14px 16px; text-align:center; white-space:nowrap;">
                    <a href="${waLink}" target="_blank" class="btn-action-small" style="background:rgba(37,211,102,0.14); border:1px solid rgba(37,211,102,0.4); color:#25D366; padding:6px 12px; border-radius:8px; margin-right:4px; text-decoration:none; display:inline-flex; align-items:center; gap:4px; font-weight:700;" title="Contactar por WhatsApp">
                        📱 Contactar
                    </a>
                    <button type="button" class="btn-action-small" onclick="eliminarSolicitudServicio('${sol.id}')" style="background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.4); color:#EF4444; padding:6px 10px; border-radius:8px;" title="Eliminar registro">
                        🗑️
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

window.cambiarEstadoSolicitudServicio = async function(id, nuevoEstado) {
    const sol = (AdminState.solicitudesServicios || []).find(x => x.id === id);
    const estadoAnt = sol ? sol.estado : null;
    if (sol) {
        sol.estado = nuevoEstado;
        renderizarTablaSolicitudesServicios();
        actualizarBadgesNavegacion();
    }
    if (window.showToast) window.showToast(`Estado actualizado a ${nuevoEstado}`, 'info');

    try {
        const res = await fetch(`/api/admin/servicios/solicitudes/${id}/estado`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify({ estado: nuevoEstado })
        });
        if (!res.ok) throw new Error('Error en el servidor al actualizar estado');
    } catch (e) {
        console.error('Error al cambiar estado de solicitud:', e);
        if (sol && estadoAnt) {
            sol.estado = estadoAnt;
            renderizarTablaSolicitudesServicios();
            actualizarBadgesNavegacion();
        }
        if (window.showToast) window.showToast('No se pudo actualizar el estado', 'error');
    }
};

window.eliminarSolicitudServicio = async function(id) {
    if (!confirm('¿Deseas eliminar este registro de cotización?')) return;

    const idx = (AdminState.solicitudesServicios || []).findIndex(x => x.id === id);
    let removed = null;
    if (idx !== -1) {
        removed = AdminState.solicitudesServicios.splice(idx, 1)[0];
        renderizarTablaSolicitudesServicios();
        actualizarBadgesNavegacion();
    }
    if (window.showToast) window.showToast('Solicitud eliminada 🗑️', 'info');

    try {
        const res = await fetch(`/api/admin/servicios/solicitudes/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error('Error al eliminar en servidor');
    } catch (e) {
        console.error('Error al eliminar solicitud:', e);
        if (removed) {
            AdminState.solicitudesServicios.splice(idx, 0, removed);
            renderizarTablaSolicitudesServicios();
            actualizarBadgesNavegacion();
        }
        alert('No se pudo eliminar la solicitud en el servidor');
    }
};

window.cargarServiciosAdmin = cargarServiciosAdmin;

// ==========================================================
// 8. MÓDULO PUNTO DE VENTA (POS) - VENTAS LOCAL MOSTRADOR
// ==========================================================
async function cargarPosAdmin() {
    try {
        const [resG, resP, resCats, resC] = await Promise.all([
            fetch('/api/admin/granizados', { headers: getAuthHeaders() }),
            fetch('/api/admin/pedidos', { headers: getAuthHeaders() }),
            fetch('/api/admin/categorias', { headers: getAuthHeaders() }).catch(() => null),
            fetch('/api/admin/clientes', { headers: getAuthHeaders() }).catch(() => null)
        ]);
        if (resG && resG.ok) AdminState.granizados = await resG.json();
        if (resP && resP.ok) AdminState.pedidos = await resP.json();
        if (resCats && resCats.ok) AdminState.categorias = await resCats.json();
        if (resC && resC.ok) AdminState.clientes = await resC.json();
    } catch (e) {
        console.error('Error al precargar datos POS:', e);
    }

    renderizarCategoriasPos();
    renderizarCatalogoPos();
    renderizarTicketPos();
    renderizarHistorialVentasPos();
}

function renderizarCategoriasPos() {
    const track = document.getElementById('pos-categories-pills');
    if (!track) return;

    // Mapa de slug/id/nombre normalizado -> nombre legible a mostrar
    const catsMap = new Map();

    (AdminState.categorias || []).forEach(c => {
        if (c && (c.slug || c.nombre)) {
            const key = (c.slug || c.nombre).trim().toLowerCase();
            const label = (c.nombre || c.slug).trim();
            catsMap.set(key, label);
        }
    });

    (AdminState.granizados || []).forEach(g => {
        const catVal = g.categoriaSlug || g.categoria;
        if (catVal && typeof catVal === 'string') {
            const key = catVal.trim().toLowerCase();
            if (!catsMap.has(key)) {
                catsMap.set(key, catVal.trim());
            }
        }
    });

    const activeCat = (AdminState.posFiltroCat || 'TODOS').trim().toLowerCase();
    let html = `<button type="button" class="pos-cat-pill ${activeCat === 'todos' ? 'active' : ''}" data-cat="TODOS" onclick="filtrarCategoriaPos('TODOS')">🌟 Todos</button>`;

    catsMap.forEach((label, key) => {
        const isActive = activeCat === key;
        html += `<button type="button" class="pos-cat-pill ${isActive ? 'active' : ''}" data-cat="${key}" onclick="filtrarCategoriaPos('${key.replace(/'/g, "\\'")}')">${label}</button>`;
    });

    track.innerHTML = html;
}

function filtrarCategoriaPos(cat) {
    AdminState.posFiltroCat = cat;
    const catLow = (cat || 'TODOS').trim().toLowerCase();
    document.querySelectorAll('.pos-cat-pill').forEach(btn => {
        const bCat = (btn.getAttribute('data-cat') || '').trim().toLowerCase();
        btn.classList.toggle('active', bCat === catLow);
    });
    renderizarCatalogoPos();
}

function filtrarCatalogoPos() {
    const input = document.getElementById('pos-search-input');
    AdminState.posFiltroBusqueda = input ? input.value.trim().toLowerCase() : '';
    renderizarCatalogoPos();
}

function renderizarCatalogoPos() {
    const container = document.getElementById('pos-products-container');
    if (!container) return;

    const filtroCat = (AdminState.posFiltroCat || 'TODOS').trim().toLowerCase();

    let items = (AdminState.granizados || []).filter(g => {
        // Solo granizados activos
        if (g.disponible === false || g.pausado === true || g.activo === false) return false;
        
        // Filtro categoría inteligente
        if (filtroCat !== 'todos') {
            const gCat = (g.categoriaSlug || g.categoria || '').trim().toLowerCase();
            const gNom = (g.nombre || '').trim().toLowerCase();
            const gTipo = (g.tipo || '').trim().toLowerCase();
            const catObj = (AdminState.categorias || []).find(c => 
                (c.slug && c.slug.toLowerCase() === gCat) || 
                (c.nombre && c.nombre.toLowerCase() === gCat)
            );
            const catSlug = catObj && catObj.slug ? catObj.slug.toLowerCase() : gCat;
            const catNombre = catObj && catObj.nombre ? catObj.nombre.toLowerCase() : gCat;

            let coincide = (gCat === filtroCat || catSlug === filtroCat || catNombre === filtroCat);

            if (!coincide) {
                if (filtroCat.includes('graniza')) {
                    // Si el filtro seleccionado es "granizados", incluir todos los sabores de granizados
                    coincide = !gNom.includes('empaque') && !gCat.includes('empaque') && !gTipo.includes('empaque') &&
                               (gNom.includes('granizado') || gNom.includes('maracumango') || gTipo.includes('granizado') ||
                                gCat.includes('graniza') || ['tropical','berries','citrus','sin-alcohol','con-alcohol',''].includes(gCat) || !g.categoriaSlug);
                } else if (filtroCat.includes('empaq')) {
                    // Si el filtro seleccionado es "empaque", incluir productos relacionados a empaque
                    coincide = gNom.includes('empaque') || gCat.includes('empaque') || gTipo.includes('empaque') || (g.descripcion || '').toLowerCase().includes('empaque');
                } else {
                    // Coincidencia con nombre o descripción
                    coincide = gNom.includes(filtroCat) || gCat.includes(filtroCat) || catNombre.includes(filtroCat) || (g.descripcion || '').toLowerCase().includes(filtroCat);
                }
            }

            if (!coincide) return false;
        }

        // Filtro búsqueda
        if (AdminState.posFiltroBusqueda) {
            const nom = (g.nombre || '').toLowerCase();
            const desc = (g.descripcion || '').toLowerCase();
            if (!nom.includes(AdminState.posFiltroBusqueda) && !desc.includes(AdminState.posFiltroBusqueda)) {
                return false;
            }
        }
        return true;
    });

    if (items.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px 16px; color: var(--mut); background: rgba(255,255,255,0.02); border-radius: 14px; border: 1px dashed rgba(255,255,255,0.08);">
                <div style="font-size: 2.2rem; margin-bottom: 8px;">🥤❄️</div>
                <h4 style="color: #FFF; margin: 0 0 4px;">No se encontraron granizados</h4>
                <p style="margin: 0; font-size: 0.85rem;">Prueba con otra búsqueda o cambia de categoría.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = items.map(g => {
        const stock = (g.stockDisponible !== undefined && g.stockDisponible !== null) ? g.stockDisponible : 25;
        const stockClass = stock <= 3 ? 'low' : 'ok';
        const stockTxt = stock <= 0 ? 'Agotado' : `${stock} disp.`;
        const imgUrl = (g.imagenUrl && g.imagenUrl.trim()) ? g.imagenUrl : '/img/granifresh-logo.jpg';

        // Precios por tamaño
        const p12 = (g.preciosPorTamano && g.preciosPorTamano['12oz']) ? g.preciosPorTamano['12oz'] : (g.precioBase || 13000);
        const p16 = (g.preciosPorTamano && g.preciosPorTamano['16oz']) ? g.preciosPorTamano['16oz'] : Math.round(p12 * 1.25);
        const p24 = (g.preciosPorTamano && g.preciosPorTamano['24oz']) ? g.preciosPorTamano['24oz'] : Math.round(p12 * 1.6);

        const safeNom = (g.nombre || 'Granizado').replace(/'/g, "\\'");

        return `
            <div class="pos-product-card" data-id="${g.id}">
                <div class="pos-card-thumb-wrap">
                    <img src="${imgUrl}" alt="${g.nombre}" class="pos-card-thumb-img" onerror="this.src='/img/granifresh-logo.jpg'">
                    <span class="pos-card-stock-pill ${stockClass}">${stockTxt}</span>
                </div>
                <h4 class="pos-card-name" title="${g.nombre}">${g.nombre}</h4>
                <div class="pos-card-sizes-grid">
                    <button type="button" class="pos-size-add-btn" onclick="agregarItemPos('${g.id}', '12oz', ${p12})" ${stock <= 0 ? 'disabled' : ''} title="Añadir 12oz">
                        <span class="pos-size-label">12oz</span>
                        <span class="pos-size-price">${fmtMoney(p12)}</span>
                    </button>
                    <button type="button" class="pos-size-add-btn" onclick="agregarItemPos('${g.id}', '16oz', ${p16})" ${stock <= 0 ? 'disabled' : ''} title="Añadir 16oz">
                        <span class="pos-size-label">16oz</span>
                        <span class="pos-size-price">${fmtMoney(p16)}</span>
                    </button>
                    <button type="button" class="pos-size-add-btn" onclick="agregarItemPos('${g.id}', '24oz', ${p24})" ${stock <= 0 ? 'disabled' : ''} title="Añadir 24oz">
                        <span class="pos-size-label">24oz</span>
                        <span class="pos-size-price">${fmtMoney(p24)}</span>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function agregarItemPos(granizadoId, tamano, precio) {
    const granizado = (AdminState.granizados || []).find(g => g.id === granizadoId);
    if (!granizado) return;

    const stock = granizado.stockDisponible ?? 25;
    if (stock <= 0) {
        if (window.showToast) window.showToast(`El sabor ${granizado.nombre} está agotado`, 'error');
        return;
    }

    if (!AdminState.posTicket) {
        AdminState.posTicket = { items: [], metodoPago: 'EFECTIVO', pagaCon: 0, clienteTel: '', clienteNombre: 'Cliente Mostrador' };
    }
    if (!AdminState.posTicket.items) AdminState.posTicket.items = [];

    const existingIdx = AdminState.posTicket.items.findIndex(it => it.granizadoId === granizadoId && it.tamano === tamano);
    if (existingIdx >= 0) {
        const itemActual = AdminState.posTicket.items[existingIdx];
        if (itemActual.cantidad + 1 > stock) {
            if (window.showToast) window.showToast(`Solo hay ${stock} existencias disponibles`, 'warning');
            return;
        }
        itemActual.cantidad += 1;
    } else {
        AdminState.posTicket.items.push({
            granizadoId: granizado.id,
            granizadoNombre: granizado.nombre,
            tamano: tamano,
            cantidad: 1,
            precioUnitario: precio
        });
    }

    renderizarTicketPos();
}

function modificarCantidadPos(index, delta) {
    if (!AdminState.posTicket || !AdminState.posTicket.items[index]) return;

    const item = AdminState.posTicket.items[index];
    const granizado = (AdminState.granizados || []).find(g => g.id === item.granizadoId);
    const stock = granizado ? (granizado.stockDisponible ?? 25) : 99;

    const nuevaCant = item.cantidad + delta;
    if (nuevaCant <= 0) {
        AdminState.posTicket.items.splice(index, 1);
    } else {
        if (nuevaCant > stock) {
            if (window.showToast) window.showToast(`Máximo ${stock} vasos disponibles`, 'warning');
            return;
        }
        item.cantidad = nuevaCant;
    }

    renderizarTicketPos();
}

function eliminarItemPos(index) {
    if (!AdminState.posTicket || !AdminState.posTicket.items[index]) return;
    AdminState.posTicket.items.splice(index, 1);
    renderizarTicketPos();
}

function limpiarTicketPos() {
    AdminState.posTicket = {
        items: [],
        metodoPago: 'EFECTIVO',
        clienteTel: '',
        clienteNombre: 'Cliente Mostrador',
        puntosGanados: 10
    };

    const inputNombre = document.getElementById('pos-input-cliente-nombre');
    if (inputNombre) inputNombre.value = '';

    const inputTel = document.getElementById('pos-input-cliente-tel');
    if (inputTel) inputTel.value = '';

    const inputPass = document.getElementById('pos-input-cliente-pass');
    if (inputPass) inputPass.value = '';

    const statusCard = document.getElementById('pos-client-status-card');
    if (statusCard) {
        statusCard.style.display = 'none';
        statusCard.className = 'pos-client-status-card';
        statusCard.innerHTML = '';
    }

    const regBox = document.getElementById('pos-quick-register-box');
    if (regBox) regBox.style.display = 'none';

    const manualBox = document.getElementById('pos-manual-points-box');
    if (manualBox) manualBox.style.display = 'none';

    seleccionarMetodoPagoPos('EFECTIVO');
    renderizarTicketPos();
}

function renderizarTicketPos() {
    const container = document.getElementById('pos-ticket-items-container');
    const elTotalItems = document.getElementById('pos-sum-total-items');
    const elTotalAmount = document.getElementById('pos-sum-total-amount');
    const elBtnCheckout = document.getElementById('btn-pos-cobrar-orden');
    const elBtnAmount = document.getElementById('pos-btn-checkout-amount');

    const items = AdminState.posTicket ? (AdminState.posTicket.items || []) : [];

    if (!container) return;

    if (items.length === 0) {
        container.innerHTML = `
            <div class="pos-ticket-empty">
                <span style="font-size: 2rem;">🥤🧾</span>
                <p style="margin: 0;">Toca cualquier vaso del catálogo para agregarlo a la orden.</p>
            </div>
        `;
        if (elTotalItems) elTotalItems.textContent = '0 vasos';
        if (elTotalAmount) elTotalAmount.textContent = '$0';
        if (elBtnAmount) elBtnAmount.textContent = '$0';
        if (elBtnCheckout) elBtnCheckout.disabled = true;
        return;
    }

    let cantTotal = 0;
    let montoTotal = 0;

    container.innerHTML = items.map((it, idx) => {
        const sub = it.precioUnitario * it.cantidad;
        cantTotal += it.cantidad;
        montoTotal += sub;

        return `
            <div class="pos-ticket-item-row">
                <div class="pos-item-info">
                    <div class="pos-item-name">${it.granizadoNombre}</div>
                    <span class="pos-item-meta">${it.tamano} · ${fmtMoney(it.precioUnitario)} c/u</span>
                </div>
                <div class="pos-item-qty-controls">
                    <button type="button" class="pos-qty-btn" onclick="modificarCantidadPos(${idx}, -1)" title="Reducir">－</button>
                    <span class="pos-qty-num">${it.cantidad}</span>
                    <button type="button" class="pos-qty-btn" onclick="modificarCantidadPos(${idx}, 1)" title="Aumentar">＋</button>
                </div>
                <div class="pos-item-subtotal">${fmtMoney(sub)}</div>
                <button type="button" class="pos-item-del-btn" onclick="eliminarItemPos(${idx})" title="Eliminar">✕</button>
            </div>
        `;
    }).join('');

    if (elTotalItems) elTotalItems.textContent = `${cantTotal} vaso${cantTotal !== 1 ? 's' : ''}`;
    if (elTotalAmount) elTotalAmount.textContent = fmtMoney(montoTotal);
    if (elBtnAmount) elBtnAmount.textContent = fmtMoney(montoTotal);
    if (elBtnCheckout) elBtnCheckout.disabled = false;
}

function seleccionarMetodoPagoPos(metodo) {
    if (!AdminState.posTicket) AdminState.posTicket = { items: [] };
    const m = (metodo || 'EFECTIVO').toUpperCase();
    AdminState.posTicket.metodoPago = m;

    const btnEf = document.getElementById('btn-pay-efectivo');
    const btnTr = document.getElementById('btn-pay-transferencia');
    const tag = document.getElementById('pos-selected-method-tag');

    if (btnEf) btnEf.classList.toggle('active', m === 'EFECTIVO');
    if (btnTr) btnTr.classList.toggle('active', m === 'TRANSFERENCIA');

    if (tag) {
        if (m === 'TRANSFERENCIA') {
            tag.textContent = '📲 TRANSFERENCIA';
            tag.style.color = '#60EFFF';
            tag.style.borderColor = 'rgba(96, 239, 255, 0.4)';
            tag.style.background = 'rgba(96, 239, 255, 0.12)';
        } else {
            tag.textContent = '💵 EFECTIVO';
            tag.style.color = '#00FF87';
            tag.style.borderColor = 'rgba(0, 255, 135, 0.35)';
            tag.style.background = 'rgba(0, 255, 135, 0.12)';
        }
    }
}

function toggleCajaRegistroPos(forceState) {
    const regBox = document.getElementById('pos-quick-register-box');
    if (!regBox) return;
    const isCurrentlyOpen = regBox.style.display === 'flex';
    const shouldOpen = (typeof forceState === 'boolean') ? forceState : !isCurrentlyOpen;
    regBox.style.display = shouldOpen ? 'flex' : 'none';
    if (shouldOpen) {
        const pass = document.getElementById('pos-input-cliente-pass');
        if (pass) {
            pass.type = 'text';
            pass.focus();
        }
    }
}

function togglePasswordVisibilidad(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    if (input.type === 'password') {
        input.type = 'text';
        if (btn) btn.textContent = '👁️';
    } else {
        input.type = 'password';
        if (btn) btn.textContent = '🔒';
    }
}

function aplicarBilletePos(valor) {}
function calcularCambioPos() {}

function actualizarClientePos() {
    const inputNombre = document.getElementById('pos-input-cliente-nombre');
    if (!AdminState.posTicket) AdminState.posTicket = { items: [] };
    AdminState.posTicket.clienteNombre = (inputNombre?.value || '').trim() || 'Cliente Mostrador';
}

function buscarClientePosEnVivo() {
    const inputTel = document.getElementById('pos-input-cliente-tel');
    const inputNombre = document.getElementById('pos-input-cliente-nombre');
    const statusCard = document.getElementById('pos-client-status-card');
    const regBox = document.getElementById('pos-quick-register-box');
    const manualBox = document.getElementById('pos-manual-points-box');

    if (!inputTel || !statusCard) return;

    const raw = inputTel.value.trim();
    const tel = raw.replace(/\D/g, '');

    if (!AdminState.posTicket) AdminState.posTicket = { items: [] };

    if (tel.length >= 7) {
        const cl = (AdminState.clientes || []).find(c => (c.telefono || '').replace(/\D/g, '').includes(tel));
        if (cl) {
            AdminState.posTicket.clienteTel = cl.telefono;
            AdminState.posTicket.clienteNombre = cl.nombre || 'Cliente';
            if (inputNombre && (!inputNombre.value || inputNombre.value === 'Cliente Mostrador')) {
                inputNombre.value = cl.nombre;
            }

            statusCard.style.display = 'flex';
            statusCard.className = 'pos-client-status-card registered';
            statusCard.innerHTML = `
                <div><span>✅ Cliente Registrado: <b>${escapeHtmlAdmin(cl.nombre)}</b></span></div>
                <span class="pos-cust-granipoints-pill">⭐ ${cl.granipoints || 0} pts</span>
            `;

            if (regBox) regBox.style.display = 'none';
            if (manualBox) {
                manualBox.style.display = 'flex';
                actualizarPuntosManualesPos();
            }
        } else {
            AdminState.posTicket.clienteTel = tel;
            statusCard.style.display = 'flex';
            statusCard.className = 'pos-client-status-card not-registered';
            statusCard.innerHTML = `
                <div style="display:flex; flex-direction:column; gap:2px;">
                    <span>📱 Tel: <b>${tel}</b></span>
                    <small style="color:#94A3B8;">No registrado en Club</small>
                </div>
                <button type="button" class="btn-toggle-reg-box" onclick="toggleCajaRegistroPos(true)">
                    ✨ ¿Registrar en Club?
                </button>
            `;

            // Registro NO obligatorio: no se abre a la fuerza
            if (regBox && regBox.style.display !== 'flex') {
                regBox.style.display = 'none';
            }
            if (manualBox) manualBox.style.display = 'none';
        }
    } else {
        AdminState.posTicket.clienteTel = '';
        statusCard.style.display = 'none';
        statusCard.innerHTML = '';
        if (regBox) regBox.style.display = 'none';
        if (manualBox) manualBox.style.display = 'none';
    }
}

async function registrarClienteDesdePos() {
    const inputNombre = document.getElementById('pos-input-cliente-nombre');
    const inputTel = document.getElementById('pos-input-cliente-tel');
    const inputPass = document.getElementById('pos-input-cliente-pass');
    const btnReg = document.getElementById('btn-pos-register-client');

    const nombre = (inputNombre?.value || '').trim();
    const telefono = (inputTel?.value || '').trim().replace(/\D/g, '');
    const contrasena = (inputPass?.value || '').trim();

    if (!nombre || nombre.length < 2) {
        if (window.showToast) window.showToast('Por favor escribe el nombre del cliente.', 'warning');
        if (inputNombre) inputNombre.focus();
        return;
    }
    if (!telefono || telefono.length < 7) {
        if (window.showToast) window.showToast('Por favor escribe un número de teléfono/WhatsApp válido.', 'warning');
        if (inputTel) inputTel.focus();
        return;
    }
    if (!contrasena || contrasena.length < 4) {
        if (window.showToast) window.showToast('La contraseña debe tener al menos 4 caracteres.', 'warning');
        if (inputPass) inputPass.focus();
        return;
    }

    if (btnReg) {
        btnReg.disabled = true;
        btnReg.textContent = '⏳ Registrando...';
    }

    try {
        const res = await fetch('/api/admin/clientes/registro-rapido', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ nombre, telefono, contrasena })
        });
        const data = await res.json();
        if (res.ok && data.exito) {
            if (!AdminState.clientes) AdminState.clientes = [];
            AdminState.clientes.push(data.cliente);
            if (inputPass) inputPass.value = '';

            if (window.showToast) {
                window.showToast(`¡Cliente ${data.cliente.nombre} registrado con éxito! 🎉`, 'success');
            }

            buscarClientePosEnVivo();
            cargarClientesAdmin();
        } else {
            alert('Error al registrar cliente: ' + (data.error || 'No se pudo crear la cuenta'));
        }
    } catch (e) {
        console.error('Error al registrar cliente desde POS:', e);
        alert('Error de conexión al registrar cliente');
    } finally {
        if (btnReg) {
            btnReg.disabled = false;
            btnReg.textContent = '⭐ Registrar Cliente';
        }
    }
}

function asignarPuntosManualesPos(pts) {
    const input = document.getElementById('pos-input-puntos-manuales');
    if (input) {
        input.value = pts;
        actualizarPuntosManualesPos();
    }
}

function actualizarPuntosManualesPos() {
    const input = document.getElementById('pos-input-puntos-manuales');
    const label = document.getElementById('pos-pts-preview-label');
    const pts = Math.max(0, parseInt(input?.value || '0', 10));

    if (!AdminState.posTicket) AdminState.posTicket = { items: [] };
    AdminState.posTicket.puntosGanados = pts;

    if (label) {
        label.textContent = pts > 0 ? `+${pts} pts por compra` : '0 pts';
    }
}

async function procesarCobroPos() {
    const ticket = AdminState.posTicket;
    if (!ticket || !ticket.items || ticket.items.length === 0) {
        if (window.showToast) window.showToast('El ticket está vacío. Selecciona algún granizado del catálogo.', 'warning');
        return;
    }

    const btn = document.getElementById('btn-pos-cobrar-orden');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span>⏳</span> Registrando venta...`;
    }

    const inputNombre = document.getElementById('pos-input-cliente-nombre');
    const inputTel = document.getElementById('pos-input-cliente-tel');
    const inputPts = document.getElementById('pos-input-puntos-manuales');

    const clienteNombre = (inputNombre?.value || ticket.clienteNombre || 'Cliente Mostrador').trim();
    const clienteTelefono = (inputTel?.value || ticket.clienteTel || '').trim();
    const puntosGanados = Number(inputPts?.value || ticket.puntosGanados || 0);

    const mPagoSeleccionado = AdminState.posTicket.metodoPago || 'EFECTIVO';

    const payload = {
        clienteNombre: clienteNombre,
        clienteTelefono: clienteTelefono,
        metodoPago: mPagoSeleccionado,
        tipoEntrega: 'PRESENCIAL',
        puntosGanados: puntosGanados,
        items: ticket.items.map(it => ({
            granizadoId: it.granizadoId,
            granizadoNombre: it.granizadoNombre,
            tamano: it.tamano,
            cantidad: it.cantidad,
            precioUnitario: it.precioUnitario
        }))
    };

    try {
        const res = await fetch('/api/admin/pedidos/pos', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (res.ok && data.exito) {
            const pedido = data.pedido;
            AdminState.posUltimoPedido = pedido;

            AdminState.posUltimoCambio = {
                pagaCon: pedido.total,
                devuelta: 0
            };

            // Renderizar preview de recibo
            renderizarReciboPreview(pedido);

            // Abrir modal de éxito
            const modal = document.getElementById('modal-pos-exito-recibo');
            if (modal) modal.classList.add('active');

            // Limpiar ticket para la siguiente venta
            limpiarTicketPos();

            // Refrescar métricas del Dashboard, inventario y clientes
            cargarDashboard();
            renderizarHistorialVentasPos();
            cargarClientesAdmin();

            if (window.showToast) {
                let msg = `¡Venta ${pedido.codigoPedido} completada!`;
                if (puntosGanados > 0 && clienteTelefono) {
                    msg += ` (+${puntosGanados} GraniPoints asignados)`;
                }
                window.showToast(msg, 'success');
            }
        } else {
            alert('Error al registrar la venta: ' + (data.error || 'Ocurrió un error'));
        }
    } catch (e) {
        console.error('Error al procesar cobro POS:', e);
        alert('Error de conexión al registrar la venta');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = `<span class="pos-btn-icon">⚡</span> <span class="pos-btn-text">COBRAR Y ENTREGAR</span> <strong id="pos-btn-checkout-amount">$0</strong>`;
            renderizarTicketPos();
        }
    }
}

function renderizarReciboPreview(pedido) {
    const preview = document.getElementById('pos-receipt-preview-content');
    if (!preview || !pedido) return;

    const fechaStr = new Date(pedido.fechaCreacion || Date.now()).toLocaleString('es-CO');
    const items = pedido.items || [];
    const cambioInfo = AdminState.posUltimoCambio || { pagaCon: pedido.total, devuelta: 0 };

    let itemsHtml = '';
    items.forEach(it => {
        const sub = it.precioUnitario * it.cantidad;
        itemsHtml += `<div>${it.cantidad}x ${it.granizadoNombre} (${it.tamano}) <span style="float:right;">${fmtMoney(sub)}</span></div>`;
    });

    preview.innerHTML = `
        <div style="text-align: center; font-weight: bold; font-size: 1rem; margin-bottom: 4px;">GRANIFRESH ARTESANAL</div>
        <div style="text-align: center; font-size: 0.78rem; margin-bottom: 6px;">Granizados 100% Fruta Natural</div>
        <div style="text-align: center; font-size: 0.75rem; color: #555;">NIT/RUT: Granifresh Cartagena</div>
        <hr>
        <div><b>TICKET:</b> ${pedido.codigoPedido}</div>
        <div><b>FECHA:</b> ${fechaStr}</div>
        <div><b>CLIENTE:</b> ${pedido.clienteNombre}</div>
        <div><b>TIPO:</b> VENTA EN MOSTRADOR</div>
        <hr>
        <div style="font-weight: bold; margin-bottom: 4px;">DESCRIPCIÓN <span style="float:right;">SUBTOTAL</span></div>
        ${itemsHtml}
        <hr>
        <div style="font-size: 1.05rem; font-weight: bold;">TOTAL: <span style="float:right; color: #059669;">${fmtMoney(pedido.total)}</span></div>
        <div>MÉTODO PAGO: <span style="float:right;">${pedido.metodoPago}</span></div>
        ${pedido.metodoPago === 'EFECTIVO' ? `
            <div>PAGA CON: <span style="float:right;">${fmtMoney(cambioInfo.pagaCon)}</span></div>
            <div style="font-weight: bold;">DEVUELTA: <span style="float:right; color: #059669;">${fmtMoney(cambioInfo.devuelta)}</span></div>
        ` : ''}
        ${pedido.puntosGanados > 0 ? `
            <hr>
            <div style="text-align: center; font-weight: bold; color: #D97706;">⭐ +${pedido.puntosGanados} GraniPoints acumulados</div>
        ` : ''}
        <hr>
        <div style="text-align: center; font-size: 0.8rem; margin-top: 6px;">¡Gracias por refrescar tu día! 🥤❄️</div>
    `;
}

function cerrarModalPosYReiniciar() {
    const modal = document.getElementById('modal-pos-exito-recibo');
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = '';
    }
    limpiarTicketPos();
}

function imprimirReciboPosActual() {
    const pedido = AdminState.posUltimoPedido;
    if (!pedido) return;

    const fechaStr = new Date(pedido.fechaCreacion || Date.now()).toLocaleString('es-CO');
    const cambioInfo = AdminState.posUltimoCambio || { pagaCon: pedido.total, devuelta: 0 };

    let itemsRows = '';
    (pedido.items || []).forEach(it => {
        const sub = it.precioUnitario * it.cantidad;
        itemsRows += `<tr><td>${it.cantidad}x ${it.granizadoNombre} (${it.tamano})</td><td style="text-align:right;">${fmtMoney(sub)}</td></tr>`;
    });

    const printWin = window.open('', '_blank', 'width=380,height=600');
    if (!printWin) {
        alert('Por favor habilita las ventanas emergentes para imprimir la tirilla');
        return;
    }

    printWin.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Ticket ${pedido.codigoPedido}</title>
            <style>
                @page { size: 58mm auto; margin: 4mm; }
                body { font-family: 'Courier New', Courier, monospace; font-size: 11px; margin: 0; padding: 4px; color: #000; line-height: 1.3; }
                .center { text-align: center; }
                .bold { font-weight: bold; }
                hr { border: none; border-top: 1px dashed #000; margin: 6px 0; }
                table { width: 100%; border-collapse: collapse; font-size: 11px; }
            </style>
        </head>
        <body onload="window.print(); window.close();">
            <div class="center bold" style="font-size: 14px;">GRANIFRESH</div>
            <div class="center">100% Fruta Natural</div>
            <hr>
            <div><b>Ticket:</b> ${pedido.codigoPedido}</div>
            <div><b>Fecha:</b> ${fechaStr}</div>
            <div><b>Cliente:</b> ${pedido.clienteNombre}</div>
            <hr>
            <table>
                <thead>
                    <tr><th style="text-align:left;">Cant / Prod</th><th style="text-align:right;">Total</th></tr>
                </thead>
                <tbody>
                    ${itemsRows}
                </tbody>
            </table>
            <hr>
            <div style="font-size: 13px;" class="bold">TOTAL: <span style="float:right;">${fmtMoney(pedido.total)}</span></div>
            <div>Pago: <span style="float:right;">${pedido.metodoPago}</span></div>
            ${pedido.metodoPago === 'EFECTIVO' ? `
                <div>Paga con: <span style="float:right;">${fmtMoney(cambioInfo.pagaCon)}</span></div>
                <div class="bold">Devuelta: <span style="float:right;">${fmtMoney(cambioInfo.devuelta)}</span></div>
            ` : ''}
            ${pedido.puntosGanados > 0 ? `
                <hr>
                <div class="center bold">+${pedido.puntosGanados} GraniPoints Ganados</div>
            ` : ''}
            <hr>
            <div class="center">¡Gracias por tu compra!</div>
        </body>
        </html>
    `);
    printWin.document.close();
}

function enviarReciboWhatsAppPosActual() {
    const pedido = AdminState.posUltimoPedido;
    if (!pedido) return;

    let tel = pedido.clienteTelefono || '';
    if (!tel || tel.trim() === '') {
        tel = prompt('Ingresa el número de WhatsApp del cliente (Ej: 3001234567):');
        if (!tel) return;
    }

    const telLimpio = tel.replace(/\D/g, '');
    const telWp = telLimpio.startsWith('57') ? telLimpio : ('57' + telLimpio);

    let texto = `*🧾 TICKET DE COMPRA GRANIFRESH*\n`;
    texto += `*Código:* ${pedido.codigoPedido}\n`;
    texto += `*Fecha:* ${new Date(pedido.fechaCreacion || Date.now()).toLocaleString('es-CO')}\n`;
    texto += `*Cliente:* ${pedido.clienteNombre}\n`;
    texto += `--------------------------------\n`;
    (pedido.items || []).forEach(it => {
        texto += `• ${it.cantidad}x ${it.granizadoNombre} (${it.tamano}) - ${fmtMoney(it.precioUnitario * it.cantidad)}\n`;
    });
    texto += `--------------------------------\n`;
    texto += `*TOTAL PAGADO:* ${fmtMoney(pedido.total)}\n`;
    texto += `*Método de Pago:* ${pedido.metodoPago}\n`;
    if (pedido.puntosGanados > 0) {
        texto += `⭐ *Puntos Ganados:* +${pedido.puntosGanados} GraniPoints\n`;
    }
    texto += `\n_¡Gracias por refrescar tu día con nosotros!_ 🥤✨`;

    const url = `https://wa.me/${telWp}?text=${encodeURIComponent(texto)}`;
    window.open(url, '_blank');
}

function renderizarHistorialVentasPos() {
    const tbody = document.getElementById('pos-ventas-hoy-tbody');
    if (!tbody) return;

    const hoy = new Date().toDateString();
    const ventasHoy = (AdminState.pedidos || []).filter(p => {
        const esLocal = p.tipoEntrega === 'PRESENCIAL' || p.tipoEntrega === 'LOCAL';
        if (!esLocal) return false;
        if (!p.fechaCreacion) return false;
        const fechaP = new Date(p.fechaCreacion).toDateString();
        return fechaP === hoy && p.estado !== 'CANCELADO';
    });

    let totalEfectivo = 0;
    let totalTransferencia = 0;
    let sumaTotal = 0;

    ventasHoy.forEach(p => {
        const m = (p.metodoPago || 'EFECTIVO').toUpperCase();
        const tot = Number(p.total) || 0;
        sumaTotal += tot;
        if (m.includes('TRANSFERENCIA') || m.includes('NEQUI') || m.includes('TARJETA') || m.includes('QR') || m.includes('BANCOLOMBIA')) {
            totalTransferencia += tot;
        } else {
            totalEfectivo += tot;
        }
    });

    // Actualizar badges contadores de la cabecera POS
    const elCount = document.getElementById('pos-stat-pedidos-count');
    const elTotal = document.getElementById('pos-stat-total-hoy');
    const elEfectivo = document.getElementById('pos-stat-efectivo-hoy');
    const elTransf = document.getElementById('pos-stat-transferencias-hoy');

    if (elCount) elCount.textContent = `(${ventasHoy.length})`;
    if (elTotal) elTotal.textContent = fmtMoney(sumaTotal);
    if (elEfectivo) elEfectivo.textContent = fmtMoney(totalEfectivo);
    if (elTransf) elTransf.textContent = fmtMoney(totalTransferencia);

    // Actualizar control en vivo dentro de la tarjeta de venta POS
    const elLiveEf = document.getElementById('pos-live-total-efectivo');
    const elLiveTr = document.getElementById('pos-live-total-transferencia');
    if (elLiveEf) elLiveEf.textContent = fmtMoney(totalEfectivo);
    if (elLiveTr) elLiveTr.textContent = fmtMoney(totalTransferencia);

    if (ventasHoy.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 36px 20px; color: var(--mut); font-size: 0.9rem;">
                    <div style="font-size: 2rem; margin-bottom: 8px;">🏪</div>
                    <div style="font-weight: 700; color: #E5E7EB; margin-bottom: 4px;">Aún no hay ventas registradas en mostrador el día de hoy</div>
                    <small style="color: var(--mut);">Las ventas que cobres en esta terminal aparecerán aquí organizadas en tiempo real.</small>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = ventasHoy.map((p, idx) => {
        const horaStr = new Date(p.fechaCreacion).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
        
        // Items con badges formales
        const itemsHtml = (p.items || []).map(it => `
            <span style="display: inline-flex; align-items: center; gap: 4px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); border-radius: 6px; padding: 3px 8px; font-size: 0.78rem; color: #F3F4F6; margin: 2px 3px 2px 0; white-space: nowrap;">
                <b style="color: #FFB703;">${it.cantidad}x</b> ${escapeHtmlAdmin(it.granizadoNombre || '')} <small style="color: #9CA3AF;">(${it.tamano || '12oz'})</small>
            </span>
        `).join('');

        // Badge formal de Método de Pago
        let pagoBadge = '';
        const mPago = (p.metodoPago || 'EFECTIVO').toUpperCase();
        if (mPago.includes('TRANSFERENCIA') || mPago.includes('NEQUI') || mPago.includes('TARJETA') || mPago.includes('QR') || mPago.includes('BANCOLOMBIA')) {
            pagoBadge = `<span style="display: inline-flex; align-items: center; gap: 4px; background: rgba(96,239,255,0.14); border: 1px solid rgba(96,239,255,0.38); color: #60EFFF; font-size: 0.76rem; font-weight: 800; padding: 3px 10px; border-radius: 99px; letter-spacing: 0.3px;">📲 TRANSFERENCIA</span>`;
        } else if (mPago.includes('PUNTOS')) {
            pagoBadge = `<span style="display: inline-flex; align-items: center; gap: 4px; background: rgba(255,183,3,0.14); border: 1px solid rgba(255,183,3,0.38); color: #FFB703; font-size: 0.76rem; font-weight: 800; padding: 3px 10px; border-radius: 99px; letter-spacing: 0.3px;">🎁 PUNTOS</span>`;
        } else {
            pagoBadge = `<span style="display: inline-flex; align-items: center; gap: 4px; background: rgba(16,185,129,0.14); border: 1px solid rgba(16,185,129,0.38); color: #34D399; font-size: 0.76rem; font-weight: 800; padding: 3px 10px; border-radius: 99px; letter-spacing: 0.3px;">💵 EFECTIVO</span>`;
        }

        const bgRow = idx % 2 === 0 ? 'background: rgba(255,255,255,0.015);' : 'background: transparent;';

        return `
            <tr style="${bgRow} border-bottom: 1px solid rgba(255,255,255,0.06); transition: background 0.15s ease;">
                <td style="padding: 12px 14px; white-space: nowrap;">
                    <span style="display: inline-flex; align-items: center; gap: 5px; color: #D1D5DB; font-weight: 700; font-size: 0.82rem;">
                        <span style="color: #9CA3AF;">🕒</span> ${horaStr}
                    </span>
                </td>
                <td style="padding: 12px 14px; white-space: nowrap;">
                    <code style="background: rgba(0, 240, 255, 0.1); border: 1px solid rgba(0, 240, 255, 0.32); color: #00F0FF; font-weight: 800; font-size: 0.82rem; padding: 3px 8px; border-radius: 6px; letter-spacing: 0.5px;">${escapeHtmlAdmin(p.codigoPedido || '')}</code>
                </td>
                <td style="padding: 12px 14px; white-space: nowrap;">
                    <span style="color: #FFFFFF; font-weight: 700; font-size: 0.88rem;">${escapeHtmlAdmin(p.clienteNombre || 'Cliente Mostrador')}</span>
                </td>
                <td style="padding: 12px 14px; max-width: 320px;">
                    <div style="display: flex; flex-wrap: wrap; gap: 3px;">
                        ${itemsHtml}
                    </div>
                </td>
                <td style="padding: 12px 14px; text-align: center; white-space: nowrap;">
                    ${pagoBadge}
                </td>
                <td style="padding: 12px 14px; text-align: right; white-space: nowrap;">
                    <b style="color: #00FF87; font-size: 0.95rem; font-weight: 900; letter-spacing: 0.3px;">${fmtMoney(p.total)}</b>
                </td>
                <td style="padding: 12px 14px; text-align: center; white-space: nowrap;">
                    <div style="display: inline-flex; align-items: center; gap: 6px;">
                        <button type="button" class="btn-action-small" onclick="reimprimirTicketPos('${p.id}')" title="Reimprimir tirilla de venta" style="padding: 6px 10px; font-size: 0.8rem; background: rgba(255, 183, 3, 0.12); border: 1px solid rgba(255, 183, 3, 0.35); color: #FFB703; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; font-weight: 700;">
                            <span>🖨️</span> Tirilla
                        </button>
                        <button type="button" class="btn-action-small" onclick="compartirWhatsappPos('${p.id}')" title="Enviar recibo digital por WhatsApp" style="padding: 6px 10px; font-size: 0.8rem; background: rgba(37, 211, 102, 0.12); border: 1px solid rgba(37, 211, 102, 0.35); color: #25D366; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; font-weight: 700;">
                            <span>📲</span> Recibo
                        </button>
                        <button type="button" class="btn-action-small" onclick="eliminarVentaPosAdmin('${p.id}', '${p.codigoPedido}')" title="Eliminar este registro de venta" style="padding: 6px 10px; font-size: 0.8rem; background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.4); color: #EF4444; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; font-weight: 700;">
                            <span>🗑️</span> Eliminar
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

window.eliminarVentaPosAdmin = async function(id, codigo) {
    if (!id) return;
    if (!confirm(`¿Estás seguro de eliminar el registro de venta ${codigo || ''}?\n\nEsta acción borrará la venta permanentemente y restaurará el stock de los productos.`)) {
        return;
    }

    const idStr = String(id);
    try {
        const res = await fetch(`/api/admin/pedidos/${idStr}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (!res.ok) {
            throw new Error('Error al eliminar en servidor');
        }

        const idx = (AdminState.pedidos || []).findIndex(p => String(p.id) === idStr);
        if (idx !== -1) {
            AdminState.pedidos.splice(idx, 1);
        }

        if (window.showToast) window.showToast(`Venta ${codigo || ''} eliminada 🗑️`, 'info');

        renderizarHistorialVentasPos();
        actualizarBadgesNavegacion();

        fetch('/api/admin/granizados', { headers: getAuthHeaders() })
            .then(r => r.ok ? r.json() : null)
            .then(g => {
                if (g) {
                    AdminState.granizados = g;
                    renderizarCatalogoPos();
                    if (AdminState.pestañaActiva === 'catalogo') renderizarTablaGranizados();
                }
            })
            .catch(() => {});
    } catch (err) {
        console.error('Error al eliminar venta POS:', err);
        alert('No se pudo eliminar el registro en el servidor.');
    }
};

window.vaciarVentasPosHoyAdmin = async function() {
    const hoy = new Date().toDateString();
    const ventasHoy = (AdminState.pedidos || []).filter(p => {
        const esLocal = p.tipoEntrega === 'PRESENCIAL' || p.tipoEntrega === 'LOCAL';
        if (!esLocal) return false;
        if (!p.fechaCreacion) return false;
        return new Date(p.fechaCreacion).toDateString() === hoy && p.estado !== 'CANCELADO';
    });

    if (ventasHoy.length === 0) {
        if (window.showToast) window.showToast('No hay ventas registradas hoy para eliminar', 'info');
        else alert('No hay ventas registradas hoy para eliminar');
        return;
    }

    if (!confirm(`¿Estás seguro de vaciar todos los registros de ventas de mostrador de hoy (${ventasHoy.length} ventas)?\n\nEsta acción borrará las ventas permanentemente y restaurará el stock de los productos despachados.`)) {
        return;
    }

    try {
        let eliminados = 0;
        for (const v of ventasHoy) {
            try {
                const res = await fetch(`/api/admin/pedidos/${v.id}`, {
                    method: 'DELETE',
                    headers: getAuthHeaders()
                });
                if (res.ok) eliminados++;
            } catch (e) {}
        }

        const idsEliminados = new Set(ventasHoy.map(v => String(v.id)));
        AdminState.pedidos = (AdminState.pedidos || []).filter(p => !idsEliminados.has(String(p.id)));

        if (window.showToast) window.showToast(`Se eliminaron ${eliminados} registros de ventas de mostrador 🗑️`, 'success');
        
        renderizarHistorialVentasPos();
        actualizarBadgesNavegacion();

        fetch('/api/admin/granizados', { headers: getAuthHeaders() })
            .then(r => r.ok ? r.json() : null)
            .then(g => {
                if (g) {
                    AdminState.granizados = g;
                    renderizarCatalogoPos();
                    if (AdminState.pestañaActiva === 'catalogo') renderizarTablaGranizados();
                }
            })
            .catch(() => {});
    } catch (err) {
        console.error('Error al vaciar ventas de mostrador:', err);
        alert('Ocurrió un error al vaciar los registros de ventas.');
    }
};

window.reimprimirTicketPos = function(pedidoId) {
    if (!pedidoId) return;
    const pedido = (AdminState.pedidos || []).find(p => String(p.id) === String(pedidoId));
    if (!pedido) {
        if (window.showToast) window.showToast('No se encontró el pedido para imprimir', 'error');
        return;
    }
    AdminState.posUltimoPedido = pedido;
    AdminState.posUltimoCambio = { pagaCon: pedido.total || 0, devuelta: 0 };
    imprimirReciboPosActual();
};

window.compartirWhatsappPos = function(pedidoId) {
    if (!pedidoId) return;
    const pedido = (AdminState.pedidos || []).find(p => String(p.id) === String(pedidoId));
    if (!pedido) {
        if (window.showToast) window.showToast('No se encontró el pedido para enviar', 'error');
        return;
    }
    AdminState.posUltimoPedido = pedido;
    enviarReciboWhatsAppPosActual();
};

function abrirModalArqueoCaja() {
    const hoy = new Date().toDateString();
    const ventasHoy = (AdminState.pedidos || []).filter(p => {
        const esLocal = p.tipoEntrega === 'PRESENCIAL' || p.tipoEntrega === 'LOCAL';
        if (!esLocal) return false;
        if (!p.fechaCreacion) return false;
        return new Date(p.fechaCreacion).toDateString() === hoy && p.estado !== 'CANCELADO';
    });

    let efectivo = 0;
    let digital = 0;
    let totalVasos = 0;

    ventasHoy.forEach(p => {
        const metodo = (p.metodoPago || 'EFECTIVO').toUpperCase();
        if (metodo.includes('EFECTIVO')) {
            efectivo += p.total;
        } else {
            digital += p.total;
        }
        (p.items || []).forEach(it => {
            totalVasos += (it.cantidad || 1);
        });
    });

    const totalVentas = efectivo + digital;

    const elEf = document.getElementById('pos-arq-efectivo-val');
    const elDig = document.getElementById('pos-arq-digital-val');
    const elTot = document.getElementById('pos-arq-total-ventas');
    const elPed = document.getElementById('pos-arq-total-pedidos');
    const elVas = document.getElementById('pos-arq-total-vasos');

    if (elEf) elEf.textContent = fmtMoney(efectivo);
    if (elDig) elDig.textContent = fmtMoney(digital);
    if (elTot) elTot.textContent = fmtMoney(totalVentas);
    if (elPed) elPed.textContent = `${ventasHoy.length} órdenes`;
    if (elVas) elVas.textContent = `${totalVasos} unidades`;

    const modal = document.getElementById('modal-pos-arqueo-caja');
    if (modal) modal.classList.add('active');
}

function imprimirReporteArqueo() {
    const elEf = document.getElementById('pos-arq-efectivo-val')?.textContent || '$0';
    const elDig = document.getElementById('pos-arq-digital-val')?.textContent || '$0';
    const elTot = document.getElementById('pos-arq-total-ventas')?.textContent || '$0';
    const elPed = document.getElementById('pos-arq-total-pedidos')?.textContent || '0';
    const elVas = document.getElementById('pos-arq-total-vasos')?.textContent || '0';

    const fechaStr = new Date().toLocaleString('es-CO');

    const printWin = window.open('', '_blank', 'width=380,height=600');
    if (!printWin) {
        alert('Por favor habilita las ventanas emergentes para imprimir');
        return;
    }

    printWin.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Cierre de Caja Mostrador</title>
            <style>
                @page { size: 58mm auto; margin: 4mm; }
                body { font-family: 'Courier New', Courier, monospace; font-size: 11px; margin: 0; padding: 4px; color: #000; line-height: 1.3; }
                .center { text-align: center; }
                .bold { font-weight: bold; }
                hr { border: none; border-top: 1px dashed #000; margin: 6px 0; }
            </style>
        </head>
        <body onload="window.print(); window.close();">
            <div class="center bold" style="font-size: 13px;">GRANIFRESH</div>
            <div class="center">ARQUEO / CIERRE DE CAJA</div>
            <hr>
            <div><b>Fecha:</b> ${fechaStr}</div>
            <div><b>Cajero:</b> Admin Principal</div>
            <div><b>Canal:</b> Mostrador / Local</div>
            <hr>
            <div class="bold">DINERO EN CAJA:</div>
            <div>• Efectivo Físico: <span style="float:right;">${elEf}</span></div>
            <div>• Canales Digitales: <span style="float:right;">${elDig}</span></div>
            <hr>
            <div class="bold" style="font-size: 13px;">TOTAL VENTAS: <span style="float:right;">${elTot}</span></div>
            <hr>
            <div>Ventas Totales: <span style="float:right;">${elPed}</span></div>
            <div>Vasos Despachados: <span style="float:right;">${elVas}</span></div>
            <hr>
            <br><br>
            <div class="center">______________________</div>
            <div class="center">Firma Responsable</div>
        </body>
        </html>
    `);
    printWin.document.close();
}

// Tecla Enter rápida para POS
document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const modalExito = document.getElementById('modal-pos-exito-recibo');
        if (modalExito && modalExito.style.display === 'flex') {
            cerrarModalPosYReiniciar();
            return;
        }

        // Si estamos en la pestaña POS y el ticket tiene items y no hay modales abiertos
        if (AdminState.pestañaActiva === 'pos') {
            const items = AdminState.posTicket?.items || [];
            if (items.length > 0 && !document.querySelector('.modal-overlay[style*="display: flex"]')) {
                // Si el foco está en un input normal, no disparar a menos que sea el de cliente o paga con
                const activeEl = document.activeElement;
                if (!activeEl || activeEl.id === 'pos-input-cliente-nombre' || activeEl.id === 'pos-input-cliente-tel' || activeEl.id === 'pos-input-puntos-manuales') {
                    procesarCobroPos();
                }
            }
        }
    }
});

// Exportaciones globales para HTML
window.cargarPosAdmin = cargarPosAdmin;
window.renderizarCategoriasPos = renderizarCategoriasPos;
window.filtrarCategoriaPos = filtrarCategoriaPos;
window.filtrarCatalogoPos = filtrarCatalogoPos;
window.renderizarCatalogoPos = renderizarCatalogoPos;
window.agregarItemPos = agregarItemPos;
window.modificarCantidadPos = modificarCantidadPos;
window.eliminarItemPos = eliminarItemPos;
window.limpiarTicketPos = limpiarTicketPos;
window.renderizarTicketPos = renderizarTicketPos;
window.seleccionarMetodoPagoPos = seleccionarMetodoPagoPos;
window.toggleCajaRegistroPos = toggleCajaRegistroPos;
window.togglePasswordVisibilidad = togglePasswordVisibilidad;
window.aplicarBilletePos = aplicarBilletePos;
window.calcularCambioPos = calcularCambioPos;
window.actualizarClientePos = actualizarClientePos;
window.buscarClientePosEnVivo = buscarClientePosEnVivo;
window.registrarClienteDesdePos = registrarClienteDesdePos;
window.asignarPuntosManualesPos = asignarPuntosManualesPos;
window.actualizarPuntosManualesPos = actualizarPuntosManualesPos;
window.procesarCobroPos = procesarCobroPos;
window.cerrarModalPosYReiniciar = cerrarModalPosYReiniciar;
window.imprimirReciboPosActual = imprimirReciboPosActual;
window.enviarReciboWhatsAppPosActual = enviarReciboWhatsAppPosActual;
window.abrirModalArqueoCaja = abrirModalArqueoCaja;
window.imprimirReporteArqueo = imprimirReporteArqueo;
window.eliminarVentaPosAdmin = eliminarVentaPosAdmin;
window.cambiarEstadoPedido = cambiarEstadoPedido;
window.renderizarPedidosCocinaYRuta = renderizarPedidosCocinaYRuta;
window.renderizarHistorialAdmin = renderizarHistorialAdmin;
window.eliminarPedidoAdmin = eliminarPedidoAdmin;
window.abrirAdminDrawer = abrirAdminDrawer;
window.cerrarAdminDrawer = cerrarAdminDrawer;
window.cambiarPestanaAdmin = cambiarPestanaAdmin;
window.cargarDashboard = cargarDashboard;
window.cargarPedidosAdmin = cargarPedidosAdmin;
window.cargarGranizadosAdmin = cargarGranizadosAdmin;
window.cargarHistorialAdmin = cargarHistorialAdmin;
window.cargarClientesAdmin = cargarClientesAdmin;
window.cargarAdministradoresAdmin = cargarAdministradoresAdmin;
window.cargarConfiguracionAdmin = cargarConfiguracionAdmin;
window.cargarConfigJuegosAdmin = cargarConfigJuegosAdmin;
window.cargarServiciosAdmin = cargarServiciosAdmin;
window.actualizarDatosAdmin = actualizarDatosAdmin;
window.notificarClienteWhatsApp = notificarClienteWhatsApp;
window.abrirModalDetallePedido = abrirModalDetallePedido;
window.vaciarVentasPosHoyAdmin = vaciarVentasPosHoyAdmin;
window.cerrarModales = function () {
    if (modalPedidoMapInstance) {
        try {
            modalPedidoMapInstance.remove();
        } catch (e) {}
        modalPedidoMapInstance = null;
    }
    document.querySelectorAll('.modal-overlay').forEach(function (m) {
        m.classList.remove('active');
        m.style.display = '';
    });
    document.body.classList.remove('cart-open');
    document.body.classList.remove('modal-open');
};
