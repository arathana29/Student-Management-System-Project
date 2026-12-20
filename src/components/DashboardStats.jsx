export default function DashboardStats({
  totalStudents,
  departmentCount,
  recentlyAddedCount,
  isLoading = false,
}) {
  const stats = [
    {
      label: 'Total Students',
      value: isLoading ? '—' : totalStudents,
      hint:
        totalStudents === 1
          ? '1 active record in PostgreSQL'
          : `${totalStudents} active records in PostgreSQL`,
      tone: 'primary',
      icon: (
        <svg
          width="22"
          height="22"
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
      label: 'Departments',
      value: isLoading ? '—' : departmentCount,
      hint:
        departmentCount === 1
          ? 'Active academic department'
          : 'Active academic departments',
      tone: 'info',
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      ),
    },
    {
      label: 'Recently Registered',
      value: isLoading ? '—' : recentlyAddedCount,
      hint: 'Registered in the last 7 days',
      tone: 'success',
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
  ];

  return (
    <section className="stats-grid" aria-label="Dashboard Summary">
      {stats.map((stat) => (
        <article key={stat.label} className="stat-card">
          <div className="stat-content">
            <span className="stat-label">{stat.label}</span>
            <strong className="stat-value">{stat.value}</strong>
            <span className="stat-hint">{stat.hint}</span>
          </div>
          <div className={`stat-icon stat-icon--${stat.tone}`}>{stat.icon}</div>
        </article>
      ))}
    </section>
  );
}
