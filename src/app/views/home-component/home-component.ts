import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, QueryList, ViewChildren, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Resena, ResenaService, ResumenResenas } from '../../services/resena.service';

@Component({
  selector: 'app-home-component',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home-component.html',
  styleUrl: './home-component.css',
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  private router = inject(Router);
  private resenaService = inject(ResenaService);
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

  ngOnInit(): void {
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

  navigateTo(path: string): void { this.router.navigate([path]); }
  estrellas(n: number): number[] { return [1, 2, 3, 4, 5].map(i => i <= Math.round(n) ? 1 : 0); }
}
