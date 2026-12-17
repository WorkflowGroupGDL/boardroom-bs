document.addEventListener('DOMContentLoaded', async () => {
  const contenedorMenu = document.getElementById('menu-dinamico');
  const userInfo = document.getElementById('user-info');

  const token = typeof getToken === 'function' ? getToken() : localStorage.getItem('token');

  if (!token) {
    window.location.href = 'login.html';
    return;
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
    window.BBS_MENU_STATE = {
      loaded: true,
      authorized: Boolean(state.authorized),
      rol: state.rol || '',
      items: Array.isArray(state.items) ? state.items : [],
      allowedPages: new Set(
        (Array.isArray(state.items) ? state.items : [])
          .map((item) => normalizarRuta(item.url))
          .filter(Boolean)
      ),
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
    const response = await fetch(`${API_BASE_URL}/api/menus/mi-menu`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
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

    const rolNormalizado = String(data.rol || '').trim();
    const opcionesMenu = Array.isArray(data.items) ? [...data.items] : [];

    // Mostrar el perfil activo en #user-info
    if (userInfo) {
      const userLocal = JSON.parse(localStorage.getItem('user') || '{}');
      const nombre = userLocal.firstname
        ? `${userLocal.firstname} ${userLocal.lastname || ''}`.trim()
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
      items: []
    });
  }
});
