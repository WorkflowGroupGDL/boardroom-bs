/* ==========================================================================
   Boardroom Business School — Dashboard Shell Controller (100% Backend JSON)
   ========================================================================== */
(function () {
  const COLLAPSE_STORAGE_KEY = 'bbs_dashboard_sidebar_collapsed_v1';

  function buildSidebarSkeleton(title) {
    const safeTitle = String(title || 'Portal')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    return `
      <aside class="bbs-sidebar" id="bbsSidebar" aria-label="Menú lateral del Dashboard">
        <div>
          <div class="bbs-sidebar-top">
            <div class="bbs-sidebar-brand">
              <span class="bbs-sidebar-brand-icon"><i class="fas fa-columns"></i></span>
              <span class="bbs-sidebar-brand-text">${safeTitle}</span>
            </div>
            <button type="button" class="bbs-sidebar-toggle" id="bbsSidebarToggle" title="Minimizar / Expandir menú" aria-label="Minimizar o expandir menú lateral">
              <i class="fas fa-chevron-left"></i>
            </button>
          </div>
          <nav id="menu-dinamico" class="bbs-sidebar-nav" aria-label="Navegación principal">
            <div class="text-muted small px-2 py-2">Cargando menú...</div>
          </nav>
          <button type="button" class="btn btn-outline-danger w-100 fw-semibold mt-3" onclick="logout()">
            <i class="fa fa-sign-out-alt me-2"></i>Cerrar Sesión
          </button>
        </div>
        <div class="bbs-sidebar-footer">
          <div class="bbs-sidebar-footer-info">Vista 100% ancho activa</div>
          <button type="button" class="bbs-side-link" id="bbsSidebarMobileToggle" title="Alternar menú">
            <i class="fas fa-arrows-alt-h"></i>
            <span class="bbs-sidebar-label">Minimizar menú</span>
          </button>
        </div>
      </aside>
      <div class="bbs-sidebar-backdrop" id="bbsSidebarBackdrop"></div>
    `;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const hostSection = document.querySelector('section.meetings-page');
    if (!hostSection) return;

    const innerContainer = hostSection.querySelector('.container, .container-fluid');
    if (!innerContainer) return;

    hostSection.classList.add('bbs-dash-host');
    innerContainer.classList.remove('container');
    innerContainer.classList.add('container-fluid');

    const wrapper = document.createElement('div');
    wrapper.className = 'bbs-dash-wrapper';
    if (localStorage.getItem(COLLAPSE_STORAGE_KEY) === '1') {
      wrapper.classList.add('is-collapsed');
    }

    const mainArea = document.createElement('div');
    mainArea.className = 'bbs-dash-main';

    while (innerContainer.firstChild) {
      mainArea.appendChild(innerContainer.firstChild);
    }

    wrapper.appendChild(mainArea);
    innerContainer.appendChild(wrapper);

    // Monta el sidebar de inmediato para que #menu-dinamico siempre exista
    wrapper.insertAdjacentHTML('afterbegin', buildSidebarSkeleton('Boardroom Portal'));

    const toggleCollapse = () => {
      wrapper.classList.toggle('is-collapsed');
      localStorage.setItem(
        COLLAPSE_STORAGE_KEY,
        wrapper.classList.contains('is-collapsed') ? '1' : '0'
      );
    };

    document.getElementById('bbsSidebarToggle')?.addEventListener('click', toggleCollapse);
    document.getElementById('bbsSidebarMobileToggle')?.addEventListener('click', toggleCollapse);
    document.getElementById('bbsSidebarBackdrop')?.addEventListener('click', () => {
      wrapper.classList.add('is-collapsed');
      localStorage.setItem(COLLAPSE_STORAGE_KEY, '1');
    });

    // Sincroniza pestañas internas si la página tiene .tab-btn[data-tab]
    const pageTabButtons = hostSection.querySelectorAll('.tab-btn[data-tab]');
    if (pageTabButtons.length) {
      pageTabButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const tabName = btn.dataset.tab;
          wrapper.querySelectorAll('.bbs-side-link[data-bbs-tab]').forEach((sideBtn) => {
            sideBtn.classList.toggle('active', sideBtn.getAttribute('data-bbs-tab') === tabName);
          });
        });
      });
    }

    window.BBS_SHELL_READY = true;
    document.dispatchEvent(new CustomEvent('bbs:shell-ready'));

    // Si menu-dinamico.js ya terminó el fetch antes de que se montara el DOM, pintamos ahora
    if (window.BBS_MENU_STATE?.loaded && typeof window.renderMenuDinamico === 'function') {
      window.renderMenuDinamico(window.BBS_MENU_STATE);
    }
  });
})();