import api from './api';

export interface ConductorResumen {
  idConductor: string;
  nombreCompleto: string;
  telefono: string;
  vehiculoHabitual?: string | null;
  placaVehiculoHabitual?: string | null;
  estado?: string;
}

export interface PuntoResumen {
  idPunto: string;
  codigoPuntoc: string;
  nombreSede: string;
  ciudad: string;
  estado?: string;
  idCliente?: string;
}

export interface ColisionDetalle {
  idOrden: string;
  estadoOrden: string;
  fechaProgramadaCarga?: string;
  conductorAsignado?: string | null;
  fisico?: boolean;
}

export interface ClienteDetectado {
  idCliente: string;
  razonSocial: string;
  nombreComercial?: string | null;
  rif?: string | null;
}

export interface TripItem {
  id: string;
  nroTransporte: string;
  idRuta?: string | null;
  nombreRuta?: string | null;
  sinRuta?: boolean;
  origenSalida: {
    codigo: string;
    nombre: string;
    idPunto?: string | null;
    idCliente?: string | null;
    clienteNombre?: string | null;
    clienteRif?: string | null;
  };
  destinoLlegada: {
    codigo: string;
    nombre: string;
    idPunto?: string | null;
  };
  fechaProgramadaCarga: string;
  horaProgramadaCarga: string;
  fechaEntregaEstimada: string;
  horaEntregaEstimada: string;
  conductorAsignado?: ConductorResumen | null;
  idConductor?: string | null;
  nroRetorno?: string;
  puntoRegreso?: string;
  estadoPendienteChofer?: boolean;
  observacion?: string;
  observaciones?: string;
  yaExiste: boolean;
  colision: boolean;
  colisionDetalle?: ColisionDetalle | null;
  seleccionado?: boolean;
  prioridad?: string | null;
  fisico?: boolean;
  registradoEnSesion?: boolean;
}

export interface SchedulePreviewResponse {
  nombreArchivo: string;
  totalViajes: number;
  colisiones: number;
  sinRuta?: number;
  nuevos: number;
  todosExisten: boolean;
  clienteDetectado?: ClienteDetectado | null;
  trips: TripItem[];
  conductoresDisponibles: ConductorResumen[];
  puntosDisponibles: PuntoResumen[];
}

export interface ConfirmScheduleResponse {
  success: boolean;
  message: string;
  guardados: number;
  omitidosPorColision: number;
  omitidosSinRuta?: number;
  viajesSinRuta?: Array<{ nroTransporte: string; origen: string; destino: string }>;
  guias?: any[];
}

export interface GuiaProgramada {
  idOrden: string;
  nroTransporte: string | null;
  idCliente: string;
  idRuta: string;
  idPuntoOrigen: string;
  idPuntoDestino: string;
  idVehiculoMotriz: string | null;
  idAcoplado: string | null;
  idConductor: string | null;
  fechaProgramadaCarga: string;
  fechaSalidaReal: string | null;
  fechaEntregaEstimada: string;
  fechaEntregaReal: string | null;
  moneda: string;
  montoFleteCliente: number | string;
  montoAnticipoConductor: number | string;
  montoGasoil?: number | string | null;
  estadoFacturacion: string;
  fechaFacturacion?: string | null;
  nroFactura?: string | null;
  estadoOrden: string;
  prioridad?: string | null;
  fisico: boolean;
  observaciones: string | null;
  cliente?: {
    idCliente: string;
    razonSocial: string;
    nombreComercial?: string | null;
    rif: string;
    porcentajeTab?: number | string;
    porcentaje241?: number | string;
  };
  puntoOrigen?: {
    idPunto: string;
    codigoPuntoc: string;
    nombreSede: string;
    ciudad: string;
    estado: string;
  };
  puntoDestino?: {
    idPunto: string;
    codigoPuntoc: string;
    nombreSede: string;
    ciudad: string;
    estado: string;
  };
  ruta?: {
    idRuta: string;
    nombreRuta: string;
    distanciaKm: number | string;
    montoTarifa: number | string;
    moneda?: string;
    rutaPeajes?: Array<{
      idRutaPeaje: string;
      idRuta: string;
      nombrePeaje: string;
      costo: number | string;
      activo: boolean;
    }>;
    rutaRecargos?: RutaRecargoItem[];
  };
  conductor?: {
    idConductor: string;
    cedulaIdentidad?: string;
    nombres: string;
    apellidos: string;
    fechaIngreso?: string | null;
    fechaCreacion?: string | null;
    telefono: string;
    foto?: string | null;
    banco?: string | null;
    nroCuenta?: string | null;
    pagoMovil?: string | null;
    alicuotaIslr?: number | string;
    idVehiculoHabitual?: string | null;
    vehiculoHabitual?: {
      idVehiculo: string;
      placa: string;
      marca: string;
      modelo: string;
      idAcopladoActual?: string | null;
    } | null;
  } | null;
  vehiculoMotriz?: {
    idVehiculo: string;
    placa: string;
    marca: string;
    modelo: string;
    clasificacion?: {
      idClasificacion: number;
      nombreClasificacion: string;
    } | null;
  } | null;
  acoplado?: {
    idVehiculo: string;
    placa: string;
    marca: string;
    modelo: string;
    clasificacion?: {
      idClasificacion: number;
      nombreClasificacion: string;
    } | null;
  } | null;
  guiasViajesRecargos?: GuiaViajeRecargoItem[];
}

export interface RutaRecargoItem {
  idRecargo: string;
  idRuta: string;
  concepto: string;
  tipoCalculo: string;
  valor: number | string;
  moneda?: 'Bs' | 'USD';
}

export interface GuiaViajeRecargoItem {
  idViajeRecargo: string;
  idOrden: string;
  idRecargo?: string | null;
  monto: number | string;
  estado: 'Pendiente' | 'Procesado' | 'Rechazado';
  idProformaRecargo?: string | null;
  observaciones?: string | null;
  fechaCreacion?: string;
  fechaActualizacion?: string;
  recargo?: RutaRecargoItem | null;
}

export interface RecargosCatalogoResponse {
  generales: Array<{
    idRecargo: string;
    concepto: string;
    tipoCalculo: string;
    valor: number | string;
    moneda?: 'Bs' | 'USD';
  }>;
  deRuta: RutaRecargoItem[];
}

export const programacionService = {
  /**
   * Sube el archivo PDF que emite el cliente y obtiene la previsualización
   * con validación de colisiones contra guias_viajes.
   */
  async subirPdfPrograma(file: File): Promise<SchedulePreviewResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post<SchedulePreviewResponse>('/schedules/preview', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  },

  /**
   * Confirma e ingesta en BD los viajes seleccionados que no presenten colisión.
   */
  async confirmarProgramacion(trips: TripItem[], idCliente?: string): Promise<ConfirmScheduleResponse> {
    const response = await api.post<ConfirmScheduleResponse>('/schedules/confirm', { trips, idCliente });
    return response.data;
  },

  /**
   * Obtiene los viajes programados de la tabla guias_viajes según filtros.
   */
  async getGuiasProgramadas(params: {
    idCliente?: string;
    fechaInicio?: string;
    fechaFin?: string;
    estadoOrden?: string;
    fisico?: boolean | string;
  }): Promise<GuiaProgramada[]> {
    const response = await api.get<GuiaProgramada[]>('/schedules/programados', { params });
    return response.data;
  },

  /**
   * Asigna o desasigna un conductor a un viaje en guias_viajes,
   * registrando también su vehículo motriz y su acoplado actual (id_acoplado_actual de vehiculos).
   */
  async asignarConductor(
    idOrden: string,
    idConductor: string | null,
    idVehiculoMotriz?: string | null,
    idAcoplado?: string | null,
    actualizarPrioridad?: boolean,
  ): Promise<GuiaProgramada> {
    const response = await api.patch<GuiaProgramada>('/schedules/asignar-conductor', {
      idOrden,
      idConductor,
      ...(idVehiculoMotriz !== undefined ? { idVehiculoMotriz } : {}),
      ...(idAcoplado !== undefined ? { idAcoplado } : {}),
      ...(actualizarPrioridad !== undefined ? { actualizarPrioridad } : {}),
    });
    return response.data;
  },

  /**
   * Asigna recursos (vehículo motriz, acoplado y/o conductor) a un viaje.
   */
  async asignarRecursos(params: {
    idOrden: string;
    idVehiculoMotriz?: string | null;
    idAcoplado?: string | null;
    idConductor?: string | null;
  }): Promise<GuiaProgramada> {
    const response = await api.patch<GuiaProgramada>('/schedules/asignar-recursos', params);
    return response.data;
  },

  /**
   * Genera la plancha creando un viaje de retorno debajo del viaje inicial.
   */
  async crearViajeRetorno(params: {
    idOrdenOrigen: string;
    nroTransporte: string;
    idPuntoDestino?: string;
    fechaProgramadaCarga?: string;
    montoFlete?: number;
    observaciones?: string;
  }): Promise<GuiaProgramada> {
    const response = await api.post<GuiaProgramada>('/schedules/crear-retorno', params);
    return response.data;
  },

  /**
   * Actualiza los datos de una plancha de retorno existente en guias_viajes.
   */
  async actualizarViajeRetorno(params: {
    idOrden: string;
    nroTransporte: string;
    idPuntoDestino?: string;
    montoFlete?: number;
    observaciones?: string;
  }): Promise<GuiaProgramada> {
    const response = await api.patch<GuiaProgramada>('/schedules/actualizar-retorno', params);
    return response.data;
  },

  /**
   * Elimina una plancha de retorno no facturada de guias_viajes.
   */
  async eliminarViajeRetorno(idOrden: string): Promise<{ success: boolean; idOrden: string; nroTransporte?: string | null }> {
    const response = await api.delete<{ success: boolean; idOrden: string; nroTransporte?: string | null }>(
      `/schedules/retorno/${idOrden}`,
    );
    return response.data;
  },

  /**
   * Obtiene los recargos guardados de una guía en guias_viajes_recargos.
   */
  async getRecargosViaje(idOrden: string): Promise<GuiaViajeRecargoItem[]> {
    const response = await api.get<GuiaViajeRecargoItem[]>(`/schedules/${idOrden}/recargos`);
    return response.data;
  },

  /**
   * Guarda / sincroniza los recargos aplicados a un viaje en guias_viajes_recargos.
   */
  async guardarRecargosViaje(
    idOrden: string,
    recargos: Array<{
      idViajeRecargo?: string;
      idRecargo?: string | null;
      idProformaRecargo?: string | null;
      concepto?: string;
      monto: number | string;
      moneda?: 'Bs' | 'USD';
      observaciones?: string | null;
      estado?: 'Pendiente' | 'Procesado' | 'Rechazado';
    }>,
  ): Promise<GuiaViajeRecargoItem[]> {
    const response = await api.post<GuiaViajeRecargoItem[]>(`/schedules/${idOrden}/recargos`, { recargos });
    return response.data;
  },

  /**
   * Elimina un recargo individual de guias_viajes_recargos.
   */
  async eliminarRecargoViaje(idViajeRecargo: string): Promise<void> {
    await api.delete(`/schedules/recargos/${idViajeRecargo}`);
  },

  /**
   * Obtiene el catálogo de recargos disponibles (rutas_recargos y recargos_generales).
   */
  async getCatalogoRecargos(idRuta?: string): Promise<RecargosCatalogoResponse> {
    const response = await api.get<RecargosCatalogoResponse>('/schedules/recargos-catalogo', {
      params: idRuta ? { idRuta } : undefined,
    });
    return response.data;
  },

  /**
   * Libera todas las asignaciones programadas de un conductor.
   */
  async liberarConductor(
    idConductor: string,
    actualizarPrioridad?: boolean,
  ): Promise<{ count: number; prioridad?: string | null }> {
    const response = await api.patch<{ count: number; prioridad?: string | null }>(
      `/schedules/liberar-conductor/${idConductor}`,
      actualizarPrioridad !== undefined ? { actualizarPrioridad } : undefined,
    );
    return response.data;
  },

  /**
   * Actualiza las observaciones de una orden de viaje en guias_viajes.
   */
  async actualizarObservacion(
    idOrden: string,
    observaciones: string | null,
    actualizarPrioridad?: boolean,
  ): Promise<GuiaProgramada> {
    const response = await api.patch<GuiaProgramada>('/schedules/actualizar-observacion', {
      idOrden,
      observaciones,
      ...(actualizarPrioridad !== undefined ? { actualizarPrioridad } : {}),
    });
    return response.data;
  },

  /**
   * Actualiza el estado físico de una orden de viaje en guias_viajes (documento físico en mano / recibido).
   */
  async actualizarFisico(
    idOrden: string,
    fisico: boolean,
    actualizarPrioridad?: boolean,
  ): Promise<GuiaProgramada> {
    const response = await api.patch<GuiaProgramada>('/schedules/actualizar-fisico', {
      idOrden,
      fisico,
      ...(actualizarPrioridad !== undefined ? { actualizarPrioridad } : {}),
    });
    return response.data;
  },

  /**
   * Actualiza los campos monto_anticipo_conductor y (opcionalmente) monto_gasoil de una orden de viaje en guias_viajes.
   */
  async actualizarAnticipo(
    idOrden: string,
    montoAnticipoConductor: number,
    moneda?: 'Bs' | 'USD',
    montoGasoil?: number,
  ): Promise<GuiaProgramada> {
    const response = await api.patch<GuiaProgramada>('/schedules/actualizar-anticipo', {
      idOrden,
      montoAnticipoConductor,
      moneda,
      ...(montoGasoil !== undefined ? { montoGasoil } : {}),
    });
    return response.data;
  },

  /**
   * Actualiza el estado de facturación, fecha de facturación y número de factura de una orden de viaje en guias_viajes.
   */
  async actualizarFacturacion(
    idOrden: string,
    estadoFacturacion: 'Sin_Facturar' | 'Facturado' | 'Cobrado',
    fechaFacturacion: string | null,
    nroFactura?: string | null,
  ): Promise<GuiaProgramada> {
    const response = await api.patch<GuiaProgramada>('/schedules/actualizar-facturacion', {
      idOrden,
      estadoFacturacion,
      fechaFacturacion,
      nroFactura: nroFactura ?? null,
    });
    return response.data;
  },

  /**
   * Cancela una orden de viaje estableciendo estadoOrden a Cancelado y guardando observación.
   */
  async cancelarViaje(
    idOrden: string,
    observacion?: string,
    actualizarPrioridad?: boolean,
  ): Promise<GuiaProgramada> {
    const response = await api.patch<GuiaProgramada>('/schedules/cancelar-viaje', {
      idOrden,
      observacion,
      ...(actualizarPrioridad !== undefined ? { actualizarPrioridad } : {}),
    });
    return response.data;
  },
};
