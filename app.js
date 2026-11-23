const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const app = express();
const { cacheMiddleware, sinCache, clearCache } = require('./utils/cache');
const { protect } = require('./middleware/authMiddleware');

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" }));
app.use(morgan('dev'));

const path = require('path');

// Clear cache on any mutation globally
app.use((req, res, next) => {
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
        clearCache();
    }
    next();
});

// ─── Rutas ───────────────────────────────────────────────────────────────────
//
// `protect` se aplica aqui, al montar, y no dentro de cada archivo de rutas.
// Antes cada router decidia por su cuenta y todos traian un `// TODO: Add
// middleware` sin cumplir: la API entera quedo abierta sin que se notara. En un
// solo sitio se ve de un vistazo que es publico y que no, y una ruta nueva
// nace protegida salvo que se decida lo contrario explicitamente.

// Publicas por necesidad: aqui es donde se consigue el token.
app.use('/api/auth', require('./routes/authRoutes'));

// Las tiendas reportan sus ventas de servidor a servidor. No hay un usuario
// detras, asi que no vale un token de sesion: syncController comprueba la
// cabecera x-sync-secret.
app.use('/api/sync', require('./routes/syncRoutes'));

// Todo lo demas exige sesion iniciada.
// Productos y ventas cambian con cada venta (tambien desde las tiendas, que no
// pasan por este servidor): servir una copia en memoria mostraba stock viejo.
app.use('/api/products', protect, sinCache, require('./routes/productRoutes'));
app.use('/api/sales', protect, sinCache, require('./routes/saleRoutes'));
app.use('/api/upload', protect, require('./routes/uploadRoutes'));
app.use('/api/categories', protect, cacheMiddleware, require('./routes/categoryRoutes'));
app.use('/api/dashboard', protect, cacheMiddleware, require('./routes/dashboardRoutes'));
app.use('/api/finance', protect, cacheMiddleware, require('./routes/financeRoutes'));

// Make uploads folder static
const fs = require('fs');
const uploadPath = process.env.UPLOAD_PATH || path.join(__dirname, 'uploads');

// Ensure upload directory exists
if (!fs.existsSync(uploadPath)) {
    try {
        fs.mkdirSync(uploadPath, { recursive: true });
        console.log(`Created upload directory: ${uploadPath}`);
    } catch (err) {
        console.error(`Error creating upload directory: ${err.message}`);
    }
}

app.use('/uploads', express.static(uploadPath));

app.get('/', (req, res) => {
    res.send('API is running...');
});

// Error Handling Middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Internal Server Error', error: err.message });
});

module.exports = app;
