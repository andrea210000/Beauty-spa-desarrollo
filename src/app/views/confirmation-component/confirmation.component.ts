import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Cita } from '../../services/cita.service';

@Component({
  selector: 'app-confirmation-component',
  standalone: true,
  templateUrl: './confirmation.component.html',
  styleUrls: ['./confirmation.component.css'],
})
export class ConfirmationComponent implements OnInit {
  cita: any = {};

  constructor(private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    const idCita = this.route.snapshot.queryParamMap.get('idCita');
    if (idCita) {
      this.citaService.misCitas().subscribe({
        next: (citas) => {
          this.cita = citas.find((c: any) => c.idCita == +idCita);
        },
        error: (err) => {
          console.error('Error fetching cita', err);
          this.router.navigate(['/schedule']);
        },
      });
    } else {
      this.router.navigate(['/schedule']);
    }
  }
}