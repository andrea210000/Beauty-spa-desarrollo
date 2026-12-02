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
  citaService = inject(CitaService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private messageService = inject(MessageService);

  idCita: number = 0;
  metodoPago: number = 8;
  total: number = 0;
  tratamiento: string = '';

  ngOnInit(): void {
    this.route.queryParams.subscribe({
      next: (params: Record<string, string>) => {
        this.idCita = +(params['idCita'] ?? 0);
        this.metodoPago = +(params['metodoPago'] ?? 8);
        this.total = +(params['total'] ?? 0);
        this.tratamiento = params['tratamiento'] || 'Tratamiento';
        if (!this.idCita) this.router.navigate(['/schedule']);
      },
      error: () => this.router.navigate(['/schedule']),
    });
  }

  confirmarPago(): void {
    if (this.metodoPago === 9) {
      this.router.navigate(['/confirmation'], { queryParams: { idCita: this.idCita } });
      return;
    }
    this.citaService.confirmarPago(this.idCita).subscribe({
      next: (res: { mensaje: string }) => {
        this.messageService.add({ severity: 'success', summary: 'Pago confirmado', detail: res.mensaje, life: 2500 });
        setTimeout(() => this.router.navigate(['/confirmation'], { queryParams: { idCita: this.idCita } }), 800);
      },
      error: (err: { error?: { mensaje?: string } }) => {
        this.messageService.add({ severity: 'error', summary: 'Error al confirmar pago', detail: err?.error?.mensaje ?? 'Intente de nuevo', life: 3000 });
      },
    });
  }
}