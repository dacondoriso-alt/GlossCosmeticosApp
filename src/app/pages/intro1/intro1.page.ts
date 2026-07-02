import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';

@Component({
  selector: 'app-intro1',
  templateUrl: './intro1.page.html',
  styleUrls: ['./intro1.page.scss'],
  imports: [IonContent]
})
export class Intro1Page implements OnInit {

  constructor(private router: Router) {}

  ngOnInit() {

    setTimeout(() => {
      this.router.navigateByUrl('/intro2');
    }, 3000);

  }

}