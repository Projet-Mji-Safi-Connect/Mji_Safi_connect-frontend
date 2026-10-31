import React, { useEffect, useState } from 'react';
import { AppShell } from '@mantine/core';
import { useAuthStore } from './store/useAuthStore';
import { useAppStore } from './store/useAppStore';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import MapContainer from './components/MapContainer';
import { ModalAjoutPoubelle } from './components/modals/ModalAjoutPoubelle';
import { ModalAjoutChauffeur } from './components/modals/ModalAjoutChauffeur';
import { ModalSimulationMesure } from './components/modals/ModalSimulationMesure';
import { LoginPage } from './pages/LoginPage';
import { PortailCitoyenPage } from './pages/PortailCitoyenPage';
import { ChauffeurMobilePage } from './pages/ChauffeurMobilePage';

const AdminDashboard: React.FC = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const checkAuth = useAuthStore((state) => state.checkAuth);

  const fetchPoubelles = useAppStore((state) => state.fetchPoubelles);
  const fetchTournees = useAppStore((state) => state.fetchTournees);
  const fetchChauffeurs = useAppStore((state) => state.fetchChauffeurs);
  const actualiserDonnees = useAppStore((state) => state.actualiserDonnees);

  const [modalPoubelleOpen, setModalPoubelleOpen] = useState(false);
  const [modalChauffeurOpen, setModalChauffeurOpen] = useState(false);
  const [modalMesureOpen, setModalMesureOpen] = useState(false);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (isAuthenticated) {
      // Chargement initial
      fetchPoubelles();
      fetchTournees();
      fetchChauffeurs();

      // Synchronisation temps réel automatique (toutes les 4 secondes)
      // Permet à l'administrateur de voir en direct les poubelles vidées par le chauffeur
      const intervalId = setInterval(() => {
        actualiserDonnees();
      }, 4000);

      return () => clearInterval(intervalId);
    }
  }, [isAuthenticated, fetchPoubelles, fetchTournees, fetchChauffeurs, actualiserDonnees]);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 380, breakpoint: 'sm' }}
      padding={0}
    >
      <AppShell.Header>
        <Header
          onOpenAjoutPoubelle={() => setModalPoubelleOpen(true)}
          onOpenAjoutChauffeur={() => setModalChauffeurOpen(true)}
          onOpenSimulerMesure={() => setModalMesureOpen(true)}
        />
      </AppShell.Header>

      <AppShell.Navbar p={0} style={{ zIndex: 100 }}>
        <Sidebar />
      </AppShell.Navbar>

      <AppShell.Main style={{ height: 'calc(100vh - 60px)', position: 'relative' }}>
        <MapContainer />
      </AppShell.Main>

      {/* Modales opérationnelles */}
      <ModalAjoutPoubelle
        opened={modalPoubelleOpen}
        onClose={() => setModalPoubelleOpen(false)}
      />
      <ModalAjoutChauffeur
        opened={modalChauffeurOpen}
        onClose={() => setModalChauffeurOpen(false)}
      />
      <ModalSimulationMesure
        opened={modalMesureOpen}
        onClose={() => setModalMesureOpen(false)}
      />
    </AppShell>
  );
};

const App: React.FC = () => {
  const pathname = window.location.pathname;

  // Si l'utilisateur accède au portail public d'un bac (/bac/:code)
  if (pathname.startsWith('/bac/')) {
    return <PortailCitoyenPage />;
  }

  // Si l'utilisateur accède à l'application mobile chauffeur (/chauffeur)
  if (pathname.startsWith('/chauffeur')) {
    return <ChauffeurMobilePage />;
  }

  return <AdminDashboard />;
};

export default App;
