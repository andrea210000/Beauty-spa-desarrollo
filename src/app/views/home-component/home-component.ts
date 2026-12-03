import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, QueryList, ViewChildren, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Resena, ResenaService, ResumenResenas } from '../../services/resena.service';
import { ProductService, Producto } from '../../services/product.service';
import { ServicioService, Servicio } from '../../services/servicio.service';
import { SessionService } from '../../services/session.service';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-home-component',
  standalone: true,
  imports: [CommonModule, FormsModule, ToastModule],
  providers: [MessageService],
  templateUrl: './home-component.html',
  styleUrl: './home-component.css',
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private resenaService = inject(ResenaService);
  private productService = inject(ProductService);
  private servicioService = inject(ServicioService);
  public session = inject(SessionService);
  private messageService = inject(MessageService);
  @ViewChildren('homeVideo') videos!: QueryList<ElementRef<HTMLVideoElement>>;
  @ViewChildren('productTrack') productTrack!: QueryList<ElementRef<HTMLDivElement>>;
  private observer?: IntersectionObserver;
  private carouselInterval?: ReturnType<typeof setInterval>;
  private currentTranslate = 0;

  productosDestacados = [
    { nombre: 'Crema Hidratante', imagen: '/assets/images/cream.jpg', descripcion: 'Hidrataci?n profunda para una piel radiante.' },
    { nombre: 'Exfoliante Suave', imagen: '/assets/images/exfoliant.jpg', descripcion: 'Elimina c?lulas y renueva tu piel.' },
    { nombre: 'Aceite Corporal Nutritivo', imagen: '/assets/images/oil.jpg', descripcion: 'Nutrici?n intensa para un cuerpo y piel suave.' },
    { nombre: 'Mascarilla Capilar', imagen: '/assets/images/hair-mask.jpg', descripcion: 'Restaura el brillo y la suavidad de tu cabello.' },
    { nombre: 'Sérum Rejuvenecedor', imagen: '/assets/images/serum.jpg', descripcion: 'Revitaliza tu piel y devuelve su luminosidad natural.' },
    { nombre: 'Tónico Facial', imagen: '/assets/images/facial-toner.jpg', descripcion: 'Tonifica tu piel y mantiene su frescura todo el día.' },
    { nombre: 'Gel de Ducha', imagen: '/assets/images/shower-gel.jpg', descripcion: 'Limpia suavemente y relaja tus sentidos.' },
    { nombre: 'Aceite Esencial', imagen: '/assets/images/essential-oil.jpg', descripcion: 'Calma la mente y equilibra tus emociones.' },
    { nombre: 'B?lsamo Labial Natural', imagen: '/assets/images/lip-balm.jpg', descripcion: 'Hidrata y protege tus labios al instante.' },
    { nombre: 'Crema de Manos', imagen: '/assets/images/hand-cream.jpg', descripcion: 'Suaviza y repara la piel seca de tus manos.' },
    { nombre: 'Aceite Esencial Capilar', imagen: '/assets/images/aceite-capilar.jpg', descripcion: 'Nutre el cabello en profundidad y evita la sequedad.' },
    { nombre: 'Sérum Rejuvenecedor Capilar', imagen: '/assets/images/serum-capilar.jpg', descripcion: 'Repara y fortalece el cabello dañado.' },
    { nombre: 'Aceite Natural para Puntas', imagen: '/assets/images/mascarilla-capilar.jpg', descripcion: 'Hidrata las puntas y evita las puntas abiertas.' },
    { nombre: 'Crema Hidratante Multiuso', imagen: '/assets/images/crema-multi.jpg', descripcion: 'Hidrataci?n vers?til para cuerpo y rostro.' },
    { nombre: 'Aceite Corporal Arom?tico', imagen: '/assets/images/aceite-corpo.jpg', descripcion: 'Aromaterapia relajante para el cuerpo.' },
    { nombre: 'Tónico Facial Refrescante', imagen: '/assets/images/tonico-facial.jpg', descripcion: 'Refresca y tonifica la piel del rostro.' },
    { nombre: 'Sérum Iluminador', imagen: '/assets/images/serum-ilum.jpg', descripcion: 'Ilumina y unifica el tono de tu piel.' },
  ];

  resenas = signal<Resena[]>([]);
  resumen = signal<ResumenResenas>({ promedioGeneral: 0, total: 0, servicios: [], productos: [] });
  cargandoResenas = signal(true);
  mostrarModalResena = signal(false);
  tipoResena = signal<'servicio' | 'producto'>('servicio');
  itemSeleccionado = signal<number | null>(null);
  calificacionResena = signal(5);
  comentarioResena = signal('');
  enviandoResena = signal(false);
  servicios = signal<Servicio[]>([]);
  productos = signal<Producto[]>([]);

  ngOnInit(): void {
    this.cargarResenasHome();
    this.productService.obtenerProductos().subscribe({ next: p => { this.productos.set(p); this.seleccionarPrimero(); this.abrirSiVieneDeLogin(); }, error: () => {} });
    this.servicioService.obtenerServicios(true).subscribe({ next: s => { this.servicios.set(s); this.seleccionarPrimero(); this.abrirSiVieneDeLogin(); }, error: () => {} });
  }

  private reviewAutoIntent = false;
  abrirSiVieneDeLogin(): void {
    if (this.reviewAutoIntent) return;
    const open = this.route.snapshot.queryParamMap.get('openReview') === '1';
    if (open && this.session.logueado) {
      this.reviewAutoIntent = true;
      setTimeout(() => { document.getElementById('testimonios')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); this.abrirModalResena(); }, 200);
    }
  }

  cargarResenasHome(): void {
    this.cargandoResenas.set(true);
    this.resenaService.obtenerRecientes(3).subscribe({ next: r => this.resenas.set(r), error: () => this.resenas.set([]), complete: () => this.cargandoResenas.set(false) });
    this.resenaService.obtenerResumen().subscribe({ next: r => this.resumen.set(r), error: () => {} });
  }

  ngAfterViewInit(): void {
    this.videos.forEach(v => { v.nativeElement.muted = true; v.nativeElement.play().catch(() => {}); });
    setTimeout(() => { this.cloneProductSlides(); this.startProductCarousel(); }, 0);
    this.observer = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('revealed'); this.observer?.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.reveal-on-scroll').forEach(el => this.observer?.observe(el));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    if (this.carouselInterval) clearInterval(this.carouselInterval);
  }

  cloneProductSlides(): void {
    const trackEl = this.productTrack.first?.nativeElement;
    if (!trackEl || trackEl.dataset['cloned'] === '1') return;
    const slides = Array.from(trackEl.children);
    slides.forEach(slide => trackEl.appendChild(slide.cloneNode(true)));
    trackEl.dataset['cloned'] = '1';
  }

  startProductCarousel(): void {
    const trackEl = this.productTrack.first?.nativeElement;
    if (!trackEl) return;
    const step = () => {
      const first = trackEl.firstElementChild as HTMLElement | null;
      if (!first) return;
      const slideWidth = first.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(trackEl).gap || '24') || 24;
      this.currentTranslate -= (slideWidth + gap) / 120;
      if (Math.abs(this.currentTranslate) >= trackEl.scrollWidth / 2) this.currentTranslate = 0;
      trackEl.style.transform = `translateX(${this.currentTranslate}px)`;
    };
    this.carouselInterval = setInterval(step, 16);
  }

  opcionesResena() {
    return this.tipoResena() === 'servicio'
      ? this.servicios().map(s => ({ id: s.idServicios, nombre: s.nombre }))
      : this.productos().map(p => ({ id: p.idProducto, nombre: p.nombre }));
  }
  seleccionarPrimero(): void {
    const opts = this.opcionesResena();
    if (opts.length && !opts.some(o => o.id === this.itemSeleccionado())) this.itemSeleccionado.set(opts[0].id);
  }
  abrirModalResena(): void {
    if (!this.session.logueado) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/home#testimonios', openReview: '1' } });
      return;
    }
    this.seleccionarPrimero();
    this.mostrarModalResena.set(true);
  }
  cerrarModalResena(): void { this.mostrarModalResena.set(false); }
  irALogin(): void { this.cerrarModalResena(); this.router.navigate(['/login'], { queryParams: { returnUrl: '/home#testimonios', openReview: '1' } }); }
  enviarResena(): void {
    if (!this.session.logueado) { this.irALogin(); return; }
    const id = this.itemSeleccionado();
    const comentario = this.comentarioResena().trim();
    if (!id) { this.messageService.add({ severity: 'warn', summary: 'Selecciona un ?tem', detail: 'Elige un servicio o producto', life: 3000 }); return; }
    if (comentario.length < 5) { this.messageService.add({ severity: 'warn', summary: 'Comentario corto', detail: 'Escribe al menos 5 caracteres', life: 3000 }); return; }
    this.enviandoResena.set(true);
    const payload = this.tipoResena() === 'servicio'
      ? { idServicio: id, calificacion: this.calificacionResena(), comentario }
      : { idProducto: id, calificacion: this.calificacionResena(), comentario };
    this.resenaService.crear(payload).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Rese?a enviada', detail: 'Gracias por compartir tu experiencia', life: 3000 });
        this.comentarioResena.set(''); this.calificacionResena.set(5); this.cerrarModalResena(); this.cargarResenasHome();
      },
      error: (err) => this.messageService.add({ severity: 'warn', summary: 'No se pudo enviar', detail: err?.error?.mensaje || 'Intenta nuevamente', life: 3500 }),
      complete: () => this.enviandoResena.set(false)
    });
  }

  navigateTo(path: string): void { this.router.navigate([path]); }
  estrellas(n: number): number[] { return [1, 2, 3, 4, 5].map(i => i <= Math.round(n) ? 1 : 0); }
}
