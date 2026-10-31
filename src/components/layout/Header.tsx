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
  IconTruck,
  IconKey,
} from '@tabler/icons-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { ModalChangerMotDePasse } from '../modals/ModalChangerMotDePasse';

interface HeaderProps {
  onOpenAjoutPoubelle: () => void;
  onOpenAjoutChauffeur: () => void;
  onOpenSimulerMesure: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenAjoutPoubelle,
  onOpenAjoutChauffeur,
  onOpenSimulerMesure,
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
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e9ecef',
        height: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 100,
      }}
    >
      {/* 1. Titre & Identité */}
      <Group gap="sm">
        <Box
          style={{
            backgroundColor: '#1c7ed6',
            color: '#fff',
            borderRadius: 8,
            padding: '6px 10px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <IconTrash size={22} />
        </Box>
        <Box>
          <Group gap="xs">
            <Title order={4} style={{ color: '#1864ab', letterSpacing: -0.5 }}>
              Mji Safi Connect
            </Title>
            <Badge size="xs" color="teal" variant="light">
              Goma IoT
            </Badge>
          </Group>
          <Text size="xs" c="dimmed">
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
          variant="light"
          color="teal"
          size="xs"
          leftSection={<IconTruck size={14} />}
          onClick={() => window.open('/chauffeur', '_blank')}
        >
          App Chauffeur
        </Button>

        <Button
          variant="light"
          color="orange"
          size="xs"
          leftSection={<IconActivity size={14} />}
          onClick={onOpenSimulerMesure}
        >
          Simuler Mesure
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
