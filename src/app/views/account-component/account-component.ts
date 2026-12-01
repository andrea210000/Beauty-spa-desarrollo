import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { SessionService } from '../../services/session.service';
import { ClienteService, MiPerfil } from '../../services/cliente.service';
import { CitaService, Cita } from '../../services/cita.service';
import { VentaResponse, VentaService } from '../../services/venta.service';

const AVATAR_KEY = 'beauty_avatar';

type Seccion = 'datos' | 'citas' | 'compras' | 'seguridad';

@Component({
  selector: 'app-account-component',
  standalone: true,
  imports: [CommonModule, FormsModule, ToastModule],
  providers: [MessageService],
  templateUrl: './account-component.html',
  styleUrls: ['./account-component.css'],
})
export class AccountComponent implements OnInit {

  private router = inject(Router);
  private messageService = inject(MessageService);
  private clienteService = inject(ClienteService);
  private citaService = inject(CitaService);
  private ventaService = inject(VentaService);
  public session = inject(SessionService);

  perfil = signal<MiPerfil | null>(null);
  citas = signal<Cita[]>([]);
  compras = signal<VentaResponse[]>([]);
  cargando = signal(true);
  seccion = signal<Seccion>('datos');
  guardando = signal(false);
  cambiandoPass = signal(false);
  compraExpandida = signal<number | null>(null);

  form = { nombres: '', apellidos: '', correo: '', telefono: '' };
  passForm = { actual: '', nueva: '', confirmar: '' };
  foto = signal<string | null>(this.leerFoto());

  ngOnInit(): void {
    this.cargarPerfil();
    this.cargarCitas();
    this.cargarCompras();
  }

  private cargarPerfil(): void {
    this.clienteService.miPerfil().subscribe({
      next: (perfil) => {
        this.perfil.set(perfil);
        this.form = { nombres: perfil.nombres, apellidos: perfil.apellidos, correo: perfil.correo, telefono: perfil.telefono ?? '' };
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.messageService.add({ severity: 'error', summary: 'No pudimos cargar tu cuenta', detail: 'Cierra sesión y vuelve a entrar', life: 4000 });
      },
    });
  }

  guardarPerfil(): void {
    if (!this.form.nombres.trim() || !this.form.apellidos.trim() || !this.form.correo.trim()) {
      this.messageService.add({ severity: 'warn', summary: 'Campos obligatorios', detail: 'Nombres, apellidos y correo no pueden quedar vacíos', life: 3000 });
      return;
    }
    if (!this.form.correo.includes('@')) {
      this.messageService.add({ severity: 'warn', summary: 'Correo inválido', detail: 'Escribe un correo con @', life: 3000 });
      return;
    }
    this.guardando.set(true);
    this.clienteService.actualizarMiPerfil(this.form).subscribe({
      next: (res) => {
        this.guardando.set(false);
        const actual = this.perfil();
        if (actual) this.perfil.set({ ...actual, ...this.form });
        this.messageService.add({ severity: 'success', summary: 'Perfil actualizado', detail: res.mensaje, life: 3000 });
      },
      error: (err) => {
        this.guardando.set(false);
        this.messageService.add({ severity: 'error', summary: 'No se pudo guardar', detail: err.error?.mensaje ?? 'Intenta de nuevo', life: 4000 });
      },
    });
  }

  cambiarPassword(): void {
    const { actual, nueva, confirmar } = this.passForm;
    if (!actual || !nueva || !confirmar) { this.messageService.add({ severity: 'warn', summary: 'Campos incompletos', detail: 'Escribe los tres campos de contraseña', life: 3000 }); return; }
    if (nueva.length < 6) { this.messageService.add({ severity: 'warn', summary: 'Contraseña muy corta', detail: 'La nueva contraseña debe tener al menos 6 caracteres', life: 3000 }); return; }
    if (nueva !== confirmar) { this.messageService.add({ severity: 'warn', summary: 'Las contraseñas no coinciden', detail: 'Revisa la confirmación', life: 3000 }); return; }
    this.cambiandoPass.set(true);
    this.clienteService.cambiarPassword({ contrasenaActual: actual, contrasenaNueva: nueva }).subscribe({
      next: (res) => { this.cambiandoPass.set(false); this.passForm = { actual: '', nueva: '', confirmar: '' }; this.messageService.add({ severity: 'success', summary: 'Contraseña cambiada', detail: res.mensaje, life: 3000 }); },
      error: (err) => { this.cambiandoPass.set(false); this.messageService.add({ severity: 'error', summary: 'No se pudo cambiar', detail: err.error?.mensaje ?? 'Intenta de nuevo', life: 4000 }); },
    });
  }

  private cargarCitas(): void {
    this.citaService.misCitas().subscribe({ next: (c) => this.citas.set(c), error: () => this.citas.set([]) });
  }
  private cargarCompras(): void {
    this.ventaService.misVentas().subscribe({ next: (v) => this.compras.set(v), error: () => this.compras.set([]) });
  }

  cancelar(cita: Cita): void {
    if (!this.puedeCancelar(cita)) return;
    this.citaService.cancelarCita(cita.idCita).subscribe({
      next: () => { this.messageService.add({ severity: 'info', summary: 'Cita cancelada', detail: 'Tu cita fue cancelada', life: 3000 }); this.cargarCitas(); },
      error: (err) => this.messageService.add({ severity: 'error', summary: 'No se pudo cancelar', detail: err.error?.mensaje ?? 'Intenta de nuevo', life: 3500 }),
    });
  }

  puedeCancelar(c: Cita): boolean { return c.idEstado === 4 || c.idEstado === 5; }
  claseEstado(id: number): string {
    if (id === 4) return 'bg-amber-100 text-amber-800';
    if (id === 5) return 'bg-blue-100 text-blue-800';
    if (id === 6) return 'bg-green-100 text-green-800';
    if (id === 7) return 'bg-red-100 text-red-700';
    return 'bg-gray-100 text-gray-700';
  }
  nombresServicios(c: Cita): string { return (c.servicios ?? []).map((s) => s.nombre).join(', ') || 'Sin servicios'; }
  toggleCompra(idVenta: number): void {
    this.compraExpandida.update((actual) => (actual === idVenta ? null : idVenta));
  }

  metodoCompra(v: VentaResponse): string {
    if (v.metodoPago.includes('TRANSFERENCIA')) return 'TRANSFERENCIA';
    return v.metodoPago.replaceAll('_', ' ');
  }

  private datosPedido(v: VentaResponse): { codigoEnvio: string; comprobante: string | null } {
    const raw = localStorage.getItem('beauty_pedidos') ?? '{}';
    const pedidos = JSON.parse(raw) as Record<string, { codigoEnvio: string; comprobante: string | null }>;
    return pedidos[String(v.idVenta)] ?? {
      codigoEnvio: this.codigoEnvioGenerado(v.idVenta, v.fecha),
      comprobante: this.metodoCompra(v) === 'TRANSFERENCIA' ? `TRF-${v.idVenta}` : null,
    };
  }

  codigoEnvio(v: VentaResponse): string {
    return this.datosPedido(v).codigoEnvio;
  }

  comprobante(v: VentaResponse): string | null {
    return this.datosPedido(v).comprobante;
  }

  private codigoEnvioGenerado(idVenta: number, fecha: string): string {
    const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const numero = String(idVenta).padStart(6, '0');
    const sufijo = numero.split('').map((n) => letras[Number(n) % letras.length]).join('');
    return `BSP-${new Date(fecha).getFullYear()}-${sufijo}`;
  }

  fechaEntrega(v: VentaResponse): Date {
    const fecha = new Date(v.fecha);
    fecha.setDate(fecha.getDate() + 4);
    return fecha;
  }

  formatearFecha(fecha: Date | string): string {
    return new Date(fecha).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  currencyFormat(v: number): string { return `$${v.toLocaleString('es-CO')}`; }
  setSeccion(s: Seccion): void { this.seccion.set(s); }
  agendar(): void { this.router.navigate(['/schedule']); }
  irTienda(): void { this.router.navigate(['/our-products']); }
  irAlLogin(): void { this.router.navigate(['/login']); }
  cerrarSesion(): void { this.session.cerrarSesion(); }

  iniciales(): string {
    const p = this.perfil();
    if (!p) return 'BS';
    return `${p.nombres?.[0] ?? ''}${p.apellidos?.[0] ?? ''}`.toUpperCase() || 'BS';
  }

  alElegirFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result);
      this.foto.set(value);
      localStorage.setItem(AVATAR_KEY, value);
    };
    reader.readAsDataURL(file);
  }
  quitarFoto(): void { this.foto.set(null); localStorage.removeItem(AVATAR_KEY); }
  private leerFoto(): string | null { return localStorage.getItem(AVATAR_KEY); }
}
