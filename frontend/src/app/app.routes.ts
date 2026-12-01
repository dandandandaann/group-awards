import { Routes } from '@angular/router';
import { authGuard, adminGuard } from './core/guards';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login/login.page').then(m => m.LoginPage) },
  { path: 'registrar', loadComponent: () => import('./pages/register/register.page').then(m => m.RegisterPage) },
  { path: 'awards/novo', canActivate: [authGuard], loadComponent: () => import('./pages/new-award/new-award.page').then(m => m.NewAwardPage) },
  { path: 'awards/:slug/gerenciar', canActivate: [authGuard], loadComponent: () => import('./pages/manage-award/manage-award.page').then(m => m.ManageAwardPage) },
  { path: 'awards/:slug/palco', canActivate: [authGuard], data: { bare: true }, loadComponent: () => import('./pages/stage/stage.page').then(m => m.StagePage) },
  { path: 'awards/:slug', loadComponent: () => import('./pages/vote-award/vote-award.page').then(m => m.VoteAwardPage) },
  { path: 'admin', canActivate: [adminGuard], loadComponent: () => import('./pages/admin/admin.page').then(m => m.AdminPage) },
  { path: '', canActivate: [authGuard], loadComponent: () => import('./pages/dashboard/dashboard.page').then(m => m.DashboardPage) },
  { path: 'sobre', loadComponent: () => import('./pages/about/about.page').then(m => m.AboutPage) },
  { path: '**', loadComponent: () => import('./pages/not-found/not-found.page').then(m => m.NotFoundPage) },
];
