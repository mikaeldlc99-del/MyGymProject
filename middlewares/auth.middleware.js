const jwt = require('jsonwebtoken');

function verificarToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Acceso denegado: No se proporcionó token.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, usuarioDecodificado) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido o expirado.' });
    }
    req.usuario = usuarioDecodificado;
    next();
  });
}

function soloAdmin(req, res, next) {
  const rol = (req.usuario.Rol || '').toLowerCase();
  if (rol !== 'admin' && rol !== 'administrador') {
    return res.status(403).json({ error: 'Acceso denegado: Se requiere rol de Administrador.' });
  }
  next();
}

module.exports = { verificarToken, soloAdmin };
