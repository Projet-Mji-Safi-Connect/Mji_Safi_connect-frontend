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
import {
  validateNom,
  validateTelephone,
  validateEmail,
  validateMotDePasse,
  validatePermis,
  normalizeTelephone,
} from '../../utils/validators';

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

  // Erreurs de validation Regex par champ
  const [errors, setErrors] = useState<{
    nom?: string | null;
    telephone?: string | null;
    email?: string | null;
    motDePasse?: string | null;
    numeroPermis?: string | null;
  }>({});

  const handleClose = () => {
    setError(null);
    setErrors({});
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const errNom = validateNom(nom);
    const errTel = validateTelephone(telephone, true);
    const errMail = email.trim() ? validateEmail(email) : null;
    const errPwd = validateMotDePasse(motDePasse);
    const errPermis = validatePermis(numeroPermis, false);

    const newErrors = {
      nom: errNom,
      telephone: errTel,
      email: errMail,
      motDePasse: errPwd,
      numeroPermis: errPermis,
    };
    setErrors(newErrors);

    if (errNom || errTel || errMail || errPwd || errPermis) {
      setError('Veuillez corriger les erreurs dans le formulaire avant de valider.');
      return;
    }

    // Normaliser le téléphone au format officiel +243...
    const telNormalise = normalizeTelephone(telephone);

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
        telephone: telNormalise,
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
      setErrors({});
      handleClose();
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : err.message || 'Impossible d\'enregistrer le chauffeur.');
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
              error={errors.nom}
              onChange={(e) => {
                setNom(e.currentTarget.value);
                if (errors.nom) setErrors((prev) => ({ ...prev, nom: validateNom(e.currentTarget.value) }));
              }}
            />

            <TextInput
              required
              label="Numéro de Téléphone (Identifiant Chauffeur)"
              description="Airtel, Vodacom ou Orange RDC"
              placeholder="+243997123456"
              leftSection={<IconPhone size={16} />}
              value={telephone}
              error={errors.telephone}
              onChange={(e) => {
                setTelephone(e.currentTarget.value);
                if (errors.telephone) setErrors((prev) => ({ ...prev, telephone: validateTelephone(e.currentTarget.value, true) }));
              }}
            />
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput
              label="Adresse Email (Optionnelle)"
              description="Générée auto si laissée vide"
              placeholder="patrick.kambale@mjisafi-connect.org"
              value={email}
              error={errors.email}
              onChange={(e) => {
                setEmail(e.currentTarget.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: e.currentTarget.value.trim() ? validateEmail(e.currentTarget.value) : null }));
              }}
            />

            <PasswordInput
              required
              label="Mot de passe initial"
              description="Minimum 8 caractères (lettres + chiffres)"
              placeholder="Mot de passe confidentiel"
              leftSection={<IconShieldLock size={16} />}
              value={motDePasse}
              error={errors.motDePasse}
              onChange={(e) => {
                setMotDePasse(e.currentTarget.value);
                if (errors.motDePasse) setErrors((prev) => ({ ...prev, motDePasse: validateMotDePasse(e.currentTarget.value) }));
              }}
            />
          </SimpleGrid>

          <Divider label="2. Sécurité, Permis & Informations Employé" labelPosition="left" mt="xs" />

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput
              label="Numéro Permis Poids Lourd"
              placeholder="ex: CD-NK-2024-C902"
              leftSection={<IconId size={16} />}
              value={numeroPermis}
              error={errors.numeroPermis}
              onChange={(e) => {
                setNumeroPermis(e.currentTarget.value);
                if (errors.numeroPermis) setErrors((prev) => ({ ...prev, numeroPermis: validatePermis(e.currentTarget.value, false) }));
              }}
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
