import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, NavController } from '@ionic/angular';
import { collection, onSnapshot } from 'firebase/firestore'; 
import { getAuth, onAuthStateChanged } from 'firebase/auth'; 
import { db } from '../../firebaseConfig';

import { addIcons } from 'ionicons';
import { arrowBackOutline, cubeOutline, chevronForwardOutline, bagHandleOutline } from 'ionicons/icons';

@Component({
  selector: 'app-pedidos',
  templateUrl: './pedidos.page.html',
  styleUrls: ['./pedidos.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class PedidosPage implements OnInit, OnDestroy {

  pedidos: any[] = [];
  cargando: boolean = true;
  userEmail: string | null = null;
  private unsubscribePedidos: any = null;

  constructor(private cdr: ChangeDetectorRef, private navCtrl: NavController) {
    addIcons({ arrowBackOutline, cubeOutline, chevronForwardOutline, bagHandleOutline });
  }

  ngOnInit() {
    const auth = getAuth();
    onAuthStateChanged(auth, (user) => {
      if (user && user.email) {
        this.userEmail = user.email.trim().toLowerCase();
        this.escucharPedidosEnTiempoReal();
      } else {
        this.revisarLocalStorage();
      }
    });
  }

  revisarLocalStorage() {
    const datosSesionLocal = localStorage.getItem('gloss_user');
    if (datosSesionLocal && datosSesionLocal !== 'null') {
      try {
        const info = JSON.parse(datosSesionLocal);
        this.userEmail = (info.email || info.clienteEmail || info.correo).trim().toLowerCase();
      } catch (e) {
        if (datosSesionLocal.includes('@')) this.userEmail = datosSesionLocal.trim().toLowerCase();
      }
    }
    if (this.userEmail) this.escucharPedidosEnTiempoReal();
    else { this.cargando = false; this.cdr.detectChanges(); }
  }

  escucharPedidosEnTiempoReal() {
    this.cargando = true;
    const pedidosRef = collection(db, 'pedidos');
    
    this.unsubscribePedidos = onSnapshot(pedidosRef, (querySnapshot) => {
      const listaTmp: any[] = [];
      const correoBuscado = this.userEmail ? this.userEmail : '';

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const correoDB = (data['clienteEmail'] || data['correo'] || data['email'] || '').toString().trim().toLowerCase();

        if (correoDB === correoBuscado) {
          let d = new Date();
          if (data['fecha']) {
            d = data['fecha'].toDate ? data['fecha'].toDate() : new Date(data['fecha']);
          }
          
          let fechaFormateada = d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' });
          let horaFormateada = d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true });

          const idDoc = doc.id.toUpperCase();
          const ultimos5Digitos = idDoc.substring(idDoc.length - 5);
          const codigoCompleto = `GLOSS-${ultimos5Digitos}`;

          const estadoDB = data['estado'] || 'Pendiente';

          listaTmp.push({ 
            id: doc.id, 
            idFormateado: codigoCompleto,
            fecha: fechaFormateada,
            hora: horaFormateada,
            total: data['total'] || 0,
            estado: estadoDB,
            fechaOriginal: d
          });
        }
      });

      this.pedidos = listaTmp.sort((a, b) => b.fechaOriginal.getTime() - a.fechaOriginal.getTime());
      this.cargando = false;
      this.cdr.detectChanges();
    });
  }

  regresar() {
    this.navCtrl.navigateBack('/perfil');
  }

 irADetalle(id: string) {
  this.navCtrl.navigateForward(['/detalle-pedido', id]);
}

  ngOnDestroy() { if (this.unsubscribePedidos) this.unsubscribePedidos(); }
}