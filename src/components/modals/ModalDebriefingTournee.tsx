import React from 'react';
import {
  Modal,
  Title,
  Text,
  Badge,
  Group,
  Stack,
  Paper,
  Progress,
  Table,
  Alert,
  Divider,
  ThemeIcon,
  Button,
} from '@mantine/core';
import {
  IconCheck,
  IconX,
  IconAlertTriangle,
  IconFileText,
} from '@tabler/icons-react';
import type { Tournee } from '../../types';

interface ModalDebriefingTourneeProps {
  opened: boolean;
  onClose: () => void;
  tournee: Tournee | null;
}

export const ModalDebriefingTournee: React.FC<ModalDebriefingTourneeProps> = ({
  opened,
  onClose,
  tournee,
}) => {
  if (!tournee) return null;

  const totalPoints = (tournee.points || []).length;
  const pointsCollectes = tournee.bacs_collectes != null
    ? tournee.bacs_collectes
    : (tournee.points || []).filter((p) => p.statut === 'visite').length;
  const tauxReussite = totalPoints > 0 ? Math.round((pointsCollectes / totalPoints) * 100) : 0;

  const aIncidents = !!tournee.incidents && tournee.incidents !== 'Aucun incident signalé';
  const estSuspicionVol = aIncidents && (
    tournee.incidents?.toLowerCase().includes('vol') ||
    tournee.incidents?.toLowerCase().includes('disparu') ||
    tournee.incidents?.toLowerCase().includes('déplacé')
  );

  const formaterDateHeure = (isoString?: string | null) => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return isoString;
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="xs">
          <ThemeIcon color={tournee.statut === 'terminee' ? 'teal' : 'blue'} variant="light" size="lg">
            <IconFileText size={20} />
          </ThemeIcon>
          <div>
            <Title order={4}>Rapport de Mission & Débriefing de Collecte</Title>
            <Text size="xs" c="dimmed">
              Tournée #{tournee.id.slice(0, 8)} • {tournee.date}
            </Text>
          </div>
        </Group>
      }
      size="lg"
      radius="md"
    >
      <Stack gap="md">
        {/* En-tête Statut & Chauffeur */}
        <Paper withBorder p="sm" radius="md" bg="gray.0">
          <Group justify="space-between" align="flex-start">
            <div>
              <Text size="xs" c="dimmed">Chauffeur en charge</Text>
              <Text fw={700} size="md" c="blue.9">
                {tournee.chauffeur ? tournee.chauffeur.nom : 'Non assigné'}
              </Text>
              {tournee.chauffeur?.telephone && (
                <Text size="xs" c="dimmed">
                  📞 {tournee.chauffeur.telephone}
                </Text>
              )}
            </div>

            <Group gap="xs">
              <Badge
                size="md"
                color={
                  tournee.statut === 'terminee'
                    ? 'teal'
                    : tournee.statut === 'en_cours'
                    ? 'orange'
                    : 'blue'
                }
              >
                {tournee.statut === 'terminee'
                  ? '✓ MISSION CLÔTURÉE'
                  : tournee.statut === 'en_cours'
                  ? 'EN COURS SUR LE TERRAIN'
                  : 'PLANIFIÉE'}
              </Badge>
            </Group>
          </Group>
        </Paper>

        {/* Alerte Vol ou Incident critique */}
        {estSuspicionVol && (
          <Alert
            color="red"
            variant="filled"
            icon={<IconAlertTriangle size={20} />}
            title="ALERTE CRITIQUE : Suspicion de Vol Signalée par le Chauffeur"
          >
            Le chauffeur a mentionné la disparition ou le vol d'un bac lors de cette tournée.
            Une alerte de sécurité a été automatiquement créée dans le système pour enquête immédiate.
          </Alert>
        )}

        {/* Détails Incidents si présents */}
        {aIncidents && (
          <Alert
            color={estSuspicionVol ? 'red' : 'orange'}
            icon={<IconAlertTriangle size={18} />}
            title="Incidents & Observations du Terrain"
          >
            <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
              {tournee.incidents}
            </Text>
          </Alert>
        )}

        {/* Bilan Chiffré : Horaires & Collecte */}
        <Group grow align="stretch">
          <Paper withBorder p="xs" radius="sm" ta="center">
            <Text size="xs" c="dimmed">Départ Réel</Text>
            <Text fw={700} size="sm" c="blue.8">
              {formaterDateHeure(tournee.heure_debut)}
            </Text>
            <Text size="11px" c="dimmed">{tournee.nom_point_depart || 'Siège Entreprise'}</Text>
          </Paper>

          <Paper withBorder p="xs" radius="sm" ta="center">
            <Text size="xs" c="dimmed">Fin de Collecte</Text>
            <Text fw={700} size="sm" c="blue.8">
              {formaterDateHeure(tournee.heure_fin)}
            </Text>
            <Text size="11px" c="dimmed">
              {tournee.duree_estimee ? `Est. ${tournee.duree_estimee} min` : '—'}
            </Text>
          </Paper>

          <Paper withBorder p="xs" radius="sm" ta="center">
            <Text size="xs" c="dimmed">Distance Parcourue</Text>
            <Text fw={700} size="sm" c="teal.8">
              {tournee.distance_totale != null ? `${tournee.distance_totale.toFixed(1)} km` : '—'}
            </Text>
            <Text size="11px" c="dimmed">Mode: {tournee.mode_calcul || 'routier'}</Text>
          </Paper>
        </Group>

        {/* Progression & Taux de Succès */}
        <Paper withBorder p="sm" radius="md">
          <Group justify="space-between" mb={6}>
            <Text fw={600} size="sm">Bacs Traités : {pointsCollectes} / {totalPoints}</Text>
            <Badge color={tauxReussite === 100 ? 'teal' : tauxReussite >= 75 ? 'blue' : 'orange'}>
              Taux de réussite : {tauxReussite}%
            </Badge>
          </Group>
          <Progress
            value={tauxReussite}
            color={tauxReussite === 100 ? 'teal' : tauxReussite >= 75 ? 'blue' : 'orange'}
            size="md"
            radius="xl"
          />
        </Paper>

        <Divider label="Vérification Individuelle des Points de Collecte" labelPosition="center" />

        {/* Tableau des points */}
        <Paper withBorder radius="sm" style={{ maxHeight: 220, overflowY: 'auto' }}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ width: 40 }}>#</Table.Th>
                <Table.Th>Bac / Plaque</Table.Th>
                <Table.Th>Localisation</Table.Th>
                <Table.Th style={{ textAlign: 'right' }}>Résultat</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {(tournee.points || []).map((pt) => {
                const estVisite = pt.statut === 'visite';
                return (
                  <Table.Tr key={pt.id}>
                    <Table.Td fw={700}>{pt.ordre}</Table.Td>
                    <Table.Td>
                      <Text fw={600} size="xs">
                        {pt.poubelle?.code_plaque || pt.poubelle?.bin_id}
                      </Text>
                      {pt.poubelle?.nom_menage && (
                        <Text size="10px" c="dimmed">
                          {pt.poubelle.nom_menage}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" lineClamp={1}>
                        {pt.poubelle?.localisation || 'Goma'}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ textAlign: 'right' }}>
                      <Badge
                        size="xs"
                        color={estVisite ? 'teal' : pt.statut === 'non_collecte' ? 'red' : 'gray'}
                        leftSection={estVisite ? <IconCheck size={10} /> : <IconX size={10} />}
                      >
                        {estVisite ? 'Vidée' : pt.statut === 'non_collecte' ? 'Ratée' : 'En attente'}
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </Paper>

        <Group justify="flex-end" mt="xs">
          <Button variant="default" onClick={onClose}>
            Fermer le Débriefing
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
};
