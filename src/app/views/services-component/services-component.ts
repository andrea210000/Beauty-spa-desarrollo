import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { Servicio, ServicioService } from '../../services/servicio.service';
import { Resena, ResenaService, ResumenItemResena } from '../../services/resena.service';
import { SessionService } from '../../services/session.service';

interface CategoriaServicios { nombre: string; servicios: Servicio[]; }

@Component({
  selector: 'app-services-component',
  standalone: true,
  imports: [CommonModule, ToastModule, FormsModule, RouterLink],
  providers: [MessageService],
  templateUrl: './services-component.html',
  styleUrl: './services-component.css',
})
export class ServicesComponent implements OnInit {
  private servicioService = inject(ServicioService);
  private resenaService = inject(ResenaService);
  public session = inject(SessionService);
  public router = inject(Router);
  private route = inject(ActivatedRoute);
  private messageService = inject(MessageService);

  cargando = signal(false);
  categorias = signal<CategoriaServicios[]>([]);
  resumenServicios = signal<Record<number, ResumenItemResena>>({});
  resenas = signal<Resena[]>([]);
  servicioSeleccionado = signal<number | null>(null);
  calificacion = signal(5);
  comentario = signal('');
  enviando = signal(false);

  private imagenes: Record<number, string> = {1:'/assets/images/manicure.jpg',2:'/assets/images/nails.jpg',3:'/assets/images/pedicure.jpg',4:'/assets/images/nails.jpg',5:'/assets/images/facial-treatment.jpg',6:'/assets/images/facial-treatment.jpg',7:'/assets/images/facial-treatment.jpg',8:'/assets/images/depilation.jpg',9:'/assets/images/massages.jpg',10:'/assets/images/coloring-hair.jpg',11:'/assets/images/hair-treatment.jpg',12:'/assets/images/hair-cut.jpg',13:'/assets/images/coloring-hair.jpg',14:'/assets/images/hand-cream.jpg',15:'/assets/images/exfoliant.jpg',16:'/assets/images/exfoliante-corporal.jpeg',17:'/assets/images/essential-oil.jpg'};
  private imagenesPorCategoria: Record<string, string> = {'PELUQUERIA':'/assets/images/hair-cut.jpg','MANICURA Y PEDICURA':'/assets/images/manicure.jpg','FACIALES':'/assets/images/facial-treatment.jpg','CORPORALES Y SPA':'/assets/images/massages.jpg'};
  private ordenCategorias = ['PELUQUERIA', 'MANICURA Y PEDICURA', 'FACIALES', 'CORPORALES Y SPA'];

  ngOnInit(): void {
    this.cargando.set(true);
    this.servicioService.obtenerServicios(true).subscribe({
      next: (servicios) => {
        const grupos = new Map<string, Servicio[]>();
        for (const s of servicios) { const categoria = s.categoriaNombre ?? 'Otros'; if (!grupos.has(categoria)) grupos.set(categoria, []); grupos.get(categoria)!.push(s); }
        const categorias = this.ordenCategorias.filter(n => grupos.has(n)).map(n => ({ nombre: n, servicios: grupos.get(n)! }));
        this.categorias.set(categorias);
        const primero = categorias[0]?.servicios[0]?.idServicios ?? null;
        this.servicioSeleccionado.set(primero);
        if (primero) this.cargarResenas(primero);
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los servicios', life: 4000 }),
      complete: () => this.cargando.set(false),
    });
    this.cargarResumen();
  }

  cargarResumen(): void { this.resenaService.obtenerResumen().subscribe({ next: r => { const map: Record<number, ResumenItemResena> = {}; r.servicios.forEach(s => map[s.id] = s); this.resumenServicios.set(map); }, error: () => {} }); }
  cargarResenas(idServicio: number): void { this.servicioSeleccionado.set(idServicio); this.resenaService.porServicio(idServicio).subscribe({ next: r => this.resenas.set(r), error: () => this.resenas.set([]) }); }
  resumenDe(idServicio: number) { return this.resumenServicios()[idServicio]; }
  estrellas(n: number): number[] { return [1,2,3,4,5].map(i => i <= Math.round(n) ? 1 : 0); }
  imagenDe(servicio: Servicio): string { return this.imagenes[servicio.idServicios] ?? this.imagenesPorCategoria[servicio.categoriaNombre] ?? '/assets/images/hair-cut.jpg'; }
  agendar(idServicio: number): void { this.router.navigate(['/schedule'], { queryParams: { servicio: idServicio } }); }

  enviarResena(): void {
    const idServicio = this.servicioSeleccionado();
    if (!idServicio) return;
    if (!this.session.logueado) { this.router.navigate(['/login'], { queryParams: { returnUrl: '/services#resenas-servicios', openReview: '1', serviceId: idServicio } }); return; }
    const comentario = this.comentario().trim();
    if (comentario.length < 5) { this.messageService.add({ severity: 'warn', summary: 'Comentario corto', detail: 'Escribe al menos 5 caracteres', life: 3000 }); return; }
    this.enviando.set(true);
    this.resenaService.crear({ idServicio, calificacion: this.calificacion(), comentario }).subscribe({
      next: r => { this.resenas.update(list => [r, ...list]); this.comentario.set(''); this.calificacion.set(5); this.cargarResumen(); this.messageService.add({ severity: 'success', summary: 'Rese?a enviada', detail: 'Gracias por compartir tu experiencia', life: 3000 }); },
      error: err => this.messageService.add({ severity: 'warn', summary: 'No se pudo enviar', detail: err?.error?.mensaje || 'Intenta nuevamente', life: 3500 }),
      complete: () => this.enviando.set(false)
    });
  }
  scrollToReviews(): void {
    const id = 'resenas-servicios';
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
}
