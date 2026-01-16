export interface HealthCheckResult {
  environment: string;
  endpoint: string;
  serviceName?: string;
  status: 'healthy' | 'unhealthy' | 'unknown';
  responseTime?: number;
  lastChecked?: Date;
  error?: string;
  uptime?: string; // Uptime from response body (e.g., "00:03:28", "37 days 09:16:40")
}

export interface Tenant {
  tenant_id: string;
  env: string;
  require_data_model_db?: boolean;
  free_trial_flag?: boolean;
  data_migration_flag?: boolean;
}

// API Response types
export interface TenantsResponse {
  status: string;
  tenantsVault: string[]; // Array of tenant IDs (strings)
}

export interface CreateTenantRequest {
  tenant_id: string;
  env: string;
  require_data_model_db: boolean;
  free_trial_flag: boolean;
  data_migration_flag: boolean;
}

export interface User {
  username: string;
  email: string;
  firstname: string;
  lastname: string;
  roles: string;
  tenant_id: string;
  env: string;
}

export interface CreateUserRequest {
  env: string;
  tenant_id: string;
  username: string;
  email: string;
  firstname: string;
  lastname: string;
  roles: string;
  password: string;
}

export interface DeleteUserRequest {
  env: string;
  tenant_id: string;
  username: string;
}

export interface TenantConfigUpdateRequest {
  updateAll: boolean;
  environmentsToUpdate: string[];
  requestPayload: {
    runDBMigrations: boolean;
    configType: string;
    action: string;
    updatedTenantIds: string[];
  };
}

