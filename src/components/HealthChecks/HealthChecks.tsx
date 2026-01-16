import { useState, useEffect, useCallback, useMemo } from 'react';
import { checkEnvironment } from '../../services/healthChecks';
import type { HealthCheckResult } from '../../types';
import './HealthChecks.css';

const HealthChecks = () => {
  const [healthResults, setHealthResults] = useState<HealthCheckResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [selectedEnvironment, setSelectedEnvironment] = useState<string>('production');

  const environments = ['production', 'canary', 'beta', 'uat'];

  // Get uptime from response body
  const getUptimeDisplay = (result: HealthCheckResult): string => {
    if (result.status !== 'healthy' || !result.uptime) {
      return 'N/A';
    }
    return result.uptime;
  };

  const copyCurlCommand = async (endpoint: string) => {
    const curlCommand = `curl -X GET "${endpoint}"`;
    try {
      await navigator.clipboard.writeText(curlCommand);
      // You could add a toast notification here if desired
    } catch (err) {
      console.error('Failed to copy curl command:', err);
    }
  };

  const performHealthChecks = useCallback(async () => {
    setLoading(true);
    try {
      const results = await checkEnvironment(selectedEnvironment);
      setHealthResults(results);
    } catch (error) {
      console.error('Health check failed:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedEnvironment]);

  useEffect(() => {
    performHealthChecks();
  }, [performHealthChecks, selectedEnvironment]);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        performHealthChecks();
      }, 30000); // Refresh every 30 seconds
      
      return () => {
        clearInterval(interval);
      };
    }
  }, [autoRefresh, performHealthChecks]);


  const getResponseTimeColor = (responseTime?: number) => {
    if (!responseTime) return '#6b7280';
    if (responseTime < 200) return '#10b981'; // green
    if (responseTime < 500) return '#84cc16'; // lime
    if (responseTime < 1000) return '#eab308'; // yellow
    if (responseTime < 2000) return '#f97316'; // orange
    return '#ef4444'; // red
  };


  const sortedResults = useMemo(() => {
    return [...healthResults].sort((a, b) => {
      // Sort by status (unhealthy first), then by service name
      if (a.status !== b.status) {
        if (a.status === 'unhealthy') return -1;
        if (b.status === 'unhealthy') return 1;
      }
      return (a.serviceName || '').localeCompare(b.serviceName || '');
    });
  }, [healthResults]);

  const overallStats = useMemo(() => {
    const total = healthResults.length;
    const healthy = healthResults.filter(r => r.status === 'healthy').length;
    const avgResponseTime = total > 0
      ? Math.round(healthResults.reduce((sum, r) => sum + (r.responseTime || 0), 0) / total)
      : 0;
    return { total, healthy, avgResponseTime };
  }, [healthResults]);

  return (
    <div className="health-checks">
      <div className="health-checks-header">
        <div>
          <h1>Health Checks</h1>
          <div className="environment-selector">
            <label>Environment:</label>
            <select
              value={selectedEnvironment}
              onChange={(e) => {
                setSelectedEnvironment(e.target.value);
                setHealthResults([]);
              }}
              className="environment-select"
            >
              {environments.map((env) => (
                <option key={env} value={env}>
                  {env.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="health-checks-controls">
          <button
            onClick={performHealthChecks}
            disabled={loading}
            className="btn btn-primary"
          >
            {loading ? 'Checking...' : 'Refresh'}
          </button>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh (30s)
          </label>
        </div>
      </div>

      {healthResults.length > 0 && (
        <div className="overall-stats">
          <div className="stat-card">
            <div className="stat-value">{overallStats.healthy}/{overallStats.total}</div>
            <div className="stat-label">Services Up</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: getResponseTimeColor(overallStats.avgResponseTime) }}>
              {overallStats.avgResponseTime}ms
            </div>
            <div className="stat-label">Avg Response Time</div>
          </div>
        </div>
      )}

      <div className="table-container">
        <table className="health-table">
          <thead>
            <tr>
              <th>Service Name</th>
              <th className="status-col">Status</th>
              <th className="uptime-col">Uptime</th>
              <th>Response Time</th>
            </tr>
          </thead>
          <tbody>
            {sortedResults.length === 0 ? (
              <tr>
                <td colSpan={4} className="empty-state">
                  {loading ? 'Checking services...' : 'No health check data. Click Refresh to check.'}
                </td>
              </tr>
            ) : (
              sortedResults.map((result) => {
                const uptimeDisplay = getUptimeDisplay(result);
                const isHealthy = result.status === 'healthy';

                return (
                  <tr key={result.endpoint} className={isHealthy ? 'healthy' : 'unhealthy'}>
                    <td className="service-name">
                      <div className="service-name-container">
                        <strong>{result.serviceName || 'Unknown'}</strong>
                        <button
                          className="curl-copy-btn"
                          onClick={() => copyCurlCommand(result.endpoint)}
                          title="Copy curl command"
                        >
                          📋
                        </button>
                      </div>
                    </td>
                    <td className="status-col">
                      <div
                        className="status-badge-table"
                        style={{
                          backgroundColor: isHealthy ? '#10b981' : '#ef4444',
                          color: 'white',
                        }}
                      >
                        <span className="status-icon-table">
                          {isHealthy ? '✓' : '✗'}
                        </span>
                        <span className="status-text-table">
                          {isHealthy ? 'UP' : 'DOWN'}
                        </span>
                      </div>
                    </td>
                    <td className="uptime-col">
                      <div className="uptime-display">
                        <div className="uptime-duration">
                          {uptimeDisplay}
                        </div>
                      </div>
                    </td>
                    <td>
                      {result.responseTime !== undefined ? (
                        <span
                          className="response-time-badge"
                          style={{ color: getResponseTimeColor(result.responseTime) }}
                        >
                          {result.responseTime}ms
                        </span>
                      ) : (
                        <span className="no-data">N/A</span>
                      )}
                      {result.error && (
                        <div className="error-tooltip">
                          <span className="error-icon">⚠</span>
                          <div className="error-popup">{result.error}</div>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default HealthChecks;

