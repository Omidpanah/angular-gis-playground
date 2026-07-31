import { Component, computed, ElementRef, HostListener, inject } from '@angular/core';
import { PersianDatePipe } from '../../../../shared/pipes/persian-date.pipe';
import { MenuChild, SidebarMenuItemComponent } from './components/sidebar-menu-item/sidebar-menu-item';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval, map, startWith } from 'rxjs';
import { SidebarService } from '../../services/sidebar.service';
import { AuthService } from '../../../auth/services/auth.service';

interface MenuItem {
  label: string;
  route?: string;
  roles?: ('admin' | 'expert')[];
  children?: MenuChild[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [PersianDatePipe, SidebarMenuItemComponent],
  templateUrl: './sidebar.html',
})
export class Sidebar {
  sidebar = inject(SidebarService);
  private auth = inject(AuthService);
  private elementRef = inject(ElementRef);
  private readonly LG_BREAKPOINT = 1024;

  private allMenuItems: MenuItem[] = [
    {
      label: 'داشبورد',
      route: '/dashboard',
    },
    {
      label: 'مدیریت کاربران',
      roles: ['admin'],
      children: [
        { label: 'لیست کاربران', route: '/users' },
        { label: 'افزودن کاربر', route: '/users/create' },
      ],
    },
    {
      label: 'مدیریت خودروها',
      roles: ['admin'],
      children: [
        { label: 'لیست خودروها', route: '/vehicles' },
        { label: 'افزودن خودرو', route: '/vehicles/create' },
      ],
    },
  ];

  menuItems = computed(()=>{
    const role = this.auth.user()?.role;
    return this.allMenuItems.filter(item => !item.roles || (role && item.roles.includes(role)))
  })

  currentTime = toSignal(
    interval(1000).pipe(
      startWith(0),
      map(() => new Date())
    ),
    { initialValue: new Date() }
  );

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (window.innerWidth >= this.LG_BREAKPOINT) {
      return;
    }

    const clickedInside = this.elementRef.nativeElement.contains(event.target);

    if (!clickedInside && this.sidebar.collapsed()) {
      this.sidebar.expand();
    }
  }
}