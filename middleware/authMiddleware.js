const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Exige un usuario con sesion iniciada.
 *
 * POR QUE EXISTE
 *
 * Las rutas se montaron con un `// TODO: Add middleware` que nunca se cumplio.
 * Durante meses la API respondio a cualquiera sin credenciales: un GET a
 * /api/sales devolvia las 5.719 ventas con nombres de clientes y ganancias, y
 * /api/products los 1.090 productos con precio de costo y distribuidor. POST,
 * PUT y DELETE estaban igual de abiertos, asi que se podian crear o borrar
 * ventas desde fuera.
 *
 * El frontend ya enviaba `Authorization: Bearer <token>` en todas sus
 * llamadas; lo unico que faltaba era comprobarlo aqui.
 */
const protect = async (req, res, next) => {
    const cabecera = req.headers.authorization || '';

    if (!cabecera.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'No autorizado: falta el token' });
    }

    const token = cabecera.slice(7).trim();
    if (!token) {
        return res.status(401).json({ message: 'No autorizado: falta el token' });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);

        // Se carga el usuario en cada peticion a proposito. Los tokens no
        // caducan, asi que esta es la via para cortar un acceso: al borrar la
        // cuenta, su token deja de servir en la siguiente peticion.
        const user = await User.findById(payload.id).select('-password');
        if (!user) {
            return res.status(401).json({ message: 'No autorizado: la cuenta ya no existe' });
        }

        req.user = user;
        next();
    } catch {
        // Token manipulado, o firmado con un JWT_SECRET anterior. El cliente lo
        // traduce en cerrar sesion y volver al login.
        return res.status(401).json({ message: 'No autorizado: token inválido' });
    }
};

/** Restringe una ruta a los roles indicados. Usar siempre despues de `protect`. */
const permitir = (...roles) => (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: 'No autorizado' });
    }
    if (!roles.includes(req.user.role)) {
        return res.status(403).json({ message: 'Tu rol no tiene permiso para esta acción' });
    }
    next();
};

const soloAdmin = permitir('admin');

module.exports = { protect, permitir, soloAdmin };
