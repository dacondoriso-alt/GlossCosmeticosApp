import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, AlertController, LoadingController, NavController } from '@ionic/angular';
import { doc, onSnapshot, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { db } from '../../firebaseConfig'; 
import { addIcons } from 'ionicons';
import { trashOutline, locationOutline, arrowBackOutline } from 'ionicons/icons';

@Component({
  selector: 'app-direcciones',
  templateUrl: './direcciones.page.html',
  styleUrls: ['./direcciones.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class DireccionesPage implements OnInit, OnDestroy {

  usuarioId: string | null = null;
  direccionesList: any[] = [];
  cargandoDirecciones: boolean = true;
  
  private unsubscribeCliente: any = null;
  private auth = getAuth();

  constructor(
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private navCtrl: NavController
  ) {
   
    addIcons({ trashOutline, locationOutline, arrowBackOutline });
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
        this.escucharDireccionesEnTiempoReal();
      } else {
        console.warn("No hay ninguna cuenta activa en GLOSS.");
        this.cargandoDirecciones = false;
      }
    });
  }

  escucharDireccionesEnTiempoReal() {
    if (!this.usuarioId) return;

    this.cargandoDirecciones = true;
    const clienteRef = doc(db, 'clientes', this.usuarioId);

    this.unsubscribeCliente = onSnapshot(clienteRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
     
        this.direccionesList = data['direcciones'] || [];
      } else {
        this.direccionesList = [];
      }
      this.cargandoDirecciones = false;
    }, (error) => {
      console.error("Error escuchando direcciones en GLOSS:", error);
      this.cargandoDirecciones = false;
    });
  }

  async abrirFormularioDireccion() {
    if (!this.usuarioId) return;

    const alert = await this.alertCtrl.create({
      header: 'Nueva Dirección 📍',
      subHeader: 'Registra tu ubicación para tus envíos express',
      cssClass: 'alerta-gloss-tarjeta',
      inputs: [
        { 
          name: 'direccion', 
          type: 'text', 
          placeholder: 'Ej: Av. Larco 456, Int. 3, Miraflores' 
        }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (data) => {
            if (!data.direccion.trim() || data.direccion.length < 5) {
              alert.message = 'Por favor, ingresa una dirección más específica.';
              return false; 
            }
            this.guardarDireccionEnArreglo(data.direccion);
            return true;
          }
        }
      ]
    });

    await alert.present();
  }

  
  async guardarDireccionEnArreglo(direccionTexto: string) {
    if (!this.usuarioId) return;

    const loading = await this.loadingCtrl.create({ message: 'Guardando ubicación...' });
    await loading.present();

    const nuevaDireccion = {
      idDireccionTmp: 'dir_' + Date.now(),
      texto: direccionTexto.toUpperCase().trim(),
      fechaRegistro: new Date()
    };

    try {
      const clienteRef = doc(db, 'clientes', this.usuarioId);
      await updateDoc(clienteRef, {
        direcciones: arrayUnion(nuevaDireccion)
      });
    } catch (error) {
      console.error("Error al añadir dirección al perfil:", error);
    } finally {
      loading.dismiss();
    }
  }


  async eliminarDireccion(direccionObjeto: any) {
    if (!this.usuarioId) return;

    const clienteRef = doc(db, 'clientes', this.usuarioId);
    try {
      await updateDoc(clienteRef, {
        direcciones: arrayRemove(direccionObjeto)
      });
    } catch (error) {
      console.error("Error al remover dirección de GLOSS:", error);
    }
  }

  ngOnDestroy() {
    if (this.unsubscribeCliente) {
      this.unsubscribeCliente();
    }
  }
}