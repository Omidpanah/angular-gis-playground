import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { AuthLayout } from './core/layouts/auth-layout/auth-layout';
import { Dashboard } from './features/dashboard/pages/dashboard/dashboard';
import { DashboardLayout } from './core/layouts/dashboard-layout/dashboard-layout';
import { authGuard } from './core/auth/guards/auth.guard';
import { guestGuard } from './core/auth/guards/guest.guard';
import { Users } from './features/dashboard/pages/users/users-list/users';
import { UserCreate } from './features/dashboard/pages/users/user-create/user-create';
import { UserEdit } from './features/dashboard/pages/users/user-edit/user-edit';
import { adminGuard } from './core/auth/guards/admin.guard';

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full',
    },
    {
        path: '',
        component: AuthLayout,
        canActivate: [guestGuard],
        children: [
            {
                path: 'login',
                component: Login,
                title: 'ورود'
            }
        ]
    },
    {
        path: '',
        component: DashboardLayout,
        canActivate: [authGuard],
        children: [
            {
                path: 'dashboard',
                component: Dashboard,
                title: 'داشبورد'
            },
            {
                path: 'users',
                component: Users,
                title: 'مدیریت کاربران',
                canActivate: [adminGuard]
            },
            {
                path: 'users/create',
                component: UserCreate,
                title: 'ایجاد کاربر',
                canActivate: [adminGuard]
            },
            {
                path: 'users/:id/edit',
                component: UserEdit,
                title: 'ویرایش کاربر',
                canActivate: [adminGuard]
            }
        ]
    },
];
