import { Component, computed, inject, input } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { isRouteActive } from '../../../../../../shared/utils/route.utils';
import { NgClass } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';

export interface MenuChild {
    label: string;
    route: string;
}

@Component({
    selector: 'app-sidebar-menu-item',
    standalone: true,
    imports: [RouterLink, NgClass],
    templateUrl: './sidebar-menu-item.html',
})
export class SidebarMenuItemComponent {
    label = input.required<string>();
    icon = input<string>();
    route = input<string>();
    children = input<MenuChild[]>([]);

    private router = inject(Router);

    private currentUrl = toSignal(
        this.router.events.pipe(
            filter(event => event instanceof NavigationEnd),
            map(() => this.router.url)
        ),
        { initialValue: this.router.url }
    );

    hasActiveChild = computed(() =>
        this.children()?.some(child => isRouteActive(child.route, this.currentUrl()))
    );

    isActive = computed(() => {
        const route = this.route();
        return route ? isRouteActive(route, this.currentUrl()) : false;
    });

    isOpen = computed(() => this.hasActiveChild());

    isChildActive(route: string): boolean {
        return isRouteActive(route, this.router.url);
    }
}