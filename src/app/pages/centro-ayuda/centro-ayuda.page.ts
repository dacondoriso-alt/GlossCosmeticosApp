import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, NavController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { 
  arrowBackOutline, chevronDownOutline, chevronUpOutline, 
  logoWhatsapp, callOutline, mailOutline 
} from 'ionicons/icons';

interface FAQ {
  pregunta: string;
  respuesta: string;
  abierto: boolean;
}

@Component({
  selector: 'app-centro-ayuda',
  templateUrl: './centro-ayuda.page.html',
  styleUrls: ['./centro-ayuda.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class CentroAyudaPage {

  faqs: FAQ[] = [
    {
      pregunta: '¿Cuánto tiempo tarda en llegar mi delivery?',
      respuesta: 'Los envíos en Lima Metropolitana tardan entre 24 a 48 horas útiles. Para provincias, el tiempo estimado es de 3 a 5 días hábiles vía Olva Courier o Shalom.',
      abierto: false
    },
    {
      pregunta: '¿Cuáles son los métodos de pago aceptados?',
      respuesta: 'Aceptamos todas las tarjetas de crédito y débito (Visa, Mastercard, Amex) guardadas en tu perfil, además de transferencias directas, Yape o Plin al finalizar tu orden.',
      abierto: false
    },
    {
      pregunta: '¿Puedo realizar cambios o devoluciones?',
      respuesta: 'Por motivos de higiene y salud, los productos de maquillaje (makeup) no aplican a cambios ni devoluciones una vez entregados. Te recomendamos revisar súper bien tu tono y productos seleccionados antes de finalizar tu compra, reina. ¡Queremos que te lleves lo perfecto para ti! ✨',
      abierto: false
    },
    {
      pregunta: '¿Dónde puedo recoger mi pedido gratis?',
      respuesta: 'Puedes seleccionar recojo gratuito en nuestras sedes oficiales de Pascana o Micaela al momento de procesar tu carrito de compras.',
      abierto: false
    }
  ];

  constructor(private navCtrl: NavController) {
    
    addIcons({ arrowBackOutline, chevronDownOutline, chevronUpOutline, logoWhatsapp, callOutline, mailOutline });
  }

  regresar() {
    this.navCtrl.back();
  }

  toggleFaq(index: number) {
    this.faqs[index].abierto = !this.faqs[index].abierto;
  }

  contactarWhatsApp() {
    window.open('https://wa.me/+51933572122?text=Hola%20GLOSS%20quiero%20ayuda%20con%20mi%20pedido', '_blank');
  }

  llamarSoporte() {
    window.open('tel:+51933572122', '_system');
  }

  enviarCorreo() {
    window.open('mailto:glosscosmeticco@glossperu.com?subject=Ayuda%20App%20Gloss', '_system');
  }
}