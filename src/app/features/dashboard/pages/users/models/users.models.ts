import { AppUser, UserRole } from "../../../../../core/auth/models/auth.models";

export interface CreateUserRequest {
  username: string;
  password: string;
  fullName: string;
  role: UserRole;
  isActive?: boolean;
}

export interface UpdateUserRequest {
  username?: string;
  password?: string;
  fullName?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface UsersQueryParams {
  search?: string;
  role?: UserRole;
  sort?: 'id' | 'username' | 'fullName' | 'role' | 'createdAt';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface UsersListResult {
  users: AppUser[];
  total: number;
}
