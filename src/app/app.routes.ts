import { Routes } from '@angular/router';
import { HomeComponent } from './views/home-component/home-component';
import { ErrorComponent } from './views/shared/error-component/error-component';
import { LocationComponent } from './views/location-component/location-component';
import {AboutUsComponent } from './views/about-us-component/about-us-component';
import {ScheduleComponent } from './views/schedule-component/schedule-component';
import { ConfirmationComponent } from './views/confirmation-component/confirmation.component';
import {ContactComponent} from './views/contact-component/contact-component';
import {PaymentComponent} from './views/payment-component/payment-component';
import {PaymentCitaComponent} from './views/payment-cita-component/payment-cita-component';
import {ServicesComponent} from './views/services-component/services-component';
import { OurProductsComponent } from './views/our-products-component/our-products-component';
import { LoginComponent } from './views/login-component/login-component';
import { RegisterComponent } from './views/register-component/register-component';
import { AdminComponent } from './views/admin-component/admin-component';
import { AccountComponent } from './views/account-component/account-component';
import { authGuard } from './guards/auth.guard';


export const routes: Routes = [
  { path: '', component: HomeComponent, pathMatch: 'full' },
  { path: 'location', component: LocationComponent},
  { path: 'about-us', component: AboutUsComponent },
  { path: 'schedule', component: ScheduleComponent },
  { path: 'confirmation', component: ConfirmationComponent },
  { path: 'contact', component: ContactComponent },
  { path: 'services', component: ServicesComponent },
  { path: 'products', component: OurProductsComponent },
  { path: 'payment', component: PaymentComponent, canActivate: [authGuard] },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'mi-cuenta', component: AccountComponent, canActivate: [authGuard] },
  { path: 'admin', component: AdminComponent, canActivate: [authGuard] },
  { path: 'home', component: HomeComponent },
  { path: '**', component: ErrorComponent },
];