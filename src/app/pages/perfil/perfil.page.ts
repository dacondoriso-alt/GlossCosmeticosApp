import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { BottomNavbarComponent } from '../../components/bottom-navbar/bottom-navbar.component';
import { NavController } from '@ionic/angular';

import { addIcons } from 'ionicons';
import { 
  notificationsOutline,
  bagHandleOutline,
  heartOutline,
  personOutline,
  person, 
  cardOutline,
  locationOutline,
  helpCircleOutline,
  chevronForwardOutline,
  logOutOutline,
  logInOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-perfil',
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, BottomNavbarComponent]
})
export class PerfilPage implements OnInit {

  usuarioLogueado: boolean = false;
  nombreUsuario: string = 'Invitada Bella';

  ionViewWillEnter() {
    const userConectado = localStorage.getItem('usuarioConectado');
    const datosGuardados = localStorage.getItem('gloss_user');

    if (userConectado === 'true' && datosGuardados) {
      this.usuarioLogueado = true;
      const infoCliente = JSON.parse(datosGuardados);
      this.nombreUsuario = infoCliente.nombre || 'Bella Cliente';
    } else {
      this.usuarioLogueado = false;
      this.nombreUsuario = 'Invitada Bella';
    }
  }

  constructor(private navCtrl: NavController) {
    addIcons({
      notificationsOutline,
      bagHandleOutline,
      heartOutline,
      personOutline,
      person, 
      cardOutline,
      locationOutline,
      helpCircleOutline,
      chevronForwardOutline,
      logOutOutline,
      logInOutline
    });
  }

  ngOnInit() {}

  irA(seccion: string) {
    console.log('Navegando a la sección:', seccion);
    
    
    if (seccion === 'mi-cuenta' || seccion === 'cuenta') {
      this.navCtrl.navigateForward('/mi-cuenta');
    }
    
    
    if (seccion === 'pedidos') {
      this.navCtrl.navigateForward('/pedidos');
    }
    
    if (seccion === 'notificaciones') {
      this.navCtrl.navigateForward('/notificaciones');
    }
    if (seccion === 'tarjetas') {
      this.navCtrl.navigateForward('/tarjetas');
    }
    if (seccion === 'direcciones') {
      this.navCtrl.navigateForward('/direcciones');
    }
    if (seccion === 'centro-ayuda') {
      this.navCtrl.navigateForward('/centro-ayuda');
    }
  }

  irAPestanaDirecto(pestana: string) {
    let ruta = '/home';
    if (pestana === 'likes') ruta = '/favoritos';
    if (pestana === 'bolso') ruta = '/carrito';
    if (pestana === 'notis') ruta = '/notificaciones';
    
    this.navCtrl.navigateForward(ruta, {
      state: { ordenVieneDe: 'perfil' }
    });
  }

  irALoginRegistro() {
    console.log('Redirigiendo a Login/Registro...');
    this.navCtrl.navigateForward('/login'); 
  }

  cerrarSesion() {
    console.log('Cerrando sesión...');
    localStorage.removeItem('usuarioConectado'); 
    localStorage.removeItem('gloss_user');
    localStorage.removeItem('gloss_user_id');
    this.usuarioLogueado = false;
    this.navCtrl.navigateRoot('/home');
  }
}