import { Router } from 'express';
import {
  listarSolicitudes,
  crearSolicitud,
  actualizarSolicitud,
  eliminarSolicitud,
} from '../controllers/solicitudes.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

// GET  /api/solicitudes/cliente/:correo  → cliente obtiene sus propias solicitudes (público)
router.get('/cliente/:correo', async (req, res) => {
  try {
    const { correo } = req.params;
    const correoNorm = correo.trim().toLowerCase();
    
    const solicitudes = await require('../lib/prisma').default.solicitud.findMany({
      where: { correoCliente: correoNorm },
      select: {
        id: true,
        nombreCliente: true,
        telefono: true,
        correoCliente: true,
        marca: true,
        modelo: true,
        anio: true,
        placa: true,
        kilometraje: true,
        tipoServicio: true,
        otroServicio: true,
        descripcionProblema: true,
        fechaCita: true,
        horaCita: true,
        provincia: true,
        ubicacionMecanicaId: true,
        ubicacionMecanicaNombre: true,
        ubicacionMecanicaDireccion: true,
        estado: true,
        estadoSeguimiento: true,
        mecanicoId: true,
        createdAt: true,
        updatedAt: true,
        mantenimiento: true,
        mecanico: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
            correoEmpresarial: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    
    res.json(solicitudes);
  } catch (err: any) {
    console.error('[listarSolicitudesCliente]', err?.message);
    res.status(500).json({ message: 'Error al obtener las solicitudes' });
  }
});

// GET  /api/solicitudes  → mecánico autenticado ve las solicitudes
router.get('/', authMiddleware, listarSolicitudes);

// POST /api/solicitudes  → cliente crea solicitud (público, sin token)
router.post('/', crearSolicitud);

// PUT  /api/solicitudes/:id  → mecánico actualiza estado/datos
router.put('/:id', authMiddleware, actualizarSolicitud);

// DELETE /api/solicitudes/:id  → mecánico autenticado puede eliminar solicitudes
router.delete('/:id', authMiddleware, eliminarSolicitud);

export default router;
