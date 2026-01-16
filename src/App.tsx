import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Component, ErrorInfo, ReactNode } from 'react';
import HealthChecks from './components/HealthChecks/HealthChecks';
import TenancyManagement from './components/TenancyManagement/TenancyManagement';
import './App.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', textAlign: 'center' }}>
          <h2>Something went wrong</h2>
          <p>{this.state.error?.message || 'An unexpected error occurred'}</p>
          <button onClick={() => window.location.reload()}>Reload Page</button>
        </div>
      );
    }

    return this.props.children;
  }
}

const Navigation = () => {
  const location = useLocation();

  return (
    <nav className="nav">
      <div className="nav-container">
        <h1 className="nav-logo">Service Dashboard</h1>
        <div className="nav-links">
          <Link
            to="/"
            className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
          >
            Health Checks
          </Link>
          <Link
            to="/tenancy"
            className={`nav-link ${location.pathname === '/tenancy' ? 'active' : ''}`}
          >
            Tenancy & Users
          </Link>
        </div>
      </div>
    </nav>
  );
};

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter basename="/service-dashboard">
        <div className="app">
          <Navigation />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<HealthChecks />} />
              <Route path="/tenancy" element={<TenancyManagement />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
