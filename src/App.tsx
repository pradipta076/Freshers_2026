import { useCallback, useEffect, useState } from 'react';
import { DressCodeModal, type DressCodeCategory } from './components/DressCodeModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { InvitationModal } from './components/InvitationModal';
import { Navbar, type PageRoute } from './components/Navbar';
import { PartyPopperOverlay } from './components/PartyPopperOverlay';
import { RegistrationModal } from './components/RegistrationModal';
import { EVENT_CONFIG, type ActivityConfig } from './config/eventConfig';
import { useTheme } from './hooks/useTheme';
import { AboutUsPage } from './pages/AboutUsPage';
import { ActivitiesPage } from './pages/ActivitiesPage';
import { HomePage } from './pages/HomePage';
import { OrganiserDashboardPage } from './pages/OrganiserDashboardPage';
import type { PreparedRegistrationPayload } from './utils/registrationValidation';

function parseHashRoute(): PageRoute {
  if (typeof window === 'undefined') return 'home';
  const cleaned = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (cleaned === 'activities') return 'activities';
  if (cleaned === 'about' || cleaned === 'about-us') return 'about';
  if (cleaned === 'organiser' || cleaned === 'organizer' || cleaned === 'admin') {
    return 'organiser';
  }
  return 'home';
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [activePage, setActivePage] = useState<PageRoute>(parseHashRoute);
  const [invitationOpen, setInvitationOpen] = useState(false);
  const [dressCodeCategory, setDressCodeCategory] = useState<DressCodeCategory | null>(null);
  const [activeRegistrationActivity, setActiveRegistrationActivity] =
    useState<ActivityConfig | null>(null);

  // In-memory receipts for entries submitted during the current browser visit only.
  // All real registration records persist in Firebase Firestore and are managed via Organiser Dashboard.
  const [sessionReceipts, setSessionReceipts] = useState<PreparedRegistrationPayload[]>([]);

  useEffect(() => {
    document.title = `${EVENT_CONFIG.brand.name} — ${EVENT_CONFIG.brand.programme} | ${EVENT_CONFIG.brand.institution}`;
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = useCallback((page: PageRoute) => {
    setActivePage(page);
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `#${page}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenRegister = useCallback((activity: ActivityConfig) => {
    setActiveRegistrationActivity(activity);
  }, []);

  const handleRegistrationSubmitted = useCallback((payload: PreparedRegistrationPayload) => {
    setSessionReceipts((prev) => [payload, ...prev]);
  }, []);

  const anyModalOpen =
    invitationOpen || Boolean(dressCodeCategory) || Boolean(activeRegistrationActivity);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <Navbar
          activePage={activePage}
          onNavigate={navigateTo}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main id="main-content" className="flex-1">
          {activePage === 'home' && (
            <HomePage
              theme={theme}
              ambientPaused={anyModalOpen}
              onExploreActivities={() => navigateTo('activities')}
              onOpenInvitation={() => setInvitationOpen(true)}
              onOpenDressCode={(category) => setDressCodeCategory(category)}
              onRegisterActivity={handleOpenRegister}
            />
          )}

          {activePage === 'activities' && (
            <ActivitiesPage
              onRegisterActivity={handleOpenRegister}
              sessionRegistrations={sessionReceipts}
            />
          )}

          {activePage === 'about' && (
            <AboutUsPage
              onExploreActivities={() => navigateTo('activities')}
              onOpenInvitation={() => setInvitationOpen(true)}
            />
          )}

          {activePage === 'organiser' && <OrganiserDashboardPage />}
        </main>

        <Footer />

        <PartyPopperOverlay theme={theme} />

        <InvitationModal
          isOpen={invitationOpen}
          onClose={() => setInvitationOpen(false)}
        />

        <DressCodeModal
          category={dressCodeCategory}
          onClose={() => setDressCodeCategory(null)}
        />

        <RegistrationModal
          activity={activeRegistrationActivity}
          onClose={() => setActiveRegistrationActivity(null)}
          onSubmitted={handleRegistrationSubmitted}
        />
      </div>
    </ErrorBoundary>
  );
}
