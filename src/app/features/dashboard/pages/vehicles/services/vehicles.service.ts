import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import {
  CreateVehicleRequest,
  UpdateVehicleRequest,
  Vehicle,
  VehiclesListResult,
  VehiclesQueryParams,
} from '../models/vehicles.models';
import { environment } from '../../../../../../environments/environment';
import { ApiErrorBody } from '../../../../../core/auth/models/auth.models';

@Injectable({ providedIn: 'root' })
export class VehiclesService {
  private readonly baseUrl = `${environment.apiUrl}/vehicles`;

  constructor(private http: HttpClient) {}

  getVehicles(params: VehiclesQueryParams = {}): Observable<VehiclesListResult> {
    let httpParams = new HttpParams();
    if (params.search) httpParams = httpParams.set('search', params.search);
    if (params.vehicleCode) httpParams = httpParams.set('vehicleCode', params.vehicleCode);
    if (params.organization) httpParams = httpParams.set('organization', params.organization);
    if (params.status) {
      const statusValue = Array.isArray(params.status) ? params.status.join(',') : params.status;
      httpParams = httpParams.set('status', statusValue);
    }
    if (params.sort) httpParams = httpParams.set('_sort', params.sort);
    if (params.order) httpParams = httpParams.set('_order', params.order);
    if (params.page) httpParams = httpParams.set('_page', params.page);
    if (params.limit) httpParams = httpParams.set('_limit', params.limit);

    return this.http
      .get<Vehicle[]>(this.baseUrl, { params: httpParams, observe: 'response' })
      .pipe(
        map((res) => ({
          vehicles: res.body ?? [],
          total: Number(res.headers.get('X-Total-Count')) || res.body?.length || 0,
        })),
        catchError(this.handleError)
      );
  }

  getVehicleById(id: number): Observable<Vehicle> {
    return this.http.get<Vehicle>(`${this.baseUrl}/${id}`).pipe(catchError(this.handleError));
  }

  createVehicle(payload: CreateVehicleRequest): Observable<Vehicle> {
    return this.http.post<Vehicle>(this.baseUrl, payload).pipe(catchError(this.handleError));
  }

  updateVehicle(id: number, payload: UpdateVehicleRequest): Observable<Vehicle> {
    return this.http.put<Vehicle>(`${this.baseUrl}/${id}`, payload).pipe(catchError(this.handleError));
  }

  deleteVehicle(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`).pipe(catchError(this.handleError));
  }

  private handleError = (err: HttpErrorResponse) => {
    const body = err.error as ApiErrorBody | undefined;
    const message = body?.message || 'خطا در ارتباط با سرور. لطفاً دوباره تلاش کنید.';
    return throwError(() => new Error(message));
  };
}
