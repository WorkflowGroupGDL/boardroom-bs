(() => {
    const scriptEl = document.currentScript;
    const feedType = (scriptEl?.dataset.feedType || 'noticias').toLowerCase();
    const limit = Number(scriptEl?.dataset.limit || 6);
  
    const apiBase =
      typeof window.API_BASE_URL === 'string' && window.API_BASE_URL
        ? window.API_BASE_URL
        : window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:3000'
        : 'https://boardroom-bs-api.onrender.com';
  
    // Ajusta estos endpoints si tu backend expone otras rutas para noticias y newsletters
    const endpointMap = {
      noticias: '/api/noticias',
      newsletters: '/api/newsletters',
    };
  
    const container = document.getElementById('feed-container');
    const sentinel = document.getElementById('feed-sentinel');
    const spinner = document.getElementById('feed-spinner');
    const statusEl = document.getElementById('feed-status');
  
    if (!container || !sentinel) return;
  
    let page = 1;
    let isLoading = false;
    let hasMore = true;
  
    function escapeHtml(str = '') {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  
    function formatFecha(fecha) {
      if (!fecha) return '';
      const d = new Date(fecha);
      if (Number.isNaN(d.getTime())) return String(fecha);
      return d.toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    }
  
    function normalizeItem(item) {
      return {
        id: item.id || item.noticia_id || item.newsletter_id || item.publicacion_id || '',
        titulo: item.titulo || item.asunto || item.nombre || 'Publicación',
        resumen: item.resumen || item.descripcion || item.extracto || item.contenido || '',
        imagen: item.imagen_url || item.portada_url || item.imagen || '',
        url: item.url || item.enlace || item.archivo_url || '',
        fecha: item.fecha_publicacion || item.published_at || item.created_at || '',
        categoria: item.categoria || item.etiqueta || (feedType === 'newsletters' ? 'Newsletter' : 'Noticia'),
      };
    }
  
    function renderItems(items) {
      const fragment = document.createDocumentFragment();
  
      items.forEach((raw) => {
        const item = normalizeItem(raw);
        const col = document.createElement('div');
        col.className = 'col-md-6 col-lg-4';
  
        const imgHtml = item.imagen
          ? `<img src="${escapeHtml(item.imagen)}" alt="${escapeHtml(item.titulo)}" class="db-feed-img" loading="lazy">`
          : '';
  
        const resumenCorto =
          item.resumen.length > 160 ? `${item.resumen.slice(0, 160).trim()}...` : item.resumen;
  
        const linkHtml = item.url
          ? `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-primary mt-auto align-self-start">Leer más</a>`
          : '';
  
        col.innerHTML = `
          <article class="db-feed-card p-3">
            ${imgHtml}
            <div class="pt-3 d-flex flex-column flex-grow-1">
              <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
                <span class="badge bg-light text-dark border">${escapeHtml(item.categoria)}</span>
                <small class="text-muted">${escapeHtml(formatFecha(item.fecha))}</small>
              </div>
              <h3 class="h6 fw-bold mb-2">${escapeHtml(item.titulo)}</h3>
              <p class="small text-muted mb-3">${escapeHtml(resumenCorto)}</p>
              ${linkHtml}
            </div>
          </article>
        `;
  
        fragment.appendChild(col);
      });
  
      container.appendChild(fragment);
    }
  
    async function loadNextPage() {
      if (isLoading || !hasMore) return;
      isLoading = true;
      spinner?.classList.remove('d-none');
      if (statusEl) statusEl.textContent = 'Cargando más elementos...';
  
      try {
        const basePath = endpointMap[feedType] || endpointMap.noticias;
        const url = `${apiBase}${basePath}?page=${page}&limit=${limit}`;
        const res = await fetch(url);
  
        if (!res.ok) {
          throw new Error(`Error al consultar ${feedType} (HTTP ${res.status})`);
        }
  
        const payload = await res.json();
        const rows = Array.isArray(payload)
          ? payload
          : payload.data || payload.items || payload.rows || payload.noticias || payload.newsletters || [];
  
        if (!rows.length) {
          hasMore = false;
          if (statusEl) {
            statusEl.textContent =
              page === 1 ? 'No hay registros disponibles por el momento.' : 'Has visto todo el contenido disponible.';
          }
          observer.disconnect();
          return;
        }
  
        renderItems(rows);
        page += 1;
  
        if (rows.length < limit || (payload.hasMore === false)) {
          hasMore = false;
          if (statusEl) statusEl.textContent = 'Has visto todo el contenido disponible.';
          observer.disconnect();
        } else if (statusEl) {
          statusEl.textContent = 'Desplázate hacia abajo para cargar más';
        }
      } catch (err) {
        console.error('Error en scroll infinito:', err);
        if (statusEl) statusEl.textContent = 'No se pudieron cargar los registros en este momento.';
      } finally {
        isLoading = false;
        spinner?.classList.add('d-none');
      }
    }
  
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadNextPage();
        }
      },
      { rootMargin: '200px' }
    );
  
    document.addEventListener('DOMContentLoaded', () => {
      loadNextPage();
      observer.observe(sentinel);
    });
  })();