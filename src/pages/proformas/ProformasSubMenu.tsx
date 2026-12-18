import { useState, useMemo } from 'react';
import {
  FilePlus2,
  ClipboardCheck,
  ReceiptText,
  ChevronRight,
  TrendingUp,
  Construction,
  type LucideIcon,
} from 'lucide-react';
import ProformasRegistroPdf from './ProformasRegistroPdf';

export type ProformaSubMenuOptionId = 'levantamiento' | 'conciliacion' | 'cierre';

interface OpcionSubMenu {
  id: ProformaSubMenuOptionId;
  numero: number;
  titulo: string;
  descripcionSeleccionada: string;
  estadoResumen: string;
  badgeCorto: string;
  progresoLabel: string;
  progresoPorcentaje: number;
  acentoProgreso: 'orange' | 'emerald';
  estadoColor: 'orange' | 'emerald';
  icono: LucideIcon;
}

const OPCIONES_SUBMENU: OpcionSubMenu[] = [
  {
    id: 'levantamiento',
    numero: 1,
    titulo: 'Levantamiento de Proformas',
    descripcionSeleccionada: 'Carga y homologación de lotes PDF',
    estadoResumen: '14 pendientes',
    badgeCorto: '14 Pendientes',
    progresoLabel: 'Progreso de carga',
    progresoPorcentaje: 68,
    acentoProgreso: 'orange',
    estadoColor: 'orange',
    icono: FilePlus2,
  },
  {
    id: 'conciliacion',
    numero: 2,
    titulo: 'Conciliación de Costos de Viajes',
    descripcionSeleccionada: 'Auditoría de tarifas y recargos',
    estadoResumen: '28 por revisar',
    badgeCorto: '28 Por revisar',
    progresoLabel: 'Auditoría de tarifas',
    progresoPorcentaje: 45,
    acentoProgreso: 'orange',
    estadoColor: 'orange',
    icono: ClipboardCheck,
  },
  {
    id: 'cierre',
    numero: 3,
    titulo: 'Cierre / Facturación',
    descripcionSeleccionada: 'Emisión y control de lotes validados',
    estadoResumen: '9 lotes listos para emitir factura',
    badgeCorto: '9 Listos',
    progresoLabel: 'Lotes validados',
    progresoPorcentaje: 92,
    acentoProgreso: 'emerald',
    estadoColor: 'emerald',
    icono: ReceiptText,
  },
];

function obtenerPeriodoActual(): string {
  const fecha = new Date();
  const mes = fecha.toLocaleDateString('es-VE', { month: 'short' }).replace('.', '');
  const mesCapitalizado = mes.charAt(0).toUpperCase() + mes.slice(1);
  return `Período ${mesCapitalizado} ${fecha.getFullYear()}`;
}

interface VistaModuloPendienteProps {
  titulo: string;
  descripcion: string;
  icono: LucideIcon;
}

function VistaModuloPendiente({ titulo, descripcion, icono: Icono }: VistaModuloPendienteProps) {
  return (
    <div className="flex-1 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8 flex items-center justify-center min-h-[480px]">
      <div className="text-center max-w-md space-y-4">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF6B00]">
          <Icono className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">{titulo}</h2>
        <p className="text-sm text-slate-500 leading-relaxed">{descripcion}</p>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 border border-orange-200/80 text-xs font-semibold text-orange-700">
          <Construction className="w-3.5 h-3.5 text-[#FF6B00]" />
          Módulo listo para integración
        </div>
      </div>
    </div>
  );
}

export default function ProformasSubMenu() {
  const [opcionActiva, setOpcionActiva] = useState<ProformaSubMenuOptionId>('levantamiento');
  const periodoActual = useMemo(() => obtenerPeriodoActual(), []);

  const renderContenidoDerecho = () => {
    switch (opcionActiva) {
      case 'levantamiento':
        return (
          <ProformasRegistroPdf
            onContinuarConciliacion={() => setOpcionActiva('conciliacion')}
          />
        );
      case 'conciliacion':
        return (
          <VistaModuloPendiente
            titulo="Conciliación de Costos de Viajes"
            descripcion="Audita tarifas aplicadas, peajes, caletas y diferencias entre viajes programados y proformas cargadas antes del cierre."
            icono={ClipboardCheck}
          />
        );
      case 'cierre':
        return (
          <VistaModuloPendiente
            titulo="Cierre / Facturación"
            descripcion="Consolida los lotes validados y genera el cierre financiero y facturación definitiva de los viajes del período."
            icono={ReceiptText}
          />
        );
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-[calc(100vh-8rem)] items-stretch">
      {/* Panel Izquierdo: Submenú de Cierre / Facturación de Viajes */}
      <aside
        aria-label="Submenú de Cierre y Facturación de Viajes"
        className="w-full lg:w-[350px] xl:w-[375px] shrink-0 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between gap-6"
      >
        <div className="space-y-5">
          {/* Encabezado del Módulo */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
                Módulo Financiero
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70 whitespace-nowrap">
                {periodoActual}
              </span>
            </div>

            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight leading-snug">
              Cierre / Facturación de Viajes
            </h1>

            <p className="text-xs text-slate-500 leading-relaxed">
              Seleccione una etapa del flujo para gestionar lotes y documentos.
            </p>
          </div>

          {/* Lista de Opciones del Submenú */}
          <nav className="space-y-3" aria-label="Etapas del flujo de facturación">
            {OPCIONES_SUBMENU.map((opcion) => {
              const Icono = opcion.icono;
              const estaActiva = opcionActiva === opcion.id;

              return (
                <button
                  key={opcion.id}
                  type="button"
                  onClick={() => setOpcionActiva(opcion.id)}
                  aria-current={estaActiva ? 'page' : undefined}
                  className={`group w-full text-left rounded-2xl p-4 transition-all duration-200 cursor-pointer border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2 ${
                    estaActiva
                      ? 'bg-gradient-to-r from-[#FF6600] to-[#FF7A00] border-[#FF6600] text-white shadow-lg shadow-orange-500/30'
                      : 'bg-white border-slate-200/90 hover:border-orange-300 hover:bg-orange-50/30 hover:shadow-xs text-slate-900'
                  }`}
                >
                  {/* Fila superior: Icono, Título y Badge/Chevron */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          estaActiva
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 group-hover:bg-orange-100/80 group-hover:text-[#EA580C]'
                        }`}
                      >
                        <Icono className="w-5 h-5" />
                      </div>

                      <div className="min-w-0">
                        <p
                          className={`text-sm font-bold leading-snug ${
                            estaActiva ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {estaActiva ? `${opcion.numero}. ${opcion.titulo}` : opcion.titulo}
                        </p>
                        <p
                          className={`text-xs mt-0.5 leading-snug ${
                            estaActiva
                              ? 'text-white/90 font-normal'
                              : opcion.estadoColor === 'emerald'
                                ? 'text-emerald-700 font-semibold'
                                : 'text-[#EA580C] font-semibold'
                          }`}
                        >
                          {estaActiva ? opcion.descripcionSeleccionada : opcion.estadoResumen}
                        </p>
                      </div>
                    </div>

                    {estaActiva ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white text-[#EA580C] text-[11px] font-bold shadow-xs shrink-0 whitespace-nowrap">
                        {opcion.badgeCorto}
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#FF6600] group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                    )}
                  </div>

                  {/* Barra de Progreso */}
                  <div className="mt-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span
                        className={`font-medium ${
                          estaActiva ? 'text-white/90' : 'text-slate-500'
                        }`}
                      >
                        {opcion.progresoLabel}
                      </span>
                      <span
                        className={`font-bold ${
                          estaActiva
                            ? 'text-white'
                            : opcion.acentoProgreso === 'emerald'
                              ? 'text-emerald-700'
                              : 'text-slate-700'
                        }`}
                      >
                        {opcion.progresoPorcentaje}%
                      </span>
                    </div>

                    <div
                      className={`h-1.5 w-full rounded-full overflow-hidden ${
                        estaActiva ? 'bg-white/25' : 'bg-slate-100'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          estaActiva
                            ? 'bg-white'
                            : opcion.acentoProgreso === 'emerald'
                              ? 'bg-emerald-700'
                              : 'bg-[#FF6600]'
                        }`}
                        style={{ width: `${opcion.progresoPorcentaje}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Resumen Financiero del Período (Parte Inferior) */}
        <div className="bg-slate-50/90 border border-slate-200/80 rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Resumen Financiero del Período
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>

          <p className="text-2xl font-extrabold text-slate-900 tracking-tight mt-1.5">
            $64,200.00
          </p>

          <div className="flex items-center justify-between gap-2 mt-1">
            <span className="text-xs font-semibold text-emerald-700">facturados</span>
            <span className="text-[11px] font-medium text-slate-500">+12.4% vs mes ant.</span>
          </div>
        </div>
      </aside>

      {/* Panel Derecho: Contenido dinámico según la opción seleccionada */}
      <section className="flex-1 min-w-0 flex flex-col">
        {renderContenidoDerecho()}
      </section>
    </div>
  );
}
