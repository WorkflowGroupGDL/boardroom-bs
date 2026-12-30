// assets/js/alumno-layout.js
const BBSAlumnoUI = (() => {
  // const NAV_ITEMS = [
  //   { href: '/alumno/index.html', label: 'Resumen', icon: 'bi-speedometer2', soloAlumno: false },
  //   { href: '/alumno/programas.html', label: 'Mis programas', icon: 'bi-mortarboard', soloAlumno: false },
  //   { href: '/alumno/materias.html', label: 'Materias y horarios', icon: 'bi-calendar3', soloAlumno: true },
  //   { href: '/alumno/kardex.html', label: 'Kárdex y avance', icon: 'bi-journal-check', soloAlumno: true },
  //   { href: '/alumno/finanzas.html', label: 'Estado de cuenta', icon: 'bi-wallet2', soloAlumno: true },
  //   { href: '/alumno/expediente.html', label: 'Expediente y trámites', icon: 'bi-folder2-open', soloAlumno: true },
  //   { href: '/alumno/perfil.html', label: 'Perfil y referidos', icon: 'bi-person-badge', soloAlumno: false },
  // ];

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatMoney(amount, currency = 'MXN') {
    const num = Number(amount ?? 0);
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(num) ? num : 0);
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' }).format(d);
  }

  function nombreCompleto(persona = {}) {
    return [persona.nombre, persona.apellido_paterno, persona.apellido_materno]
      .filter(Boolean)
      .join(' ') || 'Usuario';
  }

  function renderNav(sesion, currentPath = window.location.pathname) {
    const navEl = document.getElementById('bbsAlumnoNav');
    if (!navEl) return;

    const esAlumno = Boolean(sesion?.es_alumno);
    navEl.innerHTML = NAV_ITEMS.map((item) => {
      const active = currentPath.endsWith(item.href) ? 'active fw-semibold' : 'text-dark';
      const disabled = item.soloAlumno && !esAlumno;
      if (disabled) {
        return `
          <span class="nav-link text-muted opacity-50 d-flex align-items-center gap-2" title="Disponible para cuentas con matrícula de alumno">
            <i class="bi ${item.icon}"></i>
            <span>${item.label}</span>
          </span>`;
      }
      return `
        <a class="nav-link ${active} d-flex align-items-center gap-2" href="${item.href}">
          <i class="bi ${item.icon}"></i>
          <span>${item.label}</span>
        </a>`;
    }).join('');
  }

  function renderHeader(sesion) {
    const p = sesion?.persona || {};
    const roles = (sesion?.roles || []).map((r) => r.rol).filter(Boolean);

    const elNombre = document.getElementById('bbsHeaderNombre');
    const elMeta = document.getElementById('bbsHeaderMeta');
    const elRoles = document.getElementById('bbsHeaderRoles');

    if (elNombre) elNombre.textContent = nombreCompleto(p);
    if (elMeta) {
      const parts = [p.franquicia_nombre, p.matricula ? `Matrícula: ${p.matricula}` : null].filter(Boolean);
      elMeta.textContent = parts.join(' · ') || p.email_personal || '';
    }
    if (elRoles) {
      const badges = [
        sesion?.es_alumno
          ? '<span class="badge text-bg-success">Alumno</span>'
          : '<span class="badge text-bg-secondary">Sin matrícula de alumno</span>',
        ...roles.map((r) => `<span class="badge text-bg-light border text-dark">${escapeHtml(r)}</span>`),
      ];
      elRoles.innerHTML = badges.join(' ');
    }
  }

  function emptyState(message) {
    return `<div class="text-center text-muted py-4 small">${escapeHtml(message)}</div>`;
  }

  async function initPortal({ token, testPersonaId, testEmail, forceRefresh = false } = {}) {
    let sesion = !forceRefresh ? obtenerSesionCacheada() : null;
    if (!sesion) {
      sesion = await cargarSesionAlumno({ token, testPersonaId, testEmail });
    }
    renderHeader(sesion);
    renderNav(sesion);
    return sesion;
  }

  return {
    escapeHtml,
    formatMoney,
    formatDate,
    nombreCompleto,
    renderNav,
    renderHeader,
    emptyState,
    initPortal,
  };
})();
