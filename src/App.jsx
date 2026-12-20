import { useCallback, useEffect, useState } from 'react';
import DeleteModal from './components/DeleteModal';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Toast from './components/Toast';
import DashboardPage from './pages/DashboardPage';
import StudentDetailsPage from './pages/StudentDetailsPage';
import StudentDirectoryPage from './pages/StudentDirectoryPage';
import StudentFormPage from './pages/StudentFormPage';
import { checkApiHealth, deleteStudent } from './services/studentApi';
import { navigateTo, parseRoute } from './utils/router';
import './App.css';

function getPageHeaderMeta(route) {
  switch (route.page) {
    case 'dashboard':
      return {
        title: 'Dashboard',
        subtitle: 'Live overview of student records stored in PostgreSQL',
        showAddAction: true,
      };
    case 'directory':
      return {
        title: 'Student Directory',
        subtitle: 'Search, filter, sort, and manage registered students',
        showAddAction: true,
      };
    case 'create':
      return {
        title: 'Add Student',
        subtitle: 'Register a new student record in PostgreSQL',
        showAddAction: false,
      };
    case 'details':
      return {
        title: 'Student Details',
        subtitle: `Viewing student record #${route.studentId}`,
        showAddAction: false,
      };
    case 'edit':
      return {
        title: 'Edit Student',
        subtitle: `Updating student record #${route.studentId}`,
        showAddAction: false,
      };
    default:
      return {
        title: 'Page Not Found',
        subtitle: 'The requested page does not exist',
        showAddAction: false,
      };
  }
}

export default function App() {
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname));
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState('checking');
  const [refreshKey, setRefreshKey] = useState(0);

  const [studentToDelete, setStudentToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    checkApiHealth(controller.signal)
      .then(() => setApiStatus('connected'))
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setApiStatus('disconnected');
        }
      });
    return () => controller.abort();
  }, [refreshKey]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  const handleFormSuccess = (message, nextPath) => {
    triggerRefresh();
    showToast(message, 'success');
    navigateTo(nextPath);
  };

  const handleOpenDelete = (student) => {
    setDeleteError('');
    setStudentToDelete(student);
  };

  const handleCancelDelete = () => {
    if (isDeleting) return;
    setDeleteError('');
    setStudentToDelete(null);
  };

  const handleConfirmDelete = async (student) => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteStudent(student.id);
      setStudentToDelete(null);
      triggerRefresh();
      showToast(`Deleted ${student.fullName} (${student.studentId})`, 'success');
      if (route.page === 'details' || route.page === 'edit') {
        navigateTo('/students');
      }
    } catch (err) {
      setDeleteError(
        err?.message || 'Unable to delete student. Please try again.'
      );
      showToast(err?.message || 'Delete failed.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const headerMeta = getPageHeaderMeta(route);

  return (
    <div className="admin-shell">
      <Sidebar
        currentPage={route.page}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        apiStatus={apiStatus}
      />

      <div className="admin-content-shell">
        <Header
          title={headerMeta.title}
          subtitle={headerMeta.subtitle}
          showAddAction={headerMeta.showAddAction}
          onMenuOpen={() => setIsSidebarOpen(true)}
        />

        <main className="main-container">
          {route.page === 'dashboard' && (
            <DashboardPage refreshKey={refreshKey} />
          )}

          {route.page === 'directory' && (
            <StudentDirectoryPage
              refreshKey={refreshKey}
              onDeleteRequest={handleOpenDelete}
            />
          )}

          {route.page === 'create' && (
            <StudentFormPage
              key="create"
              mode="create"
              onSuccess={handleFormSuccess}
            />
          )}

          {route.page === 'details' && (
            <StudentDetailsPage
              key={`details-${route.studentId}`}
              studentId={route.studentId}
              refreshKey={refreshKey}
              onDeleteRequest={handleOpenDelete}
            />
          )}

          {route.page === 'edit' && (
            <StudentFormPage
              key={`edit-${route.studentId}`}
              mode="edit"
              studentId={route.studentId}
              onSuccess={handleFormSuccess}
            />
          )}

          {route.page === 'notFound' && (
            <section className="card empty-state" role="status">
              <h2 className="empty-title">404 — Page Not Found</h2>
              <p className="empty-description">
                No page matches <code>{route.path}</code>.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigateTo('/')}
              >
                Go to Dashboard
              </button>
            </section>
          )}
        </main>
      </div>

      <DeleteModal
        student={studentToDelete}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
