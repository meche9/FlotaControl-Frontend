import { useState, useMemo, useEffect, useRef } from 'react';
import {
    Truck,
    Calendar,
    Search,
    X,
    CheckCircle2,
    MapPin,
    Download,
    Save,
    RotateCw,
    CornerDownRight,
    Package,
    ArrowRightLeft,
    Check,
    AlertCircle,
    ChevronDown,
    ChevronRight,
    ChevronsDownUp,
    ChevronsUpDown,
    MessageSquare,
    Sparkles,
    Coins,
    RefreshCw,
    Repeat2,
    Link2,
    Building2,
    Pencil,
    Banknote,
    Copy,
    Plus,
    Fuel,
    Receipt,
    Hash,
    Trash2,
} from 'lucide-react';
import { Button, Modal } from '../../components/ui';
import { programacionService, type GuiaProgramada, type GuiaViajeRecargoItem } from '../../services/programacionService';
import { vehiculosService, type Vehiculo } from '../../services/vehiculosService';
import { conductoresService, type Conductor } from '../../services/conductoresService';
import { puntosCargaService, type PuntoCargaDescarga } from '../../services/puntosCargaService';
import { rutasService, type Ruta, type RecargoGeneral } from '../../services/rutasService';

// ============================================================================
// INTERFACES & MODELOS
// ============================================================================

export interface ViajeFleteItem {
    idOrden: string;
    nroTransporte: string;
    fecha: string;
    hora: string;
    fechaISO: string;
    fleteBase: number;
    montoAnticipoConductor: number;
    monedaAnticipo?: 'Bs' | 'USD';
    montoGasoil?: number;
    origenCodigo: string;
    origenNombre: string;
    idPuntoOrigen: string;
    destinoCodigo: string;
    destinoNombre: string;
    idPuntoDestino: string;
    idRuta: string;
    nombreRuta?: string;
    distanciaKm?: number;
    idCliente: string;
    clienteNombre?: string;
    idVehiculoMotriz: string | null;
    vehiculoMotrizNombre: string;
    idAcoplado: string | null;
    acopladoNombre: string;
    idConductor: string | null;
    conductorNombre: string;
    conductorIniciales: string;
    conductorEstado: string;
    conductorCedula?: string | null;
    conductorTelefono?: string | null;
    conductorBanco?: string | null;
    conductorNroCuenta?: string | null;
    conductorPagoMovil?: string | null;
    estadoOrden: 'En Tránsito' | 'Programado' | 'En Andén' | 'Cancelado' | string;
    estadoFacturacion: 'Sin_Facturar' | 'Facturado' | 'Cobrado' | string;
    fechaFacturacion?: string | null;
    nroFactura?: string | null;
    prioridad: string | null;
    fisico: boolean;
    observaciones: string | null;
    guiasViajesRecargos: GuiaViajeRecargoItem[];
    esRetorno: boolean;
    idOrdenPadre: string | null;
}

export interface RecargoModalItem {
    idRecargo?: string;
    idViajeRecargo?: string;
    concepto: string;
    tipoCalculo: string;
    valor: string | number;
    moneda?: 'Bs' | 'USD';
    selected: boolean;
    observaciones?: string;
}

// Helper para parsear fechas tomando únicamente la fecha (día, mes, año) sin que la hora o zona horaria altere el día
function formatearFechaHora(fechaStr?: string | null) {
    const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

    if (!fechaStr) {
        const hoy = new Date();
        const dia = String(hoy.getDate()).padStart(2, '0');
        const mes = meses[hoy.getMonth()];
        const anio = hoy.getFullYear();
        return { fecha: `${dia} ${mes} ${anio}`, hora: '', iso: `${anio}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${dia}` };
    }

    const raw = String(fechaStr).trim();
    const soloFecha = raw.split(/[T\s]/)[0].replace(/\./g, '/').replace(/-/g, '/');

    let anio = 0;
    let mes = 0;
    let dia = 0;

    // 1. Formato YYYY/MM/DD
    const matchYMD = soloFecha.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
    if (matchYMD) {
        anio = parseInt(matchYMD[1], 10);
        mes = parseInt(matchYMD[2], 10);
        dia = parseInt(matchYMD[3], 10);
    } else {
        // 2. Formato DD/MM/YYYY
        const matchDMY = soloFecha.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
        if (matchDMY) {
            dia = parseInt(matchDMY[1], 10);
            mes = parseInt(matchDMY[2], 10);
            anio = parseInt(matchDMY[3], 10);
            if (anio < 100) anio += 2000;
        }
    }

    if (anio >= 2000 && anio <= 2100 && mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31) {
        const diaStr = String(dia).padStart(2, '0');
        const mesStr = String(mes).padStart(2, '0');
        const mesNombre = meses[mes - 1] || mesStr;
        return {
            fecha: `${diaStr} ${mesNombre} ${anio}`,
            hora: '',
            iso: `${anio}-${mesStr}-${diaStr}`,
        };
    }

    // Fallback con UTC para no cambiar de día por zona horaria
    const d = new Date(raw);
    if (isNaN(d.getTime())) {
        return { fecha: soloFecha || raw, hora: '', iso: soloFecha };
    }

    const diaUtc = String(d.getUTCDate()).padStart(2, '0');
    const mesUtc = meses[d.getUTCMonth()];
    const anioUtc = d.getUTCFullYear();

    return {
        fecha: `${diaUtc} ${mesUtc} ${anioUtc}`,
        hora: '',
        iso: `${anioUtc}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${diaUtc}`,
    };
}

function obtenerIniciales(nombre?: string | null): string {
    if (!nombre) return 'OP';
    const partes = nombre.trim().split(/\s+/);
    if (partes.length >= 2) {
        return (partes[0][0] + partes[1][0]).toUpperCase();
    }
    return partes[0].slice(0, 2).toUpperCase();
}

function formatearFechaCorta(fechaStr?: string) {
    if (!fechaStr) return '';
    const partes = fechaStr.split('-');
    if (partes.length !== 3) return fechaStr;
    const [y, m, d] = partes;
    const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const mesNombre = meses[parseInt(m, 10) - 1] || m;
    return `${parseInt(d, 10)} ${mesNombre} ${y}`;
}

function formatearRangoLegible(inicio?: string, fin?: string, preset?: string) {
    if (!inicio && !fin) return preset === 'todos' ? 'Todos los Viajes' : 'Seleccionar Fecha';
    if (inicio && fin && inicio === fin) return `Fecha: ${formatearFechaCorta(inicio)}`;
    if (inicio && fin) return `${formatearFechaCorta(inicio)} – ${formatearFechaCorta(fin)}`;
    if (inicio) return `Desde ${formatearFechaCorta(inicio)}`;
    if (fin) return `Hasta ${formatearFechaCorta(fin)}`;
    return 'Intervalo de Fechas';
}

function obtenerFechasPorPreset(preset: 'hoy' | 'semana' | 'mes' | 'todos') {
    const hoy = new Date();
    const formatYMD = (d: Date) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const dia = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${dia}`;
    };

    if (preset === 'hoy') {
        const str = formatYMD(hoy);
        return { inicio: str, fin: str };
    }

    if (preset === 'semana') {
        const diaSemana = hoy.getDay();
        const diffLunes = diaSemana === 0 ? -6 : 1 - diaSemana;
        const lunes = new Date(hoy);
        lunes.setDate(hoy.getDate() + diffLunes);
        const domingo = new Date(lunes);
        domingo.setDate(lunes.getDate() + 6);
        return { inicio: formatYMD(lunes), fin: formatYMD(domingo) };
    }

    if (preset === 'mes') {
        const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        const ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
        return { inicio: formatYMD(primerDia), fin: formatYMD(ultimoDia) };
    }

    return { inicio: '', fin: '' };
}

export default function AsignacionRecursos() {
    // Estado de viajes cargados (inicia vacío al entrar a la página)
    const [viajes, setViajes] = useState<ViajeFleteItem[]>([]);
    const [cargando, setCargando] = useState<boolean>(false);
    const [busqueda, setBusqueda] = useState<string>('');
    const [excluirCancelados, setExcluirCancelados] = useState<boolean>(true);
    const [filtroFisico, setFiltroFisico] = useState<'todos' | 'true' | 'false'>('todos');
    const [filtroTipoRegistro, setFiltroTipoRegistro] = useState<'todos' | 'con_plancha' | 'sin_plancha' | 'solo_planchas'>('todos');
    const [gruposContraidos, setGruposContraidos] = useState<Set<string>>(() => new Set());
    const [hoveredGroupId, setHoveredGroupId] = useState<string | null>(null);

    // Intervalo de fechas para auditoría (sin fecha predeterminada)
    const [fechaInicio, setFechaInicio] = useState<string>('');
    const [fechaFin, setFechaFin] = useState<string>('');
    const [presetFecha, setPresetFecha] = useState<'hoy' | 'semana' | 'mes' | 'todos' | 'personalizado' | ''>('');
    const [popoverFechaAbierto, setPopoverFechaAbierto] = useState<boolean>(false);
    const [tempInicio, setTempInicio] = useState<string>('');
    const [tempFin, setTempFin] = useState<string>('');

    // Catálogos auxiliares
    const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
    const [conductores, setConductores] = useState<Conductor[]>([]);
    const [puntos, setPuntos] = useState<PuntoCargaDescarga[]>([]);
    const [rutasCatalogo, setRutasCatalogo] = useState<Ruta[]>([]);
    const [, setRecargosGeneralesCatalogo] = useState<RecargoGeneral[]>([]);

    // Toast / feedback state
    const [toast, setToast] = useState<{ visible: boolean; mensaje: string; tipo: 'ok' | 'error' | 'info' }>({
        visible: false,
        mensaje: '',
        tipo: 'info',
    });

    const mostrarToast = (mensaje: string, tipo: 'ok' | 'error' | 'info' = 'info') => {
        setToast({ visible: true, mensaje, tipo });
        setTimeout(() => {
            setToast((prev) => ({ ...prev, visible: false }));
        }, 3800);
    };

    // ==========================================================================
    // MODAL 1: GESTIÓN DE RECARGOS
    // ==========================================================================
    const [modalRecargosAbierto, setModalRecargosAbierto] = useState<boolean>(false);
    const [viajeSeleccionadoRecargos, setViajeSeleccionadoRecargos] = useState<ViajeFleteItem | null>(null);
    const [recargosModalItems, setRecargosModalItems] = useState<RecargoModalItem[]>([]);
    const [origenRecargosModal, setOrigenRecargosModal] = useState<'rutas_recargos' | 'recargos_generales'>('rutas_recargos');
    const [recargosModalLoading, setRecargosModalLoading] = useState<boolean>(false);
    const [recargosFiltroTexto, setRecargosFiltroTexto] = useState<string>('');
    const [guardandoRecargos, setGuardandoRecargos] = useState<boolean>(false);

    const recargosSeleccionados = useMemo(() => {
        return recargosModalItems.filter((r) => r.selected);
    }, [recargosModalItems]);

    const resumenRecargosModal = useMemo(() => {
        let totalUSD = 0;
        let totalBs = 0;

        for (const curr of recargosSeleccionados) {
            if (curr.tipoCalculo === 'Porcentaje') continue;
            const val = Math.max(0, parseFloat(String(curr.valor)) || 0);
            if (curr.moneda === 'Bs') {
                totalBs += val;
            } else {
                totalUSD += val;
            }
        }

        return { totalUSD, totalBs };
    }, [recargosSeleccionados]);

    const recargosFiltradosModal = useMemo(() => {
        const q = recargosFiltroTexto.trim().toLowerCase();
        if (!q) return recargosModalItems;
        return recargosModalItems.filter((r) =>
            r.concepto.toLowerCase().includes(q)
        );
    }, [recargosModalItems, recargosFiltroTexto]);

    // ==========================================================================
    // MODAL 2: PLANCHA DE RETORNO (CREACIÓN Y EDICIÓN)
    // ==========================================================================
    const [modalRetornoAbierto, setModalRetornoAbierto] = useState<boolean>(false);
    const [viajeSeleccionadoRetorno, setViajeSeleccionadoRetorno] = useState<ViajeFleteItem | null>(null);
    const [planchaEditando, setPlanchaEditando] = useState<ViajeFleteItem | null>(null);
    const [planchaBaseAdicional, setPlanchaBaseAdicional] = useState<ViajeFleteItem | null>(null);
    const [nroTransporteRetorno, setNroTransporteRetorno] = useState<string>('');
    const [puntoRegresoSeleccionado, setPuntoRegresoSeleccionado] = useState<string>('');
    const [showPuntoRegresoDropdown, setShowPuntoRegresoDropdown] = useState<boolean>(false);
    const [busquedaPuntoRegreso, setBusquedaPuntoRegreso] = useState<string>('');
    const puntoRegresoDropdownRef = useRef<HTMLDivElement>(null);
    const [montoRetorno, setMontoRetorno] = useState<string>('0');
    const [observacionRetorno, setObservacionRetorno] = useState<string>('Retorno de Plancha en vacío');
    const [guardandoRetorno, setGuardandoRetorno] = useState<boolean>(false);
    const [errorRetorno, setErrorRetorno] = useState<string | null>(null);

    // Helper: normalizar código o nombre de punto para comparar equivalencias (ej. C054-P vs C054 / CD ARAGUA vs CD Aragua)
    const normalizarTextoPunto = (str?: string | null) =>
        (str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

    const normalizarCodigoPunto = (cod?: string | null) =>
        (cod || '').trim().toUpperCase().replace(/-[A-Z0-9]+$/, '');

    const puntosSonEquivalentes = (
        idA?: string | null,
        codA?: string | null,
        nomA?: string | null,
        idB?: string | null,
        codB?: string | null,
        nomB?: string | null
    ): boolean => {
        if (idA && idB && idA === idB) return true;
        const cA = (codA || '').trim().toUpperCase();
        const cB = (codB || '').trim().toUpperCase();
        if (cA && cB && (cA === cB || normalizarCodigoPunto(cA) === normalizarCodigoPunto(cB))) {
            return true;
        }
        const nA = normalizarTextoPunto(nomA);
        const nB = normalizarTextoPunto(nomB);
        if (nA && nB && (nA === nB || nA.includes(nB) || nB.includes(nA))) {
            return true;
        }
        return false;
    };

    // Helper: resuelve la ruta que corresponde exactamente al origen y destino del viaje
    const resolverRutaDeViaje = (
        params: {
            idRuta?: string | null;
            idCliente?: string | null;
            idPuntoOrigen?: string | null;
            origenCodigo?: string | null;
            origenNombre?: string | null;
            idPuntoDestino?: string | null;
            destinoCodigo?: string | null;
            destinoNombre?: string | null;
            esRetorno?: boolean;
            rutaRelacion?: any;
        },
        listaRutas: Ruta[] = rutasCatalogo
    ): Ruta | null => {
        const {
            idRuta,
            idCliente,
            idPuntoOrigen,
            origenCodigo,
            origenNombre,
            idPuntoDestino,
            destinoCodigo,
            destinoNombre,
            esRetorno,
            rutaRelacion,
        } = params;

        const coincideDirecta = (r: any) =>
            r &&
            puntosSonEquivalentes(
                idPuntoOrigen,
                origenCodigo,
                origenNombre,
                r.idPuntoOrigen,
                r.puntoOrigen?.codigoPuntoc,
                r.puntoOrigen?.nombreSede
            ) &&
            puntosSonEquivalentes(
                idPuntoDestino,
                destinoCodigo,
                destinoNombre,
                r.idPuntoDestino,
                r.puntoDestino?.codigoPuntoc,
                r.puntoDestino?.nombreSede
            );

        const coincideInversa = (r: any) =>
            Boolean(esRetorno) &&
            r &&
            puntosSonEquivalentes(
                idPuntoDestino,
                destinoCodigo,
                destinoNombre,
                r.idPuntoOrigen,
                r.puntoOrigen?.codigoPuntoc,
                r.puntoOrigen?.nombreSede
            ) &&
            puntosSonEquivalentes(
                idPuntoOrigen,
                origenCodigo,
                origenNombre,
                r.idPuntoDestino,
                r.puntoDestino?.codigoPuntoc,
                r.puntoDestino?.nombreSede
            );

        // 1. Coincidencia exacta por UUID de puntos (origen -> destino)
        const exactaUuid = listaRutas.find(
            (r) => idPuntoOrigen && idPuntoDestino && r.idPuntoOrigen === idPuntoOrigen && r.idPuntoDestino === idPuntoDestino
        );
        if (exactaUuid) return exactaUuid;

        // 2. Si es retorno, coincidencia exacta inversa por UUID (destino -> origen)
        if (esRetorno && idPuntoOrigen && idPuntoDestino) {
            const inversaUuid = listaRutas.find(
                (r) => r.idPuntoOrigen === idPuntoDestino && r.idPuntoDestino === idPuntoOrigen
            );
            if (inversaUuid) return inversaUuid;
        }

        // 3. Verificar si la ruta actualmente asignada (por idRuta o relación) sí corresponde a los puntos de origen y destino
        const rutaPorId = idRuta ? listaRutas.find((r) => r.idRuta === idRuta) || rutaRelacion : rutaRelacion;
        if (rutaPorId && (coincideDirecta(rutaPorId) || coincideInversa(rutaPorId))) {
            return rutaPorId;
        }

        // 4. Buscar en el catálogo por equivalencia de código o nombre de sede (priorizando mismo cliente)
        const equivalenteCliente =
            (idCliente ? listaRutas.find((r) => r.idCliente === idCliente && coincideDirecta(r)) : null) ||
            listaRutas.find((r) => coincideDirecta(r));
        if (equivalenteCliente) return equivalenteCliente;

        if (esRetorno) {
            const equivalenteInversa =
                (idCliente ? listaRutas.find((r) => r.idCliente === idCliente && coincideInversa(r)) : null) ||
                listaRutas.find((r) => coincideInversa(r));
            if (equivalenteInversa) return equivalenteInversa;
        }

        return null;
    };

    // Helper: dado que la plancha va de Origen B -> Destino C,
    // busca en la tabla rutas la ruta inversa registrada (Origen C -> Destino B)
    const buscarRutaContraria = (
        idOrigenPlanchaB: string,
        idDestinoPlanchaC: string,
        listaRutas: Ruta[] = rutasCatalogo
    ): Ruta | null => {
        if (!idOrigenPlanchaB || !idDestinoPlanchaC) return null;

        // 1. Priorizar ruta C -> B (destino de la plancha como origen en tabla rutas, y origen de la plancha como destino)
        const exactaInversa = listaRutas.find(
            (r) => r.idPuntoOrigen === idDestinoPlanchaC && r.idPuntoDestino === idOrigenPlanchaB
        );
        if (exactaInversa) return exactaInversa;

        // 2. Fallback por códigos de sede si algún punto difiere en UUID pero coincide en código
        const pOrigB = puntos.find((p) => p.idPunto === idOrigenPlanchaB);
        const pDestC = puntos.find((p) => p.idPunto === idDestinoPlanchaC);
        if (pOrigB?.codigoPuntoc && pDestC?.codigoPuntoc) {
            const porCodigoInversa = listaRutas.find(
                (r) =>
                    r.puntoOrigen?.codigoPuntoc === pDestC.codigoPuntoc &&
                    r.puntoDestino?.codigoPuntoc === pOrigB.codigoPuntoc
            );
            if (porCodigoInversa) return porCodigoInversa;
        }

        // 3. Fallback secundario: si existiera registrada directamente B -> C
        const directa = listaRutas.find(
            (r) => r.idPuntoOrigen === idOrigenPlanchaB && r.idPuntoDestino === idDestinoPlanchaC
        );
        return directa || null;
    };

    // Ruta contraria C -> B detectada para la selección actual en el modal de plancha
    const rutaContrariaActiva = useMemo(() => {
        if (!viajeSeleccionadoRetorno || !puntoRegresoSeleccionado) return null;
        return buscarRutaContraria(
            viajeSeleccionadoRetorno.idPuntoDestino,
            puntoRegresoSeleccionado,
            rutasCatalogo
        );
    }, [viajeSeleccionadoRetorno, puntoRegresoSeleccionado, rutasCatalogo, puntos]);

    const tarifaReferenciaRuta = useMemo(() => {
        if (rutaContrariaActiva && rutaContrariaActiva.montoTarifa !== undefined && rutaContrariaActiva.montoTarifa !== null) {
            const val = Number(rutaContrariaActiva.montoTarifa);
            if (!isNaN(val)) return val;
        }
        return Number(viajeSeleccionadoRetorno?.fleteBase || 0);
    }, [rutaContrariaActiva, viajeSeleccionadoRetorno]);

    // Cliente detectado para el viaje de retorno
    const idClienteRetorno = useMemo(() => {
        if (!viajeSeleccionadoRetorno) return null;
        if (viajeSeleccionadoRetorno.idCliente) return viajeSeleccionadoRetorno.idCliente;
        // Si no viene en el viaje, buscarlo a través de los puntos de origen o destino
        const pOrigen = puntos.find((p) => p.idPunto === viajeSeleccionadoRetorno.idPuntoOrigen);
        if (pOrigen?.idCliente) return pOrigen.idCliente;
        const pDestino = puntos.find((p) => p.idPunto === viajeSeleccionadoRetorno.idPuntoDestino);
        if (pDestino?.idCliente) return pDestino.idCliente;
        return null;
    }, [viajeSeleccionadoRetorno, puntos]);

    // Puntos de carga y descarga filtrados exclusivamente por el mismo cliente del viaje
    const puntosClienteRetorno = useMemo(() => {
        if (!viajeSeleccionadoRetorno) return [];

        let list: PuntoCargaDescarga[] = [];
        if (idClienteRetorno) {
            list = puntos.filter(
                (p) => p.idCliente === idClienteRetorno && (p.activo === true || p.activo === undefined)
            );
        }

        // Garantizar que el punto de origen del viaje inicial esté en la lista
        if (
            viajeSeleccionadoRetorno.idPuntoOrigen &&
            !list.some((p) => p.idPunto === viajeSeleccionadoRetorno.idPuntoOrigen)
        ) {
            list.unshift({
                idPunto: viajeSeleccionadoRetorno.idPuntoOrigen,
                idCliente: idClienteRetorno || viajeSeleccionadoRetorno.idCliente,
                codigoPuntoc: viajeSeleccionadoRetorno.origenCodigo,
                nombreSede: viajeSeleccionadoRetorno.origenNombre,
                tipoPunto: 'Origen' as any,
                direccion: '',
                ciudad: '',
                estado: '',
                activo: true,
                fechaCreacion: new Date().toISOString(),
            });
        }
        return list;
    }, [puntos, viajeSeleccionadoRetorno, idClienteRetorno]);

    const puntosClienteRetornoFiltrados = useMemo(() => {
        const q = normalizarTextoPunto(busquedaPuntoRegreso);
        if (!q) return puntosClienteRetorno;
        return puntosClienteRetorno.filter((p) => {
            const nombreNorm = normalizarTextoPunto(p.nombreSede);
            const ciudadNorm = normalizarTextoPunto(p.ciudad);
            return nombreNorm.includes(q) || ciudadNorm.includes(q);
        });
    }, [puntosClienteRetorno, busquedaPuntoRegreso]);

    const puntoRegresoActualObj = useMemo(() => {
        return puntosClienteRetorno.find((p) => p.idPunto === puntoRegresoSeleccionado) || null;
    }, [puntosClienteRetorno, puntoRegresoSeleccionado]);

    useEffect(() => {
        if (!modalRetornoAbierto) {
            setShowPuntoRegresoDropdown(false);
            setBusquedaPuntoRegreso('');
        }
    }, [modalRetornoAbierto]);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (puntoRegresoDropdownRef.current && !puntoRegresoDropdownRef.current.contains(e.target as Node)) {
                setShowPuntoRegresoDropdown(false);
            }
        };
        if (showPuntoRegresoDropdown) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showPuntoRegresoDropdown]);

    // ==========================================================================
    // MODAL 3: ASIGNACIÓN DE RECURSOS (MACK & BATEA)
    // ==========================================================================
    const [modalRecursosAbierto, setModalRecursosAbierto] = useState<boolean>(false);
    const [viajeSeleccionadoRecursos, setViajeSeleccionadoRecursos] = useState<ViajeFleteItem | null>(null);
    const [selVehiculoMotriz, setSelVehiculoMotriz] = useState<string>('');
    const [selAcoplado, setSelAcoplado] = useState<string>('');
    const [selConductor, setSelConductor] = useState<string>('');
    const [guardandoRecursos, setGuardandoRecursos] = useState<boolean>(false);

    // ==========================================================================
    // MODAL 4: ANTICIPO DE CONDUCTOR
    // ==========================================================================
    const [modalAnticipoAbierto, setModalAnticipoAbierto] = useState<boolean>(false);
    const [viajeSeleccionadoAnticipo, setViajeSeleccionadoAnticipo] = useState<ViajeFleteItem | null>(null);
    const [montoAnticipoInput, setMontoAnticipoInput] = useState<string>('');
    const [monedaAnticipoInput, setMonedaAnticipoInput] = useState<'Bs' | 'USD'>('Bs');
    const [incluirGasoil, setIncluirGasoil] = useState<boolean>(false);
    const [montoGasoilInput, setMontoGasoilInput] = useState<string>('');
    const [guardandoAnticipo, setGuardandoAnticipo] = useState<boolean>(false);
    const [campoCopiado, setCampoCopiado] = useState<'cedula' | 'pagoMovil' | 'cuenta' | null>(null);

    // ==========================================================================
    // MODAL 5: FACTURACIÓN DE VIAJE (ASIGNAR FACTURA Y FECHA)
    // ==========================================================================
    const [modalFacturaAbierto, setModalFacturaAbierto] = useState<boolean>(false);
    const [viajeSeleccionadoFactura, setViajeSeleccionadoFactura] = useState<ViajeFleteItem | null>(null);
    const [nroFacturaInput, setNroFacturaInput] = useState<string>('');
    const [fechaFacturacionInput, setFechaFacturacionInput] = useState<string>('');
    const [guardandoFactura, setGuardandoFactura] = useState<boolean>(false);

    // ==========================================================================
    // MODAL 6: ELIMINAR PLANCHA DE RETORNO (SOLO SI NO ESTÁ FACTURADA)
    // ==========================================================================
    const [modalEliminarPlanchaAbierto, setModalEliminarPlanchaAbierto] = useState<boolean>(false);
    const [planchaAEliminar, setPlanchaAEliminar] = useState<ViajeFleteItem | null>(null);
    const [eliminandoPlancha, setEliminandoPlancha] = useState<boolean>(false);

    const handleCopiarDatoBancario = async (texto: string, tipo: 'cedula' | 'pagoMovil' | 'cuenta', etiqueta: string) => {
        if (!texto || texto === '—') {
            mostrarToast(`No hay ${etiqueta.toLowerCase()} registrado en base de datos para copiar`, 'info');
            return;
        }
        try {
            await navigator.clipboard.writeText(texto);
            setCampoCopiado(tipo);
            mostrarToast(`${etiqueta} copiado al portapapeles`, 'ok');
            setTimeout(() => {
                setCampoCopiado((prev) => (prev === tipo ? null : prev));
            }, 2200);
        } catch {
            mostrarToast(`No se pudo copiar ${etiqueta.toLowerCase()}`, 'error');
        }
    };

    // ==========================================================================
    // CARGA DE CATÁLOGOS Y CONSULTA DE VIAJES
    // ==========================================================================
    const cargarCatalogosBase = async () => {
        try {
            const [vecs, conds, pts, rts, recGen] = await Promise.all([
                vehiculosService.getVehiculos().catch(() => []),
                conductoresService.getConductores().catch(() => []),
                puntosCargaService.getPuntos().catch(() => []),
                rutasService.getRutas().catch(() => []),
                rutasService.getRecargosGenerales().catch(() => []),
            ]);

            setVehiculos(vecs || []);
            setConductores(conds || []);
            setPuntos(pts || []);
            setRutasCatalogo(rts || []);
            setRecargosGeneralesCatalogo(recGen || []);
        } catch {
            // Silencioso en carga inicial de catálogos
        }
    };

    const cargarDatos = async (inicioParam?: string, finParam?: string, forzarTodos: boolean = false) => {
        const ini = inicioParam !== undefined ? inicioParam : fechaInicio;
        const fn = finParam !== undefined ? finParam : fechaFin;

        // Si no hay fechas seleccionadas y no se solicitó explícitamente ver todos, mantener la tabla vacía
        if (!ini && !fn && !forzarTodos && presetFecha !== 'todos') {
            setViajes([]);
            return;
        }

        setCargando(true);

        try {
            const params: any = { estadoOrden: 'todos' };
            if (ini && ini.trim()) params.fechaInicio = ini.trim();
            if (fn && fn.trim()) params.fechaFin = fn.trim();

            const [guiasBd, vecs, conds, pts, rts, recGen] = await Promise.all([
                programacionService.getGuiasProgramadas(params),
                vehiculosService.getVehiculos().catch(() => []),
                conductoresService.getConductores().catch(() => []),
                puntosCargaService.getPuntos().catch(() => []),
                rutasService.getRutas().catch(() => []),
                rutasService.getRecargosGenerales().catch(() => []),
            ]);

            setVehiculos(vecs || []);
            setConductores(conds || []);
            setPuntos(pts || []);
            setRutasCatalogo(rts || []);
            setRecargosGeneralesCatalogo(recGen || []);

            // Mapear viajes desde base de datos
            const listaMapeada: ViajeFleteItem[] = (guiasBd || []).map((g: GuiaProgramada) => {
                const fh = formatearFechaHora(g.fechaProgramadaCarga);
                const obs = g.observaciones || '';
                const obsTrimmed = obs.trimStart();
                const esRet = obsTrimmed.startsWith('[RETORNO_DE:');
                let idPadre: string | null = null;
                const matchPadre = esRet ? obsTrimmed.match(/^\[RETORNO_DE:([a-zA-Z0-9-]+)\]/) : null;
                if (matchPadre && matchPadre[1]) {
                    idPadre = matchPadre[1];
                }

                const formatearVehiculo = (
                    v?: { placa?: string | null; marca?: string | null; modelo?: string | null } | null,
                    fallbackMarca = '',
                ) => {
                    if (!v) return '';
                    const placa = (v.placa || '').trim();
                    const marcaModelo = `${v.marca || fallbackMarca} ${v.modelo || ''}`.trim();
                    if (placa && marcaModelo) return `${placa} • ${marcaModelo}`;
                    return placa || marcaModelo;
                };

                const nombreMack = g.vehiculoMotriz
                    ? formatearVehiculo(g.vehiculoMotriz)
                    : g.conductor?.vehiculoHabitual
                        ? formatearVehiculo(g.conductor.vehiculoHabitual)
                        : 'Sin unidad motriz';

                const nombreBatea = g.acoplado
                    ? formatearVehiculo(g.acoplado)
                    : 'Sin acoplado';

                const condNombre = g.conductor
                    ? `${g.conductor.nombres || ''} ${g.conductor.apellidos || ''}`.trim()
                    : 'Sin conductor asignado';

                const rutaResuelta = resolverRutaDeViaje(
                    {
                        idRuta: g.idRuta,
                        idCliente: g.idCliente || g.cliente?.idCliente,
                        idPuntoOrigen: g.idPuntoOrigen,
                        origenCodigo: g.puntoOrigen?.codigoPuntoc,
                        origenNombre: g.puntoOrigen?.nombreSede,
                        idPuntoDestino: g.idPuntoDestino,
                        destinoCodigo: g.puntoDestino?.codigoPuntoc,
                        destinoNombre: g.puntoDestino?.nombreSede,
                        esRetorno: esRet,
                        rutaRelacion: (g as any).ruta,
                    },
                    rts || []
                );

                const fleteBaseReal = g.montoFleteCliente !== null && g.montoFleteCliente !== undefined
                    ? Number(g.montoFleteCliente)
                    : Number(rutaResuelta?.montoTarifa ?? (g as any).ruta?.montoTarifa ?? 0);

                const anticipoReal = g.montoAnticipoConductor !== null && g.montoAnticipoConductor !== undefined
                    ? Number(g.montoAnticipoConductor)
                    : 0;

                const gasoilReal = g.montoGasoil !== null && g.montoGasoil !== undefined
                    ? Number(g.montoGasoil)
                    : 0;

                const nombreRutaValidado =
                    rutaResuelta?.nombreRuta ||
                    `${g.puntoOrigen?.nombreSede || ''} — ${g.puntoDestino?.nombreSede || ''}`;

                const distanciaResuelta =
                    rutaResuelta?.distanciaKm !== undefined && rutaResuelta?.distanciaKm !== null
                        ? Number(rutaResuelta.distanciaKm)
                        : (g as any).ruta?.distanciaKm !== undefined && (g as any).ruta?.distanciaKm !== null
                            ? Number((g as any).ruta.distanciaKm)
                            : undefined;

                return {
                    idOrden: g.idOrden,
                    nroTransporte: g.nroTransporte || g.idOrden,
                    fecha: fh.fecha,
                    hora: fh.hora,
                    fechaISO: fh.iso,
                    fleteBase: !isNaN(fleteBaseReal) ? fleteBaseReal : 0,
                    montoAnticipoConductor: !isNaN(anticipoReal) ? anticipoReal : 0,
                    monedaAnticipo: 'Bs',
                    montoGasoil: !isNaN(gasoilReal) ? gasoilReal : 0,
                    origenCodigo: g.puntoOrigen?.codigoPuntoc || '',
                    origenNombre: g.puntoOrigen?.nombreSede || '',
                    idPuntoOrigen: g.idPuntoOrigen,
                    destinoCodigo: g.puntoDestino?.codigoPuntoc || '',
                    destinoNombre: g.puntoDestino?.nombreSede || '',
                    idPuntoDestino: g.idPuntoDestino,
                    idRuta: rutaResuelta?.idRuta || g.idRuta,
                    nombreRuta: nombreRutaValidado,
                    distanciaKm: distanciaResuelta,
                    idCliente: g.idCliente || g.cliente?.idCliente || '',
                    clienteNombre: g.cliente?.nombreComercial || g.cliente?.razonSocial || '',
                    idVehiculoMotriz: g.idVehiculoMotriz,
                    vehiculoMotrizNombre: nombreMack,
                    idAcoplado: g.idAcoplado,
                    acopladoNombre: nombreBatea,
                    idConductor: g.idConductor,
                    conductorNombre: condNombre,
                    conductorIniciales: obtenerIniciales(g.conductor ? condNombre : '--'),
                    conductorEstado: g.conductor ? (g.conductor as any).estado || 'Activo' : 'Sin asignar',
                    conductorCedula: g.conductor?.cedulaIdentidad || null,
                    conductorTelefono: g.conductor?.telefono || null,
                    conductorBanco: g.conductor?.banco || null,
                    conductorNroCuenta: g.conductor?.nroCuenta || null,
                    conductorPagoMovil: g.conductor?.pagoMovil || null,
                    estadoOrden: g.estadoOrden || 'Programado',
                    estadoFacturacion: g.estadoFacturacion || 'Sin_Facturar',
                    fechaFacturacion: g.fechaFacturacion || null,
                    nroFactura: g.nroFactura || null,
                    prioridad: g.prioridad ?? null,
                    fisico: Boolean(g.fisico),
                    observaciones: g.observaciones,
                    guiasViajesRecargos: g.guiasViajesRecargos || [],
                    esRetorno: esRet,
                    idOrdenPadre: idPadre,
                };
            });

            setViajes(listaMapeada);

            if (ini || fn || forzarTodos) {
                mostrarToast(
                    `Auditoría: ${listaMapeada.length} viajes encontrados para ${formatearRangoLegible(ini, fn, forzarTodos ? 'todos' : presetFecha)}`,
                    'ok'
                );
            }
        } catch (err: any) {
            mostrarToast(`Error al consultar viajes: ${err?.message || err}`, 'error');
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarCatalogosBase();
    }, []);

    // Manejadores para aplicar intervalos de auditoría
    const handleAplicarPreset = (preset: 'hoy' | 'semana' | 'mes' | 'todos') => {
        setPresetFecha(preset);
        const { inicio, fin } = obtenerFechasPorPreset(preset);
        setFechaInicio(inicio);
        setFechaFin(fin);
        setTempInicio(inicio);
        setTempFin(fin);
        setPopoverFechaAbierto(false);
        cargarDatos(inicio, fin, preset === 'todos');
    };

    const handleAplicarRangoPersonalizado = () => {
        if (!tempInicio && !tempFin) {
            mostrarToast('Seleccione al menos una fecha para auditar el rango', 'info');
            return;
        }
        if (tempInicio && tempFin && tempInicio > tempFin) {
            mostrarToast('La fecha "Desde" no puede ser posterior a la fecha "Hasta"', 'error');
            return;
        }
        setFechaInicio(tempInicio);
        setFechaFin(tempFin);
        setPresetFecha('personalizado');
        setPopoverFechaAbierto(false);
        cargarDatos(tempInicio, tempFin);
    };

    // ==========================================================================
    // FILTRADO Y AGRUPAMIENTO JERÁRQUICO (RETORNO DEBAJO DEL VIAJE INICIAL)
    // ==========================================================================
    const viajesFiltrados = useMemo(() => {
        const q = busqueda.trim().toLowerCase();

        return viajes.filter((v) => {
            if (excluirCancelados && v.estadoOrden?.toLowerCase() === 'cancelado') {
                return false;
            }
            if (filtroFisico === 'true' && !v.fisico) {
                return false;
            }
            if (filtroFisico === 'false' && v.fisico) {
                return false;
            }

            if (!q) return true;

            const coincideGuia = v.nroTransporte.toLowerCase().includes(q);
            const coincideFactura = (v.nroFactura || '').toLowerCase().includes(q);
            const coincideChofer = v.conductorNombre.toLowerCase().includes(q);
            const coincideOrigen = v.origenNombre.toLowerCase().includes(q) || v.origenCodigo.toLowerCase().includes(q);
            const coincideDestino = v.destinoNombre.toLowerCase().includes(q) || v.destinoCodigo.toLowerCase().includes(q);
            const coincideMack = v.vehiculoMotrizNombre.toLowerCase().includes(q);
            const coincideBatea = v.acopladoNombre.toLowerCase().includes(q);

            return coincideGuia || coincideFactura || coincideChofer || coincideOrigen || coincideDestino || coincideMack || coincideBatea;
        });
    }, [viajes, busqueda, excluirCancelados, filtroFisico]);

    // Conjunto de viajes iniciales que ya tienen al menos una plancha de retorno asignada
    const padresConPlancha = useMemo(() => {
        const ids = new Set<string>();
        for (const v of viajes) {
            if (v.esRetorno && v.idOrdenPadre) {
                ids.add(v.idOrdenPadre);
            }
        }
        return ids;
    }, [viajes]);

    // Índice rápido por idOrden para localizar el viaje padre incluso si está fuera del filtro actual
    const viajesPorId = useMemo(() => {
        const mapa = new Map<string, ViajeFleteItem>();
        for (const v of viajes) {
            mapa.set(v.idOrden, v);
        }
        return mapa;
    }, [viajes]);

    // Agrupamiento: Coloca los viajes de retorno inmediatamente después de su viaje inicial
    // y construye unidades operativas (Viaje + sus Planchas) para renderizado visual cohesionado
    const gruposOperativos = useMemo(() => {
        const padres: ViajeFleteItem[] = [];
        const retornosPorPadre = new Map<string, ViajeFleteItem[]>();
        const retornosHuerfanos: ViajeFleteItem[] = [];

        const idsPresentes = new Set(viajesFiltrados.map((v) => v.idOrden));

        for (const v of viajesFiltrados) {
            if (v.esRetorno && v.idOrdenPadre && idsPresentes.has(v.idOrdenPadre)) {
                const arr = retornosPorPadre.get(v.idOrdenPadre) || [];
                arr.push(v);
                retornosPorPadre.set(v.idOrdenPadre, arr);
            } else if (v.esRetorno) {
                retornosHuerfanos.push(v);
            } else {
                padres.push(v);
            }
        }

        const rutasPorId = new Map<string, Ruta>();
        for (const r of rutasCatalogo) {
            rutasPorId.set(r.idRuta, r);
        }

        const obtenerDistanciaKm = (v: ViajeFleteItem): number => {
            if (v.distanciaKm !== undefined && Number.isFinite(v.distanciaKm)) {
                return v.distanciaKm;
            }
            const ruta = rutasPorId.get(v.idRuta);
            if (ruta && ruta.distanciaKm !== undefined && ruta.distanciaKm !== null) {
                const km = Number(ruta.distanciaKm);
                if (Number.isFinite(km)) return km;
            }
            return Number.POSITIVE_INFINITY;
        };

        const obtenerPrioridadMs = (prioridad?: string | null): number => {
            if (!prioridad) return Number.POSITIVE_INFINITY;
            const raw = String(prioridad).trim();
            if (!raw) return Number.POSITIVE_INFINITY;
            const normalized = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(raw)
                ? raw.replace(/\s+/, 'T')
                : raw;
            const ts = Date.parse(normalized);
            return Number.isFinite(ts) ? ts : Number.POSITIVE_INFINITY;
        };

        const compararPorFechaConductorPrioridadYKm = (a: ViajeFleteItem, b: ViajeFleteItem) => {
            const fechaA = (a.fechaISO || '').split(/[T\s]/)[0];
            const fechaB = (b.fechaISO || '').split(/[T\s]/)[0];
            const cmpFecha = fechaA.localeCompare(fechaB);
            if (cmpFecha !== 0) return cmpFecha;

            const sinA = !a.idConductor || a.conductorNombre === 'Sin conductor asignado';
            const sinB = !b.idConductor || b.conductorNombre === 'Sin conductor asignado';
            if (sinA && !sinB) return 1;
            if (!sinA && sinB) return -1;
            const cmpConductor = (a.conductorNombre || '').localeCompare(b.conductorNombre || '', 'es', { sensitivity: 'base' });
            if (cmpConductor !== 0) return cmpConductor;

            if (!sinA && !sinB && a.idConductor && b.idConductor && a.idConductor !== b.idConductor) {
                const cmpIdConductor = a.idConductor.localeCompare(b.idConductor);
                if (cmpIdConductor !== 0) return cmpIdConductor;
            }

            const prioridadA = obtenerPrioridadMs(a.prioridad);
            const prioridadB = obtenerPrioridadMs(b.prioridad);
            if (prioridadA !== prioridadB) return prioridadA - prioridadB;

            const kmA = obtenerDistanciaKm(a);
            const kmB = obtenerDistanciaKm(b);
            if (kmA === kmB) return 0;
            return kmA - kmB;
        };

        padres.sort(compararPorFechaConductorPrioridadYKm);
        retornosHuerfanos.sort(compararPorFechaConductorPrioridadYKm);

        interface PlanchaEnGrupo {
            viaje: ViajeFleteItem;
            ordenEnGrupo: number;
            totalEnGrupo: number;
            esAdicional: boolean;
            padreDirecto: ViajeFleteItem | null;
            esHuerfana: boolean;
        }

        interface GrupoOperativo {
            groupId: string;
            padre: ViajeFleteItem | null;
            planchas: PlanchaEnGrupo[];
            totalFletePlanchas: number;
        }

        const grupos: GrupoOperativo[] = [];

        for (const p of padres) {
            const retornos = (retornosPorPadre.get(p.idOrden) || []).slice().sort((a, b) => {
                const esAdicA = (a.observaciones || '').includes('[PLANCHA_ADICIONAL') ? 1 : 0;
                const esAdicB = (b.observaciones || '').includes('[PLANCHA_ADICIONAL') ? 1 : 0;
                if (esAdicA !== esAdicB) return esAdicA - esAdicB;

                const prioridadA = obtenerPrioridadMs(a.prioridad);
                const prioridadB = obtenerPrioridadMs(b.prioridad);
                if (prioridadA !== prioridadB) return prioridadA - prioridadB;
                return 0;
            });

            const listaPlanchasPlanas: ViajeFleteItem[] = [];
            for (const r of retornos) {
                listaPlanchasPlanas.push(r);
                const subRetornos = retornosPorPadre.get(r.idOrden) || [];
                for (const sr of subRetornos) {
                    listaPlanchasPlanas.push(sr);
                }
            }

            const totalEnGrupo = listaPlanchasPlanas.length;
            const planchasEnGrupo: PlanchaEnGrupo[] = listaPlanchasPlanas.map((pl, idx) => ({
                viaje: pl,
                ordenEnGrupo: idx + 1,
                totalEnGrupo,
                esAdicional: (pl.observaciones || '').includes('[PLANCHA_ADICIONAL') || idx > 0,
                padreDirecto: p,
                esHuerfana: false,
            }));

            const totalFletePlanchas = listaPlanchasPlanas.reduce((acc, pl) => acc + Number(pl.fleteBase || 0), 0);

            grupos.push({
                groupId: p.idOrden,
                padre: p,
                planchas: planchasEnGrupo,
                totalFletePlanchas,
            });
        }

        // Agregar retornos sin padre presente en el filtro actual
        for (const r of retornosHuerfanos) {
            const padreReal = r.idOrdenPadre ? viajesPorId.get(r.idOrdenPadre) || null : null;
            grupos.push({
                groupId: `huerfana-${r.idOrden}`,
                padre: null,
                planchas: [
                    {
                        viaje: r,
                        ordenEnGrupo: 1,
                        totalEnGrupo: 1,
                        esAdicional: (r.observaciones || '').includes('[PLANCHA_ADICIONAL'),
                        padreDirecto: padreReal,
                        esHuerfana: true,
                    },
                ],
                totalFletePlanchas: Number(r.fleteBase || 0),
            });
        }

        return grupos;
    }, [viajesFiltrados, rutasCatalogo, viajesPorId]);

    // Contadores de vista por tipo de registro (Viajes vs Planchas)
    const conteosTipoRegistro = useMemo(() => {
        let totalViajes = 0;
        let totalPlanchas = 0;
        let gruposConPlancha = 0;
        let gruposSinPlancha = 0;

        for (const g of gruposOperativos) {
            if (g.padre) {
                totalViajes += 1;
                if (g.planchas.length > 0) {
                    gruposConPlancha += 1;
                } else {
                    gruposSinPlancha += 1;
                }
            }
            totalPlanchas += g.planchas.length;
        }

        return {
            todos: totalViajes + totalPlanchas,
            totalViajes,
            totalPlanchas,
            gruposConPlancha,
            gruposSinPlancha,
        };
    }, [gruposOperativos]);

    // Grupos filtrados según el selector de vista (Todos / Con Plancha / Sin Plancha / Solo Planchas)
    const gruposVisibles = useMemo(() => {
        if (filtroTipoRegistro === 'todos') return gruposOperativos;
        if (filtroTipoRegistro === 'con_plancha') {
            return gruposOperativos.filter((g) => g.padre !== null && g.planchas.length > 0);
        }
        if (filtroTipoRegistro === 'sin_plancha') {
            return gruposOperativos.filter((g) => g.padre !== null && g.planchas.length === 0);
        }
        // solo_planchas: mostrar cada plancha de forma independiente con su referencia al viaje padre
        return gruposOperativos.flatMap((g) =>
            g.planchas.map((pl) => ({
                groupId: `solo-plancha-${pl.viaje.idOrden}`,
                padre: null,
                planchas: [
                    {
                        ...pl,
                        ordenEnGrupo: pl.ordenEnGrupo,
                        totalEnGrupo: pl.totalEnGrupo,
                        esHuerfana: true,
                    },
                ],
                totalFletePlanchas: Number(pl.viaje.fleteBase || 0),
            }))
        );
    }, [gruposOperativos, filtroTipoRegistro]);

    const resumenFilasVisibles = useMemo(() => {
        let cantViajes = 0;
        let cantPlanchas = 0;
        for (const g of gruposVisibles) {
            if (g.padre) cantViajes += 1;
            cantPlanchas += g.planchas.length;
        }
        return {
            cantViajes,
            cantPlanchas,
            total: cantViajes + cantPlanchas,
        };
    }, [gruposVisibles]);

    const idsGruposConPlanchaVisibles = useMemo(() => {
        return gruposVisibles
            .filter((g) => g.padre !== null && g.planchas.length > 0)
            .map((g) => g.groupId);
    }, [gruposVisibles]);

    const todosGruposContraidos = useMemo(() => {
        if (idsGruposConPlanchaVisibles.length === 0) return false;
        return idsGruposConPlanchaVisibles.every((id) => gruposContraidos.has(id));
    }, [idsGruposConPlanchaVisibles, gruposContraidos]);

    const toggleGrupoContraido = (groupId: string) => {
        setGruposContraidos((prev) => {
            const next = new Set(prev);
            if (next.has(groupId)) {
                next.delete(groupId);
            } else {
                next.add(groupId);
            }
            return next;
        });
    };

    const toggleTodosGruposPlanchas = () => {
        if (todosGruposContraidos) {
            setGruposContraidos(new Set());
        } else {
            setGruposContraidos(new Set(idsGruposConPlanchaVisibles));
        }
    };

    // Contadores de KPIs
    const conteoKPI = useMemo(() => {
        const noCanceladas = viajes.filter((v) => v.estadoOrden?.toLowerCase() !== 'cancelado');
        const activas = noCanceladas.length;
        const viajesPrincipales = noCanceladas.filter((v) => !v.esRetorno).length;
        const planchas = noCanceladas.filter((v) => v.esRetorno).length;
        const programadas = viajes.filter((v) => v.estadoOrden?.toLowerCase() === 'programado').length;
        const transito = viajes.filter((v) => v.estadoOrden?.toLowerCase().includes('tránsito') || v.estadoOrden?.toLowerCase().includes('ruta')).length;
        const anden = viajes.filter((v) => v.estadoOrden?.toLowerCase().includes('andén') || v.estadoOrden?.toLowerCase().includes('origen')).length;

        return {
            activas,
            viajesPrincipales,
            planchas,
            programadas,
            transito,
            anden,
        };
    }, [viajes]);

    // Totalización de anticipos asignados en las filas visibles de la tabla
    const resumenAnticipos = useMemo(() => {
        let totalGeneral = 0;
        let totalBs = 0;
        let totalUSD = 0;
        let cantidadConAnticipo = 0;

        const acumularViaje = (viaje: ViajeFleteItem) => {
            const monto = Number(viaje.montoAnticipoConductor || 0) + Number(viaje.montoGasoil || 0);
            if (!isNaN(monto) && monto > 0) {
                totalGeneral += monto;
                cantidadConAnticipo += 1;
                if (viaje.monedaAnticipo === 'USD') {
                    totalUSD += monto;
                } else {
                    totalBs += monto;
                }
            }
        };

        for (const grupo of gruposVisibles) {
            if (grupo.padre) acumularViaje(grupo.padre);
            for (const pl of grupo.planchas) {
                acumularViaje(pl.viaje);
            }
        }

        return {
            totalGeneral,
            totalBs,
            totalUSD,
            cantidadConAnticipo,
        };
    }, [gruposVisibles]);

    // ==========================================================================
    // CAMBIO RÁPIDO DE GUÍA FÍSICA (SWITCH)
    // ==========================================================================
    const handleToggleFisico = async (idOrden: string, estadoActual: boolean) => {
        const nuevoEstado = !estadoActual;

        // Actualización optimista inmediata
        setViajes((prev) =>
            prev.map((v) => (v.idOrden === idOrden ? { ...v, fisico: nuevoEstado } : v))
        );

        try {
            if (!idOrden.startsWith('mock-')) {
                await programacionService.actualizarFisico(idOrden, nuevoEstado);
            }
            mostrarToast(
                nuevoEstado ? 'Guía Física marcada como RECIBIDA' : 'Guía Física marcada como PENDIENTE',
                'ok'
            );
        } catch (err: any) {
            // Revertir en caso de falla
            setViajes((prev) =>
                prev.map((v) => (v.idOrden === idOrden ? { ...v, fisico: estadoActual } : v))
            );
            mostrarToast(`No se pudo actualizar el estado físico: ${err?.message || err}`, 'error');
        }
    };

    // ==========================================================================
    // MANEJO DE MODAL 1: GESTIÓN DE RECARGOS (RUTAS_RECARGOS / RECARGOS_GENERALES)
    // ==========================================================================
    const abrirModalRecargos = async (viaje: ViajeFleteItem) => {
        // Verificar que la ruta y su nombre correspondan exactamente al origen y destino del viaje
        const rutaCorrespondiente = resolverRutaDeViaje(
            {
                idRuta: viaje.idRuta,
                idCliente: viaje.idCliente,
                idPuntoOrigen: viaje.idPuntoOrigen,
                origenCodigo: viaje.origenCodigo,
                origenNombre: viaje.origenNombre,
                idPuntoDestino: viaje.idPuntoDestino,
                destinoCodigo: viaje.destinoCodigo,
                destinoNombre: viaje.destinoNombre,
                esRetorno: viaje.esRetorno,
            },
            rutasCatalogo
        );

        const viajeNormalizado: ViajeFleteItem = {
            ...viaje,
            idRuta: rutaCorrespondiente?.idRuta || viaje.idRuta,
            nombreRuta:
                rutaCorrespondiente?.nombreRuta ||
                `${viaje.origenNombre || ''} — ${viaje.destinoNombre || ''}`,
        };

        setViajeSeleccionadoRecargos(viajeNormalizado);
        setRecargosFiltroTexto('');
        setModalRecargosAbierto(true);
        setRecargosModalLoading(true);

        try {
            // 1. Identificar la ruta correspondiente al viaje y consultar rutas_recargos
            const rutaDirecta = rutasCatalogo.find(
                (r) => r.idPuntoOrigen === viaje.idPuntoOrigen && r.idPuntoDestino === viaje.idPuntoDestino
            );
            const rutaInversa = viaje.esRetorno
                ? buscarRutaContraria(viaje.idPuntoOrigen, viaje.idPuntoDestino, rutasCatalogo)
                : null;

            const idsRutasCandidatas = Array.from(
                new Set(
                    [
                        rutaCorrespondiente?.idRuta,
                        rutaDirecta?.idRuta,
                        rutaInversa?.idRuta,
                        viajeNormalizado.idRuta,
                    ].filter((id): id is string => Boolean(id && !id.startsWith('ruta-mock')))
                )
            );

            let recargosRuta: Array<{
                idRecargo?: string;
                concepto: string;
                tipoCalculo: string;
                valor: number | string;
                moneda?: 'Bs' | 'USD';
            }> = [];

            for (const idRutaCand of idsRutasCandidatas) {
                const deRuta = await rutasService.getRecargosByRuta(idRutaCand).catch(() => []);
                if (Array.isArray(deRuta) && deRuta.length > 0) {
                    recargosRuta = deRuta;
                    break;
                }
            }

            // 2. Siempre consultar recargos_generales para mostrarlos si la ruta no tiene recargos
            // o para mantener visibles los conceptos no seleccionados por si se requieren agregar luego
            const catalogoGenerales = await rutasService.getRecargosGenerales().catch(() => []);
            const recargosGenerales = Array.isArray(catalogoGenerales) ? catalogoGenerales : [];

            if (recargosRuta.length > 0) {
                setOrigenRecargosModal('rutas_recargos');
            } else {
                setOrigenRecargosModal('recargos_generales');
            }

            const recargosBase: Array<{
                idRecargo?: string;
                concepto: string;
                tipoCalculo: string;
                valor: number | string;
                moneda?: 'Bs' | 'USD';
            }> = [...recargosRuta];

            const conceptosBaseSet = new Set(
                recargosRuta.map((r) => (r.concepto || '').trim().toLowerCase()).filter(Boolean)
            );

            for (const gen of recargosGenerales) {
                const concNorm = (gen.concepto || '').trim().toLowerCase();
                if (concNorm && !conceptosBaseSet.has(concNorm)) {
                    recargosBase.push(gen);
                    conceptosBaseSet.add(concNorm);
                }
            }

            // 3. Cruzar con los recargos ya asignados a este viaje en guias_viajes_recargos
            const asignadosGuia = viaje.guiasViajesRecargos || [];
            const asignadosMap = new Map<string, GuiaViajeRecargoItem>();
            for (const a of asignadosGuia) {
                const conc = (a.recargo?.concepto || (a as any).concepto || '').trim().toLowerCase();
                if (conc) asignadosMap.set(conc, a);
                if (a.idRecargo) asignadosMap.set(a.idRecargo, a);
            }

            const items: RecargoModalItem[] = recargosBase.map((rb) => {
                const concTrim = (rb.concepto || '').trim().toLowerCase();
                const asignado =
                    asignadosMap.get(concTrim) ||
                    (rb.idRecargo ? asignadosMap.get(rb.idRecargo) : undefined);

                const isSelected = !!asignado;
                const valor =
                    isSelected && asignado?.monto !== undefined && asignado?.monto !== null
                        ? asignado.monto
                        : (rb.valor ?? '0.00');

                return {
                    idRecargo: rb.idRecargo,
                    idViajeRecargo: asignado?.idViajeRecargo,
                    concepto: rb.concepto,
                    tipoCalculo: asignado?.recargo?.tipoCalculo || rb.tipoCalculo || 'Monto_Fijo',
                    valor: valor,
                    moneda: asignado?.recargo?.moneda || rb.moneda || 'USD',
                    selected: isSelected,
                    observaciones: asignado?.observaciones || '',
                };
            });

            // Incluir recargos asignados previamente al viaje que no estén en la lista base
            const conceptosSet = new Set(recargosBase.map((r) => (r.concepto || '').trim().toLowerCase()));
            for (const asig of asignadosGuia) {
                const conc = (asig.recargo?.concepto || (asig as any).concepto || '').trim();
                if (conc && !conceptosSet.has(conc.toLowerCase())) {
                    items.push({
                        idRecargo: asig.idRecargo || undefined,
                        idViajeRecargo: asig.idViajeRecargo,
                        concepto: conc,
                        tipoCalculo: asig.recargo?.tipoCalculo || 'Monto_Fijo',
                        valor: asig.monto ?? '0.00',
                        moneda: asig.recargo?.moneda || 'USD',
                        selected: true,
                        observaciones: asig.observaciones || '',
                    });
                    conceptosSet.add(conc.toLowerCase());
                }
            }

            // Ordenar: seleccionados primero, luego alfabéticamente
            items.sort((a, b) => {
                if (a.selected && !b.selected) return -1;
                if (!a.selected && b.selected) return 1;
                return a.concepto.localeCompare(b.concepto);
            });

            setRecargosModalItems(items);
        } catch (err: any) {
            mostrarToast(`No se pudieron cargar los recargos: ${err?.message || err}`, 'error');
        } finally {
            setRecargosModalLoading(false);
        }
    };

    const handleToggleRecargo = (idOrConcepto: string, forceState?: boolean) => {
        setRecargosModalItems((prev) =>
            prev.map((item) => {
                const match = item.idRecargo === idOrConcepto || item.concepto === idOrConcepto;
                if (!match) return item;
                return {
                    ...item,
                    selected: forceState !== undefined ? forceState : !item.selected,
                };
            })
        );
    };

    const handleUpdateRecargoMonto = (idOrConcepto: string, nuevoMonto: string) => {
        setRecargosModalItems((prev) =>
            prev.map((item) => {
                const match = item.idRecargo === idOrConcepto || item.concepto === idOrConcepto;
                if (!match) return item;
                return {
                    ...item,
                    valor: nuevoMonto,
                    selected: true,
                };
            })
        );
    };

    const handleGuardarRecargosViaje = async () => {
        if (!viajeSeleccionadoRecargos) return;
        setGuardandoRecargos(true);

        try {
            const idOrden = viajeSeleccionadoRecargos.idOrden;
            const seleccionados = recargosModalItems.filter((r) => r.selected);

            const payload = seleccionados.map((r) => ({
                idViajeRecargo: r.idViajeRecargo,
                idRecargo: r.idRecargo,
                concepto: r.concepto.trim(),
                monto: Math.max(0, parseFloat(String(r.valor)) || 0),
                moneda: r.moneda || ('USD' as const),
                observaciones: r.observaciones || `Recargo de ruta ${viajeSeleccionadoRecargos.nombreRuta || ''}`.trim(),
                estado: 'Pendiente' as const,
            }));

            let recargosGuardados: GuiaViajeRecargoItem[] = [];
            if (!idOrden.startsWith('mock-')) {
                recargosGuardados = await programacionService.guardarRecargosViaje(idOrden, payload);
            } else {
                recargosGuardados = payload.map((r, i) => ({
                    idViajeRecargo: r.idViajeRecargo || `rec-local-${Date.now()}-${i}`,
                    idOrden,
                    idRecargo: r.idRecargo || null,
                    monto: r.monto,
                    estado: 'Pendiente',
                    observaciones: r.observaciones,
                    recargo: {
                        idRecargo: r.idRecargo || `r-${i}`,
                        idRuta: viajeSeleccionadoRecargos.idRuta,
                        concepto: r.concepto,
                        tipoCalculo: 'Monto_Fijo',
                        valor: r.monto,
                        moneda: r.moneda,
                    },
                }));
            }

            setViajes((prev) =>
                prev.map((v) =>
                    v.idOrden === idOrden
                        ? {
                            ...v,
                            guiasViajesRecargos: recargosGuardados,
                        }
                        : v
                )
            );

            mostrarToast(
                `Recargos guardados exitosamente (${seleccionados.length} conceptos asignados)`,
                'ok'
            );
            setModalRecargosAbierto(false);
        } catch (err: any) {
            mostrarToast(`Error guardando recargos: ${err?.message || err}`, 'error');
        } finally {
            setGuardandoRecargos(false);
        }
    };

    // ==========================================================================
    // MANEJO DE MODAL 2: PLANCHA DE RETORNO
    // ==========================================================================
    const calcularFechaHoraRetornoInterna = (viaje: ViajeFleteItem) => {
        // Utilizar exactamente la misma fecha_programada_carga del viaje inicial
        let fechaBase = viaje.fechaISO ? new Date(viaje.fechaISO) : new Date();
        if (isNaN(fechaBase.getTime())) {
            fechaBase = new Date();
        }
        return fechaBase.toISOString();
    };

    const handleAutoGenerarNroTransporteRetorno = () => {
        if (!viajeSeleccionadoRetorno) return;
        const nroSinSufijo = viajeSeleccionadoRetorno.nroTransporte.replace(/-R\d*$/i, '');
        const baseNro = nroSinSufijo.replace(/[^0-9]/g, '');
        const idRaiz = viajeSeleccionadoRetorno.idOrdenPadre || viajeSeleccionadoRetorno.idOrden;
        const cantPlanchasExistentes = viajes.filter(
            (v) =>
                v.esRetorno &&
                (v.idOrdenPadre === viajeSeleccionadoRetorno.idOrden || v.idOrdenPadre === idRaiz)
        ).length;
        const sufijo =
            planchaBaseAdicional || cantPlanchasExistentes > 0
                ? `-R${cantPlanchasExistentes + 1}`
                : '-R';
        const sug = baseNro ? `TR-${baseNro}${sufijo}` : `TR-${nroSinSufijo}${sufijo}`;
        setNroTransporteRetorno(sug);
        mostrarToast(`Nº de Transporte autogenerado: ${sug}`, 'info');
    };

    const handleChangePuntoRegreso = (nuevoIdPuntoDestinoC: string) => {
        setPuntoRegresoSeleccionado(nuevoIdPuntoDestinoC);
        if (!viajeSeleccionadoRetorno) return;

        // Plancha tiene Origen B = viajeSeleccionadoRetorno.idPuntoDestino y Destino C = nuevoIdPuntoDestinoC
        // Se busca en la tabla rutas el flete de la ruta C --> B
        const rutaInversa = buscarRutaContraria(
            viajeSeleccionadoRetorno.idPuntoDestino,
            nuevoIdPuntoDestinoC,
            rutasCatalogo
        );

        if (rutaInversa && rutaInversa.montoTarifa !== undefined && rutaInversa.montoTarifa !== null) {
            const tarifaNum = Number(rutaInversa.montoTarifa);
            if (!isNaN(tarifaNum)) {
                setMontoRetorno(tarifaNum.toFixed(2));
                return;
            }
        }

        // Si regresa al origen inicial del viaje padre y no se halló en catálogo local, usar el fleteBase del padre
        if (nuevoIdPuntoDestinoC === viajeSeleccionadoRetorno.idPuntoOrigen) {
            setMontoRetorno(Number(viajeSeleccionadoRetorno.fleteBase || 0).toFixed(2));
        }
    };

    const cargarCatalogosClienteRetorno = async (
        idCli: string | undefined,
        idOrigenPlanchaB: string,
        idDestinoPlanchaC: string,
        actualizarMontoAutomatico: boolean
    ) => {
        if (!idCli || idCli.startsWith('mock-') || idCli.startsWith('cli-')) return;
        try {
            const [ptsCli, rutasCli] = await Promise.all([
                puntosCargaService.getPuntosByCliente(idCli).catch(() => []),
                rutasService.getRutasByCliente(idCli).catch(() => []),
            ]);

            if (ptsCli && ptsCli.length > 0) {
                setPuntos((prev) => {
                    const ids = new Set(prev.map((p) => p.idPunto));
                    const nuevos = ptsCli.filter((p) => !ids.has(p.idPunto));
                    return nuevos.length > 0 ? [...prev, ...nuevos] : prev;
                });
            }

            if (rutasCli && rutasCli.length > 0) {
                setRutasCatalogo((prev) => {
                    const ids = new Set(prev.map((r) => r.idRuta));
                    const nuevas = rutasCli.filter((r) => !ids.has(r.idRuta));
                    const combinadas = nuevas.length > 0 ? [...prev, ...nuevas] : prev;

                    if (actualizarMontoAutomatico) {
                        const rInv = buscarRutaContraria(idOrigenPlanchaB, idDestinoPlanchaC, combinadas);
                        if (rInv && rInv.montoTarifa !== undefined && rInv.montoTarifa !== null) {
                            const t = Number(rInv.montoTarifa);
                            if (!isNaN(t)) {
                                setMontoRetorno(t.toFixed(2));
                            }
                        }
                    }

                    return combinadas;
                });
            }
        } catch {
            // Silencioso: se utiliza el catálogo ya disponible
        }
    };

    const abrirModalRetorno = async (viaje: ViajeFleteItem) => {
        setPlanchaEditando(null);
        setPlanchaBaseAdicional(null);
        setViajeSeleccionadoRetorno(viaje);

        // Dejar Nº de transporte en blanco para nueva plancha
        setNroTransporteRetorno('');

        // Punto de regreso por defecto (C): El Origen del viaje inicial
        const destinoDefectoC = viaje.idPuntoOrigen;
        setPuntoRegresoSeleccionado(destinoDefectoC);

        // Buscar flete en tabla rutas según ruta contraria C -> B (donde B = destino del viaje inicial)
        const rutaInversa = buscarRutaContraria(viaje.idPuntoDestino, destinoDefectoC, rutasCatalogo);
        const montoInicial =
            rutaInversa && rutaInversa.montoTarifa !== undefined && rutaInversa.montoTarifa !== null
                ? Number(rutaInversa.montoTarifa).toFixed(2)
                : viaje.fleteBase !== undefined && viaje.fleteBase !== null
                    ? Number(viaje.fleteBase).toFixed(2)
                    : '0.00';

        setMontoRetorno(montoInicial);
        setObservacionRetorno(`Plancha de Retorno vinculada a ${viaje.nroTransporte}`);
        setModalRetornoAbierto(true);

        const idCli = viaje.idCliente || puntos.find((p) => p.idPunto === viaje.idPuntoOrigen)?.idCliente;
        await cargarCatalogosClienteRetorno(idCli, viaje.idPuntoDestino, destinoDefectoC, true);
    };

    const abrirModalPlanchaAdicional = async (plancha: ViajeFleteItem) => {
        setPlanchaEditando(null);
        setPlanchaBaseAdicional(plancha);

        const viajePadre = viajes.find((v) => v.idOrden === plancha.idOrdenPadre);
        // En la plancha adicional, el origen es el destino de la plancha original (plancha.idPuntoDestino)
        const contextoPlanchaOriginal: ViajeFleteItem = {
            ...plancha,
            idCliente: plancha.idCliente || viajePadre?.idCliente || '',
            clienteNombre: plancha.clienteNombre || viajePadre?.clienteNombre || '',
        };

        setViajeSeleccionadoRetorno(contextoPlanchaOriginal);
        setNroTransporteRetorno('');

        // Destino seleccionable por el usuario (por defecto el punto de origen de la plancha original o primer punto distinto al nuevo origen)
        const destinoDefectoC = plancha.idPuntoOrigen;
        setPuntoRegresoSeleccionado(destinoDefectoC);

        const rutaInversa = buscarRutaContraria(plancha.idPuntoDestino, destinoDefectoC, rutasCatalogo);
        const montoInicial =
            rutaInversa && rutaInversa.montoTarifa !== undefined && rutaInversa.montoTarifa !== null
                ? Number(rutaInversa.montoTarifa).toFixed(2)
                : plancha.fleteBase !== undefined && plancha.fleteBase !== null
                    ? Number(plancha.fleteBase).toFixed(2)
                    : '0.00';

        setMontoRetorno(montoInicial);
        setObservacionRetorno(
            `Bitácora Doble Plancha: Plancha adicional con salida desde ${plancha.destinoNombre} asociada a ${plancha.nroTransporte}${viajePadre ? ` (Viaje inicial: ${viajePadre.nroTransporte})` : ''}`
        );
        setModalRetornoAbierto(true);

        const idCli =
            contextoPlanchaOriginal.idCliente ||
            puntos.find((p) => p.idPunto === plancha.idPuntoDestino)?.idCliente ||
            puntos.find((p) => p.idPunto === plancha.idPuntoOrigen)?.idCliente;
        await cargarCatalogosClienteRetorno(idCli, plancha.idPuntoDestino, destinoDefectoC, true);
    };

    const abrirModalEditarRetorno = async (plancha: ViajeFleteItem) => {
        setPlanchaEditando(plancha);
        setPlanchaBaseAdicional(null);

        // Localizar el viaje padre (o reconstruir el contexto de origen/destino si el padre no está en vista)
        const viajePadre = viajes.find((v) => v.idOrden === plancha.idOrdenPadre);
        const contextoViaje: ViajeFleteItem = viajePadre || {
            ...plancha,
            // En la plancha: su origen (B) era el destino del viaje inicial
            idPuntoDestino: plancha.idPuntoOrigen,
            destinoCodigo: plancha.origenCodigo,
            destinoNombre: plancha.origenNombre,
            idPuntoOrigen: plancha.idPuntoDestino,
            origenCodigo: plancha.destinoCodigo,
            origenNombre: plancha.destinoNombre,
        };

        setViajeSeleccionadoRetorno(contextoViaje);

        // Cargar los datos ya guardados de la plancha
        setNroTransporteRetorno(plancha.nroTransporte || '');
        setPuntoRegresoSeleccionado(plancha.idPuntoDestino);
        setMontoRetorno(Number(plancha.fleteBase || 0).toFixed(2));

        const obsLimpia = (plancha.observaciones || '')
            .replace(/^\[RETORNO_DE:[^\]]+\]\s*/i, '')
            .replace(/^\[RETORNO\]\s*/i, '')
            .replace(/^\[PLANCHA_ADICIONAL(?::[^\]]+)?\]\s*/i, '')
            .trim();
        setObservacionRetorno(obsLimpia);

        setModalRetornoAbierto(true);

        const idCli =
            plancha.idCliente ||
            contextoViaje.idCliente ||
            puntos.find((p) => p.idPunto === plancha.idPuntoOrigen)?.idCliente;
        await cargarCatalogosClienteRetorno(idCli, plancha.idPuntoOrigen, plancha.idPuntoDestino, false);
    };

    const handleGenerarPlanchaRetorno = async () => {
        if (!viajeSeleccionadoRetorno) return;

        const nroTrim = nroTransporteRetorno.trim();
        if (!nroTrim) {
            mostrarToast('Por favor ingrese el Nº de Transporte para el viaje de retorno o pulse el icono de autogenerar', 'error');
            return;
        }

        if (!puntoRegresoSeleccionado) {
            mostrarToast('Por favor seleccione el Punto de Regreso', 'error');
            return;
        }

        if (!rutaContrariaActiva) {
            const pRegresoObj = puntos.find((p) => p.idPunto === puntoRegresoSeleccionado);
            const nombreRegreso = pRegresoObj
                ? `[${pRegresoObj.codigoPuntoc || 'PTO'}] ${pRegresoObj.nombreSede}`
                : viajeSeleccionadoRetorno.origenNombre;
            const nombreOrigenPlancha = `[${viajeSeleccionadoRetorno.destinoCodigo}] ${viajeSeleccionadoRetorno.destinoNombre}`;
            const msgRutaNoExiste = `La ruta entre ${nombreRegreso} y ${nombreOrigenPlancha} no existe en la tabla rutas. Debe crear primero esa ruta antes de poder registrar este viaje.`;
            setErrorRetorno(msgRutaNoExiste);
            mostrarToast(msgRutaNoExiste, 'error');
            return;
        }

        setErrorRetorno(null);
        setGuardandoRetorno(true);

        try {
            const pRegresoObj = puntos.find((p) => p.idPunto === puntoRegresoSeleccionado);
            const codigoRegreso = pRegresoObj?.codigoPuntoc || viajeSeleccionadoRetorno.origenCodigo;
            const nombreRegreso = pRegresoObj?.nombreSede || viajeSeleccionadoRetorno.origenNombre;
            const idRutaCalculada = rutaContrariaActiva?.idRuta || planchaEditando?.idRuta || viajeSeleccionadoRetorno.idRuta;

            // MODO EDICIÓN DE PLANCHA EXISTENTE
            if (planchaEditando) {
                const esLocal = planchaEditando.idOrden.startsWith('mock-') || planchaEditando.idOrden.startsWith('retorno-');
                let montoActualizado = parseFloat(montoRetorno) || 0;
                const tagAdicionalExistente = (planchaEditando.observaciones || '').match(/(\[PLANCHA_ADICIONAL(?::[^\]]+)?\])/i)?.[1] || '';
                const obsConTag = tagAdicionalExistente
                    ? `${tagAdicionalExistente} ${observacionRetorno}`.trim()
                    : observacionRetorno;
                let obsActualizada = planchaEditando.idOrdenPadre
                    ? `[RETORNO_DE:${planchaEditando.idOrdenPadre}] ${obsConTag}`.trim()
                    : obsConTag;

                if (!esLocal) {
                    const respuestaBd = await programacionService.actualizarViajeRetorno({
                        idOrden: planchaEditando.idOrden,
                        nroTransporte: nroTrim,
                        idPuntoDestino: puntoRegresoSeleccionado,
                        montoFlete: parseFloat(montoRetorno) || 0,
                        observaciones: obsConTag,
                    });
                    montoActualizado =
                        respuestaBd.montoFleteCliente !== undefined && respuestaBd.montoFleteCliente !== null
                            ? Number(respuestaBd.montoFleteCliente)
                            : montoActualizado;
                    obsActualizada = respuestaBd.observaciones || obsActualizada;
                }

                setViajes((prev) =>
                    prev.map((v) =>
                        v.idOrden === planchaEditando.idOrden
                            ? {
                                ...v,
                                nroTransporte: nroTrim,
                                destinoCodigo: codigoRegreso,
                                destinoNombre: nombreRegreso,
                                idPuntoDestino: puntoRegresoSeleccionado,
                                idRuta: idRutaCalculada,
                                fleteBase: montoActualizado,
                                observaciones: obsActualizada,
                            }
                            : v
                    )
                );

                mostrarToast(`Plancha de Retorno ${nroTrim} actualizada exitosamente`, 'ok');
                setModalRetornoAbierto(false);
                setPlanchaEditando(null);
                setPlanchaBaseAdicional(null);
                return;
            }

            // MODO CREACIÓN DE NUEVA PLANCHA (NORMAL O PLANCHA ADICIONAL / DOBLE PLANCHA)
            const fechaSalidaIso = calcularFechaHoraRetornoInterna(viajeSeleccionadoRetorno);
            const fh = formatearFechaHora(fechaSalidaIso);
            const obsBitacoraFinal = planchaBaseAdicional
                ? `[PLANCHA_ADICIONAL:${planchaBaseAdicional.nroTransporte}] ${observacionRetorno}`.trim()
                : observacionRetorno;

            let viajeRetornoCreado: ViajeFleteItem;

            if (!viajeSeleccionadoRetorno.idOrden.startsWith('mock-')) {
                const respuestaBd = await programacionService.crearViajeRetorno({
                    idOrdenOrigen: viajeSeleccionadoRetorno.idOrden,
                    nroTransporte: nroTrim,
                    idPuntoDestino: puntoRegresoSeleccionado,
                    fechaProgramadaCarga: fechaSalidaIso,
                    montoFlete: parseFloat(montoRetorno) || 0,
                    observaciones: obsBitacoraFinal,
                });

                const rFh = formatearFechaHora(respuestaBd.fechaProgramadaCarga);
                viajeRetornoCreado = {
                    idOrden: respuestaBd.idOrden,
                    nroTransporte: respuestaBd.nroTransporte || nroTrim,
                    fecha: rFh.fecha,
                    hora: rFh.hora,
                    fechaISO: rFh.iso,
                    fleteBase: Number(respuestaBd.montoFleteCliente) || parseFloat(montoRetorno) || 0,
                    montoAnticipoConductor: Number(respuestaBd.montoAnticipoConductor) || 0,
                    monedaAnticipo: 'Bs',
                    montoGasoil: Number(respuestaBd.montoGasoil) || 0,
                    origenCodigo: viajeSeleccionadoRetorno.destinoCodigo,
                    origenNombre: viajeSeleccionadoRetorno.destinoNombre,
                    idPuntoOrigen: viajeSeleccionadoRetorno.idPuntoDestino,
                    destinoCodigo: codigoRegreso,
                    destinoNombre: nombreRegreso,
                    idPuntoDestino: puntoRegresoSeleccionado,
                    idRuta: respuestaBd.idRuta,
                    idCliente: respuestaBd.idCliente,
                    clienteNombre:
                        respuestaBd.cliente?.razonSocial ||
                        respuestaBd.cliente?.nombreComercial ||
                        viajeSeleccionadoRetorno.clienteNombre ||
                        '',
                    idVehiculoMotriz: respuestaBd.idVehiculoMotriz,
                    vehiculoMotrizNombre: viajeSeleccionadoRetorno.vehiculoMotrizNombre,
                    idAcoplado: respuestaBd.idAcoplado,
                    acopladoNombre: viajeSeleccionadoRetorno.acopladoNombre,
                    idConductor: respuestaBd.idConductor,
                    conductorNombre: viajeSeleccionadoRetorno.conductorNombre,
                    conductorIniciales: viajeSeleccionadoRetorno.conductorIniciales,
                    conductorEstado: 'Programado Retorno',
                    conductorCedula: viajeSeleccionadoRetorno.conductorCedula,
                    conductorTelefono: viajeSeleccionadoRetorno.conductorTelefono,
                    conductorBanco: viajeSeleccionadoRetorno.conductorBanco,
                    conductorNroCuenta: viajeSeleccionadoRetorno.conductorNroCuenta,
                    conductorPagoMovil: viajeSeleccionadoRetorno.conductorPagoMovil,
                    estadoOrden: 'Programado',
                    estadoFacturacion: respuestaBd.estadoFacturacion || 'Sin_Facturar',
                    fechaFacturacion: respuestaBd.fechaFacturacion || null,
                    nroFactura: respuestaBd.nroFactura || null,
                    prioridad: respuestaBd.prioridad ?? viajeSeleccionadoRetorno.prioridad ?? null,
                    fisico: false,
                    observaciones: respuestaBd.observaciones,
                    guiasViajesRecargos: [],
                    esRetorno: true,
                    idOrdenPadre: viajeSeleccionadoRetorno.idOrden,
                };
            } else {
                // En modo local mock
                viajeRetornoCreado = {
                    idOrden: `retorno-${Date.now()}`,
                    nroTransporte: nroTrim,
                    fecha: fh.fecha,
                    hora: fh.hora,
                    fechaISO: fechaSalidaIso,
                    fleteBase: parseFloat(montoRetorno) || 0,
                    montoAnticipoConductor: 0,
                    monedaAnticipo: 'Bs',
                    origenCodigo: viajeSeleccionadoRetorno.destinoCodigo,
                    origenNombre: viajeSeleccionadoRetorno.destinoNombre,
                    idPuntoOrigen: viajeSeleccionadoRetorno.idPuntoDestino,
                    destinoCodigo: codigoRegreso,
                    destinoNombre: nombreRegreso,
                    idPuntoDestino: puntoRegresoSeleccionado,
                    idRuta: idRutaCalculada,
                    idCliente: viajeSeleccionadoRetorno.idCliente,
                    clienteNombre: viajeSeleccionadoRetorno.clienteNombre || '',
                    idVehiculoMotriz: viajeSeleccionadoRetorno.idVehiculoMotriz,
                    vehiculoMotrizNombre: viajeSeleccionadoRetorno.vehiculoMotrizNombre,
                    idAcoplado: viajeSeleccionadoRetorno.idAcoplado,
                    acopladoNombre: viajeSeleccionadoRetorno.acopladoNombre,
                    idConductor: viajeSeleccionadoRetorno.idConductor,
                    conductorNombre: viajeSeleccionadoRetorno.conductorNombre,
                    conductorIniciales: viajeSeleccionadoRetorno.conductorIniciales,
                    conductorEstado: 'Programado Retorno',
                    conductorCedula: viajeSeleccionadoRetorno.conductorCedula,
                    conductorTelefono: viajeSeleccionadoRetorno.conductorTelefono,
                    conductorBanco: viajeSeleccionadoRetorno.conductorBanco,
                    conductorNroCuenta: viajeSeleccionadoRetorno.conductorNroCuenta,
                    conductorPagoMovil: viajeSeleccionadoRetorno.conductorPagoMovil,
                    estadoOrden: 'Programado',
                    estadoFacturacion: 'Sin_Facturar',
                    fechaFacturacion: null,
                    nroFactura: null,
                    prioridad: viajeSeleccionadoRetorno.prioridad ?? null,
                    fisico: false,
                    observaciones: `[RETORNO_DE:${viajeSeleccionadoRetorno.idOrden}] ${obsBitacoraFinal}`,
                    guiasViajesRecargos: [],
                    esRetorno: true,
                    idOrdenPadre: viajeSeleccionadoRetorno.idOrden,
                };
            }

            // Añadir a la lista de viajes (se posicionará automáticamente debajo del viaje inicial / plancha)
            setViajes((prev) => [...prev, viajeRetornoCreado]);

            mostrarToast(
                planchaBaseAdicional
                    ? `Plancha adicional ${nroTrim} registrada con bitácora en observaciones`
                    : `Plancha de Retorno ${nroTrim} generada exitosamente debajo del viaje ${viajeSeleccionadoRetorno.nroTransporte}`,
                'ok'
            );
            setModalRetornoAbierto(false);
            setPlanchaBaseAdicional(null);
        } catch (err: any) {
            const status = err?.response?.status;
            const backendMsg = err?.response?.data?.message || err?.message || String(err);
            const esDuplicado =
                status === 409 ||
                String(backendMsg).toLowerCase().includes('ya está registrado') ||
                String(backendMsg).includes('409');
            const mensajeAlerta = esDuplicado
                ? `El número de transporte "${nroTrim}" ya pertenece a otro viaje.`
                : `Error al ${planchaEditando ? 'actualizar' : 'crear'} la plancha de retorno: ${backendMsg}`;
            setErrorRetorno(mensajeAlerta);
            mostrarToast(mensajeAlerta, 'error');
        } finally {
            setGuardandoRetorno(false);
        }
    };

    // ==========================================================================
    // MANEJO DE MODAL 3: ASIGNACIÓN DE RECURSOS (MACK / BATEA / CHOFER)
    // ==========================================================================
    const abrirModalRecursos = (viaje: ViajeFleteItem) => {
        setViajeSeleccionadoRecursos(viaje);
        setSelVehiculoMotriz(viaje.idVehiculoMotriz || '');
        setSelAcoplado(viaje.idAcoplado || '');
        setSelConductor(viaje.idConductor || '');
        setModalRecursosAbierto(true);
    };

    const handleGuardarRecursos = async () => {
        if (!viajeSeleccionadoRecursos) return;
        setGuardandoRecursos(true);

        try {
            const vMotrizObj = vehiculos.find((v) => v.idVehiculo === selVehiculoMotriz);
            const vAcopladoObj = vehiculos.find((v) => v.idVehiculo === selAcoplado);
            const condObj = conductores.find((c) => c.idConductor === selConductor);

            const nombreMack = vMotrizObj
                ? `${vMotrizObj.placa ? `${vMotrizObj.placa} • ` : ''}${vMotrizObj.marca || 'Mack'} ${vMotrizObj.modelo || ''}`.trim()
                : viajeSeleccionadoRecursos.vehiculoMotrizNombre;
            const nombreBatea = vAcopladoObj
                ? `${vAcopladoObj.placa ? `${vAcopladoObj.placa} • ` : ''}${vAcopladoObj.marca || 'Batea'} ${vAcopladoObj.modelo || ''}`.trim()
                : viajeSeleccionadoRecursos.acopladoNombre;
            const nombreChofer = condObj
                ? `${condObj.nombres} ${condObj.apellidos}`
                : viajeSeleccionadoRecursos.conductorNombre;

            let guiaActualizada: GuiaProgramada | null = null;
            if (!viajeSeleccionadoRecursos.idOrden.startsWith('mock-')) {
                guiaActualizada = await programacionService.asignarRecursos({
                    idOrden: viajeSeleccionadoRecursos.idOrden,
                    idVehiculoMotriz: selVehiculoMotriz || null,
                    idAcoplado: selAcoplado || null,
                    idConductor: selConductor || null,
                });
            }

            setViajes((prev) =>
                prev.map((v) =>
                    v.idOrden === viajeSeleccionadoRecursos.idOrden
                        ? {
                            ...v,
                            idVehiculoMotriz: selVehiculoMotriz || null,
                            vehiculoMotrizNombre: nombreMack,
                            idAcoplado: selAcoplado || null,
                            acopladoNombre: nombreBatea,
                            idConductor: selConductor || null,
                            prioridad: guiaActualizada ? (guiaActualizada.prioridad ?? null) : v.prioridad,
                            conductorNombre: nombreChofer,
                            conductorIniciales: obtenerIniciales(nombreChofer),
                            conductorCedula: condObj?.cedulaIdentidad ?? v.conductorCedula,
                            conductorTelefono: condObj?.telefono ?? v.conductorTelefono,
                            conductorBanco: condObj?.banco ?? v.conductorBanco,
                            conductorNroCuenta: condObj?.nroCuenta ?? v.conductorNroCuenta,
                            conductorPagoMovil: condObj?.pagoMovil ?? v.conductorPagoMovil,
                        }
                        : v
                )
            );

            mostrarToast('Recursos de transporte (Mack / Batea / Chofer) actualizados correctamente', 'ok');
            setModalRecursosAbierto(false);
        } catch (err: any) {
            mostrarToast(`Error al asignar recursos: ${err?.message || err}`, 'error');
        } finally {
            setGuardandoRecursos(false);
        }
    };

    // ==========================================================================
    // MANEJO DE MODAL 4: ANTICIPO DE CONDUCTOR
    // ==========================================================================
    const abrirModalAnticipo = async (viaje: ViajeFleteItem) => {
        setViajeSeleccionadoAnticipo(viaje);
        const montoActual = Number(viaje.montoAnticipoConductor || 0);
        const gasoilActual = Number(viaje.montoGasoil || 0);
        setMontoAnticipoInput(montoActual > 0 ? montoActual.toFixed(2) : '');
        if (gasoilActual > 0) {
            setIncluirGasoil(true);
            setMontoGasoilInput(gasoilActual.toFixed(2));
        } else {
            setIncluirGasoil(false);
            setMontoGasoilInput('');
        }
        setMonedaAnticipoInput(viaje.monedaAnticipo || 'Bs');
        setModalAnticipoAbierto(true);

        // Consultar directamente en la base de datos la tabla conductores si el viaje tiene idConductor
        if (viaje.idConductor) {
            try {
                const conductorBd = await conductoresService.getConductor(viaje.idConductor);
                setViajeSeleccionadoAnticipo((prev) =>
                    prev && prev.idOrden === viaje.idOrden
                        ? {
                            ...prev,
                            conductorNombre: `${conductorBd.nombres || ''} ${conductorBd.apellidos || ''}`.trim() || prev.conductorNombre,
                            conductorCedula: conductorBd.cedulaIdentidad ?? null,
                            conductorTelefono: conductorBd.telefono ?? null,
                            conductorBanco: conductorBd.banco ?? null,
                            conductorNroCuenta: conductorBd.nroCuenta ?? null,
                            conductorPagoMovil: conductorBd.pagoMovil ?? null,
                        }
                        : prev
                );
            } catch {
                // Se mantienen los datos de la relación conductor traídos de la BD en la guía
            }
        }
    };

    const handleGuardarAnticipo = async () => {
        if (!viajeSeleccionadoAnticipo) return;

        const montoBaseNum = Math.max(0, parseFloat(montoAnticipoInput) || 0);
        const montoGasoilNum = incluirGasoil ? Math.max(0, parseFloat(montoGasoilInput) || 0) : 0;
        setGuardandoAnticipo(true);

        try {
            let montoGuardado = montoBaseNum;
            let gasoilGuardado = montoGasoilNum;
            if (!viajeSeleccionadoAnticipo.idOrden.startsWith('mock-') && !viajeSeleccionadoAnticipo.idOrden.startsWith('retorno-')) {
                const actualizado = await programacionService.actualizarAnticipo(
                    viajeSeleccionadoAnticipo.idOrden,
                    montoBaseNum,
                    monedaAnticipoInput,
                    montoGasoilNum
                );
                if (actualizado?.montoAnticipoConductor !== undefined && actualizado?.montoAnticipoConductor !== null) {
                    montoGuardado = Number(actualizado.montoAnticipoConductor);
                }
                if (actualizado?.montoGasoil !== undefined && actualizado?.montoGasoil !== null) {
                    gasoilGuardado = Number(actualizado.montoGasoil);
                }
            }

            setViajes((prev) =>
                prev.map((v) =>
                    v.idOrden === viajeSeleccionadoAnticipo.idOrden
                        ? {
                            ...v,
                            montoAnticipoConductor: montoGuardado,
                            monedaAnticipo: monedaAnticipoInput,
                            montoGasoil: gasoilGuardado,
                        }
                        : v
                )
            );

            const simbolo = monedaAnticipoInput === 'Bs' ? 'Bs.' : '$';
            const detalleGasoil = gasoilGuardado > 0
                ? ` + Gasoil: ${simbolo} ${gasoilGuardado.toFixed(2)}`
                : '';

            mostrarToast(
                `Anticipo de ${simbolo} ${montoGuardado.toFixed(2)} (${monedaAnticipoInput})${detalleGasoil} guardado para la guía ${viajeSeleccionadoAnticipo.nroTransporte}`,
                'ok'
            );
            setModalAnticipoAbierto(false);
        } catch (err: any) {
            mostrarToast(`Error al guardar el anticipo: ${err?.message || err}`, 'error');
        } finally {
            setGuardandoAnticipo(false);
        }
    };

    // ==========================================================================
    // MANEJO DE MODAL 5: FACTURACIÓN DE VIAJE
    // ==========================================================================
    const abrirModalFactura = (viaje: ViajeFleteItem) => {
        setViajeSeleccionadoFactura(viaje);
        setNroFacturaInput(viaje.nroFactura || '');
        if (viaje.fechaFacturacion) {
            setFechaFacturacionInput(formatearFechaHora(viaje.fechaFacturacion).iso);
        } else {
            setFechaFacturacionInput(obtenerFechasPorPreset('hoy').inicio);
        }
        setModalFacturaAbierto(true);
    };

    const handleGuardarFactura = async () => {
        if (!viajeSeleccionadoFactura) return;

        const nroFacturaLimpio = nroFacturaInput.trim();
        if (!nroFacturaLimpio) {
            mostrarToast('Debe ingresar el número de factura', 'error');
            return;
        }
        if (nroFacturaLimpio.length > 40) {
            mostrarToast('El número de factura no puede exceder los 40 caracteres', 'error');
            return;
        }

        const fechaLimpia = fechaFacturacionInput.trim();
        if (!fechaLimpia) {
            mostrarToast('Debe seleccionar la fecha de facturación', 'error');
            return;
        }

        setGuardandoFactura(true);
        try {
            const estadoEnviar: 'Facturado' | 'Cobrado' =
                viajeSeleccionadoFactura.estadoFacturacion === 'Cobrado' ? 'Cobrado' : 'Facturado';
            let estadoGuardado: string = estadoEnviar;
            let fechaGuardada: string | null = fechaLimpia;
            let nroFacturaGuardado: string | null = nroFacturaLimpio;

            if (!viajeSeleccionadoFactura.idOrden.startsWith('mock-') && !viajeSeleccionadoFactura.idOrden.startsWith('retorno-')) {
                const actualizado = await programacionService.actualizarFacturacion(
                    viajeSeleccionadoFactura.idOrden,
                    estadoEnviar,
                    fechaLimpia,
                    nroFacturaLimpio
                );
                estadoGuardado = actualizado?.estadoFacturacion || estadoEnviar;
                fechaGuardada = actualizado?.fechaFacturacion || fechaLimpia;
                nroFacturaGuardado = actualizado?.nroFactura || nroFacturaLimpio;
            }

            setViajes((prev) =>
                prev.map((v) =>
                    v.idOrden === viajeSeleccionadoFactura.idOrden
                        ? {
                            ...v,
                            estadoFacturacion: estadoGuardado,
                            fechaFacturacion: fechaGuardada,
                            nroFactura: nroFacturaGuardado,
                        }
                        : v
                )
            );

            mostrarToast(
                `Guía ${viajeSeleccionadoFactura.nroTransporte} facturada — Fact. #${nroFacturaGuardado} (${formatearFechaCorta(fechaLimpia)})`,
                'ok'
            );
            setModalFacturaAbierto(false);
        } catch (err: any) {
            const mensaje = err?.response?.data?.message || err?.message || err;
            mostrarToast(`Error al facturar el viaje: ${mensaje}`, 'error');
        } finally {
            setGuardandoFactura(false);
        }
    };

    const handleRevertirFactura = async () => {
        if (!viajeSeleccionadoFactura) return;

        setGuardandoFactura(true);
        try {
            if (!viajeSeleccionadoFactura.idOrden.startsWith('mock-') && !viajeSeleccionadoFactura.idOrden.startsWith('retorno-')) {
                await programacionService.actualizarFacturacion(
                    viajeSeleccionadoFactura.idOrden,
                    'Sin_Facturar',
                    null,
                    null
                );
            }

            setViajes((prev) =>
                prev.map((v) =>
                    v.idOrden === viajeSeleccionadoFactura.idOrden
                        ? {
                            ...v,
                            estadoFacturacion: 'Sin_Facturar',
                            fechaFacturacion: null,
                            nroFactura: null,
                        }
                        : v
                )
            );

            mostrarToast(
                `Guía ${viajeSeleccionadoFactura.nroTransporte} actualizada a Sin Facturar`,
                'info'
            );
            setModalFacturaAbierto(false);
        } catch (err: any) {
            const mensaje = err?.response?.data?.message || err?.message || err;
            mostrarToast(`Error al revertir la facturación: ${mensaje}`, 'error');
        } finally {
            setGuardandoFactura(false);
        }
    };

    // ==========================================================================
    // MANEJO DE MODAL 6: ELIMINAR PLANCHA DE RETORNO
    // ==========================================================================
    const abrirModalEliminarPlancha = (plancha: ViajeFleteItem) => {
        if (plancha.estadoFacturacion === 'Facturado' || plancha.estadoFacturacion === 'Cobrado') {
            mostrarToast('No se puede eliminar una plancha que ya está facturada', 'error');
            return;
        }
        setPlanchaAEliminar(plancha);
        setModalEliminarPlanchaAbierto(true);
    };

    const handleConfirmarEliminarPlancha = async () => {
        if (!planchaAEliminar) return;

        if (planchaAEliminar.estadoFacturacion === 'Facturado' || planchaAEliminar.estadoFacturacion === 'Cobrado') {
            mostrarToast('No se puede eliminar una plancha que ya está facturada', 'error');
            setModalEliminarPlanchaAbierto(false);
            return;
        }

        setEliminandoPlancha(true);
        try {
            if (!planchaAEliminar.idOrden.startsWith('mock-') && !planchaAEliminar.idOrden.startsWith('retorno-')) {
                await programacionService.eliminarViajeRetorno(planchaAEliminar.idOrden);
            }

            setViajes((prev) => prev.filter((v) => v.idOrden !== planchaAEliminar.idOrden));
            mostrarToast(
                `Plancha ${planchaAEliminar.nroTransporte} eliminada correctamente`,
                'ok'
            );
            setModalEliminarPlanchaAbierto(false);
            setPlanchaAEliminar(null);
        } catch (err: any) {
            const mensaje = err?.response?.data?.message || err?.message || err;
            mostrarToast(`Error al eliminar la plancha: ${mensaje}`, 'error');
        } finally {
            setEliminandoPlancha(false);
        }
    };

    // ==========================================================================
    // EXPORTACIÓN TXT DE ANTICIPOS POR CONDUCTOR
    // ==========================================================================
    const handleExportarConciliacion = () => {
        try {
            // Fecha actual: DDMMYYYY
            const ahora = new Date();
            const diaActual = String(ahora.getDate()).padStart(2, '0');
            const mesActual = String(ahora.getMonth() + 1).padStart(2, '0');
            const anioActual = String(ahora.getFullYear());
            const fechaActualTxt = `${diaActual}${mesActual}${anioActual}`;

            // Agrupar y sumar anticipos por conductor
            const acumuladoPorConductor = new Map<string, { cedulaFormateada: string; montoTotal: number }>();

            for (const item of viajesFiltrados) {
                const monto = Number(item.montoAnticipoConductor || 0) + Number(item.montoGasoil || 0);
                if (monto <= 0) continue;

                const condCatalogo = item.idConductor
                    ? conductores.find((c) => c.idConductor === item.idConductor)
                    : undefined;
                const rawCedula = (item.conductorCedula || condCatalogo?.cedulaIdentidad || '').trim();
                if (!rawCedula && !item.idConductor) continue;

                // Determinar letra inicial (V o E) y 9 dígitos rellenados con 0 a la izquierda
                const letraMatch = rawCedula.toUpperCase().match(/[VE]/);
                const letra = letraMatch ? letraMatch[0] : 'V';
                const digitosCedula = rawCedula.replace(/\D/g, '').slice(-9).padStart(9, '0');
                const cedulaFormateada = `${letra}${digitosCedula}`;

                // Clave única por cédula formateada (o idConductor si no tuviera dígitos)
                const claveAgrupacion = digitosCedula !== '000000000' ? cedulaFormateada : (item.idConductor || cedulaFormateada);

                const existente = acumuladoPorConductor.get(claveAgrupacion);
                if (existente) {
                    existente.montoTotal += monto;
                } else {
                    acumuladoPorConductor.set(claveAgrupacion, {
                        cedulaFormateada,
                        montoTotal: monto,
                    });
                }
            }

            if (acumuladoPorConductor.size === 0) {
                mostrarToast('No hay anticipos asignados a conductores en la tabla para exportar', 'info');
                return;
            }

            const lineas: string[] = [];
            for (const { cedulaFormateada, montoTotal } of acumuladoPorConductor.values()) {
                const [parteEnteraRaw, parteDecimalRaw = '00'] = Math.abs(montoTotal).toFixed(2).split('.');
                const parteEntera = parteEnteraRaw.slice(-19).padStart(19, '0');
                const parteDecimal = parteDecimalRaw.slice(0, 2).padEnd(2, '0');
                const anticipoFormateado = `${parteEntera}${parteDecimal}`;

                // Estructura: [V/E + 9 dígitos cédula] + [2 espacios] + [19 enteros + 2 decimales] + [DDMMYYYY]
                lineas.push(`${cedulaFormateada}  ${anticipoFormateado}${fechaActualTxt}`);
            }

            const contenidoTxt = lineas.join('\r\n');
            const blob = new Blob([contenidoTxt], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Anticipos_Conductores_${fechaActualTxt}.txt`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            mostrarToast(`Archivo TXT de anticipos exportado (${lineas.length} ${lineas.length === 1 ? 'conductor' : 'conductores'})`, 'ok');
        } catch (err: any) {
            mostrarToast(`Error al exportar TXT de anticipos: ${err?.message || err}`, 'error');
        }
    };

    // Vehículos clasificados para modal
    const chutosDisponibles = useMemo(() => {
        return vehiculos.filter(
            (v) =>
                v.tipoUnidad === 'motriz' ||
                v.nombreClasificacion?.toLowerCase().includes('chuto') ||
                v.marca?.toLowerCase().includes('mack')
        );
    }, [vehiculos]);

    const bateasDisponibles = useMemo(() => {
        return vehiculos.filter(
            (v) =>
                v.tipoUnidad === 'acoplado' ||
                v.nombreClasificacion?.toLowerCase().includes('batea') ||
                v.nombreClasificacion?.toLowerCase().includes('cortinero') ||
                v.nombreClasificacion?.toLowerCase().includes('cava')
        );
    }, [vehiculos]);

    // ==========================================================================
    // RENDER PRINCIPAL
    // ==========================================================================
    return (
        <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-3 sm:p-4 lg:p-5 select-none">
            {/* Toast Notificación */}
            {toast.visible && (
                <div className="fixed top-6 right-6 z-50 transition-all duration-300 ease-out transform translate-y-0">
                    <div
                        className={`flex items-center space-x-3 px-5 py-3 rounded-2xl shadow-xl border text-sm font-semibold backdrop-blur-md ${toast.tipo === 'ok'
                            ? 'bg-emerald-500/95 text-white border-emerald-400 shadow-emerald-500/20'
                            : toast.tipo === 'error'
                                ? 'bg-rose-500/95 text-white border-rose-400 shadow-rose-500/20'
                                : 'bg-slate-900/95 text-white border-slate-700 shadow-slate-900/20'
                            }`}
                    >
                        {toast.tipo === 'ok' ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-100 shrink-0" />
                        ) : toast.tipo === 'error' ? (
                            <AlertCircle className="w-5 h-5 text-rose-100 shrink-0" />
                        ) : (
                            <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
                        )}
                        <span>{toast.mensaje}</span>
                    </div>
                </div>
            )}

            <div className="max-w-[1720px] mx-auto space-y-6">
                {/* ================================================================= */}
                {/* CABECERA PRINCIPAL: TÍTULO, SUBTÍTULO & BADGES DE ESTATUS         */}
                {/* ================================================================= */}
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                            Asignación de Recursos & Recargos de Ruta
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                            Control de fletes en curso, unidades pesadas Mack, estados físicos y gestión arancelaria de recargos extraordinarios.
                        </p>
                    </div>

                    {/* Badges de Estado Operativo Superiores */}
                    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                        {/* Activas con punto verde */}
                        <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[#e8f8f0] border border-[#a7f3d0] text-[#0b6641] text-xs font-bold shadow-xs">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#10b981] animate-pulse" />
                            <span>{conteoKPI.activas} Activas</span>
                        </div>

                        {/* Desglose Viajes vs Planchas */}
                        <div className="flex items-center divide-x divide-slate-200 rounded-full bg-white border border-slate-200/90 text-xs shadow-2xs overflow-hidden">
                            <div className="flex items-center gap-1.5 px-3 py-1.5 text-slate-700 font-bold">
                                <span className="w-2 h-2 rounded-xs bg-slate-800" />
                                <span>{conteoKPI.viajesPrincipales} Viajes</span>
                            </div>
                            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50/80 text-emerald-800 font-bold">
                                <CornerDownRight className="w-3 h-3 text-emerald-600 stroke-[2.5]" />
                                <span>{conteoKPI.planchas} Planchas</span>
                            </div>
                        </div>

                        {/* Programadas */}
                        <div className="flex items-center px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold">
                            <span>{conteoKPI.programadas} Programadas</span>
                        </div>

                        {/* En Tránsito */}
                        <div className="flex items-center px-3 py-1.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-semibold">
                            <span>{conteoKPI.transito} En Tránsito</span>
                        </div>

                        {/* En Andén */}
                        <div className="flex items-center px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold">
                            <span>{conteoKPI.anden} En Andén</span>
                        </div>

                        {/* Total Anticipos Asignados */}
                        <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold shadow-2xs">
                            <Banknote className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                            <span>
                                Total Anticipos:{' '}
                                {resumenAnticipos.totalUSD > 0 && resumenAnticipos.totalBs > 0
                                    ? `Bs. ${resumenAnticipos.totalBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} + $${resumenAnticipos.totalUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`
                                    : resumenAnticipos.totalUSD > 0
                                        ? `$${resumenAnticipos.totalUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`
                                        : `Bs. ${resumenAnticipos.totalBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                            </span>
                        </div>
                    </div>
                </div>

                {/* ================================================================= */}
                {/* BARRA DE FILTROS Y CONTROLES                                      */}
                {/* ================================================================= */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                    {/* Lado izquierdo: Buscador + Selector de fechas + Excluyendo cancelados */}
                    <div className="flex flex-wrap items-center gap-3 flex-1">
                        {/* Buscador */}
                        <div className="relative min-w-[240px] flex-1 max-w-md">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                                <Search className="w-4 h-4" />
                            </div>
                            <input
                                type="text"
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                placeholder="Filtrar por Guía TR-*, Chofer, Planta..."
                                className="w-full pl-9 pr-3 py-2 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-orange-500 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 transition"
                            />
                            {busqueda && (
                                <button
                                    type="button"
                                    onClick={() => setBusqueda('')}
                                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>

                        {/* Rango de Fecha */}
                        {/* Rango de Fecha e Intervalo de Auditoría */}
                        <div className="relative">
                            <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-xl p-1 text-xs">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTempInicio(fechaInicio);
                                        setTempFin(fechaFin);
                                        setPopoverFechaAbierto(!popoverFechaAbierto);
                                    }}
                                    className="flex items-center space-x-1.5 px-3 py-1 bg-white border border-slate-200 rounded-lg font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
                                    title="Cambiar intervalo de fechas de auditoría"
                                >
                                    <Calendar className="w-3.5 h-3.5 text-orange-500" />
                                    <span className="font-bold text-slate-800">{formatearRangoLegible(fechaInicio, fechaFin, presetFecha)}</span>
                                    <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${popoverFechaAbierto ? 'rotate-180' : ''}`} />
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleAplicarPreset('hoy')}
                                    className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${presetFecha === 'hoy'
                                        ? 'bg-slate-800 text-white font-bold'
                                        : 'text-slate-600 hover:bg-slate-200/60'
                                        }`}
                                >
                                    Hoy
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleAplicarPreset('semana')}
                                    className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${presetFecha === 'semana'
                                        ? 'bg-slate-800 text-white font-bold'
                                        : 'text-slate-600 hover:bg-slate-200/60'
                                        }`}
                                >
                                    Esta Semana
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleAplicarPreset('mes')}
                                    className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${presetFecha === 'mes'
                                        ? 'bg-slate-800 text-white font-bold'
                                        : 'text-slate-600 hover:bg-slate-200/60'
                                        }`}
                                >
                                    Este Mes
                                </button>
                            </div>

                            {/* Popover desplegable para definir intervalo personalizado */}
                            {popoverFechaAbierto && (
                                <>
                                    <div
                                        className="fixed inset-0 z-30"
                                        onClick={() => setPopoverFechaAbierto(false)}
                                    />
                                    <div className="absolute left-0 mt-2 z-40 w-80 bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 animate-in fade-in zoom-in-95 duration-150">
                                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-3">
                                            <div className="flex items-center space-x-2">
                                                <Calendar className="w-4 h-4 text-orange-500" />
                                                <h4 className="font-extrabold text-slate-900 text-xs tracking-tight">Intervalo de Auditoría</h4>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setPopoverFechaAbierto(false)}
                                                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </div>

                                        <div className="space-y-3">
                                            <div>
                                                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                                                    Fecha Inicio (Desde)
                                                </label>
                                                <input
                                                    type="date"
                                                    value={tempInicio}
                                                    onChange={(e) => setTempInicio(e.target.value)}
                                                    className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden"
                                                />
                                            </div>

                                            <div>
                                                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                                                    Fecha Fin (Hasta)
                                                </label>
                                                <input
                                                    type="date"
                                                    value={tempFin}
                                                    onChange={(e) => setTempFin(e.target.value)}
                                                    className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden"
                                                />
                                            </div>

                                            <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                                                <button
                                                    type="button"
                                                    onClick={() => handleAplicarPreset('todos')}
                                                    className="text-[11px] font-bold text-slate-500 hover:text-slate-800 underline transition cursor-pointer"
                                                >
                                                    Ver Todos
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={handleAplicarRangoPersonalizado}
                                                    className="flex items-center space-x-1.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl shadow-xs transition cursor-pointer"
                                                >
                                                    <Search className="w-3 h-3" />
                                                    <span>Auditar Rango</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Checkbox Excluyendo Cancelados */}
                        <label
                            className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200 cursor-pointer select-none transition"
                        >
                            <input
                                type="checkbox"
                                checked={excluirCancelados}
                                onChange={(e) => setExcluirCancelados(e.target.checked)}
                                className="hidden"
                            />
                            <div
                                className={`w-4 h-4 rounded-md flex items-center justify-center border transition ${excluirCancelados
                                    ? 'bg-teal-600 border-teal-600 text-white'
                                    : 'border-slate-300 bg-white'
                                    }`}
                            >
                                {excluirCancelados && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                            <span className="text-xs font-semibold text-slate-700">Excluyendo Cancelados</span>
                        </label>

                        {/* Filtro Físico (Todos / Recibido / Pendiente) */}
                        <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                            <span className="text-[11px] font-bold text-slate-500 px-2 select-none">Físico:</span>
                            <button
                                type="button"
                                onClick={() => setFiltroFisico('todos')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${filtroFisico === 'todos'
                                    ? 'bg-white text-slate-800 shadow-2xs'
                                    : 'text-slate-500 hover:text-slate-800'
                                    }`}
                            >
                                Todos
                            </button>
                            <button
                                type="button"
                                onClick={() => setFiltroFisico('true')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${filtroFisico === 'true'
                                    ? 'bg-purple-600 text-white shadow-2xs'
                                    : 'text-purple-700 hover:bg-purple-100'
                                    }`}
                            >
                                Físico (Sí)
                            </button>
                            <button
                                type="button"
                                onClick={() => setFiltroFisico('false')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${filtroFisico === 'false'
                                    ? 'bg-slate-700 text-white shadow-2xs'
                                    : 'text-slate-600 hover:bg-slate-200/70'
                                    }`}
                            >
                                Pendiente (No)
                            </button>
                        </div>
                    </div>

                    {/* Lado derecho: Botón Exportar Conciliación */}
                    <div className="flex items-center space-x-2 self-end md:self-auto">
                        <button
                            type="button"
                            onClick={() => cargarDatos(fechaInicio, fechaFin)}
                            disabled={cargando}
                            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200 transition"
                            title="Refrescar matriz"
                        >
                            <RotateCw className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} />
                        </button>

                        <button
                            type="button"
                            onClick={handleExportarConciliacion}
                            className="flex items-center space-x-2 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm px-4 py-2 border border-slate-200 rounded-xl shadow-xs transition transform hover:scale-[1.01]"
                        >
                            <Download className="w-4 h-4 text-slate-600" />
                            <span>Exportar Txt Anticipos</span>
                        </button>
                    </div>
                </div>

                {/* ================================================================= */}
                {/* TABLA PRINCIPAL DE ASIGNACIÓN & FLETES                            */}
                {/* ================================================================= */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    {/* Sub-barra operativa: Filtro por tipo de registro + Leyenda visual + Control de colapso */}
                    <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5">
                        {/* Segmentos de vista: Todos / Con Plancha / Sin Plancha / Solo Planchas */}
                        <div className="flex flex-wrap items-center gap-1 bg-slate-200/60 p-1 rounded-xl">
                            <button
                                type="button"
                                onClick={() => setFiltroTipoRegistro('todos')}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${filtroTipoRegistro === 'todos'
                                    ? 'bg-white text-slate-900 shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                    }`}
                            >
                                <span>Todos</span>
                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums ${filtroTipoRegistro === 'todos' ? 'bg-slate-100 text-slate-700' : 'bg-slate-300/60 text-slate-600'}`}>
                                    {conteosTipoRegistro.todos}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setFiltroTipoRegistro('con_plancha')}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${filtroTipoRegistro === 'con_plancha'
                                    ? 'bg-emerald-600 text-white shadow-2xs'
                                    : 'text-emerald-800 hover:bg-emerald-100/70'
                                    }`}
                            >
                                <CornerDownRight className="w-3 h-3 stroke-[2.5]" />
                                <span>Viajes con Plancha</span>
                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums ${filtroTipoRegistro === 'con_plancha' ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-700'}`}>
                                    {conteosTipoRegistro.gruposConPlancha}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setFiltroTipoRegistro('sin_plancha')}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${filtroTipoRegistro === 'sin_plancha'
                                    ? 'bg-slate-800 text-white shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                                    }`}
                            >
                                <span>Sin Plancha</span>
                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums ${filtroTipoRegistro === 'sin_plancha' ? 'bg-slate-700 text-slate-100' : 'bg-slate-300/60 text-slate-600'}`}>
                                    {conteosTipoRegistro.gruposSinPlancha}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setFiltroTipoRegistro('solo_planchas')}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${filtroTipoRegistro === 'solo_planchas'
                                    ? 'bg-teal-700 text-white shadow-2xs'
                                    : 'text-teal-800 hover:bg-teal-100/70'
                                    }`}
                            >
                                <Repeat2 className="w-3 h-3 stroke-[2.5]" />
                                <span>Solo Planchas</span>
                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums ${filtroTipoRegistro === 'solo_planchas' ? 'bg-teal-600 text-white' : 'bg-teal-100 text-teal-800'}`}>
                                    {conteosTipoRegistro.totalPlanchas}
                                </span>
                            </button>
                        </div>

                        {/* Leyenda limpia + Botón expandir/contraer planchas */}
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="hidden md:flex items-center gap-3 text-[11px] text-slate-500 font-medium">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="w-3 h-3 rounded-xs bg-white border border-slate-300 shadow-2xs" />
                                    <span>Viaje</span>
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="w-3 h-3 rounded-xs bg-[#e6f9f0] border-l-2 border-l-emerald-500 border border-emerald-200" />
                                    <span>Plancha</span>
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="w-3 h-3 rounded-xs bg-[#e6f6f7] border-l-2 border-l-teal-600 border border-teal-200" />
                                    <span>Plancha +2</span>
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-violet-400" />
                                    <span>Guía física</span>
                                </span>
                            </div>

                            {idsGruposConPlanchaVisibles.length > 0 && filtroTipoRegistro !== 'solo_planchas' && (
                                <button
                                    type="button"
                                    onClick={toggleTodosGruposPlanchas}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200/90 text-[11px] font-bold text-slate-600 hover:text-slate-900 shadow-2xs transition cursor-pointer"
                                    title={todosGruposContraidos ? 'Expandir todas las planchas vinculadas' : 'Contraer todas las planchas vinculadas'}
                                >
                                    {todosGruposContraidos ? (
                                        <>
                                            <ChevronsUpDown className="w-3.5 h-3.5 text-emerald-600" />
                                            <span>Expandir planchas</span>
                                        </>
                                    ) : (
                                        <>
                                            <ChevronsDownUp className="w-3.5 h-3.5 text-slate-500" />
                                            <span>Contraer planchas</span>
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="overflow-x-auto lg:overflow-x-visible">
                        <table className="w-full text-left border-collapse">
                            {/* Encabezados de Columna */}
                            <thead>
                                <tr className="bg-[#fffaf5] border-b border-slate-200/90 text-[10px] xl:text-[11px] font-extrabold tracking-wider text-slate-500 uppercase select-none">
                                    <th className="py-3 pl-4 pr-2.5 xl:pr-3.5 whitespace-nowrap">FECHA / TIPO</th>
                                    <th className="py-3 px-2.5 xl:px-3.5 whitespace-nowrap">Nº GUÍA / TRANSP.</th>
                                    <th className="py-3 px-2.5 xl:px-3.5">RUTA (ORIGEN — DESTINO)</th>
                                    <th className="py-3 px-2.5 xl:px-3.5">RECURSOS (MACK / BATEA)</th>
                                    <th className="py-3 px-2.5 xl:px-3.5">CONDUCTOR</th>
                                    <th className="py-3 px-2 xl:px-3 text-center whitespace-nowrap">GUÍA FÍSICA</th>
                                    <th className="py-3 px-2.5 xl:px-3.5 text-right whitespace-nowrap">ACCIONES RÁPIDAS</th>
                                </tr>
                            </thead>

                            {/* Cuerpo Agrupado: Un <tbody> por cada unidad operativa (Viaje + sus Planchas) */}
                            {gruposVisibles.length === 0 ? (
                                <tbody>
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-slate-400">
                                            <div className="flex flex-col items-center justify-center space-y-2.5">
                                                <Package className="w-8 h-8 text-slate-300" />
                                                <span className="font-semibold text-slate-700 text-sm">
                                                    {!fechaInicio && !fechaFin && presetFecha === ''
                                                        ? 'Seleccione una fecha o rango para consultar los viajes'
                                                        : filtroTipoRegistro !== 'todos' && conteosTipoRegistro.todos > 0
                                                            ? 'No hay registros que coincidan con el filtro de tipo seleccionado'
                                                            : `No se encontraron viajes en el intervalo ${formatearRangoLegible(fechaInicio, fechaFin, presetFecha)}`}
                                                </span>
                                                <span className="text-xs text-slate-400 max-w-md">
                                                    {!fechaInicio && !fechaFin && presetFecha === ''
                                                        ? 'Utilice el selector de fechas superior (Hoy, Esta Semana, Este Mes o un intervalo personalizado) para cargar los viajes.'
                                                        : filtroTipoRegistro !== 'todos' && conteosTipoRegistro.todos > 0
                                                            ? 'Cambie el filtro superior a "Todos" para visualizar todos los viajes y planchas cargados.'
                                                            : 'Intente cambiar el intervalo de fechas o presione el botón inferior para auditar todos los registros disponibles.'}
                                                </span>
                                                {filtroTipoRegistro !== 'todos' && conteosTipoRegistro.todos > 0 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setFiltroTipoRegistro('todos')}
                                                        className="mt-1 px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                                                    >
                                                        Mostrar Todos ({conteosTipoRegistro.todos})
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleAplicarPreset('todos')}
                                                        className="mt-1 px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                                                    >
                                                        Ver Todos los Viajes sin Filtro de Fecha
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                </tbody>
                            ) : (
                                gruposVisibles.map((grupo, grupoIdx) => {
                                    const tienePlanchasEnGrupo = grupo.planchas.length > 0;
                                    const estaContraido = grupo.padre !== null && gruposContraidos.has(grupo.groupId);
                                    const isGroupHovered = hoveredGroupId === grupo.groupId;
                                    const grupoAnterior = grupoIdx > 0 ? gruposVisibles[grupoIdx - 1] : null;
                                    const separadorFuerte =
                                        grupoIdx > 0 &&
                                        (tienePlanchasEnGrupo || (grupoAnterior?.planchas.length ?? 0) > 0);

                                    const parentTrip = grupo.padre;

                                    return (
                                        <tbody
                                            key={grupo.groupId}
                                            onMouseEnter={() => setHoveredGroupId(grupo.groupId)}
                                            onMouseLeave={() =>
                                                setHoveredGroupId((prev) => (prev === grupo.groupId ? null : prev))
                                            }
                                            className={`text-xs transition-colors duration-150 ${separadorFuerte
                                                ? 'border-t-2 border-slate-200/85'
                                                : grupoIdx > 0
                                                    ? 'border-t border-slate-100'
                                                    : ''
                                                }`}
                                        >
                                            {/* ================================================= */}
                                            {/* FILA PRINCIPAL: VIAJE PADRE                       */}
                                            {/* ================================================= */}
                                            {parentTrip && (() => {
                                                const trip = parentTrip;
                                                const cantRecargos = (trip.guiasViajesRecargos || []).length;
                                                const tieneRecargos = cantRecargos > 0;
                                                const tieneAnticipoBase = Number(trip.montoAnticipoConductor || 0) > 0;
                                                const tieneGasoil = Number(trip.montoGasoil || 0) > 0;
                                                const tieneAnticipo = tieneAnticipoBase || tieneGasoil;
                                                const esFacturado =
                                                    trip.estadoFacturacion === 'Facturado' ||
                                                    trip.estadoFacturacion === 'Cobrado';
                                                const fechaFacturacionLegible = trip.fechaFacturacion
                                                    ? formatearFechaHora(trip.fechaFacturacion).fecha
                                                    : '';
                                                const tienePlanchaAsignada = padresConPlancha.has(trip.idOrden);

                                                return (
                                                    <tr className="bg-white transition-colors duration-150">
                                                        {/* 1. FECHA / TIPO + RIEL DE CONEXIÓN */}
                                                        <td className="relative py-3.5 pl-4 pr-2.5 xl:pr-3.5 align-middle whitespace-nowrap">
                                                            {/* Riel lateral izquierdo continuo */}
                                                            {tienePlanchasEnGrupo ? (
                                                                <span
                                                                    aria-hidden="true"
                                                                    className={`absolute left-0 w-[3.5px] transition-colors duration-150 ${estaContraido
                                                                        ? 'inset-y-1.5 rounded-full'
                                                                        : 'top-1.5 bottom-0 rounded-t-full'
                                                                        } ${isGroupHovered ? 'bg-emerald-600' : 'bg-emerald-500'}`}
                                                                />
                                                            ) : trip.fisico ? (
                                                                <span
                                                                    aria-hidden="true"
                                                                    className="absolute left-0 inset-y-2 w-[3px] rounded-full bg-violet-400/80"
                                                                />
                                                            ) : null}

                                                            <div className="font-bold text-slate-900 text-xs leading-tight">
                                                                {trip.fecha}
                                                            </div>

                                                            {tienePlanchasEnGrupo ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => toggleGrupoContraido(grupo.groupId)}
                                                                    className={`mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${estaContraido
                                                                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs hover:bg-emerald-700'
                                                                        : isGroupHovered
                                                                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                                                            : 'bg-emerald-50 text-emerald-700 border-emerald-200/90 hover:bg-emerald-100/80'
                                                                        }`}
                                                                    title={
                                                                        estaContraido
                                                                            ? `Expandir ${grupo.planchas.length} ${grupo.planchas.length === 1 ? 'plancha' : 'planchas'}: ${grupo.planchas.map((p) => p.viaje.nroTransporte).join(', ')}`
                                                                            : 'Contraer planchas de este viaje'
                                                                    }
                                                                >
                                                                    {estaContraido ? (
                                                                        <ChevronRight className="w-3 h-3 shrink-0" />
                                                                    ) : (
                                                                        <ChevronDown className="w-3 h-3 shrink-0" />
                                                                    )}
                                                                    <span>
                                                                        {grupo.planchas.length}{' '}
                                                                        {grupo.planchas.length === 1 ? 'Plancha' : 'Planchas'}
                                                                    </span>
                                                                </button>
                                                            ) : (
                                                                <div className="mt-1 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                                                    <span>Viaje</span>
                                                                </div>
                                                            )}
                                                        </td>

                                                        {/* 2. Nº GUÍA / TRANSPORTE */}
                                                        <td className="py-3.5 px-2.5 xl:px-3.5 align-middle whitespace-nowrap">
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="font-black text-slate-900 tracking-tight text-[13px] tabular-nums">
                                                                    {trip.nroTransporte}
                                                                </span>
                                                            </div>
                                                            <div className="text-[10px] text-slate-500 font-medium mt-0.5 tabular-nums">
                                                                Flete:{' '}
                                                                <strong className="text-slate-800 font-bold">
                                                                    ${trip.fleteBase.toFixed(2)}
                                                                </strong>
                                                            </div>
                                                            {tienePlanchasEnGrupo && estaContraido && (
                                                                <div
                                                                    className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/80 text-[10px] font-bold text-emerald-700 tabular-nums"
                                                                    title={`Planchas vinculadas: ${grupo.planchas.map((p) => `${p.viaje.nroTransporte} ($${p.viaje.fleteBase.toFixed(2)})`).join(' • ')}`}
                                                                >
                                                                    <CornerDownRight className="w-2.5 h-2.5 shrink-0" />
                                                                    <span>
                                                                        +${grupo.totalFletePlanchas.toFixed(2)} en planchas
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {tieneAnticipoBase && (
                                                                <div className="text-[10px] text-teal-700 font-semibold mt-0.5 tabular-nums">
                                                                    Anticipo:{' '}
                                                                    <strong className="font-extrabold">
                                                                        {trip.monedaAnticipo === 'USD' ? '$' : 'Bs. '}
                                                                        {Number(trip.montoAnticipoConductor).toLocaleString('es-VE', {
                                                                            minimumFractionDigits: 2,
                                                                            maximumFractionDigits: 2,
                                                                        })}
                                                                    </strong>
                                                                </div>
                                                            )}
                                                            {tieneGasoil && (
                                                                <div className="text-[10px] text-amber-700 font-semibold mt-0.5 tabular-nums">
                                                                    Gasoil:{' '}
                                                                    <strong className="font-extrabold">
                                                                        {trip.monedaAnticipo === 'USD' ? '$' : 'Bs. '}
                                                                        {Number(trip.montoGasoil).toLocaleString('es-VE', {
                                                                            minimumFractionDigits: 2,
                                                                            maximumFractionDigits: 2,
                                                                        })}
                                                                    </strong>
                                                                </div>
                                                            )}
                                                            {esFacturado && (
                                                                <div
                                                                    className="inline-flex items-center gap-1 text-[10px] text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded-md font-bold mt-1"
                                                                    title={[
                                                                        trip.estadoFacturacion === 'Cobrado' ? 'Cobrado' : 'Facturado',
                                                                        trip.nroFactura ? `Fact. #${trip.nroFactura}` : null,
                                                                        fechaFacturacionLegible ? `el ${fechaFacturacionLegible}` : null,
                                                                    ]
                                                                        .filter(Boolean)
                                                                        .join(' • ')}
                                                                >
                                                                    <Receipt className="w-2.5 h-2.5 shrink-0" />
                                                                    <span>
                                                                        {trip.estadoFacturacion === 'Cobrado' ? 'Cobrado' : 'Facturado'}
                                                                        {trip.nroFactura ? ` #${trip.nroFactura}` : ''}
                                                                        {fechaFacturacionLegible ? ` • ${fechaFacturacionLegible}` : ''}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </td>

                                                        {/* 3. RUTA (ORIGEN — DESTINO) */}
                                                        <td className="py-2.5 px-2.5 xl:px-3.5 align-middle max-w-[175px] xl:max-w-[235px]">
                                                            <div className="relative pl-3.5 space-y-1">
                                                                {/* Línea vertical conectora origen -> destino */}
                                                                <span
                                                                    aria-hidden="true"
                                                                    className="absolute left-[3px] top-[7px] bottom-[10px] w-px bg-slate-200"
                                                                />
                                                                {/* Origen */}
                                                                <div className="relative flex items-center leading-tight" title={`[${trip.origenCodigo}] ${trip.origenNombre}`}>
                                                                    <span className="absolute -left-3.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white shrink-0" />
                                                                    <span className="font-bold text-slate-800 text-[11px] xl:text-xs truncate">
                                                                        {trip.origenNombre}
                                                                    </span>
                                                                </div>

                                                                {/* Destino */}
                                                                <div className="relative flex items-center leading-tight" title={`[${trip.destinoCodigo}] ${trip.destinoNombre}`}>
                                                                    <span className="absolute -left-3.5 h-2 w-2 rounded-full border-2 border-slate-400 bg-white shrink-0" />
                                                                    <span className="text-slate-600 text-[11px] xl:text-xs font-medium truncate">
                                                                        {trip.destinoNombre}
                                                                    </span>
                                                                </div>

                                                                {/* Cliente en naranja suave y limpio */}
                                                                {trip.clienteNombre && (
                                                                    <div
                                                                        className="text-[10px] font-semibold text-orange-500/90 truncate leading-none pt-0.5 capitalize"
                                                                        title={trip.clienteNombre}
                                                                    >
                                                                        {trip.clienteNombre.toLowerCase()}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>

                                                        {/* 4. RECURSOS (MACK / BATEA) */}
                                                        <td className="py-3.5 px-2.5 xl:px-3.5 align-middle max-w-[145px] xl:max-w-[185px]">
                                                            <div
                                                                onClick={() => abrirModalRecursos(trip)}
                                                                className="group cursor-pointer p-1.5 -m-1.5 rounded-xl hover:bg-slate-100/90 transition"
                                                                title="Click para reasignar unidad Mack o Batea"
                                                            >
                                                                <div className="flex items-center space-x-1.5 font-bold text-slate-800 text-[11px] xl:text-xs group-hover:text-orange-600 transition">
                                                                    <Truck className="w-3.5 h-3.5 text-slate-500 group-hover:text-orange-500 shrink-0" />
                                                                    <span className="truncate">{trip.vehiculoMotrizNombre}</span>
                                                                </div>
                                                                <div className="text-[10px] text-slate-500 font-medium mt-0.5 truncate pl-5">
                                                                    {trip.acopladoNombre}
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* 5. CONDUCTOR ASIGNADO */}
                                                        <td className="py-3.5 px-2.5 xl:px-3.5 align-middle max-w-[145px] xl:max-w-[185px]">
                                                            <div className="flex items-center space-x-2">
                                                                <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200/90 text-slate-700 font-black text-[10px] flex items-center justify-center shrink-0">
                                                                    {trip.conductorIniciales}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <div className="font-bold text-slate-800 text-[11px] xl:text-xs truncate" title={trip.conductorNombre}>
                                                                        {trip.conductorNombre}
                                                                    </div>
                                                                    <div className="flex items-center space-x-1 text-[10px] text-slate-500 font-medium">
                                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                                                        <span className="truncate">{trip.conductorEstado}</span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* 6. GUÍA FÍSICA */}
                                                        <td className="py-3.5 px-2 xl:px-3 align-middle text-center whitespace-nowrap">
                                                            <div className="flex flex-col items-center justify-center gap-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleToggleFisico(trip.idOrden, trip.fisico)}
                                                                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden focus:ring-2 focus:ring-violet-500/30 ${trip.fisico ? 'bg-violet-600' : 'bg-slate-300'
                                                                        }`}
                                                                    role="switch"
                                                                    aria-checked={trip.fisico}
                                                                    title={trip.fisico ? 'Guía física en archivo/recibida' : 'Pendiente de entrega de guía física'}
                                                                >
                                                                    <span
                                                                        aria-hidden="true"
                                                                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${trip.fisico ? 'translate-x-4' : 'translate-x-0'
                                                                            }`}
                                                                    />
                                                                </button>

                                                                <span
                                                                    className={`text-[9px] xl:text-[10px] font-bold select-none leading-tight px-1.5 py-0.2 rounded-full ${trip.fisico
                                                                        ? 'bg-violet-100/90 text-violet-700 border border-violet-200/80'
                                                                        : 'text-slate-400'
                                                                        }`}
                                                                >
                                                                    {trip.fisico ? 'Recibido' : 'Pendiente'}
                                                                </span>
                                                            </div>
                                                        </td>

                                                        {/* 7. ACCIONES RÁPIDAS DEL VIAJE */}
                                                        <td className="py-3.5 px-2.5 xl:px-3.5 align-middle text-right whitespace-nowrap">
                                                            <div className="flex items-center justify-end space-x-1 xl:space-x-1.5">
                                                                {/* Icono Asignar Factura / Marcar viaje como Facturado */}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => abrirModalFactura(trip)}
                                                                    className={`inline-flex items-center justify-center p-1 rounded-lg transition cursor-pointer ${esFacturado
                                                                        ? 'text-indigo-700 bg-indigo-100 hover:bg-indigo-200/80 border border-indigo-200/90'
                                                                        : 'text-slate-400 hover:text-indigo-700 hover:bg-indigo-50'
                                                                        }`}
                                                                    title={
                                                                        esFacturado
                                                                            ? `Facturado${trip.nroFactura ? ` (Fact. #${trip.nroFactura})` : ''} el ${fechaFacturacionLegible || 'Sin fecha'} — Click para modificar facturación`
                                                                            : 'Asignar factura y marcar viaje como Facturado'
                                                                    }
                                                                >
                                                                    <Receipt className="w-3.5 h-3.5" />
                                                                </button>

                                                                {/* Icono Reasignar recursos de flota (Mack y Batea) */}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => abrirModalRecursos(trip)}
                                                                    className="hidden sm:inline-flex p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                                                                    title="Reasignar recursos de flota (Mack y Batea)"
                                                                >
                                                                    <ArrowRightLeft className="w-3.5 h-3.5" />
                                                                </button>

                                                                {/* Icono de Mensajes / Notas rápidas */}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const obs = trip.observaciones || 'Sin observaciones registradas.';
                                                                        mostrarToast(`Nota Guía ${trip.nroTransporte}: ${obs}`, 'info');
                                                                    }}
                                                                    className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                                                                    title="Ver observaciones del viaje"
                                                                >
                                                                    <MessageSquare className="w-3.5 h-3.5" />
                                                                </button>

                                                                {/* Botón Anticipo */}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => abrirModalAnticipo(trip)}
                                                                    className={`flex items-center justify-center space-x-1 px-2 xl:px-2.5 py-1.5 rounded-xl font-bold text-[11px] xl:text-xs transition transform hover:scale-[1.02] active:scale-[0.98] shadow-xs cursor-pointer ${tieneAnticipo
                                                                        ? 'bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white shadow-teal-600/25'
                                                                        : 'bg-slate-100 hover:bg-slate-200/80 active:bg-slate-300 text-slate-700 border border-slate-200'
                                                                        }`}
                                                                    title={
                                                                        tieneAnticipo
                                                                            ? `Anticipo: ${trip.monedaAnticipo === 'USD' ? '$' : 'Bs.'} ${Number(trip.montoAnticipoConductor || 0).toFixed(2)}${tieneGasoil ? ` | Gasoil: ${trip.monedaAnticipo === 'USD' ? '$' : 'Bs.'} ${Number(trip.montoGasoil || 0).toFixed(2)}` : ''}`
                                                                            : 'Registrar anticipo transferido al conductor'
                                                                    }
                                                                >
                                                                    <Banknote className="w-3.5 h-3.5 shrink-0" />
                                                                    <span>Anticipo</span>
                                                                    {tieneAnticipo && (
                                                                        <Check className="w-3 h-3 stroke-[3] text-teal-100 shrink-0" />
                                                                    )}
                                                                </button>

                                                                {/* Botón % + Recargos */}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => abrirModalRecargos(trip)}
                                                                    className={`flex items-center justify-center space-x-1 px-2 xl:px-2.5 py-1.5 rounded-xl font-bold text-[11px] xl:text-xs transition transform hover:scale-[1.02] active:scale-[0.98] shadow-xs cursor-pointer ${tieneRecargos
                                                                        ? 'bg-[#f97316] hover:bg-[#ea580c] active:bg-[#c2410c] text-white shadow-orange-500/25'
                                                                        : 'bg-slate-100 hover:bg-slate-200/80 active:bg-slate-300 text-slate-700 border border-slate-200'
                                                                        }`}
                                                                    title="Gestionar conceptos de recargos extraordinarios"
                                                                >
                                                                    <span>% + Recargos</span>
                                                                    {tieneRecargos && (
                                                                        <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-white text-orange-600 font-extrabold text-[10px]">
                                                                            {cantRecargos}
                                                                        </span>
                                                                    )}
                                                                </button>

                                                                {/* Suiche de Plancha de Retorno */}
                                                                <div
                                                                    className="flex flex-col items-center justify-center pl-1 min-w-[54px]"
                                                                    title={
                                                                        tienePlanchaAsignada
                                                                            ? 'Plancha activa para este viaje (Click para editar plancha)'
                                                                            : 'Activar para generar plancha de retorno a este viaje'
                                                                    }
                                                                >
                                                                    <button
                                                                        type="button"
                                                                        role="switch"
                                                                        aria-checked={tienePlanchaAsignada}
                                                                        onClick={() => {
                                                                            if (!tienePlanchaAsignada) {
                                                                                abrirModalRetorno(trip);
                                                                            } else {
                                                                                const planchaAsociada = viajes.find(
                                                                                    (v) => v.esRetorno && v.idOrdenPadre === trip.idOrden
                                                                                );
                                                                                if (planchaAsociada) {
                                                                                    abrirModalEditarRetorno(planchaAsociada);
                                                                                }
                                                                            }
                                                                        }}
                                                                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden focus:ring-2 focus:ring-emerald-500/30 ${tienePlanchaAsignada ? 'bg-[#059669]' : 'bg-slate-300 hover:bg-slate-400'
                                                                            }`}
                                                                    >
                                                                        <span
                                                                            aria-hidden="true"
                                                                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${tienePlanchaAsignada ? 'translate-x-4' : 'translate-x-0'
                                                                                }`}
                                                                        />
                                                                    </button>
                                                                    <span
                                                                        className={`text-[9px] font-bold select-none leading-tight mt-0.5 ${tienePlanchaAsignada ? 'text-[#0b6641]' : 'text-slate-400'
                                                                            }`}
                                                                    >
                                                                        Plancha
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })()}

                                            {/* ================================================= */}
                                            {/* SUB-FILAS ANIDADAS: PLANCHAS DEL VIAJE            */}
                                            {/* ================================================= */}
                                            {!estaContraido &&
                                                grupo.planchas.map((pl, plIdx) => {
                                                    const trip = pl.viaje;
                                                    const esUltimaPlancha = plIdx === grupo.planchas.length - 1;
                                                    const tieneAnticipoBase = Number(trip.montoAnticipoConductor || 0) > 0;
                                                    const tieneGasoil = Number(trip.montoGasoil || 0) > 0;
                                                    const esFacturado =
                                                        trip.estadoFacturacion === 'Facturado' ||
                                                        trip.estadoFacturacion === 'Cobrado';
                                                    const fechaFacturacionLegible = trip.fechaFacturacion
                                                        ? formatearFechaHora(trip.fechaFacturacion).fecha
                                                        : '';
                                                    const tieneHijaAdicional = viajes.some(
                                                        (v) => v.esRetorno && v.idOrdenPadre === trip.idOrden
                                                    );
                                                    const planchasDelPadre = trip.idOrdenPadre
                                                        ? viajes.filter((v) => v.esRetorno && v.idOrdenPadre === trip.idOrdenPadre)
                                                        : [];
                                                    const llevaPlanchaAdicional =
                                                        pl.esAdicional || tieneHijaAdicional || planchasDelPadre.length > 1;

                                                    // Comparar unidad y conductor contra el viaje padre para detectar cambios rápidos
                                                    const mismoVehiculo = Boolean(
                                                        parentTrip &&
                                                        trip.vehiculoMotrizNombre === parentTrip.vehiculoMotrizNombre &&
                                                        trip.acopladoNombre === parentTrip.acopladoNombre
                                                    );
                                                    const mismoConductor = Boolean(
                                                        parentTrip && trip.conductorNombre === parentTrip.conductorNombre
                                                    );

                                                    const planchaBgClass = trip.fisico
                                                        ? isGroupHovered
                                                            ? 'bg-gradient-to-r from-emerald-100/75 via-emerald-50/55 to-violet-100/65'
                                                            : 'bg-gradient-to-r from-[#eafaf2] via-[#f4f7fb] to-[#f4effd]'
                                                        : pl.esAdicional
                                                            ? isGroupHovered
                                                                ? 'bg-teal-100/55'
                                                                : 'bg-[#eef9fa]'
                                                            : isGroupHovered
                                                                ? 'bg-emerald-100/55'
                                                                : 'bg-[#f2fbf7]';

                                                    return (
                                                        <tr
                                                            key={trip.idOrden}
                                                            className={`transition-colors duration-150 ${pl.esHuerfana ? '' : 'border-t border-dashed border-emerald-200/90'} ${planchaBgClass}`}
                                                        >
                                                            {/* 1. FECHA / CONECTOR DE ÁRBOL JERÁRQUICO */}
                                                            <td className={`relative py-0 pr-2.5 xl:pr-3.5 align-middle whitespace-nowrap ${pl.esHuerfana ? 'pl-4' : 'pl-8'}`}>
                                                                {/* Riel lateral izquierdo continuo que une Padre + Planchas */}
                                                                <span
                                                                    aria-hidden="true"
                                                                    className={`absolute left-0 w-[3.5px] transition-colors duration-150 ${pl.esHuerfana
                                                                        ? 'inset-y-1.5 rounded-full'
                                                                        : esUltimaPlancha
                                                                            ? 'top-0 bottom-1.5 rounded-b-full'
                                                                            : 'top-0 bottom-0'
                                                                        } ${pl.esAdicional
                                                                            ? isGroupHovered
                                                                                ? 'bg-teal-600'
                                                                                : 'bg-teal-500'
                                                                            : isGroupHovered
                                                                                ? 'bg-emerald-600'
                                                                                : 'bg-emerald-500'
                                                                        }`}
                                                                />

                                                                {/* Conector geométrico tipo árbol (├─ para intermedia, ╰─ para última) */}
                                                                {!pl.esHuerfana && (
                                                                    <>
                                                                        {!esUltimaPlancha && (
                                                                            <span
                                                                                aria-hidden="true"
                                                                                className={`absolute left-[14px] top-0 bottom-0 w-[2px] transition-colors ${isGroupHovered ? 'bg-emerald-500' : 'bg-emerald-300'}`}
                                                                            />
                                                                        )}
                                                                        <span
                                                                            aria-hidden="true"
                                                                            className={`absolute left-[14px] top-0 h-1/2 w-3 border-l-2 border-b-2 rounded-bl-lg transition-colors ${pl.esAdicional
                                                                                ? isGroupHovered
                                                                                    ? 'border-teal-600'
                                                                                    : 'border-teal-400'
                                                                                : isGroupHovered
                                                                                    ? 'border-emerald-600'
                                                                                    : 'border-emerald-400'
                                                                                }`}
                                                                        />
                                                                    </>
                                                                )}

                                                                <div className="flex items-center gap-1.5">
                                                                    {pl.esHuerfana && (
                                                                        <CornerDownRight className={`w-3.5 h-3.5 shrink-0 stroke-[2.5] ${pl.esAdicional ? 'text-teal-600' : 'text-emerald-600'}`} />
                                                                    )}
                                                                    <div>
                                                                        <div className={`text-[9px] font-extrabold uppercase tracking-wider ${pl.esAdicional ? 'text-teal-700' : 'text-emerald-700/85'}`}>
                                                                            {pl.esAdicional
                                                                                ? 'Doble Plancha'
                                                                                : pl.totalEnGrupo > 1
                                                                                    ? `Retorno #${pl.ordenEnGrupo}`
                                                                                    : 'Retorno'}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </td>

                                                            {/* 2. Nº GUÍA / BADGE PLANCHA + VÍNCULO EXPLÍCITO AL VIAJE PADRE */}
                                                            <td className="py-0 px-2.5 xl:px-3.5 align-middle whitespace-nowrap">
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className={`px-1.5 py-0.5 rounded-md text-white font-black text-[9px] tracking-wide uppercase shadow-2xs ${pl.esAdicional ? 'bg-teal-700' : 'bg-emerald-600'}`}>
                                                                        {pl.esAdicional
                                                                            ? 'Plancha +2'
                                                                            : pl.totalEnGrupo > 1
                                                                                ? `Plancha ${pl.ordenEnGrupo}`
                                                                                : 'Plancha'}
                                                                    </span>
                                                                    <span className="font-black text-slate-900 tracking-tight text-xs tabular-nums">
                                                                        {trip.nroTransporte}
                                                                    </span>
                                                                </div>

                                                                {/* Etiqueta explícita del viaje al que corresponde esta plancha */}
                                                                {pl.padreDirecto && (
                                                                    <div
                                                                        className={`inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${pl.esHuerfana
                                                                            ? 'bg-amber-50/95 border-amber-200/90 text-amber-800'
                                                                            : pl.esAdicional
                                                                                ? 'bg-white/90 border-teal-200/80 text-teal-800'
                                                                                : 'bg-white/90 border-emerald-200/80 text-emerald-800'
                                                                            }`}
                                                                        title={
                                                                            pl.esHuerfana
                                                                                ? `Plancha correspondiente al viaje ${pl.padreDirecto.nroTransporte} (${pl.padreDirecto.origenNombre} — ${pl.padreDirecto.destinoNombre})`
                                                                                : `Asociada al viaje principal ${pl.padreDirecto.nroTransporte}`
                                                                        }
                                                                    >
                                                                        <Link2 className={`w-2.5 h-2.5 shrink-0 ${pl.esHuerfana ? 'text-amber-600' : pl.esAdicional ? 'text-teal-500' : 'text-emerald-500'}`} />
                                                                        <span>
                                                                            Viaje{' '}
                                                                            <strong className="font-extrabold tabular-nums">
                                                                                {pl.padreDirecto.nroTransporte}
                                                                            </strong>
                                                                        </span>
                                                                    </div>
                                                                )}

                                                                <div className="text-[10px] text-slate-500 font-medium mt-0.5 tabular-nums">
                                                                    Flete:{' '}
                                                                    <strong className="text-slate-800 font-bold">
                                                                        ${trip.fleteBase.toFixed(2)}
                                                                    </strong>
                                                                </div>
                                                                {tieneAnticipoBase && (
                                                                    <div className="text-[10px] text-teal-700 font-semibold mt-0.5 tabular-nums">
                                                                        Anticipo:{' '}
                                                                        <strong className="font-extrabold">
                                                                            {trip.monedaAnticipo === 'USD' ? '$' : 'Bs. '}
                                                                            {Number(trip.montoAnticipoConductor).toLocaleString('es-VE', {
                                                                                minimumFractionDigits: 2,
                                                                                maximumFractionDigits: 2,
                                                                            })}
                                                                        </strong>
                                                                    </div>
                                                                )}
                                                                {tieneGasoil && (
                                                                    <div className="text-[10px] text-amber-700 font-semibold mt-0.5 tabular-nums">
                                                                        Gasoil:{' '}
                                                                        <strong className="font-extrabold">
                                                                            {trip.monedaAnticipo === 'USD' ? '$' : 'Bs. '}
                                                                            {Number(trip.montoGasoil).toLocaleString('es-VE', {
                                                                                minimumFractionDigits: 2,
                                                                                maximumFractionDigits: 2,
                                                                            })}
                                                                        </strong>
                                                                    </div>
                                                                )}
                                                                {esFacturado && (
                                                                    <div
                                                                        className="inline-flex items-center gap-1 text-[10px] text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded-md font-bold mt-1"
                                                                        title={[
                                                                            trip.estadoFacturacion === 'Cobrado' ? 'Cobrado' : 'Facturado',
                                                                            trip.nroFactura ? `Fact. #${trip.nroFactura}` : null,
                                                                            fechaFacturacionLegible ? `el ${fechaFacturacionLegible}` : null,
                                                                        ]
                                                                            .filter(Boolean)
                                                                            .join(' • ')}
                                                                    >
                                                                        <Receipt className="w-2.5 h-2.5 shrink-0" />
                                                                        <span>
                                                                            {trip.estadoFacturacion === 'Cobrado' ? 'Cobrado' : 'Facturado'}
                                                                            {trip.nroFactura ? ` #${trip.nroFactura}` : ''}
                                                                            {fechaFacturacionLegible ? ` • ${fechaFacturacionLegible}` : ''}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </td>

                                                            {/* 3. RUTA DE RETORNO */}
                                                            <td className="py-0 px-2.5 xl:px-3.5 align-middle max-w-[175px] xl:max-w-[235px]">
                                                                <div className="relative pl-4 space-y-0.5">
                                                                    <span
                                                                        aria-hidden="true"
                                                                        className="absolute left-[4.5px] top-[7px] bottom-[7px] border-l border-dashed border-emerald-400/80"
                                                                    />
                                                                    {/* Origen de la plancha */}
                                                                    <div className="relative flex items-center gap-1 leading-tight" title={`Salida plancha: [${trip.origenCodigo}] ${trip.origenNombre}`}>
                                                                        <span className={`absolute -left-4 h-2 w-2 rounded-full ring-2 ring-emerald-50 shrink-0 ${pl.esAdicional ? 'bg-teal-500' : 'bg-emerald-500'}`} />
                                                                        <span className="font-semibold text-emerald-950 text-[11px] truncate">
                                                                            {trip.origenNombre}
                                                                        </span>
                                                                    </div>

                                                                    {/* Destino de retorno */}
                                                                    <div className="relative flex items-center gap-1 leading-tight" title={`Regreso plancha: [${trip.destinoCodigo}] ${trip.destinoNombre}`}>
                                                                        <span className={`absolute -left-4 h-2 w-2 rounded-full border-2 bg-white shrink-0 ${pl.esAdicional ? 'border-teal-600' : 'border-emerald-600'}`} />
                                                                        <Repeat2 className={`w-2.5 h-2.5 shrink-0 ${pl.esAdicional ? 'text-teal-600' : 'text-emerald-600'}`} />
                                                                        <span className="text-slate-600 text-[11px] font-medium truncate">
                                                                            {trip.destinoNombre}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </td>

                                                            {/* 4. RECURSOS (MACK / BATEA) CON DETECCIÓN DE CAMBIO RESPECTO AL VIAJE */}
                                                            <td className="py-0 px-2.5 xl:px-3.5 align-middle max-w-[145px] xl:max-w-[185px]">
                                                                <div
                                                                    onClick={() => abrirModalRecursos(trip)}
                                                                    className="group cursor-pointer p-1 -m-1 rounded-xl hover:bg-white/80 transition"
                                                                    title="Click para reasignar unidad Mack o Batea de esta plancha"
                                                                >
                                                                    <div className={`flex items-center space-x-1 text-[11px] group-hover:text-orange-600 transition ${mismoVehiculo ? 'font-semibold text-slate-600' : 'font-bold text-slate-800'}`}>
                                                                        <Truck className={`w-3 h-3 shrink-0 group-hover:text-orange-500 ${mismoVehiculo ? 'text-emerald-600/70' : 'text-amber-600'}`} />
                                                                        <span className="truncate">{trip.vehiculoMotrizNombre}</span>
                                                                    </div>
                                                                    <div className="flex items-center gap-1.5 mt-0.5 pl-4">
                                                                        <span className="text-[10px] text-slate-500 font-medium truncate">
                                                                            {trip.acopladoNombre}
                                                                        </span>
                                                                        {parentTrip && !mismoVehiculo && (
                                                                            <span
                                                                                className="shrink-0 px-1 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200 text-[8px] font-extrabold uppercase tracking-wide"
                                                                                title="Unidad diferente a la del viaje principal"
                                                                            >
                                                                                Cambio
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </td>

                                                            {/* 5. CONDUCTOR CON DETECCIÓN DE CAMBIO RESPECTO AL VIAJE */}
                                                            <td className="py-0 px-2.5 xl:px-3.5 align-middle max-w-[145px] xl:max-w-[185px]">
                                                                <div className="flex items-center space-x-2">
                                                                    <div
                                                                        className={`w-6 h-6 rounded-full font-black text-[9px] flex items-center justify-center shrink-0 border ${mismoConductor
                                                                            ? 'bg-emerald-100/90 text-emerald-800 border-emerald-200/80'
                                                                            : parentTrip
                                                                                ? 'bg-amber-100 text-amber-800 border-amber-300'
                                                                                : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                                                            }`}
                                                                    >
                                                                        {trip.conductorIniciales}
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <div className={`text-[11px] truncate ${mismoConductor ? 'font-semibold text-slate-600' : 'font-bold text-slate-800'}`} title={trip.conductorNombre}>
                                                                            {trip.conductorNombre}
                                                                        </div>
                                                                        <div className="flex items-center gap-1 text-[10px] text-slate-500 font-medium">
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                                                            <span className="truncate">{trip.conductorEstado}</span>
                                                                            {parentTrip && !mismoConductor && (
                                                                                <span
                                                                                    className="shrink-0 px-1 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200 text-[8px] font-extrabold uppercase"
                                                                                    title="Conductor diferente al del viaje principal"
                                                                                >
                                                                                    Otro
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </td>

                                                            {/* 6. GUÍA FÍSICA DE LA PLANCHA */}
                                                            <td className="py-0 px-2 xl:px-3 align-middle text-center whitespace-nowrap">
                                                                <div className="flex flex-col items-center justify-center gap-1">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleToggleFisico(trip.idOrden, trip.fisico)}
                                                                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden focus:ring-2 focus:ring-violet-500/30 ${trip.fisico ? 'bg-violet-600' : 'bg-slate-300'
                                                                            }`}
                                                                        role="switch"
                                                                        aria-checked={trip.fisico}
                                                                        title={trip.fisico ? 'Guía física en archivo/recibida' : 'Pendiente de entrega de guía física'}
                                                                    >
                                                                        <span
                                                                            aria-hidden="true"
                                                                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${trip.fisico ? 'translate-x-4' : 'translate-x-0'
                                                                                }`}
                                                                        />
                                                                    </button>

                                                                    <span
                                                                        className={`text-[9px] xl:text-[10px] font-bold select-none leading-tight px-1.5 py-0.2 rounded-full ${trip.fisico
                                                                            ? 'bg-violet-100/90 text-violet-700 border border-violet-200/80'
                                                                            : 'text-slate-400'
                                                                            }`}
                                                                    >
                                                                        {trip.fisico ? 'Recibido' : 'Pendiente'}
                                                                    </span>
                                                                </div>
                                                            </td>

                                                            {/* 7. ACCIONES RÁPIDAS DE LA PLANCHA */}
                                                            <td className="py-0 px-2.5 xl:px-3.5 align-middle text-right whitespace-nowrap">
                                                                <div className={`inline-flex items-center justify-end gap-1.5 bg-white/95 rounded-xl px-2 py-1 shadow-2xs border ${pl.esAdicional ? 'border-teal-200/90' : 'border-emerald-200/90'}`}>
                                                                    {/* Icono Facturar plancha */}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => abrirModalFactura(trip)}
                                                                        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border transition transform hover:scale-105 active:scale-95 cursor-pointer ${esFacturado
                                                                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                                                                            : 'text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 border-transparent hover:border-indigo-200/80'
                                                                            }`}
                                                                        title={
                                                                            esFacturado
                                                                                ? `Facturado${trip.nroFactura ? ` (Fact. #${trip.nroFactura})` : ''} el ${fechaFacturacionLegible || 'Sin fecha'} — Click para modificar facturación`
                                                                                : 'Asignar factura y marcar plancha como Facturada'
                                                                        }
                                                                    >
                                                                        <Receipt className="w-3.5 h-3.5" />
                                                                    </button>

                                                                    {/* Icono Ver observaciones de la plancha */}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            const obs = (trip.observaciones || '')
                                                                                .replace(/^\[RETORNO_DE:[^\]]+\]\s*/i, '')
                                                                                .trim() || 'Sin observaciones registradas.';
                                                                            mostrarToast(`Nota Guía ${trip.nroTransporte}: ${obs}`, 'info');
                                                                        }}
                                                                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 border border-transparent hover:border-emerald-200/80 transition transform hover:scale-105 active:scale-95 cursor-pointer"
                                                                        title="Ver observaciones de la plancha"
                                                                    >
                                                                        <MessageSquare className="w-3.5 h-3.5" />
                                                                    </button>

                                                                    {/* Icono Editar Plancha */}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => abrirModalEditarRetorno(trip)}
                                                                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-emerald-700 hover:text-emerald-900 bg-emerald-50/70 hover:bg-emerald-100 border border-emerald-200/80 transition transform hover:scale-105 active:scale-95 cursor-pointer"
                                                                        title={`Editar datos de la plancha ${trip.nroTransporte}`}
                                                                    >
                                                                        <Pencil className="w-3.5 h-3.5 stroke-[2.2]" />
                                                                    </button>

                                                                    {/* Icono Plancha Adicional (+) */}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => abrirModalPlanchaAdicional(trip)}
                                                                        className={`inline-flex items-center justify-center gap-0.5 h-7 px-2 rounded-lg font-bold text-[10px] border transition transform hover:scale-105 active:scale-95 cursor-pointer ${llevaPlanchaAdicional
                                                                            ? 'bg-teal-600 text-white border-teal-600 shadow-2xs'
                                                                            : 'bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border-slate-200 hover:border-emerald-300'
                                                                            }`}
                                                                        title={
                                                                            llevaPlanchaAdicional
                                                                                ? `Lleva plancha adicional registrada — Click para agregar otra o ver bitácora (${trip.observaciones || ''})`
                                                                                : 'Agregar plancha adicional (Doble Plancha)'
                                                                        }
                                                                    >
                                                                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                                                        {llevaPlanchaAdicional && (
                                                                            <span className="text-[9px] font-extrabold leading-none">
                                                                                2da
                                                                            </span>
                                                                        )}
                                                                    </button>

                                                                    {/* Icono Eliminar Plancha (solo si no está facturada) */}
                                                                    {!esFacturado && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => abrirModalEliminarPlancha(trip)}
                                                                            className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-rose-600 hover:text-rose-700 bg-rose-50/70 hover:bg-rose-100 border border-rose-200/80 transition transform hover:scale-105 active:scale-95 cursor-pointer"
                                                                            title={`Eliminar plancha ${trip.nroTransporte}`}
                                                                        >
                                                                            <Trash2 className="w-3.5 h-3.5" />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                        </tbody>
                                    );
                                })
                            )}
                        </table>
                    </div>

                    {/* Pie de tabla con resumen detallado de viajes, planchas y anticipos */}
                    <div className="bg-[#fafaf9] border-t border-slate-200/80 px-5 py-3 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>
                                Mostrando{' '}
                                <strong className="text-slate-900 font-bold tabular-nums">
                                    {resumenFilasVisibles.cantViajes}
                                </strong>{' '}
                                {resumenFilasVisibles.cantViajes === 1 ? 'viaje' : 'viajes'} y{' '}
                                <strong className="text-emerald-700 font-bold tabular-nums">
                                    {resumenFilasVisibles.cantPlanchas}
                                </strong>{' '}
                                {resumenFilasVisibles.cantPlanchas === 1 ? 'plancha' : 'planchas'}{' '}
                                <span className="text-slate-400">
                                    ({resumenFilasVisibles.total} de {viajes.length} registros)
                                </span>
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-2 bg-teal-50 border border-teal-200/90 text-teal-900 px-3.5 py-1.5 rounded-xl shadow-2xs">
                                <Banknote className="w-4 h-4 text-teal-600 shrink-0" />
                                <span className="font-semibold text-teal-800">
                                    Total Anticipos ({resumenAnticipos.cantidadConAnticipo} viajes):
                                </span>
                                <span className="font-black text-teal-950 text-xs sm:text-sm tabular-nums">
                                    {resumenAnticipos.totalUSD > 0 && resumenAnticipos.totalBs > 0
                                        ? `Bs. ${resumenAnticipos.totalBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / $${resumenAnticipos.totalUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`
                                        : resumenAnticipos.totalUSD > 0
                                            ? `$${resumenAnticipos.totalUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`
                                            : `Bs. ${resumenAnticipos.totalBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ===================================================================== */}
            {/* MODAL 1: GESTIÓN DE RECARGOS DE RUTA (REPLICA EXACTA DE LA IMAGEN)   */}
            {/* ===================================================================== */}
            <Modal
                isOpen={modalRecargosAbierto && !!viajeSeleccionadoRecargos}
                onClose={() => setModalRecargosAbierto(false)}
                title={
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                            <Coins className="w-4 h-4" />
                        </div>
                        <div>
                            <span className="text-sm font-bold text-slate-900 block">
                                Recargos y Viáticos — {viajeSeleccionadoRecargos?.nombreRuta || 'Ruta'}
                            </span>
                            <span className="text-[11px] text-slate-500 font-normal block">
                                Seleccione los conceptos y defina el monto a guardar en la tabla guias_viajes_recargos
                            </span>
                        </div>
                    </div>
                }
                size="lg"
                footer={
                    <div className="flex items-center justify-between w-full">
                        <span className="text-[11px] text-slate-500 font-medium">
                            {recargosSeleccionados.length} de {recargosModalItems.length} seleccionados
                        </span>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setModalRecargosAbierto(false)}
                                disabled={guardandoRecargos}
                            >
                                Cancelar
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleGuardarRecargosViaje}
                                disabled={guardandoRecargos || recargosModalLoading}
                                iconLeft={
                                    guardandoRecargos ? (
                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <Save className="w-3.5 h-3.5" />
                                    )
                                }
                            >
                                {guardandoRecargos ? 'Guardando...' : 'Guardar'}
                            </Button>
                        </div>
                    </div>
                }
            >
                <div className="space-y-4">
                    {/* Header informativo + Buscador */}
                    <div className="p-3 bg-gradient-to-r from-orange-50 via-amber-50/60 to-orange-50/40 border border-orange-200/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                            <Coins className="w-4 h-4 text-orange-600 shrink-0" />
                            <div>
                                <span className="font-bold text-orange-950 block">
                                    {origenRecargosModal === 'rutas_recargos'
                                        ? 'Recargos de la Ruta (rutas_recargos):'
                                        : 'Recargos Generales (recargos_generales):'}
                                </span>
                                <span className="text-[11px] text-orange-800">
                                    {origenRecargosModal === 'rutas_recargos'
                                        ? 'Conceptos de la ruta junto con los disponibles en recargos_generales'
                                        : 'La ruta no tiene recargos propios; se muestran los de recargos_generales'}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    placeholder="Buscar concepto..."
                                    value={recargosFiltroTexto}
                                    onChange={(e) => setRecargosFiltroTexto(e.target.value)}
                                    className="pl-8 pr-2.5 py-1 text-xs bg-white border border-orange-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-orange-500 w-44"
                                />
                            </div>
                            <div className="text-right shrink-0 bg-white/80 border border-orange-200 px-2 py-0.5 rounded-lg">
                                <span className="font-black text-orange-950 text-xs block leading-tight">
                                    {recargosSeleccionados.length}
                                </span>
                                <span className="text-[9px] text-orange-700 font-semibold block leading-tight">Activos</span>
                            </div>
                        </div>
                    </div>

                    {recargosModalLoading ? (
                        <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                            <RefreshCw className="w-6 h-6 animate-spin text-orange-500" />
                            <p className="text-xs font-medium">Cargando catálogo de recargos de la ruta (rutas_recargos)...</p>
                        </div>
                    ) : recargosFiltradosModal.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                            {recargosFiltroTexto
                                ? `No se encontraron conceptos que coincidan con "${recargosFiltroTexto}".`
                                : 'No hay conceptos registrados para esta ruta en la tabla rutas_recargos.'}
                        </div>
                    ) : (
                        <div className="max-h-[46vh] overflow-y-auto space-y-2 pr-1">
                            {recargosFiltradosModal.map((recargo) => {
                                const isSelected = recargo.selected;
                                const tipoTexto = recargo.tipoCalculo
                                    ? recargo.tipoCalculo.replace(/_/g, ' ')
                                    : 'Monto Fijo';
                                const itemKey = recargo.idRecargo || recargo.concepto;

                                return (
                                    <div
                                        key={itemKey}
                                        className={`p-3 rounded-xl border transition-all duration-150 ${isSelected
                                            ? 'border-orange-400 bg-gradient-to-r from-orange-50/90 via-amber-50/40 to-orange-50/70 shadow-xs ring-1 ring-orange-400/30'
                                            : 'border-slate-200 bg-white hover:bg-slate-50/80 hover:border-slate-300 shadow-2xs'
                                            }`}
                                    >
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            {/* Checkbox y Datos del concepto */}
                                            <div className="flex items-start gap-3 flex-1 min-w-0">
                                                <input
                                                    type="checkbox"
                                                    id={`recargo-${itemKey}`}
                                                    checked={isSelected}
                                                    onChange={(e) => handleToggleRecargo(itemKey, e.target.checked)}
                                                    className="w-4 h-4 mt-1 text-orange-600 rounded focus:ring-orange-500 cursor-pointer accent-orange-600"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <label
                                                        htmlFor={`recargo-${itemKey}`}
                                                        className={`text-xs font-bold block cursor-pointer transition-colors ${isSelected ? 'text-orange-950 font-black' : 'text-slate-800 hover:text-orange-700'
                                                            }`}
                                                    >
                                                        {recargo.concepto}
                                                    </label>
                                                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                                        <span
                                                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${isSelected
                                                                ? 'bg-orange-100/90 text-orange-800 border-orange-200'
                                                                : 'bg-slate-100 text-slate-600 border-slate-200'
                                                                }`}
                                                        >
                                                            {tipoTexto}
                                                        </span>
                                                        {recargo.tipoCalculo !== 'Porcentaje' && (
                                                            <span
                                                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border font-mono ${recargo.moneda === 'Bs'
                                                                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                                                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                    }`}
                                                            >
                                                                {recargo.moneda === 'Bs' ? 'Bs.' : 'USD'}
                                                            </span>
                                                        )}
                                                        {isSelected && (
                                                            <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                                                                <Check className="w-3 h-3 text-emerald-600" />
                                                                Asignado al viaje
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Parámetros de asignación a rutas_recargos: Monto */}
                                            <div className="flex items-center gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-orange-200/60">
                                                <div className="flex flex-col items-end">
                                                    <label
                                                        htmlFor={`monto-${itemKey}`}
                                                        className="text-[9px] font-extrabold text-slate-500 uppercase tracking-wider mb-0.5"
                                                    >
                                                        Monto a guardar
                                                    </label>
                                                    <div
                                                        className={`flex items-center rounded-lg overflow-hidden border transition-all shadow-2xs ${isSelected
                                                            ? 'bg-white border-orange-400 focus-within:ring-2 focus-within:ring-orange-500/30 focus-within:border-orange-500'
                                                            : 'bg-slate-50 border-slate-300 focus-within:bg-white focus-within:border-orange-400'
                                                            }`}
                                                    >
                                                        <input
                                                            id={`monto-${itemKey}`}
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            value={recargo.valor ?? ''}
                                                            placeholder="0.00"
                                                            onChange={(e) =>
                                                                handleUpdateRecargoMonto(itemKey, e.target.value)
                                                            }
                                                            onFocus={() => {
                                                                if (!isSelected) {
                                                                    handleToggleRecargo(itemKey, true);
                                                                }
                                                            }}
                                                            className={`w-24 text-xs font-black py-1 px-2 text-right bg-transparent focus:outline-none tabular-nums ${isSelected
                                                                ? 'text-slate-900'
                                                                : 'text-slate-500 focus:text-slate-900'
                                                                }`}
                                                        />
                                                        <span className="text-[10px] font-bold text-slate-400 pr-2 select-none font-mono">
                                                            {recargo.tipoCalculo === 'Porcentaje' ? '%' : (recargo.moneda === 'Bs' ? 'Bs' : 'USD')}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Botón rápido toggle */}
                                                <div className="flex flex-col items-center justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleRecargo(itemKey)}
                                                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${isSelected
                                                            ? 'bg-orange-600 text-white hover:bg-orange-700 shadow-2xs'
                                                            : 'bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-orange-700 border border-slate-200'
                                                            }`}
                                                    >
                                                        {isSelected ? 'Activo' : '+ Asignar'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Banner de Resumen y Totalización de Recargos */}
                    <div className="p-3.5 bg-gradient-to-r from-orange-50 via-amber-50/50 to-orange-50 border border-orange-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs gap-3">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-orange-100 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
                                <Coins className="w-4 h-4" />
                            </div>
                            <div>
                                <span className="font-bold text-orange-950 block">
                                    Resumen de Recargos del Viaje
                                </span>
                                <span className="text-[11px] text-orange-800">
                                    {recargosSeleccionados.length} recargo(s) asignados para <code className="bg-orange-100 text-orange-900 px-1 py-0.5 rounded font-mono text-[10px]">guias_viajes_recargos</code>
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2 w-full sm:w-auto">
                            {(resumenRecargosModal.totalUSD > 0 || resumenRecargosModal.totalBs === 0) && (
                                <div className="bg-white/95 border border-emerald-200 rounded-xl px-3 py-1.5 shadow-2xs text-right min-w-[130px]">
                                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-700 block leading-none mb-0.5">
                                        Total USD
                                    </span>
                                    <span className="font-black text-slate-900 text-sm tabular-nums leading-tight">
                                        ${resumenRecargosModal.totalUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        <span className="text-[10px] font-bold text-emerald-700 ml-1">USD</span>
                                    </span>
                                </div>
                            )}
                            {resumenRecargosModal.totalBs > 0 && (
                                <div className="bg-white/95 border border-sky-200 rounded-xl px-3 py-1.5 shadow-2xs text-right min-w-[130px]">
                                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-sky-700 block leading-none mb-0.5">
                                        Total Bolívares
                                    </span>
                                    <span className="font-black text-slate-900 text-sm tabular-nums leading-tight">
                                        Bs. {resumenRecargosModal.totalBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </Modal>

            {/* ===================================================================== */}
            {/* MODAL 2: GENERAR PLANCHA DE RETORNO (DEBAJO DEL VIAJE INICIAL)        */}
            {/* ===================================================================== */}
            {modalRetornoAbierto && viajeSeleccionadoRetorno && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[92vh]">
                        {/* Header del Modal */}
                        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between bg-white">
                            <div className="flex items-start space-x-3.5">
                                <div className="w-12 h-12 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-600/30 shrink-0">
                                    {planchaEditando ? (
                                        <Pencil className="w-5 h-5 stroke-[2.5]" />
                                    ) : planchaBaseAdicional ? (
                                        <Plus className="w-6 h-6 stroke-[2.5]" />
                                    ) : (
                                        <CornerDownRight className="w-6 h-6 stroke-[2.5]" />
                                    )}
                                </div>
                                <div>
                                    <span className="text-[10px] font-black tracking-wider text-emerald-700 bg-emerald-100/90 border border-emerald-300 px-2 py-0.5 rounded-md uppercase">
                                        {planchaEditando
                                            ? 'EDICIÓN DE PLANCHA REGISTRADA'
                                            : planchaBaseAdicional
                                                ? 'DOBLE PLANCHA • BITÁCORA EN OBSERVACIONES'
                                                : 'LOGÍSTICA INVERSA & PLANCHAS'}
                                    </span>
                                    <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-snug mt-1">
                                        {planchaEditando
                                            ? `Editar Plancha ${planchaEditando.nroTransporte}`
                                            : planchaBaseAdicional
                                                ? `Plancha Adicional (${planchaBaseAdicional.nroTransporte})`
                                                : 'Generar Plancha de Retorno'}
                                    </h2>
                                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                                        {planchaEditando ? (
                                            <>Modificar datos de la plancha asociada a la unidad de <strong>{viajeSeleccionadoRetorno.conductorNombre}</strong></>
                                        ) : planchaBaseAdicional ? (
                                            <>Registrar segunda plancha en guias_viajes con bitácora en observaciones para <strong>{viajeSeleccionadoRetorno.conductorNombre}</strong></>
                                        ) : (
                                            <>Asociar flete de regreso para la unidad de <strong>{viajeSeleccionadoRetorno.conductorNombre}</strong></>
                                        )}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setModalRetornoAbierto(false);
                                    setPlanchaEditando(null);
                                    setPlanchaBaseAdicional(null);
                                }}
                                className="text-slate-400 hover:text-slate-700 p-1.5 hover:bg-slate-100 rounded-xl transition"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Formulario Plancha de Retorno */}
                        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 bg-slate-50/50">
                            {/* Resumen de recursos que retornan */}
                            <div className="p-3.5 bg-emerald-50 border border-emerald-300/80 rounded-2xl flex items-center justify-between text-xs">
                                <div>
                                    <div className="text-[10px] font-black text-emerald-800 uppercase tracking-wider">
                                        Unidad Mack & Chofer Vinculados
                                    </div>
                                    <div className="font-bold text-slate-900 text-xs mt-0.5">
                                        {viajeSeleccionadoRetorno.vehiculoMotrizNombre} • {viajeSeleccionadoRetorno.conductorNombre}
                                    </div>
                                    {viajeSeleccionadoRetorno.clienteNombre && (
                                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 mt-1">
                                            <Building2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                            <span>Cliente: {viajeSeleccionadoRetorno.clienteNombre}</span>
                                        </div>
                                    )}
                                </div>
                                <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-full">
                                    Misma Tripulación
                                </span>
                            </div>

                            {/* Nº de Transporte de Retorno con opción autogenerar */}
                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold text-slate-700 block">
                                        Nº de Transporte de Retorno <span className="text-orange-500">*</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleAutoGenerarNroTransporteRetorno}
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-100/80 hover:bg-emerald-200/70 border border-emerald-300/90 px-2 py-0.5 rounded-lg transition cursor-pointer"
                                        title="Autogenerar Nº de transporte sugerido"
                                    >
                                        <Sparkles className="w-3 h-3 text-emerald-600" />
                                        <span>Autogenerar Nº</span>
                                    </button>
                                </div>
                                <div className="relative flex items-center">
                                    <input
                                        type="text"
                                        value={nroTransporteRetorno}
                                        onChange={(e) => {
                                            setNroTransporteRetorno(e.target.value);
                                            if (errorRetorno) setErrorRetorno(null);
                                        }}
                                        placeholder="Ingrese el número de transporte o pulse el icono..."
                                        className="w-full bg-white border border-slate-200 focus:border-emerald-600 rounded-xl pl-3.5 pr-10 py-2.5 text-sm font-bold text-slate-900 focus:outline-hidden transition"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAutoGenerarNroTransporteRetorno}
                                        className="absolute right-2 p-1.5 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                                        title="Autogenerar Nº sugerido"
                                    >
                                        <Sparkles className="w-4 h-4 text-emerald-600" />
                                    </button>
                                </div>
                                <span className="text-[11px] text-slate-400">
                                    Número identificador único con el que se registrará el viaje en guias_viajes.
                                </span>
                            </div>

                            {/* Card Ruta de Retorno (Origen -> Destino de la Plancha) */}
                            <div className="bg-linear-to-br from-orange-50/95 via-amber-50/80 to-orange-100/60 border border-orange-200/90 rounded-2xl p-4 space-y-3.5 shadow-2xs">
                                {/* Encabezado de la sección */}
                                <div className="flex items-center justify-between border-b border-orange-200/70 pb-2.5">
                                    <div className="flex items-center gap-2">
                                        <div className="w-7 h-7 rounded-xl bg-orange-500/15 border border-orange-300/80 flex items-center justify-center text-orange-600 shrink-0">
                                            <ArrowRightLeft className="w-3.5 h-3.5 stroke-[2.5]" />
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-black text-orange-950 uppercase tracking-wide leading-none">
                                                Tramo de Retorno
                                            </h3>
                                            <p className="text-[11px] text-orange-800/80 font-medium mt-0.5">
                                                Definición de salida y destino para la plancha de regreso
                                            </p>
                                        </div>
                                    </div>
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-orange-900 bg-orange-200/60 border border-orange-300/90 px-2.5 py-1 rounded-full shrink-0">
                                        <Building2 className="w-3 h-3 text-orange-700" />
                                        <span className="truncate max-w-[150px]">
                                            {viajeSeleccionadoRetorno.clienteNombre || 'Mismo cliente'}
                                        </span>
                                    </span>
                                </div>

                                {/* Punto 1: Origen del Retorno (Fijo = Destino del viaje inicial) */}
                                <div className="bg-white/85 border border-orange-200/80 rounded-xl p-3 space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-extrabold text-orange-950 flex items-center gap-1.5">
                                            <span className="w-4 h-4 rounded-full bg-orange-200 text-orange-800 text-[10px] font-black flex items-center justify-center">
                                                1
                                            </span>
                                            <span>Punto de Salida de Retorno (Origen)</span>
                                        </label>
                                        <span className="text-[10px] font-bold text-orange-700 bg-orange-100/90 px-2 py-0.5 rounded-md">
                                            {planchaBaseAdicional ? 'Fijo • Destino Plancha Original' : 'Fijo • Destino Inicial'}
                                        </span>
                                    </div>
                                    <div className="relative flex items-center">
                                        <MapPin className="w-4 h-4 text-orange-500 absolute left-3 pointer-events-none" />
                                        <input
                                            type="text"
                                            readOnly
                                            value={`[${viajeSeleccionadoRetorno.destinoCodigo}] ${viajeSeleccionadoRetorno.destinoNombre}`}
                                            className="w-full bg-orange-50/60 border border-orange-200/80 rounded-lg pl-9 pr-3.5 py-2 text-xs font-bold text-slate-700 select-none"
                                        />
                                    </div>
                                </div>

                                {/* Punto 2: Punto de Regreso (Filtrado exclusivamente por el mismo cliente del viaje) */}
                                <div className="bg-white border border-orange-300/90 rounded-xl p-3 space-y-2 shadow-2xs">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-extrabold text-orange-950 flex items-center gap-1.5">
                                            <span className="w-4 h-4 rounded-full bg-orange-500 text-white text-[10px] font-black flex items-center justify-center">
                                                2
                                            </span>
                                            <span>
                                                Punto de Regreso (Destino de la Plancha) <span className="text-orange-600">*</span>
                                            </span>
                                        </label>
                                        <span className="text-[10px] font-extrabold text-orange-800 bg-orange-100 border border-orange-200 px-2 py-0.5 rounded-md">
                                            {puntosClienteRetorno.length} disponibles
                                        </span>
                                    </div>
                                    <div className="relative" ref={puntoRegresoDropdownRef}>
                                        <div
                                            onClick={() => {
                                                if (puntosClienteRetorno.length > 0) {
                                                    setShowPuntoRegresoDropdown((prev) => !prev);
                                                }
                                            }}
                                            className={`w-full rounded-lg border px-3 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold transition ${puntosClienteRetorno.length === 0
                                                ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                                                : 'bg-orange-50/30 hover:bg-white border-orange-300 hover:border-orange-500 text-slate-900 cursor-pointer'
                                                }`}
                                            title={puntoRegresoActualObj?.nombreSede || 'Seleccionar punto de regreso'}
                                        >
                                            <div className="flex items-center gap-2 min-w-0 flex-1 pr-1">
                                                <MapPin className={`w-4 h-4 shrink-0 ${puntosClienteRetorno.length === 0 ? 'text-slate-400' : 'text-orange-500'}`} />
                                                <span className="leading-snug break-words text-left">
                                                    {puntosClienteRetorno.length === 0
                                                        ? 'No hay puntos de carga/descarga registrados para este cliente'
                                                        : (puntoRegresoActualObj?.nombreSede || 'Seleccionar punto de regreso')}
                                                </span>
                                            </div>
                                            {puntosClienteRetorno.length > 0 && (
                                                <ChevronDown className={`w-4 h-4 text-orange-500 shrink-0 transition-transform duration-200 ${showPuntoRegresoDropdown ? 'rotate-180' : ''}`} />
                                            )}
                                        </div>

                                        {showPuntoRegresoDropdown && puntosClienteRetorno.length > 0 && (
                                            <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-orange-200 rounded-xl shadow-xl z-50 p-2 text-xs animate-in fade-in zoom-in-95 duration-150">
                                                <div className="relative mb-2">
                                                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                                                    <input
                                                        type="text"
                                                        placeholder="Buscar punto de regreso..."
                                                        value={busquedaPuntoRegreso}
                                                        onChange={(e) => setBusquedaPuntoRegreso(e.target.value)}
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="w-full bg-slate-50 pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-orange-500 outline-hidden transition"
                                                        autoFocus
                                                    />
                                                </div>

                                                <div className="max-h-52 overflow-y-auto space-y-1 pr-0.5">
                                                    {puntosClienteRetornoFiltrados.map((p) => {
                                                        const isSelected = p.idPunto === puntoRegresoSeleccionado;
                                                        return (
                                                            <div
                                                                key={p.idPunto}
                                                                onClick={() => {
                                                                    handleChangePuntoRegreso(p.idPunto);
                                                                    setShowPuntoRegresoDropdown(false);
                                                                    setBusquedaPuntoRegreso('');
                                                                }}
                                                                className={`px-2.5 py-2 rounded-lg cursor-pointer transition flex items-center justify-between gap-2 ${isSelected
                                                                    ? 'bg-orange-50 border border-orange-200/80 text-orange-950 font-bold'
                                                                    : 'hover:bg-slate-50 text-slate-700 font-semibold'
                                                                    }`}
                                                            >
                                                                <div className="flex items-center gap-2 min-w-0 pr-1">
                                                                    <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-orange-600' : 'text-slate-400'}`} />
                                                                    <span className="leading-snug break-words text-left">
                                                                        {p.nombreSede}
                                                                    </span>
                                                                </div>
                                                                {isSelected ? (
                                                                    <CheckCircle2 className="w-4 h-4 text-orange-600 shrink-0" />
                                                                ) : (
                                                                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                                                                        Seleccionar
                                                                    </span>
                                                                )}
                                                            </div>
                                                        );
                                                    })}

                                                    {puntosClienteRetornoFiltrados.length === 0 && (
                                                        <div className="p-3 text-center text-xs text-slate-400 font-medium">
                                                            No se encontraron puntos con "{busquedaPuntoRegreso}"
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-orange-800/80 font-medium">
                                        Puntos de carga y descarga vinculados exclusivamente a este cliente.
                                    </p>
                                    {puntoRegresoSeleccionado && !rutaContrariaActiva && (
                                        <div className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-rose-800 text-xs font-bold">
                                            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                            <div>
                                                <span className="block font-black text-rose-900">
                                                    Ruta no registrada en la tabla rutas
                                                </span>
                                                <span className="font-medium text-[11px] text-rose-700">
                                                    No existe una ruta que conecte estos puntos. Debe crear primero esa ruta en el módulo de Rutas para poder registrar este viaje.
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Monto Flete Retorno (Sujeto a la ruta inversa C -> B registrada en la tabla rutas) */}
                            <div className="space-y-1.5 bg-emerald-50/70 border border-emerald-300 rounded-2xl p-3.5">
                                <div className="flex items-center justify-between gap-2">
                                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                        <Coins className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>Monto Base del Flete de Retorno</span>
                                    </label>
                                    <span className="text-[11px] font-black text-white bg-emerald-600 px-2.5 py-0.5 rounded-lg shadow-2xs truncate max-w-[250px]">
                                        {rutaContrariaActiva
                                            ? `Ruta C→B: $${tarifaReferenciaRuta.toFixed(2)} USD`
                                            : `Referencia: $${tarifaReferenciaRuta.toFixed(2)} USD`}
                                    </span>
                                </div>
                                <div className="relative flex items-center">
                                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-emerald-600 font-black text-sm select-none">
                                        $
                                    </span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={montoRetorno}
                                        onChange={(e) => setMontoRetorno(e.target.value)}
                                        placeholder={tarifaReferenciaRuta.toFixed(2)}
                                        className="w-full bg-white border border-emerald-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 rounded-xl pl-8 pr-28 py-2.5 text-sm font-black text-slate-900 focus:outline-hidden transition shadow-2xs"
                                    />
                                    <div className="absolute right-2 flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-100/80 border border-emerald-300 px-2.5 py-1 rounded-lg">
                                        <span>USD</span>
                                        {montoRetorno !== tarifaReferenciaRuta.toFixed(2) && (
                                            <button
                                                type="button"
                                                onClick={() => setMontoRetorno(tarifaReferenciaRuta.toFixed(2))}
                                                className="ml-1 text-[10px] text-orange-600 hover:text-orange-700 underline font-extrabold cursor-pointer"
                                                title="Restablecer monto según tarifa de la ruta C→B"
                                            >
                                                Restablecer
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5 gap-2">
                                    <span className="truncate">
                                        {rutaContrariaActiva
                                            ? `Tarifa tomada de ruta inversa registrada: ${rutaContrariaActiva.nombreRuta}`
                                            : 'Tarifa calculada según ruta inversa (Destino → Origen) en tabla rutas.'}
                                    </span>
                                    <span className="font-black text-emerald-700 shrink-0">
                                        Tarifa Ruta: ${tarifaReferenciaRuta.toFixed(2)}
                                    </span>
                                </div>
                            </div>

                            {/* Observaciones */}
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-700 block">Observaciones Operativas</label>
                                <textarea
                                    rows={2}
                                    value={observacionRetorno}
                                    onChange={(e) => setObservacionRetorno(e.target.value)}
                                    className="w-full bg-white border border-slate-200 focus:border-emerald-600 rounded-xl p-3 text-xs text-slate-800 focus:outline-hidden resize-none"
                                />
                            </div>

                            {errorRetorno && (
                                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                    <span>{errorRetorno}</span>
                                </div>
                            )}
                        </div>

                        {/* Footer Plancha Retorno */}
                        <div className="p-4 sm:p-5 border-t border-slate-100 bg-white flex items-center justify-end space-x-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setModalRetornoAbierto(false);
                                    setPlanchaEditando(null);
                                    setPlanchaBaseAdicional(null);
                                }}
                                className="px-4 py-2 text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                onClick={handleGenerarPlanchaRetorno}
                                disabled={guardandoRetorno || !rutaContrariaActiva}
                                title={
                                    !rutaContrariaActiva
                                        ? 'Debe crear primero la ruta en la tabla rutas antes de registrar este viaje'
                                        : undefined
                                }
                                className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-md shadow-emerald-600/30 hover:shadow-lg hover:shadow-emerald-600/40 transition transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {planchaEditando ? (
                                    <Save className="w-4 h-4 stroke-[2.5]" />
                                ) : planchaBaseAdicional ? (
                                    <Plus className="w-4 h-4 stroke-[2.5]" />
                                ) : (
                                    <CornerDownRight className="w-4 h-4 stroke-[2.5]" />
                                )}
                                <span>
                                    {guardandoRetorno
                                        ? planchaEditando
                                            ? 'Guardando...'
                                            : 'Generando...'
                                        : planchaEditando
                                            ? 'Guardar Cambios de Plancha'
                                            : planchaBaseAdicional
                                                ? 'Registrar Plancha Adicional'
                                                : 'Generar Viaje de Retorno'}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ===================================================================== */}
            {/* MODAL 3: ASIGNACIÓN DE RECURSOS (MACK, BATEA & CHOFER)                */}
            {/* ===================================================================== */}
            {modalRecursosAbierto && viajeSeleccionadoRecursos && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
                        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between bg-white">
                            <div className="flex items-start space-x-3.5">
                                <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-white shrink-0">
                                    <Truck className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-snug">
                                        Asignación de Recursos de Flota
                                    </h2>
                                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                                        Guía {viajeSeleccionadoRecursos.nroTransporte} • [{viajeSeleccionadoRecursos.origenCodigo} → {viajeSeleccionadoRecursos.destinoCodigo}]
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setModalRecursosAbierto(false)}
                                className="text-slate-400 hover:text-slate-700 p-1.5 hover:bg-slate-100 rounded-xl transition"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-5 sm:p-6 space-y-4 bg-slate-50/50">
                            {/* Chuto / Vehículo Motriz */}
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-700 block">
                                    Vehículo Motriz (Chuto / Mack)
                                </label>
                                <select
                                    value={selVehiculoMotriz}
                                    onChange={(e) => setSelVehiculoMotriz(e.target.value)}
                                    className="w-full bg-white border border-slate-200 focus:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-hidden"
                                >
                                    <option value="">Seleccione Chuto...</option>
                                    {chutosDisponibles.map((v) => (
                                        <option key={v.idVehiculo} value={v.idVehiculo}>
                                            {v.marca} {v.modelo} (#{v.placa}) – {v.nombreClasificacion}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Batea / Acoplado */}
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-700 block">
                                    Acoplado (Batea / Cortinero / Cava)
                                </label>
                                <select
                                    value={selAcoplado}
                                    onChange={(e) => setSelAcoplado(e.target.value)}
                                    className="w-full bg-white border border-slate-200 focus:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-hidden"
                                >
                                    <option value="">Seleccione Batea/Acoplado...</option>
                                    {bateasDisponibles.map((v) => (
                                        <option key={v.idVehiculo} value={v.idVehiculo}>
                                            {v.marca} {v.modelo} (#{v.placa}) – {v.nombreClasificacion}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Conductor Asignado */}
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-700 block">
                                    Conductor Asignado
                                </label>
                                <select
                                    value={selConductor}
                                    onChange={(e) => setSelConductor(e.target.value)}
                                    className="w-full bg-white border border-slate-200 focus:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-hidden"
                                >
                                    <option value="">Seleccione Conductor...</option>
                                    {conductores.map((c) => (
                                        <option key={c.idConductor} value={c.idConductor}>
                                            {c.nombres} {c.apellidos} ({c.estado})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="p-4 sm:p-5 border-t border-slate-100 bg-white flex items-center justify-end space-x-3">
                            <button
                                type="button"
                                onClick={() => setModalRecursosAbierto(false)}
                                className="px-4 py-2 text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handleGuardarRecursos}
                                disabled={guardandoRecursos}
                                className="bg-slate-900 hover:bg-black text-white font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-md transition transform hover:scale-[1.02] cursor-pointer disabled:opacity-50"
                            >
                                {guardandoRecursos ? 'Guardando...' : 'Guardar Recursos'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ===================================================================== */}
            {/* MODAL 4: ANTICIPO TRANSFERIDO AL CONDUCTOR (GUIAS_VIAJES)             */}
            {/* ===================================================================== */}
            <Modal
                isOpen={modalAnticipoAbierto && !!viajeSeleccionadoAnticipo}
                onClose={() => setModalAnticipoAbierto(false)}
                title={
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-teal-100 flex items-center justify-center text-teal-700 shrink-0">
                            <Banknote className="w-5 h-5" />
                        </div>
                        <div>
                            <span className="text-sm font-bold text-slate-900 block">
                                Anticipo de Viaje — Guía {viajeSeleccionadoAnticipo?.nroTransporte}
                            </span>
                            <span className="text-[11px] text-slate-500 font-normal block">
                                Registre el monto del anticipo transferido para realizar el viaje
                            </span>
                        </div>
                    </div>
                }
                size="md"
                footer={
                    <div className="flex items-center justify-end gap-2 w-full">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setModalAnticipoAbierto(false)}
                            disabled={guardandoAnticipo}
                        >
                            Cancelar
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleGuardarAnticipo}
                            disabled={guardandoAnticipo}
                            iconLeft={
                                guardandoAnticipo ? (
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <Save className="w-3.5 h-3.5" />
                                )
                            }
                        >
                            {guardandoAnticipo ? 'Guardando...' : 'Guardar'}
                        </Button>
                    </div>
                }
            >
                {viajeSeleccionadoAnticipo && (() => {
                    const cedulaChofer = viajeSeleccionadoAnticipo.conductorCedula || '—';
                    const telefonoChofer = viajeSeleccionadoAnticipo.conductorTelefono || '—';
                    const bancoChofer = viajeSeleccionadoAnticipo.conductorBanco || '—';
                    const cuentaChofer = viajeSeleccionadoAnticipo.conductorNroCuenta || '—';
                    const pagoMovilChofer = viajeSeleccionadoAnticipo.conductorPagoMovil || '—';

                    return (
                        <div className="space-y-4">
                            {/* Parte Superior: Datos Bancarios del Conductor (tabla conductores en BD) */}
                            <div className="p-4 bg-gradient-to-br from-teal-50/90 via-emerald-50/50 to-slate-50 border border-teal-200/80 rounded-2xl space-y-3 shadow-2xs">
                                <div className="flex items-center justify-between border-b border-teal-200/70 pb-2.5">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-full bg-teal-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                                            {viajeSeleccionadoAnticipo.conductorIniciales}
                                        </div>
                                        <div>
                                            <span className="text-[10px] font-black text-teal-800 uppercase tracking-wider block">
                                                Datos Bancarios del Conductor
                                            </span>
                                            <span className="font-extrabold text-slate-900 text-xs sm:text-sm block">
                                                {viajeSeleccionadoAnticipo.conductorNombre}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-900 bg-white/90 border border-teal-200 px-2.5 py-1 rounded-lg">
                                        <span>C.I: {cedulaChofer}</span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleCopiarDatoBancario(
                                                    cedulaChofer,
                                                    'cedula',
                                                    'Cédula'
                                                )
                                            }
                                            className={`inline-flex items-center justify-center p-0.5 rounded transition shrink-0 cursor-pointer ${campoCopiado === 'cedula'
                                                ? 'text-emerald-600'
                                                : 'text-slate-400 hover:text-slate-600'
                                                }`}
                                            title="Copiar Cédula"
                                        >
                                            {campoCopiado === 'cedula' ? (
                                                <Check className="w-3.5 h-3.5" />
                                            ) : (
                                                <Copy className="w-3.5 h-3.5" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                    <div className="bg-white/90 border border-teal-200/70 rounded-xl p-2.5">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                            Banco
                                        </span>
                                        <span className="font-extrabold text-slate-800 text-xs block mt-0.5 truncate" title={bancoChofer}>
                                            {bancoChofer}
                                        </span>
                                    </div>

                                    <div className="bg-white/90 border border-teal-200/70 rounded-xl p-2.5">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                            Pago Móvil / Teléfono
                                        </span>
                                        <div className="inline-flex items-center gap-1.5 mt-0.5 max-w-full">
                                            <span className="font-extrabold text-slate-800 text-xs truncate">
                                                {pagoMovilChofer !== '—' ? pagoMovilChofer : telefonoChofer}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleCopiarDatoBancario(
                                                        pagoMovilChofer !== '—' ? pagoMovilChofer : telefonoChofer,
                                                        'pagoMovil',
                                                        'Pago Móvil'
                                                    )
                                                }
                                                className={`inline-flex items-center justify-center p-0.5 rounded transition shrink-0 cursor-pointer ${campoCopiado === 'pagoMovil'
                                                    ? 'text-emerald-600'
                                                    : 'text-slate-400 hover:text-slate-600'
                                                    }`}
                                                title="Copiar Pago Móvil"
                                            >
                                                {campoCopiado === 'pagoMovil' ? (
                                                    <Check className="w-3.5 h-3.5" />
                                                ) : (
                                                    <Copy className="w-3.5 h-3.5" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="sm:col-span-2 bg-white/90 border border-teal-200/70 rounded-xl p-2.5">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                            Número de Cuenta Bancaria
                                        </span>
                                        <div className="inline-flex items-center gap-1.5 mt-0.5 max-w-full">
                                            <span className="font-mono font-black text-slate-900 text-xs sm:text-sm tracking-wide break-all">
                                                {cuentaChofer}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleCopiarDatoBancario(
                                                        cuentaChofer,
                                                        'cuenta',
                                                        'Cuenta Bancaria'
                                                    )
                                                }
                                                className={`inline-flex items-center justify-center p-0.5 rounded transition shrink-0 cursor-pointer ${campoCopiado === 'cuenta'
                                                    ? 'text-emerald-600'
                                                    : 'text-slate-400 hover:text-slate-600'
                                                    }`}
                                                title="Copiar Cuenta Bancaria"
                                            >
                                                {campoCopiado === 'cuenta' ? (
                                                    <Check className="w-3.5 h-3.5" />
                                                ) : (
                                                    <Copy className="w-3.5 h-3.5" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="text-[11px] text-slate-500 font-medium pt-0.5 flex items-center justify-between">
                                    <span className="truncate">
                                        Ruta: [{viajeSeleccionadoAnticipo.origenCodigo}] {viajeSeleccionadoAnticipo.origenNombre} → [{viajeSeleccionadoAnticipo.destinoCodigo}] {viajeSeleccionadoAnticipo.destinoNombre}
                                    </span>
                                    <span className="font-bold text-slate-700 shrink-0 ml-2">
                                        {viajeSeleccionadoAnticipo.vehiculoMotrizNombre}
                                    </span>
                                </div>
                            </div>

                            {/* Monto del Anticipo + Tipo de Moneda al lado (Bs predeterminado o USD) */}
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="input-monto-anticipo"
                                    className="text-xs font-bold text-slate-700 block"
                                >
                                    Monto del Anticipo Transferido <span className="text-orange-500">*</span>
                                </label>
                                <div className="flex items-stretch gap-2">
                                    <div className="relative flex-1 flex items-center">
                                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 font-extrabold text-xs select-none">
                                            {monedaAnticipoInput === 'Bs' ? 'Bs.' : '$'}
                                        </span>
                                        <input
                                            id="input-monto-anticipo"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={montoAnticipoInput}
                                            onChange={(e) => setMontoAnticipoInput(e.target.value)}
                                            placeholder="0.00"
                                            autoFocus
                                            className="w-full bg-white border border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 rounded-xl pl-10 pr-3.5 py-2.5 text-sm font-black text-slate-900 focus:outline-hidden transition"
                                        />
                                    </div>

                                    {/* Selector de Moneda al lado (Bs predeterminado / USD) */}
                                    <select
                                        value={monedaAnticipoInput}
                                        onChange={(e) => setMonedaAnticipoInput(e.target.value as 'Bs' | 'USD')}
                                        aria-label="Tipo de moneda del anticipo"
                                        className="w-28 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-extrabold text-slate-800 focus:outline-hidden transition cursor-pointer shrink-0"
                                    >
                                        <option value="Bs">Bs</option>
                                        <option value="USD">USD</option>
                                    </select>
                                </div>
                            </div>

                            {/* Sección Opcional: Monto adicional para Gasoil */}
                            {(() => {
                                const baseVal = Math.max(0, parseFloat(montoAnticipoInput) || 0);
                                const gasoilVal = incluirGasoil ? Math.max(0, parseFloat(montoGasoilInput) || 0) : 0;
                                const totalTransferir = baseVal + gasoilVal;
                                const simbolo = monedaAnticipoInput === 'Bs' ? 'Bs.' : '$';

                                if (!incluirGasoil) {
                                    return (
                                        <button
                                            type="button"
                                            onClick={() => setIncluirGasoil(true)}
                                            className="w-full group flex items-center justify-between gap-3 p-3 rounded-2xl border border-dashed border-amber-300/90 bg-gradient-to-r from-amber-50/70 via-orange-50/40 to-white hover:border-amber-400 hover:from-amber-50 hover:to-orange-50/60 transition-all text-left cursor-pointer"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-200/80 text-amber-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                                    <Fuel className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <span className="text-xs font-extrabold text-slate-800 block">
                                                        ¿Incluir monto para Gasoil?
                                                    </span>
                                                    <span className="text-[11px] text-slate-500 block truncate">
                                                        Opcional • Adiciona combustible al total a transferir
                                                    </span>
                                                </div>
                                            </div>
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-amber-300 text-amber-800 text-[11px] font-bold shadow-2xs group-hover:bg-amber-500 group-hover:text-white group-hover:border-amber-500 transition-colors shrink-0">
                                                <Plus className="w-3.5 h-3.5" />
                                                Agregar
                                            </span>
                                        </button>
                                    );
                                }

                                return (
                                    <div className="p-3.5 rounded-2xl border border-amber-300/90 bg-gradient-to-br from-amber-50/80 via-orange-50/35 to-white shadow-xs space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <div className="w-7 h-7 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-2xs shrink-0">
                                                    <Fuel className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-1.5">
                                                        <label
                                                            htmlFor="input-monto-gasoil"
                                                            className="text-xs font-extrabold text-slate-900"
                                                        >
                                                            Monto para Gasoil
                                                        </label>
                                                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200">
                                                            Adicional
                                                        </span>
                                                    </div>
                                                    <span className="text-[10px] text-slate-500 block">
                                                        Se suma al anticipo en la misma moneda ({monedaAnticipoInput})
                                                    </span>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIncluirGasoil(false);
                                                    setMontoGasoilInput('');
                                                }}
                                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition cursor-pointer"
                                                title="Quitar monto de gasoil"
                                            >
                                                <X className="w-3 h-3" />
                                                Quitar
                                            </button>
                                        </div>

                                        <div className="relative flex items-center">
                                            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-amber-700 font-extrabold text-xs select-none">
                                                {simbolo}
                                            </span>
                                            <input
                                                id="input-monto-gasoil"
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={montoGasoilInput}
                                                onChange={(e) => setMontoGasoilInput(e.target.value)}
                                                placeholder="0.00"
                                                autoFocus
                                                className="w-full bg-white border border-amber-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl pl-10 pr-14 py-2 text-sm font-black text-slate-900 focus:outline-hidden transition tabular-nums"
                                            />
                                            <span className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[11px] font-bold text-amber-700 font-mono select-none">
                                                {monedaAnticipoInput}
                                            </span>
                                        </div>

                                        {/* Desglose y Total a Transferir */}
                                        <div className="pt-2.5 border-t border-amber-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                                            <div className="flex items-center gap-2 text-[11px] text-slate-600 font-medium tabular-nums">
                                                <span>
                                                    Anticipo: <strong className="text-slate-800">{simbolo} {baseVal.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                                                </span>
                                                <span className="text-amber-500 font-bold">+</span>
                                                <span>
                                                    Gasoil: <strong className="text-amber-800">{simbolo} {gasoilVal.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                                                </span>
                                            </div>
                                            <div className="inline-flex items-center gap-1.5 bg-teal-700 text-white px-2.5 py-1 rounded-xl shadow-2xs">
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-100">
                                                    Total:
                                                </span>
                                                <span className="text-xs font-black tabular-nums">
                                                    {simbolo} {totalTransferir.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {monedaAnticipoInput}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>
                    );
                })()}
            </Modal>

            {/* ===================================================================== */}
            {/* MODAL 5: ASIGNAR FACTURA Y MARCAR VIAJE COMO FACTURADO                */}
            {/* ===================================================================== */}
            <Modal
                isOpen={modalFacturaAbierto && !!viajeSeleccionadoFactura}
                onClose={() => setModalFacturaAbierto(false)}
                title={
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-700 shrink-0">
                            <Receipt className="w-5 h-5" />
                        </div>
                        <div>
                            <span className="text-sm font-bold text-slate-900 block">
                                Facturar Viaje — Guía {viajeSeleccionadoFactura?.nroTransporte}
                            </span>
                            <span className="text-[11px] text-slate-500 font-normal block">
                                Ingrese el número de factura y la fecha de facturación para marcar el viaje como Facturado
                            </span>
                        </div>
                    </div>
                }
                size="md"
                footer={
                    <div className="flex items-center justify-between gap-2 w-full">
                        <div>
                            {viajeSeleccionadoFactura &&
                                (viajeSeleccionadoFactura.estadoFacturacion === 'Facturado' ||
                                    viajeSeleccionadoFactura.estadoFacturacion === 'Cobrado') && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleRevertirFactura}
                                        disabled={guardandoFactura}
                                        className="text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300"
                                    >
                                        Quitar Facturado
                                    </Button>
                                )}
                        </div>
                        <div className="flex items-center justify-end gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setModalFacturaAbierto(false)}
                                disabled={guardandoFactura}
                            >
                                Cancelar
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleGuardarFactura}
                                disabled={guardandoFactura || !fechaFacturacionInput || !nroFacturaInput.trim()}
                                iconLeft={
                                    guardandoFactura ? (
                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                    )
                                }
                            >
                                {guardandoFactura
                                    ? 'Guardando...'
                                    : viajeSeleccionadoFactura?.estadoFacturacion === 'Facturado' ||
                                        viajeSeleccionadoFactura?.estadoFacturacion === 'Cobrado'
                                        ? 'Actualizar Factura'
                                        : 'Marcar como Facturado'}
                            </Button>
                        </div>
                    </div>
                }
            >
                {viajeSeleccionadoFactura && (() => {
                    const yaFacturado =
                        viajeSeleccionadoFactura.estadoFacturacion === 'Facturado' ||
                        viajeSeleccionadoFactura.estadoFacturacion === 'Cobrado';

                    return (
                        <div className="space-y-4">
                            {/* Resumen del Viaje */}
                            <div className="p-4 bg-gradient-to-br from-indigo-50/90 via-slate-50 to-white border border-indigo-200/80 rounded-2xl space-y-2.5 shadow-2xs">
                                <div className="flex items-center justify-between gap-2 border-b border-indigo-200/60 pb-2.5">
                                    <div>
                                        <span className="text-[10px] font-black text-indigo-700 uppercase tracking-wider block">
                                            Guía de Transporte
                                        </span>
                                        <span className="font-black text-slate-900 text-sm block">
                                            {viajeSeleccionadoFactura.nroTransporte}
                                        </span>
                                    </div>
                                    <span
                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${yaFacturado
                                            ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
                                            : 'bg-amber-50 text-amber-800 border-amber-200'
                                            }`}
                                    >
                                        {yaFacturado ? (
                                            <>
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                {viajeSeleccionadoFactura.estadoFacturacion === 'Cobrado' ? 'Cobrado' : 'Facturado'}
                                            </>
                                        ) : (
                                            <>
                                                <AlertCircle className="w-3.5 h-3.5" />
                                                Sin Facturar
                                            </>
                                        )}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                    <div className="bg-white/90 border border-slate-200/70 rounded-xl p-2.5">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                            Cliente
                                        </span>
                                        <span className="font-bold text-slate-800 text-xs block mt-0.5 truncate capitalize">
                                            {(viajeSeleccionadoFactura.clienteNombre || '—').toLowerCase()}
                                        </span>
                                    </div>
                                    <div className="bg-white/90 border border-slate-200/70 rounded-xl p-2.5">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                            Flete Base / Fecha Viaje
                                        </span>
                                        <span className="font-extrabold text-slate-900 text-xs block mt-0.5">
                                            ${viajeSeleccionadoFactura.fleteBase.toFixed(2)} • {viajeSeleccionadoFactura.fecha}
                                        </span>
                                    </div>
                                </div>

                                <div className="text-[11px] text-slate-600 font-medium pt-0.5 flex items-center justify-between gap-2">
                                    <span className="truncate">
                                        Ruta: [{viajeSeleccionadoFactura.origenCodigo}] {viajeSeleccionadoFactura.origenNombre} → [{viajeSeleccionadoFactura.destinoCodigo}] {viajeSeleccionadoFactura.destinoNombre}
                                    </span>
                                </div>
                            </div>

                            {/* Número de Factura y Fecha de Facturación */}
                            <div className="space-y-2">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {/* Número de Factura */}
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between gap-1">
                                            <label
                                                htmlFor="input-nro-factura"
                                                className="text-xs font-bold text-slate-700 block whitespace-nowrap"
                                            >
                                                Nº de Factura <span className="text-orange-500">*</span>
                                            </label>
                                            <span className="text-[10px] font-semibold text-slate-400">
                                                {nroFacturaInput.trim().length}/40
                                            </span>
                                        </div>
                                        <div className="relative flex items-center">
                                            <Hash className="w-4 h-4 text-indigo-500 absolute left-3 pointer-events-none" />
                                            <input
                                                id="input-nro-factura"
                                                type="text"
                                                value={nroFacturaInput}
                                                onChange={(e) => setNroFacturaInput(e.target.value)}
                                                maxLength={40}
                                                placeholder="Ej: 00012345"
                                                autoFocus
                                                className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 rounded-xl pl-9 pr-3 py-2.5 text-sm font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-hidden transition"
                                            />
                                        </div>
                                    </div>

                                    {/* Selector de Fecha de Facturación */}
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between gap-1">
                                            <label
                                                htmlFor="input-fecha-facturacion"
                                                className="text-xs font-bold text-slate-700 block whitespace-nowrap"
                                            >
                                                Fecha Facturación <span className="text-orange-500">*</span>
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => setFechaFacturacionInput(obtenerFechasPorPreset('hoy').inicio)}
                                                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer whitespace-nowrap"
                                            >
                                                Hoy
                                            </button>
                                        </div>
                                        <div className="relative flex items-center">
                                            <Calendar className="w-4 h-4 text-indigo-500 absolute left-3 pointer-events-none" />
                                            <input
                                                id="input-fecha-facturacion"
                                                type="date"
                                                value={fechaFacturacionInput}
                                                onChange={(e) => setFechaFacturacionInput(e.target.value)}
                                                className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 rounded-xl pl-9 pr-3 py-2.5 text-sm font-bold text-slate-900 focus:outline-hidden transition"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <p className="text-[11px] text-slate-500">
                                    Al confirmar, se guardará el número de factura y la fecha en{' '}
                                    <strong className="text-slate-700">guias_viajes</strong>, marcando el viaje como{' '}
                                    <strong className="text-indigo-700">Facturado</strong>.
                                </p>
                            </div>
                        </div>
                    );
                })()}
            </Modal>

            {/* ===================================================================== */}
            {/* MODAL 6: CONFIRMAR ELIMINACIÓN DE PLANCHA DE RETORNO                  */}
            {/* ===================================================================== */}
            <Modal
                isOpen={modalEliminarPlanchaAbierto && !!planchaAEliminar}
                onClose={() => {
                    if (!eliminandoPlancha) {
                        setModalEliminarPlanchaAbierto(false);
                    }
                }}
                title={
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                            <Trash2 className="w-5 h-5" />
                        </div>
                        <div>
                            <span className="text-sm font-bold text-slate-900 block">
                                Eliminar Plancha — Guía {planchaAEliminar?.nroTransporte}
                            </span>
                            <span className="text-[11px] text-slate-500 font-normal block">
                                Esta acción eliminará la plancha de retorno de forma permanente
                            </span>
                        </div>
                    </div>
                }
                size="sm"
                footer={
                    <div className="flex items-center justify-end gap-2 w-full">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setModalEliminarPlanchaAbierto(false)}
                            disabled={eliminandoPlancha}
                        >
                            Cancelar
                        </Button>
                        <Button
                            variant="danger"
                            size="sm"
                            onClick={handleConfirmarEliminarPlancha}
                            disabled={eliminandoPlancha}
                            iconLeft={
                                eliminandoPlancha ? (
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <Trash2 className="w-3.5 h-3.5" />
                                )
                            }
                        >
                            {eliminandoPlancha ? 'Eliminando...' : 'Eliminar Plancha'}
                        </Button>
                    </div>
                }
            >
                {planchaAEliminar && (
                    <div className="space-y-3.5">
                        <div className="p-3.5 bg-rose-50/70 border border-rose-200/80 rounded-2xl space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <span className="text-[10px] font-black text-rose-700 uppercase tracking-wider block">
                                        Guía de Plancha
                                    </span>
                                    <span className="font-black text-slate-900 text-sm block">
                                        {planchaAEliminar.nroTransporte}
                                    </span>
                                </div>
                                <span className="font-extrabold text-slate-800 text-xs bg-white px-2.5 py-1 rounded-lg border border-rose-200/70">
                                    ${planchaAEliminar.fleteBase.toFixed(2)} • {planchaAEliminar.fecha}
                                </span>
                            </div>
                            <div className="text-[11px] text-slate-600 font-medium border-t border-rose-200/60 pt-2">
                                Ruta: [{planchaAEliminar.origenCodigo}] {planchaAEliminar.origenNombre} → [{planchaAEliminar.destinoCodigo}] {planchaAEliminar.destinoNombre}
                            </div>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed">
                            ¿Seguro que desea eliminar esta plancha? El registro será eliminado de{' '}
                            <strong className="text-slate-800">guias_viajes</strong> y no se podrá deshacer.
                        </p>
                    </div>
                )}
            </Modal>
        </div>
    );
}