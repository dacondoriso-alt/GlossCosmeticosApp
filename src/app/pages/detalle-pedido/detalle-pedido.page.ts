import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, NavController } from '@ionic/angular';
import { ActivatedRoute } from '@angular/router';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';

import * as html2pdf from 'html2pdf.js';

@Component({
  selector: 'app-detalle-pedido',
  templateUrl: './detalle-pedido.page.html',
  styleUrls: ['./detalle-pedido.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class DetallePedidoPage implements OnInit, OnDestroy {

  pedidoId: string | null = null;
  pedido: any = null;
  cargando: boolean = true;
  productosList: any[] = [];
  private unsubscribe: any = null;

  constructor(
    private route: ActivatedRoute,
    private navCtrl: NavController
  ) {
    addIcons({ arrowBackOutline });
  }

  ngOnInit() {
    this.pedidoId = this.route.snapshot.paramMap.get('id');
    if (this.pedidoId) {
      this.obtenerDetallePedido(this.pedidoId);
    } else {
      this.navCtrl.back();
    }
  }

  private limpiarPrecio(valor: any): number {
    if (valor === null || valor === undefined || valor === '') return 0;
    if (typeof valor === 'number') return valor;
    const numeroLimpio = valor.toString().replace(/[^\d.]/g, '');
    return parseFloat(numeroLimpio) || 0;
  }

  obtenerDetallePedido(id: string) {
    this.cargando = true;
    const docRef = doc(db, 'pedidos', id);

    this.unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        
        let d = new Date();
        if (data['fecha']) {
          d = data['fecha'].toDate ? data['fecha'].toDate() : new Date(data['fecha']);
        }
        const fechaTxt = d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
        const horaTxt = d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true });

        const idFull = id.toUpperCase();
        const idCorto = idFull.startsWith('GLOSS-') ? idFull : `#GLOSS-${idFull.substring(idFull.length - 5)}`;

        const rawItems = data['items'] || [];
        this.productosList = rawItems.map((item: any) => {
          const precioRegularNum = this.limpiarPrecio(item.precio);
          const precioOfertaNum = this.limpiarPrecio(item.precioOferta);
          
          let precioFinal = precioRegularNum;
          let precioAntes = null;

          if (precioOfertaNum > 0 && precioOfertaNum < precioRegularNum) {
            precioFinal = precioOfertaNum;
            precioAntes = precioRegularNum;
          } else if (precioOfertaNum > 0) {
            precioFinal = precioOfertaNum;
          }

          return {
            nombre: item.nombre || 'Producto Gloss',
            tono: item.tono || 'Único',
            cantidad: item.cantidad || 1,
            precioAhora: precioFinal,
            precioAntes: precioAntes
          };
        });

        const subtotalCalculado = this.productosList.reduce((sum, p) => sum + (p.precioAhora * p.cantidad), 0);
        
        const costoEnvio = Number(data['costoEnvio']) || 0;
        const totalPagado = Number(data['total']) || 0;
        
        let descuentoCalculado = Number(data['descuentoMonto']) || 0;
        if (descuentoCalculado === 0) {
          const diferencia = (subtotalCalculado + costoEnvio) - totalPagado;
          if (diferencia > 0.1) { 
            descuentoCalculado = diferencia;
          }
        }

        this.pedido = {
          idFormateado: idCorto,
          fechaFull: `${fechaTxt}, ${horaTxt}`,
          estado: data['estado'] || 'Pendiente',
          metodoPago: data['metodo'] || 'YAPE',
          metodoEntrega: data['envio'] === 'recojo' ? 'Recojo en Tienda' : 'Envío a Domicilio',
          sede: data['sede'] || 'No aplica (Envío)',
          costoEnvio: costoEnvio,
          descuento: descuentoCalculado,
          subtotal: subtotalCalculado,
          total: totalPagado
        };
      }
      this.cargando = false;
    });
  }

  regresar() {
    this.navCtrl.back();
  }

  descargarPDF() {
    console.log("Iniciando descarga de PDF...");
    const elemento = document.getElementById('boleta-imprimible');
    
    if (!elemento) {
      console.error("No se encontró el contenedor 'boleta-imprimible'");
      return;
    }

    const opciones = {
      margin:       12,
      filename:     `boleta_gloss_${this.pedido?.idFormateado || 'pedido'}.pdf`,
      image:        { type: 'jpeg' as const, quality: 0.98 }, 
      html2canvas:  { scale: 2, useCORS: true },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' as const } 
    };

    try {
      const creadorPdf = html2pdf.default || html2pdf;
      creadorPdf().set(opciones).from(elemento).save();
      console.log("¡PDF generado correctamente!");
    } catch (error) {
      console.error("🚨 Error ejecutando la librería html2pdf:", error);
    }
  }

  ngOnDestroy() {
    if (this.unsubscribe) this.unsubscribe();
  }
}