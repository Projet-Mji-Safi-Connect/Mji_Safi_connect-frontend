import React, { useState } from 'react';
import {
  Modal,
  TextInput,
  PasswordInput,
  Button,
  Stack,
  Group,
  Text,
  Alert,
  SimpleGrid,
  Textarea,
  Divider,
} from '@mantine/core';
import { IconAlertCircle, IconUserPlus, IconId, IconPhone, IconShieldLock } from '@tabler/icons-react';
import { useAppStore } from '../../store/useAppStore';

interface ModalAjoutChauffeurProps {
  opened: boolean;
  onClose: () => void;
}

export const ModalAjoutChauffeur: React.FC<ModalAjoutChauffeurProps> = ({
  opened,
  onClose,
}) => {
  const creerChauffeur = useAppStore((state) => state.creerChauffeur);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('+243');
  const [email, setEmail] = useState('');
  const [numeroPermis, setNumeroPermis] = useState('');
  const [dateEmbauche, setDateEmbauche] = useState(new Date().toISOString().split('T')[0]);
  const [adresseResidence, setAdresseResidence] = useState('');
  const [contactUrgence, setContactUrgence] = useState('');
  const [notes, setNotes] = useState('');
  const [motDePasse, setMotDePasse] = useState('');

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!nom.trim()) {
      setError('Veuillez renseigner le nom complet du chauffeur.');
      return;
    }

    if (!telephone.trim() || telephone.trim() === '+243') {
      setError('Le numéro de téléphone est obligatoire (utilisé pour la connexion mobile).');
      return;
    }

    if (!motDePasse || motDePasse.length < 8) {
      setError('Le mot de passe initial doit comporter au moins 8 caractères.');
      return;
    }

    // Si email vide, en générer un automatiquement à partir du nom
    let emailFinal = email.trim();
    if (!emailFinal) {
      const slug = nom.trim().toLowerCase().replace(/[^a-z0-9]/g, '.');
      emailFinal = `${slug}@mjisafi-connect.org`;
    }

    setLoading(true);
    try {
      await creerChauffeur({
        nom: nom.trim(),
        telephone: telephone.trim(),
        email: emailFinal,
        mot_de_passe: motDePasse,
        role: 'chauffeur',
        numero_permis: numeroPermis.trim() || undefined,
        date_embauche: dateEmbauche || undefined,
        adresse_residence: adresseResidence.trim() || undefined,
        contact_urgence: contactUrgence.trim() || undefined,
        notes_administrateur: notes.trim() || undefined,
        statut_activite: 'actif',
      });

      // Réinitialisation du formulaire
      setNom('');
      setTelephone('+243');
      setEmail('');
      setNumeroPermis('');
      setDateEmbauche(new Date().toISOString().split('T')[0]);
      setAdresseResidence('');
      setContactUrgence('');
      setNotes('');
      setMotDePasse('');
      handleClose();
    } catch (err: any) {
      setError(err.message || 'Impossible d\'enregistrer le chauffeur.');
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
          <IconUserPlus size={20} color="#1c7ed6" />
          <Text fw={700}>Créer une Fiche Chauffeur de Collecte</Text>
        </Group>
      }
      size="lg"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="sm">
          <Text size="xs" c="dimmed">
            Enregistrez un nouveau conducteur officiel de benne à ordures. Il pourra se connecter sur l'application mobile directement avec son <b>Numéro de téléphone</b> et son <b>Mot de passe</b>.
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

          <Divider label="1. Identité & Connexion Mobile" labelPosition="left" />

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput
              required
              label="Nom complet de l'employé"
              placeholder="ex: Patrick Kambale"
              value={nom}
              onChange={(e) => setNom(e.currentTarget.value)}
            />

            <TextInput
              required
              label="Numéro de Téléphone (Identifiant Chauffeur)"
              description="Airtel, Vodacom ou Orange RDC"
              placeholder="+243997123456"
              leftSection={<IconPhone size={16} />}
              value={telephone}
              onChange={(e) => setTelephone(e.currentTarget.value)}
            />
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput
              label="Adresse Email (Optionnelle)"
              description="Générée auto si laissée vide"
              placeholder="patrick.kambale@mjisafi-connect.org"
              value={email}
              onChange={(e) => setEmail(e.currentTarget.value)}
            />

            <PasswordInput
              required
              label="Mot de passe initial"
              description="Minimum 8 caractères"
              placeholder="Mot de passe confidentiel"
              leftSection={<IconShieldLock size={16} />}
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.currentTarget.value)}
            />
          </SimpleGrid>

          <Divider label="2. Sécurité, Permis & Informations Employé" labelPosition="left" mt="xs" />

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput
              label="Numéro Permis Poids Lourd"
              placeholder="ex: CD-NK-2024-C902"
              leftSection={<IconId size={16} />}
              value={numeroPermis}
              onChange={(e) => setNumeroPermis(e.currentTarget.value)}
            />

            <TextInput
              type="date"
              label="Date d'embauche"
              value={dateEmbauche}
              onChange={(e) => setDateEmbauche(e.currentTarget.value)}
            />
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput
              label="Quartier & Résidence à Goma"
              placeholder="ex: Mabanga Sud, Av. de la Paix"
              value={adresseResidence}
              onChange={(e) => setAdresseResidence(e.currentTarget.value)}
            />

            <TextInput
              label="Personne de Contact d'Urgence"
              placeholder="ex: Épouse - Sophie : +243990001122"
              value={contactUrgence}
              onChange={(e) => setContactUrgence(e.currentTarget.value)}
            />
          </SimpleGrid>

          <Textarea
            label="Notes de service / Observations"
            placeholder="Camion benne affecté, aptitudes mécaniques, etc."
            minRows={2}
            value={notes}
            onChange={(e) => setNotes(e.currentTarget.value)}
          />

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={handleClose}>
              Annuler
            </Button>
            <Button type="submit" loading={loading} color="blue">
              Créer la fiche Chauffeur
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
};

export default ModalAjoutChauffeur;
