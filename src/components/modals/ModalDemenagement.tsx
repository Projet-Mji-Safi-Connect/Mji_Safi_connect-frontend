import React, { useState } from 'react';
import {
  Modal,
  Stack,
  TextInput,
  Button,
  Group,
  Text,
  Alert,
  ThemeIcon,
  Badge,
} from '@mantine/core';
import {
  IconTruckDelivery,
  IconAlertCircle,
  IconCheck,
  IconMapPin,
  IconPhone,
} from '@tabler/icons-react';
import type { Poubelle } from '../../types';

interface ModalDemenagementProps {
  opened: boolean;
  onClose: () => void;
  poubelle: Poubelle | null;
  onSuccess?: () => void;
}

export const ModalDemenagement: React.FC<ModalDemenagementProps> = ({
  opened,
  onClose,
  poubelle,
  onSuccess,
}) => {
  const [nouvelleAdresse, setNouvelleAdresse] = useState('');
  const [nouveauTelephone, setNouveauTelephone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!poubelle) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const token = localStorage.getItem('access_token');
    const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';

    try {
      const res = await fetch(`${apiBaseUrl}/securite/poubelles/${poubelle.id}/demenagement`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nouvelle_adresse: nouvelleAdresse || poubelle.localisation,
          telephone_referent: nouveauTelephone || poubelle.telephone_referent,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || 'Erreur lors de la déclaration du déménagement.');
      }

      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="xs">
          <ThemeIcon color="blue" variant="light" size="md">
            <IconTruckDelivery size={18} />
          </ThemeIcon>
          <Text fw={700} size="md">
            Déclaration de Mutation / Déménagement de Ménage
          </Text>
        </Group>
      }
      radius="md"
      centered
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          <Alert color="blue" variant="light" icon={<IconAlertCircle size={16} />}>
            <Text size="xs">
              Cette action autorise légitimement le transfert du bac <strong>{poubelle.bin_id}</strong> vers
              une nouvelle parcelle à Goma. Le contrôle antivol (&gt;30m) sera temporairement suspendu
              pour permettre au camion de recalibrer automatiquement la nouvelle ancre lors du prochain
              passage.
            </Text>
          </Alert>

          <div>
            <Text size="xs" fw={700} c="dimmed">
              Bac concerné :
            </Text>
            <Group justify="space-between" mt={4}>
              <Text fw={700} size="sm">
                {poubelle.bin_id} ({poubelle.code_plaque || 'Sans code'})
              </Text>
              <Badge color="gray" size="xs">
                Actuel : {poubelle.localisation?.split(',')[0] || 'Goma'}
              </Badge>
            </Group>
          </div>

          <TextInput
            label="Nouvelle Adresse / Nouveau Quartier"
            placeholder="ex: Quartier Kyeshero, Avenue de la Francophonie"
            value={nouvelleAdresse}
            onChange={(e) => setNouvelleAdresse(e.currentTarget.value)}
            leftSection={<IconMapPin size={16} />}
            required
          />

          <TextInput
            label="Numéro de Téléphone Référent (Abonné)"
            placeholder="ex: +243997654321"
            value={nouveauTelephone}
            onChange={(e) => setNouveauTelephone(e.currentTarget.value)}
            leftSection={<IconPhone size={16} />}
          />

          {error && (
            <Alert color="red" variant="light">
              <Text size="xs">{error}</Text>
            </Alert>
          )}

          <Group justify="flex-end" mt="sm">
            <Button variant="subtle" color="gray" onClick={onClose}>
              Annuler
            </Button>
            <Button
              type="submit"
              color="blue"
              loading={loading}
              leftSection={<IconCheck size={16} />}
            >
              Valider la Mutation
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
};
