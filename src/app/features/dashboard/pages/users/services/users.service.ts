import { inject, Injectable } from "@angular/core";
import { environment } from "../../../../../../environments/environment";
import { HttpClient, HttpErrorResponse, HttpParams } from "@angular/common/http";
import { CreateUserRequest, UpdateUserRequest, UsersListResult, UsersQueryParams } from "../models/users.models";
import { ApiErrorBody, AppUser } from "../../../../../core/auth/models/auth.models";
import { catchError, map, Observable, throwError } from "rxjs";

@Injectable({ providedIn: 'root' })
export class UsersService {
    private readonly baseUrl = `${environment.apiUrl}/users`;
    private http = inject(HttpClient);

    getUsers(params: UsersQueryParams = {}): Observable<UsersListResult> {
        let httpParams = new HttpParams();

        if (params.search) httpParams = httpParams.set('search', params.search);
        if (params.role) httpParams = httpParams.set('role', params.role);
        if (params.sort) httpParams = httpParams.set('_sort', params.sort);
        if (params.order) httpParams = httpParams.set('_order', params.order);
        if (params.page) httpParams = httpParams.set('_page', params.page);
        if (params.limit) httpParams = httpParams.set('_limit', params.limit);

        return this.http
            .get<AppUser[]>(this.baseUrl, { params: httpParams, observe: 'response' })
            .pipe(
                map((res) => ({
                    users: res.body ?? [],
                    total: Number(res.headers.get('X-Total-Count')) || res.body?.length || 0,
                })),
                catchError(this.handleError)
            );
    }

    getUserById(id: number): Observable<AppUser> {
        return this.http.get<AppUser>(`${this.baseUrl}/${id}`).pipe(catchError(this.handleError));
    }

    createUser(payload: CreateUserRequest): Observable<AppUser> {
        return this.http.post<AppUser>(this.baseUrl, payload).pipe(catchError(this.handleError));
    }

    updateUser(id: number, payload: UpdateUserRequest): Observable<AppUser> {
        return this.http.put<AppUser>(`${this.baseUrl}/${id}`, payload).pipe(catchError(this.handleError));
    }

    deleteUser(id: number): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${id}`).pipe(catchError(this.handleError));
    }

    private handleError = (err: HttpErrorResponse) => {
        const body = err.error as ApiErrorBody | undefined;
        const message = body?.message || 'خطا در ارتباط با سرور. لطفاً دوباره تلاش کنید.';
        return throwError(() => new Error(message));
    };
}