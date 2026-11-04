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
import { validateMotDePasse } from '../../utils/validators';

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

  const [nouveauError, setNouveauError] = useState<string | null>(null);
  const [confirmerError, setConfirmerError] = useState<string | null>(null);

  const handleClose = () => {
    setError(null);
    setSuccess(false);
    setAncienMotDePasse('');
    setNouveauMotDePasse('');
    setConfirmerMotDePasse('');
    setNouveauError(null);
    setConfirmerError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!ancienMotDePasse.trim()) {
      setError('Veuillez renseigner votre mot de passe actuel.');
      return;
    }

    const errNouveau = validateMotDePasse(nouveauMotDePasse);
    let errConfirmer = null;
    if (nouveauMotDePasse !== confirmerMotDePasse) {
      errConfirmer = 'La confirmation ne correspond pas au nouveau mot de passe.';
    }

    setNouveauError(errNouveau);
    setConfirmerError(errConfirmer);

    if (errNouveau || errConfirmer) {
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
            description="Minimum 8 caractères (lettres + chiffres)"
            placeholder="Nouveau mot de passe"
            value={nouveauMotDePasse}
            error={nouveauError}
            onChange={(e) => {
              setNouveauMotDePasse(e.currentTarget.value);
              if (nouveauError) setNouveauError(validateMotDePasse(e.currentTarget.value));
            }}
          />

          <PasswordInput
            required
            label="Confirmer le nouveau mot de passe"
            placeholder="Retapez le nouveau mot de passe"
            value={confirmerMotDePasse}
            error={confirmerError}
            onChange={(e) => {
              setConfirmerMotDePasse(e.currentTarget.value);
              if (confirmerError && e.currentTarget.value === nouveauMotDePasse) setConfirmerError(null);
            }}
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
