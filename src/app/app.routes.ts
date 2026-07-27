import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { AuthLayout } from './core/layouts/auth-layout/auth-layout';

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
    },
    {
        path: '',
        component: AuthLayout,
        children: [
            {
                path: 'login',
                component: Login
            }
        ]
    },
];
