import { useCallback, useEffect, useState } from 'react';
import { DressCodeModal, type DressCodeCategory } from './components/DressCodeModal';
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
import type { PreparedRegistrationPayload } from './utils/registrationValidation';
import {
  deletePersistedFile,
  loadRegistrations,
  saveRegistrations,
} from './utils/storage';

function parseHashRoute(): PageRoute {
  if (typeof window === 'undefined') return 'home';
  const cleaned = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (cleaned === 'activities') return 'activities';
  if (cleaned === 'about' || cleaned === 'about-us') return 'about';
  return 'home';
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [activePage, setActivePage] = useState<PageRoute>(parseHashRoute);
  const [invitationOpen, setInvitationOpen] = useState(false);
  const [dressCodeCategory, setDressCodeCategory] = useState<DressCodeCategory | null>(null);
  const [activeRegistrationActivity, setActiveRegistrationActivity] =
    useState<ActivityConfig | null>(null);
  const [editingRegistration, setEditingRegistration] =
    useState<PreparedRegistrationPayload | null>(null);

  const [registrations, setRegistrations] =
    useState<PreparedRegistrationPayload[]>(loadRegistrations);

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
    setEditingRegistration(null);
    setActiveRegistrationActivity(activity);
  }, []);

  const handleEditRegistration = useCallback((entry: PreparedRegistrationPayload) => {
    const matchedActivity =
      EVENT_CONFIG.activities.find((a) => a.id === entry.activity) ?? EVENT_CONFIG.activities[0];
    setEditingRegistration(entry);
    setActiveRegistrationActivity(matchedActivity);
  }, []);

  const handleRegistrationSubmitted = useCallback(
    (payload: PreparedRegistrationPayload) => {
      setRegistrations((prev) => {
        const exists = prev.some((item) => item.submissionId === payload.submissionId);
        const next = exists
          ? prev.map((item) => (item.submissionId === payload.submissionId ? payload : item))
          : [payload, ...prev];
        saveRegistrations(next);
        return next;
      });
    },
    []
  );

  const handleDeleteRegistration = useCallback((submissionId: string) => {
    setRegistrations((prev) => {
      const target = prev.find((item) => item.submissionId === submissionId);
      if (target?.files) {
        for (const file of target.files) {
          void deletePersistedFile(file.id);
        }
      }
      const next = prev.filter((item) => item.submissionId !== submissionId);
      saveRegistrations(next);
      return next;
    });
  }, []);

  const anyModalOpen =
    invitationOpen || Boolean(dressCodeCategory) || Boolean(activeRegistrationActivity);

  return (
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
            onEditRegistration={handleEditRegistration}
            onDeleteRegistration={handleDeleteRegistration}
            sessionRegistrations={registrations}
          />
        )}

        {activePage === 'about' && (
          <AboutUsPage
            onExploreActivities={() => navigateTo('activities')}
            onOpenInvitation={() => setInvitationOpen(true)}
          />
        )}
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
        initialEntry={editingRegistration}
        onClose={() => {
          setActiveRegistrationActivity(null);
          setEditingRegistration(null);
        }}
        onSubmitted={handleRegistrationSubmitted}
      />
    </div>
  );
}
