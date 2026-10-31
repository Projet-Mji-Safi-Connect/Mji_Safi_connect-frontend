import React, { useState } from 'react';
import {
  Modal,
  Select,
  NumberInput,
  Button,
  Stack,
  Group,
  Slider,
  Text,
  Badge,
  Box,
} from '@mantine/core';
import { useAppStore } from '../../store/useAppStore';

interface ModalSimulationMesureProps {
  opened: boolean;
  onClose: () => void;
}

export const ModalSimulationMesure: React.FC<ModalSimulationMesureProps> = ({
  opened,
  onClose,
}) => {
  const { poubelles, simulerMesure } = useAppStore();
  const [selectedBinId, setSelectedBinId] = useState<string | null>(
    (poubelles || []).length > 0 ? poubelles[0].bin_id : null
  );
  const [niveau, setNiveau] = useState<number>(85);
  const [distance, setDistance] = useState<number | string>(150);
  const [tension, setTension] = useState<number | string>(3.9);
  const [loading, setLoading] = useState(false);

  // Mettre à jour si la liste des poubelles change
  React.useEffect(() => {
    if (!selectedBinId && (poubelles || []).length > 0) {
      setSelectedBinId(poubelles[0].bin_id);
    }
  }, [poubelles, selectedBinId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBinId) return;

    setLoading(true);
    const success = await simulerMesure({
      bin_id: selectedBinId,
      niveau_remplissage: Number(niveau),
      distance_mesuree: Number(distance),
      tension_batterie: Number(tension),
    });
    setLoading(false);

    if (success) {
      onClose();
    }
  };

  const options = (poubelles || []).map((p) => ({
    value: p.bin_id,
    label: `${p.bin_id} (${p.localisation || 'Sans nom'}) — Actuel: ${p.niveau_remplissage.toFixed(0)}%`,
  }));

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={<Text fw={700}>Simulation Télémétrie LoRaWAN (Passerelle)</Text>}
      size="sm"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="sm">
          <Text size="xs" c="dimmed">
            Simule l'envoi d'une trame radio décodée par la passerelle Raspberry Pi vers l'endpoint <code>POST /mesures</code>.
          </Text>

          <Select
            required
            label="Choisir la Poubelle Cible"
            data={options}
            value={selectedBinId}
            onChange={setSelectedBinId}
            searchable
            nothingFoundMessage="Aucune poubelle enregistrée"
          />

          <Box mt="xs">
            <Group justify="space-between" mb={4}>
              <Text size="sm" fw={500}>
                Niveau de Remplissage F (%)
              </Text>
              <Badge color={niveau >= 80 ? 'red' : 'teal'}>
                {niveau}% {niveau >= 80 ? '(Déclenche Alerte)' : '(Normal)'}
              </Badge>
            </Group>
            <Slider
              value={niveau}
              onChange={setNiveau}
              min={0}
              max={100}
              marks={[
                { value: 0, label: '0%' },
                { value: 50, label: '50%' },
                { value: 80, label: '80% (Seuil)' },
                { value: 100, label: '100%' },
              ]}
              color={niveau >= 80 ? 'red' : 'blue'}
            />
          </Box>

          <Group grow mt="sm">
            <NumberInput
              label="Distance ToF (mm)"
              description="Distance surface déchets"
              value={distance}
              onChange={setDistance}
              min={0}
            />
            <NumberInput
              label="Batterie (V)"
              description="Tension nœud Heltec"
              value={tension}
              onChange={setTension}
              step={0.1}
              decimalScale={2}
            />
          </Group>

          <Group justify="flex-end" mt="lg">
            <Button variant="default" onClick={onClose}>
              Annuler
            </Button>
            <Button
              type="submit"
              loading={loading}
              color={niveau >= 80 ? 'red' : 'blue'}
            >
              Émettre la mesure
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
};
