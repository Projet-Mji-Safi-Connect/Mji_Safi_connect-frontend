import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Stack,
  Group,
  Text,
  Badge,
  RingProgress,
  ThemeIcon,
  Button,
  TextInput,
  Textarea,
  SegmentedControl,
  Alert,
  Divider,
  Loader,
  Card,
  Center,
} from '@mantine/core';
import {
  IconTrash,
  IconShieldCheck,
  IconTruck,
  IconCreditCard,
  IconSend,
  IconAlertCircle,
  IconCheck,
  IconInfoCircle,
} from '@tabler/icons-react';
import {
  validateTelephone,
  validateMontant,
  validateSignalementTexte,
  normalizeTelephone,
} from '../utils/validators';

interface BacData {
  bin_id: string;
  code_plaque: string;
  quartier: string;
  localisation: string;
  nom_menage: string;
  niveau_remplissage: number;
  seuil_alerte: number;
  etat: string;
  statut_securite: string;
  abonnement_valide: boolean;
  solde_abonnement: number;
  passage_estime: string;
  plaque_data_url: string;
}

export const PortailCitoyenPage: React.FC = () => {
  // Extraire le code depuis l'URL /bac/:code
  const pathParts = window.location.pathname.split('/');
  const codePlaque = pathParts[pathParts.length - 1] || 'GOM-001';

  const [bac, setBac] = useState<BacData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Formulaire de signalement
  const [signalementTexte, setSignalementTexte] = useState('');
  const [signalementError, setSignalementError] = useState<string | null>(null);
  const [signalementLoading, setSignalementLoading] = useState(false);
  const [signalementResult, setSignalementResult] = useState<{
    intention: string;
    decision: string;
    reponse: string;
  } | null>(null);

  // Formulaire de paiement Mobile Money
  const [operateur, setOperateur] = useState('M-PESA');
  const [montant, setMontant] = useState('5.0');
  const [montantError, setMontantError] = useState<string | null>(null);
  const [telephonePayeur, setTelephonePayeur] = useState('+24399');
  const [telephoneError, setTelephoneError] = useState<string | null>(null);
  const [paiementLoading, setPaiementLoading] = useState(false);
  const [paiementResult, setPaiementResult] = useState<{
    succes: boolean;
    reference: string;
    message: string;
  } | null>(null);

  const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  useEffect(() => {
    const fetchBac = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiBaseUrl}/public/bacs/${codePlaque}`);
        if (!res.ok) {
          throw new Error('Bac introuvable ou code plaque invalide.');
        }
        const data = await res.json();
        setBac(data);
      } catch (err: any) {
        setError(err.message || 'Impossible de joindre le serveur.');
      } finally {
        setLoading(false);
      }
    };

    fetchBac();
  }, [codePlaque, apiBaseUrl]);

  const handleEnvoyerSignalement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignalementError(null);

    const err = validateSignalementTexte(signalementTexte);
    if (err) {
      setSignalementError(err);
      return;
    }

    try {
      setSignalementLoading(true);
      const res = await fetch(`${apiBaseUrl}/public/bacs/${codePlaque}/signalement`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texte: signalementTexte.trim() }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Erreur lors de la transmission.');
      }
      const data = await res.json();
      setSignalementResult({
        intention: data.intention_detectee,
        decision: data.decision_arbitrage,
        reponse: data.reponse_instantanee,
      });
      setSignalementTexte('');
    } catch (err: any) {
      setSignalementError(err.message);
    } finally {
      setSignalementLoading(false);
    }
  };

  const handlePayerMobileMoney = async (e: React.FormEvent) => {
    e.preventDefault();
    setMontantError(null);
    setTelephoneError(null);

    const errMontant = validateMontant(montant);
    const errTel = validateTelephone(telephonePayeur, true);

    setMontantError(errMontant);
    setTelephoneError(errTel);

    if (errMontant || errTel) {
      return;
    }

    const telNormalise = normalizeTelephone(telephonePayeur);

    try {
      setPaiementLoading(true);
      const res = await fetch(`${apiBaseUrl}/public/bacs/${codePlaque}/paiement`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          montant: parseFloat(montant),
          operateur: operateur,
          telephone: telNormalise,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Erreur de transaction.');
      }
      const data = await res.json();
      setPaiementResult({
        succes: data.succes,
        reference: data.reference_transaction,
        message: data.message,
      });
    } catch (err: any) {
      setTelephoneError(err.message);
    } finally {
      setPaiementLoading(false);
    }
  };

  if (loading) {
    return (
      <Center style={{ minHeight: '100vh', backgroundColor: '#f8fafc' }}>
        <Stack align="center" gap="sm">
          <Loader color="teal" size="lg" />
          <Text size="sm" c="dimmed">
            Interrogation du terminal Mji Safi Connect...
          </Text>
        </Stack>
      </Center>
    );
  }

  if (error || !bac) {
    return (
      <Container size="xs" py="xl">
        <Paper p="lg" radius="md" withBorder shadow="sm">
          <Alert color="red" title="Bac Introuvable" icon={<IconAlertCircle size={18} />}>
            {error || 'Ce code ne correspond à aucun bac répertorié à Goma.'}
          </Alert>
          <Button fullWidth mt="md" variant="light" onClick={() => (window.location.href = '/')}>
            Retour à l'accueil
          </Button>
        </Paper>
      </Container>
    );
  }

  const niveau = bac.niveau_remplissage;
  const isCritique = niveau >= bac.seuil_alerte;
  const colorProgress = isCritique ? 'red' : niveau > 50 ? 'orange' : 'teal';

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f1f5f9', paddingBottom: 40 }}>
      {/* Barre institutionnelle haute */}
      <Paper p="xs" bg="#0f172a" style={{ color: '#ffffff', borderRadius: 0 }}>
        <Container size="xs">
          <Group justify="space-between">
            <Group gap="xs">
              <ThemeIcon color="teal" size="sm" variant="filled">
                <IconTrash size={14} />
              </ThemeIcon>
              <Text fw={800} size="xs" style={{ letterSpacing: 1 }}>
                MJI SAFI CONNECT • GOMA
              </Text>
            </Group>
            <Badge size="xs" color="teal" variant="light">
              Portail Citoyen
            </Badge>
          </Group>
        </Container>
      </Paper>

      <Container size="xs" pt="md">
        <Stack gap="md">
          {/* Carte Fiche Identité du Bac */}
          <Paper p="md" radius="md" withBorder shadow="sm" bg="#ffffff">
            <Group justify="space-between" align="flex-start">
              <div>
                <Group gap="xs" mb={4}>
                  <Text fw={800} size="lg" c="teal.9">
                    {bac.bin_id}
                  </Text>
                  <Badge color="dark" size="sm" variant="filled">
                    {bac.code_plaque}
                  </Badge>
                </Group>
                <Text size="xs" fw={700} c="gray.7">
                  {bac.nom_menage}
                </Text>
                <Text size="xs" c="dimmed">
                  {bac.localisation}
                </Text>
              </div>

              <Badge color="teal" variant="light" leftSection={<IconShieldCheck size={12} />}>
                Service Actif
              </Badge>
            </Group>

            <Divider my="sm" />

            {/* Jauge Télémétrique en direct */}
            <Group justify="space-between" align="center">
              <div>
                <Text size="xs" c="dimmed" fw={600}>
                  Niveau mesuré par capteur IoT :
                </Text>
                <Text size="xl" fw={900} c={colorProgress + '.8'}>
                  {niveau.toFixed(0)} %
                </Text>
                <Text size="xs" c="gray.6">
                  {isCritique
                    ? '⚠️ Seuil d’alerte atteint'
                    : 'Remplissage régulier sous contrôle'}
                </Text>
              </div>

              <RingProgress
                size={84}
                thickness={9}
                roundCaps
                sections={[{ value: niveau, color: colorProgress }]}
                label={
                  <Text ta="center" size="xs" fw={700}>
                    {niveau.toFixed(0)}%
                  </Text>
                }
              />
            </Group>

            {/* Prévision du Prochain Passage */}
            <Card mt="md" radius="sm" p="xs" bg="teal.0" withBorder>
              <Group gap="xs">
                <ThemeIcon color="teal" size="sm" variant="light">
                  <IconTruck size={14} />
                </ThemeIcon>
                <div>
                  <Text size="xs" fw={700} c="teal.9">
                    Prochaine Collecte Estimée :
                  </Text>
                  <Text size="xs" c="teal.8">
                    {bac.passage_estime}
                  </Text>
                </div>
              </Group>
            </Card>
          </Paper>

          {/* Module 1 : Règlement Facture Mobile Money */}
          <Paper p="md" radius="md" withBorder shadow="sm" bg="#ffffff">
            <Group gap="xs" mb="xs">
              <ThemeIcon color="indigo" size="sm" variant="light">
                <IconCreditCard size={14} />
              </ThemeIcon>
              <Text fw={700} size="sm" c="gray.9">
                Paiement Redevance Ménage (Mobile Money)
              </Text>
            </Group>
            <Text size="xs" c="dimmed" mb="sm">
              Réglez votre abonnement mensuel instantanément sans vous déplacer.
            </Text>

            <form onSubmit={handlePayerMobileMoney}>
              <Stack gap="xs">
                <SegmentedControl
                  value={operateur}
                  onChange={setOperateur}
                  size="xs"
                  data={[
                    { label: '📱 M-Pesa', value: 'M-PESA' },
                    { label: '🔴 Airtel Money', value: 'AIRTEL_MONEY' },
                    { label: '🟠 Orange Money', value: 'ORANGE_MONEY' },
                  ]}
                />

                <Group grow gap="xs">
                  <TextInput
                    size="xs"
                    label="Montant (USD)"
                    placeholder="ex: 5.0"
                    value={montant}
                    error={montantError}
                    onChange={(e) => {
                      setMontant(e.currentTarget.value);
                      if (montantError) setMontantError(validateMontant(e.currentTarget.value));
                    }}
                    required
                  />
                  <TextInput
                    size="xs"
                    label="Téléphone Payeur"
                    placeholder="ex: +243997123456"
                    value={telephonePayeur}
                    error={telephoneError}
                    onChange={(e) => {
                      setTelephonePayeur(e.currentTarget.value);
                      if (telephoneError) setTelephoneError(validateTelephone(e.currentTarget.value, true));
                    }}
                    required
                  />
                </Group>

                <Button
                  type="submit"
                  size="xs"
                  color="indigo"
                  loading={paiementLoading}
                  leftSection={<IconCreditCard size={14} />}
                >
                  Payer {montant} $ via {operateur}
                </Button>

                {paiementResult && (
                  <Alert
                    mt="xs"
                    color="teal"
                    variant="light"
                    title="Quittance Numérique Mji Safi"
                    icon={<IconCheck size={16} />}
                  >
                    <Text size="xs">{paiementResult.message}</Text>
                    <Text size="xs" fw={700} mt={4}>
                      Réf : {paiementResult.reference}
                    </Text>
                  </Alert>
                )}
              </Stack>
            </form>
          </Paper>

          {/* Module 2 : Signalement Intelligent avec Arbitrage Sémantique */}
          <Paper p="md" radius="md" withBorder shadow="sm" bg="#ffffff">
            <Group gap="xs" mb="xs">
              <ThemeIcon color="orange" size="sm" variant="light">
                <IconAlertCircle size={14} />
              </ThemeIcon>
              <Text fw={700} size="sm" c="gray.9">
                Signaler un Incident / Réclamation
              </Text>
            </Group>
            <Text size="xs" c="dimmed" mb="sm">
              Le système analyse votre déclaration et la confronte en temps réel aux capteurs.
            </Text>

            {/* Boutons d'aide rapide */}
            <Group gap={6} mb="xs">
              <Badge
                size="xs"
                variant="outline"
                color="gray"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setSignalementTexte('Ma poubelle déborde de déchets.');
                  setSignalementError(null);
                }}
              >
                + Poubelle déborde
              </Badge>
              <Badge
                size="xs"
                variant="outline"
                color="gray"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setSignalementTexte('Une roue du bac est cassée.');
                  setSignalementError(null);
                }}
              >
                + Roue cassée
              </Badge>
              <Badge
                size="xs"
                variant="outline"
                color="gray"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setSignalementTexte('Le capteur semble éteint.');
                  setSignalementError(null);
                }}
              >
                + Capteur éteint
              </Badge>
            </Group>

            <form onSubmit={handleEnvoyerSignalement}>
              <Stack gap="xs">
                <Textarea
                  size="xs"
                  placeholder="Décrivez la situation en français ou en swahili..."
                  value={signalementTexte}
                  error={signalementError}
                  onChange={(e) => {
                    setSignalementTexte(e.currentTarget.value);
                    if (signalementError) setSignalementError(validateSignalementTexte(e.currentTarget.value));
                  }}
                  minRows={2}
                  required
                />

                <Button
                  type="submit"
                  size="xs"
                  color="orange"
                  loading={signalementLoading}
                  leftSection={<IconSend size={14} />}
                >
                  Transmettre à l'Arbitre Mji Safi
                </Button>
              </Stack>
            </form>

            {/* Réponse instantanée de l'arbitre backend (<300ms) */}
            {signalementResult && (
              <Alert
                mt="md"
                color={
                  signalementResult.decision === 'ACCEPTE'
                    ? 'teal'
                    : signalementResult.decision === 'REJETE_INCOHERENCE'
                    ? 'orange'
                    : 'gray'
                }
                variant="light"
                title={
                  signalementResult.decision === 'ACCEPTE'
                    ? '✅ Signalement Validé'
                    : signalementResult.decision === 'REJETE_INCOHERENCE'
                    ? 'ℹ️ Information Vérifiée par Capteur'
                    : '⚠️ Message Non Identifiable'
                }
                icon={
                  signalementResult.decision === 'ACCEPTE' ? (
                    <IconCheck size={16} />
                  ) : (
                    <IconInfoCircle size={16} />
                  )
                }
              >
                <Text size="xs">{signalementResult.reponse}</Text>
              </Alert>
            )}
          </Paper>

          {/* Pied de page civique */}
          <Text ta="center" size="xs" c="dimmed">
            Mji Safi Connect • Système Autonome d'Assainissement Urbain • Ville de Goma
          </Text>
        </Stack>
      </Container>
    </div>
  );
};
