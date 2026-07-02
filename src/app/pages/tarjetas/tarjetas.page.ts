import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, AlertController, LoadingController, NavController } from '@ionic/angular';
import { doc, onSnapshot, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { getAuth, onAuthStateChanged } from 'firebase/auth'; 
import { db } from '../../firebaseConfig'; 
import { addIcons } from 'ionicons';
import { trashOutline, cardOutline, arrowBackOutline } from 'ionicons/icons';

@Component({
  selector: 'app-tarjetas',
  templateUrl: './tarjetas.page.html',
  styleUrls: ['./tarjetas.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class TarjetasPage implements OnInit, OnDestroy {

  usuarioId: string | null = null; 
  
  tarjetasList: any[] = [];
  cargandoTarjetas: boolean = true;
  
  private unsubscribeCliente: any = null;
  private auth = getAuth(); 

  constructor(
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private navCtrl: NavController
  ) {
    addIcons({ trashOutline, cardOutline, arrowBackOutline });
  }

  ngOnInit() {
    this.verificarSesionDelCliente();
  }

  regresar() {
    this.navCtrl.back();
  }

  
  verificarSesionDelCliente() {
    onAuthStateChanged(this.auth, (user) => {
      if (user) {
       
        this.usuarioId = user.uid;
        this.escucharClienteEnTiempoReal();
      } else {
       
        console.warn("No hay ninguna cuenta registrada activa en la app.");
        this.cargandoTarjetas = false;
        
      }
    });
  }

  
  escucharClienteEnTiempoReal() {
    if (!this.usuarioId) return;

    this.cargandoTarjetas = true;
    const clienteRef = doc(db, 'clientes', this.usuarioId);

    this.unsubscribeCliente = onSnapshot(clienteRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        this.tarjetasList = data['tarjetas'] || [];
      } else {
        this.tarjetasList = [];
      }
      this.cargandoTarjetas = false;
    }, (error) => {
      console.error("Error escuchando datos del cliente en GLOSS:", error);
      this.cargandoTarjetas = false;
    });
  }

  
  async abrirFormularioTarjeta() {
    if (!this.usuarioId) {
      console.error("No se puede agregar tarjeta sin una cuenta registrada.");
      return;
    }

    const alert = await this.alertCtrl.create({
      header: 'Nueva Tarjeta 💳',
      subHeader: 'Ingresa los datos para tus compras express',
      cssClass: 'alerta-gloss-tarjeta',
      inputs: [
        { name: 'titular', type: 'text', placeholder: 'Nombre del Titular (Ej: Dale Soria)' },
        { 
          name: 'numero', 
          type: 'text', 
          placeholder: 'Número de Tarjeta (16 dígitos)',
          attributes: { maxlength: 16 }
        },
        { name: 'mes', type: 'text', placeholder: 'Mes Venc. (MM)', attributes: { maxlength: 2 } },
        { name: 'anio', type: 'text', placeholder: 'Año Venc. (AA)', attributes: { maxlength: 2 } }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (data) => {
            const numeroLimpio = data.numero.replace(/\s+/g, '');
            
            if (!data.titular.trim() || numeroLimpio.length < 16 || data.mes.length < 2 || data.anio.length < 2) {
              alert.message = 'Por favor, completa todos los campos correctamente.';
              return false;
            }

            this.guardarTarjetaEnArreglo(data, numeroLimpio);
            return true;
          }
        }
      ]
    });

    await alert.present();
  }

  
  async guardarTarjetaEnArreglo(data: any, numeroLimpio: string) {
    if (!this.usuarioId) return;

    const loading = await this.loadingCtrl.create({ message: 'Vinculando tarjeta...' });
    await loading.present();

    const ultimosCuatro = numeroLimpio.substring(numeroLimpio.length - 4);
    const marcaTarjeta = numeroLimpio.startsWith('4') ? 'Visa' : 'Mastercard';

    const nuevaTarjeta = {
      idTarjetaTmp: 'card_' + Date.now(),
      titular: data.titular.toUpperCase().trim(),
      nroEnmascarado: `**** **** **** ${ultimosCuatro}`,
      marca: marcaTarjeta,
      mes: data.mes.padStart(2, '0'),
      anio: data.anio
    };

    try {
      const clienteRef = doc(db, 'clientes', this.usuarioId);
      await updateDoc(clienteRef, {
        tarjetas: arrayUnion(nuevaTarjeta)
      });
    } catch (error) {
      console.error("Error al añadir tarjeta:", error);
    } finally {
      loading.dismiss();
    }
  }

  
  async eliminarTarjeta(tarjetaObjeto: any) {
    if (!this.usuarioId) return;

    const clienteRef = doc(db, 'clientes', this.usuarioId);
    try {
      await updateDoc(clienteRef, {
        tarjetas: arrayRemove(tarjetaObjeto)
      });
    } catch (error) {
      console.error("Error al remover tarjeta:", error);
    }
  }

  ngOnDestroy() {
    if (this.unsubscribeCliente) {
      this.unsubscribeCliente();
    }
  }
}