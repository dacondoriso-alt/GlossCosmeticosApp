import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonIcon, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { lockClosedOutline } from 'ionicons/icons';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig'; 

@Component({
  selector: 'app-mi-cuenta',
  templateUrl: './mi-cuenta.page.html',
  styleUrls: ['./mi-cuenta.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonIcon, IonSpinner
  ]
})
export class MiCuentaPage implements OnInit {

  perfil: any = {
    nombre: '',
    correo: '',
    telefono: ''
  };

  usuarioId: string | null = null;
  guardando: boolean = false;

  constructor() {
    addIcons({ lockClosedOutline });
  }

  async ngOnInit() {
  
    this.usuarioId = localStorage.getItem('gloss_user_id') || localStorage.getItem('usuarioConectado');
    
   
    const datosSesionLocal = localStorage.getItem('gloss_user');
    if (datosSesionLocal) {
      const infoCliente = JSON.parse(datosSesionLocal);
      this.perfil.nombre = infoCliente.nombre || '';
      this.perfil.correo = infoCliente.correo || infoCliente.email || '';
      this.perfil.telefono = infoCliente.telefono || '';
    }


    if (this.usuarioId && this.usuarioId !== 'true') {
      await this.sincronizarConFirestore();
    }
  }

  async sincronizarConFirestore() {
    try {
      if (!this.usuarioId) return;
      const docRef = doc(db, 'clientes', this.usuarioId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
      
        this.perfil.nombre = data['nombre'] || this.perfil.nombre;
        this.perfil.correo = data['correo'] || data['email'] || this.perfil.correo;
        this.perfil.telefono = data['telefono'] || this.perfil.telefono;
      }
    } catch (error) {
      console.error("Error leyendo Firestore en segundo plano:", error);
    }
  }

  async guardarCambiosPerfil() {
    if (!this.usuarioId || this.usuarioId === 'true') return;
    this.guardando = true;

    try {
      const docRef = doc(db, 'clientes', this.usuarioId);
      
      await updateDoc(docRef, {
        nombre: this.perfil.nombre,
        telefono: this.perfil.telefono
      });

      const datosSesionLocal = localStorage.getItem('gloss_user');
      if (datosSesionLocal) {
        const infoCliente = JSON.parse(datosSesionLocal);
        infoCliente.nombre = this.perfil.nombre;
        infoCliente.telefono = this.perfil.telefono;
        localStorage.setItem('gloss_user', JSON.stringify(infoCliente));
      }

      alert("¡Tus cambios se guardaron con éxito en la base de datos, reina! 💅💖");
    } catch (error) {
      console.error("Error al actualizar la base de datos:", error);
      alert("Hubo un problema al guardar tus datos.");
    } finally {
      this.guardando = false;
    }
  }
}