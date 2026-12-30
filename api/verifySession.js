// --- MIDDLEWARE DE AUTENTICACIÓN DE SESIÓN ---
const jwt = require('jsonwebtoken');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || typeof secret !== 'string' || secret.trim().length < 16) {
    throw new Error('JWT_SECRET no está configurado o es inseguro en el entorno.');
  }
  return secret.trim();
}

function verifySession(req, res, next) {
  let jwtSecret;
  try {
    jwtSecret = getJwtSecret();
  } catch (err) {
    console.error('Error de configuración de sesión:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Error de configuración de autenticación en el servidor.',
    });
  }

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.setHeader('WWW-Authenticate', 'Bearer realm="BoardroomSession"');
    return res.status(401).json({
      success: false,
      message: 'Acceso no autorizado. Token de sesión no proporcionado.',
    });
  }

  const token = authHeader.slice(7).trim();

  try {
    const decoded = jwt.verify(token, jwtSecret);

    if (!decoded || typeof decoded !== 'object' || !decoded.contactId) {
      return res.status(403).json({
        success: false,
        message: 'Token de sesión inválido.',
      });
    }

    if (decoded.purpose === 'password_reset') {
      return res.status(403).json({
        success: false,
        message: 'Token no válido para esta operación.',
      });
    }

    req.user = {
      contactId: String(decoded.contactId).trim(),
      email: decoded.email ? String(decoded.email).trim().toLowerCase() : null,
      user_role: decoded.user_role || decoded.rol || decoded.role || null,
      is_staff: Boolean(decoded.is_staff),
      es_alcance_global: Boolean(decoded.es_alcance_global),
      franquicia_id: decoded.franquicia_id || null,
      rol_id: decoded.rol_id ?? null,
      usuario_id: decoded.usuario_id || null,
      persona_id: decoded.persona_id || null,
    };

    return next();
  } catch (error) {
    res.setHeader('WWW-Authenticate', 'Bearer realm="BoardroomSession", error="invalid_token"');
    return res.status(401).json({
      success: false,
      message: 'Tu sesión ha expirado o es inválida. Inicia sesión nuevamente.',
    });
  }
}

module.exports = verifySession;
