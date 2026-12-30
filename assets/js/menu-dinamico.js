/* ==========================================================================
   Boardroom Business School — Menú Dinámico (100% JSON desde Backend)
   ========================================================================== */
(function () {
  function escaparHtml(texto = '') {
    return String(texto || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolverRutaMenu(rawUrl = '') {
    const limpio = String(rawUrl || '').trim();
    return limpio || '#';
  }

  function normalizarRuta(url = '') {
    try {
      const limpia = String(resolverRutaMenu(url)).split('?')[0].split('#')[0].trim();
      return (limpia.split('/').pop() || '').toLowerCase();
    } catch {
      return '';
    }
  }

  function normalizarClaseIcono(icono = '') {
    const limpio = String(icono || '').trim();
    if (!limpio) return 'fas fa-circle';
    if (/\b(fa|fas|far|fal|fad|fab)\b/.test(limpio)) return limpio;
    if (limpio.startsWith('fa-')) return `fas ${limpio}`;
    return `fa ${limpio}`;
  }

  function obtenerContextoActual() {
    const hostSection = document.querySelector('section.meetings-page');
    return String(hostSection?.dataset?.dashContext || 'portal').trim().toLowerCase();
  }

  function normalizarItemMenu(item) {
    if (!item || typeof item !== 'object') return null;
    const tipo = String(item.tipo || 'link').trim().toLowerCase();
    const titulo = String(item.etiqueta || item.titulo || item.label || '').trim();
    const rawUrl = String(item.destino || item.url || item.href || '').trim();

    if (tipo === 'section') {
      if (!titulo) return null;
      return {
        ...item,
        tipo: 'section',
        menu_key: item.menu_key || '',
        contexto_key: String(item.contexto_key || '').trim().toLowerCase(),
        titulo,
        etiqueta: titulo,
        url: '',
        destino: '',
        icono: '',
        es_externo: false,
        orden: Number.isFinite(Number(item.orden)) ? Number(item.orden) : 999,
      };
    }

    if (tipo === 'divider') {
      return {
        ...item,
        tipo: 'divider',
        menu_key: item.menu_key || '',
        contexto_key: String(item.contexto_key || '').trim().toLowerCase(),
        titulo: '',
        etiqueta: '',
        url: '',
        destino: '',
        icono: '',
        es_externo: false,
        orden: Number.isFinite(Number(item.orden)) ? Number(item.orden) : 999,
      };
    }

    const url = resolverRutaMenu(rawUrl);
    if (!url && !titulo) return null;

    return {
      ...item,
      tipo,
      menu_key: item.menu_key || '',
      contexto_key: String(item.contexto_key || '').trim().toLowerCase(),
      titulo: titulo || url,
      etiqueta: titulo || url,
      url,
      destino: url,
      icono: item.icono || item.icon || '',
      es_externo: Boolean(item.es_externo || item.external),
      orden: Number.isFinite(Number(item.orden)) ? Number(item.orden) : 999,
    };
  }

  const ROLES_GLOBALES = new Set(['superadmin', 'super_admin']);
  const ROLES_PORTAL_ABIERTO = new Set(['alumno', 'alumni']);
  const CONTEXTOS_AISLADOS = new Set([
    'noticias',
    'newsletters',
    'control-escolar',
    'cursos',
    'catalogos',
    'franquicias',
  ]);
  const CLAVES_FIJAS_GLOBALES = new Set([
    'lnk_cambiar_password',
    'anc_dashboard',
  ]);

  function filtrarYLimpiarMenu(items, rol = '') {
    const rolLimpio = String(rol || '').trim().toLowerCase();
    const tieneAlcanceGlobal = ROLES_GLOBALES.has(rolLimpio);
    const esAlumno = ROLES_PORTAL_ABIERTO.has(rolLimpio);
    const contextoActual = obtenerContextoActual();
    const vistos = new Set();

    const filtrados = items.filter((item) => {
      if (!item) return false;

      const menuKey = String(item.menu_key || '').trim();
      const ctx = String(item.contexto_key || '').trim().toLowerCase();
      const esAccesoSistema = Number(item.orden) >= 900;

      // 0) Claves fijas globales (p. ej. Cambiar Contraseña y Dashboard) siempre presentes y sin duplicar
      if (CLAVES_FIJAS_GLOBALES.has(menuKey)) {
        const claveFija = `key|${menuKey}`;
        if (vistos.has(claveFija)) return false;
        vistos.add(claveFija);
        return true;
      }

      // 1) Portal (dashboard.html / al-resumen.html):
      // - Staff/no-alumno: solo bloque base shared + accesos del sistema
      // - Alumno/Alumni: shared + ítems del portal/alumno (excluyendo otros contextos aislados)
      if (contextoActual === 'portal') {
        const esBasePortal =
          ctx === 'shared' &&
          (esAccesoSistema ||
            item.tipo === 'section' ||
            item.tipo === 'divider' ||
            item.tipo === 'anchor');

        const esMenuAlumnoEnPortal =
          esAlumno &&
          !CONTEXTOS_AISLADOS.has(ctx) &&
          (!ctx || ctx === 'shared' || ctx === 'portal' || ctx.includes('alumno'));

        if (!esBasePortal && !esMenuAlumnoEnPortal) return false;
      } else if (contextoActual.startsWith('alumno')) {
        const permitidoEnAlumno =
          !CONTEXTOS_AISLADOS.has(ctx) &&
          (!ctx || ctx === 'shared' || ctx === 'portal' || ctx.includes('alumno'));
        if (!permitidoEnAlumno) return false;
      } else if (CONTEXTOS_AISLADOS.has(contextoActual)) {
        // 2) Vistas operativas aisladas: contexto activo + shared de sistema/sección
        const permitidoEnVista =
          ctx === contextoActual ||
          (ctx === 'shared' && (esAccesoSistema || item.tipo === 'section'));
        if (!permitidoEnVista) return false;
      } else if (!tieneAlcanceGlobal && !esAlumno && ctx && ctx !== 'shared' && ctx !== contextoActual) {
        if (item.tipo === 'tab' || item.tipo === 'action') return false;
      }

      // 3) Deduplicación por menu_key o destino normalizado
      const destinoRaw = String(item.destino || item.url || '').trim().toLowerCase();
      const destinoNorm = destinoRaw.startsWith('#') ? destinoRaw : normalizarRuta(destinoRaw);
      const clave = menuKey
        ? `key|${menuKey}`
        : destinoNorm
          ? `${item.tipo}|${ctx}|${destinoNorm}`
          : `${item.tipo}|${ctx}|${String(item.titulo || '').toLowerCase()}`;

      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    });

    // Orden y limpieza de secciones/divisores huérfanos
    const ordenados = [...filtrados].sort((a, b) => a.orden - b.orden);
    const limpios = [];

    for (let i = 0; i < ordenados.length; i++) {
      const actual = ordenados[i];

      if (actual.tipo === 'section') {
        const hayItemDespues = ordenados
          .slice(i + 1)
          .some((x) => x.tipo !== 'section' && x.tipo !== 'divider');
        if (!hayItemDespues) continue;
        if (limpios.length && limpios[limpios.length - 1].tipo === 'section') {
          limpios[limpios.length - 1] = actual;
          continue;
        }
      }

      if (actual.tipo === 'divider') {
        if (!limpios.length || limpios[limpios.length - 1].tipo === 'divider') continue;
        const hayItemDespues = ordenados
          .slice(i + 1)
          .some((x) => x.tipo !== 'section' && x.tipo !== 'divider');
        if (!hayItemDespues) continue;
      }

      limpios.push(actual);
    }

    return limpios;
  }

  function obtenerTituloSidebar(rol = '') {
    const rolLimpio = String(rol || '').trim().toLowerCase();
    if (rolLimpio === 'alumno' || rolLimpio === 'alumni') return 'Dashboard Estudiantes';
    if (rolLimpio === 'docente') return 'Portal Docente';
    if (rolLimpio === 'admision') return 'Portal de Admisión';
    if (!rol) return 'Boardroom Portal';
    return `Portal ${rol}`;
  }

  function conectarEventosMenu(host) {
    const wrapper = host.closest('.bbs-dash-wrapper');
    const hostSection = document.querySelector('section.meetings-page');

    host.querySelectorAll('.bbs-side-link[data-bbs-tab]').forEach((sideBtn) => {
      sideBtn.addEventListener('click', () => {
        const targetTab = sideBtn.getAttribute('data-bbs-tab');
        const matchingBtn = hostSection?.querySelector(`.tab-btn[data-tab="${targetTab}"]`);
        if (matchingBtn) matchingBtn.click();

        host.querySelectorAll('.bbs-side-link[data-bbs-tab]').forEach((btn) => {
          btn.classList.toggle('active', btn.getAttribute('data-bbs-tab') === targetTab);
        });

        if (window.innerWidth < 768 && wrapper) {
          wrapper.classList.add('is-collapsed');
        }
      });
    });

    host.querySelectorAll('.bbs-side-link[data-bbs-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-bbs-action');
        if (action === 'new-noticia') {
          document.getElementById('btnLimpiarNoticia')?.click();
          document.getElementById('noticia_titulo')?.focus();
        } else if (action === 'focus-list') {
          document.getElementById('noticiasTbody')?.closest('.card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (action === 'new-newsletter') {
          document.getElementById('bbtnLimpiarNl')?.click();
          document.getElementById('nl_titulo')?.focus();
        } else if (action === 'focus-list-nl') {
          document.getElementById('nlTbody')?.closest('.card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (window.innerWidth < 768 && wrapper) {
          wrapper.classList.add('is-collapsed');
        }
      });
    });

    host.querySelectorAll('.bbs-side-link[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', () => {
        host.querySelectorAll('.bbs-side-link[href^="#"]').forEach((a) => a.classList.remove('active'));
        anchor.classList.add('active');
        if (window.innerWidth < 768 && wrapper) {
          wrapper.classList.add('is-collapsed');
        }
      });
    });
  }

  function renderMenuDinamico(menuData) {
    const host = document.getElementById('menu-dinamico');
    const fuente =
      Array.isArray(menuData?.menus) && menuData.menus.length
        ? menuData.menus
        : Array.isArray(menuData?.items)
          ? menuData.items
          : [];

    if (!host) return false;

    if (!fuente.length) {
      host.innerHTML = '<div class="alert alert-warning py-2 small mb-0">No hay opciones de menú asignadas a tu rol.</div>';
      return false;
    }

    const rol = menuData?.rol || menuData?.user?.rol || '';
    const paginaActual = normalizarRuta(window.location.pathname);
    const normalizados = [...fuente].map(normalizarItemMenu).filter(Boolean);
    const ordenados = filtrarYLimpiarMenu(normalizados, rol);

    const htmlItems = ordenados
      .map((item) => {
        const titulo = escaparHtml(item.etiqueta || item.titulo);
        if (item.tipo === 'section') {
          return titulo ? `<div class="bbs-sidebar-section-title">${titulo}</div>` : '';
        }
        if (item.tipo === 'divider') {
          return '<div class="bbs-sidebar-divider"></div>';
        }

        const iconClass = escaparHtml(normalizarClaseIcono(item.icono));
        if (item.tipo === 'tab') {
          return `
            <button type="button" class="bbs-side-link" data-bbs-tab="${escaparHtml(item.tab || item.destino)}" title="${titulo}">
              <i class="${iconClass}"></i>
              <span class="bbs-sidebar-label">${titulo}</span>
            </button>
          `;
        }
        if (item.tipo === 'action') {
          return `
            <button type="button" class="bbs-side-link" data-bbs-action="${escaparHtml(item.action || item.destino)}" title="${titulo}">
              <i class="${iconClass}"></i>
              <span class="bbs-sidebar-label">${titulo}</span>
            </button>
          `;
        }

        const rawHref = item.destino || item.url || '#';
        const href = escaparHtml(rawHref);
        const esActiva = paginaActual && paginaActual === normalizarRuta(rawHref);
        const targetAttr = item.es_externo ? ' target="_blank" rel="noopener noreferrer"' : '';

        return `
          <a href="${href}" class="bbs-side-link${esActiva ? ' active' : ''}" title="${titulo}"${targetAttr}>
            <i class="${iconClass}"></i>
            <span class="bbs-sidebar-label">${titulo}</span>
          </a>
        `;
      })
      .filter(Boolean)
      .join('');

    host.classList.remove('d-none');
    host.innerHTML = htmlItems;

    const brandText = document.querySelector('#bbsSidebar .bbs-sidebar-brand-text');
    if (brandText) {
      brandText.textContent = obtenerTituloSidebar(rol);
    }

    conectarEventosMenu(host);
    return true;
  }

  window.renderMenuDinamico = renderMenuDinamico;
  window.renderMenuDinamicoAlumno = renderMenuDinamico;

  function leerUsuarioLocal() {
    if (window.__BBS_USER__ && typeof window.__BBS_USER__ === 'object') {
      return window.__BBS_USER__;
    }
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  document.addEventListener('bbs:shell-ready', () => {
    if (window.BBS_MENU_STATE?.loaded) {
      renderMenuDinamico(window.BBS_MENU_STATE);
    }
  });

  document.addEventListener('DOMContentLoaded', async () => {
    const userInfo = document.getElementById('user-info');
    const token =
      (typeof getToken === 'function' ? getToken() : null) ||
      localStorage.getItem('jwt_token') ||
      sessionStorage.getItem('jwt_token') ||
      localStorage.getItem('token');

    if (!token) {
      window.location.href = 'login.html';
      return;
    }

    try {
      const baseUrl =
        (typeof API_BASE_URL !== 'undefined' && API_BASE_URL) ||
        localStorage.getItem('bbs_api_base') ||
        (['localhost', '127.0.0.1'].includes(window.location.hostname)
          ? 'http://localhost:3000'
          : 'https://boardroom-bs-api.onrender.com');

      const contextoActual = obtenerContextoActual();
      const urlMenu = contextoActual
        ? `${baseUrl}/api/menus/mi-menu?contexto=${encodeURIComponent(contextoActual)}`
        : `${baseUrl}/api/menus/mi-menu`;

      const response = await fetch(urlMenu, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      });

      if (response.status === 401) {
        if (typeof logout === 'function') logout();
        else window.location.href = 'login.html';
        return;
      }

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'No se pudo cargar el menú');
      }

      const userLocal = leerUsuarioLocal();
      const userCombinado = {
        ...(userLocal || {}),
        ...(data.user && typeof data.user === 'object' ? data.user : {}),
        modules: data.user?.modules || data.modules || userLocal?.modules || null,
      };
      window.__BBS_USER__ = userCombinado;

      const rolNormalizado = String(data.rol || userCombinado.user_role || userCombinado.rol || '').trim();
      const menus = (Array.isArray(data.menus) && data.menus.length ? data.menus : data.items || [])
        .map(normalizarItemMenu)
        .filter(Boolean);
      const items = (Array.isArray(data.items) && data.items.length
        ? data.items
        : menus.filter((m) => m.tipo !== 'section' && m.tipo !== 'divider'))
        .map(normalizarItemMenu)
        .filter(Boolean);

      const allowedPages = new Set(
        items.map((m) => normalizarRuta(m.url || m.destino)).filter(Boolean)
      );

      window.BBS_MENU_STATE = {
        loaded: true,
        authorized: true,
        rol: rolNormalizado,
        user: userCombinado,
        menus,
        items,
        allowedPages,
        isAuthorizedHref(href) {
          if (!href) return false;
          if (String(href).startsWith('#')) return true;
          const pagina = normalizarRuta(href);
          return Boolean(pagina && this.allowedPages.has(pagina));
        },
      };

      if (userInfo) {
        const nombre = userCombinado.firstname
          ? `${userCombinado.firstname} ${userCombinado.lastname || ''}`.trim()
          : '';
        userInfo.innerHTML = `
          ${nombre ? `<strong>${escaparHtml(nombre)}</strong><br>` : ''}
          Perfil asignado: <span class="badge bg-dark">${escaparHtml(rolNormalizado)}</span>
        `;
      }

      renderMenuDinamico(window.BBS_MENU_STATE);
      document.dispatchEvent(new CustomEvent('bbs:menu-ready', { detail: window.BBS_MENU_STATE }));
    } catch (error) {
      console.error('Error construyendo el menú lateral:', error);
      const host = document.getElementById('menu-dinamico');
      if (host) {
        host.innerHTML = `
          <div class="alert alert-warning py-2 small mb-0">
            No se pudieron cargar las opciones de tu perfil.
          </div>
        `;
      }
      window.BBS_MENU_STATE = {
        loaded: true,
        authorized: false,
        rol: '',
        user: leerUsuarioLocal(),
        menus: [],
        items: [],
        allowedPages: new Set(),
        isAuthorizedHref: () => false,
      };
      document.dispatchEvent(new CustomEvent('bbs:menu-ready', { detail: window.BBS_MENU_STATE }));
    }
  });
})();