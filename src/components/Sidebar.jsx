import { navigateTo } from '../utils/router';

const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/',
    matches: (page) => page === 'dashboard',
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="7" height="9" rx="1" />
        <rect x="14" y="3" width="7" height="5" rx="1" />
        <rect x="14" y="12" width="7" height="9" rx="1" />
        <rect x="3" y="16" width="7" height="5" rx="1" />
      </svg>
    ),
  },
  {
    id: 'directory',
    label: 'Student Directory',
    path: '/students',
    matches: (page) =>
      page === 'directory' || page === 'details' || page === 'edit',
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    id: 'create',
    label: 'Add Student',
    path: '/students/new',
    matches: (page) => page === 'create',
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <line x1="19" y1="8" x2="19" y2="14" />
        <line x1="22" y1="11" x2="16" y2="11" />
      </svg>
    ),
  },
];

export default function Sidebar({
  currentPage,
  isOpen,
  onClose,
  apiStatus,
}) {
  const handleNavClick = (event, path) => {
    event.preventDefault();
    navigateTo(path);
    onClose();
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={isOpen ? 'app-sidebar is-open' : 'app-sidebar'}
        aria-label="Primary navigation"
      >
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </div>
          <div className="brand-copy">
            <span className="brand-name">EduRegistry</span>
            <span className="brand-tagline">Student Admin Portal</span>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <nav className="sidebar-nav">
          <p className="sidebar-section-label">Management</p>
          <ul className="nav-list">
            {NAV_ITEMS.map((item) => {
              const isActive = item.matches(currentPage);
              return (
                <li key={item.id}>
                  <a
                    href={item.path}
                    onClick={(e) => handleNavClick(e, item.path)}
                    className={isActive ? 'nav-link is-active' : 'nav-link'}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="nav-link-icon">{item.icon}</span>
                    <span>{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="demo-notice-pill">
            <strong>Public Demo Mode</strong>
            <span>Fictional sample data only</span>
          </div>
          <div className="db-status-card" aria-live="polite">
            <div className="db-status-row">
              <span
                className={`status-dot status-dot--${apiStatus}`}
                aria-hidden="true"
              />
              <span className="db-status-title">
                {apiStatus === 'connected'
                  ? 'PostgreSQL Connected'
                  : apiStatus === 'checking'
                    ? 'Checking Backend...'
                    : 'Backend / DB Offline'}
              </span>
            </div>
            <p className="db-status-meta">
              {apiStatus === 'connected'
                ? 'Express REST API synchronized'
                : apiStatus === 'checking'
                  ? 'Verifying API connectivity'
                  : 'Check Express server & PostgreSQL'}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
