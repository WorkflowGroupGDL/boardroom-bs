/* ==========================================================================
   Boardroom Business School — Dashboard Shell Controller
   ========================================================================== */
(function () {
    const COLLAPSE_STORAGE_KEY = 'bbs_dashboard_sidebar_collapsed_v1';

    const NAV_BY_CONTEXT = {
        cursos: {
            title: 'Cursos & Diplomados',
            items: [
                { type: 'section', label: 'Módulos Operativos' },
                { type: 'tab', tab: 'inscripciones', label: 'Inscripciones y Pagos', icon: 'fas fa-user-plus' },
                { type: 'tab', tab: 'academico', label: 'Académico y Constancias', icon: 'fas fa-certificate' },
                { type: 'tab', tab: 'catalogo', label: 'Catálogo de Programas', icon: 'fas fa-book-open' },
                { type: 'divider' },
                { type: 'section', label: 'Accesos del Sistema' },
                { type: 'link', href: 'dashboard.html', label: 'Portal Ejecutivo', icon: 'fas fa-th-large' },
                { type: 'link', href: 'administracion.html', label: 'Control Escolar RVOE', icon: 'fas fa-university' },
                { type: 'link', href: 'admin-noticias.html', label: 'Editor de Noticias', icon: 'fas fa-newspaper' }
            ]
        },
        'control-escolar': {
            title: 'Control Escolar',
            items: [
                { type: 'section', label: 'Gestión Académica' },
                { type: 'tab', tab: 'academico', label: 'Ciclos, RVOE y Planes', icon: 'fas fa-university' },
                { type: 'tab', tab: 'materias', label: 'Materias', icon: 'fas fa-book' },
                { type: 'tab', tab: 'personas', label: 'Personas y Admisiones', icon: 'fas fa-user-check' },
                { type: 'tab', tab: 'alumnos', label: 'Alumnos', icon: 'fas fa-user-graduate' },
                { type: 'tab', tab: 'expediente', label: 'Expediente SEP', icon: 'fas fa-folder-open' },
                { type: 'section', label: 'Clases y Evaluación' },
                { type: 'tab', tab: 'docentes', label: 'Docentes', icon: 'fas fa-chalkboard-teacher' },
                { type: 'tab', tab: 'grupos', label: 'Grupos', icon: 'fas fa-users' },
                { type: 'tab', tab: 'asistencia', label: 'Asistencia', icon: 'fas fa-clipboard-check' },
                { type: 'tab', tab: 'kardex', label: 'Kárdex', icon: 'fas fa-file-alt' },
                { type: 'tab', tab: 'evaluacion', label: 'Evaluación Docente', icon: 'fas fa-star-half-alt' },
                { type: 'tab', tab: 'cierre', label: 'Cierre y Constancias', icon: 'fas fa-award' },
                { type: 'section', label: 'Finanzas, Alianzas y Sistema' },
                { type: 'tab', tab: 'finanzas', label: 'Finanzas y Becas', icon: 'fas fa-coins' },
                { type: 'tab', tab: 'alianzas', label: 'Alianzas y Comisiones', icon: 'fas fa-handshake' },
                { type: 'tab', tab: 'titulacion', label: 'Servicio y Titulación', icon: 'fas fa-graduation-cap' },
                { type: 'tab', tab: 'sistema', label: 'Avisos, Usuarios y Aud.', icon: 'fas fa-shield-alt' },
                { type: 'divider' },
                { type: 'link', href: 'dashboard.html', label: 'Portal Ejecutivo', icon: 'fas fa-th-large' },
                { type: 'link', href: 'admin-cursos.html', label: 'Cursos y Diplomados', icon: 'fas fa-layer-group' },
                { type: 'link', href: 'admin-noticias.html', label: 'Editor de Noticias', icon: 'fas fa-newspaper' }
            ]
        },
        noticias: {
            title: 'Editor de Noticias',
            items: [
                { type: 'section', label: 'Redacción y Prensa' },
                { type: 'action', action: 'new-noticia', label: 'Nueva Noticia', icon: 'fas fa-plus-circle' },
                { type: 'action', action: 'focus-list', label: 'Noticias Registradas', icon: 'fas fa-list-alt' },
                { type: 'link', href: 'noticias.html', label: 'Ver Portal Público', icon: 'fas fa-external-link-alt', external: true },
                { type: 'divider' },
                { type: 'section', label: 'Paneles' },
                { type: 'link', href: 'dashboard.html', label: 'Portal Ejecutivo', icon: 'fas fa-th-large' },
                { type: 'link', href: 'administracion.html', label: 'Control Escolar RVOE', icon: 'fas fa-university' },
                { type: 'link', href: 'admin-cursos.html', label: 'Cursos y Diplomados', icon: 'fas fa-layer-group' }
            ]
        },
        portal: {
            title: 'Portal Ejecutivo',
            items: [
                { type: 'section', label: 'Mi Cuenta y Perfil' },
                { type: 'anchor', href: '#sec-perfil', label: 'Información Personal', icon: 'fas fa-id-card' },
                { type: 'anchor', href: '#sec-profesional', label: 'Perfil Profesional', icon: 'fas fa-briefcase' },
                { type: 'anchor', href: '#sec-programa', label: 'Programa y Estatus', icon: 'fas fa-graduation-cap' },
                { type: 'anchor', href: '#sec-cursos', label: 'Mis Cursos', icon: 'fas fa-book-reader' },
                { type: 'divider' },
                { type: 'section', label: 'Administración' },
                { type: 'link', href: 'administracion.html', label: 'Control Escolar RVOE', icon: 'fas fa-university' },
                { type: 'link', href: 'admin-cursos.html', label: 'Cursos y Diplomados', icon: 'fas fa-layer-group' },
                { type: 'link', href: 'admin-noticias.html', label: 'Editor de Noticias', icon: 'fas fa-newspaper' },
                { type: 'link', href: 'change-password.html', label: 'Cambiar Contraseña', icon: 'fas fa-key' }
            ]
        }
    };

    function buildSidebarHtml(contextKey) {
        const config = NAV_BY_CONTEXT[contextKey] || NAV_BY_CONTEXT.portal;
        const navItemsHtml = config.items
            .map((item) => {
                if (item.type === 'section') {
                    return `<div class="bbs-sidebar-section-title">${item.label}</div>`;
                }
                if (item.type === 'divider') {
                    return `<div class="bbs-sidebar-divider"></div>`;
                }
                if (item.type === 'tab') {
                    return `
            <button type="button" class="bbs-side-link" data-bbs-tab="${item.tab}" title="${item.label}">
              <i class="${item.icon}"></i>
              <span class="bbs-sidebar-label">${item.label}</span>
            </button>
          `;
                }
                if (item.type === 'action') {
                    return `
            <button type="button" class="bbs-side-link" data-bbs-action="${item.action}" title="${item.label}">
              <i class="${item.icon}"></i>
              <span class="bbs-sidebar-label">${item.label}</span>
            </button>
          `;
                }
                const targetAttr = item.external ? ' target="_blank" rel="noopener noreferrer"' : '';
                return `
          <a href="${item.href}" class="bbs-side-link" title="${item.label}"${targetAttr}>
            <i class="${item.icon}"></i>
            <span class="bbs-sidebar-label">${item.label}</span>
          </a>
        `;
            })
            .join('');

        return `
      <aside class="bbs-sidebar" id="bbsSidebar" aria-label="Menú lateral del Dashboard">
        <div>
          <div class="bbs-sidebar-top">
            <div class="bbs-sidebar-brand">
              <span class="bbs-sidebar-brand-icon"><i class="fas fa-columns"></i></span>
              <span class="bbs-sidebar-brand-text">${config.title}</span>
            </div>
            <button type="button" class="bbs-sidebar-toggle" id="bbsSidebarToggle" title="Minimizar / Expandir menú" aria-label="Minimizar o expandir menú lateral">
              <i class="fas fa-chevron-left"></i>
            </button>
          </div>
          <nav class="bbs-sidebar-nav">
            ${navItemsHtml}
          </nav>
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

    function syncActiveTab(wrapper, tabName) {
        if (!tabName) return;
        wrapper.querySelectorAll('.bbs-side-link[data-bbs-tab]').forEach((btn) => {
            btn.classList.toggle('active', btn.getAttribute('data-bbs-tab') === tabName);
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        const hostSection = document.querySelector('section.meetings-page');
        if (!hostSection) return;

        const contextKey = hostSection.dataset.dashContext || 'portal';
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

        wrapper.insertAdjacentHTML('afterbegin', buildSidebarHtml(contextKey));

        const mainArea = document.createElement('div');
        mainArea.className = 'bbs-dash-main';

        while (innerContainer.firstChild) {
            mainArea.appendChild(innerContainer.firstChild);
        }

        wrapper.appendChild(mainArea);
        innerContainer.appendChild(wrapper);

        const toggleCollapse = () => {
            wrapper.classList.toggle('is-collapsed');
            localStorage.setItem(COLLAPSE_STORAGE_KEY, wrapper.classList.contains('is-collapsed') ? '1' : '0');
        };

        document.getElementById('bbsSidebarToggle')?.addEventListener('click', toggleCollapse);
        document.getElementById('bbsSidebarMobileToggle')?.addEventListener('click', toggleCollapse);
        document.getElementById('bbsSidebarBackdrop')?.addEventListener('click', () => {
            wrapper.classList.add('is-collapsed');
            localStorage.setItem(COLLAPSE_STORAGE_KEY, '1');
        });

        // Sincronizar con pestañas existentes (.tab-btn[data-tab])
        const pageTabButtons = hostSection.querySelectorAll('.tab-btn[data-tab]');
        if (pageTabButtons.length) {
            const initialActive = hostSection.querySelector('.tab-btn.active[data-tab]')?.dataset.tab || pageTabButtons[0].dataset.tab;
            syncActiveTab(wrapper, initialActive);

            pageTabButtons.forEach((btn) => {
                btn.addEventListener('click', () => {
                    syncActiveTab(wrapper, btn.dataset.tab);
                });
            });

            wrapper.querySelectorAll('.bbs-side-link[data-bbs-tab]').forEach((sideBtn) => {
                sideBtn.addEventListener('click', () => {
                    const targetTab = sideBtn.getAttribute('data-bbs-tab');
                    const matchingBtn = hostSection.querySelector(`.tab-btn[data-tab="${targetTab}"]`);
                    if (matchingBtn) {
                        matchingBtn.click();
                    }
                    syncActiveTab(wrapper, targetTab);
                    if (window.innerWidth < 768) {
                        wrapper.classList.add('is-collapsed');
                    }
                });
            });
        }

        // Acciones específicas para Editor de Noticias
        wrapper.querySelectorAll('.bbs-side-link[data-bbs-action]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const action = btn.getAttribute('data-bbs-action');
                if (action === 'new-noticia') {
                    document.getElementById('btnLimpiarNoticia')?.click();
                    document.getElementById('noticia_titulo')?.focus();
                } else if (action === 'focus-list') {
                    document.getElementById('noticiasTbody')?.closest('.card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
                if (window.innerWidth < 768) {
                    wrapper.classList.add('is-collapsed');
                }
            });
        });

        // Resaltar anclas en Portal Ejecutivo
        wrapper.querySelectorAll('.bbs-side-link[href^="#sec-"]').forEach((anchor) => {
            anchor.addEventListener('click', () => {
                wrapper.querySelectorAll('.bbs-side-link[href^="#sec-"]').forEach((a) => a.classList.remove('active'));
                anchor.classList.add('active');
                if (window.innerWidth < 768) {
                    wrapper.classList.add('is-collapsed');
                }
            });
        });
    });
})();
