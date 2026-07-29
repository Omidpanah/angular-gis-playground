import { Component, computed, inject } from '@angular/core';
import { UserMenu } from './components/user-menu/user-menu';
import { Title } from '@angular/platform-browser';
import { LucideMenu, LucidePanelRight } from '@lucide/angular';
import { SidebarService } from '../../services/sidebar.service';

@Component({
  selector: 'app-header',
  imports: [UserMenu, LucidePanelRight, LucideMenu],
  templateUrl: './header.html',
})
export class Header {
  sidebar = inject(SidebarService);
  title = inject(Title);
  titleDisplay = computed(() => this.title.getTitle() ?? 'داشبورد')
}
