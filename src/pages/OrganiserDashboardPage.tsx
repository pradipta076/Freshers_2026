import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FolderOpen,
  Info,
  Loader2,
  Lock,
  LogOut,
  MessageSquareText,
  Mic2,
  RefreshCw,
  Search,
  ShieldCheck,
  Theater,
  Trash2,
  Users,
  Waves,
  X,
} from 'lucide-react';
import { EVENT_CONFIG, type ActivityId } from '../config/eventConfig';
import { UtkarshEmblem } from '../components/BrandMark';
import { OrganiserFeedbackTab } from '../components/OrganiserFeedbackTab';
import {
  connectGoogleSheetsAccess,
  getValidWorkspaceAccessToken,
  getWorkspaceTokenState,
  initOrganiserAuth,
  signInOrganiserWithGoogle,
  signOutOrganiser,
  type WorkspaceTokenState,
} from '../lib/firebase';
import { downloadRegistrationsExcel } from '../services/excelExportService';
import {
  syncRegistrationsToGoogleSheets,
  WorkspaceAuthExpiredError,
  type GoogleSheetsSyncResult,
} from '../services/googleSheetsService';
import {
  deleteRegistrationRecord,
  formatFriendlyFirestoreError,
  loadSheetsConfig,
  saveSheetsConfig,
  subscribeToRegistrations,
  verifyServerAdminAccess,
  type RegistrationRecord,
  type SheetsSyncConfig,
} from '../services/registrationService';
import {
  formatFriendlyFeedbackError,
  subscribeToFeedback,
} from '../services/feedbackService';
import type { FeedbackRecord } from '../utils/feedbackLogic';
import {
  EXCEL_FILENAME,
  formatSubmittedAtForSheet,
  SPREADSHEET_TITLE,
} from '../utils/spreadsheetSchema';

type OrganiserWorkspaceTab = 'registrations' | 'feedback';
type FilterTab = 'all' | ActivityId;

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'singing', label: 'Singing' },
  { id: 'dance', label: 'Dance' },
  { id: 'acting', label: 'Acting' },
];

export function OrganiserDashboardPage() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Server-enforced admin authorization state (never frontend email-only check)
  const [adminCheckState, setAdminCheckState] = useState<
    'idle' | 'checking' | 'authorized' | 'denied'
  >('idle');
  const [copiedUid, setCopiedUid] = useState(false);

  // Top-level Organiser Workspace Tab
  const [workspaceTab, setWorkspaceTab] = useState<OrganiserWorkspaceTab>('registrations');

  // Live Firestore registrations
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Live Firestore feedback (separate utkarsh_feedback collection)
  const [feedbackRecords, setFeedbackRecords] = useState<FeedbackRecord[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  // Filter & Search
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals: Details, Delete, Confirm Google Sheets Sync
  const [selectedRecord, setSelectedRecord] = useState<RegistrationRecord | null>(null);
  const [recordPendingDelete, setRecordPendingDelete] = useState<RegistrationRecord | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Google Sheets OAuth & Sync State
  const [workspaceTokenState, setWorkspaceTokenState] = useState<WorkspaceTokenState>(() =>
    getWorkspaceTokenState()
  );
  const [connectingSheets, setConnectingSheets] = useState(false);
  const [sheetsConfig, setSheetsConfig] = useState<SheetsSyncConfig | null>(null);
  const [customSpreadsheetId, setCustomSpreadsheetId] = useState('');
  const [customDriveFolderId, setCustomDriveFolderId] = useState('');
  const [showSheetsSettings, setShowSheetsSettings] = useState(false);
  const [confirmSyncOpen, setConfirmSyncOpen] = useState(false);
  const [syncingSheets, setSyncingSheets] = useState(false);
  const [syncResult, setSyncResult] = useState<GoogleSheetsSyncResult | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [needsSheetsReconnect, setNeedsSheetsReconnect] = useState(false);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = initOrganiserAuth((nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setWorkspaceTokenState(getWorkspaceTokenState());
      if (!nextUser) {
        setAdminCheckState('idle');
        setRegistrations([]);
        setFeedbackRecords([]);
        setFeedbackError(null);
        setSheetsConfig(null);
        setSyncResult(null);
        setSyncError(null);
        setNeedsSheetsReconnect(false);
      }
    });
    return unsubscribe;
  }, []);

  // Verify admin access against Firestore Security Rules on server
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    setAdminCheckState('checking');
    setDataError(null);

    verifyServerAdminAccess()
      .then((allowed) => {
        if (cancelled) return;
        setAdminCheckState(allowed ? 'authorized' : 'denied');
      })
      .catch((err) => {
        if (cancelled) return;
        setAdminCheckState('denied');
        setDataError(formatFriendlyFirestoreError(err));
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Subscribe to live Firestore registrations, feedback & load saved Sheets config ONLY after server admin verification
  useEffect(() => {
    if (adminCheckState !== 'authorized') return;
    setLoadingRegistrations(true);
    setDataError(null);
    setLoadingFeedback(true);
    setFeedbackError(null);

    const unsubscribeRegistrations = subscribeToRegistrations(
      (records) => {
        setRegistrations(records);
        setLoadingRegistrations(false);
      },
      (error) => {
        setLoadingRegistrations(false);
        setDataError(formatFriendlyFirestoreError(error));
      }
    );

    const unsubscribeFeedback = subscribeToFeedback(
      (records) => {
        setFeedbackRecords(records);
        setLoadingFeedback(false);
      },
      (error) => {
        setLoadingFeedback(false);
        setFeedbackError(formatFriendlyFeedbackError(error));
      }
    );

    loadSheetsConfig()
      .then((cfg) => {
        if (!cfg) return;
        setSheetsConfig(cfg);
        if (cfg.spreadsheetId) setCustomSpreadsheetId(cfg.spreadsheetId);
        if (cfg.driveFolderId) setCustomDriveFolderId(cfg.driveFolderId);
      })
      .catch(() => {
        // Non-fatal: config may not exist yet before first sync
      });

    return () => {
      unsubscribeRegistrations();
      unsubscribeFeedback();
    };
  }, [adminCheckState]);

  // Summary Metrics
  const stats = useMemo(() => {
    let singing = 0;
    let dance = 0;
    let acting = 0;
    let totalParticipants = 0;

    for (const r of registrations) {
      if (r.activity === 'singing') singing += 1;
      else if (r.activity === 'dance') dance += 1;
      else if (r.activity === 'acting') acting += 1;
      totalParticipants += r.participantCount;
    }

    return {
      total: registrations.length,
      singing,
      dance,
      acting,
      totalParticipants,
    };
  }, [registrations]);

  // Filtered & Searched Records
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((record) => {
      if (activeFilter !== 'all' && record.activity !== activeFilter) {
        return false;
      }
      if (!q) return true;
      const memberText = record.teamMembers
        .map((m) => `${m.name} ${m.email}`)
        .join(' ')
        .toLowerCase();

      return (
        record.registrationId.toLowerCase().includes(q) ||
        record.studentName.toLowerCase().includes(q) ||
        record.teamName.toLowerCase().includes(q) ||
        record.teamLeaderName.toLowerCase().includes(q) ||
        record.email.toLowerCase().includes(q) ||
        record.teamLeaderEmail.toLowerCase().includes(q) ||
        record.contactNumber.toLowerCase().includes(q) ||
        record.songName.toLowerCase().includes(q) ||
        record.songLanguage.toLowerCase().includes(q) ||
        record.performanceTitle.toLowerCase().includes(q) ||
        record.performanceType.toLowerCase().includes(q) ||
        memberText.includes(q)
      );
    });
  }, [registrations, activeFilter, searchQuery]);

  const handleOrganiserSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInOrganiserWithGoogle();
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setAuthError('Sign-in was cancelled before completion. Please try again.');
      } else {
        setAuthError('Google sign-in failed. Please allow popups and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutOrganiser();
    setWorkspaceTokenState(getWorkspaceTokenState());
  };

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // Clipboard API fallback ignored cleanly
    }
  };

  const handleConfirmDelete = async () => {
    if (!recordPendingDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteRegistrationRecord(recordPendingDelete.registrationId);
      if (selectedRecord?.registrationId === recordPendingDelete.registrationId) {
        setSelectedRecord(null);
      }
      setRecordPendingDelete(null);
    } catch (error) {
      setDeleteError(formatFriendlyFirestoreError(error));
    } finally {
      setDeleting(false);
    }
  };

  const handleConnectSheets = async (): Promise<string | null> => {
    setConnectingSheets(true);
    setSyncError(null);
    setNeedsSheetsReconnect(false);
    try {
      const result = await connectGoogleSheetsAccess();
      setWorkspaceTokenState(getWorkspaceTokenState());
      return result.accessToken;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setSyncError('Google Sheets authorisation popup was closed before finishing.');
      } else {
        setSyncError(msg || 'Could not authorise Google Sheets access.');
      }
      setWorkspaceTokenState(getWorkspaceTokenState());
      return null;
    } finally {
      setConnectingSheets(false);
    }
  };

  const handleInitiateSync = async () => {
    setSyncError(null);
    let token = getValidWorkspaceAccessToken();
    setWorkspaceTokenState(getWorkspaceTokenState());

    if (!token) {
      token = await handleConnectSheets();
      if (!token) return;
    }

    setConfirmSyncOpen(true);
  };

  const handleExecuteConfirmedSync = async () => {
    setConfirmSyncOpen(false);
    setSyncingSheets(true);
    setSyncError(null);
    setNeedsSheetsReconnect(false);

    const token = getValidWorkspaceAccessToken();
    if (!token) {
      setSyncingSheets(false);
      setNeedsSheetsReconnect(true);
      setSyncError('Your Google Sheets session expired before syncing. Please reconnect Google Sheets and retry.');
      setWorkspaceTokenState(getWorkspaceTokenState());
      return;
    }

    try {
      const result = await syncRegistrationsToGoogleSheets({
        accessToken: token,
        registrations,
        existingSpreadsheetId: customSpreadsheetId.trim() || undefined,
        driveFolderId: customDriveFolderId.trim() || undefined,
      });

      setSyncResult(result);
      setCustomSpreadsheetId(result.spreadsheetId);

      const summary = `${result.totalAdded} added, ${result.totalUpdated} updated, ${result.totalUnchanged} unchanged`;
      await saveSheetsConfig({
        spreadsheetId: result.spreadsheetId,
        spreadsheetUrl: result.spreadsheetUrl,
        driveFolderId: customDriveFolderId.trim(),
        lastSyncSummary: summary,
      });
      setSheetsConfig({
        spreadsheetId: result.spreadsheetId,
        spreadsheetUrl: result.spreadsheetUrl,
        driveFolderId: customDriveFolderId.trim(),
        lastSyncedAtIso: result.syncedAtIso,
        lastSyncSummary: summary,
        updatedBy: user?.uid ?? '',
      });
    } catch (error) {
      if (error instanceof WorkspaceAuthExpiredError) {
        setNeedsSheetsReconnect(true);
        setWorkspaceTokenState(getWorkspaceTokenState());
        setSyncError(error.message);
      } else {
        setSyncError(
          error instanceof Error
            ? error.message
            : 'Google Sheets synchronisation failed. Please check the Spreadsheet ID and try again.'
        );
      }
    } finally {
      setSyncingSheets(false);
    }
  };

  const handleExportExcel = () => {
    if (adminCheckState !== 'authorized') return;
    downloadRegistrationsExcel(registrations);
  };

  // ============================================================================
  // Render States 1–3: Auth Initializing / Signed Out / Checking / Restricted
  // ============================================================================

  if (!authReady || adminCheckState === 'checking') {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8 flex flex-col items-center justify-center text-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
        <p className="text-sm font-medium text-[var(--text-secondary)]">
          Verifying organiser session with server...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6 sm:py-24">
        <section className="surface-card rounded-3xl p-6 sm:p-10 space-y-6 text-center">
          <div className="mx-auto flex items-center justify-center gap-2.5">
            <UtkarshEmblem size={36} />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
              {EVENT_CONFIG.brand.title} &middot; {EVENT_CONFIG.brand.eventContext}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Organiser Dashboard
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Sign in with your authorised Google account to manage {EVENT_CONFIG.brand.title}{' '}
              Singing, Dance, and Acting registrations, export formatted MS Excel sheets, or sync
              with Google Sheets.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[var(--status-error)]/30 bg-[var(--status-error-bg)] px-4 py-3 text-left text-xs sm:text-sm text-[var(--status-error)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          {/* Official Google Sign-In Material Button Style */}
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={handleOrganiserSignIn}
              disabled={signingIn}
              className="inline-flex min-h-[46px] items-center justify-center gap-3 rounded-full border border-[#747775] bg-white px-6 py-2.5 text-sm font-medium text-[#1F1F1F] shadow-sm transition-all hover:bg-[#F8FAFD] hover:shadow disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {signingIn ? (
                <Loader2 className="h-5 w-5 animate-spin text-[#4285F4]" aria-hidden="true" />
              ) : (
                <svg
                  className="h-5 w-5 shrink-0"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
              )}
              <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          </div>

          <p className="text-xs text-[var(--text-muted)]">
            Students do not need to sign in to register — visit the Activities page to submit an entry.
          </p>
        </section>
      </div>
    );
  }

  if (adminCheckState === 'denied') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6 sm:py-24">
        <section className="surface-card rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--status-error)]/30 bg-[var(--status-error-bg)] text-[var(--status-error)]">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                Access Restricted
              </h1>
              <p className="text-sm text-[var(--text-secondary)]">
                Your signed-in account is not authorised by server security rules to view or export
                registration data.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[var(--text-muted)]">Signed-in Email</span>
              <span className="font-semibold text-[var(--text-primary)] break-all">
                {user.email ?? 'Unknown'}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
              <span className="text-[var(--text-muted)]">Firebase Auth UID</span>
              <div className="flex items-center gap-2">
                <code className="font-mono-tabular text-[var(--text-primary)] break-all">
                  {user.uid}
                </code>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  aria-label="Copy Firebase Auth UID"
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                >
                  {copiedUid ? (
                    <>
                      <Check className="h-3 w-3 text-[var(--status-success)]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            Organiser roles cannot be self-created from the browser. To grant access to an organising
            committee member, add a document at{' '}
            <code className="font-mono-tabular text-[var(--text-secondary)]">
              /admins/{'{uid}'}
            </code>{' '}
            with <code className="font-mono-tabular text-[var(--text-secondary)]">role: "admin"</code>{' '}
            in Firebase Console.
          </p>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out &amp; Switch Account</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================================
  // Render State 4: Verified Organiser Dashboard
  // ============================================================================

  const activeSpreadsheetUrl =
    syncResult?.spreadsheetUrl ||
    sheetsConfig?.spreadsheetUrl ||
    (customSpreadsheetId.trim()
      ? `https://docs.google.com/spreadsheets/d/${customSpreadsheetId.trim()}/edit`
      : '');

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 space-y-8">
      {/* Top Organiser Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)] pb-6">
        <div className="space-y-1.5">
          <div className="inline-flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="font-bold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
              {EVENT_CONFIG.brand.title} &middot; {EVENT_CONFIG.brand.eventContext}
            </span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">&bull;</span>
            <span className="inline-flex items-center gap-1.5 text-[var(--accent-primary)]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Verified Organiser Session</span>
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
            {workspaceTab === 'feedback' ? 'Feedback & Ratings' : 'Registrations Dashboard'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Signed in as <span className="font-semibold text-[var(--text-primary)]">{user.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {workspaceTab === 'registrations' && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer"
            >
              <Download className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
              <span>Download Excel (.xlsx)</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Organiser Workspace Switcher: Registrations vs. Feedback */}
      <nav aria-label="Organiser dashboard sections" className="flex flex-wrap items-center gap-2">
        <div
          role="tablist"
          aria-label="Organiser dashboard workspace"
          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={workspaceTab === 'registrations'}
            onClick={() => setWorkspaceTab('registrations')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
              workspaceTab === 'registrations'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>Registrations</span>
            <span className="font-mono-tabular text-xs opacity-85">{stats.total}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={workspaceTab === 'feedback'}
            onClick={() => setWorkspaceTab('feedback')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
              workspaceTab === 'feedback'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]'
            }`}
          >
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            <span>Feedback</span>
            <span className="font-mono-tabular text-xs opacity-85">{feedbackRecords.length}</span>
          </button>
        </div>
      </nav>

      {workspaceTab === 'feedback' ? (
        <OrganiserFeedbackTab
          records={feedbackRecords}
          loading={loadingFeedback}
          error={feedbackError}
        />
      ) : (
        <>
      {/* 5-KPI Summary Strip */}
      <section aria-label="Registration summary counts" className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard
          label="Total Entries"
          value={stats.total}
          icon={<FileSpreadsheet className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />}
        />
        <KpiCard
          label="Singing"
          value={stats.singing}
          icon={<Mic2 className="h-4 w-4 text-violet-400" aria-hidden="true" />}
        />
        <KpiCard
          label="Dance"
          value={stats.dance}
          icon={<Waves className="h-4 w-4 text-cyan-400" aria-hidden="true" />}
        />
        <KpiCard
          label="Acting"
          value={stats.acting}
          icon={<Theater className="h-4 w-4 text-fuchsia-400" aria-hidden="true" />}
        />
        <KpiCard
          label="Total Participants"
          value={stats.totalParticipants}
          subtitle="Solo + Leaders + Members"
          icon={<Users className="h-4 w-4 text-emerald-400" aria-hidden="true" />}
          className="col-span-2 sm:col-span-1"
        />
      </section>

      {/* Google Sheets Synchronisation Panel */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-500" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Google Sheets Synchronisation
              </h2>
              <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                · 3 Managed Tabs (Singing, Dance, Acting · Cols A:N)
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Syncs database records into{' '}
              <span className="font-medium text-[var(--text-primary)]">{SPREADSHEET_TITLE}</span>{' '}
              without duplicating rows or modifying unrelated tabs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSheetsSettings((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              <span>{showSheetsSettings ? 'Hide Sheet ID / Folder' : 'Sheet ID / Drive Folder'}</span>
            </button>

            <button
              type="button"
              onClick={handleInitiateSync}
              disabled={syncingSheets || connectingSheets}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-on-primary)] transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 cursor-pointer"
            >
              {syncingSheets || connectingSheets ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{connectingSheets ? 'Connecting Google...' : 'Syncing Sheets...'}</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Sync with Google Sheets</span>
                </>
              )}
            </button>

            {activeSpreadsheetUrl && (
              <a
                href={activeSpreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors"
              >
                <span>Open Sheet</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {/* Optional Spreadsheet ID & Google Drive Folder ID Inputs */}
        {showSheetsSettings && (
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="sheets-spreadsheet-id"
                className="block text-xs font-semibold text-[var(--text-primary)]"
              >
                Existing Spreadsheet ID (Optional)
              </label>
              <input
                id="sheets-spreadsheet-id"
                type="text"
                value={customSpreadsheetId}
                onChange={(e) => setCustomSpreadsheetId(e.target.value)}
                placeholder="Leave blank to create Freshers' Party 2026 – Registrations"
                className="min-h-[40px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-mono-tabular text-xs text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <p className="text-[11px] text-[var(--text-muted)]">
                Auto-saved after your first sync so repeated syncs reuse the same spreadsheet.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="sheets-folder-id"
                className="block text-xs font-semibold text-[var(--text-primary)]"
              >
                Google Drive Folder ID (Optional, for new spreadsheet)
              </label>
              <input
                id="sheets-folder-id"
                type="text"
                value={customDriveFolderId}
                onChange={(e) => setCustomDriveFolderId(e.target.value)}
                placeholder="Paste Drive folder ID to place newly created sheet inside"
                className="min-h-[40px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-mono-tabular text-xs text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <p className="text-[11px] text-[var(--text-muted)]">
                Applied when creating a new spreadsheet; existing spreadsheets stay in their current folder.
              </p>
            </div>
          </div>
        )}

        {/* OAuth Expired / Revoked Recovery Banner */}
        {syncError && (
          <div
            role="alert"
            className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[var(--status-error)]/30 bg-[var(--status-error-bg)] px-4 py-3 text-xs sm:text-sm text-[var(--status-error)]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{syncError}</span>
            </div>
            {needsSheetsReconnect && (
              <button
                type="button"
                onClick={handleConnectSheets}
                disabled={connectingSheets}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reconnect Google Sheets</span>
              </button>
            )}
          </div>
        )}

        {/* Sync Result Summary */}
        {syncResult && (
          <div
            role="status"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--status-success-bg)] px-4 py-3 text-xs sm:text-sm space-y-1.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                <CheckCircle2 className="h-4 w-4 text-[var(--status-success)] shrink-0" aria-hidden="true" />
                <span>
                  {syncResult.createdNewSpreadsheet
                    ? `Created "${SPREADSHEET_TITLE}" and synced registrations`
                    : 'Google Sheets sync completed cleanly'}
                </span>
              </div>
              <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                +{syncResult.totalAdded} added · {syncResult.totalUpdated} updated ·{' '}
                {syncResult.totalUnchanged} unchanged
              </span>
            </div>
            <p className="font-mono-tabular text-xs text-[var(--text-muted)]">
              Singing ({syncResult.byActivity.singing.totalInDb}) · Dance (
              {syncResult.byActivity.dance.totalInDb}) · Acting (
              {syncResult.byActivity.acting.totalInDb})
            </p>
            {syncResult.folderWarning && (
              <p className="text-xs text-amber-600 dark:text-amber-300">
                {syncResult.folderWarning}
              </p>
            )}
          </div>
        )}

        {/* Saved last-sync note + non-destructive deletion clarification */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)] pt-1 border-t border-[var(--border-subtle)]">
          <span>
            {sheetsConfig?.lastSyncedAtIso
              ? `Last synced: ${formatSubmittedAtForSheet(sheetsConfig.lastSyncedAtIso)} (${sheetsConfig.lastSyncSummary})`
              : workspaceTokenState.connected
                ? `Google Sheets session ready (${workspaceTokenState.email ?? 'connected in memory'})`
                : 'Click "Sync with Google Sheets" to connect your Google account and update the spreadsheet.'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Deleting a database record does not automatically remove previously synced Sheet rows.</span>
          </span>
        </div>
      </section>

      {/* Filter Tabs & Live Search Bar */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter registrations by activity"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {FILTER_TABS.map((tab) => {
            const count =
              tab.id === 'all'
                ? stats.total
                : tab.id === 'singing'
                  ? stats.singing
                  : tab.id === 'dance'
                    ? stats.dance
                    : stats.acting;
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(tab.id)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono-tabular opacity-80">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-80">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ID, name, team, email, song..."
            aria-label="Search registrations"
            className="min-h-[42px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-10 pr-4 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
      </section>

      {dataError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[var(--status-error)]/30 bg-[var(--status-error-bg)] px-4 py-3 text-sm text-[var(--status-error)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{dataError}</span>
        </div>
      )}

      {/* Registrations Table */}
      <section className="surface-card rounded-2xl overflow-hidden">
        {loadingRegistrations ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-[var(--text-secondary)]">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
            <span>Loading registrations from cloud database...</span>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-2">
            <p className="font-display text-lg font-semibold text-[var(--text-primary)]">
              {registrations.length === 0
                ? 'No registrations submitted yet'
                : 'No registrations match your filter'}
            </p>
            <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
              {registrations.length === 0
                ? 'Real student submissions from the Singing, Dance, and Acting forms will appear here automatically in real time.'
                : 'Try switching the activity tab or clearing your search query.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs font-semibold text-[var(--text-muted)]">
                  <th className="px-4 py-3.5">Registration ID</th>
                  <th className="px-4 py-3.5">Activity</th>
                  <th className="px-4 py-3.5">Mode</th>
                  <th className="px-4 py-3.5">Participant / Team</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">Performance</th>
                  <th className="px-4 py-3.5">Submitted</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredRecords.map((record) => (
                  <tr
                    key={record.registrationId}
                    className="hover:bg-[var(--bg-surface-alt)]/60 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono-tabular text-xs font-semibold text-[var(--accent-primary)] whitespace-nowrap">
                      {record.registrationId}
                    </td>
                    <td className="px-4 py-3.5 capitalize font-medium text-[var(--text-primary)] whitespace-nowrap">
                      {record.activity}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                        {record.participationType === 'group'
                          ? `Group (${record.participantCount})`
                          : 'Solo (1)'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {record.participationType === 'group'
                          ? record.teamName
                          : record.studentName}
                      </p>
                      {record.participationType === 'group' && (
                        <p className="text-xs text-[var(--text-muted)]">
                          Leader: {record.teamLeaderName}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-mono-tabular text-[var(--text-primary)]">
                        {record.contactNumber}
                      </p>
                      <p className="text-[var(--text-muted)] truncate max-w-[200px]">
                        {record.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {record.activity === 'acting' ? (
                        <>
                          <p className="font-medium text-[var(--text-primary)] truncate max-w-[200px]">
                            {record.performanceTitle}
                          </p>
                          <p className="text-[var(--text-muted)]">{record.performanceType}</p>
                        </>
                      ) : (
                        <>
                          <p className="font-medium text-[var(--text-primary)] truncate max-w-[200px]">
                            {record.songName}
                          </p>
                          <p className="text-[var(--text-muted)]">{record.songLanguage}</p>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {formatSubmittedAtForSheet(record.submittedAtIso) || 'Pending'}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedRecord(record)}
                          aria-label={`View details for ${record.registrationId}`}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setRecordPendingDelete(record);
                          }}
                          aria-label={`Delete registration ${record.registrationId}`}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--status-error)] hover:bg-[var(--status-error-bg)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Subtle Free-Tier Operational Note */}
      <p className="text-xs text-[var(--text-muted)] leading-relaxed">
        Designed around Firebase Firestore and Google Sheets free quotas (standard service usage limits apply). Public registration submissions validate structure and server timestamps in Firestore Security Rules; server-side IP rate limiting is not enabled on this client-side tier.
      </p>
        </>
      )}

      {/* Registration Details Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="presentation">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setSelectedRecord(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="details-modal-title"
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <p className="font-mono-tabular text-xs font-semibold text-[var(--accent-primary)]">
                  {selectedRecord.registrationId}
                </p>
                <h2
                  id="details-modal-title"
                  className="mt-1 font-display text-xl font-bold text-[var(--text-primary)] capitalize"
                >
                  {selectedRecord.activity} · {selectedRecord.participationType} Registration
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close registration details"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  {selectedRecord.participationType === 'group'
                    ? 'Team Leader Name'
                    : 'Participant Name'}
                </dt>
                <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {selectedRecord.participationType === 'group'
                    ? selectedRecord.teamLeaderName
                    : selectedRecord.studentName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">Mobile Number</dt>
                <dd className="mt-0.5 font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {selectedRecord.contactNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  {selectedRecord.participationType === 'group'
                    ? 'Team Leader Email ID'
                    : 'Email ID'}
                </dt>
                <dd className="mt-0.5 font-medium text-[var(--text-primary)] break-all">
                  {selectedRecord.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">Submitted At</dt>
                <dd className="mt-0.5 font-mono-tabular text-xs font-medium text-[var(--text-primary)]">
                  {formatSubmittedAtForSheet(selectedRecord.submittedAtIso) || 'Server timestamp pending'}
                </dd>
              </div>

              {selectedRecord.participationType === 'group' && (
                <>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Team Name</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                      {selectedRecord.teamName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Total Participants</dt>
                    <dd className="mt-0.5 font-mono-tabular font-semibold text-[var(--text-primary)]">
                      {selectedRecord.participantCount} (1 leader + {selectedRecord.teamMembers.length} member
                      {selectedRecord.teamMembers.length === 1 ? '' : 's'})
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[var(--text-muted)] mb-2">
                      Team Members ({selectedRecord.teamMembers.length})
                    </dt>
                    <dd className="space-y-1.5">
                      {selectedRecord.teamMembers.map((member, idx) => (
                        <div
                          key={`${member.name}-${member.email}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-[var(--text-primary)]">
                            {member.name}
                          </span>
                          {member.email ? (
                            <span className="text-[var(--text-secondary)] break-all">
                              {member.email}
                            </span>
                          ) : (
                            <span className="text-[var(--text-muted)] italic">
                              Email not provided
                            </span>
                          )}
                        </div>
                      ))}
                    </dd>
                  </div>
                </>
              )}

              {selectedRecord.activity === 'acting' ? (
                <>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Performance Title</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                      {selectedRecord.performanceTitle}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Performance Type</dt>
                    <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                      {selectedRecord.performanceType}
                    </dd>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Song / Track Name</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                      {selectedRecord.songName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Song Language</dt>
                    <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                      {selectedRecord.songLanguage}
                    </dd>
                  </div>
                </>
              )}

              {selectedRecord.performanceDescription && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[var(--text-muted)]">Performance Notes / Description</dt>
                  <dd className="mt-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                    {selectedRecord.performanceDescription}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}

      {/* Confirmed Delete Modal (Explicitly notes non-destructive Google Sheets behavior) */}
      {recordPendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="presentation">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => !deleting && setRecordPendingDelete(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-2xl space-y-4"
          >
            <h2
              id="delete-modal-title"
              className="font-display text-lg font-bold text-[var(--text-primary)]"
            >
              Delete Registration {recordPendingDelete.registrationId}?
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              This will permanently remove{' '}
              <span className="font-semibold text-[var(--text-primary)]">
                {recordPendingDelete.participationType === 'group'
                  ? recordPendingDelete.teamName
                  : recordPendingDelete.studentName}
              </span>{' '}
              from the cloud database.
            </p>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3 text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong>Google Sheets note:</strong> Because Google Sheets sync is non-destructive,
              deleting this database record will <strong>not</strong> automatically remove a
              previously synced row in your Google Sheet. Remove it manually in Google Sheets if
              already synced.
            </div>

            {deleteError && (
              <p role="alert" className="text-xs font-medium text-[var(--status-error)]">
                {deleteError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setRecordPendingDelete(null)}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{deleting ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Pre-Sync Confirmation Modal (Workspace API Mutation Gate) */}
      {confirmSyncOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="presentation">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setConfirmSyncOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-sync-title"
            className="relative z-10 w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-2xl space-y-4"
          >
            <h2
              id="confirm-sync-title"
              className="font-display text-xl font-bold text-[var(--text-primary)]"
            >
              Confirm Google Sheets Sync
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              This will{' '}
              {customSpreadsheetId.trim()
                ? 'update your existing Google Sheet'
                : `create "${SPREADSHEET_TITLE}" in your Google Drive`}{' '}
              and upsert{' '}
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {stats.total}
              </span>{' '}
              registration{stats.total === 1 ? '' : 's'} into the three designated tabs:
            </p>

            <ul className="grid grid-cols-3 gap-2.5 text-center text-xs">
              <li className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3">
                <span className="block text-[var(--text-muted)]">Singing</span>
                <span className="mt-1 block font-mono-tabular text-base font-bold text-[var(--text-primary)]">
                  {stats.singing}
                </span>
              </li>
              <li className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3">
                <span className="block text-[var(--text-muted)]">Dance</span>
                <span className="mt-1 block font-mono-tabular text-base font-bold text-[var(--text-primary)]">
                  {stats.dance}
                </span>
              </li>
              <li className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3">
                <span className="block text-[var(--text-muted)]">Acting</span>
                <span className="mt-1 block font-mono-tabular text-base font-bold text-[var(--text-primary)]">
                  {stats.acting}
                </span>
              </li>
            </ul>

            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Only columns <span className="font-mono-tabular font-semibold">A:N</span> inside{' '}
              <strong>Singing</strong>, <strong>Dance</strong>, and <strong>Acting</strong> are
              touched. Matching Registration IDs update in-place without duplicates; unrelated tabs,
              columns O+, and previously synced deleted rows remain untouched.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSyncOpen(false)}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteConfirmedSync}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-sm font-semibold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Confirm &amp; Sync</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: number;
  subtitle?: string;
  icon: React.ReactNode;
  className?: string;
}

function KpiCard({ label, value, subtitle, icon, className = '' }: KpiCardProps) {
  return (
    <div className={`surface-card rounded-2xl p-4 sm:p-5 space-y-2 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-muted)]">{label}</span>
        {icon}
      </div>
      <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
        {value}
      </p>
      {subtitle && <p className="text-[11px] text-[var(--text-muted)]">{subtitle}</p>}
    </div>
  );
}
