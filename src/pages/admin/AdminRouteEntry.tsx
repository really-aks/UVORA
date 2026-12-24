import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { checkAdminSession, logoutAdmin } from '../../lib/admin/adminApi';
import { AdminDashboardPage } from './AdminDashboardPage';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminShell } from './AdminShell';
import { AdminSubmissionPage } from './AdminSubmissionPage';

/**
 * Entry controller for /admin and /admin/submissions/:id.
 * Restores session exclusively through GET /api/admin/session (HttpOnly cookie).
 * Stores zero tokens or submission records in browser storage.
 */
export default function AdminRouteEntry() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const verifySession = useCallback(async () => {
    setChecking(true);
    const res = await checkAdminSession();
    if (res.ok && res.data.authenticated) {
      setAuthenticated(true);
      setNotice(null);
    } else {
      setAuthenticated(false);
      if (!res.ok) {
        setNotice(res.message);
      }
    }
    setChecking(false);
  }, []);

  useEffect(() => {
    void verifySession();
  }, [verifySession]);

  const handleUnauthorized = useCallback(() => {
    setAuthenticated(false);
    setNotice('Your session expired or was revoked. Please sign in again.');
    if (id) {
      navigate('/admin', { replace: true });
    }
  }, [id, navigate]);

  const handleAuthenticated = useCallback(() => {
    setAuthenticated(true);
    setNotice(null);
  }, []);

  const handleLogout = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logoutAdmin();
    setAuthenticated(false);
    setNotice('You have signed out.');
    setLoggingOut(false);
    navigate('/admin', { replace: true });
  }, [loggingOut, navigate]);

  const handleSessionsRevoked = useCallback(
    (revokedCount: number) => {
      setAuthenticated(false);
      setNotice(
        `Revoked ${revokedCount} active administrator session${revokedCount === 1 ? '' : 's'}. Please sign in again.`
      );
      if (id) {
        navigate('/admin', { replace: true });
      }
    },
    [id, navigate]
  );

  if (checking) {
    return (
      <AdminShell sectionLabel="Verifying session…">
        <div
          role="status"
          className="min-h-[calc(100vh-12rem)] flex items-center justify-center gap-2.5 text-sm text-slate-600 dark:text-slate-400"
        >
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          <span>Checking administrator session…</span>
        </div>
      </AdminShell>
    );
  }

  if (!authenticated) {
    return (
      <AdminShell sectionLabel="Sign in">
        <AdminLoginPage notice={notice} onAuthenticated={handleAuthenticated} />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      sectionLabel={id ? 'Submission details' : 'Submissions inbox'}
      authenticated
      onLogout={() => void handleLogout()}
      loggingOut={loggingOut}
    >
      {id ? (
        <AdminSubmissionPage submissionId={id} onUnauthorized={handleUnauthorized} />
      ) : (
        <AdminDashboardPage
          onUnauthorized={handleUnauthorized}
          onSessionsRevoked={handleSessionsRevoked}
        />
      )}
    </AdminShell>
  );
}
