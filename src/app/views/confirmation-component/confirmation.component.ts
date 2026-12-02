import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Cita, CitaService } from '../../services/cita.service';

@Component({
  selector: 'app-confirmation-component',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './confirmation.component.html',
})
export class ConfirmationComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private citaService = inject(CitaService);

  cita: Cita | null = null;

  ngOnInit(): void {
    const idCita = +(this.route.snapshot.queryParamMap.get('idCita') ?? 0);
    if (!idCita) { this.router.navigate(['/schedule']); return; }

    this.citaService.misCitas().subscribe({
      next: (citas: Cita[]) => {
        this.cita = citas.find((c: Cita) => c.idCita === idCita) ?? null;
        if (!this.cita) this.router.navigate(['/schedule']);
      },
      error: () => this.router.navigate(['/schedule']),
    });
  }

  get tratamiento(): string {
    return this.cita?.servicios?.length ? this.cita.servicios.map((s) => s.nombre).join(', ') : 'Tratamiento';
  }

  get hora(): string {
    return this.cita?.fechaHora ? new Date(this.cita.fechaHora).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : '';
  }

  get duracion(): number {
    return this.cita?.servicios?.length ? this.cita.servicios.length * 60 : 0;
  }
}