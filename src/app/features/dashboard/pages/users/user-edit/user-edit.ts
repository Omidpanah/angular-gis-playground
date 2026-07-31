import { Component, computed, inject, signal } from '@angular/core';
import {
  form,
  FormField,
  minLength,
  minLengthError,
  required,
  validate,
} from '@angular/forms/signals';
import { LucideArrowRight, LucideDynamicIcon, LucideEye, LucideEyeOff } from '@lucide/angular';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toObservable, toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap, tap } from 'rxjs';
import { UsersService } from '../services/users.service';
import { UpdateUserRequest } from '../models/users.models';
import { AppUser, UserRole } from '../../../../../core/auth/models/auth.models';
import { LoadingSpinner } from '../../../../../shared/components/loading-spinner/loading-spinner';

const MIN_PASSWORD_LENGTH = 6;

interface UserEditFormModel {
  fullName: string;
  username: string;
  password: string;
  role: UserRole;
  isActive: boolean;
}

@Component({
  selector: 'app-user-edit',
  imports: [FormField, RouterLink, LucideArrowRight, LucideDynamicIcon, LoadingSpinner],
  templateUrl: './user-edit.html',
})
export class UserEdit {
  private usersService = inject(UsersService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  loading = signal<boolean>(false);
  loadingUser = signal<boolean>(true);
  errorMessage = signal<string | null>(null);
  loadErrorMessage = signal<string | null>(null);
  user = signal<AppUser | null>(null);

  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  readonly userId = computed(() => Number(this.params().get('id')));

  roles: { value: UserRole; label: string }[] = [
    { value: 'admin', label: 'مدیر' },
    { value: 'expert', label: 'کارشناس' },
  ];

  userModel = signal<UserEditFormModel>({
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
    required(schemaPath.role, { message: 'نقش کاربر الزامی است!' });

    validate(schemaPath.password, ({ value }) => {
      const password = value();
      if (!password) return null;
      return password.length < MIN_PASSWORD_LENGTH
        ? minLengthError(MIN_PASSWORD_LENGTH, { message: 'گذرواژه باید حداقل ۶ کاراکتر باشد!' })
        : null;
    });
  });

  showPassword = signal<boolean>(false);
  passwordEyeIcon = computed(() => (this.showPassword() ? LucideEyeOff : LucideEye));

  constructor() {
    toObservable(this.userId)
      .pipe(
        tap(() => {
          this.loadingUser.set(true);
          this.loadErrorMessage.set(null);
        }),
        switchMap((id) =>
          this.usersService.getUserById(id).pipe(
            catchError((err: Error) => {
              this.loadErrorMessage.set(err.message);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((user) => {
        this.loadingUser.set(false);
        this.user.set(user);

        if (!user) return;

        this.userModel.set({
          fullName: user.fullName,
          username: user.username,
          password: '',
          role: user.role,
          isActive: user.isActive,
        });
      });
  }

  toggleShowPassword(): void {
    this.showPassword.update((prev) => !prev);
  }

  onSubmit(event: Event): void {
    event.preventDefault();

    if (this.userForm().invalid()) {
      this.userForm().markAsTouched();
      return;
    }

    const { fullName, username, password, role, isActive } = this.userModel();
    const payload: UpdateUserRequest = { fullName, username, role, isActive };
    if (password) payload.password = password;

    this.errorMessage.set(null);
    this.loading.set(true);

    this.usersService.updateUser(this.userId(), payload).subscribe({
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
