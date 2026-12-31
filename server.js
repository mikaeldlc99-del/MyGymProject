const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get('/', (req, res) => {
  res.redirect('/login');
});

// Conectar todos los módulos de rutas bajo /api
app.use('/api', require('./routes/auth.routes'));
app.use('/api', require('./routes/socios.routes'));
app.use('/api', require('./routes/entrenamiento.routes'));
app.use('/api', require('./routes/tienda.routes'));
app.use('/api', require('./routes/inventario.routes'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor MyGymProject corriendo en http://localhost:${PORT}`);
});
