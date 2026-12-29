// assets/js/alumno-dashboard.js
document.addEventListener('DOMContentLoaded', async () => {
  const alertArea = document.getElementById('bbsAlertArea');
  const avisosEl = document.getElementById('bbsAvisosContainer');
  const btnRefresh = document.getElementById('btnRefrescarSesion');

  async function pintar(forceRefresh = false) {
    try {
      const token = typeof obtenerTokenAlumno === 'function' ? obtenerTokenAlumno() : null;

      if (!token) {
        window.location.href = '/login.html'; // ajusta a tu ruta real de login
        return;
      }

      const sesion = await BBSAlumnoUI.initPortal({ token, forceRefresh });

      if (!sesion.es_alumno) {
        alertArea.innerHTML = `
          <div class="alert alert-info">
            Tu cuenta no tiene matrícula de alumno activa. Puedes consultar tus datos generales o cursos/diplomados asociados.
          </div>`;
      } else {
        alertArea.innerHTML = '';
      }

      const r = sesion.resumen || {
        programas_activos: 0,
        cursos_diplomados: (sesion.inscripciones_cursos_diplomados || []).length,
        materias_inscritas: 0,
        saldo_pendiente_total: 0,
        documentos_expediente_pendientes: 0,
        avisos_vigentes: (sesion.avisos || []).length,
      };

      document.getElementById('kpiProgramas').textContent = r.programas_activos ?? 0;
      document.getElementById('kpiCursos').textContent = r.cursos_diplomados ?? 0;
      document.getElementById('kpiMaterias').textContent = r.materias_inscritas ?? 0;
      document.getElementById('kpiSaldo').textContent = BBSAlumnoUI.formatMoney(r.saldo_pendiente_total);
      document.getElementById('kpiDocsAvisos').textContent =
        `${r.documentos_expediente_pendientes ?? 0} / ${r.avisos_vigentes ?? 0}`;

      const avisos = sesion.avisos || [];
      if (!avisos.length) {
        avisosEl.innerHTML = BBSAlumnoUI.emptyState('No hay avisos vigentes por el momento.');
        return;
      }

      avisosEl.innerHTML = avisos.map((a) => `
        <div class="border-bottom pb-3 mb-3">
          <div class="d-flex justify-content-between align-items-start gap-2">
            <h6 class="mb-1 fw-semibold">${BBSAlumnoUI.escapeHtml(a.titulo)}</h6>
            <span class="badge text-bg-secondary">${BBSAlumnoUI.escapeHtml(a.prioridad || 'normal')}</span>
          </div>
          <div class="small text-muted mb-2">Publicado: ${BBSAlumnoUI.formatDate(a.fecha_publicacion)}</div>
          <p class="mb-0 small">${BBSAlumnoUI.escapeHtml(a.contenido)}</p>
        </div>`).join('');
    } catch (err) {
      alertArea.innerHTML = `
        <div class="alert alert-danger">
          No se pudo cargar la sesión del alumno: ${BBSAlumnoUI.escapeHtml(err.message)}
        </div>`;
    }
  }

  btnRefresh?.addEventListener('click', () => pintar(true));
  pintar(false);
});
