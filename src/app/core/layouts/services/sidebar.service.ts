import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'sidebar_collapsed';

@Injectable({ providedIn: 'root' })
export class SidebarService {
    collapsed = signal(false);

    toggle() {
        this.collapsed.update(value => {
            const next = !value;
            return next;
        });
    }

    collapse() {
        this.collapsed.set(true);
    }

    expand() {
        this.collapsed.set(false);
        // this.persist(false);
    }
}