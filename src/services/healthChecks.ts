import type { HealthCheckResult } from '../types';

// Service name mapping
const SERVICE_NAMES: Record<string, string> = {
  'weber': 'Backend API',
  'backend-api': 'Backend API',
  'cta': 'Lumen',
  'rest': 'PREST',
  'cosmos': 'Cosmos',
  'blueprint/api': 'Data Model Frontend Studio',
  'blueprint/api/pg-meta': 'Data Model Backend PG Meta',
  'api/health': 'Web-Ambri Frontend',
  'auth/health': 'Keycloak',
  'vault': 'Vault Service',
  'health.txt': 'Niti Website (Common Service)',
  'admin-backend': 'Admin Service',
  'app-pluto/api/health': 'App Pluto',
};

// Helper function to extract service name from endpoint
export const getServiceName = (endpoint: string): string => {
  // Remove protocol and domain
  const url = new URL(endpoint);
  let path = url.pathname;
  
  // Remove leading/trailing slashes
  path = path.replace(/^\/|\/$/g, '');
  
  // Check for specific patterns
  if (path.includes('weber')) return SERVICE_NAMES['weber'];
  if (path.includes('backend-api')) return SERVICE_NAMES['backend-api'];
  if (path.includes('cta/api')) return SERVICE_NAMES['cta'];
  if (path.includes('rest')) return SERVICE_NAMES['rest'];
  if (path.includes('cosmos')) return SERVICE_NAMES['cosmos'];
  if (path.includes('blueprint/api/pg-meta')) return SERVICE_NAMES['blueprint/api/pg-meta'];
  if (path.includes('blueprint/api')) return SERVICE_NAMES['blueprint/api'];
  if (path === 'api/health' || path === 'api/health/') return SERVICE_NAMES['api/health'];
  if (path.includes('auth/health')) return SERVICE_NAMES['auth/health'];
  if (path.includes('vault')) return SERVICE_NAMES['vault'];
  if (path.includes('health.txt')) return SERVICE_NAMES['health.txt'];
  if (path.includes('admin-backend')) return SERVICE_NAMES['admin-backend'];
  if (path.includes('app-pluto')) return SERVICE_NAMES['app-pluto/api/health'];
  
  // Fallback to path
  return path || 'Unknown Service';
};

// Health check endpoints for different environments
// Extracted from Health metrics.har file
const HEALTH_CHECK_ENDPOINTS: Record<string, string[]> = {
  production: [
    'https://app.niti.ai/rest/_Health',
    'https://app.niti.ai/backend-api/_Health',
    'https://app.niti.ai/cta/api/_Health',
    'https://app.niti.ai/cosmos/_Health',
    'https://app.niti.ai/blueprint/api/_Health',
    'https://app.niti.ai/blueprint/api/pg-meta/_Health',
    'https://app.niti.ai/api/health/',
    'https://app.niti.ai/auth/health/',
    'https://app.niti.ai/vault/v1/sys/health',
    'https://app.niti.ai/app-pluto/api/health',
    'https://app.niti.ai/admin-backend/health',
  ],
  canary: [
    'https://canary.niti.ai/rest/_Health',
    'https://canary.niti.ai/weber/_Health',
    'https://canary.niti.ai/cta/api/_Health',
    'https://canary.niti.ai/cosmos/_Health',
    'https://canary.niti.ai/blueprint/api/_Health',
    'https://canary.niti.ai/blueprint/api/pg-meta/_Health',
    'https://canary.niti.ai/api/health/',
    'https://canary.niti.ai/auth/health/',
    'https://canary.niti.ai/vault/v1/sys/health',
    'https://canary.niti.ai/app-pluto/api/health',
    'https://canary.niti.ai/admin-backend/health',
  ],
  beta: [
    'https://beta.niti.ai/rest/_Health',
    'https://beta.niti.ai/weber/_Health',
    'https://beta.niti.ai/cta/api/_Health',
    'https://beta.niti.ai/cosmos/_Health',
    'https://beta.niti.ai/blueprint/api/_Health',
    'https://beta.niti.ai/blueprint/api/pg-meta/_Health',
    'https://beta.niti.ai/api/health/',
    'https://beta.niti.ai/auth/health/',
    'https://beta.niti.ai/vault/v1/sys/health',
    'https://beta.niti.ai/app-pluto/api/health',
    'https://beta.niti.ai/admin-backend/health',
  ],
  uat: [
    'https://uat.niti.ai/rest/_Health',
    'https://uat.niti.ai/weber/_Health',
    'https://uat.niti.ai/cta/api/_Health',
    'https://uat.niti.ai/cosmos/_Health',
    'https://uat.niti.ai/blueprint/api/_Health',
    'https://uat.niti.ai/blueprint/api/pg-meta/_Health',
    'https://uat.niti.ai/api/health/',
    'https://uat.niti.ai/auth/health/',
    'https://uat.niti.ai/vault/v1/sys/health',
    'https://uat.niti.ai/app-pluto/api/health',
    'https://uat.niti.ai/admin-backend/health',
  ],
};

export const checkHealth = async (
  environment: string,
  endpoint: string
): Promise<HealthCheckResult> => {
  const startTime = Date.now();

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    const responseTime = Date.now() - startTime;
    const isHealthy = response.ok && response.status >= 200 && response.status < 300;

    let uptime: string | undefined;
    
    // Try to parse response body to extract uptime
    if (isHealthy) {
      try {
        const responseText = await response.text();
        if (responseText) {
          const responseData = JSON.parse(responseText);
          if (responseData.uptime) {
            uptime = responseData.uptime;
          }
        }
      } catch (parseError) {
        // If parsing fails, continue without uptime
        console.warn(`Failed to parse response from ${endpoint}:`, parseError);
      }
    }

    return {
      environment,
      endpoint,
      serviceName: getServiceName(endpoint),
      status: isHealthy ? 'healthy' : 'unhealthy',
      responseTime,
      lastChecked: new Date(),
      uptime,
    };
  } catch (error: any) {

    return {
      environment,
      endpoint,
      serviceName: getServiceName(endpoint),
      status: 'unhealthy',
      responseTime: Date.now() - startTime,
      lastChecked: new Date(),
      error: error.message || 'Health check failed',
    };
  }
};

export const checkEnvironment = async (environment: string): Promise<HealthCheckResult[]> => {
  const results: HealthCheckResult[] = [];
  const endpoints = HEALTH_CHECK_ENDPOINTS[environment] || [];

  for (const endpoint of endpoints) {
    const result = await checkHealth(environment, endpoint);
    results.push(result);
  }

  return results;
};

export const checkAllEnvironments = async (): Promise<HealthCheckResult[]> => {
  const results: HealthCheckResult[] = [];

  for (const [env, endpoints] of Object.entries(HEALTH_CHECK_ENDPOINTS)) {
    for (const endpoint of endpoints) {
      const result = await checkHealth(env, endpoint);
      results.push(result);
    }
  }

  return results;
};

export const getHealthCheckEndpoints = (): Record<string, string[]> => {
  return HEALTH_CHECK_ENDPOINTS;
};

export const updateHealthCheckEndpoints = (
  endpoints: Record<string, string[]>
): void => {
  Object.assign(HEALTH_CHECK_ENDPOINTS, endpoints);
};


