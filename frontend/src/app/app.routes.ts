import { Component } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards';

/**
 * Minimal route target placeholder for Phase 2A routing foundation.
 * Actual feature components will be wired in subsequent phases.
 */
@Component({
  standalone: true,
  template: '',
})
export class RoutePlaceholderComponent {}

export const routes: Routes = [
  {
    path: 'login',
    component: RoutePlaceholderComponent,
    canActivate: [guestGuard],
    title: 'Sign In — TeamFlow',
  },
  {
    path: 'register',
    component: RoutePlaceholderComponent,
    canActivate: [guestGuard],
    title: 'Create Account — TeamFlow',
  },
  {
    path: 'dashboard',
    component: RoutePlaceholderComponent,
    canActivate: [authGuard],
    title: 'Dashboard — TeamFlow',
  },
  {
    path: 'projects',
    component: RoutePlaceholderComponent,
    canActivate: [authGuard],
    title: 'Projects — TeamFlow',
  },
  {
    path: 'tasks',
    component: RoutePlaceholderComponent,
    canActivate: [authGuard],
    title: 'Tasks — TeamFlow',
  },
  {
    path: 'team',
    component: RoutePlaceholderComponent,
    canActivate: [authGuard],
    title: 'Team — TeamFlow',
  },
  {
    path: 'calendar',
    component: RoutePlaceholderComponent,
    canActivate: [authGuard],
    title: 'Calendar — TeamFlow',
  },
  {
    path: 'notifications',
    component: RoutePlaceholderComponent,
    canActivate: [authGuard],
    title: 'Notifications — TeamFlow',
  },
  {
    path: 'profile',
    component: RoutePlaceholderComponent,
    canActivate: [authGuard],
    title: 'Profile — TeamFlow',
  },
  {
    path: 'settings',
    component: RoutePlaceholderComponent,
    canActivate: [authGuard],
    title: 'Settings — TeamFlow',
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
