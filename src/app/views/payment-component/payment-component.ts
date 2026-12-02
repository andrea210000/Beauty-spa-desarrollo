import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { CitaService } from '../../services/cita.service';

@Component({
  selector: 'app-payment-component',
  standalone: true,
  imports: [CommonModule, FormsModule, ToastModule],
  providers: [MessageService],
  templateUrl: './payment-component.html',
  styleUrls: ['./payment-component.css'],
})
export class PaymentComponent implements OnInit {
  private citaService = inject(CitaService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private messageService = inject(MessageService);

  idCita = 0;
  metodoPago = 8;
  total = 0;
  tratamiento = 'Tratamiento';
  fecha = '';
  procesando = false;

  cardName = '';
  cardNumber = '';
  cardExpiry = '';
  cardCvv = '';

  ngOnInit(): void {
    this.route.queryParams.subscribe({
      next: (params: Record<string, string>) => {
        this.idCita = +(params['idCita'] ?? 0);
        this.metodoPago = +(params['metodoPago'] ?? 8);
        this.total = +(params['total'] ?? 0);
        this.tratamiento = params['tratamiento'] || 'Tratamiento';
        this.fecha = params['fecha'] || '';
        if (!this.idCita) this.router.navigate(['/schedule']);
        if (this.metodoPago === 9) this.router.navigate(['/confirmation'], { queryParams: { idCita: this.idCita } });
      },
      error: () => this.router.navigate(['/schedule']),
    });
  }

  get fechaLegible(): string {
    return this.fecha ? new Date(this.fecha).toLocaleString('es-CO', { weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
  }

  pagar(): void {
    if (!this.cardName || !this.cardNumber || !this.cardExpiry || !this.cardCvv) {
      this.messageService.add({ severity: 'warn', summary: 'Datos incompletos', detail: 'Completa los datos de la tarjeta para simular el pago.', life: 3000 });
      return;
    }
    this.procesando = true;
    this.citaService.confirmarPago(this.idCita).subscribe({
      next: (res: { mensaje: string }) => {
        this.messageService.add({ severity: 'success', summary: 'Pago aprobado', detail: res.mensaje, life: 1500 });
        setTimeout(() => this.router.navigate(['/confirmation'], { queryParams: { idCita: this.idCita } }), 900);
      },
      error: (err: { error?: { mensaje?: string } }) => {
        this.procesando = false;
        this.messageService.add({ severity: 'error', summary: 'Pago no procesado', detail: err?.error?.mensaje ?? 'Intente de nuevo', life: 3000 });
      },
    });
  }
}
