document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('registroForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const errorPasswordEl = document.getElementById('errorPassword');
    const password = document.getElementById('inputPassword')?.value || '';
    const confirmPassword = document.getElementById('confirmPassword')?.value || '';

    if (errorPasswordEl) errorPasswordEl.textContent = '';

    if (password !== confirmPassword) {
      if (errorPasswordEl) {
        errorPasswordEl.textContent = 'Las contraseñas no coinciden.';
      }
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    const payload = {
      nombre: document.getElementById('inputNombre')?.value.trim() || '',
      apellido_paterno: document.getElementById('inputApellido')?.value.trim() || '',
      apellido_materno: '',
      email: document.getElementById('inputEmail')?.value.trim() || '',
      telefono: document.getElementById('inputTelefono')?.value.trim() || '',
      ciudad: document.getElementById('inputCity')?.value.trim() || '',
      estado: document.getElementById('inputState')?.value.trim() || '',
      pais: document.getElementById('inputCountry')?.value || '',
      puesto_actual: document.getElementById('inputJobTitle')?.value.trim() || '',
      empresa_actual: document.getElementById('inputCompany')?.value.trim() || '',
      asunto: document.getElementById('inputAsunto')?.value || '',
      area_estudio: document.getElementById('inputFieldOfStudy')?.value || '',
      linkedin: document.getElementById('inputLinkedIn')?.value.trim() || '',
      // Ajusta plan_id según el catálogo de planes de tu base de datos
      plan_id: 1,
      generacion: 'Cohorte Cero'
    };

    try {
      // Si tu frontend está en otro dominio distinto al backend en Render, pon la URL completa:
      // const url = 'https://boardroom-bs-api.onrender.com/api/registro-alumno-db';
      const url = 'https://boardroom-bs-api.onrender.com/api/registro-alumno-db';

      const res = await fetch(url, {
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
      } else {
        throw new Error(`El servidor devolvió una respuesta vacía (HTTP ${res.status}). Revisa la URL del fetch o los logs del servidor.`);
      }

      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Error HTTP ${res.status} al registrar`);
      }

      alert(`¡Registro listo! Tu matrícula es: ${data.matricula}`);
      form.reset();
    } catch (err) {
      console.error('Error en registro:', err);
      if (errorPasswordEl) {
        errorPasswordEl.textContent = err.message;
      } else {
        alert(err.message);
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
});