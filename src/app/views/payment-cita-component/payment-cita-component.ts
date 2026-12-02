import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { Cita, CitaService } from '../../services/cita.service';

interface ConfirmacionCita {
  idCita: number; fecha: string; hora: string; tratamiento: string; metodoPago: string; total: number; estado: string;
}

@Component({
  selector: 'app-payment-cita-component',
  standalone: true,
  imports: [CommonModule, FormsModule, ToastModule],
  providers: [MessageService],
  templateUrl: './payment-cita-component.html',
  styleUrl: './payment-cita-component.css',
})
export class PaymentCitaComponent implements OnInit {
  private citaService = inject(CitaService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private messageService = inject(MessageService);

  cargando = signal(true);
  procesando = signal(false);
  confirmacion = signal<ConfirmacionCita | null>(null);
  cita = signal<Cita | null>(null);

  metodoSeleccionado = 8;
  tarjeta = { titular: '', numero: '', vencimiento: '', cvv: '' };

  ngOnInit(): void {
    const idCita = +(this.route.snapshot.queryParamMap.get('idCita') ?? 0);
    if (!idCita) { this.router.navigate(['/schedule']); return; }
    this.citaService.misCitas().subscribe({
      next: (citas) => {
        const c = citas.find(x => x.idCita === idCita) ?? null;
        if (!c) { this.router.navigate(['/schedule']); return; }
        this.cita.set(c);
        this.metodoSeleccionado = c.idMetodoPago ?? 8;
        this.cargando.set(false);
        if (this.metodoSeleccionado === 9) this.router.navigate(['/confirmation'], { queryParams: { idCita } });
      },
      error: () => { this.cargando.set(false); this.router.navigate(['/schedule']); }
    });
  }

  esTarjeta(id: number | null): boolean { return id === 8; }
  seleccionarMetodo(id: number): void { this.metodoSeleccionado = id; }
  currency(valor: number): string { return `$${valor.toLocaleString('es-CO')}`; }
  get tratamiento(): string { const c=this.cita(); return c?.servicios?.length ? c.servicios.map(s=>s.nombre).join(', ') : 'Tratamiento'; }
  get fechaLegible(): string { const f=this.cita()?.fechaHora; return f ? new Date(f).toLocaleDateString('es-CO',{weekday:'long',day:'2-digit',month:'long',year:'numeric'}) : ''; }
  get horaLegible(): string { const f=this.cita()?.fechaHora; return f ? new Date(f).toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'}) : ''; }

  pagar(): void {
    const c = this.cita();
    if (!c || this.procesando() || this.confirmacion()) return;
    if (this.metodoSeleccionado === 9) { this.router.navigate(['/confirmation'], { queryParams: { idCita: c.idCita } }); return; }
    const numero = this.tarjeta.numero.replace(/\s+/g, '');
    if (!this.tarjeta.titular.trim() || numero.length < 12 || !/^\d+$/.test(numero) || !/^(0[1-9]|1[0-2])\/\d{2}$/.test(this.tarjeta.vencimiento) || !/^\d{3,4}$/.test(this.tarjeta.cvv)) {
      this.messageService.add({ severity: 'warn', summary: 'Tarjeta inv?lida', detail: 'Verifica titular, n?mero, vencimiento MM/AA y CVV', life: 3500 }); return;
    }
    this.procesando.set(true);
    this.citaService.confirmarPago(c.idCita).subscribe({
      next: () => {
        this.citaService.misCitas().subscribe({
          next: (citas) => {
            const actual = citas.find(x => x.idCita === c.idCita);
            this.confirmacion.set({ idCita: c.idCita, fecha: this.fechaLegible, hora: this.horaLegible, tratamiento: this.tratamiento, metodoPago: actual?.metodoPagoNombre || 'Pago en l?nea', total: actual?.total ?? c.total, estado: actual?.estadoNombre || 'CONFIRMADA' });
            this.procesando.set(false);
          },
          error: () => {
            this.confirmacion.set({ idCita: c.idCita, fecha: this.fechaLegible, hora: this.horaLegible, tratamiento: this.tratamiento, metodoPago: 'Pago en l?nea', total: c.total, estado: 'CONFIRMADA' });
            this.procesando.set(false);
          }
        });
      },
      error: (err) => { this.procesando.set(false); this.messageService.add({ severity: 'error', summary: 'No se pudo procesar', detail: err?.error?.mensaje ?? 'Intenta de nuevo', life: 3500 }); }
    });
  }

  irSchedule(): void { this.router.navigate(['/schedule']); }
  irInicio(): void { this.router.navigate(['/']); }
}
