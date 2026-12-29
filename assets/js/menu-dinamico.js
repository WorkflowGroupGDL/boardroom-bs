document.addEventListener('DOMContentLoaded', async () => {
  const contenedorMenu = document.getElementById('menu-dinamico');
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

  function normalizarRuta(url = '') {
    try {
      const limpia = String(url).split('?')[0].split('#')[0].trim();
      const parte = limpia.split('/').pop() || '';
      return parte.toLowerCase();
    } catch {
      return '';
    }
  }

  function emitirMenuListo(state) {
    const userObj = state.user || leerUsuarioLocal();
    if (userObj) {
      window.__BBS_USER__ = userObj;
    }

    const items = Array.isArray(state.items) ? state.items : [];
    const allowedPages = new Set(
      items.map((item) => normalizarRuta(item.url)).filter(Boolean)
    );

    window.BBS_MENU_STATE = {
      loaded: true,
      authorized: Boolean(state.authorized),
      rol: state.rol || userObj?.user_role || userObj?.rol || '',
      user: userObj,
      items,
      allowedPages,
      isAuthorizedHref(href) {
        if (!href) return false;
        if (String(href).startsWith('#')) return true;
        const pagina = normalizarRuta(href);
        if (!pagina) return false;
        return this.allowedPages.has(pagina);
      }
    };

    document.dispatchEvent(
      new CustomEvent('bbs:menu-ready', { detail: window.BBS_MENU_STATE })
    );
  }

  try {
    const baseUrl =
      (typeof API_BASE_URL !== 'undefined' && API_BASE_URL) ||
      localStorage.getItem('bbs_api_base') ||
      'https://boardroom-bs-api.onrender.com';

    const response = await fetch(`${baseUrl}/api/menus/mi-menu`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      cache: 'no-store'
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
      modules:
        (data.user && data.user.modules) ||
        data.modules ||
        userLocal?.modules ||
        null
    };

    const rolNormalizado = String(
      data.rol || userCombinado.user_role || userCombinado.rol || ''
    ).trim();
    const opcionesMenu = Array.isArray(data.items) ? [...data.items] : [];

    if (userInfo) {
      const nombre = userCombinado.firstname
        ? `${userCombinado.firstname} ${userCombinado.lastname || ''}`.trim()
        : '';
      userInfo.innerHTML = `
        ${nombre ? `<strong>${nombre}</strong><br>` : ''}
        Perfil asignado: <span class="badge bg-dark">${rolNormalizado}</span>
      `;
    }

    if (contenedorMenu) {
      const paginaActual = normalizarRuta(window.location.pathname);

      const botonesHtml = opcionesMenu.map((opcion) => {
        const urlPagina = normalizarRuta(opcion.url);
        const esActiva = paginaActual && paginaActual === urlPagina;
        const claseBoton = esActiva ? 'btn-dark' : 'btn-outline-dark';

        return `
          <a href="${opcion.url}" class="btn ${claseBoton} w-100 text-start fw-semibold">
            ${opcion.icono ? `<i class="fa ${opcion.icono} me-2"></i>` : ''}
            ${opcion.titulo}
          </a>
        `;
      }).join('');

      contenedorMenu.innerHTML = `
        <h6 class="text-uppercase text-muted fw-bold small mb-2">Accesos de ${rolNormalizado}</h6>
        <div class="d-grid gap-2">
          ${botonesHtml}
        </div>
      `;
    }

    emitirMenuListo({
      authorized: true,
      rol: rolNormalizado,
      user: userCombinado,
      items: opcionesMenu
    });
  } catch (error) {
    console.error('Error construyendo el menú lateral:', error);
    if (contenedorMenu) {
      contenedorMenu.innerHTML = `
        <div class="alert alert-warning py-2 small mb-0">
          No se pudieron cargar las opciones de tu perfil.
        </div>
      `;
    }
    emitirMenuListo({
      authorized: false,
      rol: '',
      user: leerUsuarioLocal(),
      items: []
    });
  }
});
