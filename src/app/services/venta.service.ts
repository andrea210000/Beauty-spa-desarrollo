import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environments';

export interface MetodoPago {
  idMetodoPago: number;
  nombreMetodo: string;
}

export interface VentaItem {
  idProducto: number;
  cantidad: number;
}

export interface DatosTarjeta {
  titular: string;
  numero: string;
  vencimiento: string;
  cvv: string;
}

export interface VentaCreate {
  idMetodoPago: number;
  items: VentaItem[];
  comprobante?: string | null;
  tarjeta?: DatosTarjeta | null;
}

export interface VentaDetalle {
  idProducto: number;
  producto: string;
  medida: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface VentaResponse {
  idVenta: number;
  fecha: string;
  subtotal: number;
  impuestos: number;
  envio: number;
  total: number;
  metodoPago: string;
  detalle: VentaDetalle[];
}

export interface VentaCreada {
  mensaje: string;
  idVenta: number;
  subtotal: number;
  impuestos: number;
  envio: number;
  total: number;
}

@Injectable({ providedIn: 'root' })
export class VentaService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  metodosPago(): Observable<MetodoPago[]> {
    return this.http.get<MetodoPago[]>(`${this.apiUrl}api/Venta/MetodosPago`);
  }

  crearVenta(data: VentaCreate): Observable<VentaCreada> {
    return this.http.post<VentaCreada>(`${this.apiUrl}api/Venta/CrearVenta`, data);
  }

  misVentas(): Observable<VentaResponse[]> {
    return this.http.get<VentaResponse[]>(`${this.apiUrl}api/Venta/MisVentas`);
  }
}
