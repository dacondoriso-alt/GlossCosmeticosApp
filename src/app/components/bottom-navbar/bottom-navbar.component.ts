import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon, IonFooter } from '@ionic/angular/standalone'; 
import { NavController } from '@ionic/angular';
import { CarritoService } from '../../services/carrito.service';

import { addIcons } from 'ionicons';
import { 
  homeOutline, 
  homeSharp,     
  heartOutline, 
  heart,         
  bagHandleOutline, 
  bagHandle,     
  personOutline, 
  person,        
  notificationsOutline,
  notifications  
} from 'ionicons/icons';

@Component({
  selector: 'app-bottom-navbar',
  templateUrl: './bottom-navbar.component.html',
  styleUrls: ['./bottom-navbar.component.scss'],
  standalone: true,
  imports: [CommonModule, IonIcon, IonFooter]
})
export class BottomNavbarComponent implements OnInit {
  @Input() pestanaActiva: string = 'home';

  constructor(
    private navCtrl: NavController,
    public carritoService: CarritoService
  ) {
    
    addIcons({
      homeOutline,
      homeSharp,     
      heartOutline,
      heart,        
      bagHandleOutline,
      bagHandle,
      personOutline,
      person,       
      notificationsOutline,
      notifications 
    });
  }

  ngOnInit() {}

  irAPestana(pestana: string) {
    let ruta = '/home';

    switch (pestana) {
      case 'home':
        ruta = '/home';
        break;
      case 'likes':
        ruta = '/favoritos';
        break;
      case 'bolso':
        ruta = '/carrito';
        break;
      case 'perfil':
        ruta = '/perfil'; 
        break;
      case 'notis':
        ruta = '/notificaciones'; 
        break;
    }

    this.navCtrl.navigateRoot(ruta, { animated: false });
  }
}