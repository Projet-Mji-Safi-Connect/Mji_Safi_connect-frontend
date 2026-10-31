import React, { useState } from 'react';
import {
  Modal,
  Stack,
  Group,
  Text,
  Badge,
  Button,
  Paper,
  Divider,
  SimpleGrid,
  Select,
  ActionIcon,
  Tooltip,
  Alert,
} from '@mantine/core';
import {
  IconPhone,
  IconMail,
  IconCalendar,
  IconHome,
  IconAlertTriangle,
  IconTruck,
  IconTrash,
  IconClock,
} from '@tabler/icons-react';
import type { Utilisateur } from '../../types';
import { useAppStore } from '../../store/useAppStore';

interface ModalDetailChauffeurProps {
  opened: boolean;
  onClose: () => void;
  chauffeur: Utilisateur | null;
}

export const ModalDetailChauffeur: React.FC<ModalDetailChauffeurProps> = ({
  opened,
  onClose,
  chauffeur,
}) => {
  const { modifierChauffeur, supprimerChauffeur } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!chauffeur) return null;

  const handleChangerStatut = async (nouveauStatut: string | null) => {
    if (!nouveauStatut) return;
    setLoading(true);
    setError(null);
    try {
      await modifierChauffeur(chauffeur.id, { statut_activite: nouveauStatut });
    } catch (err: any) {
      setError(err.message || 'Impossible de mettre à jour le statut.');
    } finally {
      setLoading(false);
    }
  };

  const handleIncrementRetard = async (delta: number) => {
    const retardsActuels = chauffeur.nb_retards || 0;
    const nouveauNombre = Math.max(0, retardsActuels + delta);
    setLoading(true);
    try {
      await modifierChauffeur(chauffeur.id, {
        nb_retards: nouveauNombre,
        statut_activite: nouveauNombre > retardsActuels ? 'en_retard' : (chauffeur.statut_activite || undefined),
      });
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la mise à jour des retards.');
    } finally {
      setLoading(false);
    }
  };

  const handleSupprimer = async () => {
    if (window.confirm(`Confirmez-vous la suppression définitive du compte chauffeur de ${chauffeur.nom} ?`)) {
      setLoading(true);
      try {
        await supprimerChauffeur(chauffeur.id);
        onClose();
      } catch (err: any) {
        setError(err.message || 'Erreur lors de la suppression.');
      } finally {
        setLoading(false);
      }
    }
  };

  const getStatutBadge = (statut?: string | null) => {
    switch (statut) {
      case 'en_service':
      case 'actif':
        return <Badge color="teal" variant="filled">En Service / Actif</Badge>;
      case 'en_retard':
        return <Badge color="orange" variant="filled">En Retard</Badge>;
      case 'en_conge':
        return <Badge color="yellow" variant="filled">En Congé</Badge>;
      case 'suspendu':
        return <Badge color="red" variant="filled">Suspendu</Badge>;
      case 'abandonne':
        return <Badge color="dark" variant="filled">Poste Abandonné</Badge>;
      default:
        return <Badge color="blue" variant="light">Actif</Badge>;
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="sm">
          <IconTruck size={22} color="#1c7ed6" />
          <Text fw={700} size="md">Fiche Employé Conducteur — {chauffeur.nom}</Text>
        </Group>
      }
      size="lg"
    >
      <Stack gap="md">
        {error && (
          <Alert color="red" icon={<IconAlertTriangle size={16} />}>
            {error}
          </Alert>
        )}

        {/* 1. En-tête Statut & Évaluation */}
        <Paper withBorder p="sm" radius="md" bg="#f8fafc">
          <Group justify="space-between" align="center" wrap="wrap">
            <div>
              <Text fw={800} size="lg" c="#0f172a">{chauffeur.nom}</Text>
              <Text size="xs" c="dimmed">Chauffeur Benne Municipal • Mji Safi Connect Goma</Text>
            </div>
            <Group gap="xs">
              {getStatutBadge(chauffeur.statut_activite)}
              <Select
                size="xs"
                style={{ width: 150 }}
                value={chauffeur.statut_activite || 'actif'}
                onChange={handleChangerStatut}
                disabled={loading}
                data={[
                  { value: 'actif', label: '🟢 En Service' },
                  { value: 'en_retard', label: '🟠 En Retard' },
                  { value: 'en_conge', label: '🟡 En Congé' },
                  { value: 'suspendu', label: '🔴 Suspendu' },
                  { value: 'abandonne', label: '⚫ Abandonné' },
                ]}
              />
            </Group>
          </Group>
        </Paper>

        {/* 2. Indicateurs clés de discipline & tournées */}
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
          <Paper withBorder p="xs" ta="center" radius="md">
            <Text size="xs" c="dimmed">Tournées Réalisées</Text>
            <Text fw={800} size="lg" c="blue.8">{chauffeur.total_tournees || 0}</Text>
            <Text size="10px" c="dimmed">Collectes bouclées</Text>
          </Paper>

          <Paper withBorder p="xs" ta="center" radius="md">
            <Text size="xs" c="dimmed">Retards Constatés</Text>
            <Group justify="center" gap="xs">
              <Text fw={800} size="lg" c={chauffeur.nb_retards ? 'orange.8' : 'teal.8'}>
                {chauffeur.nb_retards || 0}
              </Text>
              <Tooltip label="Signaler un retard (+1)">
                <ActionIcon
                  size="xs"
                  color="orange"
                  variant="light"
                  onClick={() => handleIncrementRetard(1)}
                  loading={loading}
                >
                  <IconClock size={12} />
                </ActionIcon>
              </Tooltip>
            </Group>
            <Text size="10px" c="dimmed">Historique de ponctualité</Text>
          </Paper>

          <Paper withBorder p="xs" ta="center" radius="md">
            <Text size="xs" c="dimmed">Permis Conduite</Text>
            <Text fw={700} size="sm" c="dark.7" ff="monospace">
              {chauffeur.numero_permis || 'Non renseigné'}
            </Text>
            <Text size="10px" c="dimmed">Poids Lourd C / CE</Text>
          </Paper>
        </SimpleGrid>

        {/* 3. Coordonnées & Sécurité Camion */}
        <Divider label="Coordonnées & Contact Rapide" labelPosition="left" />

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          <Paper withBorder p="xs" radius="md">
            <Group gap="xs">
              <IconPhone size={18} color="#1c7ed6" />
              <div>
                <Text size="xs" c="dimmed">Numéro Téléphone Chauffeur</Text>
                <Group gap="xs">
                  <Text fw={600} size="sm">{chauffeur.telephone || 'Non renseigné'}</Text>
                  {chauffeur.telephone && (
                    <Button
                      component="a"
                      href={`tel:${chauffeur.telephone}`}
                      size="compact-xs"
                      variant="light"
                      color="teal"
                      leftSection={<IconPhone size={12} />}
                    >
                      Appeler
                    </Button>
                  )}
                </Group>
              </div>
            </Group>
          </Paper>

          <Paper withBorder p="xs" radius="md">
            <Group gap="xs">
              <IconMail size={18} color="#1c7ed6" />
              <div>
                <Text size="xs" c="dimmed">Email Système</Text>
                <Text fw={600} size="sm">{chauffeur.email}</Text>
              </div>
            </Group>
          </Paper>

          <Paper withBorder p="xs" radius="md">
            <Group gap="xs">
              <IconHome size={18} color="#475569" />
              <div>
                <Text size="xs" c="dimmed">Lieu de Résidence à Goma</Text>
                <Text fw={600} size="sm">{chauffeur.adresse_residence || 'Non renseigné'}</Text>
              </div>
            </Group>
          </Paper>

          <Paper withBorder p="xs" radius="md">
            <Group gap="xs">
              <IconAlertTriangle size={18} color="#e03131" />
              <div>
                <Text size="xs" c="dimmed">Contact d'Urgence</Text>
                <Text fw={600} size="sm">{chauffeur.contact_urgence || 'Non renseigné'}</Text>
              </div>
            </Group>
          </Paper>
        </SimpleGrid>

        {/* 4. Notes de service */}
        {chauffeur.notes_administrateur && (
          <Paper withBorder p="xs" radius="md" bg="#fdfdfe">
            <Text size="xs" fw={700} c="dimmed" mb={4}>Notes Administratives & Observations :</Text>
            <Text size="xs">{chauffeur.notes_administrateur}</Text>
          </Paper>
        )}

        {/* 5. Date d'embauche & Actions */}
        <Group justify="space-between" mt="sm">
          <Group gap="xs">
            <IconCalendar size={16} color="#64748b" />
            <Text size="xs" c="dimmed">
              Embauché le : {chauffeur.date_embauche || 'Non précisé'}
            </Text>
          </Group>

          <Group gap="xs">
            <Button
              color="red"
              variant="subtle"
              size="xs"
              leftSection={<IconTrash size={14} />}
              onClick={handleSupprimer}
              loading={loading}
            >
              Supprimer le chauffeur
            </Button>
            <Button variant="default" size="xs" onClick={onClose}>
              Fermer
            </Button>
          </Group>
        </Group>
      </Stack>
    </Modal>
  );
};

export default ModalDetailChauffeur;
