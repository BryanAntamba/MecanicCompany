// Carga las variables de entorno definidas en el archivo .env (ej: PORT, DATABASE_URL, JWT_SECRET, etc.)
import 'dotenv/config';
// Importa la instancia de Express ya configurada (middlewares, rutas, etc.) desde app.ts
import app from './app';

// Puerto en el que correrá el servidor. Si no existe PORT en el .env, usa 3000 por defecto.
const PORT = process.env.PORT ?? 3000;

// Inicia el servidor escuchando en todas las interfaces de red ('0.0.0.0'),
// esto permite acceder desde otros dispositivos en la misma red (ej: celular con Expo).
app.listen(Number(PORT), '0.0.0.0', () => {
  // Log para confirmar que el servidor arrancó correctamente en localhost
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  // Log con la IP de red local, útil para probar la app móvil desde otro dispositivo
  console.log(`Dispositivos en red: http://192.168.1.12:${PORT}`);
});
