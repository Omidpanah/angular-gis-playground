import { Component, computed, inject } from '@angular/core';
import { LucideChevronDown, LucideUserRound } from '@lucide/angular';
import { AuthService } from '../../../../../auth/services/auth.service';

@Component({
  selector: 'app-user-menu',
  imports: [LucideUserRound, LucideChevronDown],
  templateUrl: './user-menu.html',
})
export class UserMenu {
  auth = inject(AuthService)

  readonly fullName = computed(() => this.auth.user()?.fullName ?? '')

  logoutHandler() {
    this.auth.logout()
  }
}
