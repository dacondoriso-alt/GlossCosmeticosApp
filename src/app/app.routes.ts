import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'intro1',
    pathMatch: 'full',
  },
  {
    path: 'intro1',
    loadComponent: () =>
      import('./pages/intro1/intro1.page')
        .then((m) => m.Intro1Page),
  },
  {
    path: 'intro2',
    loadComponent: () =>
      import('./pages/intro2/intro2.page')
        .then((m) => m.Intro2Page),
  },
  {
    path: 'home',
    loadComponent: () =>
      import('./pages/home/home.page')
        .then((m) => m.HomePage),
  },
  {
    path: 'favoritos',
    loadComponent: () =>
      import('./pages/favoritos/favoritos.page')
        .then((m) => m.FavoritosPage),
  },
  {
    path: 'detalledeproducto',
    loadComponent: () =>
      import('./pages/detalledeproducto/detalledeproducto.page')
        .then((m) => m.DetalledeproductoPage),
  },
  {
    path: 'carrito',
    loadComponent: () =>
      import('./pages/carrito/carrito.page')
        .then((m) => m.CarritoPage),
  },
  
  {
    path: 'perfil',
    loadComponent: () =>
      import('./pages/perfil/perfil.page')
        .then((m) => m.PerfilPage),
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'pago',
    loadComponent: () => 
      import('./pages/pago/pago.page')
        .then((m) => m.PagoPage),
  },

  {
    path: 'notificaciones',
    loadComponent: () => 
      import('./pages/notificaciones/notificaciones.page')
        .then((m) => m.NotificacionesPage),
  },
  {
  path: 'mi-cuenta',
  loadComponent: () => 
    import('./pages/mi-cuenta/mi-cuenta.page')
      .then((m) => m.MiCuentaPage), 
},
  {
    path: 'pedidos',
    loadComponent: () => 
      import('./pages/pedidos/pedidos.page')
        .then((m) => m.PedidosPage),
  },
  {
  path: 'detalle-pedido/:id',
  loadComponent: () => import('./pages/detalle-pedido/detalle-pedido.page').then( m => m.DetallePedidoPage)
},
{
    path: 'tarjetas',
    loadComponent: () => 
      import('./pages/tarjetas/tarjetas.page')
        .then((m) => m.TarjetasPage),
  },
  {
    path: 'direcciones',
    loadComponent: () => 
      import('./pages/direcciones/direcciones.page')
        .then((m) => m.DireccionesPage),
  },

  {
    path: 'centro-ayuda',
    loadComponent: () => 
      import('./pages/centro-ayuda/centro-ayuda.page')
        .then((m) => m.CentroAyudaPage),
  },
];