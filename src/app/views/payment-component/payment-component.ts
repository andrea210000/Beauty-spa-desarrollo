import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { CartService } from '../../services/cart';
import { MetodoPago, VentaService } from '../../services/venta.service';
import { SessionService } from '../../services/session.service';

interface ConfirmacionCompra {
  idVenta: number;
  codigoEnvio: string;
  fecha: Date;
  fechaEntrega: Date;
  metodoPago: string;
  subtotal: number;
  impuestos: number;
  envio: number;
  total: number;
  correo: string;
  comprobante?: string | null;
  items: { nombre: string; cantidad: number; precioUnitario: number; subtotal: number; medida: string }[];
}

@Component({
  selector: 'app-payment-component',
  standalone: true,
  imports: [CommonModule, FormsModule, ToastModule],
  providers: [MessageService],
  templateUrl: './payment-component.html',
  styleUrl: './payment-component.css',
})
export class PaymentComponent implements OnInit {
  cartService = inject(CartService);
  private ventaService = inject(VentaService);
  private session = inject(SessionService);
  private router = inject(Router);
  private messageService = inject(MessageService);

  metodos = signal<MetodoPago[]>([]);
  cargandoMetodos = signal(false);
  procesando = signal(false);
  confirmacion = signal<ConfirmacionCompra | null>(null);
  mostrarRecibo = signal(false);
  mostrarRefund = signal(false);

  metodoSeleccionado: number | null = null;
  tarjeta = { titular: '', numero: '', vencimiento: '', cvv: '' };
  comprobante = '';

  metodosOnline = computed(() => {
    const permitidos = new Set([2, 6, 7]);
    return this.metodos().filter((m) => permitidos.has(m.idMetodoPago));
  });

  ngOnInit(): void {
    if (!this.session.logueado) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/payment' } });
      return;
    }
    this.cargarMetodos();
  }

  cargarMetodos(): void {
    this.cargandoMetodos.set(true);
    this.ventaService.metodosPago().subscribe({
      next: (m) => {
        const permitidos = new Set([2, 6, 7]);
        const online = m.filter((x) => permitidos.has(x.idMetodoPago));
        this.metodos.set(online);
        this.metodoSeleccionado = online[0]?.idMetodoPago ?? null;
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los métodos de pago', life: 3500 }),
      complete: () => this.cargandoMetodos.set(false),
    });
  }

  esTarjeta(id: number | null): boolean {
    return id === 2 || id === 6;
  }

  esTransferencia(id: number | null): boolean {
    return id === 7;
  }

  nombreMetodo(id: number | null): string {
    return this.metodos().find((m) => m.idMetodoPago === id)?.nombreMetodo.replaceAll('_', ' ') ?? 'Método de pago';
  }

  seleccionarMetodo(id: number): void {
    this.metodoSeleccionado = id;
  }

  currency(valor: number): string {
    return `$${valor.toLocaleString('es-CO')}`;
  }

  formatearFecha(fecha: Date): string {
    return fecha.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  private codigoEnvio(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let rand = '';
    for (let i = 0; i < 6; i++) rand += chars[Math.floor(Math.random() * chars.length)];
    return `BSP-${new Date().getFullYear()}-${rand}`;
  }

  private fechaEntrega(): Date {
    const d = new Date();
    d.setDate(d.getDate() + 4);
    return d;
  }

  pagar(): void {
    if (this.procesando() || this.confirmacion()) return;
    if (this.cartService.items().length === 0) {
      this.messageService.add({ severity: 'warn', summary: 'Carrito vacío', detail: 'Agrega productos antes de pagar', life: 3000 });
      return;
    }
    if (!this.metodoSeleccionado) {
      this.messageService.add({ severity: 'warn', summary: 'Método de pago', detail: 'Selecciona un método de pago', life: 3000 });
      return;
    }

    if (this.esTarjeta(this.metodoSeleccionado)) {
      const numero = this.tarjeta.numero.replace(/\s+/g, '');
      if (!this.tarjeta.titular.trim() || numero.length !== 16 || !/^\d+$/.test(numero) || !/^(0[1-9]|1[0-2])\/\d{2}$/.test(this.tarjeta.vencimiento) || !/^\d{3}$/.test(this.tarjeta.cvv)) {
        this.messageService.add({ severity: 'warn', summary: 'Tarjeta inválida', detail: 'Verifica titular, número (16 dígitos), vencimiento MM/AA y CVV', life: 4000 });
        return;
      }
    }

    if (this.esTransferencia(this.metodoSeleccionado) && !this.comprobante.trim()) {
      this.messageService.add({ severity: 'warn', summary: 'Comprobante requerido', detail: 'Ingresa la referencia de la transferencia', life: 3500 });
      return;
    }

    const items = this.cartService.items().map((i) => ({
      nombre: i.producto.nombre,
      cantidad: i.cantidad,
      precioUnitario: i.producto.precio,
      subtotal: i.producto.precio * i.cantidad,
      medida: i.producto.medida,
    }));

    const payload = {
      idMetodoPago: this.metodoSeleccionado,
      items: this.cartService.items().map((i) => ({ idProducto: i.producto.idProducto, cantidad: i.cantidad })),
      comprobante: this.esTransferencia(this.metodoSeleccionado) ? this.comprobante.trim() : null,
      tarjeta: this.esTarjeta(this.metodoSeleccionado)
        ? { titular: this.tarjeta.titular.trim(), numero: this.tarjeta.numero.replace(/\s+/g, ''), vencimiento: this.tarjeta.vencimiento.trim(), cvv: this.tarjeta.cvv.trim() }
        : null,
    };

    this.procesando.set(true);
    this.ventaService.crearVenta(payload).subscribe({
      next: (res) => {
        const correo = this.session.usuario() ? `${this.session.usuario()}@correo.com` : 'tu correo registrado';
        const codigoEnvio = this.codigoEnvio();
        const fechaEntrega = this.fechaEntrega();
        this.guardarPedido(res.idVenta, codigoEnvio, payload.comprobante);
        this.confirmacion.set({
          idVenta: res.idVenta,
          codigoEnvio,
          fecha: new Date(),
          fechaEntrega,
          metodoPago: this.nombreMetodo(this.metodoSeleccionado),
          subtotal: res.subtotal,
          impuestos: res.impuestos,
          envio: res.envio,
          total: res.total,
          correo,
          comprobante: payload.comprobante,
          items,
        });
        this.cartService.vaciar();
        this.messageService.add({ severity: 'success', summary: 'Compra confirmada', detail: 'Tu pedido fue registrado correctamente', life: 3500 });
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'No se pudo procesar', detail: err?.error?.mensaje ?? 'Intenta de nuevo', life: 4500 });
      },
      complete: () => this.procesando.set(false),
    });
  }

  abrirRecibo(): void { this.mostrarRecibo.set(true); }
  cerrarRecibo(): void { this.mostrarRecibo.set(false); }
  abrirRefund(): void { this.mostrarRefund.set(true); }
  cerrarRefund(): void { this.mostrarRefund.set(false); }
  confirmarRefund(): void {
    this.mostrarRefund.set(false);
    this.messageService.add({ severity: 'info', summary: 'Solicitud registrada', detail: 'Tu solicitud de reembolso será revisada (simulado)', life: 3500 });
  }
  irTienda(): void { this.router.navigate(['/products']); }
  irInicio(): void { this.router.navigate(['/']); }
  private guardarPedido(idVenta: number, codigoEnvio: string, comprobante: string | null): void {
    const raw = localStorage.getItem('beauty_pedidos') ?? '{}';
    const pedidos = JSON.parse(raw) as Record<string, { codigoEnvio: string; comprobante: string | null }>;
    pedidos[String(idVenta)] = { codigoEnvio, comprobante };
    localStorage.setItem('beauty_pedidos', JSON.stringify(pedidos));
  }

}
