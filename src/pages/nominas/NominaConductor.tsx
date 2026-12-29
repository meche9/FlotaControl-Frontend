import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import {
    Calendar,
    ChevronRight,
    FileSpreadsheet,
    Printer,
    Send,
    Truck,
    Phone,
    IdCard,
    CheckCircle2,
    ListFilter,
    ArrowUpDown,
    Receipt,
    Wallet,
    Calculator,
    PlusCircle,
    MinusCircle,
    MessageSquare,
    Ship,
    Loader2,
    Copy,
    Check,
} from 'lucide-react';
import {
    programacionService,
    type GuiaProgramada,
} from '../../services/programacionService';
import {
    nominasProcesosService,
    type NominaProceso,
    type NominaDeduccionItem,
} from '../../services/nominasProcesosService';
import {
    rutasService,
    type RecargoGeneral,
} from '../../services/rutasService';
import {
    clientesService,
    type Cliente,
} from '../../services/clientesService';
import { conductoresService } from '../../services/conductoresService';

export interface RegistroLiquidacionViaje {
    id: string;
    idOrdenPadre?: string | null;
    observacionesRaw?: string | null;
    fecha: string;
    fechaProgramadaCargaRaw?: string;
    fechaEntregaEstimadaRaw?: string | null;
    fechaEntregaRealRaw?: string | null;
    prioridad?: string | null;
    tipo: 'VIAJE' | 'PLANCHA';
    esEspecial?: boolean;
    nroTransporte: string;
    origenDestino: string;
    distanciaKm?: number | null;
    clienteNombre?: string;
    porcentajeTab?: number;
    porcentaje241?: number;
    montoFleteCliente?: number;
    monedaFleteCliente?: string;
    tasaCalculoFlete?: number;
    estaFacturado?: boolean;
    fechaFacturacion?: string | null;
    tieneIconoBarco?: boolean;
    viaticos: number;
    caletas: number;
    peajes: number;
    gExtras: number;
    detalleRecargos?: {
        viaticos: string[];
        caletas: string[];
        peajes: string[];
        gExtras: string[];
    };
    anticipo: number;
    tabuladorBase: number;
    art241Lottt: number;
    totalFlete: number;
}

export interface ConductorNominaState {
    idConductor?: string;
    nombre: string;
    cedula: string;
    telefono?: string;
    chutoMarcaModelo?: string;
    chutoPlaca?: string;
    foto?: string | null;
    estatus?: string;
    proceso?: NominaProceso | null;
    tasaBcv?: number;
}

const TASA_BCV_DEFECTO = 36.42;
const ID_DEDUCCION_EXCLUIDA_CEDULA_E = '50e3186a-ee61-11f1-9590-5a40ff6b54b2';

function esCedulaIniciaConE(cedula?: string | null): boolean {
    return String(cedula || '')
        .trim()
        .toUpperCase()
        .startsWith('E');
}

const REGISTROS_DEMO_ROBERTO: RegistroLiquidacionViaje[] = [
    {
        id: 'reg-1',
        fecha: '02/11/2026',
        tipo: 'VIAJE',
        nroTransporte: '703826329',
        origenDestino: 'ALIM.VALENCIA',
        montoFleteCliente: 1945.0,
        monedaFleteCliente: 'USD',
        viaticos: 8000,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 0,
        tabuladorBase: 4954,
        art241Lottt: 3185,
        totalFlete: 8139,
    },
    {
        id: 'reg-2',
        idOrdenPadre: 'reg-1',
        fecha: '02/11/2026',
        tipo: 'PLANCHA',
        nroTransporte: '30131548',
        origenDestino: 'VALENCIA.CDA',
        montoFleteCliente: 3480.0,
        monedaFleteCliente: 'USD',
        viaticos: 0,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 0,
        tabuladorBase: 8865,
        art241Lottt: 5699,
        totalFlete: 14564,
    },
    {
        id: 'reg-3',
        fecha: '02/11/2026',
        tipo: 'VIAJE',
        nroTransporte: '703826635',
        origenDestino: 'CDA.YAGUARA',
        montoFleteCliente: 4455.0,
        monedaFleteCliente: 'USD',
        viaticos: 12000,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 12000,
        tabuladorBase: 11349,
        art241Lottt: 7296,
        totalFlete: 18645,
    },
    {
        id: 'reg-4',
        idOrdenPadre: 'reg-3',
        fecha: '02/11/2026',
        tipo: 'PLANCHA',
        nroTransporte: '30131951',
        origenDestino: 'YAGUARA.TURM',
        montoFleteCliente: 3974.0,
        monedaFleteCliente: 'USD',
        viaticos: 0,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 0,
        tabuladorBase: 10123,
        art241Lottt: 6508,
        totalFlete: 16631,
    },
    {
        id: 'reg-5',
        fecha: '03/11/2026',
        tipo: 'VIAJE',
        nroTransporte: '703826912',
        origenDestino: 'TURM.CDA',
        montoFleteCliente: 2784.0,
        monedaFleteCliente: 'USD',
        viaticos: 8000,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 8000,
        tabuladorBase: 7091,
        art241Lottt: 4558,
        totalFlete: 11649,
    },
    {
        id: 'reg-6',
        fecha: '03/11/2026',
        tipo: 'VIAJE',
        nroTransporte: '703826647',
        origenDestino: 'CDA.YAGUARA',
        montoFleteCliente: 4496.0,
        monedaFleteCliente: 'USD',
        viaticos: 12000,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 12000,
        tabuladorBase: 11453,
        art241Lottt: 7363,
        totalFlete: 18816,
    },
    {
        id: 'reg-7',
        idOrdenPadre: 'reg-6',
        fecha: '03/11/2026',
        tipo: 'PLANCHA',
        nroTransporte: '30132522',
        origenDestino: 'YAGUARA.LIMP',
        montoFleteCliente: 4436.0,
        monedaFleteCliente: 'USD',
        viaticos: 0,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 0,
        tabuladorBase: 11301,
        art241Lottt: 7265,
        totalFlete: 18566,
    },
    {
        id: 'reg-8',
        fecha: '04/11/2026',
        tipo: 'VIAJE',
        esEspecial: true,
        nroTransporte: '703826357',
        origenDestino: 'LIMP.PORLAMAR',
        montoFleteCliente: 27400.0,
        monedaFleteCliente: 'USD',
        tieneIconoBarco: true,
        viaticos: 182000,
        caletas: 0,
        peajes: 0,
        gExtras: 123159,
        anticipo: 58841.04,
        tabuladorBase: 69810.78,
        art241Lottt: 44877.43,
        totalFlete: 114688.21,
    },
    {
        id: 'reg-9',
        idOrdenPadre: 'reg-8',
        fecha: '04/11/2026',
        tipo: 'PLANCHA',
        nroTransporte: '30133773',
        origenDestino: 'PORLAMAR.LIMP',
        montoFleteCliente: 0,
        monedaFleteCliente: 'USD',
        viaticos: 0,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 0,
        tabuladorBase: 0,
        art241Lottt: 0,
        totalFlete: 0,
    },
    {
        id: 'reg-10',
        fecha: '09/11/2026',
        tipo: 'VIAJE',
        nroTransporte: '703829494',
        origenDestino: 'LIMP.YAGUARA',
        montoFleteCliente: 4436.0,
        monedaFleteCliente: 'USD',
        viaticos: 12000,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 12000,
        tabuladorBase: 11301,
        art241Lottt: 7265,
        totalFlete: 18566,
    },
    {
        id: 'reg-11',
        idOrdenPadre: 'reg-10',
        fecha: '09/11/2026',
        tipo: 'PLANCHA',
        nroTransporte: '30134839',
        origenDestino: 'YAGUARA.LIMP',
        montoFleteCliente: 0,
        monedaFleteCliente: 'USD',
        viaticos: 0,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 0,
        tabuladorBase: 0,
        art241Lottt: 0,
        totalFlete: 0,
    },
    {
        id: 'reg-12',
        fecha: '10/11/2026',
        tipo: 'VIAJE',
        nroTransporte: '9321114475',
        origenDestino: 'TURM.CTE VAL',
        montoFleteCliente: 0,
        monedaFleteCliente: 'USD',
        viaticos: 12000,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 12000,
        tabuladorBase: 0,
        art241Lottt: 0,
        totalFlete: 0,
    },
    {
        id: 'reg-13',
        fecha: '11/11/2026',
        tipo: 'VIAJE',
        nroTransporte: '9321114492',
        origenDestino: 'TURM.CTE CARACAS',
        montoFleteCliente: 0,
        monedaFleteCliente: 'USD',
        viaticos: 12000,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 12000,
        tabuladorBase: 0,
        art241Lottt: 0,
        totalFlete: 0,
    },
    {
        id: 'reg-14',
        fecha: '12/11/2026',
        tipo: 'VIAJE',
        nroTransporte: '9983728296',
        origenDestino: 'CDA.CHIVACOA MP',
        montoFleteCliente: 0,
        monedaFleteCliente: 'USD',
        viaticos: 12000,
        caletas: 0,
        peajes: 0,
        gExtras: 0,
        anticipo: 12000,
        tabuladorBase: 0,
        art241Lottt: 0,
        totalFlete: 0,
    },
];

const MESES_CORTOS = [
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic',
];

function formatearNumeroVe(valor: number, decimales = 2): string {
    return valor.toLocaleString('es-VE', {
        minimumFractionDigits: decimales,
        maximumFractionDigits: decimales,
    });
}

function normalizarTasaCuatroDecimales(tasa: number): number {
    if (!Number.isFinite(tasa) || tasa <= 0) return 0;
    return Number(tasa.toFixed(4));
}

function redondearDecimales(valor: number, decimales: number): number {
    if (!Number.isFinite(valor) || valor === 0) return 0;
    const factor = 10 ** decimales;
    const escalado = Number((Math.abs(valor) * factor).toFixed(6));
    const redondeado = (Math.sign(valor) * Math.round(escalado)) / factor;
    return redondeado === 0 ? 0 : redondeado;
}

function redondearEntero(valor: number): number {
    return redondearDecimales(valor, 0);
}

function formatearFechaIsoADdMmYyyy(iso: string): string {
    if (!iso) return '02/11/2026';
    const clean = iso.slice(0, 10);
    const partes = clean.split('-');
    if (partes.length === 3) {
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return iso;
}

function formatearRangoPeriodo(fechaInicio?: string, fechaFin?: string): string {
    if (!fechaInicio || !fechaFin) return '01 - 15 Nov 2026';
    const ini = fechaInicio.slice(0, 10).split('-').map(Number);
    const fin = fechaFin.slice(0, 10).split('-').map(Number);
    if (ini.length < 3 || fin.length < 3) return '01 - 15 Nov 2026';
    const diaIni = String(ini[2] || 1).padStart(2, '0');
    const diaFin = String(fin[2] || 15).padStart(2, '0');
    const mes = MESES_CORTOS[(fin[1] || 11) - 1] || 'Nov';
    const anio = fin[0] || 2026;
    return `${diaIni} - ${diaFin} ${mes} ${anio}`;
}

const MS_POR_DIA = 24 * 60 * 60 * 1000;
const MAX_DIAS_TRAMO_VIAJE = 90;
const KM_MINIMO_VIAJE_LARGO_DOMINGO = 400;

function parseFechaDiaUtc(valor?: string | null): number {
    if (!valor) return 0;
    const clean = String(valor).trim();
    if (!clean) return 0;

    // Formato ISO YYYY-MM-DD (con o sin hora)
    const matchIso = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (matchIso) {
        const anio = Number(matchIso[1]);
        const mes = Number(matchIso[2]);
        const dia = Number(matchIso[3]);
        if (anio > 0 && mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31) {
            return Date.UTC(anio, mes - 1, dia);
        }
    }

    // Formato DD/MM/YYYY (con o sin hora)
    const matchLatam = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (matchLatam) {
        const dia = Number(matchLatam[1]);
        const mes = Number(matchLatam[2]);
        let anio = Number(matchLatam[3]);
        if (anio < 100) anio += 2000;
        if (anio > 0 && mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31) {
            return Date.UTC(anio, mes - 1, dia);
        }
    }

    const parsed = Date.parse(clean);
    if (!Number.isNaN(parsed)) {
        const d = new Date(parsed);
        return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    }
    return 0;
}

function calcularDiasPeriodo(
    fechaInicio?: string | null,
    fechaFin?: string | null,
): {
    diasHabiles: number;
    diasDescanso: number;
    inicioUtc: number;
    finUtc: number;
    fechasDescansoUtc: Set<number>;
} | null {
    if (!fechaInicio || !fechaFin) return null;
    const ini = fechaInicio.slice(0, 10).split('-').map(Number);
    const fin = fechaFin.slice(0, 10).split('-').map(Number);
    if (
        ini.length < 3 ||
        fin.length < 3 ||
        ini.some(Number.isNaN) ||
        fin.some(Number.isNaN)
    ) {
        return null;
    }

    const inicioUtc = Date.UTC(ini[0], ini[1] - 1, ini[2]);
    const finUtc = Date.UTC(fin[0], fin[1] - 1, fin[2]);
    if (finUtc < inicioUtc) {
        return {
            diasHabiles: 0,
            diasDescanso: 0,
            inicioUtc,
            finUtc,
            fechasDescansoUtc: new Set<number>(),
        };
    }

    let diasHabiles = 0;
    let diasDescanso = 0;
    const fechasDescansoUtc = new Set<number>();
    const cursor = new Date(inicioUtc);
    while (cursor.getTime() <= finUtc) {
        const diaSemana = cursor.getUTCDay(); // 0 = Dom, 1 = Lun ... 5 = Vie, 6 = Sab
        if (diaSemana >= 1 && diaSemana <= 5) {
            diasHabiles += 1;
        } else {
            diasDescanso += 1;
            fechasDescansoUtc.add(cursor.getTime());
        }
        cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return {
        diasHabiles,
        diasDescanso,
        inicioUtc,
        finUtc,
        fechasDescansoUtc,
    };
}

function calcularDiasEnRuta(registros: RegistroLiquidacionViaje[]): {
    diasTrabajadosRuta: number;
    descansosTrabajados: number;
} {
    const fechasEnRuta = new Set<number>();
    const domingosTrabajados = new Set<number>();

    for (const r of registros) {
        const inicioViajeUtc =
            parseFechaDiaUtc(r.fechaProgramadaCargaRaw) ||
            parseFechaDiaUtc(r.fecha);
        if (!inicioViajeUtc) continue;

        const finCandidatoUtc =
            parseFechaDiaUtc(r.fechaEntregaRealRaw) ||
            parseFechaDiaUtc(r.fechaEntregaEstimadaRaw) ||
            inicioViajeUtc;
        const finViajeUtc =
            finCandidatoUtc >= inicioViajeUtc ? finCandidatoUtc : inicioViajeUtc;

        const diaSemanaInicio = new Date(inicioViajeUtc).getUTCDay(); // 0 = Dom, 6 = Sab
        const kmViaje =
            r.distanciaKm !== undefined && r.distanciaKm !== null
                ? Number(r.distanciaKm)
                : 0;
        // Si el viaje inicia el sábado con kilometraje menor a 400 km, el conductor
        // descarga el lunes (las plantas no descargan domingos ni feriados), por lo que
        // ese domingo no se cuenta como descanso/feriado trabajado.
        const esViajeCortoIniciadoSabado =
            diaSemanaInicio === 6 &&
            (!Number.isFinite(kmViaje) || kmViaje < KM_MINIMO_VIAJE_LARGO_DOMINGO);

        const finLimiteUtc = Math.min(
            finViajeUtc,
            inicioViajeUtc + MAX_DIAS_TRAMO_VIAJE * MS_POR_DIA,
        );
        for (
            let diaUtc = inicioViajeUtc;
            diaUtc <= finLimiteUtc;
            diaUtc += MS_POR_DIA
        ) {
            fechasEnRuta.add(diaUtc);

            const diaSemana = new Date(diaUtc).getUTCDay(); // 0 = Domingo
            if (diaSemana === 0 && !esViajeCortoIniciadoSabado) {
                domingosTrabajados.add(diaUtc);
            }
        }
    }

    const diasTrabajadosRuta = fechasEnRuta.size;

    // Solo se contabiliza un día de descanso / feriado trabajado si el conductor
    // está en ruta un domingo (viaje programado en domingo o viaje largo >= 400 km si inició sábado).
    const descansosTrabajados = domingosTrabajados.size;

    return {
        diasTrabajadosRuta,
        descansosTrabajados,
    };
}

function parseFechaOrdenable(fechaStr: string, rawIso?: string): number {
    if (rawIso) {
        const cleanIso = rawIso.slice(0, 10);
        const partesIso = cleanIso.split('-').map(Number);
        if (partesIso.length === 3 && !partesIso.some(Number.isNaN)) {
            return Date.UTC(partesIso[0], partesIso[1] - 1, partesIso[2]);
        }
        const parsed = Date.parse(rawIso);
        if (!Number.isNaN(parsed)) return parsed;
    }

    const clean = (fechaStr || '').trim();
    if (clean.includes('/')) {
        const partes = clean.split('/').map(Number);
        if (partes.length === 3 && !partes.some(Number.isNaN)) {
            return Date.UTC(partes[2], partes[1] - 1, partes[0]);
        }
    }
    if (clean.includes('-')) {
        const partes = clean.slice(0, 10).split('-').map(Number);
        if (partes.length === 3 && !partes.some(Number.isNaN)) {
            return Date.UTC(partes[0], partes[1] - 1, partes[2]);
        }
    }
    return 0;
}

function extraerOrigenDestinoPartes(origenDestino: string): {
    origen: string;
    destino: string;
} {
    const clean = (origenDestino || '').trim().toUpperCase();
    // Si tiene separador explícito de ruta ("—", "->", "→", " - ", " / ")
    const matchSeparadorRuta = clean.split(/\s*(?:—|–|->|→|\s-\s|\s\/\s)\s*/);
    if (matchSeparadorRuta.length >= 2) {
        return {
            origen: matchSeparadorRuta[0].trim(),
            destino:
                matchSeparadorRuta[matchSeparadorRuta.length - 1].trim(),
        };
    }

    // Si tiene exactamente dos segmentos separados por punto (ej: "CDA.YAGUARA")
    const partesPunto = clean
        .split('.')
        .map((p) => p.trim())
        .filter(Boolean);
    if (partesPunto.length === 2) {
        return {
            origen: partesPunto[0],
            destino: partesPunto[1],
        };
    }

    return {
        origen: clean,
        destino: '',
    };
}

function obtenerPrioridadMs(prioridad?: string | null): number {
    if (!prioridad) return Number.POSITIVE_INFINITY;
    const raw = String(prioridad).trim();
    if (!raw) return Number.POSITIVE_INFINITY;
    const normalized = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(raw)
        ? raw.replace(/\s+/, 'T')
        : raw;
    const ts = Date.parse(normalized);
    return Number.isFinite(ts) ? ts : Number.POSITIVE_INFINITY;
}

function ordenarRegistrosPorFechaYTipo(
    registros: RegistroLiquidacionViaje[],
): RegistroLiquidacionViaje[] {
    const viajes: RegistroLiquidacionViaje[] = [];
    const planchas: RegistroLiquidacionViaje[] = [];

    for (const r of registros) {
        if (r.tipo === 'PLANCHA') {
            planchas.push(r);
        } else {
            viajes.push(r);
        }
    }

    const compararFechaPrioridadYKm = (
        a: RegistroLiquidacionViaje,
        b: RegistroLiquidacionViaje,
    ) => {
        const fechaA = parseFechaOrdenable(
            a.fecha,
            a.fechaProgramadaCargaRaw,
        );
        const fechaB = parseFechaOrdenable(
            b.fecha,
            b.fechaProgramadaCargaRaw,
        );
        if (fechaA !== fechaB) return fechaA - fechaB;

        const prioridadA = obtenerPrioridadMs(a.prioridad);
        const prioridadB = obtenerPrioridadMs(b.prioridad);
        if (prioridadA !== prioridadB) return prioridadA - prioridadB;

        const kmA =
            a.distanciaKm !== undefined &&
                a.distanciaKm !== null &&
                Number.isFinite(a.distanciaKm)
                ? a.distanciaKm
                : Number.POSITIVE_INFINITY;
        const kmB =
            b.distanciaKm !== undefined &&
                b.distanciaKm !== null &&
                Number.isFinite(b.distanciaKm)
                ? b.distanciaKm
                : Number.POSITIVE_INFINITY;
        if (kmA === kmB) return 0;
        return kmA - kmB;
    };

    viajes.sort(compararFechaPrioridadYKm);
    planchas.sort(compararFechaPrioridadYKm);

    const planchasPorPadre = new Map<string, RegistroLiquidacionViaje[]>();
    const planchasAsignadas = new Set<string>();
    const idsPresentes = new Set(registros.map((r) => r.id));

    // 1. Vincular planchas que tienen idOrdenPadre explícito (ej. [RETORNO_DE:uuid] en BD o idOrdenPadre en demo)
    for (const p of planchas) {
        if (p.idOrdenPadre && idsPresentes.has(p.idOrdenPadre)) {
            const lista = planchasPorPadre.get(p.idOrdenPadre) || [];
            lista.push(p);
            planchasPorPadre.set(p.idOrdenPadre, lista);
            planchasAsignadas.add(p.id);
        }
    }

    // 2. Para planchas sin idOrdenPadre explícito, emparejar con el viaje de la misma fecha cuyo destino coincida con el origen de la plancha (o el viaje de esa fecha)
    for (const p of planchas) {
        if (planchasAsignadas.has(p.id)) continue;

        const fechaP = parseFechaOrdenable(p.fecha, p.fechaProgramadaCargaRaw);
        const { origen: origenPlancha } = extraerOrigenDestinoPartes(
            p.origenDestino,
        );

        // Buscar viaje de la misma fecha cuyo destino coincida con el origen de la plancha y que aún no tenga plancha asignada
        let viajePadre = viajes.find((v) => {
            if (
                parseFechaOrdenable(v.fecha, v.fechaProgramadaCargaRaw) !==
                fechaP
            ) {
                return false;
            }
            const { destino: destinoViaje } = extraerOrigenDestinoPartes(
                v.origenDestino,
            );
            return (
                Boolean(origenPlancha) &&
                Boolean(destinoViaje) &&
                origenPlancha === destinoViaje &&
                !(planchasPorPadre.get(v.id)?.length)
            );
        });

        // Si ya tenía una plancha, permitir encadenar al viaje de misma fecha cuyo destino coincida con el origen de la plancha
        if (!viajePadre) {
            viajePadre = viajes.find((v) => {
                if (
                    parseFechaOrdenable(v.fecha, v.fechaProgramadaCargaRaw) !==
                    fechaP
                ) {
                    return false;
                }
                const { destino: destinoViaje } = extraerOrigenDestinoPartes(
                    v.origenDestino,
                );
                return (
                    Boolean(origenPlancha) &&
                    Boolean(destinoViaje) &&
                    origenPlancha === destinoViaje
                );
            });
        }

        // Fallback: cualquier viaje de la misma fecha sin plancha asignada
        if (!viajePadre) {
            viajePadre = viajes.find(
                (v) =>
                    parseFechaOrdenable(v.fecha, v.fechaProgramadaCargaRaw) ===
                    fechaP && !(planchasPorPadre.get(v.id)?.length),
            );
        }

        if (viajePadre) {
            const lista = planchasPorPadre.get(viajePadre.id) || [];
            lista.push(p);
            planchasPorPadre.set(viajePadre.id, lista);
            planchasAsignadas.add(p.id);
        }
    }

    // 3. Construir la lista jerárquica intercalando cada VIAJE seguido inmediatamente de su(s) PLANCHA(s)
    const resultado: RegistroLiquidacionViaje[] = [];

    const agregarHijosPlancha = (idPadre: string) => {
        const hijos = (planchasPorPadre.get(idPadre) || []).slice().sort((a, b) => {
            const esAdicA = (a.observacionesRaw || '').includes(
                '[PLANCHA_ADICIONAL',
            )
                ? 1
                : 0;
            const esAdicB = (b.observacionesRaw || '').includes(
                '[PLANCHA_ADICIONAL',
            )
                ? 1
                : 0;
            if (esAdicA !== esAdicB) return esAdicA - esAdicB;
            return compararFechaPrioridadYKm(a, b);
        });

        for (const h of hijos) {
            resultado.push(h);
            // Si hay una sub-plancha encadenada a esta plancha, agregarla debajo
            if (planchasPorPadre.has(h.id)) {
                agregarHijosPlancha(h.id);
            }
        }
    };

    const planchasSueltas = planchas.filter((p) => !planchasAsignadas.has(p.id));
    let idxSuelta = 0;

    for (const v of viajes) {
        while (
            idxSuelta < planchasSueltas.length &&
            compararFechaPrioridadYKm(planchasSueltas[idxSuelta], v) < 0
        ) {
            resultado.push(planchasSueltas[idxSuelta]);
            idxSuelta++;
        }

        resultado.push(v);
        agregarHijosPlancha(v.id);
    }

    while (idxSuelta < planchasSueltas.length) {
        resultado.push(planchasSueltas[idxSuelta]);
        idxSuelta++;
    }

    return resultado;
}

function normalizarConceptoRecargo(texto?: string | null): string {
    if (!texto) return '';
    return texto
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ');
}

function parsePorcentajeCliente(
    valor: number | string | null | undefined,
): number | null {
    if (valor === null || valor === undefined || valor === '') return null;
    const num = Number(valor);
    return Number.isFinite(num) && num >= 0 ? num : null;
}

function transformarGuiasARegistros(
    guias: GuiaProgramada[],
    tasaBcv: number,
    recargosGenerales: RecargoGeneral[] = [],
    clientes: Cliente[] = [],
): RegistroLiquidacionViaje[] {
    const clientesPorId = new Map<string, Cliente>();
    for (const cli of clientes) {
        if (cli.idCliente) {
            clientesPorId.set(cli.idCliente, cli);
        }
    }

    // Índices del catálogo recargos_generales por idRecargo y por concepto normalizado
    const generalPorId = new Map<string, RecargoGeneral>();
    const generalPorConcepto = new Map<string, RecargoGeneral>();
    for (const rg of recargosGenerales) {
        if (rg.idRecargo) {
            generalPorId.set(rg.idRecargo, rg);
        }
        const norm = normalizarConceptoRecargo(rg.concepto);
        if (norm) {
            generalPorConcepto.set(norm, rg);
        }
    }

    const lista = guias.map((g, idx) => {
        const nro = (g.nroTransporte || `703826${300 + idx}`).trim();
        const obsRaw = g.observaciones || '';
        const obsTrimmed = obsRaw.trimStart();
        const obsLower = obsRaw.toLowerCase();

        const esRetornoTag = obsTrimmed.startsWith('[RETORNO_DE:');
        const matchPadre = esRetornoTag
            ? obsTrimmed.match(/^\[RETORNO_DE:([a-zA-Z0-9-]+)\]/)
            : null;
        const idOrdenPadre =
            matchPadre && matchPadre[1] ? matchPadre[1] : null;

        const esPlancha =
            esRetornoTag ||
            nro.startsWith('30') ||
            obsLower.includes('plancha') ||
            obsLower.includes('retorno');

        const etiquetaOrigen = (
            g.puntoOrigen?.nombreSede ||
            g.puntoOrigen?.codigoPuntoc ||
            g.puntoOrigen?.ciudad ||
            g.idPuntoOrigen ||
            'CDA'
        )
            .trim()
            .toUpperCase();
        const etiquetaDestino = (
            g.puntoDestino?.nombreSede ||
            g.puntoDestino?.codigoPuntoc ||
            g.puntoDestino?.ciudad ||
            g.idPuntoDestino ||
            'YAGUARA'
        )
            .trim()
            .toUpperCase();

        // En las planchas solo colocar puntoOrigen -> puntoDestino de la tabla guias_viajes (no el nombre de la ruta)
        const origenDestino = esPlancha
            ? `${etiquetaOrigen} → ${etiquetaDestino}`
            : g.ruta?.nombreRuta
                ? g.ruta.nombreRuta.toUpperCase()
                : `${etiquetaOrigen} → ${etiquetaDestino}`;

        const tieneBarco =
            origenDestino.includes('PORLAMAR') ||
            origenDestino.includes('MARGARITA');

        const anticipoBs = Number(g.montoAnticipoConductor) || 0;

        // BLOQUE 02: REEMBOLSOS & GASTOS OPERATIVOS
        // Proviene exclusivamente de guias_viajes_recargos cruzado con recargos_generales / rutas_recargos
        let viaticosBs = 0;
        let caletasBs = 0;
        let peajesBs = 0;
        let extrasBs = 0;
        const detalleRecargos = {
            viaticos: [] as string[],
            caletas: [] as string[],
            peajes: [] as string[],
            gExtras: [] as string[],
        };

        for (const rec of g.guiasViajesRecargos ?? []) {
            if (rec.estado === 'Rechazado') continue;

            const conceptoRuta = rec.recargo?.concepto?.trim() || '';
            const conceptoNormRuta = normalizarConceptoRecargo(conceptoRuta);

            // Buscar correspondencia en recargos_generales (por idRecargo, por concepto exacto o contenido en observaciones)
            let rgMatch =
                (rec.idRecargo ? generalPorId.get(rec.idRecargo) : undefined) ||
                (conceptoNormRuta ? generalPorConcepto.get(conceptoNormRuta) : undefined);

            if (!rgMatch && recargosGenerales.length > 0) {
                const textoBusqueda = normalizarConceptoRecargo(
                    conceptoRuta || rec.observaciones || '',
                );
                if (textoBusqueda) {
                    rgMatch = recargosGenerales.find((rg) => {
                        const rgNorm = normalizarConceptoRecargo(rg.concepto);
                        return (
                            Boolean(rgNorm) &&
                            (textoBusqueda.includes(rgNorm) || rgNorm.includes(textoBusqueda))
                        );
                    });
                }
            }

            const conceptoFinal =
                rgMatch?.concepto ||
                conceptoRuta ||
                rec.observaciones?.trim() ||
                'Recargo Operativo';
            const conceptoNorm = normalizarConceptoRecargo(conceptoFinal);

            // Usar la moneda del catálogo recargos_generales si existe coincidencia, o la del recargo de ruta (por defecto Bs)
            const monedaRec = (
                rgMatch?.moneda ||
                rec.recargo?.moneda ||
                'Bs'
            ).toUpperCase();
            const montoNum = Number(rec.monto) || 0;
            const montoBs = monedaRec === 'USD' ? montoNum * tasaBcv : montoNum;

            const etiquetaDetalle = `${conceptoFinal}: Bs. ${formatearNumeroVe(montoBs)}`;

            if (conceptoNorm.includes('viatico')) {
                viaticosBs += montoBs;
                detalleRecargos.viaticos.push(etiquetaDetalle);
            } else if (conceptoNorm.includes('caleta')) {
                caletasBs += montoBs;
                detalleRecargos.caletas.push(etiquetaDetalle);
            } else if (conceptoNorm.includes('peaje')) {
                peajesBs += montoBs;
                detalleRecargos.peajes.push(etiquetaDetalle);
            } else {
                extrasBs += montoBs;
                detalleRecargos.gExtras.push(etiquetaDetalle);
            }
        }

        const montoFleteClienteBd =
            g.montoFleteCliente !== null && g.montoFleteCliente !== undefined
                ? Number(g.montoFleteCliente)
                : 0;

        const fleteRaw =
            montoFleteClienteBd > 0
                ? montoFleteClienteBd
                : Number(g.ruta?.montoTarifa || 0);
        const monFlete = (
            g.moneda ||
            g.ruta?.moneda ||
            'USD'
        ).toUpperCase();

        const estadoFact = (g.estadoFacturacion || '')
            .trim()
            .toLowerCase()
            .replace(/_/g, ' ');
        const tieneFechaFacturacion = Boolean(
            g.fechaFacturacion && String(g.fechaFacturacion).trim(),
        );
        const estaFacturado =
            estadoFact === 'facturado' ||
            estadoFact === 'cobrado' ||
            (tieneFechaFacturacion && estadoFact !== 'sin facturar');

        // Para el cálculo del flete en Bs se toma la tasa del día con sus 4 decimales
        // y el resultado del flete se redondea al 3er decimal.
        const tasaFleteViaje = normalizarTasaCuatroDecimales(tasaBcv);
        const fleteBsTotal = redondearDecimales(
            monFlete === 'USD' ? fleteRaw * tasaFleteViaje : fleteRaw,
            3,
        );

        // Buscar porcentaje_tab (TABULADOR BASE) y porcentaje_241 (ART. 241 LOTTT) en la tabla clientes según el cliente del viaje
        const clienteTabla =
            (g.idCliente ? clientesPorId.get(g.idCliente) : undefined) ||
            (g.cliente?.idCliente
                ? clientesPorId.get(g.cliente.idCliente)
                : undefined);

        const clienteTablaRaw = clienteTabla as
            | (Cliente & {
                porcentaje_tab?: number | string;
                porcentaje_241?: number | string;
            })
            | undefined;
        const guiaClienteRaw = g.cliente as
            | (NonNullable<GuiaProgramada['cliente']> & {
                porcentaje_tab?: number | string;
                porcentaje_241?: number | string;
            })
            | undefined;

        const porcentajeTab =
            parsePorcentajeCliente(
                clienteTablaRaw?.porcentajeTab ??
                clienteTablaRaw?.porcentaje_tab,
            ) ??
            parsePorcentajeCliente(
                guiaClienteRaw?.porcentajeTab ?? guiaClienteRaw?.porcentaje_tab,
            ) ??
            0;

        const porcentaje241 =
            parsePorcentajeCliente(
                clienteTablaRaw?.porcentaje241 ??
                clienteTablaRaw?.porcentaje_241,
            ) ??
            parsePorcentajeCliente(
                guiaClienteRaw?.porcentaje241 ?? guiaClienteRaw?.porcentaje_241,
            ) ??
            0;

        const clienteNombre =
            clienteTabla?.nombreComercial ||
            clienteTabla?.razonSocial ||
            g.cliente?.nombreComercial ||
            g.cliente?.razonSocial ||
            undefined;

        const tabuladorBase = redondearDecimales(
            fleteBsTotal * (porcentajeTab / 100),
            3,
        );
        const art241Lottt = redondearDecimales(
            fleteBsTotal * (porcentaje241 / 100),
            3,
        );
        const totalFleteCond = redondearDecimales(
            tabuladorBase + art241Lottt,
            3,
        );

        const distanciaRaw =
            g.ruta?.distanciaKm !== undefined && g.ruta?.distanciaKm !== null
                ? Number(g.ruta.distanciaKm)
                : null;
        const distanciaKm =
            distanciaRaw !== null && Number.isFinite(distanciaRaw)
                ? distanciaRaw
                : null;

        return {
            id: g.idOrden || `reg-${idx}`,
            idOrdenPadre,
            observacionesRaw: obsRaw,
            fecha: formatearFechaIsoADdMmYyyy(g.fechaProgramadaCarga),
            fechaProgramadaCargaRaw: g.fechaProgramadaCarga,
            fechaEntregaEstimadaRaw: g.fechaEntregaEstimada ?? null,
            fechaEntregaRealRaw: g.fechaEntregaReal ?? null,
            prioridad: g.prioridad ?? null,
            tipo: (esPlancha ? 'PLANCHA' : 'VIAJE') as 'VIAJE' | 'PLANCHA',
            esEspecial: tieneBarco,
            nroTransporte: nro,
            origenDestino,
            distanciaKm,
            clienteNombre,
            porcentajeTab,
            porcentaje241,
            montoFleteCliente: montoFleteClienteBd,
            monedaFleteCliente: monFlete,
            tasaCalculoFlete: tasaFleteViaje,
            estaFacturado,
            fechaFacturacion: g.fechaFacturacion ?? null,
            tieneIconoBarco: tieneBarco,
            viaticos: viaticosBs,
            caletas: caletasBs,
            peajes: peajesBs,
            gExtras: extrasBs,
            detalleRecargos,
            anticipo: anticipoBs,
            tabuladorBase,
            art241Lottt,
            totalFlete: totalFleteCond,
        };
    });

    return ordenarRegistrosPorFechaYTipo(lista);
}

export default function NominaConductor() {
    const navigate = useNavigate();
    const location = useLocation();
    const params = useParams<{ idConductor?: string }>();

    const stateData = (location.state as ConductorNominaState | null) ?? null;

    const [monedaVista, setMonedaVista] = useState<'BS' | 'USD'>('BS');
    const [tabFiltro, setTabFiltro] = useState<'TODOS' | 'VIAJES' | 'PLANCHAS'>(
        'TODOS',
    );
    const [busquedaRutaGuia, setBusquedaRutaGuia] = useState<string>('');
    const [tasaBcv, setTasaBcv] = useState<number>(
        normalizarTasaCuatroDecimales(stateData?.tasaBcv || TASA_BCV_DEFECTO),
    );
    const [cargando, setCargando] = useState<boolean>(false);
    const [registrosReales, setRegistrosReales] = useState<
        RegistroLiquidacionViaje[] | null
    >(null);
    const [procesoBd, setProcesoBd] = useState<NominaProceso | null>(null);
    const [deduccionesNominaBd, setDeduccionesNominaBd] = useState<
        NominaDeduccionItem[]
    >([]);
    const [infoConductorBd, setInfoConductorBd] = useState<{
        nombre?: string;
        cedula?: string;
        telefono?: string;
        chutoMarcaModelo?: string;
        chutoPlaca?: string;
        foto?: string | null;
        alicuotaIslr?: number;
    } | null>(null);
    const [mensajeAccion, setMensajeAccion] = useState<string | null>(null);
    const [transporteCopiadoId, setTransporteCopiadoId] = useState<
        string | null
    >(null);

    const handleCopiarTransporte = async (
        idRegistro: string,
        nroTransporte: string,
    ) => {
        try {
            await navigator.clipboard.writeText(nroTransporte);
            setTransporteCopiadoId(idRegistro);
            setTimeout(() => {
                setTransporteCopiadoId((prev) =>
                    prev === idRegistro ? null : prev,
                );
            }, 1800);
        } catch {
            // Silencioso si el navegador bloquea clipboard
        }
    };

    const idConductorObjetivo =
        params.idConductor || stateData?.idConductor || '';

    useEffect(() => {
        let cancelado = false;

        const cargarDatos = async () => {
            let tasaDiaEfectiva = normalizarTasaCuatroDecimales(
                stateData?.tasaBcv || TASA_BCV_DEFECTO,
            );
            try {
                const tasaRes = await nominasProcesosService.obtenerTasaBcv();
                if (tasaRes && Number(tasaRes.tasa) > 0) {
                    tasaDiaEfectiva = normalizarTasaCuatroDecimales(
                        Number(tasaRes.tasa),
                    );
                    if (!cancelado) {
                        setTasaBcv(tasaDiaEfectiva);
                    }
                }
            } catch {
                // Mantiene tasa por defecto
            }

            if (!idConductorObjetivo) return;

            setCargando(true);
            try {
                let procesoResuelto: NominaProceso | null =
                    stateData?.proceso ?? null;
                if (!procesoResuelto) {
                    try {
                        const procesosAbiertos =
                            await nominasProcesosService.listar({
                                soloAbiertos: true,
                            });
                        procesoResuelto = procesosAbiertos?.[0] ?? null;
                        if (!procesoResuelto) {
                            const todosProcesos =
                                await nominasProcesosService.listar();
                            procesoResuelto = todosProcesos?.[0] ?? null;
                        }
                        if (!cancelado && procesoResuelto) {
                            setProcesoBd(procesoResuelto);
                        }
                    } catch {
                        // Sin proceso disponible en BD
                    }
                }

                const fechaInicio = procesoResuelto?.fechaInicioP?.slice(0, 10);
                const fechaFin = procesoResuelto?.fechaFinP?.slice(0, 10);

                const [
                    guiasIniciales,
                    catalogoRecargosGenerales,
                    catalogoClientes,
                    deduccionesBd,
                    conductorDetalleBd,
                ] = await Promise.all([
                    programacionService.getGuiasProgramadas({
                        ...(fechaInicio ? { fechaInicio } : {}),
                        ...(fechaFin ? { fechaFin } : {}),
                        estadoOrden: 'todos',
                    }),
                    rutasService
                        .getRecargosGenerales()
                        .catch(() => [] as RecargoGeneral[]),
                    clientesService
                        .getClientes()
                        .catch(() => [] as Cliente[]),
                    nominasProcesosService
                        .listarDeducciones(procesoResuelto?.idCodnomina)
                        .catch(() => [] as NominaDeduccionItem[]),
                    conductoresService
                        .getConductor(idConductorObjetivo)
                        .catch(() => null),
                ]);

                if (!cancelado) {
                    setDeduccionesNominaBd(deduccionesBd || []);
                }

                let guiasConductor = (guiasIniciales || []).filter(
                    (g) =>
                        g.idConductor === idConductorObjetivo &&
                        String(g.estadoOrden || '').toLowerCase() !==
                        'cancelado',
                );

                if (guiasConductor.length === 0) {
                    const todas = await programacionService.getGuiasProgramadas({
                        estadoOrden: 'todos',
                    });
                    guiasConductor = (todas || []).filter(
                        (g) =>
                            g.idConductor === idConductorObjetivo &&
                            String(g.estadoOrden || '').toLowerCase() !==
                            'cancelado',
                    );
                }

                if (cancelado) return;

                const alicuotaDetalleRaw =
                    conductorDetalleBd?.alicuotaIslr ??
                    (
                        conductorDetalleBd as
                        | (typeof conductorDetalleBd & {
                            alicuota_ISLR?: number | string;
                        })
                        | null
                    )?.alicuota_ISLR;

                if (guiasConductor.length > 0) {
                    const primerViaje = guiasConductor[0];
                    const cond = primerViaje.conductor;
                    const veh =
                        primerViaje.vehiculoMotriz ||
                        cond?.vehiculoHabitual ||
                        conductorDetalleBd?.vehiculoHabitual;

                    const alicuotaGuiaRaw =
                        cond?.alicuotaIslr ??
                        (
                            cond as
                            | (NonNullable<GuiaProgramada['conductor']> & {
                                alicuota_ISLR?: number | string;
                            })
                            | null
                            | undefined
                        )?.alicuota_ISLR;

                    const alicuotaEfectiva =
                        parsePorcentajeCliente(alicuotaDetalleRaw) ??
                        parsePorcentajeCliente(alicuotaGuiaRaw) ??
                        0;

                    if (cond || conductorDetalleBd) {
                        const fuente = cond || conductorDetalleBd;
                        setInfoConductorBd({
                            nombre: `${fuente?.nombres || ''} ${fuente?.apellidos || ''}`.trim(),
                            cedula: fuente?.cedulaIdentidad || undefined,
                            telefono: fuente?.telefono || undefined,
                            chutoMarcaModelo: veh
                                ? `${veh.marca || 'Mack'} ${veh.modelo || 'Vision'}`.trim()
                                : undefined,
                            chutoPlaca: veh?.placa || undefined,
                            foto: fuente?.foto,
                            alicuotaIslr: alicuotaEfectiva,
                        });
                    }

                    const registros = transformarGuiasARegistros(
                        guiasConductor,
                        tasaDiaEfectiva,
                        catalogoRecargosGenerales,
                        catalogoClientes,
                    );
                    setRegistrosReales(registros);
                } else if (conductorDetalleBd) {
                    const veh = conductorDetalleBd.vehiculoHabitual;
                    setInfoConductorBd({
                        nombre: `${conductorDetalleBd.nombres || ''} ${conductorDetalleBd.apellidos || ''}`.trim(),
                        cedula: conductorDetalleBd.cedulaIdentidad || undefined,
                        telefono: conductorDetalleBd.telefono || undefined,
                        chutoMarcaModelo: veh
                            ? `${veh.marca || 'Mack'} ${veh.modelo || 'Vision'}`.trim()
                            : undefined,
                        chutoPlaca: veh?.placa || undefined,
                        foto: conductorDetalleBd.foto,
                        alicuotaIslr:
                            parsePorcentajeCliente(alicuotaDetalleRaw) ?? 0,
                    });
                }
            } catch {
                // Usa datos demo si falla la consulta
            } finally {
                if (!cancelado) {
                    setCargando(false);
                }
            }
        };

        void cargarDatos();

        return () => {
            cancelado = true;
        };
    }, [
        idConductorObjetivo,
        stateData?.proceso?.idCodnomina,
        stateData?.proceso?.fechaInicioP,
        stateData?.proceso?.fechaFinP,
        stateData?.tasaBcv,
    ]);

    // Datos de cabecera del conductor (prioriza BD / state, con fallback al diseño de Roberto Méndez)
    const nombreConductor =
        infoConductorBd?.nombre || stateData?.nombre || 'Roberto Méndez';
    const cedulaConductor =
        infoConductorBd?.cedula || stateData?.cedula || 'V-19.845.221';
    const telefonoConductor =
        infoConductorBd?.telefono || stateData?.telefono || '+58 414-9482910';

    // Extraer nombre de unidad y placa si viene del listado (ej. "MACK #04" o "MACK (A27BF8D)")
    const { unidadNombre, unidadPlaca } = useMemo(() => {
        if (infoConductorBd?.chutoMarcaModelo) {
            return {
                unidadNombre: infoConductorBd.chutoMarcaModelo,
                unidadPlaca: infoConductorBd.chutoPlaca || 'A27BF8D',
            };
        }
        const raw = stateData?.chutoMarcaModelo || '';
        if (raw && raw !== 'SIN UNIDAD') {
            const matchPlaca = raw.match(/\(([^)]+)\)/);
            if (matchPlaca) {
                const limpio = raw.replace(/\([^)]+\)/, '').trim();
                return {
                    unidadNombre: limpio || 'Mack Vision #04',
                    unidadPlaca: matchPlaca[1],
                };
            }
            if (raw.toUpperCase().includes('MACK #04')) {
                return {
                    unidadNombre: 'Mack Vision #04',
                    unidadPlaca: stateData?.chutoPlaca || 'A27BF8D',
                };
            }
            return {
                unidadNombre: raw,
                unidadPlaca: stateData?.chutoPlaca || 'A27BF8D',
            };
        }
        return {
            unidadNombre: 'Mack Vision #04',
            unidadPlaca: stateData?.chutoPlaca || 'A27BF8D',
        };
    }, [infoConductorBd, stateData]);

    const registrosBase = useMemo(() => {
        if (registrosReales && registrosReales.length > 0) {
            return ordenarRegistrosPorFechaYTipo(registrosReales);
        }
        return ordenarRegistrosPorFechaYTipo(REGISTROS_DEMO_ROBERTO);
    }, [registrosReales]);

    const conteoViajes = useMemo(
        () => registrosBase.filter((r) => r.tipo === 'VIAJE').length,
        [registrosBase],
    );
    const conteoPlanchas = useMemo(
        () => registrosBase.filter((r) => r.tipo === 'PLANCHA').length,
        [registrosBase],
    );

    const esDemoRoberto = !registrosReales || registrosReales.length === 0;
    const badgeTodosCount = esDemoRoberto ? 18 : registrosBase.length;
    const badgeViajesCount = esDemoRoberto ? 8 : conteoViajes;
    const badgePlanchasCount = esDemoRoberto ? 10 : conteoPlanchas;

    const registrosFiltrados = useMemo(() => {
        const q = busquedaRutaGuia.trim().toLowerCase();
        return registrosBase.filter((item) => {
            if (tabFiltro === 'VIAJES' && item.tipo !== 'VIAJE') return false;
            if (tabFiltro === 'PLANCHAS' && item.tipo !== 'PLANCHA')
                return false;
            if (
                q &&
                !item.nroTransporte.toLowerCase().includes(q) &&
                !item.origenDestino.toLowerCase().includes(q) &&
                !item.fecha.toLowerCase().includes(q)
            ) {
                return false;
            }
            return true;
        });
    }, [registrosBase, tabFiltro, busquedaRutaGuia]);

    // Conversor según el switch Bs. Soberanos / $ USD
    const convertirSegunVista = (montoBs: number): number => {
        if (monedaVista === 'USD') {
            return tasaBcv > 0 ? montoBs / tasaBcv : montoBs;
        }
        return montoBs;
    };

    const prefijoMoneda = monedaVista === 'USD' ? '$ ' : 'Bs. ';

    // Totales de las filas visibles
    const totalesTabla = useMemo(() => {
        if (
            esDemoRoberto &&
            tabFiltro === 'TODOS' &&
            !busquedaRutaGuia.trim()
        ) {
            return {
                viaticos: 258000.0,
                caletas: 0.0,
                peajes: 0.0,
                gExtras: 123159.0,
                anticipo: 164341.04,
                tabuladorBase: 146247.78,
                art241Lottt: 94016.43,
                totalFlete: 240264.21,
            };
        }

        return registrosFiltrados.reduce(
            (acc, r) => ({
                viaticos: acc.viaticos + r.viaticos,
                caletas: acc.caletas + r.caletas,
                peajes: acc.peajes + r.peajes,
                gExtras: acc.gExtras + r.gExtras,
                anticipo: acc.anticipo + r.anticipo,
                tabuladorBase: acc.tabuladorBase + r.tabuladorBase,
                art241Lottt: acc.art241Lottt + r.art241Lottt,
                totalFlete: acc.totalFlete + r.totalFlete,
            }),
            {
                viaticos: 0,
                caletas: 0,
                peajes: 0,
                gExtras: 0,
                anticipo: 0,
                tabuladorBase: 0,
                art241Lottt: 0,
                totalFlete: 0,
            },
        );
    }, [esDemoRoberto, tabFiltro, busquedaRutaGuia, registrosFiltrados]);

    const {
        totalTabuladorColumna,
        totalArt241Columna,
        totalFleteColumna,
    } = useMemo(() => {
        const convertir = (montoBs: number): number =>
            monedaVista === 'USD'
                ? tasaBcv > 0
                    ? montoBs / tasaBcv
                    : montoBs
                : montoBs;

        return registrosFiltrados.reduce(
            (acc, reg) => ({
                totalTabuladorColumna:
                    acc.totalTabuladorColumna +
                    redondearEntero(convertir(reg.tabuladorBase)),
                totalArt241Columna:
                    acc.totalArt241Columna +
                    redondearEntero(convertir(reg.art241Lottt)),
                totalFleteColumna:
                    acc.totalFleteColumna +
                    redondearEntero(convertir(reg.totalFlete)),
            }),
            {
                totalTabuladorColumna: 0,
                totalArt241Columna: 0,
                totalFleteColumna: 0,
            },
        );
    }, [registrosFiltrados, monedaVista, tasaBcv]);

    const procesoEfectivo = stateData?.proceso ?? procesoBd;

    // Cálculos de las 4 tarjetas inferiores
    const resumenInferior = useMemo(() => {
        if (esDemoRoberto) {
            return {
                diasTrabajadosRuta: 11,
                diasDescansoFeriados: 4,
                descansosTrabajados: 0,
                promedioSalarialDiarioBs: 13295.25,
                promedioSalarialDiarioUsd: 365.05,
                totalFleteTabuladorBs: 146247.78,
                descansoFeriadoLegalBs: 53181.01,
                descansoTrabajadoBs: 0.0,
                totalArt241LotttBs: 94016.43,
                subTotalIngresosBrutosBs: 293445.23,
                subTotalIngresosBrutosUsd: 8057.25,
                anticiposNominaBs: 164341.04,
                anticiposNominaTooltip: 'Anticipos de Nómina',
                deduccionesItems: [
                    {
                        id: 'demo-islr',
                        descripcion: 'Retención ISLR (AR-I)',
                        montoBs: 5125.32,
                        detalleTooltip: 'Retención ISLR',
                    },
                    {
                        id: 'demo-ivss',
                        descripcion: 'Seguro Social Obligatorio (IVSS)',
                        montoBs: 16.25,
                        detalleTooltip: 'Monto fijo: Bs. 16,25',
                    },
                    {
                        id: 'demo-lph',
                        descripcion: 'Aporte Habitacional (LPH)',
                        montoBs: 1994.29,
                        detalleTooltip: '1,00% sobre lo devengado sin Art. 241 LOTTT',
                    },
                ],
                subTotalDeduccionesBs: 171476.9,
                subTotalDeduccionesUsd: 4708.31,
                totalNetoCobrarBs: 27951.9,
                totalNetoCobrarUsd: 767.48,
                fondoReservaArt241Bs: 94016.43,
                totalACobrarBs: 121968.33,
                totalACobrarUsd: 3348.94,
            };
        }

        // Calcular días trabajados tomando solo los días que el conductor estuvo en ruta
        // (rango completo fechaProgramadaCarga -> fechaEntregaReal || fechaEntregaEstimada, sin acotar al período de nómina).
        // Solo si está en ruta o tiene viaje programado un domingo se contabiliza como descanso / feriado trabajado.
        const { diasTrabajadosRuta, descansosTrabajados } =
            calcularDiasEnRuta(registrosBase);

        const conteoPeriodo = calcularDiasPeriodo(
            procesoEfectivo?.fechaInicioP,
            procesoEfectivo?.fechaFinP,
        );
        // Si el conductor tiene menos de 3 días en ruta, los Días de Descanso y Feriados son 0
        const diasDescansoFeriados =
            diasTrabajadosRuta < 3
                ? 0
                : conteoPeriodo !== null
                    ? conteoPeriodo.diasDescanso
                    : 4;

        const sumaTabuladorBaseBs = registrosFiltrados.reduce(
            (acc, reg) => acc + redondearEntero(reg.tabuladorBase),
            0,
        );
        const totalFleteTabuladorBs = sumaTabuladorBaseBs;
        const promedioSalarialDiarioBs =
            diasTrabajadosRuta > 0
                ? sumaTabuladorBaseBs / diasTrabajadosRuta
                : 0;
        const promedioSalarialDiarioUsd =
            tasaBcv > 0 ? promedioSalarialDiarioBs / tasaBcv : 0;

        const descansoFeriadoLegalBs =
            promedioSalarialDiarioBs * diasDescansoFeriados;
        const descansoTrabajadoBs =
            promedioSalarialDiarioBs * 1.5 * descansosTrabajados;
        const sumaArt241LotttBs = registrosFiltrados.reduce(
            (acc, reg) => acc + redondearEntero(reg.art241Lottt),
            0,
        );
        const totalArt241LotttBs = sumaArt241LotttBs;

        const subTotalIngresosBrutosBs =
            totalFleteTabuladorBs +
            descansoFeriadoLegalBs +
            descansoTrabajadoBs +
            totalArt241LotttBs;
        const subTotalIngresosBrutosUsd =
            tasaBcv > 0 ? subTotalIngresosBrutosBs / tasaBcv : 0;

        // Base devengada sin Art. 241 LOTTT (lo devengado menos Total Art. 241 LOTTT)
        const baseDevengadaSinArt241Bs = Math.max(
            0,
            subTotalIngresosBrutosBs - totalArt241LotttBs,
        );
        const alicuotaIslrConductor = Number(
            infoConductorBd?.alicuotaIslr ?? 0,
        );
        const pctIslrEfectivo =
            Number.isFinite(alicuotaIslrConductor) && alicuotaIslrConductor > 0
                ? alicuotaIslrConductor
                : 0;

        const totalRecargosBloque02Bs =
            totalesTabla.viaticos +
            totalesTabla.caletas +
            totalesTabla.peajes +
            totalesTabla.gExtras;
        const anticiposNominaBs =
            totalesTabla.anticipo - totalRecargosBloque02Bs;
        const anticiposNominaTooltip = `Anticipos (Bs. ${formatearNumeroVe(totalesTabla.anticipo)}) - Reembolsos Bloque 02 (Bs. ${formatearNumeroVe(totalRecargosBloque02Bs)})`;
        const cedulaIniciaConE = esCedulaIniciaConE(cedulaConductor);

        // Conceptos activos registrados en la tabla nominas_deducciones
        const deduccionesItems = deduccionesNominaBd
            .filter((ded) => ded.activo !== false)
            .map((ded) => {
                const tipoNorm = String(ded.tipocalculo || '')
                    .trim()
                    .toUpperCase();
                const valorDed = Number(ded.valor) || 0;
                const monedaDed = String(ded.moneda || 'Bs')
                    .trim()
                    .toUpperCase();
                const descripcionBase = (ded.descripcion || 'Deducción').trim();
                const idDedNorm = String(ded.idDeducciones || '')
                    .trim()
                    .toLowerCase();

                let montoBs: number;
                let descripcion = descripcionBase;
                let detalleTooltip: string;

                if (
                    cedulaIniciaConE &&
                    idDedNorm === ID_DEDUCCION_EXCLUIDA_CEDULA_E
                ) {
                    montoBs = 0;
                    detalleTooltip =
                        'No aplica para cédulas que inician con E';
                } else if (tipoNorm === 'ISLR' || tipoNorm === 'ISRL') {
                    montoBs =
                        baseDevengadaSinArt241Bs * (pctIslrEfectivo / 100);
                    if (!descripcion.includes('%')) {
                        descripcion = `${descripcion} (${formatearNumeroVe(pctIslrEfectivo, 2)}%)`;
                    }
                    detalleTooltip = `ISLR (${formatearNumeroVe(pctIslrEfectivo, 2)}% del conductor sobre Bs. ${formatearNumeroVe(baseDevengadaSinArt241Bs)})`;
                } else if (tipoNorm === 'PORCENTAJE') {
                    montoBs = baseDevengadaSinArt241Bs * (valorDed / 100);
                    detalleTooltip = `${formatearNumeroVe(valorDed, 2)}% sobre Bs. ${formatearNumeroVe(baseDevengadaSinArt241Bs)}`;
                } else {
                    montoBs =
                        monedaDed === 'USD' ? valorDed * tasaBcv : valorDed;
                    detalleTooltip =
                        monedaDed === 'USD'
                            ? `Monto fijo: $${formatearNumeroVe(valorDed)} (Tasa Bs. ${formatearNumeroVe(tasaBcv, 4)})`
                            : `Monto fijo: Bs. ${formatearNumeroVe(valorDed)}`;
                }

                return {
                    id: ded.idDeducciones,
                    descripcion,
                    montoBs,
                    detalleTooltip,
                };
            });

        const totalDeduccionesConceptosBs = deduccionesItems.reduce(
            (acc, item) => acc + item.montoBs,
            0,
        );
        const subTotalDeduccionesBs =
            anticiposNominaBs + totalDeduccionesConceptosBs;
        const subTotalDeduccionesUsd =
            tasaBcv > 0 ? subTotalDeduccionesBs / tasaBcv : 0;

        const totalNetoCobrarBs = Math.max(
            0,
            subTotalIngresosBrutosBs -
            totalArt241LotttBs -
            subTotalDeduccionesBs,
        );
        const totalNetoCobrarUsd =
            tasaBcv > 0 ? totalNetoCobrarBs / tasaBcv : 0;
        const totalACobrarBs = totalNetoCobrarBs + totalArt241LotttBs;
        const totalACobrarUsd = tasaBcv > 0 ? totalACobrarBs / tasaBcv : 0;

        return {
            diasTrabajadosRuta,
            diasDescansoFeriados,
            descansosTrabajados,
            promedioSalarialDiarioBs,
            promedioSalarialDiarioUsd,
            totalFleteTabuladorBs,
            descansoFeriadoLegalBs,
            descansoTrabajadoBs,
            totalArt241LotttBs,
            subTotalIngresosBrutosBs,
            subTotalIngresosBrutosUsd,
            anticiposNominaBs,
            anticiposNominaTooltip,
            deduccionesItems,
            subTotalDeduccionesBs,
            subTotalDeduccionesUsd,
            totalNetoCobrarBs,
            totalNetoCobrarUsd,
            fondoReservaArt241Bs: totalArt241LotttBs,
            totalACobrarBs,
            totalACobrarUsd,
        };
    }, [
        esDemoRoberto,
        registrosBase,
        registrosFiltrados,
        totalesTabla,
        tasaBcv,
        procesoEfectivo?.fechaInicioP,
        procesoEfectivo?.fechaFinP,
        deduccionesNominaBd,
        infoConductorBd?.alicuotaIslr,
        cedulaConductor,
    ]);

    const dispararAviso = (texto: string) => {
        setMensajeAccion(texto);
        setTimeout(() => {
            setMensajeAccion(null);
        }, 3000);
    };

    const textoPeriodo = formatearRangoPeriodo(
        procesoEfectivo?.fechaInicioP,
        procesoEfectivo?.fechaFinP,
    );

    const nroProcesoNomina = useMemo(() => {
        const cod = String(procesoEfectivo?.codProcesonomina || '').trim();
        if (!cod) return 'Q1 Nov-2026';
        const desdeTercerCaracter = cod.slice(2).trim();
        return desdeTercerCaracter || cod;
    }, [procesoEfectivo?.codProcesonomina]);

    return (
        <div className="min-h-full space-y-4 text-slate-800 pb-6">
            {/* Notificación flotante de acción */}
            {mensajeAccion && (
                <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{mensajeAccion}</span>
                </div>
            )}

            {/* 1. BARRA SUPERIOR: BREADCRUMB + PERÍODO Y TASA REF */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
                <nav className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <button
                        type="button"
                        onClick={() => navigate('/nominas/procesos')}
                        className="hover:text-slate-800 transition cursor-pointer"
                    >
                        Nómina
                    </button>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    <button
                        type="button"
                        onClick={() => navigate('/nominas/procesos')}
                        className="hover:text-slate-800 transition cursor-pointer"
                    >
                        Liquidación de Fletes
                    </button>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-bold text-orange-600">
                        Detalle Conductor
                    </span>
                </nav>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs text-xs">
                        <Calendar className="w-3.5 h-3.5 text-orange-500" />
                        <span className="text-slate-500 font-medium">
                            PERÍODO:
                        </span>
                        <span className="font-bold text-slate-800">
                            {textoPeriodo}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            Quincena 21
                        </span>
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs text-xs">
                        <span className="text-slate-500 font-medium">
                            Tasa Ref:
                        </span>
                        <span className="font-extrabold text-emerald-700 font-mono">
                            {formatearNumeroVe(tasaBcv, 4)} Bs/$
                        </span>
                    </div>
                </div>
            </div>

            {/* 2. TARJETA PERFIL DEL CONDUCTOR Y CONTROLES */}
            <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs px-5 py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    {/* Foto Avatar del Conductor con check verde */}
                    <div className="relative shrink-0">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border-2 border-slate-100 shadow-xs bg-slate-200 flex items-center justify-center">
                            {infoConductorBd?.foto || stateData?.foto ? (
                                <img
                                    src={
                                        (infoConductorBd?.foto ||
                                            stateData?.foto) ??
                                        ''
                                    }
                                    alt={nombreConductor}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <img
                                    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&auto=format&fit=crop&q=80"
                                    alt={nombreConductor}
                                    className="w-full h-full object-cover"
                                />
                            )}
                        </div>
                        <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white shadow-2xs">
                            <CheckCircle2 className="w-3 h-3" />
                        </span>
                    </div>

                    {/* Nombre, Estado y Metadata */}
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                                {nombreConductor}
                            </h1>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold uppercase tracking-wider">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                ACTIVO AUDITADO
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-y-1.5 gap-x-3 text-xs text-slate-500 mt-1.5">
                            <div className="inline-flex items-center gap-1.5">
                                <IdCard className="w-3.5 h-3.5 text-slate-400" />
                                <span className="font-bold text-slate-700">
                                    C.I.
                                </span>
                                <span className="font-mono">
                                    {cedulaConductor}
                                </span>
                            </div>

                            <span className="text-slate-300">•</span>

                            <div className="inline-flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5 text-slate-400" />
                                <span className="font-mono">
                                    {telefonoConductor}
                                </span>
                            </div>

                            <span className="text-slate-300">•</span>

                            <div className="inline-flex items-center gap-1.5">
                                <Truck className="w-3.5 h-3.5 text-amber-600" />
                                <span className="font-semibold text-slate-700">
                                    {unidadNombre}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80 font-mono text-[10px] font-bold">
                                    {unidadPlaca}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Switch Moneda + Botones de Acción */}
                <div className="flex flex-wrap items-center gap-2.5">
                    {/* Selector Moneda */}
                    <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                        <button
                            type="button"
                            onClick={() => setMonedaVista('BS')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${monedaVista === 'BS'
                                ? 'bg-white text-orange-600 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800'
                                }`}
                        >
                            Bs. Soberanos
                        </button>
                        <button
                            type="button"
                            onClick={() => setMonedaVista('USD')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${monedaVista === 'USD'
                                ? 'bg-white text-emerald-700 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800'
                                }`}
                        >
                            $ USD (@{formatearNumeroVe(tasaBcv, 4)})
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            dispararAviso(
                                `Exportando relación de ${nombreConductor} a Excel...`,
                            )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 transition cursor-pointer"
                    >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Excel</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 transition cursor-pointer"
                    >
                        <Printer className="w-3.5 h-3.5 text-slate-500" />
                        <span>Imprimir</span>
                    </button>

                    <button
                        type="button"
                        onClick={() =>
                            dispararAviso(
                                `Recibo digital enviado a ${nombreConductor}`,
                            )
                        }
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white text-xs font-extrabold shadow-sm shadow-orange-500/20 transition cursor-pointer"
                    >
                        <Send className="w-3.5 h-3.5" />
                        <span>Enviar Recibo Chofer</span>
                    </button>
                </div>
            </section>

            {/* 3. CONTENEDOR PRINCIPAL DE TABLA Y FILTROS */}
            <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                {/* Barra de Pestañas y Buscador */}
                <div className="px-4 py-3 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/50">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setTabFiltro('TODOS')}
                            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${tabFiltro === 'TODOS'
                                ? 'bg-white text-slate-900 border border-slate-200/90 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
                                }`}
                        >
                            <span>Todos los Registros</span>
                            <span
                                className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold ${tabFiltro === 'TODOS'
                                    ? 'bg-orange-100 text-orange-700'
                                    : 'bg-slate-200/70 text-slate-600'
                                    }`}
                            >
                                {badgeTodosCount}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setTabFiltro('VIAJES')}
                            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${tabFiltro === 'VIAJES'
                                ? 'bg-white text-slate-900 border border-slate-200/90 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
                                }`}
                        >
                            <span>Viajes Flete</span>
                            <span
                                className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold ${tabFiltro === 'VIAJES'
                                    ? 'bg-orange-100 text-orange-700'
                                    : 'bg-slate-200/70 text-slate-600'
                                    }`}
                            >
                                {badgeViajesCount}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setTabFiltro('PLANCHAS')}
                            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${tabFiltro === 'PLANCHAS'
                                ? 'bg-white text-slate-900 border border-slate-200/90 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
                                }`}
                        >
                            <span>Planchas Retorno</span>
                            <span
                                className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold ${tabFiltro === 'PLANCHAS'
                                    ? 'bg-orange-100 text-orange-700'
                                    : 'bg-slate-200/70 text-slate-600'
                                    }`}
                            >
                                {badgePlanchasCount}
                            </span>
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative">
                            <ListFilter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={busquedaRutaGuia}
                                onChange={(e) =>
                                    setBusquedaRutaGuia(e.target.value)
                                }
                                placeholder="Filtrar por ruta o guía..."
                                className="w-52 sm:w-60 pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400"
                            />
                        </div>

                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span>100% Conciliado con Manifiestos</span>
                        </div>
                    </div>
                </div>

                {/* Tabla de Bloques 01 - 04 */}
                <div className="w-full overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[1050px]">
                        <thead>
                            {/* Encabezado de Bloques */}
                            <tr className="text-[10px] font-extrabold uppercase tracking-wider border-b border-slate-200/90 bg-slate-50/80">
                                <th
                                    colSpan={4}
                                    className="py-1.5 px-3 text-slate-600 border-r border-slate-200/70"
                                >
                                    <div className="inline-flex items-center gap-1.5">
                                        <ArrowUpDown className="w-3.5 h-3.5 text-sky-600" />
                                        <span>
                                            BLOQUE 01: IDENTIFICACIÓN Y DESPACHO
                                            LOGÍSTICO
                                        </span>
                                    </div>
                                </th>

                                <th
                                    colSpan={4}
                                    className="py-1.5 px-3 text-center text-slate-600 bg-slate-100/60 border-r border-slate-200/70"
                                >
                                    <div className="inline-flex items-center justify-center gap-1.5">
                                        <Receipt className="w-3.5 h-3.5 text-amber-600" />
                                        <span>
                                            BLOQUE 02: REEMBOLSOS &amp; GASTOS
                                            OPERATIVOS
                                        </span>
                                    </div>
                                </th>

                                <th
                                    colSpan={1}
                                    className="py-1.5 px-3 text-center text-slate-700 bg-slate-100/90 border-r border-slate-200/70"
                                >
                                    <div className="inline-flex items-center justify-center gap-1.5">
                                        <Wallet className="w-3.5 h-3.5 text-slate-700" />
                                        <span>BLOQUE 03: ANTICIPOS</span>
                                    </div>
                                </th>

                                <th
                                    colSpan={3}
                                    className="py-1.5 px-3 text-center text-emerald-900 bg-emerald-50/70"
                                >
                                    <div className="inline-flex items-center justify-center gap-1.5">
                                        <Calculator className="w-3.5 h-3.5 text-emerald-700" />
                                        <span>
                                            BLOQUE 04: REMUNERACIÓN BASE Y LEY
                                            LOTTT
                                        </span>
                                    </div>
                                </th>
                            </tr>

                            {/* Encabezado de Columnas */}
                            <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 bg-white">
                                <th className="py-1.5 px-3">FECHA</th>
                                <th className="py-1.5 px-2">TIPO</th>
                                <th className="py-1.5 px-2">Nº TRANSPORTE</th>
                                <th className="py-1.5 px-3 border-r border-slate-200/70">
                                    ORIGEN → DESTINO
                                </th>

                                <th className="py-1.5 px-2.5 text-right bg-slate-50/60">
                                    VIÁTICOS
                                </th>
                                <th className="py-1.5 px-2.5 text-right bg-slate-50/60">
                                    CALETAS
                                </th>
                                <th className="py-1.5 px-2.5 text-right bg-slate-50/60">
                                    PEAJES
                                </th>
                                <th className="py-1.5 px-2.5 text-right bg-slate-50/60 border-r border-slate-200/70">
                                    OTROS GASTOS
                                </th>

                                <th className="py-1.5 px-3 text-right bg-slate-100/50 text-slate-700 border-r border-slate-200/70">
                                    ANTICIPO
                                </th>

                                <th className="py-1.5 px-3 text-right bg-emerald-50/40 text-emerald-800">
                                    TABULADOR BASE
                                </th>
                                <th className="py-1.5 px-3 text-right bg-emerald-100/50 text-emerald-800">
                                    ART. 241 LOTTT
                                </th>
                                <th className="py-1.5 px-3 text-right font-extrabold text-slate-800">
                                    TOTAL FLETE
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100 text-xs font-mono">
                            {cargando ? (
                                <tr>
                                    <td
                                        colSpan={12}
                                        className="py-10 text-center text-slate-400 font-sans"
                                    >
                                        <div className="inline-flex items-center gap-2">
                                            <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
                                            <span>
                                                Cargando registros de viajes y
                                                planchas del conductor...
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ) : registrosFiltrados.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={12}
                                        className="py-10 text-center text-slate-400 font-sans"
                                    >
                                        No hay registros que coincidan con el
                                        filtro seleccionado.
                                    </td>
                                </tr>
                            ) : (
                                registrosFiltrados.map((reg) => {
                                    const viaticosVal = convertirSegunVista(
                                        reg.viaticos,
                                    );
                                    const caletasVal = convertirSegunVista(
                                        reg.caletas,
                                    );
                                    const peajesVal = convertirSegunVista(
                                        reg.peajes,
                                    );
                                    const gExtrasVal = convertirSegunVista(
                                        reg.gExtras,
                                    );
                                    const anticipoVal = convertirSegunVista(
                                        reg.anticipo,
                                    );
                                    const tabuladorVal = redondearEntero(
                                        convertirSegunVista(reg.tabuladorBase),
                                    );
                                    const art241Val = redondearEntero(
                                        convertirSegunVista(reg.art241Lottt),
                                    );
                                    const totalFleteVal = redondearEntero(
                                        convertirSegunVista(reg.totalFlete),
                                    );

                                    return (
                                        <tr
                                            key={reg.id}
                                            className={`transition-colors ${reg.esEspecial
                                                ? 'bg-orange-50/30 hover:bg-orange-50/60 font-bold'
                                                : 'hover:bg-slate-50/80'
                                                }`}
                                        >
                                            {/* Fecha */}
                                            <td className="py-1 px-3 text-slate-700 font-semibold">
                                                {reg.fecha}
                                            </td>

                                            {/* Tipo: VIAJE / PLANCHA */}
                                            <td className="py-1 px-2 font-sans">
                                                {reg.tipo === 'VIAJE' ? (
                                                    <span
                                                        className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-extrabold tracking-wide ${reg.esEspecial
                                                            ? 'bg-amber-700 text-white shadow-2xs'
                                                            : 'bg-orange-50 text-orange-700 border border-orange-200/80'
                                                            }`}
                                                    >
                                                        VIAJE
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-extrabold tracking-wide bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                                                        PLANCHA
                                                    </span>
                                                )}
                                            </td>

                                            {/* Nº Transporte */}
                                            <td
                                                className={`py-1 px-2 font-bold ${reg.esEspecial
                                                    ? 'text-amber-800'
                                                    : 'text-slate-700'
                                                    }`}
                                            >
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleCopiarTransporte(
                                                                reg.id,
                                                                reg.nroTransporte,
                                                            )
                                                        }
                                                        title={`Copiar Nº Transporte ${reg.nroTransporte}`}
                                                        className="p-0.5 rounded hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                                                    >
                                                        {transporteCopiadoId ===
                                                            reg.id ? (
                                                            <Check className="w-3 h-3 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="w-3 h-3" />
                                                        )}
                                                    </button>
                                                    <span>
                                                        {reg.nroTransporte}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* Origen -> Destino */}
                                            <td className="py-1 px-3 font-sans border-r border-slate-200/70">
                                                <div className="flex flex-col leading-tight">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <span
                                                            className={
                                                                reg.esEspecial
                                                                    ? 'font-extrabold text-slate-900'
                                                                    : 'font-semibold text-slate-700'
                                                            }
                                                        >
                                                            {reg.origenDestino}
                                                        </span>
                                                        {reg.tieneIconoBarco && (
                                                            <Ship className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                                        )}
                                                    </div>
                                                    {reg.montoFleteCliente !== undefined && (
                                                        <span className="text-[10px] text-slate-500 font-medium mt-0.5">
                                                            Flete:{' '}
                                                            <strong className="text-slate-700 font-bold font-mono">
                                                                {reg.monedaFleteCliente === 'BS' ? 'Bs. ' : '$'}
                                                                {formatearNumeroVe(reg.montoFleteCliente)}
                                                            </strong>
                                                            {reg.tasaCalculoFlete !== undefined &&
                                                                Math.abs(reg.tasaCalculoFlete - tasaBcv) > 0.0001 && (
                                                                    <span className="ml-1.5 text-amber-700 font-semibold font-mono">
                                                                        (Tasa: Bs. {formatearNumeroVe(reg.tasaCalculoFlete, 4)})
                                                                    </span>
                                                                )}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Viáticos */}
                                            <td
                                                title={
                                                    reg.detalleRecargos?.viaticos?.length
                                                        ? reg.detalleRecargos.viaticos.join(' | ')
                                                        : undefined
                                                }
                                                className={`py-1 px-2.5 text-right bg-slate-50/40 ${reg.viaticos > 0
                                                    ? 'font-bold text-slate-800'
                                                    : 'text-slate-300'
                                                    }`}
                                            >
                                                {formatearNumeroVe(viaticosVal)}
                                            </td>

                                            {/* Caletas */}
                                            <td
                                                title={
                                                    reg.detalleRecargos?.caletas?.length
                                                        ? reg.detalleRecargos.caletas.join(' | ')
                                                        : undefined
                                                }
                                                className={`py-1 px-2.5 text-right bg-slate-50/40 ${reg.caletas > 0
                                                    ? 'font-bold text-slate-800'
                                                    : 'text-slate-300'
                                                    }`}
                                            >
                                                {formatearNumeroVe(caletasVal)}
                                            </td>

                                            {/* Peajes */}
                                            <td
                                                title={
                                                    reg.detalleRecargos?.peajes?.length
                                                        ? reg.detalleRecargos.peajes.join(' | ')
                                                        : undefined
                                                }
                                                className={`py-1 px-2.5 text-right bg-slate-50/40 ${reg.peajes > 0
                                                    ? 'font-bold text-slate-800'
                                                    : 'text-slate-300'
                                                    }`}
                                            >
                                                {formatearNumeroVe(peajesVal)}
                                            </td>

                                            {/* Otros Gastos (agrupa todos los demás recargos de guias_viajes_recargos / recargos_generales) */}
                                            <td
                                                title={
                                                    reg.detalleRecargos?.gExtras?.length
                                                        ? reg.detalleRecargos.gExtras.join(' | ')
                                                        : undefined
                                                }
                                                className={`py-1 px-2.5 text-right bg-slate-50/40 border-r border-slate-200/70 ${reg.gExtras > 0
                                                    ? 'font-extrabold text-amber-800'
                                                    : 'text-slate-300'
                                                    }`}
                                            >
                                                {formatearNumeroVe(gExtrasVal)}
                                            </td>

                                            {/* Anticipo */}
                                            <td
                                                className={`py-1 px-3 text-right bg-slate-100/45 border-r border-slate-200/70 ${reg.anticipo > 0
                                                    ? 'font-extrabold text-amber-800'
                                                    : 'font-bold text-slate-700'
                                                    }`}
                                            >
                                                {formatearNumeroVe(anticipoVal)}
                                            </td>

                                            {/* Tabulador Base */}
                                            <td
                                                title={
                                                    reg.porcentajeTab !== undefined
                                                        ? `${reg.clienteNombre ? `${reg.clienteNombre} — ` : ''}Tabulador Base: ${formatearNumeroVe(reg.porcentajeTab, 2)}%`
                                                        : undefined
                                                }
                                                className={`py-1 px-3 text-right bg-emerald-50/35 ${reg.tabuladorBase > 0
                                                    ? 'font-bold text-slate-800'
                                                    : 'text-slate-300'
                                                    }`}
                                            >
                                                {formatearNumeroVe(
                                                    tabuladorVal,
                                                    0,
                                                )}
                                            </td>

                                            {/* Art. 241 LOTTT */}
                                            <td
                                                title={
                                                    reg.porcentaje241 !== undefined
                                                        ? `${reg.clienteNombre ? `${reg.clienteNombre} — ` : ''}Art. 241 LOTTT: ${formatearNumeroVe(reg.porcentaje241, 2)}%`
                                                        : undefined
                                                }
                                                className={`py-1 px-3 text-right bg-emerald-100/45 ${reg.art241Lottt > 0
                                                    ? 'font-extrabold text-emerald-700'
                                                    : 'text-slate-300'
                                                    }`}
                                            >
                                                {formatearNumeroVe(
                                                    art241Val,
                                                    0,
                                                )}
                                            </td>

                                            {/* Total Flete */}
                                            <td
                                                className={`py-1 px-3 text-right ${reg.totalFlete > 0
                                                    ? 'font-extrabold text-slate-900'
                                                    : 'text-slate-300'
                                                    }`}
                                            >
                                                {formatearNumeroVe(
                                                    totalFleteVal,
                                                    0,
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>

                        {/* Fila Totales Brutos Registrados */}
                        <tfoot>
                            <tr className="bg-slate-50 border-t-2 border-slate-200 text-xs font-mono font-extrabold text-slate-900">
                                <td
                                    colSpan={4}
                                    className="py-2 px-3 font-sans text-[11px] font-extrabold uppercase tracking-wide text-slate-800 border-r border-slate-200/70"
                                >
                                    TOTALES BRUTOS REGISTRADOS (
                                    {registrosFiltrados.length} REGISTROS
                                    VISIBLES)
                                </td>

                                <td className="py-2 px-2.5 text-right bg-sky-50/50 text-slate-900">
                                    {formatearNumeroVe(
                                        convertirSegunVista(
                                            totalesTabla.viaticos,
                                        ),
                                    )}
                                </td>
                                <td className="py-2 px-2.5 text-right bg-sky-50/50 text-slate-400">
                                    {formatearNumeroVe(
                                        convertirSegunVista(
                                            totalesTabla.caletas,
                                        ),
                                    )}
                                </td>
                                <td className="py-2 px-2.5 text-right bg-sky-50/50 text-slate-400">
                                    {formatearNumeroVe(
                                        convertirSegunVista(
                                            totalesTabla.peajes,
                                        ),
                                    )}
                                </td>
                                <td className="py-2 px-2.5 text-right bg-sky-50/50 text-amber-800 border-r border-slate-200/70">
                                    {formatearNumeroVe(
                                        convertirSegunVista(
                                            totalesTabla.gExtras,
                                        ),
                                    )}
                                </td>

                                <td className="py-2 px-3 text-right bg-slate-200/60 text-amber-900 border-r border-slate-200/70">
                                    {formatearNumeroVe(
                                        convertirSegunVista(
                                            totalesTabla.anticipo,
                                        ),
                                    )}
                                </td>

                                <td className="py-2 px-3 text-right bg-emerald-100/50 text-slate-900">
                                    {formatearNumeroVe(
                                        totalTabuladorColumna,
                                        0,
                                    )}
                                </td>
                                <td className="py-2 px-3 text-right bg-emerald-200/60 text-emerald-800">
                                    {formatearNumeroVe(totalArt241Columna, 0)}
                                </td>
                                <td className="py-2 px-3 text-right bg-slate-100 text-slate-900">
                                    {formatearNumeroVe(totalFleteColumna, 0)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </section>

            {/* 4. SECCIÓN INFERIOR: 4 TARJETAS DE LIQUIDACIÓN */}
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
                {/* TARJETA 1: JORNADA Y DÍAS */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600">
                                    <Calendar className="w-4 h-4" />
                                </div>
                                <h3 className="text-sm font-extrabold text-slate-900">
                                    Jornada y Días
                                </h3>
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200/70 text-[10px] font-extrabold uppercase">
                                LOTTT VIGENTE
                            </span>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">
                                    Días Trabajados en Ruta:
                                </span>
                                <span className="font-mono font-extrabold text-slate-900">
                                    {resumenInferior.diasTrabajadosRuta} días
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">
                                    Días de Descanso y Feriados:
                                </span>
                                <span className="font-mono font-extrabold text-emerald-700">
                                    {String(
                                        resumenInferior.diasDescansoFeriados,
                                    ).padStart(2, '0')}{' '}
                                    días
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">
                                    Descansos / Feriados Trabajados:
                                </span>
                                <span
                                    className={`font-mono ${resumenInferior.descansosTrabajados > 0
                                        ? 'font-extrabold text-amber-700'
                                        : 'font-bold text-slate-700'
                                        }`}
                                >
                                    {resumenInferior.descansosTrabajados} días
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            PROMEDIO SALARIAL DIARIO
                        </p>
                        <div className="flex items-baseline justify-between gap-2 mt-1">
                            <span className="text-base font-extrabold font-mono text-slate-900">
                                {prefijoMoneda}
                                {formatearNumeroVe(
                                    convertirSegunVista(
                                        resumenInferior.promedioSalarialDiarioBs,
                                    ),
                                )}
                            </span>
                            <span className="text-[11px] font-mono text-slate-400">
                                $
                                {formatearNumeroVe(
                                    resumenInferior.promedioSalarialDiarioUsd,
                                )}{' '}
                                / día
                            </span>
                        </div>
                    </div>
                </div>

                {/* TARJETA 2: INGRESOS BRUTOS */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                                    <PlusCircle className="w-4 h-4" />
                                </div>
                                <h3 className="text-sm font-extrabold text-slate-900">
                                    Ingresos Brutos
                                </h3>
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[10px] font-extrabold uppercase">
                                PERCEPCIONES
                            </span>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">
                                    Total Flete Tabulador:
                                </span>
                                <span className="font-mono font-extrabold text-slate-900">
                                    {prefijoMoneda}
                                    {formatearNumeroVe(
                                        convertirSegunVista(
                                            resumenInferior.totalFleteTabuladorBs,
                                        ),
                                    )}
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">
                                    Descanso o Feriado Legal:
                                </span>
                                <span className="font-mono font-extrabold text-slate-900">
                                    {prefijoMoneda}
                                    {formatearNumeroVe(
                                        convertirSegunVista(
                                            resumenInferior.descansoFeriadoLegalBs,
                                        ),
                                    )}
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">
                                    Descanso Trabajado:
                                </span>
                                <span
                                    className={`font-mono ${resumenInferior.descansoTrabajadoBs > 0
                                        ? 'font-extrabold text-slate-900'
                                        : 'font-bold text-slate-500'
                                        }`}
                                >
                                    {prefijoMoneda}
                                    {formatearNumeroVe(
                                        convertirSegunVista(
                                            resumenInferior.descansoTrabajadoBs,
                                        ),
                                    )}
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">
                                    Total Art. 241 LOTTT:
                                </span>
                                <span className="font-mono font-extrabold text-slate-900">
                                    {prefijoMoneda}
                                    {formatearNumeroVe(
                                        convertirSegunVista(
                                            resumenInferior.totalArt241LotttBs,
                                        ),
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 p-3.5">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                            SUB-TOTAL INGRESOS BRUTOS
                        </p>
                        <div className="flex items-baseline justify-between gap-2 mt-1">
                            <span className="text-base font-extrabold font-mono text-emerald-800">
                                {prefijoMoneda}
                                {formatearNumeroVe(
                                    convertirSegunVista(
                                        resumenInferior.subTotalIngresosBrutosBs,
                                    ),
                                )}
                            </span>
                            <span className="text-[11px] font-mono font-bold text-emerald-700">
                                $
                                {formatearNumeroVe(
                                    resumenInferior.subTotalIngresosBrutosUsd,
                                )}{' '}
                                USD
                            </span>
                        </div>
                    </div>
                </div>

                {/* TARJETA 3: DEDUCCIONES */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600">
                                    <MinusCircle className="w-4 h-4" />
                                </div>
                                <h3 className="text-sm font-extrabold text-slate-900">
                                    Deducciones
                                </h3>
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200/70 text-[10px] font-extrabold uppercase">
                                FISCALES &amp; ENTREGAS
                            </span>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div
                                title={resumenInferior.anticiposNominaTooltip}
                                className="flex items-center justify-between"
                            >
                                <span className="text-slate-500">
                                    Anticipos de Nómina:
                                </span>
                                <span className="font-mono font-extrabold text-amber-700">
                                    {prefijoMoneda}
                                    {formatearNumeroVe(
                                        convertirSegunVista(
                                            resumenInferior.anticiposNominaBs,
                                        ),
                                    )}
                                </span>
                            </div>

                            {resumenInferior.deduccionesItems.map((ded) => (
                                <div
                                    key={ded.id}
                                    title={ded.detalleTooltip}
                                    className="flex items-center justify-between gap-2"
                                >
                                    <span className="text-slate-500">
                                        {ded.descripcion.endsWith(':')
                                            ? ded.descripcion
                                            : `${ded.descripcion}:`}
                                    </span>
                                    <span className="font-mono font-extrabold text-slate-800 shrink-0">
                                        {prefijoMoneda}
                                        {formatearNumeroVe(
                                            convertirSegunVista(ded.montoBs),
                                        )}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-xl bg-slate-100/90 border border-slate-200/80 p-3.5">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                            SUB-TOTAL DEDUCCIONES
                        </p>
                        <div className="flex items-baseline justify-between gap-2 mt-1">
                            <span className="text-base font-extrabold font-mono text-slate-900">
                                {prefijoMoneda}
                                {formatearNumeroVe(
                                    convertirSegunVista(
                                        resumenInferior.subTotalDeduccionesBs,
                                    ),
                                )}
                            </span>
                            <span className="text-[11px] font-mono font-bold text-rose-500">
                                -$
                                {formatearNumeroVe(
                                    resumenInferior.subTotalDeduccionesUsd,
                                )}{' '}
                                USD
                            </span>
                        </div>
                    </div>
                </div>

                {/* TARJETA 4: LIQUIDACIÓN LISTA PARA ABONO (DARK CARD) */}
                <div className="bg-[#162032] text-white rounded-2xl border border-slate-800 shadow-md p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 mt-0.5" />
                                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 leading-tight">
                                    LIQUIDACIÓN LISTA PARA ABONO
                                </span>
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-mono font-bold shrink-0">
                                {nroProcesoNomina}
                            </span>
                        </div>

                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                TOTAL NETO A COBRAR
                            </p>
                            <p className="text-2xl sm:text-3xl font-extrabold font-mono text-white tracking-tight mt-0.5">
                                {prefijoMoneda}
                                {formatearNumeroVe(
                                    convertirSegunVista(
                                        resumenInferior.totalNetoCobrarBs,
                                    ),
                                )}
                            </p>
                            <div className="flex items-center gap-2 text-xs font-mono mt-1">
                                <span className="font-bold text-emerald-400">
                                    $
                                    {formatearNumeroVe(
                                        resumenInferior.totalNetoCobrarUsd,
                                    )}{' '}
                                    USD
                                </span>
                                <span className="text-slate-600">|</span>
                                <span className="text-slate-400 text-[11px]">
                                    Tasa {formatearNumeroVe(tasaBcv, 4)} BCV
                                </span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-800/90 border border-slate-700/80 text-xs">
                                <span className="text-slate-300 text-[11px]">
                                    Total Art. 241 LOTTT:
                                </span>
                                <span className="font-mono font-extrabold text-emerald-400 text-xs">
                                    {prefijoMoneda}
                                    {formatearNumeroVe(
                                        convertirSegunVista(
                                            resumenInferior.fondoReservaArt241Bs,
                                        ),
                                    )}
                                </span>
                            </div>

                            <div className="px-3 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                                        Total a Cobrar:
                                    </span>
                                    <span className="font-mono font-extrabold text-white text-sm">
                                        {prefijoMoneda}
                                        {formatearNumeroVe(
                                            convertirSegunVista(
                                                resumenInferior.totalACobrarBs,
                                            ),
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 mt-0.5 text-[10px] font-mono">
                                    <span className="text-slate-400 font-sans">
                                        Neto + Art. 241 LOTTT
                                    </span>
                                    <span className="font-bold text-emerald-300">
                                        $
                                        {formatearNumeroVe(
                                            resumenInferior.totalACobrarUsd,
                                        )}{' '}
                                        USD
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2 pt-1">
                        <button
                            type="button"
                            onClick={() =>
                                dispararAviso(
                                    `Comprobante digital enviado por WhatsApp a ${nombreConductor}`,
                                )
                            }
                            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm shadow-orange-500/20 transition cursor-pointer"
                        >
                            <MessageSquare className="w-3.5 h-3.5 text-white" />
                            <span>Comprobante Digital WhatsApp</span>
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
}
