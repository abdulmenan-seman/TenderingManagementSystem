export interface UserListItem {
  id: number;
  fullName: string;
  email: string;
  roles: string[];
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: string;
  lastLoginAt?: string;
  failedLoginAttempts?: number;
}

export interface UserFilterQuery {
  searchTerm?: string;
  role?: string;
  isActive?: boolean;
  pageNumber: number;
  pageSize: number;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

export interface CreateUserDto {
  fullName: string;
  email: string;
  role: string;
  password?: string;
}

export interface UpdateUserDto {
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
}

export interface ResetPasswordDto {
  newPassword: string;
  mustChangePasswordOnLogin?: boolean;
}

export interface LoginActivityLog {
  id: string;
  userId: number;
  userEmail: string;
  action?: string;
  entityName?: string;
  entityId?: string;
  ipAddress: string;
  userAgent: string;
  isSuccess: boolean;
  failureReason?: string;
  timestamp: string;
}

export interface AdminSystemOverview {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  adminCount: number;
  officerCount: number;
  evaluatorCount: number;
  bidderCount: number;
  totalTenders: number;
  publishedTenders: number;
  underEvaluationTenders: number;
  awardedTenders: number;
  totalEstimatedBudget: number;
  totalBids: number;
  totalAuditLogs: number;
  recentLogs: LoginActivityLog[];
}
