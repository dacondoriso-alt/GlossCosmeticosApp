import { Injectable } from '@angular/core';
import { collection, query, getDocs } from 'firebase/firestore';
import { db } from '../firebaseConfig';

@Injectable({
  providedIn: 'root'
})
export class NotificacionesService {

  constructor() {}

  async obtenerNotificaciones(usuarioId: string | null): Promise<any[]> {
    try {
      const notificacionesRef = collection(db, 'notificaciones');
      const querySnapshot = await getDocs(query(notificacionesRef));
      
      const todas: any[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        
        const dbClienteId = data['clienteId'] ? String(data['clienteId']).trim().toLowerCase() : '';
        const userSesion = usuarioId ? String(usuarioId).trim().toLowerCase() : '';

        if (dbClienteId === 'global' || dbClienteId === 'todos' || (userSesion && dbClienteId === userSesion) || userSesion === 'true') {
          todas.push({
            id: doc.id,
            ...data
          });
        }
      });

      todas.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
      
      return todas;
    } catch (error) {
      console.error("Error en el servicio de notificaciones:", error);
      return [];
    }
  }
}