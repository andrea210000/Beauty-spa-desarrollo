import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { Cita, CitaService } from '../../services/cita.service';

@Component({
  selector: 'app-confirmation-component',
  standalone: true,
  imports: [CommonModule, ToastModule],
  templateUrl: './confirmation.component.html',
  styleUrls: ['./confirmation.component.css'],
})
export class ConfirmationComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private citaService = inject(CitaService);

  cita: Cita | null = null;

  ngOnInit(): void {
    const idCita = this.route.snapshot.queryParamMap.get('idCita');
    if (!idCita) {
      this.router.navigate(['/schedule']);
      return;
    }

    this.citaService.misCitas().subscribe({
      next: (citas: Cita[]) => {
        this.cita = citas.find((c: Cita) => c.idCita === +idCita) ?? null;
        if (!this.cita) {
          this.router.navigate(['/schedule']);
        }
      },
      error: () => {
        this.router.navigate(['/schedule']);
      },
    });
  }

  get tratamiento(): string {
    if (!this.cita?.servicios?.length) return 'Tratamiento';
    return this.cita.servicios.map((s) => s.nombre).join(', ');
  }

  get hora(): string {
    if (!this.cita?.fechaHora) return '';
    return new Date(this.cita.fechaHora).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  }

  get duracion(): number {
    return this.cita?.servicios?.length ? this.cita.servicios.length * 60 : 0;
  }
}
