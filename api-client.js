import { obtenerReferido } from './referral-tracker.js';

export class EscuelaApi {
  constructor({ baseUrl = '', apiKey = '', token = '' } = {}) {
    this.baseUrl = String(baseUrl || '').replace(/\/+$/, '');
    this.apiKey = apiKey || '';
    this.token = token || '';
  }

  setToken(token) {
    this.token = token || '';
  }

  setApiKey(apiKey) {
    this.apiKey = apiKey || '';
  }

  async call(endpoint, { method = 'GET', body = null } = {}) {
    const headers = {
      'Content-Type': 'application/json',
    };

    if (this.apiKey) {
      headers['x-api-key'] = this.apiKey;
    }
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const resp = await fetch(url, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
    });

    const json = await resp.json().catch(() => ({}));
    if (!resp.ok || json.ok === false) {
      throw new Error(json.error || json.message || `Error HTTP ${resp.status}`);
    }
    return json;
  }

  // --- HUBSPOT & INSCRIPCIÓN ---
  syncLead(payload) {
    const ref = payload.codigo_referido || obtenerReferido() || null;
    return this.call('/api/hubspot/sync-lead', {
      method: 'POST',
      body: {
        ...payload,
        codigo_referido: ref,
        fuente_origen: payload.fuente_origen || (ref ? 'Alianza / Referido' : 'Portal Web'),
      },
    });
  }

  getHubspotLogs(limit = 50) {
    return this.call(`/api/hubspot/logs?limit=${encodeURIComponent(limit)}`);
  }

  // --- ACADÉMICO, RVOE Y CALIFICACIONES ---
  getProgramasRvoe() {
    return this.call('/api/academico/programas-rvoe');
  }

  crearPrograma(payload) {
    return this.call('/api/academico/programas', { method: 'POST', body: payload });
  }

  crearRvoe(payload) {
    return this.call('/api/academico/rvoes', { method: 'POST', body: payload });
  }

  crearPlanEstudio(payload) {
    return this.call('/api/academico/planes-estudio', { method: 'POST', body: payload });
  }

  crearMateria(payload) {
    return this.call('/api/academico/materias', { method: 'POST', body: payload });
  }

  setCalificacion(payload) {
    return this.call('/api/academico/calificaciones', { method: 'POST', body: payload });
  }

  getKardex(inscripcionId) {
    return this.call(`/api/academico/kardex/${encodeURIComponent(inscripcionId)}`);
  }

  // --- CLASES, DOCENTES Y VOTACIONES ---
  getDocentes() {
    return this.call('/api/clases/docentes');
  }

  getGrupos() {
    return this.call('/api/clases/grupos');
  }

  crearGrupo(payload) {
    return this.call('/api/clases/grupos', { method: 'POST', body: payload });
  }

  asignarDocenteGrupo(grupoId, payload) {
    return this.call(`/api/clases/grupos/${encodeURIComponent(grupoId)}/asignar-docente`, {
      method: 'POST',
      body: payload,
    });
  }

  inscribirAlumnoGrupo(grupoId, payload) {
    return this.call(`/api/clases/grupos/${encodeURIComponent(grupoId)}/alumnos`, {
      method: 'POST',
      body: payload,
    });
  }

  votarDocente(payload) {
    return this.call('/api/clases/votaciones-docente', {
      method: 'POST',
      body: payload,
    });
  }

  getResumenVotacionesDocente() {
    return this.call('/api/clases/votaciones-docente/resumen');
  }

  // --- EXPEDIENTE SEP ---
  initExpediente(inscripcionId) {
    return this.call(`/api/expediente/${encodeURIComponent(inscripcionId)}/inicializar`, {
      method: 'POST',
    });
  }

  updateDocumento(expedienteId, payload) {
    return this.call(`/api/expediente/${encodeURIComponent(expedienteId)}`, {
      method: 'PATCH',
      body: payload,
    });
  }

  // --- FINANZAS Y PAGOS ---
  generarCargos(payload) {
    return this.call('/api/finanzas/generar-cargos', { method: 'POST', body: payload });
  }

  getCargos(inscripcionId) {
    return this.call(`/api/finanzas/cargos/${encodeURIComponent(inscripcionId)}`);
  }

  registrarPago(payload) {
    return this.call('/api/finanzas/pagos', { method: 'POST', body: payload });
  }

  // --- ALIANZAS Y COMISIONES ---
  getAliados() {
    return this.call('/api/alianzas');
  }

  createAliado(payload) {
    return this.call('/api/alianzas', { method: 'POST', body: payload });
  }

  getComisiones({ aliadoId = '', estatus = '' } = {}) {
    const q = new URLSearchParams();
    if (aliadoId) q.set('aliado_id', aliadoId);
    if (estatus) q.set('estatus', estatus);
    return this.call(`/api/alianzas/comisiones${q.toString() ? `?${q.toString()}` : ''}`);
  }

  aprobarComisiones(fechaCorte = '') {
    return this.call('/api/alianzas/comisiones/aprobar-disponibles', {
      method: 'POST',
      body: fechaCorte ? { fecha_corte: fechaCorte } : {},
    });
  }

  liquidarComisiones(payload) {
    return this.call('/api/alianzas/comisiones/liquidar', { method: 'POST', body: payload });
  }

  getReferidosAliado(aliadoId, { estatusInscripcion = '', estatusComision = '' } = {}) {
    if (!aliadoId) {
      throw new Error('Se requiere aliadoId');
    }
    const q = new URLSearchParams();
    if (estatusInscripcion) q.set('estatus_inscripcion', estatusInscripcion);
    if (estatusComision) q.set('estatus_comision', estatusComision);
    const query = q.toString() ? `?${q.toString()}` : '';
    return this.call(`/api/alianzas/${encodeURIComponent(aliadoId)}/referidos${query}`);
  }
}