import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavController, IonContent, IonIcon, ToastController } from '@ionic/angular/standalone'; 

import { auth, db } from '../../firebaseConfig'; 

import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

import { addIcons } from 'ionicons';
import { 
  arrowBackOutline, mailOutline, lockClosedOutline, 
  personOutline, eyeOutline, eyeOffOutline, arrowForwardOutline 
} from 'ionicons/icons';
import { CarritoService } from '../../services/carrito.service'; 

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonIcon]
})
export class LoginPage implements OnInit {

  esModoLogin: boolean = true; 
  mostrarContrasena: boolean = false;
  mensajeError: string = '';
  cargando: boolean = false; 
  datosForm = {
    nombre: '',
    correo: '',
    contrasena: ''
  };

  private firebaseAuth = auth;
  private firebaseDb = db;

  constructor(
    private navCtrl: NavController,
    private carritoService: CarritoService, 
    private toastCtrl: ToastController
  ) {
    addIcons({
      arrowBackOutline, mailOutline, lockClosedOutline, 
      personOutline, eyeOutline, eyeOffOutline, arrowForwardOutline
    });
  }

  ngOnInit() {}

  alternarModo() {
    this.esModoLogin = !this.esModoLogin;
    this.mensajeError = '';
  }

  async mostrarMensajeBienvenida(nombreUsuario: string, esNuevoRegistro: boolean) {
    const mensaje = esNuevoRegistro 
      ? `¡Bienvenida a GLOSS, ${nombreUsuario}! ✨ Tu cuenta ha sido creada con éxito. 💖`
      : `¡Qué bueno verte de nuevo, ${nombreUsuario}! 🥰 Preparamos tu bolso de compras.`;

    const toast = await this.toastCtrl.create({
      message: mensaje,
      duration: 3000,
      position: 'top', 
      cssClass: 'toast-bienvenida-gloss', 
      buttons: [
        {
          text: 'Ok',
          role: 'cancel'
        }
      ]
    });
    await toast.present();
  }

  async procesarAutenticacion() {
    this.mensajeError = '';
    this.cargando = true;
    const correoLimpio = this.datosForm.correo.trim();
    const { contrasena, nombre } = this.datosForm;

    try {
      if (this.esModoLogin) {
       
        const credencialUsuario = await signInWithEmailAndPassword(this.firebaseAuth, correoLimpio, contrasena);
        const uid = credencialUsuario.user.uid;

        this.limpiarCarritoViejo();

        let nombreParaMostrar = 'Bella Usuaria';

        const docRef = doc(this.firebaseDb, 'clientes', uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const datosCliente = docSnap.data();
          localStorage.setItem('gloss_user', JSON.stringify(datosCliente));
          nombreParaMostrar = datosCliente['nombre'] || nombreParaMostrar;
          
          if (datosCliente['carrito']) {
            this.carritoService.reemplazarCarrito(datosCliente['carrito']);
          }
        } else {
          localStorage.setItem('gloss_user', JSON.stringify({ email: correoLimpio, nombre: nombreParaMostrar }));
        }

        localStorage.setItem('usuarioConectado', 'true');
        this.cargando = false;

        await this.mostrarMensajeBienvenida(nombreParaMostrar, false);

        this.navCtrl.back();

      } else {
    
        if (!nombre.trim()) {
          this.mensajeError = 'Por favor, escribe tu nombre completo. ❌';
          this.cargando = false;
          return;
        }

        const credencialUsuario = await createUserWithEmailAndPassword(this.firebaseAuth, correoLimpio, contrasena);
        const uid = credencialUsuario.user.uid;

        this.limpiarCarritoViejo();

        const nuevoCliente = {
          email: correoLimpio,
          nombre: nombre.trim(),
          rol: 'cliente',
          fechaRegistro: new Date().toISOString(),
          favoritos: [],
          pedidos: [],
          carrito: [] 
        };

        await setDoc(doc(this.firebaseDb, 'clientes', uid), nuevoCliente);

        localStorage.setItem('gloss_user', JSON.stringify(nuevoCliente));
        localStorage.setItem('usuarioConectado', 'true');

        this.cargando = false;

        await this.mostrarMensajeBienvenida(nuevoCliente.nombre, true);

        this.navCtrl.back();
      }

    } catch (error: any) {
      this.cargando = false; 
      console.error('Error completo en Firebase:', error);
      
      if (error.code) {
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
          this.mensajeError = 'Correo o contraseña incorrectos. Mírate bien al espejo, reina. ❌';
        } else if (error.code === 'auth/email-already-in-use') {
          this.mensajeError = 'Este correo ya está registrado con otra hermosa cuenta. ❌';
        } else if (error.code === 'auth/weak-password') {
          this.mensajeError = 'La contraseña es muy débil. Ponle mínimo 6 caracteres. ❌';
        } else {
          this.mensajeError = `Error de Firebase [${error.code}]: ${error.message}`;
        }
      } else {
        this.mensajeError = 'Error de conexión: Verifica tu red o archivo de configuración. ❌';
      }
    }
  }

  private limpiarCarritoViejo() {
    if (typeof this.carritoService.vaciarCarrito === 'function') {
      this.carritoService.vaciarCarrito();
    }
    localStorage.removeItem('gloss_cart');
    localStorage.removeItem('gloss_carrito');
  }

  regresar() {
    this.navCtrl.back();
  }
}