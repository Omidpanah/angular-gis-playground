import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, minLength, required } from '@angular/forms/signals';
import { LucideArrowRight, LucideDynamicIcon, LucideEye, LucideEyeOff } from '@lucide/angular';
import { Router, RouterLink } from '@angular/router';
import { UsersService } from '../services/users.service';
import { CreateUserRequest } from '../models/users.models';
import { UserRole } from '../../../../../core/auth/models/auth.models';
import { LoadingSpinner } from '../../../../../shared/components/loading-spinner/loading-spinner';

@Component({
  selector: 'app-user-create',
  imports: [FormField, RouterLink, LucideArrowRight, LucideDynamicIcon, LoadingSpinner],
  templateUrl: './user-create.html',
})
export class UserCreate {
  private usersService = inject(UsersService);
  private router = inject(Router);

  loading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  roles: { value: UserRole; label: string }[] = [
    { value: 'admin', label: 'مدیر' },
    { value: 'expert', label: 'کارشناس' },
  ];

  userModel = signal<CreateUserRequest & { isActive: boolean }>({
    fullName: '',
    username: '',
    password: '',
    role: 'expert',
    isActive: true,
  });

  userForm = form(this.userModel, (schemaPath) => {
    required(schemaPath.fullName, { message: 'نام و نام خانوادگی الزامی است!' });
    required(schemaPath.username, { message: 'نام کاربری الزامی است!' });
    minLength(schemaPath.username, 3, { message: 'نام کاربری باید حداقل ۳ کاراکتر باشد!' });
    required(schemaPath.password, { message: 'گذرواژه الزامی است!' });
    minLength(schemaPath.password, 6, { message: 'گذرواژه باید حداقل ۶ کاراکتر باشد!' });
    required(schemaPath.role, { message: 'نقش کاربر الزامی است!' });
  });

  showPassword = signal<boolean>(false);
  passwordEyeIcon = computed(() => (this.showPassword() ? LucideEyeOff : LucideEye));

  toggleShowPassword(): void {
    this.showPassword.update((prev) => !prev);
  }

  onSubmit(event: Event): void {
    event.preventDefault();

    if (this.userForm().invalid()) {
      this.userForm().markAsTouched();
      return;
    }

    this.errorMessage.set(null);
    this.loading.set(true);

    this.usersService.createUser(this.userModel()).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/users']);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.errorMessage.set(err.message);
      },
    });
  }
}
