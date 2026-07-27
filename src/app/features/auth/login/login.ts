import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { LucideDynamicIcon, LucideEye, LucideEyeOff } from '@lucide/angular';
import { LoginData } from '../models/login.model';
import { AuthService } from '../../../core/auth/services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { LoadingSpinner } from '../../../shared/components/loading-spinner/loading-spinner';

@Component({
  selector: 'app-login',
  imports: [FormField, LucideDynamicIcon, LoadingSpinner],
  templateUrl: './login.html',
})
export class Login {
  auth = inject(AuthService);
  router = inject(Router);
  route = inject(ActivatedRoute);
  
  loading = signal<boolean>(false);
  errorMessage = signal<string | null>(null)
  loginModel = signal<LoginData>({
    username: '',
    password: '',
    captcha: ''
  });

  loginForm = form(this.loginModel, (schemaPath) => {
    required(schemaPath.username, { message: "نام کاربری الزامی است!" });
    required(schemaPath.password, { message: "پسورد الزامی است!" });
    required(schemaPath.captcha, { message: "کد امنیتی الزامی است!" });
  });

  showPassword = signal<boolean>(false)
  passwordEyeIcon = computed(() => this.showPassword() ? LucideEyeOff : LucideEye)

  toggleShowPassword(): void {
    this.showPassword.update(prev => !prev);
  }

  onSubmit(event: Event): void {
    event.preventDefault();

    this.errorMessage.set(null);
    this.loading.set(true);

    const credentials = this.loginModel();

    this.auth.login(credentials).subscribe({
      next: () => {
        this.loading.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.errorMessage.set(err.message);
      },
    })
    console.log(credentials);
  }
}
