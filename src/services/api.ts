import axios from 'axios';
import type {
  Tenant,
  CreateTenantRequest,
  CreateUserRequest,
  DeleteUserRequest,
  TenantConfigUpdateRequest,
} from '../types';

const API_BASE_URL = 'https://app.niti.ai/admin-backend';
const CONFIG_UPDATOR_URL = 'https://tenant-config-updator-973929311512.asia-south1.run.app';
const API_KEY = 'ScXgzkH6tRE9f60pnAQ1EfBkVvTKmRKwmWJJyk1CdxOOGGhy9g82fUyqOHSqmywqN343wCsclBeRh9R2WU43nu6AA1pVsjBK88ov4xC06KywfRTmWZLwDRbG38HdXDIg';

const apiClient = axios.create({
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': API_KEY,
  },
});

// Tenant APIs
export const getTenants = async (env: string = 'production'): Promise<Tenant[]> => {
  // Normalize environment name
  const normalizedEnv = env.toLowerCase();
  
  try {
    // The endpoint should be /tenants with environment as query parameter or path
    // Based on 405 error, let's try the correct endpoint structure
    const url = `${API_BASE_URL}/tenants/${normalizedEnv}`;
    console.log('Fetching tenants from:', url);
    console.log('Environment:', normalizedEnv);
    
    const response = await apiClient.get<Tenant[]>(url, {
      // Ensure we're sending proper headers
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
      },
    });
    
    // Log the response for debugging
    console.log('API Response status:', response.status);
    console.log('API Response data:', response.data);
    console.log('API Response data type:', typeof response.data);
    
    // The API returns: {status: 'success', tenantsVault: ['tenant1', 'tenant2', ...]}
    // tenantsVault is an array of tenant ID strings
    let tenantIds: string[] = [];
    
    if (Array.isArray(response.data)) {
      // Direct array response - check if it's strings or Tenant objects
      const firstItem = response.data[0];
      if (firstItem && typeof firstItem === 'string') {
        tenantIds = response.data as unknown as string[];
      } else if (firstItem && typeof firstItem === 'object' && 'tenant_id' in firstItem) {
        // If it's Tenant objects, extract tenant_id
        tenantIds = (response.data as unknown as Tenant[]).map(t => t.tenant_id);
      } else {
        // Fallback: try to use as strings
        tenantIds = response.data as unknown as string[];
      }
    } else if (response.data && typeof response.data === 'object') {
      const data = response.data as any;
      // Extract tenant IDs from tenantsVault
      if (Array.isArray(data.tenantsVault)) {
        tenantIds = data.tenantsVault;
      } else if (Array.isArray(data.tenants)) {
        tenantIds = data.tenants;
      } else if (Array.isArray(data.data)) {
        tenantIds = data.data;
      }
    }
    
    // Convert tenant ID strings to Tenant objects
    const tenants: Tenant[] = tenantIds.map(tenantId => ({
      tenant_id: tenantId,
      env: normalizedEnv,
    }));
    
    console.log(`Successfully fetched ${tenants.length} tenants for ${normalizedEnv}`);
    if (tenants.length === 0) {
      console.log('Note: No tenants found for this environment');
    }
    
    return tenants;
  } catch (error: any) {
    console.error('Error fetching tenants for', normalizedEnv, ':', error);
    console.error('Error response:', error.response);
    
    // Handle 500 Internal Server Error specifically
    if (error.response?.status === 500) {
      console.error('Server returned 500 error for environment:', normalizedEnv);
      console.error('Error response data:', error.response.data);
      
      let errorMessage = 'Internal server error';
      const data = error.response.data;
      
      if (data) {
        if (typeof data === 'string') {
          // Handle string errors like "An error occurred: 'beta'"
          if (data.includes("An error occurred:")) {
            // Extract the meaningful part and provide context
            errorMessage = `Server error: The API encountered an error processing the request for environment '${normalizedEnv}'. This may indicate the environment is not configured, there's a server-side issue, or the environment name is invalid.`;
          } else {
            errorMessage = data;
          }
        } else if (data.message) {
          errorMessage = data.message;
        } else if (data.error) {
          errorMessage = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
        } else if (data.detail) {
          errorMessage = data.detail;
        } else {
          errorMessage = `Server error: ${JSON.stringify(data)}`;
        }
      }
      
      throw new Error(`[500] ${errorMessage}`);
    }
    
    // Handle 405 Method Not Allowed - this means the endpoint or method is wrong
    if (error.response?.status === 405) {
      const errorMessage = `405 Method Not Allowed: The endpoint ${error.config?.url} does not support GET requests. Please check the API documentation.`;
      console.error(errorMessage);
      throw new Error(errorMessage);
    }
    
    // Handle HTML error responses
    if (error.response?.data && typeof error.response.data === 'string' && error.response.data.includes('<!doctype html>')) {
      const status = error.response.status || 'Unknown';
      const statusText = error.response.statusText || 'Error';
      const errorMessage = `${status} ${statusText}: The API endpoint may be incorrect or the method is not allowed.`;
      console.error(errorMessage);
      throw new Error(errorMessage);
    }
    
    // Extract error message from JSON response
    let errorMessage = 'Failed to fetch tenants';
    
    if (error.response?.data) {
      const data = error.response.data;
      
      // Handle HTML responses
      if (typeof data === 'string' && data.includes('<!doctype html>')) {
        const statusMatch = data.match(/<title>(\d+)\s+([^<]+)<\/title>/i);
        if (statusMatch) {
          errorMessage = `${statusMatch[1]} ${statusMatch[2]}`;
        } else {
          errorMessage = `HTTP ${error.response.status || 'Error'}: Invalid endpoint or method`;
        }
      } else if (typeof data === 'string') {
        // Handle string errors that might contain environment name
        if (data.includes("An error occurred:")) {
          errorMessage = `Server error for ${normalizedEnv}: ${data}`;
        } else {
          errorMessage = data;
        }
      } else if (data.message) {
        errorMessage = data.message;
      } else if (data.error) {
        errorMessage = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
      } else if (data.detail) {
        errorMessage = data.detail;
      } else if (typeof data === 'object') {
        errorMessage = JSON.stringify(data);
      }
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    // Add status code if available
    if (error.response?.status) {
      errorMessage = `[${error.response.status}] ${errorMessage}`;
    }
    
    throw new Error(errorMessage);
  }
};

export const createTenant = async (data: CreateTenantRequest): Promise<any> => {
  try {
    const response = await apiClient.post(`${API_BASE_URL}/tenants`, data);
  return response.data;
  } catch (error: any) {
    console.error('Error creating tenant:', error);
    const errorMessage = error.response?.data?.message || 
                         error.response?.data?.error || 
                         error.message || 
                         'Failed to create tenant';
    throw new Error(errorMessage);
  }
};

export const updateTenantConfig = async (data: TenantConfigUpdateRequest): Promise<any> => {
  try {
  const response = await axios.post(CONFIG_UPDATOR_URL, data, {
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
    },
  });
  return response.data;
  } catch (error: any) {
    console.error('Error updating tenant config:', error);
    
    // Handle CORS errors specifically
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      if (error.message?.includes('CORS') || error.message?.includes('Access-Control')) {
        throw new Error('CORS Error: The tenant config updator API does not allow requests from this origin. This may need to be called from a backend server or the API needs to be configured to allow CORS.');
      }
      throw new Error('Network Error: Unable to reach the tenant config updator API. This may be a CORS issue or the server may be unreachable.');
    }
    
    const errorMessage = error.response?.data?.message || 
                         error.response?.data?.error || 
                         error.message || 
                         'Failed to update tenant config';
    throw new Error(errorMessage);
  }
};

// User APIs
export const createUser = async (data: CreateUserRequest): Promise<any> => {
  try {
  const response = await apiClient.post(`${API_BASE_URL}/users/`, data);
  return response.data;
  } catch (error: any) {
    console.error('Error creating user:', error);
    // Handle 409 Conflict (user already exists)
    if (error.response?.status === 409) {
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.details || 
                          'User already exists';
      throw new Error(errorMessage);
    }
    const errorMessage = error.response?.data?.message || 
                         error.response?.data?.error || 
                         error.response?.data?.details ||
                         error.message || 
                         'Failed to create user';
    throw new Error(errorMessage);
  }
};

export const deleteUser = async (data: DeleteUserRequest): Promise<any> => {
  try {
  const response = await apiClient.delete(`${API_BASE_URL}/users/`, { data });
  return response.data;
  } catch (error: any) {
    console.error('Error deleting user:', error);
    const errorMessage = error.response?.data?.message || 
                         error.response?.data?.error || 
                         error.message || 
                         'Failed to delete user';
    throw new Error(errorMessage);
  }
};

