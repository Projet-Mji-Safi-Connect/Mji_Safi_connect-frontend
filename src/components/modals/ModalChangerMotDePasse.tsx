import React, { useState } from 'react';
import {
  Modal,
  PasswordInput,
  Button,
  Stack,
  Group,
  Text,
  Alert,
} from '@mantine/core';
import { IconAlertCircle, IconCheck, IconKey } from '@tabler/icons-react';
import { authApi } from '../../api/client';

interface ModalChangerMotDePasseProps {
  opened: boolean;
  onClose: () => void;
}

export const ModalChangerMotDePasse: React.FC<ModalChangerMotDePasseProps> = ({
  opened,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [ancienMotDePasse, setAncienMotDePasse] = useState('');
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState('');
  const [confirmerMotDePasse, setConfirmerMotDePasse] = useState('');

  const handleClose = () => {
    setError(null);
    setSuccess(false);
    setAncienMotDePasse('');
    setNouveauMotDePasse('');
    setConfirmerMotDePasse('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!ancienMotDePasse || !nouveauMotDePasse) {
      setError('Veuillez renseigner tous les champs.');
      return;
    }

    if (nouveauMotDePasse.length < 8) {
      setError('Le nouveau mot de passe doit comporter au moins 8 caractères.');
      return;
    }

    if (nouveauMotDePasse !== confirmerMotDePasse) {
      setError('La confirmation ne correspond pas au nouveau mot de passe.');
      return;
    }

    setLoading(true);
    try {
      await authApi.changerMotDePasse(ancienMotDePasse, nouveauMotDePasse);
      setSuccess(true);
      setTimeout(() => {
        handleClose();
      }, 1500);
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Erreur lors de la modification du mot de passe.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title={
        <Group gap="xs">
          <IconKey size={18} color="#1c7ed6" />
          <Text fw={700}>Modifier mon mot de passe</Text>
        </Group>
      }
      size="sm"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="sm">
          <Text size="xs" c="dimmed">
            Saisissez votre mot de passe actuel puis définissez un nouveau mot de passe sécurisé.
          </Text>

          {error && (
            <Alert
              icon={<IconAlertCircle size={16} />}
              title="Erreur"
              color="red"
              radius="md"
            >
              {error}
            </Alert>
          )}

          {success && (
            <Alert
              icon={<IconCheck size={16} />}
              title="Succès"
              color="teal"
              radius="md"
            >
              Mot de passe modifié avec succès !
            </Alert>
          )}

          <PasswordInput
            required
            label="Ancien mot de passe"
            placeholder="Votre mot de passe actuel"
            value={ancienMotDePasse}
            onChange={(e) => setAncienMotDePasse(e.currentTarget.value)}
          />

          <PasswordInput
            required
            label="Nouveau mot de passe"
            description="Minimum 8 caractères"
            placeholder="Nouveau mot de passe"
            value={nouveauMotDePasse}
            onChange={(e) => setNouveauMotDePasse(e.currentTarget.value)}
          />

          <PasswordInput
            required
            label="Confirmer le nouveau mot de passe"
            placeholder="Retapez le nouveau mot de passe"
            value={confirmerMotDePasse}
            onChange={(e) => setConfirmerMotDePasse(e.currentTarget.value)}
          />

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={handleClose}>
              Annuler
            </Button>
            <Button type="submit" loading={loading} color="blue">
              Enregistrer
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
};

export default ModalChangerMotDePasse;
