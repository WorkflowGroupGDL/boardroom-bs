(async function () {
    const API_BASE = "https://boardroom-bs-api.onrender.com";
    const STORAGE_KEY = "bbs_verified_utm_source";
    const EXPECTED_SOURCE = "trantiaxbbs";

    const params = new URLSearchParams(window.location.search);
    const hasUrlParam = params.has("utm_source");
    const endpoint = hasUrlParam
        ? `${API_BASE}/api/utm/validate?utm_source=${encodeURIComponent(params.get("utm_source"))}`
        : `${API_BASE}/api/utm/validate`;

    try {
        const response = await fetch(endpoint, {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error(`Error HTTP ${response.status}`);
        }

        const data = await response.json();

        if (data.valid && data.utm_source === EXPECTED_SOURCE) {
            sessionStorage.setItem(STORAGE_KEY, EXPECTED_SOURCE);
            window.BBS_UTM = { isValid: true, utm_source: EXPECTED_SOURCE };
        } else {
            sessionStorage.removeItem(STORAGE_KEY);
            window.BBS_UTM = { isValid: false, utm_source: null };
        }
    } catch (error) {
        // Respaldo local en caso de fallo temporal de red con el servicio en Render
        console.warn("Fallo al consultar API en Render, usando respaldo local:", error);
        const urlSource = params.get("utm_source")?.trim().toLowerCase();

        if (hasUrlParam) {
            if (urlSource === EXPECTED_SOURCE) {
                sessionStorage.setItem(STORAGE_KEY, EXPECTED_SOURCE);
            } else {
                sessionStorage.removeItem(STORAGE_KEY);
            }
        }

        const stored = sessionStorage.getItem(STORAGE_KEY) === EXPECTED_SOURCE;
        window.BBS_UTM = {
            isValid: stored,
            utm_source: stored ? EXPECTED_SOURCE : null
        };
    }
})();