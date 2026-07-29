import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './header/header';
import { Sidebar } from './sidebar/sidebar';
import { SidebarService } from '../services/sidebar.service';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-dashboard-layout',
  imports: [RouterOutlet, Header, Sidebar, NgClass],
  templateUrl: './dashboard-layout.html',
})
export class DashboardLayout {
  sidebar = inject(SidebarService);
}
