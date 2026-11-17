import React, { useState } from 'react';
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
} from '@mantine/core';
import {
  IconTrash,
  IconAlertTriangle,
  IconPlus,
  IconUserPlus,
  IconActivity,
  IconLogout,
  IconRefresh,
  IconKey,
} from '@tabler/icons-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { ModalChangerMotDePasse } from '../modals/ModalChangerMotDePasse';

interface HeaderProps {
  onOpenAjoutPoubelle: () => void;
  onOpenAjoutChauffeur: () => void;
  onOpenSimulerMesure: () => void;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenAjoutPoubelle,
  onOpenAjoutChauffeur,
  onOpenSimulerMesure,
  sidebarOpen = true,
  onToggleSidebar,
}) => {
  const { user, logout } = useAuthStore();
  const { poubelles, poubellesACollecter, actualiserDonnees } = useAppStore();
  const [openChangerMotDePasse, setOpenChangerMotDePasse] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  const total = (poubelles || []).length;
  const aCollecter = (poubellesACollecter || []).length;

  const handleActualiser = async () => {
    setIsRefreshing(true);
    const ms = await actualiserDonnees();
    setIsRefreshing(false);
    setSyncStatus(`${ms} ms`);
    setTimeout(() => {
      setSyncStatus(null);
    }, 2000);
  };

  return (
    <Box
      px="md"
      py="xs"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.94)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(226, 232, 240, 0.85)',
        boxShadow: '0 1px 4px 0 rgba(0, 0, 0, 0.04)',
        height: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 100,
      }}
    >
      {/* 1. Titre & Identité */}
      <Group gap="sm">
        <Tooltip
          label={
            sidebarOpen
              ? 'Cliquez pour masquer le panneau latéral (Plein écran carte)'
              : 'Cliquez pour réafficher le panneau latéral (Tournées, Bacs)'
          }
          withArrow
          position="bottom-start"
        >
          <Box
            component="button"
            onClick={onToggleSidebar}
            aria-label={sidebarOpen ? 'Masquer le panneau latéral' : 'Afficher le panneau latéral'}
            style={{
              background: sidebarOpen
                ? 'linear-gradient(135deg, #1864ab 0%, #1c7ed6 100%)'
                : 'linear-gradient(135deg, #0ca678 0%, #20c997 100%)',
              color: '#fff',
              borderRadius: 10,
              padding: '7px 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: sidebarOpen
                ? '0 2px 8px rgba(28, 126, 214, 0.35)'
                : '0 2px 10px rgba(12, 166, 120, 0.55)',
              cursor: 'pointer',
              border: 'none',
              outline: 'none',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            <IconTrash size={22} />
          </Box>
        </Tooltip>
        <Box>
          <Group gap="xs">
            <Title order={4} style={{ color: '#0f172a', fontWeight: 800, letterSpacing: -0.5 }}>
              Mji Safi Connect
            </Title>
            <Badge size="xs" color="teal" variant="light" style={{ textTransform: 'none', fontWeight: 600 }}>
              ● Goma IoT en ligne
            </Badge>
            {!sidebarOpen && (
              <Badge
                size="xs"
                color="teal"
                variant="filled"
                style={{ textTransform: 'none', fontWeight: 700, cursor: 'pointer' }}
                onClick={onToggleSidebar}
              >
                Carte Plein Écran (cliquez poubelle pour réafficher)
              </Badge>
            )}
          </Group>
          <Text size="11px" c="dimmed" style={{ letterSpacing: 0.2 }}>
            Supervision et Optimisation des Déchets Ménagers
          </Text>
        </Box>
      </Group>

      {/* 2. Indicateurs Clés (KPIs) */}
      <Group gap="md">
        <Tooltip label="Nombre total de poubelles géoréférencées à Goma">
          <Badge
            size="lg"
            variant="outline"
            color="gray"
            leftSection={<IconTrash size={14} />}
          >
            {total} {total > 1 ? 'bacs' : 'bac'}
          </Badge>
        </Tooltip>

        <Tooltip label="Poubelles ayant dépassé le seuil d'alerte (F >= 80%)">
          <Badge
            size="lg"
            variant={aCollecter > 0 ? 'filled' : 'light'}
            color={aCollecter > 0 ? 'red' : 'gray'}
            leftSection={<IconAlertTriangle size={14} />}
          >
            {aCollecter} {aCollecter > 1 ? 'à collecter' : 'à collecter'}
          </Badge>
        </Tooltip>

        <Tooltip label="Actualisation ultra-rapide temps réel (< 25 ms, zéro latence)">
          <Button
            variant={syncStatus ? "filled" : "subtle"}
            color={syncStatus ? "teal" : "gray"}
            size="xs"
            onClick={handleActualiser}
            leftSection={
              <IconRefresh
                size={14}
                style={{
                  transition: 'transform 0.45s cubic-bezier(0.4, 0, 0.2, 1)',
                  transform: isRefreshing ? 'rotate(360deg)' : 'rotate(0deg)',
                }}
              />
            }
          >
            {syncStatus ? `✓ Sync (${syncStatus})` : 'Actualiser'}
          </Button>
        </Tooltip>
      </Group>

      {/* 3. Actions Rapides & Profil */}
      <Group gap="xs">
        <Button
          variant="filled"
          color="orange"
          size="xs"
          leftSection={<IconActivity size={14} />}
          onClick={onOpenSimulerMesure}
        >
          Simuler Mesure IoT
        </Button>

        <Button
          variant="default"
          size="xs"
          leftSection={<IconPlus size={14} />}
          onClick={onOpenAjoutPoubelle}
        >
          Poubelle
        </Button>

        <Button
          variant="default"
          size="xs"
          leftSection={<IconUserPlus size={14} />}
          onClick={onOpenAjoutChauffeur}
        >
          Chauffeur
        </Button>

        {/* Menu utilisateur */}
        <Menu shadow="md" width={220} position="bottom-end">
          <Menu.Target>
            <Button variant="subtle" p={4} color="gray">
              <Group gap="xs">
                <Avatar color="blue" radius="xl" size="sm">
                  {user?.nom?.charAt(0) || 'A'}
                </Avatar>
                <Box style={{ textAlign: 'left' }}>
                  <Text size="xs" fw={600} lineClamp={1}>
                    {user?.nom || 'Admin'}
                  </Text>
                  <Text size="10px" c="dimmed">
                    {user?.role?.toUpperCase()}
                  </Text>
                </Box>
              </Group>
            </Button>
          </Menu.Target>

          <Menu.Dropdown>
            <Menu.Label>Session active</Menu.Label>
            <Menu.Item disabled>
              <Text size="xs" fw={500}>
                {user?.email}
              </Text>
              {user?.telephone && (
                <Text size="11px" c="dimmed">
                  {user?.telephone}
                </Text>
              )}
            </Menu.Item>
            <Menu.Item
              leftSection={<IconKey size={14} />}
              onClick={() => setOpenChangerMotDePasse(true)}
            >
              Modifier mot de passe
            </Menu.Item>
            <Menu.Divider />
            <Menu.Item
              color="red"
              leftSection={<IconLogout size={14} />}
              onClick={logout}
            >
              Déconnexion
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Group>

      {/* Modal Changement de mot de passe */}
      <ModalChangerMotDePasse
        opened={openChangerMotDePasse}
        onClose={() => setOpenChangerMotDePasse(false)}
      />
    </Box>
  );
};
