# Service Dashboard

A React-based service dashboard for monitoring health checks and managing tenancy/user operations.

## Features

### Health Checks Tab
- Monitor health status for multiple environments (canary, beta, production)
- Real-time health check results with response times
- Auto-refresh capability (30-second intervals)
- Visual status indicators (green/red) for quick health assessment

### Tenancy & User Management Tab
- **Tenant Management:**
  - List tenants by environment
  - Create new tenants with configurable options
  - Update tenant configurations via config updator
  
- **User Management:**
  - Create new users with role assignments
  - Delete users from specific tenants

## Tech Stack

- React 19 with TypeScript
- Vite for build tooling
- React Router for navigation
- Axios for API calls
- CSS for styling

## Getting Started

### Prerequisites

- Node.js 20+ 
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Build

```bash
npm run build
```

### Deploy to GitHub Pages

1. Initialize git repository (if not already):
```bash
git init
git add .
git commit -m "Initial commit"
```

2. Add your GitHub repository as remote:
```bash
git remote add origin https://github.com/YOUR_USERNAME/service-dashboard.git
git branch -M main
git push -u origin main
```

3. Deploy to GitHub Pages:
```bash
npm run deploy
```

This will build the app and deploy it to the `gh-pages` branch. Make sure to enable GitHub Pages in your repository settings to point to the `gh-pages` branch.

Alternatively, you can set up GitHub Actions for automatic deployment on push.

## Configuration

### API Key

The API key is currently hardcoded in `src/services/api.ts`. For production, consider:
- Using environment variables
- Storing in a secure configuration service
- Using GitHub Secrets for CI/CD

### Health Check Endpoints

Health check endpoints are defined in `src/services/healthChecks.ts`. You can update these endpoints based on your HAR file analysis or actual service endpoints.

## Project Structure

```
service-dashboard/
├── src/
│   ├── components/
│   │   ├── HealthChecks/
│   │   │   ├── HealthChecks.tsx
│   │   │   └── HealthChecks.css
│   │   └── TenancyManagement/
│   │       ├── TenancyManagement.tsx
│   │       └── TenancyManagement.css
│   ├── services/
│   │   ├── api.ts          # API client for tenant/user operations
│   │   └── healthChecks.ts # Health check service
│   ├── types/
│   │   └── index.ts        # TypeScript type definitions
│   ├── App.tsx
│   ├── App.css
│   ├── main.tsx
│   └── index.css
├── public/
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## API Endpoints

### Tenant APIs
- `GET /tenants/{env}` - List tenants for an environment
- `POST /tenants` - Create a new tenant
- `POST /tenant-config-updator` - Update tenant configuration

### User APIs
- `POST /users/` - Create a new user
- `DELETE /users/` - Delete a user

## License

ISC
