import { useState, useMemo, useRef, type DragEvent, type ChangeEvent } from 'react';
import {
  ChevronRight,
  Download,
  ArrowRight,
  FileText,
  Route,
  Banknote,
  ListFilter,
  X,
  Loader2,
  Building2,
  Factory,
} from 'lucide-react';

export interface ViajeProformaItem {
  idViaje: string;
  ruta: string;
  fleteBase: number;
  peajes: number;
  caleta: number;
  viaticos: number;
}

interface ArchivoProforma {
  nombre: string;
  tamanoTexto: string;
  periodo: string;
  cliente: string;
  plantaOrigen: string;
}

export interface ProformasRegistroPdfProps {
  onContinuarConciliacion?: () => void;
}

const ARCHIVO_INICIAL: ArchivoProforma = {
  nombre: 'PROFORMA_OCT_2024.pdf',
  tamanoTexto: '2.4 MB',
  periodo: 'Período Oct 2024',
  cliente: 'Empresas Polar C.A.',
  plantaOrigen: 'Planta San Joaquín',
};

function extraerMetadatosDesdePdf(nombreArchivo: string): Pick<ArchivoProforma, 'cliente' | 'plantaOrigen'> {
  const normalizado = nombreArchivo.toLowerCase();

  let cliente = 'Empresas Polar C.A.';
  if (normalizado.includes('pepsi')) {
    cliente = 'Pepsi-Cola Venezuela C.A.';
  } else if (normalizado.includes('cargill')) {
    cliente = 'Cargill de Venezuela';
  } else if (normalizado.includes('nestle')) {
    cliente = 'Nestlé Venezuela S.A.';
  } else if (normalizado.includes('mary')) {
    cliente = 'Alimentos Mary C.A.';
  } else if (normalizado.includes('sidetur')) {
    cliente = 'Sidetur S.A.';
  }

  let plantaOrigen = 'Planta San Joaquín';
  if (normalizado.includes('valencia')) {
    plantaOrigen = 'Planta Valencia (Zona Ind.)';
  } else if (normalizado.includes('maracay')) {
    plantaOrigen = 'Planta Maracay';
  } else if (normalizado.includes('barquisimeto')) {
    plantaOrigen = 'Planta Barquisimeto';
  } else if (normalizado.includes('puerto_cabello') || normalizado.includes('cabello')) {
    plantaOrigen = 'Terminal Puerto Cabello';
  } else if (normalizado.includes('guaira')) {
    plantaOrigen = 'Planta La Guaira';
  } else if (normalizado.includes('cortijos') || normalizado.includes('caracas')) {
    plantaOrigen = 'C.D. Los Cortijos';
  }

  return { cliente, plantaOrigen };
}

const VIAJES_PROFORMA_MOCK: ViajeProformaItem[] = [
  { idViaje: 'VJ-2410-001', ruta: 'Puerto Cabello → Valencia (Zona Ind.)', fleteBase: 620, peajes: 45, caleta: 80, viaticos: 35 },
  { idViaje: 'VJ-2410-002', ruta: 'La Guaira → Caracas (Catia)', fleteBase: 540, peajes: 30, caleta: 65, viaticos: 25 },
  { idViaje: 'VJ-2410-003', ruta: 'Puerto Cabello → Barquisimeto', fleteBase: 780, peajes: 60, caleta: 90, viaticos: 45 },
  { idViaje: 'VJ-2410-004', ruta: 'Maracay → Barcelona (Complejo Ind.)', fleteBase: 890, peajes: 75, caleta: 95, viaticos: 55 },
  { idViaje: 'VJ-2410-005', ruta: 'Valencia → Maracaibo (Zona Norte)', fleteBase: 1050, peajes: 90, caleta: 110, viaticos: 70 },
  { idViaje: 'VJ-2410-006', ruta: 'Puerto Ordaz → Maturín', fleteBase: 690, peajes: 40, caleta: 75, viaticos: 40 },
  { idViaje: 'VJ-2410-007', ruta: 'Guarenas → Puerto La Cruz', fleteBase: 710, peajes: 55, caleta: 80, viaticos: 45 },
  { idViaje: 'VJ-2410-008', ruta: 'Valencia → Caracas (La Yaguara)', fleteBase: 520, peajes: 40, caleta: 70, viaticos: 35 },
  { idViaje: 'VJ-2410-009', ruta: 'Puerto Cabello → Maracay (San Vicente)', fleteBase: 480, peajes: 35, caleta: 60, viaticos: 30 },
  { idViaje: 'VJ-2410-010', ruta: 'Barquisimeto → Acarigua (Zona Ind.)', fleteBase: 460, peajes: 30, caleta: 55, viaticos: 25 },
  { idViaje: 'VJ-2410-011', ruta: 'La Guaira → Guatire (Castillejo)', fleteBase: 510, peajes: 35, caleta: 65, viaticos: 30 },
  { idViaje: 'VJ-2410-012', ruta: 'Valencia → San Cristóbal', fleteBase: 920, peajes: 85, caleta: 95, viaticos: 65 },
  { idViaje: 'VJ-2410-013', ruta: 'Maracay → Puerto Ordaz (Unare)', fleteBase: 860, peajes: 70, caleta: 85, viaticos: 55 },
  { idViaje: 'VJ-2410-014', ruta: 'Puerto Cabello → Punto Fijo', fleteBase: 740, peajes: 65, caleta: 80, viaticos: 50 },
  { idViaje: 'VJ-2410-015', ruta: 'Caracas → Charallave (Zona Ind.)', fleteBase: 380, peajes: 25, caleta: 50, viaticos: 20 },
  { idViaje: 'VJ-2410-016', ruta: 'Valencia → Barinas', fleteBase: 640, peajes: 55, caleta: 75, viaticos: 45 },
  { idViaje: 'VJ-2410-017', ruta: 'Barquisimeto → Valera', fleteBase: 580, peajes: 50, caleta: 70, viaticos: 35 },
  { idViaje: 'VJ-2410-018', ruta: 'Puerto La Cruz → Cumaná', fleteBase: 440, peajes: 30, caleta: 55, viaticos: 25 },
  { idViaje: 'VJ-2410-019', ruta: 'Guarenas → Los Teques', fleteBase: 390, peajes: 25, caleta: 50, viaticos: 20 },
  { idViaje: 'VJ-2410-020', ruta: 'Maracay → San Juan de los Morros', fleteBase: 420, peajes: 30, caleta: 55, viaticos: 25 },
  { idViaje: 'VJ-2410-021', ruta: 'Puerto Cabello → Caracas (Boleíta)', fleteBase: 590, peajes: 50, caleta: 75, viaticos: 40 },
  { idViaje: 'VJ-2410-022', ruta: 'Valencia → Turmero (Zona Ind.)', fleteBase: 360, peajes: 25, caleta: 50, viaticos: 20 },
  { idViaje: 'VJ-2410-023', ruta: 'Barcelona → El Tigre', fleteBase: 550, peajes: 50, caleta: 70, viaticos: 40 },
  { idViaje: 'VJ-2410-024', ruta: 'La Guaira → Valencia (Los Guayos)', fleteBase: 560, peajes: 45, caleta: 65, viaticos: 35 },
];

function formatearMoneda(monto: number): string {
  return `$${monto.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatearTamanoArchivo(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ProformasRegistroPdf({
  onContinuarConciliacion,
}: ProformasRegistroPdfProps) {
  const [archivoActual, setArchivoActual] = useState<ArchivoProforma>(ARCHIVO_INICIAL);
  const [viajes] = useState<ViajeProformaItem[]>(VIAJES_PROFORMA_MOCK);
  const [busqueda, setBusqueda] = useState('');
  const [arrastrando, setArrastrando] = useState(false);
  const [procesandoPdf, setProcesandoPdf] = useState(false);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const inputArchivoRef = useRef<HTMLInputElement | null>(null);

  const viajesFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) return viajes;
    return viajes.filter(
      (viaje) =>
        viaje.idViaje.toLowerCase().includes(termino) ||
        viaje.ruta.toLowerCase().includes(termino),
    );
  }, [viajes, busqueda]);

  const totalesGenerales = useMemo(() => {
    return viajes.reduce(
      (acc, v) => {
        const total = v.fleteBase + v.peajes + v.caleta + v.viaticos;
        acc.fleteBase += v.fleteBase;
        acc.peajes += v.peajes;
        acc.caleta += v.caleta;
        acc.viaticos += v.viaticos;
        acc.total += total;
        return acc;
      },
      { fleteBase: 0, peajes: 0, caleta: 0, viaticos: 0, total: 0 },
    );
  }, [viajes]);

  const totalesTabla = useMemo(() => {
    return viajesFiltrados.reduce(
      (acc, v) => {
        const total = v.fleteBase + v.peajes + v.caleta + v.viaticos;
        acc.fleteBase += v.fleteBase;
        acc.peajes += v.peajes;
        acc.caleta += v.caleta;
        acc.viaticos += v.viaticos;
        acc.total += total;
        return acc;
      },
      { fleteBase: 0, peajes: 0, caleta: 0, viaticos: 0, total: 0 },
    );
  }, [viajesFiltrados]);

  const procesarArchivoPdf = (file: File) => {
    const esPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (!esPdf) {
      setErrorArchivo('Solo se admiten documentos en formato PDF (.pdf).');
      return;
    }

    setErrorArchivo(null);
    setProcesandoPdf(true);

    window.setTimeout(() => {
      const { cliente, plantaOrigen } = extraerMetadatosDesdePdf(file.name);
      setArchivoActual({
        nombre: file.name,
        tamanoTexto: formatearTamanoArchivo(file.size),
        periodo: 'Período Oct 2024',
        cliente,
        plantaOrigen,
      });
      setProcesandoPdf(false);
    }, 550);
  };

  const handleSeleccionarArchivo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      procesarArchivoPdf(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!arrastrando) setArrastrando(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setArrastrando(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setArrastrando(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      procesarArchivoPdf(file);
    }
  };

  const abrirSelectorPdf = () => {
    inputArchivoRef.current?.click();
  };

  const handleExportarCsv = () => {
    const encabezados = ['ID VIAJE', 'RUTA', 'FLETE BASE', 'PEAJES', 'CALETA', 'VIÁTICOS', 'TOTAL'];
    const filas = viajesFiltrados.map((v) => {
      const total = v.fleteBase + v.peajes + v.caleta + v.viaticos;
      return [
        v.idViaje,
        `"${v.ruta.replace(/"/g, '""')}"`,
        v.fleteBase.toFixed(2),
        v.peajes.toFixed(2),
        v.caleta.toFixed(2),
        v.viaticos.toFixed(2),
        total.toFixed(2),
      ].join(',');
    });

    const contenidoCsv = `\uFEFF${[encabezados.join(','), ...filas].join('\n')}`;
    const blob = new Blob([contenidoCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `${archivoActual.nombre.replace(/\.pdf$/i, '')}_desglose.csv`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
  };

  const hayFiltroActivo = busqueda.trim().length > 0;

  return (
    <div className="@container flex-1 min-w-0 flex flex-col gap-5">
      {/* Encabezado Superior: Breadcrumb, Título y Acciones */}
      <header className="flex flex-col @[700px]:flex-row @[700px]:items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <nav
            aria-label="Ruta de navegación"
            className="flex items-center flex-wrap gap-1.5 text-xs font-medium text-slate-500"
          >
            <span>Finanzas</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Cierre / Facturación de Viajes</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-semibold text-[#EA580C]">Proceso 1</span>
          </nav>

          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Levantamiento de Proformas - Lectura de PDF
          </h1>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleExportarCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-200/90 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={onContinuarConciliacion}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold shadow-xs hover:bg-slate-800 active:bg-slate-950 transition-colors cursor-pointer"
          >
            Continuar a Conciliación
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Fila de Tarjetas Superiores: Carga PDF + Métricas Clave */}
      <section
        aria-label="Carga de documento y resumen de proforma"
        className="grid grid-cols-1 @[560px]:grid-cols-2 @[820px]:grid-cols-[minmax(0,2.65fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4"
      >
        {/* Tarjeta 1: Carga de Documento Proforma (PDF) */}
        <div className="@[560px]:col-span-2 @[820px]:col-span-1 bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex flex-col justify-between gap-3.5 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-[#EA580C] shrink-0" />
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-800 truncate">
                Carga de Documento Proforma (PDF)
              </h2>
            </div>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-100 text-[10px] font-bold uppercase tracking-wider text-blue-600 shrink-0">
              {procesandoPdf ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Procesando OCR
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  Lectura OCR Activa
                </>
              )}
            </span>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={abrirSelectorPdf}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                abrirSelectorPdf();
              }
            }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            aria-label="Cargar o reemplazar documento PDF de proforma"
            className={`rounded-lg border border-dashed px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/40 ${
              arrastrando
                ? 'border-[#EA580C] bg-orange-50/50'
                : 'border-slate-300/90 bg-slate-50/40 hover:border-slate-400/80 hover:bg-slate-50/80'
            }`}
          >
            <input
              ref={inputArchivoRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleSeleccionarArchivo}
              className="hidden"
            />

            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-orange-50 border border-orange-200/70 flex items-center justify-center text-[#EA580C] shrink-0">
                <FileText className="w-5 h-5" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs sm:text-[13px] font-bold text-slate-800 truncate">
                    {archivoActual.nombre}
                  </span>
                  <span className="font-mono text-[10px] font-medium text-slate-500 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded shrink-0">
                    {archivoActual.tamanoTexto}
                  </span>
                </div>

                {errorArchivo ? (
                  <p className="text-[11px] font-medium text-red-600 mt-0.5">
                    {errorArchivo}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    {procesandoPdf
                      ? 'Extrayendo líneas de viaje y costos desde el documento PDF...'
                      : 'Archivo procesado correctamente. Arrastra otro PDF aquí o haz clic para reemplazar.'}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                abrirSelectorPdf();
              }}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors shrink-0 self-start sm:self-center cursor-pointer"
            >
              Cambiar PDF
            </button>
          </div>
        </div>

        {/* Tarjeta 2: Viajes Detectados */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex flex-col justify-between gap-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Viajes Detectados
            </span>
            <Route className="w-4 h-4 text-slate-400 shrink-0" />
          </div>

          <p className="font-mono text-2xl sm:text-[26px] font-bold text-slate-900 tracking-tight leading-none whitespace-nowrap">
            {viajes.length} viajes
          </p>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C] shrink-0" />
            <span className="truncate">100% extraídos sin errores</span>
          </div>
        </div>

        {/* Tarjeta 3: Total Proforma */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex flex-col justify-between gap-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Total Proforma
            </span>
            <Banknote className="w-4 h-4 text-[#EA580C] shrink-0" />
          </div>

          <p className="font-mono text-2xl sm:text-[26px] font-bold text-slate-900 tracking-tight leading-none tabular-nums whitespace-nowrap">
            {formatearMoneda(totalesGenerales.total)}
          </p>

          <p className="text-[11px] text-slate-500 truncate">
            <span className="font-bold text-slate-700">USD</span> · {archivoActual.periodo}
          </p>
        </div>
      </section>

      {/* Tabla Principal: Desglose Automático de Costos por Viaje */}
      <section
        aria-label="Desglose automático de costos por viaje"
        className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col"
      >
        {/* Barra Superior de la Tabla */}
        <div className="px-5 py-3.5 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Desglose Automático de Costos por Viaje
            </h2>
            <span className="font-mono text-[11px] font-medium text-slate-500 bg-slate-100 border border-slate-200/70 px-2 py-0.5 rounded-md shrink-0">
              {hayFiltroActivo
                ? `${viajesFiltrados.length} de ${viajes.length} registros`
                : `${viajes.length} registros`}
            </span>

            {procesandoPdf ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200/70 text-[11px] font-medium text-slate-500 animate-pulse">
                <Loader2 className="w-3 h-3 animate-spin text-[#EA580C]" />
                Detectando cliente y planta...
              </span>
            ) : (
              <>
                <span className="hidden sm:inline-block h-4 w-px bg-slate-200" aria-hidden="true" />
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    title={`Cliente: ${archivoActual.cliente}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-orange-50/80 border border-orange-200/70 text-[11px] text-slate-700"
                  >
                    <Building2 className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Cliente:
                    </span>
                    <span className="font-semibold text-slate-900">
                      {archivoActual.cliente}
                    </span>
                  </span>

                  <span
                    title={`Planta de origen: ${archivoActual.plantaOrigen}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-50 border border-slate-200/80 text-[11px] text-slate-700"
                  >
                    <Factory className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Planta Origen:
                    </span>
                    <span className="font-semibold text-slate-900">
                      {archivoActual.plantaOrigen}
                    </span>
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <ListFilter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Filtrar por ID o ruta..."
              aria-label="Filtrar viajes por ID o ruta"
              className="w-full pl-8 pr-8 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-lg text-slate-700 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#EA580C]/60 focus:ring-2 focus:ring-orange-500/15 transition-all"
            />
            {hayFiltroActivo && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                aria-label="Limpiar filtro"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Contenedor de la Tabla con Encabezado y Pie Fijos */}
        <div className="overflow-x-auto max-h-[388px] overflow-y-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200/80">
              <tr>
                <th
                  scope="col"
                  className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                >
                  ID Viaje
                </th>
                <th
                  scope="col"
                  className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                >
                  Ruta
                </th>
                <th
                  scope="col"
                  className="px-5 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                >
                  Flete Base
                </th>
                <th
                  scope="col"
                  className="px-5 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                >
                  Peajes
                </th>
                <th
                  scope="col"
                  className="px-5 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                >
                  Caleta
                </th>
                <th
                  scope="col"
                  className="px-5 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                >
                  Viáticos
                </th>
                <th
                  scope="col"
                  className="px-5 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                >
                  Total
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 bg-white">
              {viajesFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <p className="text-xs font-semibold text-slate-700">
                      No se encontraron viajes que coincidan con &ldquo;{busqueda}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setBusqueda('')}
                      className="mt-2 text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                    >
                      Limpiar filtro
                    </button>
                  </td>
                </tr>
              ) : (
                viajesFiltrados.map((viaje) => {
                  const totalViaje =
                    viaje.fleteBase + viaje.peajes + viaje.caleta + viaje.viaticos;

                  return (
                    <tr
                      key={viaje.idViaje}
                      className="hover:bg-slate-50/75 transition-colors"
                    >
                      <td className="px-5 py-3 font-mono text-xs font-medium text-slate-600 whitespace-nowrap">
                        {viaje.idViaje}
                      </td>
                      <td className="px-5 py-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                        {viaje.ruta}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatearMoneda(viaje.fleteBase)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatearMoneda(viaje.peajes)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatearMoneda(viaje.caleta)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatearMoneda(viaje.viaticos)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatearMoneda(totalViaje)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            <tfoot className="sticky bottom-0 z-10 bg-slate-50 border-t border-slate-200/90">
              <tr>
                <td
                  colSpan={2}
                  className="px-5 py-3.5 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 whitespace-nowrap"
                >
                  {hayFiltroActivo
                    ? `Totales filtrados (${viajesFiltrados.length} ${viajesFiltrados.length === 1 ? 'viaje' : 'viajes'})`
                    : `Totales Proforma (${viajes.length} viajes)`}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-slate-800 tabular-nums whitespace-nowrap">
                  {formatearMoneda(totalesTabla.fleteBase)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-slate-800 tabular-nums whitespace-nowrap">
                  {formatearMoneda(totalesTabla.peajes)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-slate-800 tabular-nums whitespace-nowrap">
                  {formatearMoneda(totalesTabla.caleta)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-slate-800 tabular-nums whitespace-nowrap">
                  {formatearMoneda(totalesTabla.viaticos)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-xs font-extrabold text-[#EA580C] tabular-nums whitespace-nowrap">
                  {formatearMoneda(totalesTabla.total)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
