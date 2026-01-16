import { useState, useEffect } from 'react';
import {
  getTenants,
  createTenant,
  updateTenantConfig,
  createUser,
  deleteUser,
} from '../../services/api';
import type {
  Tenant,
  CreateTenantRequest,
  CreateUserRequest,
  DeleteUserRequest,
  TenantConfigUpdateRequest,
} from '../../types';
import './TenancyManagement.css';

const TenancyManagement = () => {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'tenants' | 'users'>('tenants');
  const [selectedEnv, setSelectedEnv] = useState('production');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Tenant form state
  const [tenantForm, setTenantForm] = useState<CreateTenantRequest>({
    tenant_id: '',
    env: 'canary',
    require_data_model_db: true,
    free_trial_flag: false,
    data_migration_flag: true,
  });

  // User form state
  const [userForm, setUserForm] = useState<CreateUserRequest>({
    env: 'production',
    tenant_id: '',
    username: '',
    email: '',
    firstname: '',
    lastname: '',
    roles: 'marketing_agent',
    password: '',
  });

  // Delete user form state
  const [deleteUserForm, setDeleteUserForm] = useState<DeleteUserRequest>({
    env: 'production',
    tenant_id: '',
    username: '',
  });

  // Config updator form state
  const [configForm, setConfigForm] = useState<TenantConfigUpdateRequest>({
    updateAll: false,
    environmentsToUpdate: ['beta'],
    requestPayload: {
      runDBMigrations: true,
      configType: 'tenantConfig',
      action: 'update',
      updatedTenantIds: ['__all__'],
    },
  });
  
  const [updateAllTenants, setUpdateAllTenants] = useState(true);
  const [updateAllEnvs, setUpdateAllEnvs] = useState(false);
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>([]);
  const [selectedEnvs, setSelectedEnvs] = useState<string[]>(['beta']);

  useEffect(() => {
    loadTenants();
  }, [selectedEnv]);

  const loadTenants = async () => {
    setLoading(true);
    try {
      const data = await getTenants(selectedEnv);
      // Ensure data is always an array
      const tenantsArray = Array.isArray(data) ? data : [];
      setTenants(tenantsArray);
      setMessage(null);
    } catch (error: any) {
      console.error('Error loading tenants:', error);
      const errorMessage = error.message || 
                          (error.response?.data?.message) || 
                          (error.response?.data?.error) || 
                          'Unknown error';
      setMessage({
        type: 'error',
        text: `Failed to load tenants: ${errorMessage}`,
      });
      setTenants([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const response = await createTenant(tenantForm);
      const successMessage = response?.result?.message || 
                            `Tenant "${tenantForm.tenant_id}" created successfully!`;
      setMessage({
        type: 'success',
        text: successMessage,
      });
      setTenantForm({
        tenant_id: '',
        env: 'canary',
        require_data_model_db: true,
        free_trial_flag: false,
        data_migration_flag: true,
      });
      await loadTenants();
    } catch (error: any) {
      const errorMessage = error.message || 
                          (error.response?.data?.message) || 
                          (error.response?.data?.error) || 
                          'Unknown error';
      setMessage({
        type: 'error',
        text: `Failed to create tenant: ${errorMessage}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      // Build the config form based on UI selections
      const finalConfig: TenantConfigUpdateRequest = {
        updateAll: updateAllEnvs,
        environmentsToUpdate: updateAllEnvs 
          ? ['production', 'beta', 'canary', 'uat'] 
          : selectedEnvs,
        requestPayload: {
          runDBMigrations: configForm.requestPayload.runDBMigrations,
          configType: 'tenantConfig',
          action: 'update',
          updatedTenantIds: updateAllTenants 
            ? ['__all__'] 
            : selectedTenantIds.length > 0 
              ? selectedTenantIds 
              : ['__all__'],
        },
      };

      const response = await updateTenantConfig(finalConfig);
      const successMessage = response?.message || 'Tenant config updated successfully!';
      
      // Show detailed response if available
      let messageText = successMessage;
      if (response?.responses) {
        const successCount = response.responses.filter((r: any) => r.status === 200).length;
        const errorCount = response.responses.filter((r: any) => r.status !== 200).length;
        messageText = `${successMessage} (${successCount} succeeded, ${errorCount} failed)`;
      }
      
      setMessage({
        type: 'success',
        text: messageText,
      });
    } catch (error: any) {
      const errorMessage = error.message || 
                          (error.response?.data?.message) || 
                          (error.response?.data?.error) || 
                          'Unknown error';
      setMessage({
        type: 'error',
        text: `Failed to update config: ${errorMessage}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const response = await createUser(userForm);
      const successMessage = response?.message || 
                            response?.details || 
                            `User "${userForm.username}" created successfully!`;
      setMessage({
        type: 'success',
        text: successMessage,
      });
      setUserForm({
        env: 'production',
        tenant_id: '',
        username: '',
        email: '',
        firstname: '',
        lastname: '',
        roles: 'marketing_agent',
        password: '',
      });
    } catch (error: any) {
      const errorMessage = error.message || 
                          (error.response?.data?.message) || 
                          (error.response?.data?.error) || 
                          'Unknown error';
      setMessage({
        type: 'error',
        text: `Failed to create user: ${errorMessage}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const response = await deleteUser(deleteUserForm);
      const successMessage = response?.message || 
                            `User "${deleteUserForm.username}" deleted successfully!`;
      setMessage({
        type: 'success',
        text: successMessage,
      });
      setDeleteUserForm({
        env: 'production',
        tenant_id: '',
        username: '',
      });
    } catch (error: any) {
      const errorMessage = error.message || 
                          (error.response?.data?.message) || 
                          (error.response?.data?.error) || 
                          'Unknown error';
      setMessage({
        type: 'error',
        text: `Failed to delete user: ${errorMessage}`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tenancy-management">
      <div className="tenancy-header">
        <h1>Tenancy & User Management</h1>
        <div className="tabs">
          <button
            className={`tab ${activeTab === 'tenants' ? 'active' : ''}`}
            onClick={() => setActiveTab('tenants')}
          >
            Tenants
          </button>
          <button
            className={`tab ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Users
          </button>
        </div>
      </div>

      {message && (
        <div className={`message message-${message.type}`}>
          {message.text}
        </div>
      )}

      {activeTab === 'tenants' && (
        <div className="tenants-section">
          <div className="section-header">
            <h2>Tenant Management</h2>
            <div className="env-selector">
              <label>Environment:</label>
              <select
                value={selectedEnv}
                onChange={(e) => setSelectedEnv(e.target.value)}
                className="select-input"
              >
                <option value="production">Production</option>
                <option value="beta">Beta</option>
                <option value="canary">Canary</option>
              </select>
              <button
                onClick={loadTenants}
                disabled={loading}
                className="btn btn-secondary"
              >
                Refresh
              </button>
            </div>
          </div>

          <div className="tenants-grid">
            <div className="tenants-list">
              <h3>Existing Tenants ({selectedEnv})</h3>
              {loading ? (
                <div className="loading">Loading...</div>
              ) : !Array.isArray(tenants) || tenants.length === 0 ? (
                <div className="empty-state">No tenants found</div>
              ) : (
                <div className="tenants-table">
                  <div className="table-header">
                    <div>Tenant Name</div>
                    <div>Environment</div>
                  </div>
                  {tenants.map((tenant, idx) => (
                    <div key={idx} className="table-row">
                      <div><strong>{tenant.tenant_id}</strong></div>
                      <div><span className="badge badge-yes">{tenant.env}</span></div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="create-tenant-form">
              <h3>Create New Tenant</h3>
              <form onSubmit={handleCreateTenant}>
                <div className="form-group">
                  <label>Tenant ID *</label>
                  <input
                    type="text"
                    value={tenantForm.tenant_id}
                    onChange={(e) =>
                      setTenantForm({ ...tenantForm, tenant_id: e.target.value })
                    }
                    required
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label>Environment *</label>
                  <select
                    value={tenantForm.env}
                    onChange={(e) =>
                      setTenantForm({ ...tenantForm, env: e.target.value })
                    }
                    required
                    className="form-input"
                  >
                    <option value="canary">Canary</option>
                    <option value="beta">Beta</option>
                    <option value="production">Production</option>
                  </select>
                </div>

                <div className="form-group checkbox-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={tenantForm.require_data_model_db}
                      onChange={(e) =>
                        setTenantForm({
                          ...tenantForm,
                          require_data_model_db: e.target.checked,
                        })
                      }
                    />
                    Require Data Model DB
                  </label>
                </div>

                <div className="form-group checkbox-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={tenantForm.free_trial_flag}
                      onChange={(e) =>
                        setTenantForm({
                          ...tenantForm,
                          free_trial_flag: e.target.checked,
                        })
                      }
                    />
                    Free Trial Flag
                  </label>
                </div>

                <div className="form-group checkbox-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={tenantForm.data_migration_flag}
                      onChange={(e) =>
                        setTenantForm({
                          ...tenantForm,
                          data_migration_flag: e.target.checked,
                        })
                      }
                    />
                    Data Migration Flag
                  </label>
                </div>

                <button type="submit" disabled={loading} className="btn btn-primary">
                  Create Tenant
                </button>
              </form>
            </div>
          </div>

          <div className="config-updator-section">
            <h3>Tenant Config Updator</h3>
            <div className="cors-warning">
              <strong>⚠️ Note:</strong> This feature requires calling an external API that has CORS restrictions. 
              It may not work directly from the browser. If you encounter CORS errors, you may need to call this API from a backend service or use the curl command below.
            </div>
            <form onSubmit={handleUpdateConfig} className="config-form">
              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    checked={updateAllEnvs}
                    onChange={(e) => {
                      setUpdateAllEnvs(e.target.checked);
                      if (e.target.checked) {
                        setSelectedEnvs([]);
                      }
                    }}
                  />
                  Update All Environments
                </label>
              </div>

              {!updateAllEnvs && (
                <div className="form-group">
                  <label>Select Environments</label>
                  <div className="checkbox-group-row">
                    {['production', 'beta', 'canary', 'uat'].map((env) => (
                      <label key={env} className="checkbox-group">
                        <input
                          type="checkbox"
                          checked={selectedEnvs.includes(env)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedEnvs([...selectedEnvs, env]);
                            } else {
                              setSelectedEnvs(selectedEnvs.filter((e) => e !== env));
                            }
                          }}
                        />
                        {env.charAt(0).toUpperCase() + env.slice(1)}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    checked={updateAllTenants}
                    onChange={(e) => {
                      setUpdateAllTenants(e.target.checked);
                      if (e.target.checked) {
                        setSelectedTenantIds([]);
                      }
                    }}
                  />
                  Update All Tenants
                </label>
              </div>

              {!updateAllTenants && (
                <div className="form-group">
                  <label>Select Tenants (comma-separated)</label>
                  <input
                    type="text"
                    value={selectedTenantIds.join(', ')}
                    onChange={(e) =>
                      setSelectedTenantIds(
                        e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                      )
                    }
                    placeholder="tenant1, tenant2, tenant3"
                    className="form-input"
                  />
                  <div className="form-hint">
                    Available tenants: {tenants.map((t) => t.tenant_id).join(', ')}
                  </div>
                </div>
              )}

              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    checked={configForm.requestPayload.runDBMigrations}
                    onChange={(e) =>
                      setConfigForm({
                        ...configForm,
                        requestPayload: {
                          ...configForm.requestPayload,
                          runDBMigrations: e.target.checked,
                        },
                      })
                    }
                  />
                  Run DB Migrations
                </label>
              </div>

              <button type="submit" disabled={loading || (!updateAllEnvs && selectedEnvs.length === 0)} className="btn btn-primary">
                Update Tenant Config
              </button>
            </form>
            
            <div className="curl-command-section">
              <h4>Alternative: Use curl command</h4>
              <p className="form-hint">If CORS errors occur, you can run this command from your terminal (replace YOUR_API_KEY with the actual API key):</p>
              <div className="curl-command-box">
                <code>
                  {`curl -X POST https://tenant-config-updator-973929311512.asia-south1.run.app/ \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '${JSON.stringify({
                    updateAll: updateAllEnvs,
                    environmentsToUpdate: updateAllEnvs ? ['production', 'beta', 'canary', 'uat'] : selectedEnvs,
                    requestPayload: {
                      runDBMigrations: configForm.requestPayload.runDBMigrations,
                      configType: 'tenantConfig',
                      action: 'update',
                      updatedTenantIds: updateAllTenants ? ['__all__'] : selectedTenantIds.length > 0 ? selectedTenantIds : ['__all__'],
                    },
                  }, null, 2)}'`}
                </code>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="users-section">
          <div className="users-grid">
            <div className="create-user-form">
              <h3>Create User</h3>
              <form onSubmit={handleCreateUser}>
                <div className="form-group">
                  <label>Environment *</label>
                  <select
                    value={userForm.env}
                    onChange={(e) =>
                      setUserForm({ ...userForm, env: e.target.value })
                    }
                    required
                    className="form-input"
                  >
                    <option value="production">Production</option>
                    <option value="beta">Beta</option>
                    <option value="canary">Canary</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Tenant ID *</label>
                  <input
                    type="text"
                    value={userForm.tenant_id}
                    onChange={(e) =>
                      setUserForm({ ...userForm, tenant_id: e.target.value })
                    }
                    required
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label>Username *</label>
                  <input
                    type="text"
                    value={userForm.username}
                    onChange={(e) =>
                      setUserForm({ ...userForm, username: e.target.value })
                    }
                    required
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label>Email *</label>
                  <input
                    type="email"
                    value={userForm.email}
                    onChange={(e) =>
                      setUserForm({ ...userForm, email: e.target.value })
                    }
                    required
                    className="form-input"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>First Name *</label>
                    <input
                      type="text"
                      value={userForm.firstname}
                      onChange={(e) =>
                        setUserForm({ ...userForm, firstname: e.target.value })
                      }
                      required
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label>Last Name *</label>
                    <input
                      type="text"
                      value={userForm.lastname}
                      onChange={(e) =>
                        setUserForm({ ...userForm, lastname: e.target.value })
                      }
                      required
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Roles *</label>
                  <input
                    type="text"
                    value={userForm.roles}
                    onChange={(e) =>
                      setUserForm({ ...userForm, roles: e.target.value })
                    }
                    required
                    className="form-input"
                    placeholder="marketing_agent"
                  />
                </div>

                <div className="form-group">
                  <label>Password *</label>
                  <input
                    type="password"
                    value={userForm.password}
                    onChange={(e) =>
                      setUserForm({ ...userForm, password: e.target.value })
                    }
                    required
                    className="form-input"
                  />
                </div>

                <button type="submit" disabled={loading} className="btn btn-primary">
                  Create User
                </button>
              </form>
            </div>

            <div className="delete-user-form">
              <h3>Delete User</h3>
              <form onSubmit={handleDeleteUser}>
                <div className="form-group">
                  <label>Environment *</label>
                  <select
                    value={deleteUserForm.env}
                    onChange={(e) =>
                      setDeleteUserForm({ ...deleteUserForm, env: e.target.value })
                    }
                    required
                    className="form-input"
                  >
                    <option value="production">Production</option>
                    <option value="beta">Beta</option>
                    <option value="canary">Canary</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Tenant ID *</label>
                  <input
                    type="text"
                    value={deleteUserForm.tenant_id}
                    onChange={(e) =>
                      setDeleteUserForm({
                        ...deleteUserForm,
                        tenant_id: e.target.value,
                      })
                    }
                    required
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label>Username *</label>
                  <input
                    type="text"
                    value={deleteUserForm.username}
                    onChange={(e) =>
                      setDeleteUserForm({
                        ...deleteUserForm,
                        username: e.target.value,
                      })
                    }
                    required
                    className="form-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-danger"
                >
                  Delete User
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TenancyManagement;

