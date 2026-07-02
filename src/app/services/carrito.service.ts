import { Injectable } from '@angular/core';

import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig'; 

@Injectable({
  providedIn: 'root'
})
export class CarritoService {

  private carrito: any[] = [];

  private detallesPagoTemporal: any = null;

  constructor() {
  
    const guardado = localStorage.getItem('gloss_carrito');
    if (guardado) {
  
      const listaParseada = JSON.parse(guardado);
      this.carrito = Array.isArray(listaParseada) ? listaParseada.map(p => this.sanitizarProducto(p)) : [];
    }
  }


  private sanitizarProducto(producto: any): any {
    const limpiarNum = (valor: any) => {
      if (!valor) return 0;
      if (typeof valor === 'number') return valor;
      const num = Number(valor.toString().replace(/[^\d.]/g, ''));
      return isNaN(num) ? 0 : num;
    };

    const precioBase = producto.precioOferta ? limpiarNum(producto.precioOferta) : limpiarNum(producto.precio);

    return {
      ...producto,
      precio: precioBase, 
      precioOferta: producto.precioOferta ? limpiarNum(producto.precioOferta) : ''
    };
  }


  getCarrito() {
    return this.carrito;
  }


  agregarProducto(producto: any, cantidad: number, tono: any) {

    const encontrado = this.carrito.find(p => p.id === producto.id && p.tono === tono);

    if (encontrado) {
      encontrado.cantidad += cantidad;
    } else {
      const idInternoDinamico = `${producto.id}-tono${tono}`;
      
  
      const productoLimpio = this.sanitizarProducto(producto);

      this.carrito.push({
        ...productoLimpio,
        idInterno: idInternoDinamico,
        tono: tono,
        cantidad: cantidad
      });
    }

    this.guardarEnStorage();
  }

  decrementarCantidad(index: number) {
    if (this.carrito[index].cantidad > 1) {
      this.carrito[index].cantidad--;
    } else {
      this.eliminarProducto(index);
    }
    this.guardarEnStorage();
  }

  incrementarCantidad(index: number) {
    this.carrito[index].cantidad++; 
    this.guardarEnStorage();
  }

  eliminarProducto(index: number) {
    this.carrito.splice(index, 1);
    this.guardarEnStorage();
  }


  limpiarCarrito() {
    this.carrito = []; 
    localStorage.removeItem('gloss_carrito'); 
    console.log('🛍️ ¡Bolso de Gloss Cosmetics vaciado con éxito!');
  }

  vaciarCarrito() {
    this.limpiarCarrito();
  }


  reemplazarCarrito(nuevaLista: any[]) {
    const listaFormateada = nuevaLista || [];
 
    this.carrito = listaFormateada.map(p => this.sanitizarProducto(p)); 
    this.guardarEnStorage();
    console.log('☁️ [GLOSS] Carrito de la nube sincronizado y convertido a numérico localmente:', this.carrito);
  }

  obtenerTotal() {
    if (!this.carrito || this.carrito.length === 0) return 0;
    
    return this.carrito.reduce((acc, p) => {
      const precioProducto = p.precio || 0;
      const cantidadProducto = p.cantidad || 1;
      return acc + (Number(precioProducto) * Number(cantidadProducto));
    }, 0);
  }

  obtenerContador() {
    return this.carrito.reduce((acc, p) => acc + p.cantidad, 0);
  }

  async validarCuponEnBaseDeDatos(codigo: string): Promise<number> {
    try {
      const docRef = doc(db, 'cupones', codigo);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const datosCupon = docSnap.data();
        if (datosCupon['activo'] === true) {
          return Number(datosCupon['porcentaje']) || 0;
        }
      }
      return 0;
    } catch (error) {
      console.error("Error consultando Firestore desde CarritoService:", error);
      throw error;
    }
  }


  setDetallesPagoTemporal(datos: any) {
    this.detallesPagoTemporal = datos;
  }

  getDetallesPagoTemporal() {
    return this.detallesPagoTemporal;
  }

  private guardarEnStorage() {
    localStorage.setItem('gloss_carrito', JSON.stringify(this.carrito));
  }
}