import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router'; 
import { NavController, IonContent, IonIcon } from '@ionic/angular/standalone'; 
import { addIcons } from 'ionicons';

import {   
  arrowBackOutline, trashOutline, homeOutline, heartOutline, 
  bagHandle, personOutline, notificationsOutline, logInOutline, 
  bicycleOutline, locationOutline,
  colorPaletteOutline 
} from 'ionicons/icons';
import { CarritoService } from '../../services/carrito.service';
import { BottomNavbarComponent } from '../../components/bottom-navbar/bottom-navbar.component';

import { doc, updateDoc, getDoc, arrayUnion } from 'firebase/firestore';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { db } from '../../firebaseConfig';

@Component({
  selector: 'app-carrito',
  templateUrl: './carrito.page.html',
  styleUrls: ['./carrito.page.scss'],
  standalone: true,
  imports: [
    IonContent, 
    IonIcon, 
    CommonModule, 
    FormsModule,
    BottomNavbarComponent 
  ]
})
export class CarritoPage implements OnInit {

  usuarioLogueado: boolean = false; 
  metodoEntrega: 'delivery' | 'tienda' = 'delivery'; 
  costoEnvio: number = 10.00;                        
  
  direccionEnvio: string = '';
  telefonoContacto: string = '';
  sedeSeleccionada: string = '';

  codigoCupon: string = '';
  cuponAplicado: boolean = false;
  descuentoPorcentaje: number = 0;
  errorCupon: string = '';

  pestanaActiva: string = 'bolso'; 
  viajoDesde: string = 'home'; 

  private auth = getAuth();

  constructor(
    private router: Router,
    private navCtrl: NavController,
    public carritoService: CarritoService
  ) {
    const navegacionActual = this.router.getCurrentNavigation();
    if (navegacionActual && navegacionActual.extras.state) {
      this.viajoDesde = navegacionActual.extras.state['ordenVieneDe'] || 'home';
    }

   
    addIcons({
      arrowBackOutline, trashOutline, homeOutline, heartOutline,
      bagHandle, personOutline, notificationsOutline, logInOutline,
      bicycleOutline, locationOutline, colorPaletteOutline
    });
  }

  ngOnInit() {
    this.verificarSesionUsuario();
    
  
    onAuthStateChanged(this.auth, async (user) => {
      if (user) {
   
        const productosLocales = this.carritoService.getCarrito(); 

      
        if (!productosLocales || productosLocales.length === 0) {
          await this.cargarCarritoDesdeFirebase(user.uid);
        } else {
          console.log("📦 Manteniendo productos agregados en esta sesión local:", productosLocales);
       
          await this.sincronizarCarritoConFirebase();
        }
      }
    });
  }

  ionViewWillEnter() {
    this.verificarSesionUsuario();
  }

  verificarSesionUsuario() {
    const user = localStorage.getItem('gloss_user') || localStorage.getItem('usuarioConectado');
    this.usuarioLogueado = !!user; 
  }

  async cargarCarritoDesdeFirebase(uid: string) {
    try {
      const clienteRef = doc(db, 'clientes', uid);
      const clienteSnap = await getDoc(clienteRef);
      if (clienteSnap.exists() && clienteSnap.data()['carrito']) {
        const carritoBD = clienteSnap.data()['carrito'];
        this.carritoService.reemplazarCarrito(carritoBD);
        console.log("🛍️ Carrito recuperado desde tu cuenta de Firebase.");
      }
    } catch (error) {
      console.error("🚨 Error al bajar el carrito de Firebase:", error);
    }
  }

  async sincronizarCarritoConFirebase() {
    const user = this.auth.currentUser;
    if (user) {
      try {
        const clienteRef = doc(db, 'clientes', user.uid);
        const listaCarritoActual = this.carritoService.getCarrito(); 
        
        await updateDoc(clienteRef, {
          carrito: listaCarritoActual
        });
        console.log("☁️ Carrito guardado automáticamente en la nube de GLOSS.");
      } catch (error) {
        console.error("🚨 Error al sincronizar cambios del carrito con Firebase:", error);
      }
    }
  }

  cambiarMetodo(metodo: 'delivery' | 'tienda') {
    this.metodoEntrega = metodo;
    if (metodo === 'delivery') {
      this.costoEnvio = 10.00; 
    } else {
      this.costoEnvio = 0.00;  
    }
  }

  get formularioValido(): boolean {
    if (this.metodoEntrega === 'delivery') {
      return this.direccionEnvio.trim().length > 5 && this.telefonoContacto.trim().length >= 9;
    } else {
      return this.sedeSeleccionada === 'pascana' || this.sedeSeleccionada === 'micaela';
    }
  }

  async aplicarCupon() {
    this.errorCupon = '';
    if (!this.codigoCupon) return;

    const codigoLimpio = this.codigoCupon.trim().toUpperCase();

    try {
      const descuento = await this.carritoService.validarCuponEnBaseDeDatos(codigoLimpio);

      if (descuento > 0) {
        this.cuponAplicado = true;
        this.descuentoPorcentaje = descuento;
        console.log(`¡Cupón válido! Descuento aplicado: ${descuento}%`);
      } else {
        this.cuponAplicado = false;
        this.descuentoPorcentaje = 0;
        this.errorCupon = 'El cupón no existe o ya caducó. ❌';
      }

    } catch (error) {
      console.error("Error al procesar el cupón:", error);
      this.errorCupon = 'Ocurrió un error al validar. Inténtalo más tarde.';
    }
  }

  obtenerDescuento(): number {
    if (!this.cuponAplicado) return 0;
    const subtotal = this.carritoService.obtenerTotal();
    return (subtotal * this.descuentoPorcentaje) / 100;
  }

  obtenerTotalFinal() {
    const subtotal = this.carritoService.obtenerTotal();
    const descuento = this.obtenerDescuento();
    return subtotal - descuento + this.costoEnvio;
  }

  irALogin() {
    this.navCtrl.navigateForward('/login'); 
  }

  async sumar(index: number) { 
    this.carritoService.incrementarCantidad(index); 
    await this.sincronizarCarritoConFirebase();
  }
  
  async restar(index: number) { 
    this.carritoService.decrementarCantidad(index); 
    await this.sincronizarCarritoConFirebase();
  }
  
  async eliminar(index: number) { 
    this.carritoService.eliminarProducto(index); 
    await this.sincronizarCarritoConFirebase();
  }

  regresar() { 
    if (this.viajoDesde === 'perfil') {
      this.navCtrl.navigateRoot('/perfil', { animated: true, animationDirection: 'back' });
    } else {
      this.navCtrl.navigateRoot('/home', { animated: true, animationDirection: 'back' });
    }
  }

  async procesarCompra() {
    if (!this.formularioValido) return;

    if (this.metodoEntrega === 'delivery') {
      await this.guardarDatosContactoAutomaticos();
    }

    const resumenPedidoPrevia = {
      total: this.obtenerTotalFinal(), 
      metodoEntrega: this.metodoEntrega, 
      detalleEntrega: this.metodoEntrega === 'delivery' ? this.direccionEnvio : this.sedeSeleccionada.toUpperCase(),
      telefono: this.metodoEntrega === 'delivery' ? this.telefonoContacto.trim() : '' 
    };

    console.log('Guardando datos intermedios en el servicio:', resumenPedidoPrevia);
    
    this.carritoService.setDetallesPagoTemporal(resumenPedidoPrevia);
    this.router.navigate(['/pago']);
  }

  async guardarDatosContactoAutomaticos() {
    const user = this.auth.currentUser; 
    
    if (user) {
      const clienteRef = doc(db, 'clientes', user.uid);

      const nuevaDireccionObjeto = {
        idDireccionTmp: 'dir_' + Date.now(),
        texto: this.direccionEnvio.toUpperCase().trim(),
        fechaRegistro: new Date()
      };

      try {
        await updateDoc(clienteRef, {
          direcciones: arrayUnion(nuevaDireccionObjeto),
          telefono: this.telefonoContacto.trim()
        });
        console.log("¡Éxito total en GLOSS! Dirección y Teléfono vinculados al perfil.");
      } catch (error) {
        console.error("Error automático al guardar los datos en el cliente:", error);
      }
    }
  }
}