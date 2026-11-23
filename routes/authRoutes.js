const express = require('express');
const router = express.Router();
const { registerUser, loginUser } = require('../controllers/authController');
const { protect, soloAdmin } = require('../middleware/authMiddleware');

// Unica ruta realmente publica: sin ella nadie podria entrar.
router.post('/login', loginUser);

/**
 * Crear usuarios es cosa de un administrador.
 *
 * Estaba abierto "para el arranque inicial" y asi se quedo: cualquiera podia
 * crearse una cuenta contra la API y, con ella, un token valido para todo lo
 * demas. El primer administrador se crea con scripts/seedAdmin.js desde el
 * servidor, no por HTTP.
 */
router.post('/register', protect, soloAdmin, registerUser);

module.exports = router;
