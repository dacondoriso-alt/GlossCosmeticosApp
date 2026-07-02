import { Component } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonContent,
  IonButton
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-intro2',
  templateUrl: './intro2.page.html',
  styleUrls: ['./intro2.page.scss'],
  imports: [
    IonContent,
    IonButton
  ]
})
export class Intro2Page {

  constructor(private router: Router) {}

  ingresar() {
    this.router.navigateByUrl('/home');
  }

}