import React, { useEffect, useState, Suspense, lazy } from 'react';
import { Box, Center, Loader, Text } from '@mantine/core';
import { useAuthStore } from './store/useAuthStore';
import { useAppStore } from './store/useAppStore';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import MapContainer from './components/MapContainer';

// Code-splitting dynamique (Lazy Loading) pour accélérer le chargement initial
const ModalAjoutPoubelle = lazy(() =>
  import('./components/modals/ModalAjoutPoubelle').then((m) => ({ default: m.ModalAjoutPoubelle }))
);
const ModalAjoutChauffeur = lazy(() =>
  import('./components/modals/ModalAjoutChauffeur').then((m) => ({ default: m.ModalAjoutChauffeur }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const PortailCitoyenPage = lazy(() =>
  import('./pages/PortailCitoyenPage').then((m) => ({ default: m.PortailCitoyenPage }))
);
const ChauffeurMobilePage = lazy(() =>
  import('./pages/ChauffeurMobilePage').then((m) => ({ default: m.ChauffeurMobilePage }))
);

const FallbackLoader = () => (
  <Center style={{ width: '100vw', height: '100vh', flexDirection: 'column', gap: 14 }}>
    <Loader color="blue" size="md" type="dots" />
    <Text size="sm" c="dimmed">Chargement sécurisé...</Text>
  </Center>
);

const AdminDashboard: React.FC = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const checkAuth = useAuthStore((state) => state.checkAuth);

  const fetchPoubelles = useAppStore((state) => state.fetchPoubelles);
  const fetchTournees = useAppStore((state) => state.fetchTournees);
  const fetchChauffeurs = useAppStore((state) => state.fetchChauffeurs);
  const actualiserDonnees = useAppStore((state) => state.actualiserDonnees);

  const [modalPoubelleOpen, setModalPoubelleOpen] = useState(false);
  const [modalChauffeurOpen, setModalChauffeurOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleToggleSidebar = () => {
    setSidebarOpen((prev) => {
      const next = !prev;
      // Déclencher le redimensionnement du canvas Mapbox (immédiat et après fin de transition CSS)
      setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
      setTimeout(() => window.dispatchEvent(new Event('resize')), 200);
      setTimeout(() => window.dispatchEvent(new Event('resize')), 350);
      return next;
    });
  };

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (isAuthenticated) {
      // Chargement initial
      fetchPoubelles();
      fetchTournees();
      fetchChauffeurs();

      // Synchronisation intelligente (garde anti-concurrence + mise en veille si onglet masqué)
      let synchronisationEnCours = false;
      const intervalId = setInterval(async () => {
        if (document.visibilityState === 'visible' && !synchronisationEnCours) {
          synchronisationEnCours = true;
          try {
            await actualiserDonnees();
          } finally {
            synchronisationEnCours = false;
          }
        }
      }, 4000);

      return () => clearInterval(intervalId);
    }
  }, [isAuthenticated, fetchPoubelles, fetchTournees, fetchChauffeurs, actualiserDonnees]);

  if (!isAuthenticated) {
    return (
      <Suspense fallback={<FallbackLoader />}>
        <LoginPage />
      </Suspense>
    );
  }

  return (
    <Box style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      {/* 1. Carte en Plein Écran Total (0 à 100vw, 0 à 100vh) */}
      <MapContainer />

      {/* 2. Barre Flottante Supérieure Google Maps (Recherche 3 barres, Pilules de Filtres, Profil Déconnexion) */}
      <Header
        sidebarOpen={sidebarOpen}
        onToggleSidebar={handleToggleSidebar}
        onOpenAjoutPoubelle={() => setModalPoubelleOpen(true)}
        onOpenAjoutChauffeur={() => setModalChauffeurOpen(true)}
      />

      {/* 3. Panneau Latéral Flottant Google Maps (Tournées, Bacs, Chauffeurs, Alertes, Historique) */}
      <Box
        style={{
          position: 'absolute',
          top: 68,
          left: 16,
          zIndex: 90,
          pointerEvents: sidebarOpen ? 'all' : 'none',
          opacity: sidebarOpen ? 1 : 0,
          transform: sidebarOpen ? 'translateX(0)' : 'translateX(-430px)',
          transition: 'transform 0.28s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease',
        }}
      >
        <Sidebar onClose={handleToggleSidebar} />
      </Box>

      {/* Modales opérationnelles chargées à la demande (zéro impact sur le TTI) */}
      <Suspense fallback={null}>
        {modalPoubelleOpen && (
          <ModalAjoutPoubelle
            opened={modalPoubelleOpen}
            onClose={() => setModalPoubelleOpen(false)}
          />
        )}
        {modalChauffeurOpen && (
          <ModalAjoutChauffeur
            opened={modalChauffeurOpen}
            onClose={() => setModalChauffeurOpen(false)}
          />
        )}
      </Suspense>
    </Box>
  );
};

const App: React.FC = () => {
  const pathname = window.location.pathname;

  // Si l'utilisateur accède au portail public d'un bac (/bac/:code)
  if (pathname.startsWith('/bac/')) {
    return (
      <Suspense fallback={<FallbackLoader />}>
        <PortailCitoyenPage />
      </Suspense>
    );
  }

  // Si l'utilisateur accède à l'application mobile chauffeur (/chauffeur)
  if (pathname.startsWith('/chauffeur')) {
    return (
      <Suspense fallback={<FallbackLoader />}>
        <ChauffeurMobilePage />
      </Suspense>
    );
  }

  return <AdminDashboard />;
};

export default App;
