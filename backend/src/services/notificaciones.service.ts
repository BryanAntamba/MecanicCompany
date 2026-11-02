import { Solicitud } from '@prisma/client';
import prisma from '../lib/prisma';
import { enviarCorreo } from '../lib/mailer';

/**
 * Envía notificación por email a Admin y Mecánicos cuando llega una nueva solicitud
 * Los correos se obtienen DINÁMICAMENTE de la BD
 */
export async function enviarNotificacionNuevaSolicitud(solicitud: Solicitud): Promise<void> {
  try {
    // 1️⃣ Obtener ADMIN(S) ACTIVO(S) de la BD (correo PERSONAL)
    const admins = await prisma.admin.findMany({
      where: { cuentaActiva: true },
      select: { correo: true, nombres: true, apellidos: true },
    });

    // 2️⃣ Obtener MECANICO(S) ACTIVO(S) de la BD (correo PERSONAL)
    const mecanicos = await prisma.mecanico.findMany({
      where: { cuentaActiva: true },
      select: { correo: true, nombres: true, apellidos: true },
    });

    // 3️⃣ Combinar todos los correos (admin + mecánicos)
    const destinatarios = [
      ...admins.map((a) => ({
        correo: a.correo,
        nombre: `${a.nombres} ${a.apellidos}`,
        tipo: 'Admin',
      })),
      ...mecanicos.map((m) => ({
        correo: m.correo,
        nombre: `${m.nombres} ${m.apellidos}`,
        tipo: 'Mecánico',
      })),
    ];

    if (destinatarios.length === 0) {
      console.warn('[NOTIFICACION] ⚠️ No hay admin ni mecánicos activos para notificar');
      return;
    }

    console.log(
      `[NOTIFICACION] 📧 Enviando notificación a ${destinatarios.length} destinatario(s)...`
    );

    // 4️⃣ Generar template HTML
    const htmlContent = generarTemplateNotificacion(solicitud);

    // 5️⃣ Enviar email a CADA destinatario
    for (const dest of destinatarios) {
      try {
        await enviarCorreo({
          para: dest.correo,
          asunto: `🔔 NUEVA SOLICITUD: ${solicitud.marca} ${solicitud.modelo} (${solicitud.placa})`,
          html: htmlContent,
          texto: `Nueva solicitud de mantenimiento de ${solicitud.nombreCliente}`,
        });

        console.log(
          `[NOTIFICACION] ✅ Email enviado a ${dest.tipo}: ${dest.correo} (${dest.nombre})`
        );
      } catch (emailErr: any) {
        console.error(
          `[NOTIFICACION] ⚠️ Error enviando email a ${dest.correo}:`,
          emailErr?.message
        );
        // Continuar con el siguiente, no detener el proceso
      }
    }

    console.log('[NOTIFICACION] ✨ Notificaciones completadas');
  } catch (error: any) {
    console.error('[NOTIFICACION] ❌ Error al enviar notificaciones:', error?.message);
    // NO lanzar error - la solicitud debe guardarse aunque falle el email
  }
}

/**
 * Genera el template HTML para la notificación de nueva solicitud
 */
function generarTemplateNotificacion(solicitud: Solicitud): string {
  const fechaFormato = new Date(solicitud.fechaCita).toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    @keyframes slideDown {
      from { opacity: 0; transform: translateY(-20px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .container { animation: slideDown 0.6s ease both; }
  </style>
</head>
<body style="margin:0;padding:0;background:#0f1419;font-family:'Segoe UI','Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f1419;padding:32px 0;">
    <tr><td align="center">
      <table class="container" width="620" cellpadding="0" cellspacing="0"
             style="background:#ffffff;border-radius:16px;overflow:hidden;
                    box-shadow:0 8px 32px rgba(0,0,0,0.25);">

        <!-- HEADER PROFESIONAL -->
        <tr>
          <td style="background:linear-gradient(135deg, #1a3a52 0%, #0d1f2d 100%);padding:40px;text-align:center;border-bottom:4px solid #00BCD4;">
            <div style="font-size:48px;margin-bottom:16px;">🔔</div>
            <h1 style="margin:0;font-size:28px;font-weight:900;color:#ffffff;letter-spacing:2px;text-transform:uppercase;">
              NUEVA SOLICITUD
            </h1>
            <p style="margin:12px 0 0;font-size:14px;color:#00BCD4;letter-spacing:1px;font-weight:600;">
              Se ha registrado una solicitud de mantenimiento vehicular
            </p>
          </td>
        </tr>

        <!-- CONTENIDO PRINCIPAL -->
        <tr>
          <td style="padding:40px;">

            <!-- CLIENTE -->
            <div style="margin-bottom:28px;">
              <div style="display:flex;align-items:center;margin-bottom:12px;">
                <div style="width:4px;height:24px;background:#00BCD4;margin-right:12px;border-radius:2px;"></div>
                <p style="margin:0;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#1a3a52;">👤 Cliente</p>
              </div>
              <div style="background:#f5f7fa;border-radius:10px;padding:16px 20px;border-left:4px solid #00BCD4;">
                <p style="margin:0 0 6px;font-size:16px;font-weight:700;color:#1a3a52;">${solicitud.nombreCliente}</p>
                <p style="margin:4px 0;font-size:13px;color:#666666;">📞 ${solicitud.telefono}</p>
                <p style="margin:4px 0;font-size:13px;color:#666666;">📧 ${solicitud.correoCliente}</p>
              </div>
            </div>

            <!-- VEHÍCULO -->
            <div style="margin-bottom:28px;">
              <div style="display:flex;align-items:center;margin-bottom:12px;">
                <div style="width:4px;height:24px;background:#00BCD4;margin-right:12px;border-radius:2px;"></div>
                <p style="margin:0;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#1a3a52;">🚗 Vehículo</p>
              </div>
              <div style="background:#f5f7fa;border-radius:10px;padding:16px 20px;border-left:4px solid #00BCD4;">
                <p style="margin:0 0 6px;font-size:16px;font-weight:700;color:#1a3a52;">${solicitud.marca} ${solicitud.modelo}</p>
                <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">
                  <tr>
                    <td style="font-size:12px;color:#666666;padding:2px 0;">🔖 Placa:</td>
                    <td style="font-size:12px;color:#1a3a52;font-weight:600;text-align:right;">${solicitud.placa}</td>
                  </tr>
                  <tr>
                    <td style="font-size:12px;color:#666666;padding:2px 0;">📅 Año:</td>
                    <td style="font-size:12px;color:#1a3a52;font-weight:600;text-align:right;">${solicitud.anio}</td>
                  </tr>
                  <tr>
                    <td style="font-size:12px;color:#666666;padding:2px 0;">⛽ Kilometraje:</td>
                    <td style="font-size:12px;color:#1a3a52;font-weight:600;text-align:right;">${solicitud.kilometraje} km</td>
                  </tr>
                </table>
              </div>
            </div>

            <!-- PROBLEMA -->
            <div style="margin-bottom:28px;">
              <div style="display:flex;align-items:center;margin-bottom:12px;">
                <div style="width:4px;height:24px;background:#00BCD4;margin-right:12px;border-radius:2px;"></div>
                <p style="margin:0;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#1a3a52;">🔧 Problema</p>
              </div>
              <div style="background:#f5f7fa;border-radius:10px;padding:16px 20px;border-left:4px solid #00BCD4;">
                <p style="margin:0 0 8px;font-size:14px;color:#333333;line-height:1.6;font-weight:600;">
                  ${solicitud.descripcionProblema}
                </p>
                ${solicitud.tipoServicio ? `
                <p style="margin:8px 0 0;font-size:12px;color:#666666;">
                  <strong style="color:#1a3a52;">Tipo de Servicio:</strong> ${solicitud.tipoServicio}${solicitud.otroServicio ? ` - ${solicitud.otroServicio}` : ''}
                </p>
                ` : ''}
              </div>
            </div>

            <!-- CITA -->
            <div style="margin-bottom:32px;">
              <div style="display:flex;align-items:center;margin-bottom:12px;">
                <div style="width:4px;height:24px;background:#00BCD4;margin-right:12px;border-radius:2px;"></div>
                <p style="margin:0;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#1a3a52;">📅 Cita Programada</p>
              </div>
              <div style="background:linear-gradient(135deg, #f5f7fa 0%, #e8ecf1 100%);border-radius:10px;padding:16px 20px;border-left:4px solid #00BCD4;">
                <p style="margin:0 0 10px;font-size:18px;font-weight:800;color:#1a3a52;">
                  ${fechaFormato} • ${solicitud.horaCita}
                </p>
                ${solicitud.provincia ? `
                <p style="margin:6px 0;font-size:12px;color:#666666;">
                  📍 Provincia: <strong style="color:#1a3a52;">${solicitud.provincia}</strong>
                </p>
                ` : ''}
                ${solicitud.ubicacionMecanicaNombre ? `
                <p style="margin:6px 0;font-size:12px;color:#666666;">
                  🏢 Ubicación: <strong style="color:#1a3a52;">${solicitud.ubicacionMecanicaNombre}</strong>
                </p>
                ` : ''}
                ${solicitud.ubicacionMecanicaDireccion ? `
                <p style="margin:6px 0;font-size:12px;color:#666666;">
                  📬 Dirección: <strong style="color:#1a3a52;">${solicitud.ubicacionMecanicaDireccion}</strong>
                </p>
                ` : ''}
              </div>
            </div>

            <!-- CALL TO ACTION -->
            <div style="background:linear-gradient(135deg, #00BCD4 0%, #0097A7 100%);border-radius:10px;padding:24px;text-align:center;">
              <p style="margin:0;font-size:14px;color:#ffffff;font-weight:700;letter-spacing:1px;">
                ⚡ ACCIÓN REQUERIDA
              </p>
              <p style="margin:8px 0 0;font-size:12px;color:#e0f7fa;line-height:1.6;">
                Una nueva solicitud necesita tu revisión. Accede al sistema para más detalles y asignaciones.
              </p>
            </div>

          </td>
        </tr>

        <!-- FOOTER -->
        <tr>
          <td style="background:#1a3a52;padding:24px 40px;text-align:center;border-top:4px solid #00BCD4;">
            <p style="margin:0;font-size:11px;color:#00BCD4;letter-spacing:1px;text-transform:uppercase;font-weight:700;">
              Mecanic Company
            </p>
            <p style="margin:6px 0 0;font-size:10px;color:#7fa3b8;">
              Tu vehículo en manos expertas | Notificación Automática del Sistema
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
