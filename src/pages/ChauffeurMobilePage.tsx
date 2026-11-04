import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Stack,
  Group,
  Text,
  Badge,
  Button,
  TextInput,
  Card,
  Alert,
  ActionIcon,
  ThemeIcon,
  Select,
} from '@mantine/core';
import {
  IconQrcode,
  IconMapPin,
  IconAlertTriangle,
  IconCheck,
  IconArrowLeft,
  IconRefresh,
  IconCamera,
} from '@tabler/icons-react';
import { securiteApi, tourneesApi } from '../api/client';
import type { Tournee } from '../types';
import { validateCodePlaque } from '../utils/validators';

export const ChauffeurMobilePage: React.FC = () => {
  const [tournees, setTournees] = useState<Tournee[]>([]);
  const [selectedTourneeId, setSelectedTourneeId] = useState<string | null>(null);
  const [codePlaque, setCodePlaque] = useState('GOM-001');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [loadingScan, setLoadingScan] = useState(false);
  const [gpsCoordonnees, setGpsCoordonnees] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsErreur, setGpsErreur] = useState<string | null>(null);

  const [scanResult, setScanResult] = useState<{
    succes: boolean;
    decision: string;
    distance_metres: number;
    message: string;
    alerte_declenchee: boolean;
    poubelle?: any;
  } | null>(null);

  // Charger les données
  const chargerDonnees = async () => {
    try {
      const tList = await tourneesApi.lister();
      setTournees(Array.isArray(tList) ? tList : []);
      if (Array.isArray(tList) && tList.length > 0 && !selectedTourneeId) {
        setSelectedTourneeId(tList[0].id);
      }
    } catch (err) {
      console.error('Erreur chargement données chauffeur:', err);
    }
  };

  useEffect(() => {
    chargerDonnees();
    // Acquérir le GPS au montage
    obtenirGPS();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const obtenirGPS = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsCoordonnees({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
          setGpsErreur(null);
        },
        (err) => {
          console.warn('GPS indisponible, mode simulation Goma par défaut:', err);
          // Coordonnées par défaut au centre de Goma (Majengo/Katindo)
          setGpsCoordonnees({ lat: -1.6705, lng: 29.2312 });
          setGpsErreur('GPS matériel non accessible. Coordonnées simulées actives.');
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      setGpsCoordonnees({ lat: -1.6705, lng: 29.2312 });
    }
  };

  const handleExecuterScan = async (codeAValider?: string) => {
    const code = (codeAValider || codePlaque).trim().toUpperCase();
    setCodeError(null);

    const err = validateCodePlaque(code, true);
    if (err) {
      setCodeError(err);
      return;
    }

    setLoadingScan(true);
    setScanResult(null);

    // Si on a des coordonnées, ou fallback
    const lat = gpsCoordonnees?.lat ?? -1.6705;
    const lng = gpsCoordonnees?.lng ?? 29.2312;

    try {
      const res = await securiteApi.scanRestitution({
        code_plaque: code,
        latitude: lat,
        longitude: lng,
        tournee_id: selectedTourneeId || undefined,
      });
      setScanResult(res);
      await chargerDonnees();
    } catch (err: any) {
      setScanResult({
        succes: false,
        decision: 'ERREUR',
        distance_metres: 0,
        message: err?.response?.data?.detail || 'Erreur lors de la communication serveur.',
        alerte_declenchee: false,
      });
    } finally {
      setLoadingScan(false);
    }
  };

  const tourneeActive = tournees.find((t) => t.id === selectedTourneeId) || tournees[0];

  return (
    <Container size="xs" py="md" style={{ minHeight: '100vh', backgroundColor: '#f8f9fa' }}>
      <Stack gap="md">
        {/* En-tête Chauffeur */}
        <Paper p="sm" shadow="xs" radius="md" style={{ backgroundColor: '#2b8a3e', color: '#fff' }}>
          <Group justify="space-between">
            <Group gap="xs">
              <ActionIcon variant="transparent" color="white" onClick={() => (window.location.href = '/')}>
                <IconArrowLeft size={20} />
              </ActionIcon>
              <div>
                <Text fw={800} size="md">Terminal Mobile Chauffeur</Text>
                <Text size="xs" c="green.1">Mji Safi Connect — Collecte & Restitution</Text>
              </div>
            </Group>
            <ActionIcon variant="light" color="green" onClick={chargerDonnees}>
              <IconRefresh size={16} />
            </ActionIcon>
          </Group>
        </Paper>

        {/* Info GPS Smartphone */}
        <Card withBorder radius="md" p="xs">
          <Group justify="space-between">
            <Group gap="xs">
              <ThemeIcon color={gpsErreur ? 'yellow' : 'teal'} variant="light" size="sm">
                <IconMapPin size={14} />
              </ThemeIcon>
              <div>
                <Text size="xs" fw={600}>Position GPS Smartphone</Text>
                <Text size="11px" c="dimmed">
                  {gpsCoordonnees ? `${gpsCoordonnees.lat.toFixed(5)}, ${gpsCoordonnees.lng.toFixed(5)}` : 'Recherche GPS...'}
                </Text>
              </div>
            </Group>
            <Button size="compact-xs" variant="subtle" onClick={obtenirGPS}>
              Recalibrer GPS
            </Button>
          </Group>
          {gpsErreur && (
            <Text size="10px" c="yellow.8" mt={4}>
              {gpsErreur}
            </Text>
          )}
        </Card>

        {/* Sélection de la Tournée */}
        {tournees.length > 0 && (
          <Select
            label="Tournée Active en cours"
            placeholder="Sélectionner la tournée"
            value={selectedTourneeId}
            onChange={setSelectedTourneeId}
            data={tournees.map((t) => ({
              value: t.id,
              label: `Tournée du ${t.date} (${(t.points || []).length} bacs - ${t.distance_totale ? t.distance_totale.toFixed(1) + ' km' : ''})`,
            }))}
          />
        )}

        {/* Scanner de Restitution 1-Seconde */}
        <Paper withBorder radius="md" p="md" shadow="xs">
          <Group justify="space-between" mb="xs">
            <Text fw={700} size="sm">Scanner Restitution Bac</Text>
            <Badge color="green" size="xs">Plaque Métallique 80x80</Badge>
          </Group>

          <Text size="xs" c="dimmed" mb="sm">
            Scannez le QR Code gravé au laser ou tapez le code (ex: GOM-001) lors de la remise en place du bac.
          </Text>

          <Group mb="sm" align="flex-start">
            <TextInput
              placeholder="Ex: GOM-001"
              value={codePlaque}
              error={codeError}
              onChange={(e) => {
                setCodePlaque(e.target.value.toUpperCase());
                if (codeError) setCodeError(validateCodePlaque(e.target.value, true));
              }}
              style={{ flex: 1 }}
              leftSection={<IconQrcode size={16} />}
            />
            <Button
              color="teal"
              loading={loadingScan}
              onClick={() => handleExecuterScan()}
              leftSection={<IconCamera size={16} />}
            >
              Valider Scan
            </Button>
          </Group>

          {/* Raccourcis rapides des bacs de la tournée */}
          {tourneeActive && (tourneeActive.points || []).length > 0 && (
            <div>
              <Text size="11px" c="dimmed" mb={4}>
                Bacs de la tournée en attente :
              </Text>
              <Group gap={6}>
                {(tourneeActive.points || []).slice(0, 6).map((pt) => {
                  const code = pt.poubelle?.code_plaque || pt.poubelle?.bin_id;
                  return (
                    <Button
                      key={pt.id}
                      size="compact-xs"
                      variant="outline"
                      color="blue"
                      onClick={() => {
                        setCodePlaque(code);
                        handleExecuterScan(code);
                      }}
                    >
                      #{pt.ordre} {code}
                    </Button>
                  );
                })}
              </Group>
            </div>
          )}

          {/* Résultat du Scan Restitution 3-Zones */}
          {scanResult && (
            <Alert
              mt="md"
              radius="md"
              title={
                scanResult.decision === 'INCHANGE_BRUIT_GPS'
                  ? '✅ Restitution Conforme (< 5m)'
                  : scanResult.decision === 'RECALIBRE_PARCELLE'
                  ? '📍 Parcelle Mise à Jour (5 - 30m)'
                  : scanResult.decision === 'DEMENAGEMENT_EFFECTUE'
                  ? '📦 Déménagement Validé'
                  : scanResult.alerte_declenchee
                  ? '🚨 Alerte Sécurité & Vol (> 30m)'
                  : 'Résultat du Scan'
              }
              color={
                scanResult.decision === 'INCHANGE_BRUIT_GPS'
                  ? 'teal'
                  : scanResult.decision === 'RECALIBRE_PARCELLE'
                  ? 'blue'
                  : scanResult.decision === 'DEMENAGEMENT_EFFECTUE'
                  ? 'grape'
                  : 'red'
              }
              icon={
                scanResult.alerte_declenchee ? (
                  <IconAlertTriangle size={18} />
                ) : (
                  <IconCheck size={18} />
                )
              }
            >
              <Text size="xs" fw={600} mb={4}>
                {scanResult.message}
              </Text>
              <Group justify="space-between" mt={6}>
                <Text size="11px" c="dimmed">
                  Écart mesuré : <b>{scanResult.distance_metres.toFixed(1)} mètres</b>
                </Text>
                {scanResult.poubelle && (
                  <Badge size="xs" variant="outline">
                    Statut: {scanResult.poubelle.statut_securite}
                  </Badge>
                )}
              </Group>
            </Alert>
          )}
        </Paper>

        {/* Liste Ordonnée des Bacs de la Tournée */}
        {tourneeActive && (
          <Paper withBorder radius="md" p="sm">
            <Group justify="space-between" mb="xs">
              <Text fw={700} size="sm">
                Feuille de Route 2-Opt ({(tourneeActive.points || []).length} arrêts)
              </Text>
              <Badge color="blue" size="xs">
                {tourneeActive.distance_totale ? `${tourneeActive.distance_totale.toFixed(1)} km` : ''}
              </Badge>
            </Group>

            <Stack gap="xs">
              {(tourneeActive.points || []).map((pt) => {
                const p = pt.poubelle;
                const estRempli = (p?.niveau_remplissage || 0) >= 70;
                return (
                  <Card key={pt.id} withBorder p="xs" radius="sm">
                    <Group justify="space-between">
                      <Group gap="xs">
                        <Badge circle size="sm" color="dark">
                          {pt.ordre}
                        </Badge>
                        <div>
                          <Text size="xs" fw={700}>
                            {p?.bin_id} ({p?.code_plaque || 'Sans plaque'})
                          </Text>
                          <Text size="11px" c="dimmed">
                            {p?.localisation || 'Goma'}
                          </Text>
                        </div>
                      </Group>
                      <Group gap={6}>
                        <Badge size="xs" color={estRempli ? 'red' : 'teal'}>
                          {p?.niveau_remplissage?.toFixed(0)}%
                        </Badge>
                        <Button
                          size="compact-xs"
                          color="teal"
                          variant="light"
                          onClick={() => {
                            const code = p?.code_plaque || p?.bin_id;
                            setCodePlaque(code);
                            handleExecuterScan(code);
                          }}
                        >
                          Scanner
                        </Button>
                      </Group>
                    </Group>
                  </Card>
                );
              })}
            </Stack>
          </Paper>
        )}
      </Stack>
    </Container>
  );
};
