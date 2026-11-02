// ReportesClientes.tsx
// Pantalla principal del mecánico - Gestión de solicitudes con filtros avanzados

import { useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import * as ScreenCapture from 'expo-screen-capture';
import NavbarMecanico from '@/components/navbarMecanico/navbarMecanico';
import stylesBase from '@/Styles/pantallaMecanico/ReportesClientes';
import stylesWeb from '@/Styles/pantallaMecanico/ReportesClientes.web';
import { API_URL } from '@/config';

const styles = Platform.OS === 'web' ? stylesWeb : stylesBase;
import { useAuth } from '@/context/AuthContext';
import { 
  obtenerSolicitudesSimuladas, 
  actualizarSolicitud,
  eliminarSolicitud,
  type SolicitudMantenimiento 
} from '@/utils/datosSimulados';
import { solicitudesApi, finanzasApi, reportesApi } from '@/utils/api';

// Importar modales
import EditarSolicitud from './modalesReporte/editarSolicitud';
import RegistroMantenimiento from './modalesReporte/registroMantenimiento';
import ConfirmacionSolicitud from './modalesReporte/confirmacionSolicitud';
import EliminacionSolicitud from './modalesConfirmacion/eliminacionSolicitud';
import ConfirmacionReporte from './modalReporteMatenimiento/confirmacionReporte';
import EnvioExitoso from './modalReporteMatenimiento/envioExitoso';
import VisualizarSolicitud from './modalesReporte/visualizarSolicitud';
import RegistroEnProceso from './modalesReporte/registroEnProceso';
import ConfirmacionReportePDF from './modalReportePDF/confirmacionReportePDF';
import ReporteExitoso from './modalReportePDF/reporteExitoso';

// Tipos
type EstadoSolicitud = 'Pendiente' | 'En_proceso' | 'Completado' | 'Rechazado';

export default function ReportesClientesScreen() {
  const router = useRouter();
  const { logout, token, user } = useAuth();
  const { width } = useWindowDimensions();
  
  // Determinar breakpoints
  const isSmallScreen = width < 1024;

  // Bloquear capturas de pantalla (solo en móvil)
  useEffect(() => {
    if (Platform.OS === 'web') return;
    
    const preventCapture = async () => {
      await ScreenCapture.preventScreenCaptureAsync();
    };
    preventCapture();
    // No llamamos allowScreenCaptureAsync() al desmontar para mantener el bloqueo activo
  }, []);

  // BackHandler (solo en móvil)
  useEffect(() => {
    if (Platform.OS === 'web') return;
    
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      logout();
      BackHandler.exitApp();
      return true;
    });
    return () => backHandler.remove();
  }, [logout]);

  // Estado de datos
  const [solicitudes, setSolicitudes] = useState<SolicitudMantenimiento[]>([]);
  const [cargando, setCargando] = useState(true);

  // Estados de filtros
  const [busqueda, setBusqueda] = useState('');
  const [ordenAZ, setOrdenAZ] = useState<'A-Z' | 'Z-A'>('A-Z');
  const [filtroEstado, setFiltroEstado] = useState<'TODOS' | 'Pendiente' | 'En_proceso' | ''>('Pendiente');
  const [fechaMinima, setFechaMinima] = useState<Date | null>(null);
  const [fechaMaxima, setFechaMaxima] = useState<Date | null>(null);

  // Estados de dropdowns
  const [ordenDropdownOpen, setOrdenDropdownOpen] = useState(false);
  const [estadoDropdownOpen, setEstadoDropdownOpen] = useState(false);

  // Estados de modales de calendario
  const [calendarMinimaVisible, setCalendarMinimaVisible] = useState(false);
  const [calendarMaximaVisible, setCalendarMaximaVisible] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const [solicitudSeleccionada, setSolicitudSeleccionada] = useState<SolicitudMantenimiento | null>(null);

  // Estados de modales
  const [modalEditarVisible, setModalEditarVisible] = useState(false);
  const [modalVisualizarVisible, setModalVisualizarVisible] = useState(false);
  const [modalMantenimientoVisible, setModalMantenimientoVisible] = useState(false);
  const [modalEliminarVisible, setModalEliminarVisible] = useState(false);
  const [modalEliminacionExitosaVisible, setModalEliminacionExitosaVisible] = useState(false);
  const [modalConfirmacionReporteVisible, setModalConfirmacionReporteVisible] = useState(false);
  const [modalEnvioExitosoVisible, setModalEnvioExitosoVisible] = useState(false);
  const [modalRegistroEnProcesoVisible, setModalRegistroEnProcesoVisible] = useState(false);
  const [modalConfirmacionPDFVisible, setModalConfirmacionPDFVisible] = useState(false);
  const [modalReporteExitosoVisible, setModalReporteExitosoVisible] = useState(false);
  
  // Estado para almacenar repuestos seleccionados
  const [repuestosSeleccionados, setRepuestosSeleccionados] = useState<any[]>([]);

  // Cargar solicitudes desde el backend
  useEffect(() => {
    const cargarSolicitudes = async () => {
      try {
        if (!token) {
          console.warn('[ReportesClientes] No hay token disponible');
          setCargando(false);
          return;
        }

        console.log('[ReportesClientes] 🔄 Cargando solicitudes del backend...');
        const solicitudesBackend = await solicitudesApi.listar(token);
        
        // Mapear SolicitudBackend a SolicitudMantenimiento (incluyendo datos del mantenimiento si existe)
        const solicitudesMapeadas: SolicitudMantenimiento[] = solicitudesBackend.map(s => {
          // Crear objeto base con todos los campos de solicitud
          const solicitudBase: SolicitudMantenimiento = {
            id: s.id,
            nombreCliente: s.nombreCliente,
            telefono: s.telefono,
            correoCliente: s.correoCliente,
            marca: s.marca,
            modelo: s.modelo,
            anio: s.anio,
            placa: s.placa,
            kilometraje: s.kilometraje,
            tipoServicio: s.tipoServicio,
            descripcionProblema: s.descripcionProblema,
            fechaCita: s.fechaCita,
            horaCita: s.horaCita,
            estado: (s.estado as 'Pendiente' | 'En_proceso' | 'Completado') || 'Pendiente',
            createdAt: s.createdAt,
            mecanicoAsignado: s.mecanico ? `${s.mecanico.nombres} ${s.mecanico.apellidos}` : undefined,
            // Campos de ubicación y provincia
            provincia: s.provincia || undefined,
            ubicacionMecanicaId: s.ubicacionMecanicaId || undefined,
            ubicacionMecanicaNombre: s.ubicacionMecanicaNombre || undefined,
            ubicacionMecanicaDireccion: s.ubicacionMecanicaDireccion || undefined,
            motivoEmergencia: s.motivoEmergencia || undefined,
            // Incluir objeto mantenimiento completo (CRÍTICO para obtener el ID)
            mantenimiento: s.mantenimiento || undefined,
          };
          
          // Si hay mantenimiento, añadir también sus campos dispersados
          if (s.mantenimiento) {
            solicitudBase.diagnostico = s.mantenimiento.diagnostico;
            solicitudBase.trabajoRealizado = s.mantenimiento.trabajoRealizado;
            solicitudBase.otroTrabajo = s.mantenimiento.otroTrabajo;
            solicitudBase.diagnosticoRealizado = s.mantenimiento.diagnosticoRealizado;
            solicitudBase.observaciones = s.mantenimiento.observaciones;
            solicitudBase.costoManoObra = s.mantenimiento.costoManoObra?.toString() || '0';
            solicitudBase.costoRepuestos = s.mantenimiento.costoRepuestos?.toString() || '0';
            solicitudBase.fechaServicio = s.mantenimiento.fechaServicio;
            solicitudBase.fechaInicio = s.mantenimiento.fechaInicio;
            solicitudBase.fechaFinalizacion = s.mantenimiento.fechaFinalizacion;
            solicitudBase.repuestosUtilizados = s.mantenimiento.repuestosUtilizados;
          }
          
          return solicitudBase;
        });

        console.log(`[ReportesClientes] ✅ ${solicitudesMapeadas.length} solicitudes cargadas`);
        console.log('[ReportesClientes] Primera solicitud:', solicitudesMapeadas[0]);
        setSolicitudes(solicitudesMapeadas);
      } catch (error: any) {
        console.error('[ReportesClientes] ❌ Error al cargar solicitudes:', error?.message);
        Alert.alert('Error', 'No se pudieron cargar las solicitudes. Intenta de nuevo.');
      } finally {
        setCargando(false);
      }
    };

    cargarSolicitudes();
  }, [token]);

  // Funciones auxiliares
  const buildCalendarDays = (monthStart: Date): (Date | null)[] => {
    const year = monthStart.getFullYear();
    const month = monthStart.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const blanks: null[] = Array(firstWeekday).fill(null);
    const days: Date[] = Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1));
    return [...blanks, ...days];
  };

  const formatDate = (date: Date | null) =>
    date ? date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Seleccionar';

  // Filtrar y ordenar solicitudes
  const solicitudesFiltradas = solicitudes
    .filter((s) => {
      // Búsqueda por nombre, placa o correo
      const textoBusqueda = busqueda.toLowerCase();
      const coincideBusqueda =
        s.nombreCliente.toLowerCase().includes(textoBusqueda) ||
        s.placa.toLowerCase().includes(textoBusqueda) ||
        s.correoCliente.toLowerCase().includes(textoBusqueda);

      // Filtro de estado
      // Si filtroEstado es 'TODOS', solo mostrar Pendiente y En_proceso (excluir Completado)
      if (filtroEstado === 'TODOS') {
        if (s.estado === 'Completado') return false;
      } else {
        // Si filtroEstado es específico, debe coincidir
        if (s.estado !== filtroEstado) return false;
      }
      
      // Si filtroEstado es 'Pendiente', solo mostrar solicitudes sin mecánico asignado
      if (filtroEstado === 'Pendiente' && s.mecanicoId) return false;

      // Filtro de fechas
      let coincideFecha = true;
      if (s.createdAt) {
        if (fechaMinima) {
          const fechaSolicitud = new Date(s.createdAt);
          const fechaMin = new Date(fechaMinima);
          fechaMin.setHours(0, 0, 0, 0);
          fechaSolicitud.setHours(0, 0, 0, 0);
          if (fechaSolicitud < fechaMin) coincideFecha = false;
        }
        if (fechaMaxima) {
          const fechaSolicitud = new Date(s.createdAt);
          const fechaMax = new Date(fechaMaxima);
          fechaMax.setHours(23, 59, 59, 999);
          fechaSolicitud.setHours(0, 0, 0, 0);
          if (fechaSolicitud > fechaMax) coincideFecha = false;
        }
      }

      return coincideBusqueda && coincideFecha;
    })
    .sort((a, b) => {
      const nombreA = a.nombreCliente;
      const nombreB = b.nombreCliente;
      return ordenAZ === 'A-Z' ? nombreA.localeCompare(nombreB) : nombreB.localeCompare(nombreA);
    });

  // Calcular totales (filtrados por mecánico actual)
  const mecanicId = (user as any)?.id;
  const totalReportes = mecanicId ? solicitudes.filter((s) => s.mecanicoId === mecanicId).length : solicitudes.length;
  const totalPendientes = solicitudes.filter((s) => s.estado === 'Pendiente' && !s.mecanicoId).length;
  const totalEnProceso = mecanicId ? solicitudes.filter((s) => s.estado === 'En_proceso' && s.mecanicoId === mecanicId).length : solicitudes.filter((s) => s.estado === 'En_proceso').length;

  // Handlers
  const handleVisualizarSolicitud = (solicitud: SolicitudMantenimiento) => {
    setSolicitudSeleccionada(solicitud);
    setModalVisualizarVisible(true);
  };

  const handleEditarSolicitud = (solicitud: SolicitudMantenimiento) => {
    setSolicitudSeleccionada(solicitud);
    setModalEditarVisible(true);
  };

  const handleRegistroMantenimiento = (solicitud: SolicitudMantenimiento) => {
    setSolicitudSeleccionada(solicitud);
    // Limpiar repuestos antes de abrir el modal
    setRepuestosSeleccionados([]);
    setModalMantenimientoVisible(true);
  };

  const handleEliminar = (solicitud: SolicitudMantenimiento) => {
    setSolicitudSeleccionada(solicitud);
    setModalEliminarVisible(true);
  };

  const handleConfirmarEliminacion = async () => {
    if (!solicitudSeleccionada) return;

    try {
      // Usar API real para eliminar del backend
      const response = await fetch(`${API_URL}/solicitudes/${solicitudSeleccionada.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al eliminar la solicitud');
      }

      // Eliminar localmente después de confirmar en el backend
      setSolicitudes((prev) => prev.filter((s) => s.id !== solicitudSeleccionada.id));
      setModalEliminarVisible(false);
      setModalEliminacionExitosaVisible(true);
    } catch (error: any) {
      console.error('Error al eliminar:', error);
      Alert.alert('Error', error.message || 'No se pudo eliminar la solicitud.');
    }
  };

  const handleSuccessEditar = (solicitudActualizada: any) => {
    setSolicitudes((prev) =>
      prev.map((s) => (s.id === solicitudActualizada.id ? { ...s, ...solicitudActualizada } : s))
    );
  };

  const handleSuccessMantenimiento = (solicitudActualizada: any, repuestos: any[]) => {
    console.log('[handleSuccessMantenimiento] Solicitud actualizada recibida:', solicitudActualizada);
    console.log('[handleSuccessMantenimiento] ¿Tiene mantenimiento?', solicitudActualizada?.mantenimiento);
    
    setSolicitudes((prev) =>
      prev.map((s) => {
        if (s.id === solicitudActualizada.id) {
          // Merge cuidadoso: preservar mantenimiento si viene en la actualización
          const solicitudMerged: SolicitudMantenimiento = {
            ...s,  // Copiar todos los campos existentes
            ...solicitudActualizada,  // Sobrescribir con actualizaciones (incluyendo mantenimiento)
            // CRÍTICO: Asegurar que mantenimiento no se pierda
            mantenimiento: solicitudActualizada.mantenimiento || s.mantenimiento,
          };
          console.log('[handleSuccessMantenimiento] Solicitud merged:', solicitudMerged);
          console.log('[handleSuccessMantenimiento] Mantenimiento del merged:', solicitudMerged.mantenimiento);
          return solicitudMerged;
        }
        return s;
      })
    );
    // Guardar los repuestos para pasarlos al modal de confirmación
    setRepuestosSeleccionados(repuestos);
  };

  const handleRechazar = async (solicitud: SolicitudMantenimiento) => {
    try {
      console.log('[handleRechazar] ❌ Rechazando solicitud:', solicitud.id);
      
      if (!token) {
        Alert.alert('Error', 'Sesión expirada');
        return;
      }

      // Actualizar en backend
      await solicitudesApi.actualizar(
        solicitud.id,
        { estado: 'Rechazado' as any },
        token
      );

      console.log('[handleRechazar] ✅ Solicitud rechazada');

      // Actualizar en estado local
      setSolicitudes(prev =>
        prev.map(s =>
          s.id === solicitud.id ? { ...s, estado: 'Rechazado' as any } : s
        )
      );

      Alert.alert('Solicitud Rechazada', 'La solicitud ha sido marcada como rechazada');
    } catch (error: any) {
      console.error('[handleRechazar] Error:', error);
      Alert.alert('Error', 'No se pudo rechazar la solicitud');
    }
  };

  const handleEnviarReporte = async (solicitud: SolicitudMantenimiento) => {
    try {
      console.log('[handleEnviarReporte] 📧 Enviando reporte para solicitud:', solicitud.id);
      
      if (!solicitud || !solicitud.id) {
        Alert.alert('Error', 'No se pudo identificar la solicitud');
        return;
      }

      // Crear la factura antes de enviar
      const mantenimientoData = (solicitud as any).mantenimiento;
      if (mantenimientoData) {
        const costoManoObraFinal = parseFloat(mantenimientoData.costoManoObra || '0');
        const costoTotalRepuestos = parseFloat(mantenimientoData.costoRepuestos || '0');
        
        const nuevoFinanza = {
          mantenimientoId: mantenimientoData.id,
          clienteNombre: solicitud.nombreCliente,
          clienteTelefono: solicitud.telefono,
          clienteCorreo: solicitud.correoCliente,
          vehiculo: `${solicitud.marca} ${solicitud.modelo} ${solicitud.anio}`,
          marca: solicitud.marca,
          modelo: solicitud.modelo,
          placa: solicitud.placa,
          anio: solicitud.anio,
          kilometraje: solicitud.kilometraje,
          servicio: mantenimientoData.trabajoRealizado || 'Mantenimiento',
          mecanico: mantenimientoData.mecanicoAsignado || 'No asignado',
          costoManoObra: costoManoObraFinal,
          costoRepuestos: costoTotalRepuestos,
        };

        console.log('[handleEnviarReporte] 💰 Creando factura:', nuevoFinanza);
        await finanzasApi.crear(nuevoFinanza, token);
        console.log('✅ Factura creada');
      }

      // Enviar el email
      console.log('[handleEnviarReporte] 📬 Enviando email al cliente');
      await reportesApi.enviar(solicitud.id, token);
      console.log('✅ Email enviado');

      // Actualizar estado a Completado (FLUJO 1 + FLUJO 2)
      const datosActualizar = {
        ...solicitud,
        estado: 'Completado',
        estadoSeguimiento: 'Completado', // FLUJO 3: Cliente verá "COMPLETADO" en Seguimiento
      };
      
      await solicitudesApi.actualizar(solicitud.id, datosActualizar, token);
      console.log('[handleEnviarReporte] ✅ FLUJO 3: Estado y estadoSeguimiento actualizados a Completado');

      // Actualizar en el estado local
      setSolicitudes((prev) =>
        prev.map((s) =>
          s.id === solicitud.id ? { ...s, estado: 'Completado' } : s
        )
      );

      // Navegar al historial del mecánico
      Alert.alert('Éxito', 'El reporte ha sido enviado al correo del cliente', [
        {
          text: 'OK',
          onPress: () => {
            // Navegar al historial del mecánico
            console.log('[handleEnviarReporte] 📋 Navegando al historial');
            // Aquí irías al historial, pero como estamos en ReportesClientes, 
            // probablemente solo necesitas actualizar la pantalla
          },
        },
      ]);
    } catch (error: any) {
      console.error('[handleEnviarReporte] Error:', error);
      Alert.alert('Error', `No se pudo enviar el reporte: ${error?.message || 'Error desconocido'}`);
    }
  };

  const handleConfirmarEnvioReporte = () => {
    setModalConfirmacionReporteVisible(false);
    setModalEnvioExitosoVisible(true);
    // Limpiar repuestos después de enviar
    setRepuestosSeleccionados([]);
  };

  const handleGenerarAutorizacion = (solicitud: SolicitudMantenimiento) => {
    console.log('handleGenerarAutorizacion llamado con solicitud:', solicitud);
    setSolicitudSeleccionada(solicitud);
    setModalConfirmacionPDFVisible(true);
    console.log('Modal PDF visible establecido a true');
  };

  const handleConfirmarGenerarPDF = () => {
    console.log('handleConfirmarGenerarPDF llamado');
    setModalConfirmacionPDFVisible(false);
    setModalReporteExitosoVisible(true);
  };


  // Verificar si el reporte está completo (solo verificar el estado)
  const reporteCompleto = (solicitud: SolicitudMantenimiento) => {
    return solicitud.estado === 'En_proceso';  // El botón ENVIAR REPORTE solo está habilitado si estado es En_proceso
  };

  // Determinar el texto del botón de mantenimiento
  const getTextoBotonMantenimiento = (solicitud: SolicitudMantenimiento) => {
    // Si ya tiene algún campo de mantenimiento lleno, es edición
    if (solicitud.diagnostico || solicitud.mecanicoAsignado || solicitud.trabajoRealizado || 
        solicitud.repuestosUtilizados || solicitud.diagnosticoRealizado ||
        solicitud.costoManoObra || solicitud.costoRepuestos || solicitud.observaciones ||
        solicitud.fechaInicio || solicitud.fechaFinalizacion) {
      return 'EDITAR MANTENIMIENTO';
    }
    return 'REGISTRO MANTENIMIENTO';
  };

  // Función para cerrar sesión y limpiar historial
  const handleSignOut = () => {
    logout();
    router.replace('/(auth)/login?fromLogout=true' as any);
  };

  // RENDER
  return (
    <View style={styles.page}>
      <NavbarMecanico onSignOut={handleSignOut} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* TÍTULO */}
        <Text style={styles.screenTitle}>REPORTES DE CLIENTES</Text>

        {/* FILTROS */}
        <View style={styles.filterContainer}>
          {/* Barra de búsqueda */}
          <Text style={styles.filterLabel}>Buscar Reporte</Text>
          <View style={styles.searchBox}>
            <FontAwesome name="search" size={16} color="#64748B" style={styles.searchIcon} />
            <TextInput
              placeholder="Busca lo que necesitas"
              placeholderTextColor="#94A3B8"
              value={busqueda}
              onChangeText={setBusqueda}
              style={styles.searchInput}
            />
          </View>

          {/* Fila de filtros: Orden y Estado */}
          <View style={styles.filterRowContainer}>
            {/* Filtro Orden */}
            <View style={styles.filterColumn}>
              <Text style={styles.filterLabel}>Orden</Text>
              <Pressable style={styles.filterDropdown} onPress={() => {
                setOrdenDropdownOpen((v) => !v);
                setEstadoDropdownOpen(false);
              }}>
                <Text style={styles.filterDropdownText}>{ordenAZ}</Text>
                <Text style={styles.dropdownArrow}>{ordenDropdownOpen ? '▲' : '▼'}</Text>
              </Pressable>
              {ordenDropdownOpen && (
                <View style={styles.dropdownList}>
                  {(['A-Z', 'Z-A'] as const).map((option) => (
                    <Pressable
                      key={option}
                      style={[styles.dropdownItem, ordenAZ === option && styles.dropdownItemActive]}
                      onPress={() => {
                        setOrdenAZ(option);
                        setOrdenDropdownOpen(false);
                      }}
                    >
                      <Text style={styles.dropdownItemCheck}>{ordenAZ === option ? '✓ ' : '    '}</Text>
                      <Text style={styles.dropdownItemText}>{option}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>

            {/* Filtro Estado */}
            <View style={styles.filterColumn}>
              <Text style={styles.filterLabel}>Estado de Mantenimiento</Text>
              <Pressable style={styles.filterDropdown} onPress={() => {
                setEstadoDropdownOpen((v) => !v);
                setOrdenDropdownOpen(false);
              }}>
                <Text style={styles.filterDropdownText}>
                  {filtroEstado === 'TODOS' ? 'Todos' :
                   filtroEstado === 'Pendiente' ? 'Pendiente' :
                   filtroEstado === 'En_proceso' ? 'En Proceso' :
                   filtroEstado === 'Rechazado' ? 'Rechazado' : 'Todos'}
                </Text>
                <Text style={styles.dropdownArrow}>{estadoDropdownOpen ? '▲' : '▼'}</Text>
              </Pressable>
              {estadoDropdownOpen && (
                <View style={styles.dropdownList}>
                  {(['TODOS', 'Pendiente', 'En_proceso', 'Rechazado'] as const).map((option) => {
                    const displayText = option === 'TODOS' ? 'Todos' :
                                       option === 'En_proceso' ? 'En Proceso' : option;
                    return (
                      <Pressable
                        key={option}
                        style={[styles.dropdownItem, filtroEstado === option && styles.dropdownItemActive]}
                        onPress={() => {
                          setFiltroEstado(option);
                          setEstadoDropdownOpen(false);
                        }}
                      >
                        <Text style={styles.dropdownItemCheck}>{filtroEstado === option ? '✓ ' : '    '}</Text>
                        <Text style={styles.dropdownItemText}>{displayText}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          </View>

          {/* Rango de fechas */}
          <Text style={styles.filterLabel}>Rango de Fechas de Registro</Text>
          <View style={styles.filterRow}>
            <View style={styles.filterHalf}>
              <Pressable
                style={styles.dateButton}
                onPress={() => {
                  setCalendarMonth(fechaMinima || new Date());
                  setCalendarMinimaVisible(true);
                }}
              >
                <Text style={styles.dateButtonText}>{formatDate(fechaMinima)}</Text>
                <FontAwesome name="calendar" size={14} color="#64748B" />
              </Pressable>
            </View>
            <View style={styles.filterHalf}>
              <Pressable
                style={styles.dateButton}
                onPress={() => {
                  setCalendarMonth(fechaMaxima || new Date());
                  setCalendarMaximaVisible(true);
                }}
              >
                <Text style={styles.dateButtonText}>{formatDate(fechaMaxima)}</Text>
                <FontAwesome name="calendar" size={14} color="#64748B" />
              </Pressable>
            </View>
          </View>
        </View>

        {/* RESUMEN */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{totalReportes}</Text>
            <Text style={styles.summaryLabel}>Total Reportes</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{totalPendientes}</Text>
            <Text style={styles.summaryLabel}>Pendientes</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{totalEnProceso}</Text>
            <Text style={styles.summaryLabel}>En Proceso</Text>
          </View>
        </View>

        {/* INDICADOR DE CARGA */}
        {cargando && (
          <Text style={{ textAlign: 'center', color: '#64748B', marginTop: 24 }}>
            Cargando solicitudes...
          </Text>
        )}

        {/* MENSAJE VACÍO */}
        {!cargando && solicitudesFiltradas.length === 0 && (
          <Text style={styles.emptyText}>No se encontraron solicitudes</Text>
        )}

        {/* LISTA DE SOLICITUDES */}
        <View style={[
          styles.solicitudesContainer,
          Platform.OS === 'web' && !isSmallScreen && { flexDirection: 'row', flexWrap: 'wrap' }
        ]}>
          {solicitudesFiltradas.map((solicitud) => (
            <View 
              key={solicitud.id} 
              style={[
                styles.card,
                Platform.OS === 'web' && !isSmallScreen && { 
                  flex: 1, 
                  minWidth: 300, 
                  maxWidth: 'calc(50% - 8px)' 
                },
                Platform.OS === 'web' && isSmallScreen && { 
                  width: '100%',
                  maxWidth: '100%'
                }
              ]}
            >
              {/* Contenido de la cartilla */}
              <View style={styles.cardContent}>
                {/* Nombre completo */}
                <Text style={styles.cardName} numberOfLines={2}>
                  {solicitud.nombreCliente}
                </Text>

                {/* Marca del vehículo */}
                <Text style={styles.cardMeta} numberOfLines={1}>
                  {solicitud.marca} {solicitud.modelo}
                </Text>

                {/* Placa */}
                <Text style={styles.cardMeta} numberOfLines={1}>
                  Placa: {solicitud.placa}
                </Text>

                {/* Teléfono */}
                <Text style={styles.cardMeta} numberOfLines={1}>
                  📞 {solicitud.telefono}
                </Text>

                {/* Badge de Estado */}
                <View style={styles.badgeRow}>
                  <View
                    style={[
                      styles.badge,
                      solicitud.estado === 'Pendiente' && styles.badgePendiente,
                      solicitud.estado === 'En_proceso' && styles.badgeProceso,
                      solicitud.estado === 'Completado' && styles.badgeCompletado,
                      solicitud.estado === 'Rechazado' && styles.badgeRechazado,
                    ]}
                  >
                    <Text style={styles.badgeText}>
                      {solicitud.estado === 'En_proceso' ? 'EN PROCESO' : solicitud.estado.toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* Botones */}
                <Pressable
                  onPress={() => handleVisualizarSolicitud(solicitud)}
                  style={({ pressed }) => [styles.btnPrimary, pressed && styles.btnPrimaryPressed]}
                >
                  {({ pressed }) => (
                    <View style={styles.buttonContent}>
                      <FontAwesome 
                        name="eye" 
                        size={16} 
                        color={pressed ? '#FFFFFF' : '#000000'} 
                        style={styles.buttonIcon}
                      />
                      <Text style={[styles.btnPrimaryText, pressed && styles.btnPrimaryTextPressed]}>
                        VISUALIZAR SOLICITUD
                      </Text>
                    </View>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => handleEditarSolicitud(solicitud)}
                  style={({ pressed }) => [styles.btnSecondary, pressed && styles.btnSecondaryPressed]}
                >
                  {({ pressed }) => (
                    <View style={styles.buttonContent}>
                      <FontAwesome 
                        name="edit" 
                        size={16} 
                        color={pressed ? '#F1F5F9' : '#FFFFFF'} 
                        style={styles.buttonIcon}
                      />
                      <Text style={[styles.btnSecondaryText, pressed && styles.btnSecondaryTextPressed]}>
                        EDITAR SOLICITUD
                      </Text>
                    </View>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => handleRegistroMantenimiento(solicitud)}
                  style={({ pressed }) => [styles.btnTerciary, pressed && styles.btnTerciaryPressed]}
                >
                  {({ pressed }) => (
                    <View style={styles.buttonContent}>
                      <FontAwesome 
                        name="wrench" 
                        size={16} 
                        color={pressed ? '#F1F5F9' : '#FFFFFF'} 
                        style={styles.buttonIcon}
                      />
                      <Text style={[styles.btnTerciaryText, pressed && styles.btnTerciaryTextPressed]}>
                        {getTextoBotonMantenimiento(solicitud)}
                      </Text>
                    </View>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => handleEliminar(solicitud)}
                  style={({ pressed }) => [styles.btnDelete, pressed && styles.btnDeletePressed]}
                >
                  {({ pressed }) => (
                    <View style={styles.buttonContent}>
                      <FontAwesome 
                        name="trash" 
                        size={16} 
                        color={pressed ? '#F1F5F9' : '#FFFFFF'} 
                        style={styles.buttonIcon}
                      />
                      <Text style={[styles.btnDeleteText, pressed && styles.btnDeleteTextPressed]}>
                        ELIMINAR
                      </Text>
                    </View>
                  )}
                </Pressable>

                {/* Botón ENVIAR REPORTE */}
                <Pressable
                  onPress={() => handleEnviarReporte(solicitud)}
                  disabled={!reporteCompleto(solicitud)}
                  style={({ pressed }) => [
                    styles.btnEnviarReporte,
                    !reporteCompleto(solicitud) && styles.btnEnviarReporteLocked,
                    pressed && reporteCompleto(solicitud) && styles.btnEnviarReportePressed,
                  ]}
                >
                  {({ pressed }) => (
                    <View style={styles.buttonContent}>
                      <FontAwesome 
                        name="send" 
                        size={16} 
                        color={
                          !reporteCompleto(solicitud) 
                            ? '#64748B' 
                            : pressed 
                              ? '#F1F5F9' 
                              : '#FFFFFF'
                        } 
                        style={styles.buttonIcon}
                      />
                      <Text
                        style={[
                          styles.btnEnviarReporteText,
                          !reporteCompleto(solicitud) && styles.btnEnviarReporteTextLocked,
                          pressed && reporteCompleto(solicitud) && styles.btnEnviarReporteTextPressed,
                        ]}
                      >
                        ENVIAR REPORTE
                      </Text>
                    </View>
                  )}
                </Pressable>

                {/* Botón GENERAR AUTORIZACIÓN */}
                <Pressable
                  onPress={() => handleGenerarAutorizacion(solicitud)}
                  style={({ pressed }) => [
                    styles.btnGenerarAutorizacion,
                    pressed && styles.btnGenerarAutorizacionPressed,
                  ]}
                >
                  {({ pressed }) => (
                    <View style={styles.buttonContent}>
                      <FontAwesome 
                        name="file-text" 
                        size={16} 
                        color={pressed ? '#F1F5F9' : '#FFFFFF'} 
                        style={styles.buttonIcon}
                      />
                      <Text
                        style={[
                          styles.btnGenerarAutorizacionText,
                          pressed && styles.btnGenerarAutorizacionTextPressed,
                        ]}
                      >
                        GENERAR AUTORIZACIÓN
                      </Text>
                    </View>
                  )}
                </Pressable>

                {/* Botón RECHAZAR - Solo para solicitudes Pendiente */}
                {solicitud.estado === 'Pendiente' && (
                  <Pressable
                    onPress={() => handleRechazar(solicitud)}
                    style={({ pressed }) => [
                      styles.btnRechazar,
                      pressed && styles.btnRechazarPressed,
                    ]}
                  >
                    {({ pressed }) => (
                      <View style={styles.buttonContent}>
                        <FontAwesome 
                          name="times-circle" 
                          size={16} 
                          color={pressed ? '#F1F5F9' : '#FFFFFF'} 
                          style={styles.buttonIcon}
                        />
                        <Text
                          style={[
                            styles.btnRechazarText,
                            pressed && styles.btnRechazarTextPressed,
                          ]}
                        >
                          RECHAZAR
                        </Text>
                      </View>
                    )}
                  </Pressable>
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* MODAL CALENDARIO FECHA MÍNIMA */}
      <Modal visible={calendarMinimaVisible} transparent animationType="fade" onRequestClose={() => setCalendarMinimaVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setCalendarMinimaVisible(false)}>
          <Pressable style={styles.calendarModal} onPress={(e) => e.stopPropagation()}>
            <View style={styles.calendarHeader}>
              <Pressable onPress={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))} style={styles.calendarNavBtn}>
                <Text style={styles.calendarNavText}>‹</Text>
              </Pressable>
              <Text style={styles.calendarMonthLabel}>
                {calendarMonth.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).toUpperCase()}
              </Text>
              <Pressable onPress={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))} style={styles.calendarNavBtn}>
                <Text style={styles.calendarNavText}>›</Text>
              </Pressable>
            </View>
            <View style={styles.calendarWeekRow}>
              {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((day, i) => (
                <Text key={i} style={styles.calendarWeekLabel}>{day}</Text>
              ))}
            </View>
            <View style={styles.calendarGrid}>
              {buildCalendarDays(calendarMonth).map((day, i) => {
                if (!day) return <View key={i} style={styles.calendarCell} />;
                const isSelected = fechaMinima?.toDateString() === day.toDateString();
                return (
                  <Pressable key={i} style={[styles.calendarCell, isSelected && styles.calendarCellSelected]} onPress={() => { setFechaMinima(day); setCalendarMinimaVisible(false); }}>
                    <Text style={[styles.calendarCellText, isSelected && styles.calendarCellSelectedText]}>{day.getDate()}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable onPress={() => setCalendarMinimaVisible(false)} style={({ pressed }) => [styles.calendarCloseBtn, pressed && styles.calendarCloseBtnPressed]}>
              {({ pressed }) => (<Text style={[styles.calendarCloseBtnText, pressed && styles.calendarCloseBtnTextPressed]}>ACEPTAR</Text>)}
            </Pressable>
            <Pressable onPress={() => { setFechaMinima(null); setCalendarMinimaVisible(false); }} style={styles.calendarCancelBtn}>
              <Text style={styles.calendarCancelBtnText}>LIMPIAR FECHA</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* MODAL CALENDARIO FECHA MÁXIMA */}
      <Modal visible={calendarMaximaVisible} transparent animationType="fade" onRequestClose={() => setCalendarMaximaVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setCalendarMaximaVisible(false)}>
          <Pressable style={styles.calendarModal} onPress={(e) => e.stopPropagation()}>
            <View style={styles.calendarHeader}>
              <Pressable onPress={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))} style={styles.calendarNavBtn}>
                <Text style={styles.calendarNavText}>‹</Text>
              </Pressable>
              <Text style={styles.calendarMonthLabel}>
                {calendarMonth.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).toUpperCase()}
              </Text>
              <Pressable onPress={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))} style={styles.calendarNavBtn}>
                <Text style={styles.calendarNavText}>›</Text>
              </Pressable>
            </View>
            <View style={styles.calendarWeekRow}>
              {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((day, i) => (
                <Text key={i} style={styles.calendarWeekLabel}>{day}</Text>
              ))}
            </View>
            <View style={styles.calendarGrid}>
              {buildCalendarDays(calendarMonth).map((day, i) => {
                if (!day) return <View key={i} style={styles.calendarCell} />;
                const isSelected = fechaMaxima?.toDateString() === day.toDateString();
                return (
                  <Pressable key={i} style={[styles.calendarCell, isSelected && styles.calendarCellSelected]} onPress={() => { setFechaMaxima(day); setCalendarMaximaVisible(false); }}>
                    <Text style={[styles.calendarCellText, isSelected && styles.calendarCellSelectedText]}>{day.getDate()}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable onPress={() => setCalendarMaximaVisible(false)} style={({ pressed }) => [styles.calendarCloseBtn, pressed && styles.calendarCloseBtnPressed]}>
              {({ pressed }) => (<Text style={[styles.calendarCloseBtnText, pressed && styles.calendarCloseBtnTextPressed]}>ACEPTAR</Text>)}
            </Pressable>
            <Pressable onPress={() => { setFechaMaxima(null); setCalendarMaximaVisible(false); }} style={styles.calendarCancelBtn}>
              <Text style={styles.calendarCancelBtnText}>LIMPIAR FECHA</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* MODALES DE GESTIÓN */}
      <VisualizarSolicitud
        visible={modalVisualizarVisible}
        solicitud={solicitudSeleccionada}
        onClose={() => setModalVisualizarVisible(false)}
      />

      <EditarSolicitud
        visible={modalEditarVisible}
        solicitud={solicitudSeleccionada}
        onClose={() => setModalEditarVisible(false)}
        onSuccess={handleSuccessEditar}
        token={token}
      />

      <RegistroMantenimiento
        visible={modalMantenimientoVisible}
        solicitud={solicitudSeleccionada}
        onClose={() => {
          setModalMantenimientoVisible(false);
          // NO limpiar repuestos aquí porque se necesitan para el modal de confirmación
        }}
        onSuccess={handleSuccessMantenimiento}
      />

      <ConfirmacionSolicitud
        visible={modalEliminarVisible}
        solicitud={solicitudSeleccionada}
        onCancelar={() => setModalEliminarVisible(false)}
        onConfirmar={handleConfirmarEliminacion}
      />

      <EliminacionSolicitud
        visible={modalEliminacionExitosaVisible}
        nombreCliente={solicitudSeleccionada?.nombreCliente || ''}
        onCerrar={() => setModalEliminacionExitosaVisible(false)}
      />

      <ConfirmacionReporte
        visible={modalConfirmacionReporteVisible}
        solicitud={solicitudSeleccionada}
        repuestosSeleccionados={repuestosSeleccionados}
        onCancelar={() => {
          setModalConfirmacionReporteVisible(false);
          setRepuestosSeleccionados([]);
        }}
        onConfirmar={handleConfirmarEnvioReporte}
      />

      <EnvioExitoso
        visible={modalEnvioExitosoVisible}
        nombreCliente={solicitudSeleccionada?.nombreCliente || ''}
        correoCliente={solicitudSeleccionada?.correoCliente || ''}
        onCerrar={() => {
          setModalEnvioExitosoVisible(false);
          // Limpiar repuestos cuando se cierra el modal de éxito
          setRepuestosSeleccionados([]);
          // Recargar solicitudes para actualizar lista
          const cargarSolicitudes = async () => {
            try {
              if (!token) return;
              const solicitudesBackend = await solicitudesApi.listar(token);
              const solicitudesMapeadas = solicitudesBackend.map(s => ({
                id: s.id,
                nombreCliente: s.nombreCliente,
                telefono: s.telefono,
                correoCliente: s.correoCliente,
                marca: s.marca,
                modelo: s.modelo,
                anio: s.anio,
                placa: s.placa,
                kilometraje: s.kilometraje,
                tipoServicio: s.tipoServicio,
                descripcionProblema: s.descripcionProblema,
                fechaCita: s.fechaCita,
                horaCita: s.horaCita,
                estado: (s.estado as 'Pendiente' | 'En_proceso' | 'Completado') || 'Pendiente',
                createdAt: s.createdAt,
                mecanicoAsignado: s.mecanico ? `${s.mecanico.nombres} ${s.mecanico.apellidos}` : undefined,
                mantenimiento: s.mantenimiento || undefined,
                ...(s.mantenimiento && {
                  diagnostico: s.mantenimiento.diagnostico,
                  trabajoRealizado: s.mantenimiento.trabajoRealizado,
                  otroTrabajo: s.mantenimiento.otroTrabajo,
                  diagnosticoRealizado: s.mantenimiento.diagnosticoRealizado,
                  observaciones: s.mantenimiento.observaciones,
                  costoManoObra: s.mantenimiento.costoManoObra?.toString() || '0',
                  costoRepuestos: s.mantenimiento.costoRepuestos?.toString() || '0',
                  fechaServicio: s.mantenimiento.fechaServicio,
                  fechaInicio: s.mantenimiento.fechaInicio,
                  fechaFinalizacion: s.mantenimiento.fechaFinalizacion,
                  repuestosUtilizados: s.mantenimiento.repuestosUtilizados,
                }),
              }));
              setSolicitudes(solicitudesMapeadas);
            } catch (error) {
              console.error('Error recargando solicitudes:', error);
            }
          };
          cargarSolicitudes();
        }}
      />

      <ConfirmacionReportePDF
        visible={modalConfirmacionPDFVisible}
        solicitud={solicitudSeleccionada}
        onCancelar={() => setModalConfirmacionPDFVisible(false)}
        onConfirmar={handleConfirmarGenerarPDF}
      />

      <ReporteExitoso
        visible={modalReporteExitosoVisible}
        nombreCliente={solicitudSeleccionada?.nombreCliente || ''}
        onCerrar={() => setModalReporteExitosoVisible(false)}
      />

      <RegistroEnProceso
        visible={modalRegistroEnProcesoVisible}
        onCerrar={() => setModalRegistroEnProcesoVisible(false)}
      />
    </View>
  );
}
