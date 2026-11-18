import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Group,
  Text,
  Badge,
  Button,
  Menu,
  Avatar,
  Box,
  Title,
  Tooltip,
  Drawer,
  Switch,
  Divider,
  UnstyledButton,
  ScrollArea,
  ActionIcon,
  Paper,
  Stack,
} from '@mantine/core';
import {
  IconMenu2,
  IconSearch,
  IconRoute,
  IconX,
  IconLayoutSidebar,
  IconTruck,
  IconTrash,
  IconUsers,
  IconAlertTriangle,
  IconHistory,
  IconPlus,
  IconUserPlus,
  IconRefresh,
  IconSatellite,
  IconMap,
  IconBuildingWarehouse,
  IconFocusCentered,
  IconKey,
  IconLogout,
  IconCheck,
} from '@tabler/icons-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { ModalChangerMotDePasse } from '../modals/ModalChangerMotDePasse';

interface HeaderProps {
  onOpenAjoutPoubelle: () => void;
  onOpenAjoutChauffeur: () => void;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenAjoutPoubelle,
  onOpenAjoutChauffeur,
  sidebarOpen = true,
  onToggleSidebar,
}) => {
  const { user, logout } = useAuthStore();
  const {
    poubelles,
    poubellesACollecter,
    chauffeurs,
    actualiserDonnees,
    setSidebarTab,
    setFiltreEtat,
    mapStyleType,
    setMapStyleType,
    setMapFlyToTarget,
    setSelectedPoubelle,
  } = useAppStore();

  const [openChangerMotDePasse, setOpenChangerMotDePasse] = useState(false);
  const [drawerOpened, setDrawerOpened] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  // Recherche Google Maps
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const total = (poubelles || []).length;
  const aCollecter = (poubellesACollecter || []).length;

  const handleActualiser = async () => {
    setIsRefreshing(true);
    const ms = await actualiserDonnees();
    setIsRefreshing(false);
    setSyncStatus(`${ms} ms`);
    setTimeout(() => {
      setSyncStatus(null);
    }, 2500);
  };

  // Fermer les suggestions si on clique à l'extérieur
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Résultats filtrés pour l'autocomplétion Google Maps
  const searchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) {
      return [
        {
          id: 'campus-salomon',
          type: 'depot',
          titre: 'Campus Salomon (ULPGL) — Siège Flotte',
          sousTitre: 'Point de départ de tous les véhicules (061, Goma)',
          lat: -1.65854,
          lon: 29.18286,
          badge: 'Siège 061',
          badgeColor: 'teal',
        },
        {
          id: 'stade-unite',
          type: 'repere',
          titre: 'Stade de l’Unité',
          sousTitre: 'Repère central • Mabanga Sud',
          lat: -1.6595,
          lon: 29.2325,
          badge: 'Repère',
          badgeColor: 'blue',
        },
        {
          id: 'hopital-provincial',
          type: 'repere',
          titre: 'Hôpital Provincial Nord-Kivu',
          sousTitre: 'Secteur Santé • Katindo',
          lat: -1.6635,
          lon: 29.2210,
          badge: 'Santé',
          badgeColor: 'red',
        },
      ];
    }

    const matches: any[] = [];

    // Correspondance poubelles
    (poubelles || []).forEach((p) => {
      const codeStr = p.bin_id || p.code_plaque || '';
      const locStr = p.localisation || p.nom_menage || '';
      if (
        codeStr.toLowerCase().includes(q) ||
        locStr.toLowerCase().includes(q)
      ) {
        matches.push({
          id: `poubelle-${p.id}`,
          type: 'poubelle',
          titre: `${codeStr} • ${p.nom_menage || 'Bac de collecte'}`,
          sousTitre: `${p.localisation || 'Goma'} • Remplissage : ${p.niveau_remplissage}%`,
          lat: p.latitude,
          lon: p.longitude,
          badge: `${p.niveau_remplissage}%`,
          badgeColor: p.niveau_remplissage >= (p.seuil_alerte ?? 80) ? 'red' : 'green',
          rawPoubelle: p,
        });
      }
    });

    // Correspondance chauffeurs
    (chauffeurs || []).forEach((c) => {
      if (c.nom?.toLowerCase().includes(q) || c.telephone?.includes(q)) {
        matches.push({
          id: `chauffeur-${c.id}`,
          type: 'chauffeur',
          titre: `Chauffeur : ${c.nom}`,
          sousTitre: `Tél : ${c.telephone || 'Non renseigné'} • Statut : En service`,
          badge: 'Chauffeur',
          badgeColor: 'blue',
        });
      }
    });

    return matches.slice(0, 7);
  }, [searchTerm, poubelles, chauffeurs]);

  const handleSelectResult = (item: any) => {
    setIsSearchFocused(false);
    setSearchTerm(item.titre);

    if (item.lat !== undefined && item.lon !== undefined) {
      setMapFlyToTarget({ latitude: item.lat, longitude: item.lon, zoom: 18.5 });
    }

    if (item.rawPoubelle) {
      setSelectedPoubelle(item.rawPoubelle);
      setSidebarTab('bacs');
      if (!sidebarOpen && onToggleSidebar) onToggleSidebar();
    } else if (item.type === 'chauffeur') {
      setSidebarTab('equipe');
      if (!sidebarOpen && onToggleSidebar) onToggleSidebar();
    }
  };

  return (
    <>
      {/* Barre Flottante Supérieure style Google Maps */}
      <Box
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          zIndex: 100,
          pointerEvents: 'none', // La carte reste interactive en dessous
        }}
      >
        {/* 1. Bloc Recherche Google Maps avec Tiroir 3 Barres */}
        <Box ref={searchContainerRef} style={{ position: 'relative', pointerEvents: 'all' }}>
          <Paper
            shadow="md"
            radius="xl"
            style={{
              width: 392,
              height: 48,
              backgroundColor: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              padding: '0 8px 0 14px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.22), 0 0 0 1px rgba(0,0,0,0.06)',
            }}
          >
            {/* Bouton Hamburger (3 barres) */}
            <Tooltip label="Menu principal Mji Safi" withArrow position="bottom-start">
              <ActionIcon
                variant="subtle"
                color="gray"
                radius="xl"
                size={36}
                onClick={() => setDrawerOpened(true)}
                style={{ marginRight: 6 }}
                aria-label="Menu principal"
              >
                <IconMenu2 size={22} color="#444746" />
              </ActionIcon>
            </Tooltip>

            {/* Input Recherche Google Maps */}
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              placeholder="Rechercher bac, quartier, chauffeur..."
              style={{
                border: 'none',
                outline: 'none',
                fontSize: '14.5px',
                fontWeight: 500,
                color: '#1f1f1f',
                flex: 1,
                minWidth: 0,
                backgroundColor: 'transparent',
                fontFamily: 'inherit',
              }}
            />

            {/* Bouton Effacer */}
            {searchTerm && (
              <ActionIcon
                size="sm"
                variant="subtle"
                color="gray"
                onClick={() => setSearchTerm('')}
                style={{ marginRight: 4 }}
              >
                <IconX size={16} />
              </ActionIcon>
            )}

            {/* Loupe */}
            <ActionIcon
              variant="subtle"
              color="gray"
              radius="xl"
              size={34}
              onClick={() => setIsSearchFocused(true)}
            >
              <IconSearch size={19} color="#444746" />
            </ActionIcon>

            {/* Séparateur vertical */}
            <Box style={{ width: 1, height: 24, backgroundColor: '#dadce0', margin: '0 6px' }} />

            {/* Bouton Itinéraire / Tournées VRP (Bouton Bleu Google Maps) */}
            <Tooltip label="Itinéraires & Tournées optimisées TSP / VRP" withArrow position="bottom-start">
              <ActionIcon
                variant="filled"
                radius="xl"
                size={36}
                onClick={() => {
                  setSidebarTab('tournee');
                  if (!sidebarOpen && onToggleSidebar) onToggleSidebar();
                }}
                aria-label="Itinéraires de collecte"
                style={{
                  backgroundColor: '#1a73e8',
                  boxShadow: '0 1px 3px rgba(26,115,232,0.4)',
                }}
              >
                <IconRoute size={20} color="#ffffff" />
              </ActionIcon>
            </Tooltip>
          </Paper>

          {/* Menu déroulant de suggestions Google Maps */}
          {isSearchFocused && searchResults.length > 0 && (
            <Paper
              shadow="xl"
              radius="lg"
              mt={6}
              style={{
                position: 'absolute',
                top: 48,
                left: 0,
                width: 392,
                maxHeight: 340,
                overflowY: 'auto',
                backgroundColor: '#ffffff',
                border: '1px solid #e9ecef',
                boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                zIndex: 1000,
              }}
            >
              <Box p={6}>
                <Text size="11px" fw={700} c="dimmed" px="xs" py={4} style={{ textTransform: 'uppercase' }}>
                  {searchTerm ? 'Résultats correspondants' : 'Suggestions rapides (Goma)'}
                </Text>
                {searchResults.map((item) => (
                  <UnstyledButton
                    key={item.id}
                    onClick={() => handleSelectResult(item)}
                    p="xs"
                    style={{
                      width: '100%',
                      borderRadius: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'background-color 0.15s ease',
                      '&:hover': {
                        backgroundColor: '#f1f3f5',
                      },
                    }}
                  >
                    <Group gap="sm" style={{ minWidth: 0, flex: 1 }}>
                      <Box
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          backgroundColor: '#f8f9fa',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {item.type === 'depot' ? (
                          <IconBuildingWarehouse size={16} color="#0ca678" />
                        ) : item.type === 'chauffeur' ? (
                          <IconUsers size={16} color="#1c7ed6" />
                        ) : (
                          <IconTrash size={16} color="#e03131" />
                        )}
                      </Box>
                      <Box style={{ minWidth: 0, flex: 1 }}>
                        <Text size="xs" fw={600} lineClamp={1}>
                          {item.titre}
                        </Text>
                        <Text size="11px" c="dimmed" lineClamp={1}>
                          {item.sousTitre}
                        </Text>
                      </Box>
                    </Group>
                    <Badge size="xs" color={item.badgeColor} variant="light" style={{ flexShrink: 0, marginLeft: 8 }}>
                      {item.badge}
                    </Badge>
                  </UnstyledButton>
                ))}
              </Box>
            </Paper>
          )}
        </Box>

        {/* 2. Barre Horizontale de Pilules / Chips de Filtres (Google Maps Style) */}
        <Box
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            overflowX: 'auto',
            pointerEvents: 'all',
            padding: '4px 0',
            scrollbarWidth: 'none',
          }}
        >
          {/* Pilule Bacs Critiques */}
          <UnstyledButton
            onClick={() => {
              setFiltreEtat('a_collecter');
              setSidebarTab('bacs');
              if (!sidebarOpen && onToggleSidebar) onToggleSidebar();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '0 14px',
              height: 36,
              borderRadius: 18,
              backgroundColor: aCollecter > 0 ? '#ffe3e3' : '#ffffff',
              border: aCollecter > 0 ? '1px solid #ffc9c9' : '1px solid rgba(0,0,0,0.08)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
              color: aCollecter > 0 ? '#c92a2a' : '#1f1f1f',
              fontSize: '13px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            <IconAlertTriangle size={15} color={aCollecter > 0 ? '#fa5252' : '#868e96'} />
            <span>{aCollecter} Bacs à collecter</span>
          </UnstyledButton>

          {/* Pilule Tous les Bacs */}
          <UnstyledButton
            onClick={() => {
              setFiltreEtat('tous');
              setSidebarTab('bacs');
              if (!sidebarOpen && onToggleSidebar) onToggleSidebar();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '0 14px',
              height: 36,
              borderRadius: 18,
              backgroundColor: '#ffffff',
              border: '1px solid rgba(0,0,0,0.08)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
              color: '#1f1f1f',
              fontSize: '13px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            <IconTrash size={15} color="#0ca678" />
            <span>{total} Bacs</span>
          </UnstyledButton>

          {/* Pilule Flotte VRP */}
          <UnstyledButton
            onClick={() => {
              setSidebarTab('equipe');
              if (!sidebarOpen && onToggleSidebar) onToggleSidebar();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '0 14px',
              height: 36,
              borderRadius: 18,
              backgroundColor: '#ffffff',
              border: '1px solid rgba(0,0,0,0.08)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
              color: '#1f1f1f',
              fontSize: '13px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            <IconUsers size={15} color="#1c7ed6" />
            <span>Flotte ({chauffeurs.length} Camions)</span>
          </UnstyledButton>

          {/* Pilule Sélecteur Satellite HD / Rues */}
          <UnstyledButton
            onClick={() => setMapStyleType(mapStyleType === 'satellite' ? 'streets' : 'satellite')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '0 14px',
              height: 36,
              borderRadius: 18,
              backgroundColor: '#ffffff',
              border: '1px solid rgba(0,0,0,0.08)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
              color: '#1f1f1f',
              fontSize: '13px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            {mapStyleType === 'satellite' ? (
              <>
                <IconSatellite size={15} color="#228be6" />
                <span>Satellite HD (Toits)</span>
              </>
            ) : (
              <>
                <IconMap size={15} color="#40c057" />
                <span>Rues & Cadastre</span>
              </>
            )}
          </UnstyledButton>

          {/* Pilule + Poubelle */}
          <UnstyledButton
            onClick={onOpenAjoutPoubelle}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '0 14px',
              height: 36,
              borderRadius: 18,
              backgroundColor: '#ffffff',
              border: '1px solid rgba(0,0,0,0.08)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
              color: '#1f1f1f',
              fontSize: '13px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            <IconPlus size={15} color="#495057" />
            <span>Poubelle</span>
          </UnstyledButton>

          {/* Pilule + Chauffeur */}
          <UnstyledButton
            onClick={onOpenAjoutChauffeur}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '0 14px',
              height: 36,
              borderRadius: 18,
              backgroundColor: '#ffffff',
              border: '1px solid rgba(0,0,0,0.08)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
              color: '#1f1f1f',
              fontSize: '13px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            <IconUserPlus size={15} color="#495057" />
            <span>Chauffeur</span>
          </UnstyledButton>

          {/* Pilule Sync IoT */}
          <UnstyledButton
            onClick={handleActualiser}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '0 14px',
              height: 36,
              borderRadius: 18,
              backgroundColor: syncStatus ? '#e6fcf5' : '#ffffff',
              border: syncStatus ? '1px solid #20c997' : '1px solid rgba(0,0,0,0.08)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
              color: syncStatus ? '#099268' : '#1f1f1f',
              fontSize: '13px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            <IconRefresh
              size={14}
              style={{
                transition: 'transform 0.45s ease',
                transform: isRefreshing ? 'rotate(360deg)' : 'none',
              }}
            />
            <span>{syncStatus ? `✓ Sync (${syncStatus})` : 'Sync IoT'}</span>
          </UnstyledButton>
        </Box>

        {/* 3. Profil Administrateur & Déconnexion style Google Account (Haut-Droit) */}
        <Box style={{ pointerEvents: 'all' }}>
          <Menu shadow="xl" width={320} position="bottom-end" radius="lg">
            <Menu.Target>
              <Tooltip label="Compte Administrateur (Cliquez pour gérer et déconnecter)" withArrow position="bottom-end">
                <UnstyledButton
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    backgroundColor: '#1a73e8',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '16px',
                    border: '2.5px solid #ffffff',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'transform 0.15s ease',
                  }}
                >
                  {user?.nom?.charAt(0) || 'A'}
                  <Box
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      backgroundColor: '#20c997',
                      border: '2px solid #ffffff',
                    }}
                  />
                </UnstyledButton>
              </Tooltip>
            </Menu.Target>

            <Menu.Dropdown p="lg" style={{ backgroundColor: '#ffffff', borderRadius: 24, boxShadow: '0 8px 30px rgba(0,0,0,0.2)' }}>
              {/* Carte Google Account */}
              <Stack align="center" gap={6} mb="md">
                <Avatar size={64} radius="xl" color="blue" style={{ fontSize: 22, fontWeight: 700, border: '3px solid #e7f5ff' }}>
                  {user?.nom?.charAt(0) || 'A'}
                </Avatar>
                <Text fw={700} size="md" c="#1f1f1f" ta="center">
                  {user?.nom || 'Kasereka Guelor'}
                </Text>
                <Text size="xs" c="dimmed" ta="center">
                  {user?.email || 'admin@mjisafi.cd'}
                </Text>
                <Badge size="sm" color="teal" variant="light" radius="xl" mt={2}>
                  ● Goma IoT en ligne
                </Badge>
                <Button
                  size="xs"
                  variant="outline"
                  radius="xl"
                  color="gray"
                  mt={6}
                  leftSection={<IconKey size={14} />}
                  onClick={() => setOpenChangerMotDePasse(true)}
                >
                  Gérer le compte / Mot de passe
                </Button>
              </Stack>

              <Divider my="sm" />

              {/* Informations Système */}
              <Stack gap={6} mb="md">
                <Group justify="space-between">
                  <Text size="xs" c="dimmed">Rôle système :</Text>
                  <Badge size="xs" color="blue" variant="filled">
                    {user?.role?.toUpperCase() || 'ADMIN'}
                  </Badge>
                </Group>
                <Group justify="space-between">
                  <Text size="xs" c="dimmed">Siège flotte :</Text>
                  <Text size="xs" fw={600}>Campus Salomon (061)</Text>
                </Group>
                <Group justify="space-between">
                  <Text size="xs" c="dimmed">Supervision :</Text>
                  <Text size="xs" fw={600}>{total} bacs ({aCollecter} pleins)</Text>
                </Group>
              </Stack>

              <Divider my="sm" />

              {/* Bouton Se Déconnecter style Google */}
              <Button
                fullWidth
                size="sm"
                radius="xl"
                color="red"
                variant="light"
                leftSection={<IconLogout size={16} />}
                onClick={logout}
                styles={{
                  root: {
                    fontWeight: 700,
                    height: 40,
                  },
                }}
              >
                Se déconnecter
              </Button>
            </Menu.Dropdown>
          </Menu>
        </Box>
      </Box>

      {/* 4. Menu Tiroir Google Maps (Ouvert par le bouton 3 barres ☰) */}
      <Drawer
        opened={drawerOpened}
        onClose={() => setDrawerOpened(false)}
        position="left"
        size={330}
        withCloseButton={false}
        padding={0}
        styles={{
          content: {
            backgroundColor: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        {/* En-tête du Menu Tiroir */}
        <Box p="md" style={{ borderBottom: '1px solid #f1f3f5' }}>
          <Group justify="space-between" align="center">
            <Group gap="xs">
              <Box
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #1864ab 0%, #1c7ed6 100%)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <IconTrash size={20} />
              </Box>
              <Box>
                <Title order={5} style={{ color: '#1f1f1f', fontWeight: 800 }}>
                  Mji Safi Connect
                </Title>
                <Text size="11px" c="dimmed">
                  Supervision Déchets & IoT Goma
                </Text>
              </Box>
            </Group>

            <ActionIcon variant="subtle" color="gray" radius="xl" onClick={() => setDrawerOpened(false)}>
              <IconX size={18} />
            </ActionIcon>
          </Group>
        </Box>

        <ScrollArea style={{ flex: 1 }} p="md">
          <Stack gap="xs">
            {/* Toggle Switch : Afficher la barre latérale (Exactement comme Google Maps !) */}
            <Paper
              p="sm"
              radius="md"
              style={{
                backgroundColor: '#f8f9fa',
                border: '1px solid #e9ecef',
              }}
            >
              <Group justify="space-between" align="center">
                <Group gap="xs">
                  <IconLayoutSidebar size={20} color="#1c7ed6" />
                  <Box>
                    <Text size="xs" fw={700} c="#1f1f1f">
                      Afficher la barre latérale
                    </Text>
                    <Text size="10px" c="dimmed">
                      Panneau Tournées, Bacs & Flotte
                    </Text>
                  </Box>
                </Group>
                <Switch
                  checked={sidebarOpen}
                  onChange={onToggleSidebar}
                  color="teal"
                  size="md"
                  aria-label="Afficher la barre latérale"
                />
              </Group>
            </Paper>

            <Divider my="xs" label="SUPERVISION & FLOTTE" labelPosition="left" />

            {/* Tournées VRP */}
            <UnstyledButton
              onClick={() => {
                setSidebarTab('tournee');
                if (!sidebarOpen && onToggleSidebar) onToggleSidebar();
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
            >
              <Group gap="sm">
                <IconTruck size={18} color="#1c7ed6" />
                <Text size="sm" fw={600}>Tournées & Itinéraires VRP</Text>
              </Group>
              <Badge size="xs" color="blue" variant="light">
                TSP/VRP
              </Badge>
            </UnstyledButton>

            {/* Bacs IoT */}
            <UnstyledButton
              onClick={() => {
                setSidebarTab('bacs');
                if (!sidebarOpen && onToggleSidebar) onToggleSidebar();
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
            >
              <Group gap="sm">
                <IconTrash size={18} color="#0ca678" />
                <Text size="sm" fw={600}>Bacs & Capteurs IoT</Text>
              </Group>
              <Badge size="xs" color={aCollecter > 0 ? 'red' : 'gray'}>
                {total} ({aCollecter} pleins)
              </Badge>
            </UnstyledButton>

            {/* Chauffeurs */}
            <UnstyledButton
              onClick={() => {
                setSidebarTab('equipe');
                if (!sidebarOpen && onToggleSidebar) onToggleSidebar();
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
            >
              <Group gap="sm">
                <IconUsers size={18} color="#495057" />
                <Text size="sm" fw={600}>Flotte & Chauffeurs</Text>
              </Group>
              <Badge size="xs" color="gray" variant="light">
                {chauffeurs.length}
              </Badge>
            </UnstyledButton>

            {/* Alertes */}
            <UnstyledButton
              onClick={() => {
                setSidebarTab('alertes');
                if (!sidebarOpen && onToggleSidebar) onToggleSidebar();
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
            >
              <Group gap="sm">
                <IconAlertTriangle size={18} color="#fa5252" />
                <Text size="sm" fw={600}>Alertes & Seuils Critiques</Text>
              </Group>
              {aCollecter > 0 && (
                <Badge size="xs" color="red">
                  {aCollecter}
                </Badge>
              )}
            </UnstyledButton>

            {/* Historique */}
            <UnstyledButton
              onClick={() => {
                setSidebarTab('historique');
                if (!sidebarOpen && onToggleSidebar) onToggleSidebar();
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
            >
              <Group gap="sm">
                <IconHistory size={18} color="#495057" />
                <Text size="sm" fw={600}>Historique des Collectes</Text>
              </Group>
            </UnstyledButton>

            <Divider my="xs" label="ACTIONS RAPIDES" labelPosition="left" />

            {/* Ajouter Poubelle */}
            <UnstyledButton
              onClick={() => {
                onOpenAjoutPoubelle();
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', width: '100%' }}
            >
              <Group gap="sm">
                <IconPlus size={18} color="#1c7ed6" />
                <Text size="sm">Ajouter une Poubelle</Text>
              </Group>
            </UnstyledButton>

            {/* Ajouter Chauffeur */}
            <UnstyledButton
              onClick={() => {
                onOpenAjoutChauffeur();
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', width: '100%' }}
            >
              <Group gap="sm">
                <IconUserPlus size={18} color="#1c7ed6" />
                <Text size="sm">Ajouter un Chauffeur</Text>
              </Group>
            </UnstyledButton>

            {/* Forcer Actualisation */}
            <UnstyledButton
              onClick={() => {
                handleActualiser();
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', width: '100%' }}
            >
              <Group gap="sm">
                <IconRefresh size={18} color="#0ca678" />
                <Text size="sm">Synchroniser les Données IoT</Text>
              </Group>
            </UnstyledButton>

            <Divider my="xs" label="CARTOGRAPHIE & VUES" labelPosition="left" />

            {/* Vue Satellite HD */}
            <UnstyledButton
              onClick={() => {
                setMapStyleType('satellite');
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
            >
              <Group gap="sm">
                <IconSatellite size={18} color="#228be6" />
                <Text size="sm">Vue Satellite HD (Toits & Parcelles)</Text>
              </Group>
              {mapStyleType === 'satellite' && <IconCheck size={16} color="#228be6" />}
            </UnstyledButton>

            {/* Vue Rues */}
            <UnstyledButton
              onClick={() => {
                setMapStyleType('streets');
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
            >
              <Group gap="sm">
                <IconMap size={18} color="#40c057" />
                <Text size="sm">Vue Rues Urbaines & Cadastre</Text>
              </Group>
              {mapStyleType === 'streets' && <IconCheck size={16} color="#40c057" />}
            </UnstyledButton>

            {/* Centrer sur Campus Salomon */}
            <UnstyledButton
              onClick={() => {
                setMapFlyToTarget({ latitude: -1.65854, longitude: 29.18286, zoom: 18.5 });
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', width: '100%' }}
            >
              <Group gap="sm">
                <IconBuildingWarehouse size={18} color="#0ca678" />
                <Text size="sm">Siège Flotte (ULPGL Campus Salomon 061)</Text>
              </Group>
            </UnstyledButton>

            {/* Centrer Ville de Goma */}
            <UnstyledButton
              onClick={() => {
                setMapFlyToTarget({ latitude: -1.6792, longitude: 29.2228, zoom: 13.8 });
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', width: '100%' }}
            >
              <Group gap="sm">
                <IconFocusCentered size={18} color="#1c7ed6" />
                <Text size="sm">Recadrer sur toute la Ville de Goma</Text>
              </Group>
            </UnstyledButton>

            <Divider my="xs" label="PARAMÈTRES & COMPTE" labelPosition="left" />

            {/* Modifier mot de passe */}
            <UnstyledButton
              onClick={() => {
                setOpenChangerMotDePasse(true);
                setDrawerOpened(false);
              }}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', width: '100%' }}
            >
              <Group gap="sm">
                <IconKey size={18} color="#495057" />
                <Text size="sm">Modifier mot de passe</Text>
              </Group>
            </UnstyledButton>

            {/* Déconnexion Administrateur */}
            <UnstyledButton
              onClick={logout}
              p="xs"
              style={{ borderRadius: 8, display: 'flex', alignItems: 'center', width: '100%' }}
            >
              <Group gap="sm">
                <IconLogout size={18} color="#fa5252" />
                <Text size="sm" c="red" fw={600}>Se déconnecter de l'administrateur</Text>
              </Group>
            </UnstyledButton>
          </Stack>
        </ScrollArea>
      </Drawer>

      {/* Modal Changement de mot de passe */}
      <ModalChangerMotDePasse
        opened={openChangerMotDePasse}
        onClose={() => setOpenChangerMotDePasse(false)}
      />
    </>
  );
};
