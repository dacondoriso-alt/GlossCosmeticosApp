import { CarritoService } from '../../services/carrito.service';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, NavController, IonIcon } from '@ionic/angular/standalone'; 
import { addIcons } from 'ionicons';
import { 
  arrowBackOutline, menuOutline, heartOutline, heart, 
  homeOutline, bagHandleOutline, personOutline, notificationsOutline 
} from 'ionicons/icons';

import { BottomNavbarComponent } from '../../components/bottom-navbar/bottom-navbar.component';

import { doc, updateDoc, getDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../../firebaseConfig';

@Component({
  selector: 'app-detalledeproducto',
  templateUrl: './detalledeproducto.page.html',
  styleUrls: ['./detalledeproducto.page.scss'],
  standalone: true,
  imports: [
    IonContent, 
    IonIcon, 
    CommonModule, 
    FormsModule,
    BottomNavbarComponent 
  ]
})
export class DetalledeproductoPage implements OnInit {

  producto: any = null;
  origen: string = '/home';
  
  cantidad: number = 1;
  tonoSeleccionado: any = null; 
  isLiked: boolean = false;

  fotosAdicionales: string[] = [];
  pestanaActiva: string = 'home'; 

  tonosAgotadosMap: { [key: string]: boolean } = {};

  private auth = getAuth();

  constructor(
    private router: Router, 
    private navCtrl: NavController, 
    private carritoService: CarritoService
  ) {
    addIcons({
      arrowBackOutline, menuOutline, heartOutline, heart,
      homeOutline, bagHandleOutline, personOutline, notificationsOutline
    });

    const navigation = this.router.getCurrentNavigation();
    if (navigation && navigation.extras.state && navigation.extras.state['producto']) {
      this.producto = navigation.extras.state['producto'];

      if (navigation.extras.state['origen']) {
        this.origen = navigation.extras.state['origen'];
      }
    }
  }

  ngOnInit() {
    if (this.producto) {
      this.inicializarProducto();
    }
  }

  ionViewWillEnter() {
    this.cantidad = 1; 
  
    if (this.producto) {
      this.inicializarProducto();
    }
  }

  inicializarProducto() {
    console.log('📦 [GLOSS] Procesando producto:', this.producto.nombre);

    if (this.producto.fotos && Array.isArray(this.producto.fotos) && this.producto.fotos.length > 0) {
      if (!this.producto.imagen) {
        this.producto.imagen = this.producto.fotos[0];
      }
    } else if (this.producto.imagen && typeof this.producto.imagen === 'object') {
      this.producto.imagen = this.producto.imagen.uri;
    }

    if (this.producto.fotos && Array.isArray(this.producto.fotos)) {
      this.fotosAdicionales = this.producto.fotos.filter((foto: any) => foto && typeof foto === 'string' && foto.trim() !== '');
    } else {
      this.fotosAdicionales = [];
    }

    if (Array.isArray(this.producto.descripcion)) {
      this.producto.descripcionTexto = this.producto.descripcion.join(' ');
    } else {
      this.producto.descripcionTexto = this.producto.descripcion || this.producto.descripcionTexto;
    }

    const cantidadTonos = Number(this.producto?.tonos);
    if (this.producto?.tonos && !isNaN(cantidadTonos) && cantidadTonos > 1) {
      this.producto.listaTonos = Array.from({ length: cantidadTonos }, (_, i) => String(i + 1));
      this.tonoSeleccionado = null; 
    } else {
      this.producto.listaTonos = [];
      this.tonoSeleccionado = 'Único'; 
    }

    this.calcularMapaDeStocks();
    this.verificarSiEsFavorito();
  }

  incrementar() {
    this.cantidad++;
  }

  decrementar() {
    if (this.cantidad > 1) {
      this.cantidad--;
    }
  }

  calcularMapaDeStocks() {
    this.tonosAgotadosMap = {};
    if (!this.producto) return;

    const stockRaw = this.producto.stockDetalle || this.producto.stockDetail;
    console.log("📂 [GLOSS DB] Leyendo stockDetalle directo de Firestore:", stockRaw);

    if (this.producto.listaTonos && this.producto.listaTonos.length > 0) {
      this.producto.listaTonos.forEach((tono: string) => {
        
        if (stockRaw && typeof stockRaw === 'object') {
          const llaveStr = String(tono).trim();
          const llaveNum = Number(tono);

          const subObjetoTono = stockRaw[llaveStr] || stockRaw[llaveNum];

          if (subObjetoTono) {
            const stockMicaela = subObjetoTono.micaela !== undefined ? Number(subObjetoTono.micaela) : 0;
            const stockPascana = subObjetoTono.pascana !== undefined ? Number(subObjetoTono.pascana) : 0;
            const totalStock = stockMicaela + stockPascana;
            
            console.log(`🎨 Tono ${tono} -> Micaela: ${stockMicaela} | Pascana: ${stockPascana} | Total: ${totalStock}`);

            this.tonosAgotadosMap[tono] = totalStock <= 0;
          } else {
            console.warn(`⚠️ El tono ${tono} no existe en stockDetalle.`);
            this.tonosAgotadosMap[tono] = true;
          }

        } else if (typeof stockRaw === 'number') {
          this.tonosAgotadosMap[tono] = stockRaw <= 0;
        } else {
          this.tonosAgotadosMap[tono] = true;
        }
      });
    }

    console.log("🎯 [GLOSS CACHÉ] Mapa de bloqueos definitivo (TRUE = Bloqueado):", this.tonosAgotadosMap);
  }

  esTonoAgotado(tono: any): boolean {
    if (tono === null || tono === undefined) return true;
    if (tono === 'Único') return false;
    
    return !!this.tonosAgotadosMap[String(tono)];
  }

  seleccionarTono(tono: any) {
    if (tono === null || tono === undefined) return;

    if (tono !== 'Único' && this.esTonoAgotado(tono)) {
      console.warn(`❌ Bloqueado en TS: El tono ${tono} está agotado.`);
      return; 
    }
    
    this.tonoSeleccionado = tono;
    console.log('¡Tono seleccionado con éxito!', tono);
  }

  async verificarSiEsFavorito() {
    if (!this.producto || !this.producto.id) return;

    const user = this.auth.currentUser;

    if (user) {
      try {
        const clienteRef = doc(db, 'clientes', user.uid);
        const clienteSnap = await getDoc(clienteRef);
        
        if (clienteSnap.exists()) {
          const idsFavoritos: string[] = clienteSnap.data()['favoritos'] || [];
          this.isLiked = idsFavoritos.includes(this.producto.id);
          console.log(`☁️ [GLOSS FAVS] ¿Producto favorito en cuenta?: ${this.isLiked}`);
        }
      } catch (error) {
        console.error("🚨 Error al verificar favoritos en Firebase:", error);
        this.isLiked = false;
      }
    } else {
      const favs = localStorage.getItem('gloss_favorites');
      if (favs) {
        const lista = JSON.parse(favs);
        this.isLiked = lista.some((p: any) => p.id === this.producto.id);
      } else {
        this.isLiked = false;
      }
      console.log(`📱 [GLOSS FAVS] ¿Producto favorito local?: ${this.isLiked}`);
    }
  }

  async toggleLike() {
    if (!this.producto || !this.producto.id) return;

    const user = this.auth.currentUser;

    if (user) {
      try {
        const clienteRef = doc(db, 'clientes', user.uid);

        if (this.isLiked) {
          this.isLiked = false;
          await updateDoc(clienteRef, { favoritos: arrayRemove(this.producto.id) });
          console.log("☁️ Removido de Firebase favoritos");
        } else {
          this.isLiked = true;
          await updateDoc(clienteRef, { favoritos: arrayUnion(this.producto.id) });
          console.log("☁️ Añadido a Firebase favoritos");
        }
      } catch (error) {
        console.error("🚨 Error al actualizar favoritos en Firebase:", error);
      }
    } else {
      const favs = localStorage.getItem('gloss_favorites');
      let lista = favs ? JSON.parse(favs) : [];
      const index = lista.findIndex((p: any) => p.id === this.producto.id);

      if (index >= 0) {
        lista.splice(index, 1);
        this.isLiked = false;
      } else {
        lista.push(this.producto);
        this.isLiked = true;
      }
      localStorage.setItem('gloss_favorites', JSON.stringify(lista));
      console.log("📱 Guardado en LocalStorage favoritos");
    }
  }

  async anadirAlCarrito() {
    if (!this.producto) return;

    if (this.tonoSeleccionado === null || this.tonoSeleccionado === undefined) {
      console.warn('Bloqueado: Por favor selecciona un tono.');
      return; 
    }

    if (this.tonoSeleccionado !== 'Único' && this.esTonoAgotado(this.tonoSeleccionado)) {
      console.warn(`🚨 Bloqueado: El tono ${this.tonoSeleccionado} no cuenta con existencias.`);
      return; 
    }

    const tonoParaEnviar = this.tonoSeleccionado === 'Único' ? '' : String(this.tonoSeleccionado);

    this.carritoService.agregarProducto(
      this.producto, 
      this.cantidad, 
      tonoParaEnviar
    );
    console.log('¡Añadido localmente!', this.producto.nombre);

    const user = this.auth.currentUser;
    if (user) {
      try {
        const clienteRef = doc(db, 'clientes', user.uid);
        await updateDoc(clienteRef, {
          carrito: this.carritoService.getCarrito()
        });
        console.log("☁️ Nube de GLOSS sincronizada.");
      } catch (error) {
        console.error("🚨 Error al sincronizar con Firebase:", error);
      }
    }

    this.navCtrl.navigateForward('/carrito');
  }

  regresar() {
    this.navCtrl.navigateBack(this.origen);
  }
}