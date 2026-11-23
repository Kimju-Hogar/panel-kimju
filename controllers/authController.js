const User = require('../models/User');
const jwt = require('jsonwebtoken');

/**
 * Token de sesion SIN caducidad.
 *
 * Antes duraba 30 dias. Para un mostrador que entra al panel todos los dias,
 * eso significa volver a escribir la contrasena cada mes sin ninguna razon
 * practica: no se pide por seguridad de nadie, solo interrumpe el trabajo.
 *
 * La sesion sigue siendo revocable: `protect` carga el usuario desde la base
 * en cada peticion, asi que al borrar una cuenta su token deja de servir en el
 * acto, sin esperar a que caduque. Y cambiar JWT_SECRET invalida todos los
 * tokens a la vez si alguna vez hiciera falta.
 */
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET);
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public (or Admin only depending on logic, keeping public for initial setup)
const registerUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        const userExists = await User.findOne({ email });

        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await User.create({
            name,
            email,
            password,
            role
        });

        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id),
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (user && (await user.matchPassword(password))) {
            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id),
            });
        } else {
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    registerUser,
    loginUser,
};
