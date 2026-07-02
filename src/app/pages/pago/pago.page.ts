import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CarritoService } from '../../services/carrito.service'; 
import { AlertController, ToastController } from '@ionic/angular';
import { getAuth } from 'firebase/auth';

import { CommonModule } from '@angular/common'; 
import { FormsModule } from '@angular/forms'; 
import { IonContent, IonIcon, IonSpinner } from '@ionic/angular/standalone'; 

import { addIcons } from 'ionicons';
import { 
  arrowBackOutline, 
  cardOutline, 
  phonePortraitOutline, 
  storefrontOutline, 
  bicycleOutline,
  qrCodeOutline
} from 'ionicons/icons';


import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';

@Component({
  selector: 'app-pago',
  templateUrl: './pago.page.html',
  styleUrls: ['./pago.page.scss'],
  standalone: true, 
  imports: [
    CommonModule, 
    FormsModule, 
    IonContent, 
    IonIcon, 
    IonSpinner
  ]
})
export class PagoPage implements OnInit {
  
  totalPagar: number = 0; 
  metodoEntrega: string = 'tienda'; 
  sedeO_Direccion: string = ''; 
  telefonoCliente: string = ''; 

  userEmail: string = ''; 
  userName: string = 'Hermosa';

  metodoPago: string = 'tarjeta'; 
  cargando: boolean = false; 

  numeroTarjeta: string = '';
  fechaExpiracion: string = '';
  cvv: string = '';
  nombreTitular: string = '';

  numeroOperacion: string = '';

  constructor(
    private carritoService: CarritoService,
    private router: Router,
    private alertController: AlertController,
    private toastController: ToastController
  ) {
    addIcons({
      'arrow-back-outline': arrowBackOutline,
      'card-outline': cardOutline,
      'smartphone-outline': phonePortraitOutline,
      'storefront-outline': storefrontOutline,
      'bicycle-outline': bicycleOutline,
      'qr-code-outline': qrCodeOutline
    });
  }

  async ngOnInit() {
    const datosPrevios = this.carritoService.getDetallesPagoTemporal();

    if (datosPrevios) {
      this.totalPagar = datosPrevios.total;
      this.metodoEntrega = datosPrevios.metodoEntrega;
      this.sedeO_Direccion = datosPrevios.detalleEntrega;
      this.telefonoCliente = datosPrevios.telefono || ''; 
      
      await this.cargarPerfilClienteReal();
    } else {
      this.router.navigate(['/carrito']);
    }
  }

  async cargarPerfilClienteReal() {
    try {
      const auth = getAuth();
      const usuarioActivo = auth.currentUser;

      if (usuarioActivo) {
        this.userEmail = usuarioActivo.email || '';
      
        const clienteRef = doc(db, 'clientes', usuarioActivo.uid);
        const clienteSnap = await getDoc(clienteRef);

        if (clienteSnap.exists()) {
          const datosBD = clienteSnap.data();
          
          this.userName = datosBD['nombre'] || datosBD['clienteNombre'] || 'Hermosa';
          console.log("👑 Nombre real recuperado de Firestore:", this.userName);
        }
      }
    } catch (error) {
      console.error("Error al traer el nombre de la clienta:", error);
    }
  }

  cambiarMetodoPago(metodo: string) {
    if (!this.cargando) {
      this.metodoPago = metodo;
    }
  }

  get formularioValido(): boolean {
    if (this.metodoPago === 'tarjeta') {
      return !!(this.numeroTarjeta && this.fechaExpiracion && this.cvv && this.nombreTitular);
    } else {
      return !!this.numeroOperacion;
    }
  }

  async enviarCorreoCompra(idPedido: string, total: number) {
    try {
      console.log(`⏳ Enviando comprobante real a: ${this.userEmail}...`);
      const respuesta = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: "service_f3gplub",  
          template_id: "template_nvw5kja", 
          user_id: "cuJQipUNHq0STkGm4",      
          template_params: {
            to_email: this.userEmail,
            to_name: this.userName,
            order_id: idPedido,
            total: total.toFixed(2),
          },
        }),
      });
      if (respuesta.ok) console.log("✅ ¡Correo enviado! 💌");
    } catch (error) {
      console.error("❌ Error EmailJS:", error);
    }
  }

  async confirmarPago() {
    if (!this.formularioValido || this.cargando) return;

    this.cargando = true; 

    try {
      const auth = getAuth();
      const usuarioActivo = auth.currentUser;

      if (!usuarioActivo || !usuarioActivo.email) {
        throw new Error("No se detectó una sesión activa en la App.");
      }

      const idClienteDeLaCuenta = usuarioActivo.uid; 
      const numeroAleatorio = Math.floor(10000 + Math.random() * 90000).toString(); 
      const idPedidoReal = `GLOSS-${numeroAleatorio}`;

const datosPedido: any = {
        clienteId: idClienteDeLaCuenta,
        clienteEmail: usuarioActivo.email.trim().toLowerCase(),
        clienteNombre: this.userName,
        costoEnvio: this.metodoEntrega === 'delivery' ? 10 : 0,
        descuentoMonto: 0, 
        envio: this.metodoEntrega === 'delivery' ? 'delivery' : 'recojo', 
        
        
        estado: 'Pendiente',
        
        fecha: new Date(), 
        id: idPedidoReal,
  
        items: this.carritoService.getCarrito().map(item => ({
          ...item,
          precio: typeof item.precio === 'number' ? `S/ ${item.precio.toFixed(2)}` : item.precio,
          precioOferta: item.precioOferta && typeof item.precioOferta === 'number' ? `S/ ${item.precioOferta.toFixed(2)}` : item.precioOferta
        })),
        
        metodo: this.metodoPago.toUpperCase(),
        numeroOperacion: this.metodoPago !== 'tarjeta' ? this.numeroOperacion : 'Transacción de Tarjeta Online',
        total: this.totalPagar
      };

      if (this.metodoEntrega === 'delivery') {
        datosPedido.direccionEnvio = this.sedeO_Direccion; 
        datosPedido.telefonoEnvio = this.telefonoCliente;
        datosPedido.sede = null; 
      } else {
        datosPedido.sede = this.sedeO_Direccion.toLowerCase(); 
        datosPedido.direccionEnvio = null; 
        datosPedido.telefonoEnvio = null; 
      }

      console.log('Guardando pedido con estructuras null visibles:', idPedidoReal, datosPedido);
      
      await setDoc(doc(db, 'pedidos', idPedidoReal), datosPedido);
      await new Promise(resolve => setTimeout(resolve, 1000));

      await this.enviarCorreoCompra(idPedidoReal, this.totalPagar);
      this.carritoService.limpiarCarrito(); 
      
      await this.mostrarAlertaExito(idPedidoReal);

    } catch (error) {
      console.error("🚨 Error al guardar el pedido:", error);
      this.mostrarToastError();
    } finally {
      this.cargando = false; 
    }
  }

  async mostrarAlertaExito(idPedido: string) {
    const alert = await this.alertController.create({
      header: '¡Compra Exitosa! 🎉',
      message: `Tu pago ha sido procesado. Te enviamos los detalles de tu orden a tu correo registrado (${this.userEmail}).`,
      buttons: [
        {
          text: 'Ver Detalles de la Orden',
          handler: () => {
            this.router.navigate(['/detalle-pedido', idPedido]);
          }
        }
      ]
    });
    await alert.present();
  }

  async mostrarToastError() {
    const toast = await this.toastController.create({
      message: 'Ocurrió un error al procesar el pago, chula. Inténtalo de nuevo.',
      duration: 3000,
      color: 'danger',
      position: 'bottom'
    });
    toast.present();
  }

  regresar() {
    if (!this.cargando) {
      this.router.navigate(['/carrito']);
    }
  }
}