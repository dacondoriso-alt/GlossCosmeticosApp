import { Router } from '@angular/router';
import { Component, OnInit, OnDestroy, ViewEncapsulation } from '@angular/core';
import { IonContent, IonIcon, IonModal, IonFab, IonFabButton, NavController } from '@ionic/angular/standalone'; 
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; 
import { addIcons } from 'ionicons';

import { BottomNavbarComponent } from '../../components/bottom-navbar/bottom-navbar.component';
import { 
  menuOutline, searchOutline, optionsOutline, happyOutline, eyeOutline, 
  heartOutline, heart, sparklesOutline, brushOutline, giftOutline, 
  roseOutline, colorPaletteOutline, bodyOutline,
  appsOutline, arrowDownOutline, arrowUpOutline, arrowBackOutline,
  moon, sunnyOutline 
} from 'ionicons/icons';

import { collection, getDocs, doc, updateDoc, arrayUnion, arrayRemove, getDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../../firebaseConfig';

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  encapsulation: ViewEncapsulation.None,
  imports: [
    IonContent,
    IonIcon,
    IonModal, 
    CommonModule,
    FormsModule,
    
    BottomNavbarComponent 
  ]
})
export class HomePage implements OnInit, OnDestroy {

  banners = [
    'assets/banners/banner1.png',
    'assets/banners/banner2.png',
    'assets/banners/banner3.png'
  ];
  currentBanner = 0;
  private intervalId: any;

  categorias = [
    { nombre: 'SkinCare', icono: 'sparkles-outline' },
    { nombre: 'Rostro', icono: 'happy-outline' },
    { nombre: 'Ojos', icono: 'eye-outline' },
    { nombre: 'Labios', icono: 'heart-outline' },
    { nombre: 'Brochas', icono: 'brush-outline' },
    { nombre: 'Accesorios', icono: 'gift-outline' },
    { nombre: 'Perfumes', icono: 'rose-outline' },
    { nombre: 'Uñas', icono: 'colorPaletteOutline' },
    { nombre: 'Cuidado Personal', icono: 'body-outline' }
  ];
  categoriaSeleccionada: string = 'SkinCare';
  
  productosOriginales: any[] = []; 
  productosMostrados: any[] = [];   
  textoBuscar: string = '';        

  modalFiltrosAbierto: boolean = false;
  filtroActual: string = 'todos'; 

  categoriaActiva: string | null = null; 
  productosCategoria: any[] = [];  
  pestanaActiva: string = 'home';
  
  idsFavoritosCuenta: string[] = [];

  darkMode: boolean = false;

  constructor(private router: Router, private navCtrl: NavController) {
    addIcons({
      menuOutline, searchOutline, optionsOutline, happyOutline, eyeOutline,
      heartOutline, heart, sparklesOutline, brushOutline, giftOutline,
      roseOutline, colorPaletteOutline, bodyOutline,
      appsOutline, arrowDownOutline, arrowUpOutline, arrowBackOutline,
      moon, sunnyOutline 
    });
  }

  async ngOnInit() {
    this.intervalId = setInterval(() => {
      this.currentBanner = (this.currentBanner + 1) % this.banners.length;
    }, 3000);

    const preferiaOscuro = localStorage.getItem('gloss_dark_mode') === 'true';
    this.darkMode = preferiaOscuro;
    this.aplicarModoOscuro(this.darkMode);

    await this.obtenerProductos();
    await this.cargarIdsFavoritosDeLaCuenta();
  }

  toggleDarkMode() {
    this.darkMode = !this.darkMode;

    localStorage.setItem('gloss_dark_mode', String(this.darkMode));

    this.aplicarModoOscuro(this.darkMode);

  }

  aplicarModoOscuro(activar: boolean) {

    document.body.classList.toggle('ion-palette-dark', activar);
    document.body.classList.toggle('dark', activar);
  }


  async cargarIdsFavoritosDeLaCuenta() {
    try {
      const auth = getAuth();
      const usuarioActivo = auth.currentUser;
      if (usuarioActivo) {
        const clienteRef = doc(db, 'clientes', usuarioActivo.uid);
        const clienteSnap = await getDoc(clienteRef);
        if (clienteSnap.exists()) {
          this.idsFavoritosCuenta = clienteSnap.data()['favoritos'] || [];
          console.log('✅ IDs favoritos cargados:', this.idsFavoritosCuenta);
        }
      }
    } catch (error) {
      console.error('🚨 Error al cargar los IDs favoritos:', error);
    }
  }

  async obtenerProductos() {
    try {
      const querySnapshot = await getDocs(collection(db, 'productos'));
      this.productosOriginales = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        let imagenUrl = 'https://via.placeholder.com/150';
        if (data['fotos'] && Array.isArray(data['fotos']) && data['fotos'].length > 0) {
          imagenUrl = data['fotos'][0];
        }

        const precioNormal = data['precio'] ? Number(data['precio']) : 0;
        const precioDescuento = data['precioOferta'] ? Number(data['precioOferta']) : null;
       
        const stockRaw = data['stockDetalle'];
        const sMicaDirecto = Number(data['stockMicaela']) || 0;
        const sPasDirecto = Number(data['stockPascana']) || 0;

        let hayStockTotal = false;
        if (sMicaDirecto + sPasDirecto > 0) {
          hayStockTotal = true;
        } else if (typeof stockRaw === 'number') {
          hayStockTotal = stockRaw > 0;
        } else if (stockRaw && typeof stockRaw === 'object') {
          const sumaInterna = Object.values(stockRaw).reduce((acc: number, item: any) => {
            if (typeof item === 'object' && item !== null) {
              const m = Number(item?.micaela) || 0;
              const p = Number(item?.pascana) || 0;
              return acc + m + p;
            }
            return acc + (Number(item) || 0);
          } , 0);
          hayStockTotal = sumaInterna > 0;
        }

        this.productosOriginales.push({
          id: doc.id,
          nombre: data['nombre'] || 'Sin Nombre',
          marca: data['marca'] || 'Gloss Cosmetics',
          precio: precioNormal,
          precioOferta: precioDescuento,
          imagen: imagenUrl,
          sale: !!precioDescuento,
          disponible: hayStockTotal,
          categoria: data['categoria'] || '',
          descripcion: data['descripcion'] || '', 
          tonos: data['tonos'] || null, 
          fotos: data['fotos'] || [],

          stockDetalle: stockRaw 
        });
      });
      this.productosMostrados = [...this.productosOriginales];
    } catch (error) {
      console.error('Error al traer los productos de Firestore:', error);
    }
  }

  buscarProducto() { this.ejecutarFiltroYOrden(); }
  abrirFiltros() { this.modalFiltrosAbierto = true; }
  cerrarFiltros() { this.modalFiltrosAbierto = false; }

  aplicarFiltro(tipoFiltro: string) {
    this.filtroActual = tipoFiltro;
    this.ejecutarFiltroYOrden();
    this.cerrarFiltros();
  }

  ejecutarFiltroYOrden() {
    let resultado = [...this.productosOriginales];
    if (this.categoriaActiva) {
      resultado = resultado.filter(producto => 
        producto.categoria && producto.categoria.toString().trim().toLowerCase() === this.categoriaActiva!.toLowerCase().trim()
      );
    }
    if (this.filtroActual === 'solo-ofertas') { resultado = resultado.filter(p => p.sale); }
    const getPrecioReal = (p: any) => p.precioOferta !== null ? p.precioOferta : p.precio;
    if (this.filtroActual === 'menor-precio') { resultado.sort((a, b) => getPrecioReal(a) - getPrecioReal(b)); } 
    else if (this.filtroActual === 'mayor-precio') { resultado.sort((a, b) => getPrecioReal(b) - getPrecioReal(a)); }

    if (this.textoBuscar && this.textoBuscar.trim()) {
      const termino = this.textoBuscar.toLowerCase().trim();
      resultado = resultado.filter(p => 
        (p.nombre && p.nombre.toLowerCase().includes(termino)) || 
        (p.marca && p.marca.toLowerCase().includes(termino))
      );
    }
    if (this.categoriaActiva) { this.productosCategoria = resultado; } 
    else { this.productosMostrados = resultado; }
  }

  irACategoria(nombreCategoria: string) {
    this.categoriaActiva = nombreCategoria;
    this.textoBuscar = ''; this.filtroActual = 'todos'; this.ejecutarFiltroYOrden();
  }

  volverAlHome() {
    this.categoriaActiva = null; this.productosCategoria = []; this.textoBuscar = ''; this.filtroActual = 'todos';
    this.ejecutarFiltroYOrden();
    this.pestanaActiva = 'home';
  }

  ngOnDestroy() { if (this.intervalId) { clearInterval(this.intervalId); } }

  async toggleLike(producto: any) {
    const auth = getAuth();
    const usuarioActivo = auth.currentUser;
    if (usuarioActivo) {
      const clienteRef = doc(db, 'clientes', usuarioActivo.uid);
      const yaTieneLike = this.idsFavoritosCuenta.includes(producto.id);
      if (yaTieneLike) {
        this.idsFavoritosCuenta = this.idsFavoritosCuenta.filter(id => id !== producto.id);
        await updateDoc(clienteRef, { favoritos: arrayRemove(producto.id) });
      } else {
        this.idsFavoritosCuenta.push(producto.id);
        await updateDoc(clienteRef, { favoritos: arrayUnion(producto.id) });
      }
    } else {
      const guardados = localStorage.getItem('gloss_favorites');
      let listaLikes = guardados ? JSON.parse(guardados) : [];
      const index = listaLikes.findIndex((p: any) => p.id === producto.id);
      if (index >= 0) { listaLikes.splice(index, 1); } else { listaLikes.push(producto); }
      localStorage.setItem('gloss_favorites', JSON.stringify(listaLikes));
    }
  }
  
  isProductLiked(producto: any): boolean {
    const auth = getAuth();
    const usuarioActivo = auth.currentUser;
    if (usuarioActivo) { return this.idsFavoritosCuenta.includes(producto.id); } 
    else {
      const guardados = localStorage.getItem('gloss_favorites');
      if (!guardados) return false;
      const listaLikes = JSON.parse(guardados);
      return listaLikes.some((p: any) => p.id === producto.id);
    }
  }

  irADetalle(producto: any) {
    this.navCtrl.navigateForward('/detalledeproducto', { state: { producto: producto, origen: '/home' } });
  }
}