import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonHeader, IonToolbar, IonTitle, IonIcon, IonSpinner, IonList, IonItem, IonLabel, IonNote } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cubeOutline, ticketOutline, heartOutline, notificationsOutline } from 'ionicons/icons';
import { NotificacionesService } from '../../services/notificaciones.service';
import { BottomNavbarComponent } from '../../components/bottom-navbar/bottom-navbar.component';

@Component({
  selector: 'app-notificaciones',
  templateUrl: './notificaciones.page.html',
  styleUrls: ['./notificaciones.page.scss'],
  standalone: true,
  imports: [
    CommonModule, IonContent, IonHeader, IonToolbar, IonTitle, IonIcon, IonSpinner, IonList, IonItem, IonLabel, BottomNavbarComponent
  ]
})
export class NotificacionesPage implements OnInit {

  notificaciones: any[] = [];
  cargando: boolean = true;
  pestanaActiva: string = 'notificaciones';

  constructor(private notificacionesService: NotificacionesService) {
    addIcons({ 
      'box': cubeOutline, 
      'ticket': ticketOutline, 
      'heart': heartOutline,
      'bell': notificationsOutline 
    });
  }

  ngOnInit() {
    this.cargarLista();
  }

  ionViewWillEnter() {
    this.cargarLista();
  }

  async cargarLista() {
    this.cargando = true;
    
    const usuarioLogueado = localStorage.getItem('gloss_user_id') || localStorage.getItem('usuarioConectado') || null;
    
    this.notificaciones = await this.notificacionesService.obtenerNotificaciones(usuarioLogueado);
    this.cargando = false;
  }
}