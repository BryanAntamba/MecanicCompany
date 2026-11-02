// editarSolicitud.tsx
// Modal para editar una solicitud existente

import { useEffect, useState, useMemo } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import * as ScreenCapture from 'expo-screen-capture';
import styles from '../../../Styles/pantallaMecanico/modalesReporte/editarSolicitud';
import { API_URL } from '@/config';
import {
  validarUnNombre,
  validarSegundoNombre,
  validarCorreoGmail,
  validarTelefono,
  validarSoloTexto,
  validarTextoYNumeros,
  validarAño,
  validarPlaca,
  validarSoloNumeros,
} from '@/utils/validaciones';
import { PROVINCIAS_ECUADOR, obtenerMecanicasPorProvincia, type ProvinciaEcuador } from '@/utils/provinciasEcuador';
import { obtenerSolicitudesSimuladas, obtenerDisponibilidadDia, obtenerHorasOcupadasPorFecha, obtenerEstadoDisponibilidadHora, obtenerNivelDisponibilidadDia } from '@/utils/datosSimulados';

interface EditarSolicitudProps {
  visible: boolean;
  solicitud: any | null;
  onClose: () => void;
  onSuccess: (solicitud: any) => void;
  token: string;
}

export default function EditarSolicitud({
  visible,
  solicitud,
  onClose,
  onSuccess,
  token,
}: EditarSolicitudProps) {
  // Campos de datos personales
  const [nombre, setNombre] = useState('');
  const [segundoNombre, setSegundoNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [segundoApellido, setSegundoApellido] = useState('');
  const [correoElectronico, setCorreoElectronico] = useState('');
  const [telefono, setTelefono] = useState('');

  // Campos de datos del vehículo
  const [marca, setMarca] = useState('');
  const [modelo, setModelo] = useState('');
  const [anio, setAnio] = useState('');
  const [placa, setPlaca] = useState('');
  const [kilometraje, setKilometraje] = useState('');

  // Campos de solicitud
  const [descripcionProblema, setDescripcionProblema] = useState('');
  const [fechaCita, setFechaCita] = useState<Date | null>(null);
  const [horaCita, setHoraCita] = useState('');
  const [motivoEmergencia, setMotivoEmergencia] = useState('');
  const [horaDropdownOpen, setHoraDropdownOpen] = useState(false);

  // Estados del calendario
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  
  // Fecha de referencia para validaciones
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  // Campos de provincia y ubicación
  const [provincia, setProvincia] = useState<ProvinciaEcuador | ''>('');
  const [ubicacionMecanica, setUbicacionMecanica] = useState('');
  const [provinciaDropdownOpen, setProvinciaDropdownOpen] = useState(false);
  const [ubicacionDropdownOpen, setUbicacionDropdownOpen] = useState(false);

  // Estados de error
  const [errNombre, setErrNombre] = useState('');
  const [errSegundoNombre, setErrSegundoNombre] = useState('');
  const [errApellido, setErrApellido] = useState('');
  const [errSegundoApellido, setErrSegundoApellido] = useState('');
  const [errCorreoElectronico, setErrCorreoElectronico] = useState('');
  const [errTelefono, setErrTelefono] = useState('');
  const [errMarca, setErrMarca] = useState('');
  const [errModelo, setErrModelo] = useState('');
  const [errAnio, setErrAnio] = useState('');
  const [errPlaca, setErrPlaca] = useState('');
  const [errKilometraje, setErrKilometraje] = useState('');
  const [errDescripcionProblema, setErrDescripcionProblema] = useState('');
  const [errFechaCita, setErrFechaCita] = useState('');
  const [errHoraCita, setErrHoraCita] = useState('');
  const [errMotivoEmergencia, setErrMotivoEmergencia] = useState('');
  const [errProvincia, setErrProvincia] = useState('');
  const [errUbicacion, setErrUbicacion] = useState('');

  // Bloquear capturas de pantalla cuando el modal está visible (solo en móvil)
  useEffect(() => {
    if (Platform.OS === 'web') return;
    
    if (visible) {
      const preventCapture = async () => {
        await ScreenCapture.preventScreenCaptureAsync();
      };
      preventCapture();
    }
    // No llamamos allowScreenCaptureAsync() porque la pantalla principal debe mantener el bloqueo
  }, [visible]);

  useEffect(() => {
    if (solicitud) {
      // Extraer nombres desde nombreCliente
      const nombreCompleto = solicitud.nombreCliente || '';
      const palabras = nombreCompleto.trim().split(/\s+/);
      
      setNombre(palabras[0] || '');
      setSegundoNombre(palabras.length >= 4 ? palabras[1] : '');
      setApellido(palabras.length >= 4 ? palabras[2] : palabras[1] || '');
      setSegundoApellido(palabras.length >= 4 ? palabras[3] : palabras[2] || '');

      setCorreoElectronico(solicitud.correoCliente || '');
      setTelefono(solicitud.telefono || '');
      setMarca(solicitud.marca || '');
      setModelo(solicitud.modelo || '');
      setAnio(solicitud.anio || '');
      setPlaca(solicitud.placa || '');
      setKilometraje(solicitud.kilometraje || '');
      setDescripcionProblema(solicitud.descripcionProblema || '');
      
      // Convertir fechaCita string a Date
      // El backend devuelve en formato ISO: "2026-10-28" o "2026-10-28T11:30:00Z"
      if (solicitud.fechaCita) {
        try {
          // Extraer solo la parte de la fecha (YYYY-MM-DD)
          const fechaStr = solicitud.fechaCita.split('T')[0]; // "2026-10-28"
          const [anio, mes, dia] = fechaStr.split('-').map(Number);
          if (anio && mes && dia) {
            setFechaCita(new Date(anio, mes - 1, dia));
          } else {
            setFechaCita(null);
          }
        } catch {
          setFechaCita(null);
        }
      } else {
        setFechaCita(null);
      }
      
      setHoraCita(solicitud.horaCita || '');
      setMotivoEmergencia(solicitud.motivoEmergencia || '');
      setProvincia(solicitud.provincia || '');
      setUbicacionMecanica(solicitud.ubicacionMecanicaId || '');
      
      // Limpiar errores
      setErrNombre('');
      setErrSegundoNombre('');
      setErrApellido('');
      setErrSegundoApellido('');
      setErrCorreoElectronico('');
      setErrTelefono('');
      setErrMarca('');
      setErrModelo('');
      setErrAnio('');
      setErrPlaca('');
      setErrKilometraje('');
      setErrDescripcionProblema('');
      setErrFechaCita('');
      setErrHoraCita('');
      setErrMotivoEmergencia('');
      setErrProvincia('');
      setErrUbicacion('');
    }
  }, [solicitud]);

  // Efecto para limpiar la hora seleccionada si cambia la fecha y la hora ya no está disponible
  useEffect(() => {
    if (fechaCita && horaCita) {
      const horasOcupadas = obtenerHorasOcupadasPorFecha(fechaCita, solicitud?.id);
      if (horasOcupadas.includes(horaCita)) {
        setHoraCita('');
        setErrHoraCita('La hora seleccionada ya no está disponible para esta fecha.');
      }
    }
  }, [fechaCita]);

  // Genera opciones de hora dinámicamente basado en el día seleccionado
  // Muestra TODAS las horas, pero se bloquearán las ocupadas en el renderizado
  const timeOptions = useMemo(() => {
    const opts: string[] = [];
    
    if (!fechaCita) {
      // Si no hay fecha seleccionada, mostrar horario completo entre semana (7:00 - 20:00)
      for (let h = 7; h <= 20; h++) {
        opts.push(`${h.toString().padStart(2, '0')}:00`);
        if (h < 20) opts.push(`${h.toString().padStart(2, '0')}:30`);
      }
      return opts;
    }
    
    const dayOfWeek = fechaCita.getDay(); // 0 = Domingo, 6 = Sábado
    
    if (dayOfWeek === 6) {
      // Sábado: solo hasta 12:00
      for (let h = 7; h <= 12; h++) {
        opts.push(`${h.toString().padStart(2, '0')}:00`);
        if (h < 12) opts.push(`${h.toString().padStart(2, '0')}:30`);
      }
    } else if (dayOfWeek === 0) {
      // Domingo: solo hasta 12:00
      for (let h = 7; h <= 12; h++) {
        opts.push(`${h.toString().padStart(2, '0')}:00`);
        if (h < 12) opts.push(`${h.toString().padStart(2, '0')}:30`);
      }
    } else {
      // Entre semana (Lunes a Viernes): hasta 20:00
      for (let h = 7; h <= 20; h++) {
        opts.push(`${h.toString().padStart(2, '0')}:00`);
        if (h < 20) opts.push(`${h.toString().padStart(2, '0')}:30`);
      }
    }
    
    // NO filtrar horas ocupadas, retornar todas
    return opts;
  }, [fechaCita]);

  // Función para obtener disponibilidad de una hora específica
  const getHoraDisponibilidad = (hora: string) => {
    if (!fechaCita) return { reservas: 0, bloqueada: false };
    return obtenerEstadoDisponibilidadHora(fechaCita, hora, solicitud?.id);
  };

  const guardar = async () => {
    if (!solicitud) return;

    // Validaciones de datos personales
    const eNombre = validarUnNombre(nombre, 'El nombre');
    const eSegundoNombre = validarSegundoNombre(segundoNombre, 'El segundo nombre');
    const eApellido = validarUnNombre(apellido, 'El apellido');
    const eSegundoApellido = validarSegundoNombre(segundoApellido, 'El segundo apellido');
    const eCorreo = validarCorreoGmail(correoElectronico);
    const eTelefono = validarTelefono(telefono);

    // Validaciones de datos del vehículo
    const eMarca = validarSoloTexto(marca, 'La marca');
    const eModelo = validarTextoYNumeros(modelo, 'El modelo');
    const eAnio = validarAño(anio);
    const ePlaca = validarPlaca(placa);
    const eKilometraje = validarSoloNumeros(kilometraje, 'El kilometraje');

    // Validaciones de solicitud
    const eDescripcion = validarTextoYNumeros(descripcionProblema, 'La descripción del problema');
    const eFechaCita = !fechaCita ? 'La fecha de cita es obligatoria.' : null;
    const eHoraCita = !horaCita.trim() ? 'La hora de cita es obligatoria.' : null;
    
    // Validar motivo de emergencia solo si es domingo
    const isDomingo = fechaCita && fechaCita.getDay() === 0;
    const eMotivoEmergencia = isDomingo && !motivoEmergencia.trim() 
      ? 'El motivo de emergencia es obligatorio para reservas en domingo.' 
      : null;
    
    const eProvincia = !provincia ? 'La provincia es obligatoria.' : null;
    const eUbicacion = !ubicacionMecanica ? 'La ubicación de la mecánica es obligatoria.' : null;

    // Establecer errores
    setErrNombre(eNombre ?? '');
    setErrSegundoNombre(eSegundoNombre ?? '');
    setErrApellido(eApellido ?? '');
    setErrSegundoApellido(eSegundoApellido ?? '');
    setErrCorreoElectronico(eCorreo ?? '');
    setErrTelefono(eTelefono ?? '');
    setErrMarca(eMarca ?? '');
    setErrModelo(eModelo ?? '');
    setErrAnio(eAnio ?? '');
    setErrPlaca(ePlaca ?? '');
    setErrKilometraje(eKilometraje ?? '');
    setErrDescripcionProblema(eDescripcion ?? '');
    setErrFechaCita(eFechaCita ?? '');
    setErrHoraCita(eHoraCita ?? '');
    setErrMotivoEmergencia(eMotivoEmergencia ?? '');
    setErrProvincia(eProvincia ?? '');
    setErrUbicacion(eUbicacion ?? '');

    // Si hay errores, no continuar
    if ([eNombre, eSegundoNombre, eApellido, eSegundoApellido, eCorreo, eTelefono,
      eMarca, eModelo, eAnio, ePlaca, eKilometraje, eDescripcion, eFechaCita, eHoraCita,
      eMotivoEmergencia, eProvincia, eUbicacion].some(Boolean)) {
      return;
    }

    try {
      // Construir nombre completo
      const nombreCompleto = [nombre.trim(), segundoNombre.trim(), apellido.trim(), segundoApellido.trim()]
        .filter(Boolean)
        .join(' ');

      // Obtener datos de la mecánica seleccionada
      const mecanicasDisponibles = provincia ? obtenerMecanicasPorProvincia(provincia) : [];
      const mecanicaSeleccionada = mecanicasDisponibles.find(m => m.id === ubicacionMecanica);

      // Formatear fecha a YYYY-MM-DD (formato ISO para el backend)
      const formatearFecha = (date: Date) => {
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        return `${year}-${month}-${day}`;
      };

      const datosActualizados = {
        nombreCliente: nombreCompleto,
        correoCliente: correoElectronico.trim().toLowerCase(),
        telefono: telefono.trim(),
        marca: marca.trim(),
        modelo: modelo.trim(),
        anio: anio.trim(),
        placa: placa.trim().toUpperCase(),
        kilometraje: kilometraje.trim(),
        descripcionProblema: descripcionProblema.trim(),
        fechaCita: fechaCita ? formatearFecha(fechaCita) : '',
        horaCita: horaCita.trim(),
        motivoEmergencia: motivoEmergencia.trim() || undefined,
        provincia,
        ubicacionMecanicaId: ubicacionMecanica,
        ubicacionMecanicaNombre: mecanicaSeleccionada?.nombre || '',
        ubicacionMecanicaDireccion: mecanicaSeleccionada?.direccion || '',
      };

      // Usar API real para actualizar en el backend
      const response = await fetch(`${API_URL}/solicitudes/${solicitud.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(datosActualizados),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al actualizar la solicitud');
      }

      const solicitudActualizada = await response.json();
      onSuccess(solicitudActualizada);
      onClose();
    } catch (error: any) {
      console.error('Error al actualizar:', error);
      // Mostrar error al usuario
      alert(`Error: ${error.message}`);
    }
  };

  if (!solicitud) return null;

  // Funciones del calendario
  const buildCalendarDays = (monthStart: Date): (Date | null)[] => {
    const year = monthStart.getFullYear();
    const month = monthStart.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const blanks: null[] = Array(firstWeekday).fill(null);
    const days: Date[] = Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1));
    return [...blanks, ...days];
  };

  const isDateDisabled = (date: Date): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const currentYear = today.getFullYear();
    const dateYear = date.getFullYear();
    
    // Bloquear fechas anteriores a hoy
    if (date < today) return true;
    
    // Bloquear fechas de años futuros (solo permitir año actual)
    if (dateYear > currentYear) return true;
    
    return false;
  };

  const isDateReserved = (date: Date): boolean => {
    // Obtener todas las solicitudes
    const todasSolicitudes = obtenerSolicitudesSimuladas();
    
    // Filtrar solicitudes que tienen fecha de cita asignada
    // Excluir la solicitud actual que se está editando
    const solicitudesConFecha = todasSolicitudes.filter(
      (sol) => sol.fechaCita && sol.id !== solicitud?.id
    );
    
    // Verificar si la fecha está reservada
    const dateStr = date.toDateString();
    return solicitudesConFecha.some((sol) => {
      if (!sol.fechaCita) return false;
      try {
        const [dia, mes, anio] = sol.fechaCita.split('/').map(Number);
        const fechaSolicitud = new Date(anio, mes - 1, dia);
        return fechaSolicitud.toDateString() === dateStr;
      } catch (error) {
        return false;
      }
    });
  };

  const formatDate = (date: Date | null) => {
    if (!date) return 'Seleccionar fecha';
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Obtener mecánicas disponibles según la provincia seleccionada
  const mecanicasDisponibles = provincia ? obtenerMecanicasPorProvincia(provincia) : [];

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderTextBlock}>
              <Text style={styles.modalTitle}>Editar Solicitud</Text>
              <Text style={styles.modalSubtitle}>
                Actualiza los datos de la solicitud de {solicitud.nombreCliente}
              </Text>
              <View style={styles.modalBadge}>
                <Text style={styles.modalBadgeText}>Edición</Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
              hitSlop={8}
            >
              <FontAwesome name="times" size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* SECCIÓN: DATOS PERSONALES */}
            <Text style={styles.sectionTitle}>Datos Personales</Text>

            {/* Nombre */}
            <Text style={styles.label}>Nombre</Text>
            <TextInput
              placeholder="Nombre"
              placeholderTextColor="#64748B"
              value={nombre}
              onChangeText={(val) => {
                setNombre(val);
                setErrNombre('');
              }}
              style={[styles.input, errNombre && styles.inputError]}
            />
            {errNombre ? <Text style={styles.errorText}>{errNombre}</Text> : null}

            {/* Segundo Nombre */}
            <Text style={styles.label}>Segundo Nombre</Text>
            <TextInput
              placeholder="Segundo Nombre (opcional)"
              placeholderTextColor="#64748B"
              value={segundoNombre}
              onChangeText={(val) => {
                setSegundoNombre(val);
                setErrSegundoNombre('');
              }}
              style={[styles.input, errSegundoNombre && styles.inputError]}
            />
            {errSegundoNombre ? <Text style={styles.errorText}>{errSegundoNombre}</Text> : null}

            {/* Apellido */}
            <Text style={styles.label}>Apellido</Text>
            <TextInput
              placeholder="Apellido"
              placeholderTextColor="#64748B"
              value={apellido}
              onChangeText={(val) => {
                setApellido(val);
                setErrApellido('');
              }}
              style={[styles.input, errApellido && styles.inputError]}
            />
            {errApellido ? <Text style={styles.errorText}>{errApellido}</Text> : null}

            {/* Segundo Apellido */}
            <Text style={styles.label}>Segundo Apellido</Text>
            <TextInput
              placeholder="Segundo Apellido (opcional)"
              placeholderTextColor="#64748B"
              value={segundoApellido}
              onChangeText={(val) => {
                setSegundoApellido(val);
                setErrSegundoApellido('');
              }}
              style={[styles.input, errSegundoApellido && styles.inputError]}
            />
            {errSegundoApellido ? <Text style={styles.errorText}>{errSegundoApellido}</Text> : null}

            {/* Correo Electrónico */}
            <Text style={styles.label}>Correo Electrónico</Text>
            <TextInput
              placeholder="correo@gmail.com"
              placeholderTextColor="#64748B"
              value={correoElectronico}
              onChangeText={(val) => {
                setCorreoElectronico(val);
                setErrCorreoElectronico('');
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[styles.input, errCorreoElectronico && styles.inputError]}
            />
            {errCorreoElectronico ? <Text style={styles.errorText}>{errCorreoElectronico}</Text> : null}

            {/* Teléfono */}
            <Text style={styles.label}>Teléfono</Text>
            <TextInput
              placeholder="0987654321"
              placeholderTextColor="#64748B"
              value={telefono}
              onChangeText={(val) => {
                setTelefono(val);
                setErrTelefono('');
              }}
              keyboardType="phone-pad"
              maxLength={10}
              style={[styles.input, errTelefono && styles.inputError]}
            />
            {errTelefono ? <Text style={styles.errorText}>{errTelefono}</Text> : null}

            {/* SECCIÓN: DATOS DEL VEHÍCULO */}
            <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Datos del Vehículo</Text>

            {/* Marca */}
            <Text style={styles.label}>Marca del Vehículo</Text>
            <TextInput
              placeholder="Toyota"
              placeholderTextColor="#64748B"
              value={marca}
              onChangeText={(val) => {
                setMarca(val);
                setErrMarca('');
              }}
              style={[styles.input, errMarca && styles.inputError]}
            />
            {errMarca ? <Text style={styles.errorText}>{errMarca}</Text> : null}

            {/* Modelo */}
            <Text style={styles.label}>Modelo del Vehículo</Text>
            <TextInput
              placeholder="Corolla"
              placeholderTextColor="#64748B"
              value={modelo}
              onChangeText={(val) => {
                setModelo(val);
                setErrModelo('');
              }}
              style={[styles.input, errModelo && styles.inputError]}
            />
            {errModelo ? <Text style={styles.errorText}>{errModelo}</Text> : null}

            {/* Año */}
            <Text style={styles.label}>Año del Vehículo</Text>
            <TextInput
              placeholder="2020"
              placeholderTextColor="#64748B"
              value={anio}
              onChangeText={(val) => {
                setAnio(val);
                setErrAnio('');
              }}
              keyboardType="number-pad"
              maxLength={4}
              style={[styles.input, errAnio && styles.inputError]}
            />
            {errAnio ? <Text style={styles.errorText}>{errAnio}</Text> : null}

            {/* Placa */}
            <Text style={styles.label}>Placa del Vehículo</Text>
            <TextInput
              placeholder="ABC1234"
              placeholderTextColor="#64748B"
              value={placa}
              onChangeText={(val) => {
                setPlaca(val.toUpperCase());
                setErrPlaca('');
              }}
              autoCapitalize="characters"
              maxLength={7}
              style={[styles.input, errPlaca && styles.inputError]}
            />
            {errPlaca ? <Text style={styles.errorText}>{errPlaca}</Text> : null}

            {/* Kilometraje */}
            <Text style={styles.label}>Kilometraje Actual</Text>
            <TextInput
              placeholder="50000"
              placeholderTextColor="#64748B"
              value={kilometraje}
              onChangeText={(val) => {
                setKilometraje(val);
                setErrKilometraje('');
              }}
              keyboardType="number-pad"
              style={[styles.input, errKilometraje && styles.inputError]}
            />
            {errKilometraje ? <Text style={styles.errorText}>{errKilometraje}</Text> : null}

            {/* SECCIÓN: DATOS DE LA SOLICITUD */}
            <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Datos de la Solicitud</Text>

            {/* Descripción del problema */}
            <Text style={styles.label}>Descripción del Problema</Text>
            <TextInput
              placeholder="Describe el problema"
              placeholderTextColor="#64748B"
              value={descripcionProblema}
              onChangeText={(val) => {
                setDescripcionProblema(val);
                setErrDescripcionProblema('');
              }}
              multiline
              numberOfLines={4}
              style={[styles.input, styles.textarea, errDescripcionProblema && styles.inputError]}
            />
            {errDescripcionProblema ? <Text style={styles.errorText}>{errDescripcionProblema}</Text> : null}

            {/* Fecha de cita */}
            <Text style={styles.fieldDescription}>
              Horarios disponibles: Lunes a Viernes hasta las 20:00h. Sábados y Domingos solo hasta las 12:00h (mediodía). 
              Los domingos requieren motivo de emergencia.
            </Text>
            <Text style={styles.label}>Fecha de Cita</Text>
            <Pressable
              style={[styles.dateButton, errFechaCita && styles.inputError]}
              onPress={() => {
                setCalendarMonth(fechaCita || new Date());
                setCalendarVisible(true);
              }}
            >
              <Text style={styles.dateButtonText}>
                {formatDate(fechaCita)}
              </Text>
              <FontAwesome name="calendar" size={16} color="#64748B" />
            </Pressable>
            {errFechaCita ? <Text style={styles.errorText}>{errFechaCita}</Text> : null}

            {/* Hora de cita */}
            <Text style={styles.label}>Hora de Cita</Text>
            <Pressable
              style={[styles.dropdown, errHoraCita && styles.inputError]}
              onPress={() => setHoraDropdownOpen((v) => !v)}
            >
              <Text style={horaCita ? styles.dropdownSelected : styles.dropdownPlaceholder}>
                {horaCita || 'Seleccionar hora'}
              </Text>
              <Text style={styles.dropdownArrow}>{horaDropdownOpen ? '▲' : '▼'}</Text>
            </Pressable>
            {errHoraCita ? <Text style={styles.errorText}>{errHoraCita}</Text> : null}

            {/* Lista desplegable de horas */}
            {horaDropdownOpen && (
              <View style={styles.dropdownList}>
                <ScrollView
                  style={styles.timeScrollList}
                  showsVerticalScrollIndicator={true}
                  nestedScrollEnabled={true}
                  scrollEnabled={true}
                >
                  {timeOptions.map((t) => {
                    const estado = getHoraDisponibilidad(t);
                    const isOcupada = estado.reservas >= 1; // Bloquear si tiene 1 o más reservas
                    
                    return (
                      <Pressable
                        key={t}
                        style={[
                          styles.dropdownItem, 
                          horaCita === t && styles.dropdownItemActive,
                          isOcupada && { backgroundColor: '#F1F5F9', opacity: 0.6 }
                        ]}
                        onPress={() => { 
                          if (!isOcupada) {
                            setHoraCita(t); 
                            setHoraDropdownOpen(false); 
                            setErrHoraCita('');
                          }
                        }}
                        disabled={isOcupada}
                      >
                        <Text style={styles.dropdownItemCheck}>
                          {horaCita === t ? '✓ ' : '    '}
                        </Text>
                        <Text style={[
                          styles.dropdownItemText,
                          isOcupada && { 
                            textDecorationLine: 'line-through',
                            color: '#94A3B8'
                          }
                        ]}>
                          {t} {isOcupada ? '(Ocupada)' : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* Campo de Motivo de Emergencia (solo para domingos) */}
            {fechaCita && fechaCita.getDay() === 0 && (
              <>
                <Text style={[styles.fieldDescription, { marginBottom: 8, color: '#EF4444', fontWeight: '600' }]}>
                  IMPORTANTE: Los domingos NO son días laborables. Solo se aceptan reservas de emergencia. 
                  Describa claramente por qué necesita el servicio en domingo y confirme que comprende que se trata de una atención excepcional.
                </Text>
                <Text style={styles.label}>Motivo de Emergencia (Obligatorio)</Text>
                <TextInput
                  placeholder="Ej: Mi vehículo no enciende y necesito usarlo urgentemente para..."
                  placeholderTextColor="#64748B"
                  value={motivoEmergencia}
                  onChangeText={(text) => {
                    // Solo permite letras, números, espacios y puntuación básica
                    const filtered = text.replace(/[^a-zA-Z0-9\sáéíóúÁÉÍÓÚñÑ.,;:()¿?¡!-]/g, '');
                    setMotivoEmergencia(filtered);
                    setErrMotivoEmergencia('');
                  }}
                  multiline
                  numberOfLines={4}
                  maxLength={300}
                  style={[styles.input, styles.textarea, errMotivoEmergencia && styles.inputError, { height: 100 }]}
                />
                <Text style={[styles.fieldDescription, { marginTop: 4, textAlign: 'right' }]}>
                  {motivoEmergencia.length}/300 caracteres
                </Text>
                {errMotivoEmergencia ? <Text style={styles.errorText}>{errMotivoEmergencia}</Text> : null}
              </>
            )}

            {/* Provincia de la Visita */}
            <Text style={styles.label}>Provincia de la Visita</Text>
            <Pressable
              style={styles.dropdown}
              onPress={() => setProvinciaDropdownOpen((v) => !v)}
            >
              <Text style={styles.dropdownText}>
                {provincia || 'Selecciona una provincia'}
              </Text>
              <Text style={styles.dropdownArrow}>{provinciaDropdownOpen ? '▲' : '▼'}</Text>
            </Pressable>
            {provinciaDropdownOpen && (
              <ScrollView style={styles.dropdownList} nestedScrollEnabled>
                {PROVINCIAS_ECUADOR.map((prov) => (
                  <Pressable
                    key={prov}
                    style={[
                      styles.dropdownItem,
                      provincia === prov && styles.dropdownItemActive,
                    ]}
                    onPress={() => {
                      setProvincia(prov);
                      setUbicacionMecanica(''); // Resetear ubicación al cambiar provincia
                      setProvinciaDropdownOpen(false);
                      setErrProvincia('');
                    }}
                  >
                    <Text style={styles.dropdownItemCheck}>
                      {provincia === prov ? '✓ ' : '    '}
                    </Text>
                    <Text style={styles.dropdownItemText}>{prov}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
            {errProvincia ? <Text style={styles.errorText}>{errProvincia}</Text> : null}

            {/* Ubicación de la Mecánica */}
            <Text style={styles.label}>Ubicación de la Mecánica</Text>
            <Pressable
              style={styles.dropdown}
              onPress={() => {
                if (!provincia) {
                  // No mostrar alerta, simplemente no hacer nada
                  return;
                }
                setUbicacionDropdownOpen((v) => !v);
              }}
            >
              <Text style={styles.dropdownText}>
                {ubicacionMecanica 
                  ? mecanicasDisponibles.find(m => m.id === ubicacionMecanica)?.nombre || 'Selecciona una ubicación'
                  : 'Selecciona una ubicación'}
              </Text>
              <Text style={styles.dropdownArrow}>{ubicacionDropdownOpen ? '▲' : '▼'}</Text>
            </Pressable>
            {ubicacionDropdownOpen && (
              <ScrollView style={styles.dropdownList} nestedScrollEnabled>
                {mecanicasDisponibles.map((mecanica) => (
                  <Pressable
                    key={mecanica.id}
                    style={[
                      styles.dropdownItem,
                      ubicacionMecanica === mecanica.id && styles.dropdownItemActive,
                    ]}
                    onPress={() => {
                      setUbicacionMecanica(mecanica.id);
                      setUbicacionDropdownOpen(false);
                      setErrUbicacion('');
                    }}
                  >
                    <Text style={styles.dropdownItemCheck}>
                      {ubicacionMecanica === mecanica.id ? '✓ ' : '    '}
                    </Text>
                    <Text style={styles.dropdownItemText}>{mecanica.nombre}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
            {errUbicacion ? <Text style={styles.errorText}>{errUbicacion}</Text> : null}

            {/* Botón Guardar */}
            <Pressable
              onPress={guardar}
              style={({ pressed }) => [styles.saveBtn, pressed && styles.saveBtnPressed]}
            >
              {({ pressed }) => (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <FontAwesome name="check-circle" size={16} color={pressed ? '#FFFFFF' : '#000000'} />
                  <Text style={[styles.saveBtnText, pressed && styles.saveBtnTextPressed]}>
                    ACTUALIZAR SOLICITUD
                  </Text>
                </View>
              )}
            </Pressable>
          </ScrollView>
        </View>

        {/* MODAL CALENDARIO */}
        <Modal visible={calendarVisible} transparent animationType="fade" onRequestClose={() => setCalendarVisible(false)}>
          <Pressable style={styles.calendarOverlay} onPress={() => setCalendarVisible(false)}>
            <Pressable style={styles.calendarModal} onPress={(e) => e.stopPropagation()}>
              <View style={styles.calendarHeader}>
                <Pressable 
                  onPress={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))} 
                  style={styles.calendarNavBtn}
                >
                  <Text style={styles.calendarNavText}>‹</Text>
                </Pressable>
                <Text style={styles.calendarMonthLabel}>
                  {calendarMonth.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).toUpperCase()}
                </Text>
                <Pressable 
                  onPress={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))} 
                  style={styles.calendarNavBtn}
                >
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
                  const isSelected = fechaCita?.toDateString() === day.toDateString();
                  const isPast = day < hoy;
                  const maxDate = new Date(hoy);
                  maxDate.setDate(maxDate.getDate() + 60);
                  const isTooFarFuture = day > maxDate;
                  
                  // Obtener disponibilidad del día completo (según total de reservas)
                  let nivelDia: 'verde' | 'naranja' | 'rojo' | 'bloqueado' | null = null;
                  if (!isPast && !isTooFarFuture) {
                    // Aplicar colores a TODOS los días (lunes-domingo)
                    nivelDia = obtenerNivelDisponibilidadDia(day, solicitud?.id);
                  }
                  
                  const isDayBlocked = nivelDia === 'bloqueado';
                  const isDisabled = isPast || isTooFarFuture || isDayBlocked;
                  
                  return (
                    <Pressable 
                      key={i} 
                      style={[
                        styles.calendarCell, 
                        isSelected && styles.calendarCellSelected,
                        isDisabled && styles.calendarCellDisabled,
                        !isDisabled && !isSelected && nivelDia === 'verde' && styles.calendarCellDisponible,
                        !isDisabled && !isSelected && nivelDia === 'naranja' && styles.calendarCellMedio,
                        !isDisabled && !isSelected && nivelDia === 'rojo' && styles.calendarCellBajo,
                        isDayBlocked && styles.calendarCellLleno,
                      ]} 
                      onPress={() => { 
                        if (!isDisabled) {
                          setFechaCita(day); 
                          setCalendarVisible(false);
                          setErrFechaCita('');
                        }
                      }}
                      disabled={isDisabled}
                    >
                      <Text style={[
                        styles.calendarCellText, 
                        isSelected && styles.calendarCellSelectedText,
                        isDisabled && styles.calendarCellDisabledText,
                      ]}>
                        {day.getDate()}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Pressable 
                onPress={() => setCalendarVisible(false)} 
                style={({ pressed }) => [
                  styles.calendarCloseBtn, 
                  pressed && styles.calendarCloseBtnPressed
                ]}
              >
                {({ pressed }) => (
                  <Text style={[
                    styles.calendarCloseBtnText, 
                    pressed && styles.calendarCloseBtnTextPressed
                  ]}>
                    ACEPTAR
                  </Text>
                )}
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      </KeyboardAvoidingView>
    </Modal>
  );
}
