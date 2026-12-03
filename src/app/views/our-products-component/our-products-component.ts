import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { ProductService, Producto } from '../../services/product.service';
import { CartService } from '../../services/cart';
import { Resena, ResenaService, ResumenItemResena } from '../../services/resena.service';
import { SessionService } from '../../services/session.service';

@Component({
  selector: 'app-our-products-component',
  standalone: true,
  imports: [CommonModule, ToastModule, FormsModule, RouterLink],
  providers: [MessageService],
  templateUrl: './our-products-component.html',
  styleUrl: './our-products-component.css',
})
export class OurProductsComponent implements OnInit {
  private productService = inject(ProductService);
  private cartService = inject(CartService);
  private resenaService = inject(ResenaService);
  public session = inject(SessionService);
  public router = inject(Router);
  private route = inject(ActivatedRoute);
  private messageService = inject(MessageService);

  cargando = signal(false);
  productos = signal<Producto[]>([]);
  categorias = signal<string[]>([]);
  filtro = signal<string | null>(null);
  resumenProductos = signal<Record<number, ResumenItemResena>>({});
  resenas = signal<Resena[]>([]);
  productoSeleccionado = signal<number | null>(null);
  calificacion = signal(5);
  comentario = signal('');
  enviando = signal(false);
  private ordenCategorias = ['CUIDADO DE LA PIEL', 'CUIDADO CAPILAR', 'ESTETICA Y BELLEZA'];

  ngOnInit(): void {
    this.cargando.set(true);
    this.productService.obtenerProductos().subscribe({
      next: lista => {
        this.productos.set(lista);
        const existentes = new Set(lista.map(p => p.categoriaNombre));
        this.categorias.set(this.ordenCategorias.filter(c => existentes.has(c)));
        const qid = Number(this.route.snapshot.queryParamMap.get('productId'));
        const primero = lista.find(p => p.idProducto === qid)?.idProducto ?? lista[0]?.idProducto ?? null;
        this.productoSeleccionado.set(primero);
        if (primero) this.cargarResenas(primero);
        if (this.route.snapshot.queryParamMap.get('openReview') === '1') setTimeout(() => this.scrollToReviews(), 250);
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los productos', life: 4000 }),
      complete: () => this.cargando.set(false),
    });
    this.cargarResumen();
  }

  cargarResumen(): void { this.resenaService.obtenerResumen().subscribe({ next: r => { const map: Record<number, ResumenItemResena> = {}; r.productos.forEach(p => map[p.id] = p); this.resumenProductos.set(map); }, error: () => {} }); }
  cargarResenas(idProducto: number, scroll = false): void { this.productoSeleccionado.set(idProducto); this.resenaService.porProducto(idProducto).subscribe({ next: r => this.resenas.set(r), error: () => this.resenas.set([]) }); if (scroll) this.scrollToReviews(); }
  resumenDe(idProducto: number) { return this.resumenProductos()[idProducto]; }
  estrellas(n: number): number[] { return [1,2,3,4,5].map(i => i <= Math.round(n) ? 1 : 0); }
  get categoriasVisibles(): string[] { const activo = this.filtro(); return activo ? [activo] : this.categorias(); }
  porCategoria(categoria: string): Producto[] { return this.productos().filter(p => p.categoriaNombre === categoria); }
  imagenDe(p: Producto): string { return this.productService.imagenDe(p); }
  elegirFiltro(categoria: string | null): void { this.filtro.set(categoria); }
  agotado(p: Producto): boolean { return p.stock <= 0; }
  stockBajo(p: Producto): boolean { return p.stock > 0 && p.stock <= 8; }

  agregarAlCarrito(p: Producto): void {
    if (this.agotado(p)) return;
    if (this.cartService.cantidadDe(p.idProducto) >= p.stock) { this.messageService.add({ severity: 'warn', summary: 'Stock limitado', detail: `Solo hay ${p.stock} unidades de ${p.nombre}`, life: 3000 }); return; }
    this.cartService.agregar(p);
    this.messageService.add({ severity: 'success', summary: 'Agregado al carrito', detail: `${p.nombre} ? ${p.medida}`, life: 2500 });
  }

  enviarResena(): void {
    const idProducto = this.productoSeleccionado();
    if (!idProducto) return;
    if (!this.session.logueado) { this.router.navigate(['/login'], { queryParams: { returnUrl: '/products#resenas-productos', openReview: '1', productId: idProducto } }); return; }
    const comentario = this.comentario().trim();
    if (comentario.length < 5) { this.messageService.add({ severity: 'warn', summary: 'Comentario corto', detail: 'Escribe al menos 5 caracteres', life: 3000 }); return; }
    this.enviando.set(true);
    this.resenaService.crear({ idProducto, calificacion: this.calificacion(), comentario }).subscribe({
      next: r => { this.resenas.update(list => [r, ...list]); this.comentario.set(''); this.calificacion.set(5); this.cargarResumen(); this.messageService.add({ severity: 'success', summary: 'Rese?a enviada', detail: 'Gracias por compartir tu experiencia', life: 3000 }); },
      error: err => this.messageService.add({ severity: 'warn', summary: 'No se pudo enviar', detail: err?.error?.mensaje || 'Intenta nuevamente', life: 3500 }),
      complete: () => this.enviando.set(false)
    });
  }
  scrollToReviews(): void {
    const id = 'resenas-productos';
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
}
