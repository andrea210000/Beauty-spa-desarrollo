import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environments';

export interface Resena {
  idResena: number;
  calificacion: number;
  comentario: string;
  fecha: string;
  nombreCliente: string;
  iniciales: string;
  idServicio?: number | null;
  servicioNombre?: string | null;
  idProducto?: number | null;
  productoNombre?: string | null;
}

export interface ResumenItemResena { id: number; promedio: number; total: number; }
export interface ResumenResenas {
  promedioGeneral: number;
  total: number;
  servicios: ResumenItemResena[];
  productos: ResumenItemResena[];
}

export interface CrearResenaPayload {
  idServicio?: number | null;
  idProducto?: number | null;
  calificacion: number;
  comentario: string;
}

@Injectable({ providedIn: 'root' })
export class ResenaService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  obtenerRecientes(take = 6): Observable<Resena[]> { return this.http.get<Resena[]>(`${this.apiUrl}api/Resena/Recientes?take=${take}`); }
  obtenerResumen(): Observable<ResumenResenas> { return this.http.get<ResumenResenas>(`${this.apiUrl}api/Resena/Resumen`); }
  porServicio(idServicio: number): Observable<Resena[]> { return this.http.get<Resena[]>(`${this.apiUrl}api/Resena/Servicio/${idServicio}`); }
  porProducto(idProducto: number): Observable<Resena[]> { return this.http.get<Resena[]>(`${this.apiUrl}api/Resena/Producto/${idProducto}`); }
  crear(payload: CrearResenaPayload): Observable<Resena> { return this.http.post<Resena>(`${this.apiUrl}api/Resena`, payload); }
}
