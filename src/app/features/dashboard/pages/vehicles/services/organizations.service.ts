import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, shareReplay, throwError } from 'rxjs';
import { Organization } from '../models/vehicles.models';
import { environment } from '../../../../../../environments/environment';
import { ApiErrorBody } from '../../../../../core/auth/models/auth.models';

@Injectable({ providedIn: 'root' })
export class OrganizationsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/organizations`;

  private organizations$?: Observable<Organization[]>;

  getOrganizations(): Observable<Organization[]> {
    if (!this.organizations$) {
      this.organizations$ = this.http.get<Organization[]>(this.baseUrl).pipe(
        shareReplay({ bufferSize: 1, refCount: false }),
        catchError(this.handleError)
      );
    }
    return this.organizations$;
  }

  private handleError = (err: HttpErrorResponse) => {
    const body = err.error as ApiErrorBody | undefined;
    const message = body?.message || 'خطا در دریافت فهرست سازمان‌ها.';
    return throwError(() => new Error(message));
  };
}
