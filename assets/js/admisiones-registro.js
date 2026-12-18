(() => {
  const API_BASE_URL =
    window.BOARDROOM_API_URL ||
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://localhost:3000/api'
      : 'https://boardroom-bs-api.onrender.com/api');

  const programMetaByKey = {
    frontline: {
      key: 'frontline',
      match: /frontline|supervisor/i,
      title: 'Frontline Leadership Excellence',
      duration: 'Duración: 6 meses',
      modality: 'Modalidad: Online en vivo',
      focus:
        'Desarrolla liderazgo operativo, comunicación, delegación y seguimiento para supervisores y líderes de primera línea.'
    },
    execution: {
      key: 'execution',
      match: /execution|gerent|mando/i,
      title: 'Strategic Execution & People Leadership',
      duration: 'Duración: 9 meses',
      modality: 'Modalidad: Online en vivo',
      focus:
        'Conecta estrategia, KPIs, coordinación entre áreas y desarrollo de equipos para gerentes y mandos medios.'
    },
    strategic: {
      key: 'strategic',
      match: /strategic|director|boardroom/i,
      title: 'Boardroom Strategic Leadership Program™',
      duration: 'Duración: 12 meses',
      modality: 'Modalidad: Online en vivo',
      focus:
        'Fortalece el criterio directivo, la toma de decisiones bajo presión y la transformación sostenible para alta dirección y empresarios.'
    }
  };

  function getUrlParams() {
    const params = new URLSearchParams(window.location.search);
    return {
      utm_source: params.get('utm_source') || params.get('ref') || '',
      utm_medium: params.get('utm_medium') || '',
      utm_campaign: params.get('utm_campaign') || '',
      codigo_alianza: params.get('codigo_alianza') || params.get('alianza') || '',
      codigo: params.get('codigo') || ''
    };
  }

  function showFormAlert(type, htmlMessage) {
    const alertEl = document.getElementById('registroStatusAlert');
    if (!alertEl) return;
    alertEl.className = `alert alert-${type} mt-3 mb-0`;
    alertEl.innerHTML = htmlMessage;
    alertEl.classList.remove('d-none');
  }

  function hideFormAlert() {
    const alertEl = document.getElementById('registroStatusAlert');
    if (!alertEl) return;
    alertEl.classList.add('d-none');
    alertEl.innerHTML = '';
  }

  function resetTurnstile() {
    try {
      if (window.turnstile && typeof window.turnstile.reset === 'function') {
        window.turnstile.reset();
      }
    } catch (_) {}
  }

  function getTurnstileToken(form) {
    const input = form.querySelector('[name="cf-turnstile-response"]');
    if (input && input.value) return input.value.trim();
    try {
      if (window.turnstile && typeof window.turnstile.getResponse === 'function') {
        const t = window.turnstile.getResponse();
        if (t) return String(t).trim();
      }
    } catch (_) {}
    return '';
  }

  function updateSummaryBox(keyOrLabel) {
    const key = programMetaByKey[keyOrLabel]
      ? keyOrLabel
      : Object.keys(programMetaByKey).find((k) => programMetaByKey[k].match.test(String(keyOrLabel || ''))) ||
        'frontline';

    const info = programMetaByKey[key];
    const titleEl = document.getElementById('summaryProgramTitle');
    const durationEl = document.getElementById('summaryDuration');
    const modalityEl = document.getElementById('summaryModality');
    const focusEl = document.getElementById('summaryProgramFocus');
    const mensajeEl = document.getElementById('inputMensaje');

    if (titleEl) titleEl.textContent = info.title;
    if (durationEl) durationEl.innerHTML = `<i class="far fa-clock me-1"></i> ${info.duration}`;
    if (modalityEl) modalityEl.innerHTML = `<i class="fas fa-video me-1"></i> ${info.modality}`;
    if (focusEl) focusEl.textContent = info.focus;
    if (mensajeEl) {
      mensajeEl.value = `Solicitud de admisión en Boardroom Business School - Programa: ${info.title}`;
    }
  }

  function syncPlanSelectByProgramKey(key) {
    const planSelect = document.getElementById('inputPlanEstudio');
    const meta = programMetaByKey[key];
    if (!planSelect || !meta) return;

    const matchedOption = Array.from(planSelect.options).find((opt) =>
      meta.match.test(opt.textContent || '')
    );
    if (matchedOption) {
      planSelect.value = matchedOption.value;
    }
  }

  async function cargarCatalogos() {
    const planSelect = document.getElementById('inputPlanEstudio');
    const cicloSelect = document.getElementById('inputCicloEscolar');
    if (!planSelect || !cicloSelect) return;

    try {
      const res = await fetch(`${API_BASE_URL}/personas/catalogo-inscripcion`);
      const rawText = await res.text();
      const json = rawText ? JSON.parse(rawText) : {};

      if (!res.ok || !json.ok || !json.data) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }

      const planes = Array.isArray(json.data.planes) ? json.data.planes : [];
      const ciclos = Array.isArray(json.data.ciclos) ? json.data.ciclos : [];

      planSelect.innerHTML = '<option value="" disabled selected hidden>Selecciona un programa...*</option>';
      planes.forEach((plan) => {
        const opt = document.createElement('option');
        opt.value = String(plan.plan_id);
        opt.textContent = plan.nombre_plan || plan.clave_plan || `Plan ${plan.plan_id}`;
        opt.dataset.clavePlan = plan.clave_plan || '';
        planSelect.appendChild(opt);
      });

      cicloSelect.innerHTML = '<option value="" disabled selected hidden>Selecciona una cohorte / ciclo...*</option>';
      ciclos.forEach((ciclo) => {
        const opt = document.createElement('option');
        opt.value = String(ciclo.ciclo_id);
        opt.textContent = ciclo.nombre_ciclo || ciclo.codigo_ciclo || `Ciclo ${ciclo.ciclo_id}`;
        opt.dataset.codigoCiclo = ciclo.codigo_ciclo || ciclo.nombre_ciclo || '';
        cicloSelect.appendChild(opt);
      });

      if (planes.length > 0 && !planSelect.value) {
        planSelect.value = String(planes[0].plan_id);
        updateSummaryBox(planes[0].nombre_plan);
      }
      if (ciclos.length > 0 && !cicloSelect.value) {
        cicloSelect.value = String(ciclos[0].ciclo_id);
      }
    } catch (err) {
      console.warn('Catálogo no disponible desde API, usando opciones de respaldo:', err.message);
      planSelect.innerHTML = `
        <option value="" disabled selected hidden>Selecciona un programa...*</option>
        <option value="1">Frontline Leadership Excellence</option>
        <option value="2">Strategic Execution &amp; People Leadership</option>
        <option value="3">Boardroom Strategic Leadership Program™</option>
      `;
      cicloSelect.innerHTML = `
        <option value="" disabled selected hidden>Selecciona una cohorte / ciclo...*</option>
        <option value="1" data-codigo-ciclo="2027-1">Cohorte 2027-1 (Febrero 2027)</option>
      `;
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const yearEl = document.getElementById('current-year');
    if (yearEl) {
      yearEl.textContent = new Date().getFullYear();
    }

    const urlParams = getUrlParams();
    const codigoAlianzaInput = document.getElementById('inputCodigoAlianza');
    const utmSourceInput = document.getElementById('inputUtmSource');
    if (codigoAlianzaInput && (urlParams.codigo_alianza || urlParams.codigo)) {
      codigoAlianzaInput.value = urlParams.codigo_alianza || urlParams.codigo;
    }
    if (utmSourceInput && urlParams.utm_source) {
      utmSourceInput.value = urlParams.utm_source;
    }

    await cargarCatalogos();

    const planSelect = document.getElementById('inputPlanEstudio');
    if (planSelect) {
      planSelect.addEventListener('change', () => {
        const selectedText = planSelect.options[planSelect.selectedIndex]?.textContent || '';
        updateSummaryBox(selectedText);
      });
    }

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.select-program-btn');
      if (!btn) return;

      const key = btn.getAttribute('data-program');
      updateSummaryBox(key);
      syncPlanSelectByProgramKey(key);

      const targetEl =
        document.getElementById('solicitud-inscripcion') ||
        document.getElementById('registroForm') ||
        document.getElementById('contact');

      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    const form = document.getElementById('registroForm');
    if (!form) return;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hideFormAlert();

      const errorPasswordEl = document.getElementById('errorPassword');
      if (errorPasswordEl) errorPasswordEl.textContent = '';

      const email = document.getElementById('inputEmail')?.value?.trim().toLowerCase() || '';
      const password = document.getElementById('inputPassword')?.value || '';
      const confirmPassword = document.getElementById('confirmPassword')?.value || '';
      const planId = Number(document.getElementById('inputPlanEstudio')?.value);
      const cicloIngresoId = Number(document.getElementById('inputCicloEscolar')?.value);
      const consentimientoDatosEl = document.getElementById('consentimientoDatos');
      const consentimientoMarketingEl = document.getElementById('consentimientoMarketing');

      if (!email) {
        showFormAlert('danger', 'Por favor ingresa un correo electrónico válido.');
        return;
      }

      if (!planId || !cicloIngresoId) {
        showFormAlert('danger', 'Por favor selecciona un programa y una cohorte / ciclo válidos.');
        return;
      }

      if (password !== confirmPassword) {
        if (errorPasswordEl) {
          errorPasswordEl.textContent = 'Las contraseñas no coinciden.';
        }
        showFormAlert('danger', 'Por favor verifica que ambas contraseñas sean idénticas.');
        return;
      }

      if (consentimientoDatosEl && !consentimientoDatosEl.checked) {
        showFormAlert(
          'danger',
          'Debes autorizar el tratamiento de tus datos personales para continuar.'
        );
        return;
      }

      const turnstileToken = getTurnstileToken(form);
      const cicloSelect = document.getElementById('inputCicloEscolar');
      const cicloOpt = cicloSelect?.options[cicloSelect.selectedIndex];
      const cohorteTexto =
        document.getElementById('inputCohorte')?.value?.trim() ||
        cicloOpt?.dataset?.codigoCiclo ||
        cicloOpt?.textContent?.trim() ||
        null;

      const linkedinUrl = document.getElementById('inputLinkedIn')?.value?.trim() || '';
      const asunto = document.getElementById('inputAsunto')?.value?.trim() || 'Admisión';
      const notaUsuario = document.getElementById('inputNotas')?.value?.trim() || '';
      const notasCombinadas = [
        `Asunto: ${asunto}`,
        linkedinUrl ? `LinkedIn: ${linkedinUrl}` : '',
        notaUsuario
      ]
        .filter(Boolean)
        .join(' | ');

      const codigoAlianza =
        document.getElementById('inputCodigoAlianza')?.value?.trim() ||
        urlParams.codigo_alianza ||
        urlParams.codigo ||
        null;

      // const utmSource =
      //   document.getElementById('inputUtmSource')?.value?.trim() ||
      //   urlParams.utm_source ||
      //   null;
      
      //   const sesionRef = typeof window.getSesionReferido === 'function'
      //   ? window.getSesionReferido()
      //   : { codigo_referido: null, utm_source: null };

      // const payload = {
      //   nombre: document.getElementById('inputNombre')?.value?.trim() || '',
      //   apellido_paterno: document.getElementById('inputApellidoPaterno')?.value?.trim() || '',
      //   apellido_materno: document.getElementById('inputApellidoMaterno')?.value?.trim() || null,
      //   email,
      //   password,
      //   telefono: document.getElementById('inputTelefono')?.value?.trim() || '',
      //   ciudad: document.getElementById('inputCity')?.value?.trim() || '',
      //   estado: document.getElementById('inputState')?.value?.trim() || '',
      //   pais: document.getElementById('inputCountry')?.value || 'Mexico',
      //   curp: document.getElementById('inputCurp')?.value?.trim().toUpperCase() || null,
      //   rfc: document.getElementById('inputRfc')?.value?.trim().toUpperCase() || null,
      //   tipo_persona: document.getElementById('inputTipoPersona')?.value || null,
      //   fuente_origen: 'admisiones_web',
      //   rol_principal: 'alumno',
      //   notas: notasCombinadas || null,
      //   plan_id: planId,
      //   ciclo_ingreso_id: cicloIngresoId,
      //   cohorte: cohorteTexto,
      //   generacion: cohorteTexto,
      //   grado_academico_previo:
      //     document.getElementById('inputGradoPrevio')?.value?.trim() || null,
      //   institucion_procedencia:
      //     document.getElementById('inputInstitucionPrevio')?.value?.trim() || null,
      //   empresa_actual: document.getElementById('inputCompany')?.value?.trim() || null,
      //   puesto_actual: document.getElementById('inputJobTitle')?.value?.trim() || null,
      //   utm_source: utmSource,
      //   codigo_referido: utmSource || codigoAlianza || null,
      //   utm_medium: urlParams.utm_medium || 'web_admisiones',
      //   utm_campaign: urlParams.utm_campaign || 'admisiones_2027',
      //   codigo_alianza: codigoAlianza,
      //   consentimiento_datos: consentimientoDatosEl ? consentimientoDatosEl.checked : true,
      //   consentimiento_marketing: consentimientoMarketingEl ? consentimientoMarketingEl.checked : false,
      //   captchaToken: turnstileToken || null,
      //   cf_turnstile_response: turnstileToken || null
      // };

      const sesionRef =
        typeof window.getSesionReferido === 'function'
          ? window.getSesionReferido()
          : {
              codigo_referido: window.BBS_CODIGO_REFERIDO || null,
              utm_source: window.BBS_UTM_SOURCE || null
      };

      const utmDataSesion =
        typeof window.getUtmData === 'function'
          ? window.getUtmData()
          : {};

      const utmSource =
        document.getElementById('inputUtmSource')?.value?.trim() ||
        urlParams.utm_source ||
        sesionRef.utm_source ||
        null;

      const codigoReferidoFinal =
        document.getElementById('inputCodigoReferido')?.value?.trim() ||
        urlParams.codigo_referido ||
        urlParams.ref ||
        sesionRef.codigo_referido ||
        utmSource ||
        codigoAlianza ||
        null;

      const codigoAlianzaFinal =
        codigoAlianza ||
        urlParams.alianza ||
        sesionRef.codigo_referido ||
        null;

      const payload = {
        nombre: document.getElementById('inputNombre')?.value?.trim() || '',
        apellido_paterno: document.getElementById('inputApellidoPaterno')?.value?.trim() || '',
        apellido_materno: document.getElementById('inputApellidoMaterno')?.value?.trim() || null,
        email,
        password,
        telefono: document.getElementById('inputTelefono')?.value?.trim() || '',
        ciudad: document.getElementById('inputCity')?.value?.trim() || '',
        estado: document.getElementById('inputState')?.value?.trim() || '',
        pais: document.getElementById('inputCountry')?.value || 'Mexico',
        curp: document.getElementById('inputCurp')?.value?.trim().toUpperCase() || null,
        rfc: document.getElementById('inputRfc')?.value?.trim().toUpperCase() || null,
        tipo_persona: document.getElementById('inputTipoPersona')?.value || null,
        fuente_origen: 'admisiones_web',
        rol_principal: 'alumno',
        notas: notasCombinadas || null,
        plan_id: planId,
        ciclo_ingreso_id: cicloIngresoId,
        cohorte: cohorteTexto,
        generacion: cohorteTexto,
        grado_academico_previo:
          document.getElementById('inputGradoPrevio')?.value?.trim() || null,
        institucion_procedencia:
          document.getElementById('inputInstitucionPrevio')?.value?.trim() || null,
        empresa_actual: document.getElementById('inputCompany')?.value?.trim() || null,
        puesto_actual: document.getElementById('inputJobTitle')?.value?.trim() || null,
        utm_source: utmSource,
        codigo_referido: codigoReferidoFinal,
        utm_medium: urlParams.utm_medium || utmDataSesion.utm_medium || 'web_admisiones',
        utm_campaign: urlParams.utm_campaign || utmDataSesion.utm_campaign || 'admisiones_2027',
        codigo_alianza: codigoAlianzaFinal,
        consentimiento_datos: consentimientoDatosEl ? consentimientoDatosEl.checked : true,
        consentimiento_marketing: consentimientoMarketingEl ? consentimientoMarketingEl.checked : false,
        captchaToken: turnstileToken || null,
        cf_turnstile_response: turnstileToken || null
      };


      const submitBtn = document.getElementById('btnSubmitAdmision');
      const originalBtnText = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML =
          '<span class="spinner-border spinner-border-sm me-2"></span>Enviando solicitud...';
      }

      try {
        const res = await fetch(`${API_BASE_URL}/personas/registro-alumno-db`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const rawText = await res.text();
        let data = {};
        if (rawText) {
          try {
            data = JSON.parse(rawText);
          } catch {
            throw new Error(`El servidor respondió sin JSON válido (HTTP ${res.status}): ${rawText.slice(0, 150)}`);
          }
        }

        if (!res.ok || !data.ok) {
          throw new Error(data.error || `No se pudo completar el registro (HTTP ${res.status}).`);
        }

        showFormAlert(
          'success',
          `<strong>¡Solicitud recibida con éxito!</strong> Tu matrícula provisional es <strong>${data.matricula || 'asignada'}</strong>. Un asesor académico te contactará en menos de 24 horas hábiles.`
        );
        form.reset();
        resetTurnstile();
        await cargarCatalogos();
      } catch (err) {
        console.error('Error en admisiones:', err);
        resetTurnstile();
        showFormAlert(
          'danger',
          `<strong>No pudimos procesar tu solicitud:</strong> ${err.message || 'Intenta nuevamente o escríbenos por WhatsApp.'}`
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnText;
        }
      }
    });
  });
})();
