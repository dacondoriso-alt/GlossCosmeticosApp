import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router'; 
import { NavController, IonContent, IonIcon } from '@ionic/angular/standalone'; 

import { BottomNavbarComponent } from '../../components/bottom-navbar/bottom-navbar.component';

import { doc, getDoc, updateDoc, arrayRemove } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../../firebaseConfig';

@Component({
  selector: 'app-favoritos',
  templateUrl: './favoritos.page.html',
  styleUrls: ['./favoritos.page.scss'],
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    IonContent, 
    IonIcon,     
    BottomNavbarComponent 
  ]
})
export class FavoritosPage implements OnInit {
  
  productosLikes: any[] = []; 
  pantallaLista: boolean = false; 
  pestanaActiva: string = 'likes'; 

  viajoDesde: string = 'home'; 

  constructor(
    private router: Router,
    private navCtrl: NavController
  ) {
    const navegacionActual = this.router.getCurrentNavigation();
    if (navegacionActual && navegacionActual.extras.state) {
      this.viajoDesde = navegacionActual.extras.state['ordenVieneDe'] || 'home';
    }
  }

  ngOnInit() {
    this.cargarFavoritos();
  }

  ionViewWillEnter() {
    this.cargarFavoritos();
  }

  ionViewDidEnter() {
    setTimeout(() => {
      this.pantallaLista = true; 
    }, 40); 
  }

  async cargarFavoritos() {
    try {
      const auth = getAuth();
      const usuarioActivo = auth.currentUser;

      if (usuarioActivo) {
        console.log("👑 Jalando favoritos en paralelo a la velocidad de la luz...");
        const clienteRef = doc(db, 'clientes', usuarioActivo.uid);
        const clienteSnap = await getDoc(clienteRef);

        if (clienteSnap.exists()) {
          const datosCliente = clienteSnap.data();
          const listaIdsFavoritos: string[] = datosCliente['favoritos'] || [];

          const promesasProductos = listaIdsFavoritos.map(async (idProd) => {
            const prodRef = doc(db, 'productos', idProd);
            const prodSnap = await getDoc(prodRef);
            
            if (prodSnap.exists()) {
              const data = prodSnap.data();

            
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
                }, 0);
                hayStockTotal = sumaInterna > 0;
              }

              
              const fotos = data['fotos'] || [];
              const imagenUrl = fotos.length > 0 ? fotos[0] : 'https://via.placeholder.com/150';

              return {
                id: prodSnap.id,
                nombre: data['nombre'] || 'Sin Nombre',
                marca: data['marca'] || 'Gloss Cosmetics',
                precio: precioNormal,
                precioOferta: precioDescuento,
                sale: !!precioDescuento,
                disponible: hayStockTotal,
                categoria: data['categoria'] || '',
                descripcion: data['descripcion'] || '', 
                tonos: data['tonos'] || null, 
                fotos: fotos,
                imagen: data['imagen'] || imagenUrl
              };
            }
            return null;
          });

          const resultados = await Promise.all(promesasProductos);
          
          this.productosLikes = resultados.filter(p => p !== null);
        }
      } else {
    
        console.log("📱 Modo invitada: Leyendo memoria local.");
        const guardados = localStorage.getItem('gloss_favorites');
        this.productosLikes = guardados ? JSON.parse(guardados) : [];
        
        this.productosLikes = this.productosLikes.map((producto: any) => {
          if (producto.fotos && Array.isArray(producto.fotos) && producto.fotos.length > 0 && !producto.imagen) {
            producto.imagen = producto.fotos[0];
          }
          return producto;
        });
      }

    } catch (error) {
      console.error("🚨 Error en la carga rápida de favoritos:", error);
    }
  }

 
  async quitarLike(producto: any) {
 
    this.productosLikes = this.productosLikes.filter(p => p.id !== producto.id);

    try {
      const auth = getAuth();
      const usuarioActivo = auth.currentUser;

      if (usuarioActivo) {
        const clienteRef = doc(db, 'clientes', usuarioActivo.uid);
        
       
        await updateDoc(clienteRef, {
          favoritos: arrayRemove(producto.id) 
        });
        
        console.log(`✅ ID ${producto.id} removido del campo favoritos de la clienta.`);
      } else {
      
        localStorage.setItem('gloss_favorites', JSON.stringify(this.productosLikes));
      }
    } catch (error) {
      console.error("🚨 Error al remover el ID del arreglo de favoritos:", error);
    }
  }

  regresarAlHome() {
    this.pantallaLista = false; 
    if (this.viajoDesde === 'perfil') {
      this.navCtrl.navigateRoot('/perfil', { animated: true, animationDirection: 'back' });
    } else {
      this.navCtrl.navigateRoot('/home', { animated: true, animationDirection: 'back' });
    }
  }

  irADetalle(producto: any) {
    this.navCtrl.navigateForward('/detalledeproducto', {
      state: { 
        producto: producto,
        origen: '/favoritos' 
      }
    });
  }
}