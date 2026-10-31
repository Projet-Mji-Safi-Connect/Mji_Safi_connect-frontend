import React, { useState, useEffect } from 'react';
import {
  Paper,
  Title,
  Button,
  Text,
  Stack,
  Group,
  List,
  Tabs,
  Badge,
  Select,
  Progress,
  ScrollArea,
  Divider,
  Alert,
  Card,
  Box,
  ActionIcon,
  Tooltip,
  SegmentedControl,
} from '@mantine/core';
import {
  IconTruck,
  IconTrash,
  IconHistory,
  IconUsers,
  IconRoute,
  IconBolt,
  IconInfoCircle,
  IconQrcode,
  IconTruckDelivery,
  IconAlertTriangle,
  IconExternalLink,
  IconCheck,
  IconRefresh,
  IconPhone,
  IconLock,
  IconCurrentLocation,
  IconFileText,
} from '@tabler/icons-react';
import { useAppStore } from '../../store/useAppStore';
import { securiteApi } from '../../api/client';
import type { AlerteSecuriteItem, Poubelle, Tournee, Utilisateur } from '../../types';
import { ModalPlaqueLaser } from '../modals/ModalPlaqueLaser';
import { ModalDemenagement } from '../modals/ModalDemenagement';
import { ModalDetailChauffeur } from '../modals/ModalDetailChauffeur';
import { ModalDebriefingTournee } from '../modals/ModalDebriefingTournee';

export const Sidebar: React.FC = () => {
  const {
    poubelles,
    poubellesACollecter,
    tournees,
    tourneeActive,
    chauffeurs,
    selectedPoubelle,
    setSelectedPoubelle,
    setTourneeActive,
    genererTournee,
    genererTourneesMulti,
    isLoadingTournee,
    actionMessage,
    clearActionMessage,
    filtreEtat,
    setFiltreEtat,
    fetchPoubelles,
    assignerTournee,
    coordonneesEntreprise,
    setCoordonneesEntreprise,
  } = useAppStore();

  const [modeRoutage, setModeRoutage] = useState<'auto' | 'road' | 'haversine'>('auto');
  const [selectedChauffeurId, setSelectedChauffeurId] = useState<string | null>(null);

  // Mode de génération : Individuel vs Multi-chauffeurs partitionné (VRP)
  const [typeGeneration, setTypeGeneration] = useState<'individuelle' | 'multi'>('individuelle');
  // Point de départ réel : Position de l'entreprise (GPS réel) vs Dépôt ULPGL
  const [pointDepartChoix, setPointDepartChoix] = useState<'entreprise' | 'ulpgl'>('entreprise');
  const [positionGpsDetectee, setPositionGpsDetectee] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isDetectingGps, setIsDetectingGps] = useState(false);

  // Modale de débriefing de mission
  const [tourneeDebriefing, setTourneeDebriefing] = useState<Tournee | null>(null);

  // États pour les modales laser et déménagement
  const [poubellePlaque, setPoubellePlaque] = useState<Poubelle | null>(null);
  const [poubelleDemenagement, setPoubelleDemenagement] = useState<Poubelle | null>(null);
  const [chauffeurDetail, setChauffeurDetail] = useState<Utilisateur | null>(null);

  // État du module de sécurité & alertes
  const [alertes, setAlertes] = useState<AlerteSecuriteItem[]>([]);
  const [loadingAlertes, setLoadingAlertes] = useState(false);
  const [actionAlerteId, setActionAlerteId] = useState<string | null>(null);

  const chargerAlertes = async () => {
    setLoadingAlertes(true);
    try {
      const data = await securiteApi.listerAlertes();
      setAlertes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Erreur chargement alertes sécurité:', err);
    } finally {
      setLoadingAlertes(false);
    }
  };

  useEffect(() => {
    chargerAlertes();
  }, []);

  const handleResoudreAlerte = async (alerteId: string) => {
    setActionAlerteId(alerteId);
    try {
      await securiteApi.resoudreAlerte(alerteId, 'Résolu par administrateur depuis le tableau de bord');
      await chargerAlertes();
      await fetchPoubelles();
    } catch (err) {
      console.error('Erreur résolution alerte:', err);
    } finally {
      setActionAlerteId(null);
    }
  };


  const detecterPositionReelle = () => {
    if (!navigator.geolocation) return;
    setIsDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setPositionGpsDetectee(coords);
        setCoordonneesEntreprise({
          ...coords,
          nom: "Siège de l'Entreprise (Votre Position)",
        });
        setIsDetectingGps(false);
      },
      (err) => {
        console.warn('Géolocalisation refusée:', err);
        const fallback = { latitude: -1.6742, longitude: 29.2301 };
        setPositionGpsDetectee(fallback);
        setCoordonneesEntreprise({
          ...fallback,
          nom: 'Siège Entreprise (Goma)',
        });
        setIsDetectingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    detecterPositionReelle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Disparition automatique du message flash de succès après 4 secondes
  useEffect(() => {
    if (actionMessage) {
      const timer = setTimeout(() => {
        clearActionMessage();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [actionMessage, clearActionMessage]);

  const handleGenererTournee = async () => {
    const departLat =
      pointDepartChoix === 'entreprise'
        ? (positionGpsDetectee?.latitude || coordonneesEntreprise?.latitude || -1.6742)
        : -1.6792;
    const departLon =
      pointDepartChoix === 'entreprise'
        ? (positionGpsDetectee?.longitude || coordonneesEntreprise?.longitude || 29.2301)
        : 29.2228;
    const nomDepart =
      pointDepartChoix === 'entreprise'
        ? "Siège de l'Entreprise (Position Réelle)"
        : 'Dépôt Central ULPGL';

    if (typeGeneration === 'multi') {
      const activeIds = (chauffeurs || []).filter((c) => c.actif).map((c) => c.id);
      if (activeIds.length < 2) {
        await genererTournee({
          mode: modeRoutage,
          chauffeur_id: selectedChauffeurId || activeIds[0] || null,
          depart_latitude: departLat,
          depart_longitude: departLon,
          nom_point_depart: nomDepart,
          exclure_bacs_en_cours: true,
        });
      } else {
        await genererTourneesMulti({
          chauffeur_ids: activeIds.slice(0, 2),
          mode: modeRoutage,
          depart_latitude: departLat,
          depart_longitude: departLon,
          nom_point_depart: nomDepart,
        });
      }
    } else {
      await genererTournee({
        mode: modeRoutage,
        chauffeur_id: selectedChauffeurId || undefined,
        depart_latitude: departLat,
        depart_longitude: departLon,
        nom_point_depart: nomDepart,
        exclure_bacs_en_cours: true,
      });
    }
  };

  const chauffeursOptions = (chauffeurs || []).map((c) => ({
    value: c.id,
    label: `${c.nom} (${c.telephone || c.email})`,
  }));

  const displayedPoubelles =
    filtreEtat === 'a_collecter' ? (poubellesACollecter || []) : (poubelles || []);

  return (
    <Paper
      shadow="sm"
      p="sm"
      style={{
        width: 380,
        height: 'calc(100vh - 60px)',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#ffffff',
        borderRight: '1px solid #e9ecef',
      }}
    >
      {/* Message flash d'action */}
      {actionMessage && (
        <Alert
          withCloseButton
          onClose={clearActionMessage}
          color={actionMessage.type === 'success' ? 'teal' : 'red'}
          mb="xs"
          title={actionMessage.type === 'success' ? 'Succès' : 'Information'}
          icon={<IconInfoCircle size={16} />}
        >
          {actionMessage.text}
        </Alert>
      )}

      <Tabs defaultValue="tournee" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Tabs.List grow mb="xs">
          <Tabs.Tab value="tournee" leftSection={<IconTruck size={15} />}>
            Tournée
          </Tabs.Tab>
          <Tabs.Tab
            value="bacs"
            leftSection={<IconTrash size={15} />}
            rightSection={
              (poubellesACollecter || []).length > 0 ? (
                <Badge size="xs" color="red" circle>
                  {(poubellesACollecter || []).length}
                </Badge>
              ) : undefined
            }
          >
            Bacs
          </Tabs.Tab>
          <Tabs.Tab value="historique" leftSection={<IconHistory size={15} />}>
            Historique
          </Tabs.Tab>
          <Tabs.Tab value="equipe" leftSection={<IconUsers size={15} />}>
            Chauffeurs
          </Tabs.Tab>
          <Tabs.Tab
            value="alertes"
            leftSection={<IconAlertTriangle size={15} />}
            rightSection={
              alertes.filter((a) => a.statut === 'ACTIVE').length > 0 ? (
                <Badge size="xs" color="red" circle>
                  {alertes.filter((a) => a.statut === 'ACTIVE').length}
                </Badge>
              ) : undefined
            }
          >
            Alertes
          </Tabs.Tab>
        </Tabs.List>

        {/* ========================================================================= */}
        {/* ONGLET 1 : TOURNÉE & OPTIMISATION                                         */}
        {/* ========================================================================= */}
        <Tabs.Panel value="tournee" style={{ flex: 1, overflowY: 'auto' }}>
          <ScrollArea style={{ height: '100%' }} offsetScrollbars>
            <Stack gap="md" pr="xs">
              <Card withBorder radius="md" p="sm" bg="blue.0">
                <Title order={5} c="blue.9" mb={4}>
                  Génération d'Itinéraire Optimisé
                </Title>
                <Text size="xs" c="dimmed" mb="xs">
                  Résout le problème du voyageur de commerce (TSP / VRP multi-véhicules) sur les poubelles au seuil critique ($F \ge 80\%$).
                </Text>

                <Stack gap="xs">
                  {/* Choix Mode d'Affectation */}
                  <div>
                    <Text size="xs" fw={600} mb={3}>
                      Mode d'Affectation Chauffeurs
                    </Text>
                    <SegmentedControl
                      size="xs"
                      fullWidth
                      value={typeGeneration}
                      onChange={(val: any) => setTypeGeneration(val)}
                      data={[
                        { label: 'Chauffeur Individuel', value: 'individuelle' },
                        { label: 'Multi-Chauffeurs VRP (2 Chauffeurs)', value: 'multi' },
                      ]}
                    />
                  </div>

                  {/* Choix Point de Départ Réel */}
                  <div>
                    <Group justify="space-between" mb={3}>
                      <Text size="xs" fw={600}>
                        Point de Départ du Véhicule
                      </Text>
                      {pointDepartChoix === 'entreprise' && (
                        <ActionIcon
                          size="xs"
                          variant="subtle"
                          color="blue"
                          onClick={detecterPositionReelle}
                          loading={isDetectingGps}
                          title="Actualiser ma position GPS"
                        >
                          <IconCurrentLocation size={14} />
                        </ActionIcon>
                      )}
                    </Group>
                    <SegmentedControl
                      size="xs"
                      fullWidth
                      value={pointDepartChoix}
                      onChange={(val: any) => setPointDepartChoix(val)}
                      data={[
                        { label: '📍 Siège Entreprise (Mon GPS)', value: 'entreprise' },
                        { label: '🏢 Dépôt Central ULPGL', value: 'ulpgl' },
                      ]}
                    />
                    {pointDepartChoix === 'entreprise' && positionGpsDetectee && (
                      <Text size="10px" c="dimmed" mt={2}>
                        GPS détecté : {positionGpsDetectee.latitude.toFixed(4)}, {positionGpsDetectee.longitude.toFixed(4)}
                      </Text>
                    )}
                  </div>

                  <Select
                    size="xs"
                    label="Stratégie de Métrique"
                    value={modeRoutage}
                    onChange={(val: any) => setModeRoutage(val || 'auto')}
                    data={[
                      { value: 'auto', label: 'Automatique (Routier si disponible, repli Haversine)' },
                      { value: 'road', label: 'Routier Réel (Mapbox OSM)' },
                      { value: 'haversine', label: '100% Autonome Local (Haversine 0ms)' },
                    ]}
                  />

                  {typeGeneration === 'individuelle' && (
                    <Select
                      size="xs"
                      label="Affecter à un Chauffeur"
                      placeholder="Sélectionner (optionnel)"
                      data={chauffeursOptions}
                      value={selectedChauffeurId}
                      onChange={setSelectedChauffeurId}
                      clearable
                    />
                  )}

                  {typeGeneration === 'multi' && (
                    <Alert color="indigo" variant="light" p="xs">
                      <Text size="11px">
                        💡 L'algorithme VRP va partitionner l'ensemble des bacs critiques en 2 secteurs complémentaires (Nord/Sud) et créer 2 tournées distinctes sans aucun chevauchement.
                      </Text>
                    </Alert>
                  )}

                  <Button
                    onClick={handleGenererTournee}
                    loading={isLoadingTournee}
                    fullWidth
                    color="blue"
                    size="sm"
                    mt="xs"
                    leftSection={<IconRoute size={16} />}
                  >
                    {typeGeneration === 'multi'
                      ? 'Générer les 2 Tournées Multi-Chauffeurs'
                      : 'Optimiser la Tournée'}
                  </Button>
                </Stack>
              </Card>

              {/* RÉSULTATS DE LA TOURNÉE ACTIVE */}
              {tourneeActive ? (
                <Card withBorder radius="md" p="sm">
                  <Group justify="space-between" mb="xs">
                    <Title order={5}>Tournée en Cours</Title>
                    <Badge
                      variant="filled"
                      color={
                        tourneeActive.mode_calcul === 'routier_mapbox'
                          ? 'teal'
                          : 'blue'
                      }
                      size="xs"
                    >
                      {tourneeActive.mode_calcul === 'routier_mapbox'
                        ? 'Routier Mapbox'
                        : 'Haversine 2-Opt'}
                    </Badge>
                  </Group>

                  <Group grow mb="sm">
                    <Paper withBorder p="xs" ta="center">
                      <Text size="xs" c="dimmed">
                        Distance Totale
                      </Text>
                      <Text fw={700} size="md" c="blue.8">
                        {tourneeActive.distance_totale != null
                          ? `${tourneeActive.distance_totale.toFixed(2)} km`
                          : '—'}
                      </Text>
                    </Paper>

                    <Paper withBorder p="xs" ta="center">
                      <Text size="xs" c="dimmed">
                        Durée Estimée
                      </Text>
                      <Text fw={700} size="md" c="teal.8">
                        {tourneeActive.duree_estimee != null
                          ? `${tourneeActive.duree_estimee} min`
                          : '—'}
                      </Text>
                    </Paper>
                  </Group>

                  <Box mb="xs">
                    <Text size="xs" fw={600} c="dimmed" mb={4}>
                      Chauffeur affecté à la tournée :
                    </Text>
                    {tourneeActive.statut === 'terminee' || tourneeActive.statut === 'en_cours' ? (
                      <Paper withBorder p="xs" bg="gray.1" radius="sm">
                        <Group justify="space-between">
                          <Group gap="xs">
                            <IconLock size={14} color="#868e96" />
                            <Text size="xs" fw={700} c="dark.8">
                              {tourneeActive.chauffeur?.nom || 'Non assigné'}
                            </Text>
                          </Group>
                          <Badge
                            size="xs"
                            color={tourneeActive.statut === 'terminee' ? 'teal' : 'orange'}
                            variant="light"
                          >
                            {tourneeActive.statut === 'terminee' ? 'Mission Clôturée' : 'En Cours Terrain'}
                          </Badge>
                        </Group>
                      </Paper>
                    ) : (
                      <Select
                        size="xs"
                        placeholder="Assigner un chauffeur"
                        data={chauffeursOptions}
                        value={tourneeActive.chauffeur?.id || null}
                        onChange={async (newChauffeurId) => {
                          await assignerTournee(tourneeActive.id, newChauffeurId);
                        }}
                        clearable
                      />
                    )}
                  </Box>

                  <Divider label="Étapes Ordonnées de Passage" labelPosition="center" mb="xs" />

                  <List spacing="xs" size="xs">
                    <List.Item
                      icon={
                        <Badge size="xs" circle color="gray">
                          0
                        </Badge>
                      }
                    >
                      <Text fw={600} span>
                        Dépôt (ULPGL Goma)
                      </Text>{' '}
                      <Text size="11px" c="dimmed" span>
                        — Point de départ
                      </Text>
                    </List.Item>

                    {(tourneeActive.points || []).map((pt) => (
                      <List.Item
                        key={pt.id}
                        icon={
                          <Badge size="xs" circle color="blue">
                            {pt.ordre}
                          </Badge>
                        }
                      >
                        <Group justify="space-between" wrap="nowrap">
                          <Box style={{ cursor: 'pointer' }} onClick={() => pt.poubelle && setSelectedPoubelle(pt.poubelle)}>
                            <Text fw={600} span>
                              {pt.poubelle?.bin_id || 'Bac'}
                            </Text>{' '}
                            <Text size="11px" c="dimmed" span>
                              ({pt.poubelle.localisation || 'Sans adresse'})
                            </Text>
                          </Box>
                          <Badge size="xs" variant="light" color="gray">
                            +{pt.distance_depuis_precedent ?? 0} km
                          </Badge>
                        </Group>
                      </List.Item>
                    ))}

                    <List.Item
                      icon={
                        <Badge size="xs" circle color="gray">
                          {((tourneeActive.points || []).length) + 1}
                        </Badge>
                      }
                    >
                      <Text fw={600} span>
                        Dépôt (ULPGL Goma)
                      </Text>{' '}
                      <Text size="11px" c="dimmed" span>
                        — Fin de tournée (boucle fermée)
                      </Text>
                    </List.Item>
                  </List>
                </Card>
              ) : (
                <Text size="xs" c="dimmed" ta="center" py="xl">
                  Aucune tournée générée pour le moment. Cliquez sur « Optimiser la Tournée » ci-dessus.
                </Text>
              )}
            </Stack>
          </ScrollArea>
        </Tabs.Panel>

        {/* ========================================================================= */}
        {/* ONGLET 2 : POUBELLES & BACS                                               */}
        {/* ========================================================================= */}
        <Tabs.Panel value="bacs" style={{ flex: 1, overflowY: 'auto' }}>
          <Stack gap="xs" pr="xs">
            <Group justify="space-between" mb="xs">
              <Button.Group>
                <Button
                  size="xs"
                  variant={filtreEtat === 'tous' ? 'filled' : 'default'}
                  onClick={() => setFiltreEtat('tous')}
                >
                  Tous ({(poubelles || []).length})
                </Button>
                <Button
                  size="xs"
                  color="red"
                  variant={filtreEtat === 'a_collecter' ? 'filled' : 'default'}
                  onClick={() => setFiltreEtat('a_collecter')}
                >
                  À Collecter ({(poubellesACollecter || []).length})
                </Button>
              </Button.Group>
            </Group>

            <ScrollArea style={{ height: 'calc(100vh - 180px)' }} offsetScrollbars>
              <Stack gap="xs">
                {(displayedPoubelles || []).map((p) => {
                  const isSelected = selectedPoubelle?.id === p.id;
                  const isCritical = p.niveau_remplissage >= p.seuil_alerte;

                  return (
                    <Card
                      key={p.id}
                      withBorder
                      p="xs"
                      radius="sm"
                      style={{
                        cursor: 'pointer',
                        borderColor: isSelected ? '#1c7ed6' : isCritical ? '#fa5252' : undefined,
                        backgroundColor: isSelected ? '#f1f7ff' : undefined,
                      }}
                      onClick={() => setSelectedPoubelle(p)}
                    >
                      <Group justify="space-between" mb={4}>
                        <Group gap="xs">
                          <Text fw={700} size="sm">
                            {p.bin_id}
                          </Text>
                          <Badge
                            size="xs"
                            color={isCritical ? 'red' : p.niveau_remplissage >= 50 ? 'orange' : 'teal'}
                          >
                            {p.niveau_remplissage.toFixed(0)}%
                          </Badge>
                        </Group>

                        {p.noeud?.tension_batterie && (
                          <Group gap={4}>
                            <IconBolt size={12} color="#f59f00" />
                            <Text size="11px" c="dimmed">
                              {p.noeud.tension_batterie.toFixed(1)}V
                            </Text>
                          </Group>
                        )}
                      </Group>

                      <Text size="xs" c="dimmed" lineClamp={1} mb={6}>
                        {p.localisation || 'Localisation non renseignée'}
                      </Text>

                      <Progress
                        value={p.niveau_remplissage}
                        color={isCritical ? 'red' : p.niveau_remplissage >= 50 ? 'orange' : 'blue'}
                        size="xs"
                        radius="xl"
                      />

                      {/* Code Plaque & Statut de Sécurité & Batterie */}
                      <Group justify="space-between" mt={8} mb={4}>
                        <Group gap={4}>
                          {p.code_plaque && (
                            <Badge size="xs" variant="outline" color="gray">
                              {p.code_plaque}
                            </Badge>
                          )}
                          <Badge
                            size="xs"
                            color={
                              p.statut_securite === 'suspicion_vol'
                                ? 'red'
                                : p.statut_securite === 'en_demenagement'
                                ? 'grape'
                                : p.statut_securite === 'maintenance_requise'
                                ? 'orange'
                                : 'teal'
                            }
                            variant="light"
                          >
                            {p.statut_securite === 'suspicion_vol'
                              ? '⚠️ Vol'
                              : p.statut_securite === 'en_demenagement'
                              ? '📦 Déménagement'
                              : p.statut_securite === 'maintenance_requise'
                              ? '🛠️ Panne'
                              : '🛡️ Sécurisé'}
                          </Badge>
                        </Group>

                        {p.batterie_pct != null && (
                          <Badge
                            size="xs"
                            color={p.batterie_pct < 20 ? 'red' : p.batterie_pct < 50 ? 'yellow' : 'teal'}
                            variant="subtle"
                          >
                            🔋 {p.batterie_pct}%
                          </Badge>
                        )}
                      </Group>

                      {/* Actions Rapides Plaque Laser / Déménagement / Portail Citoyen */}
                      <Group gap={6} mt={6} justify="flex-end" onClick={(e) => e.stopPropagation()}>
                        <Tooltip label="Plaque Métallique Laser QR (80x80mm)">
                          <Button
                            size="compact-xs"
                            variant="light"
                            color="blue"
                            leftSection={<IconQrcode size={12} />}
                            onClick={() => setPoubellePlaque(p)}
                          >
                            Plaque
                          </Button>
                        </Tooltip>

                        <Tooltip label="Déclarer un Déménagement de Ménage">
                          <Button
                            size="compact-xs"
                            variant="light"
                            color="grape"
                            leftSection={<IconTruckDelivery size={12} />}
                            onClick={() => setPoubelleDemenagement(p)}
                          >
                            Déménager
                          </Button>
                        </Tooltip>

                        <Tooltip label="Ouvrir le Portail Citoyen Public">
                          <ActionIcon
                            size="xs"
                            variant="subtle"
                            color="gray"
                            onClick={() =>
                              window.open(`/bac/${p.code_plaque || p.bin_id}`, '_blank')
                            }
                          >
                            <IconExternalLink size={12} />
                          </ActionIcon>
                        </Tooltip>
                      </Group>
                    </Card>
                  );
                })}

                {(displayedPoubelles || []).length === 0 && (
                  <Text size="xs" c="dimmed" ta="center" py="xl">
                    Aucun bac ne correspond à ce filtre.
                  </Text>
                )}
              </Stack>
            </ScrollArea>
          </Stack>
        </Tabs.Panel>

        {/* ========================================================================= */}
        {/* ONGLET 3 : HISTORIQUE                                                     */}
        {/* ========================================================================= */}
        <Tabs.Panel value="historique" style={{ flex: 1, overflowY: 'auto' }}>
          <ScrollArea style={{ height: 'calc(100vh - 140px)' }} offsetScrollbars>
            <Stack gap="xs" pr="xs">
              {(tournees || []).map((t) => {
                const isSelected = tourneeActive?.id === t.id;
                const totalPts = (t.points || []).length;
                const collectes = t.bacs_collectes != null ? t.bacs_collectes : (t.points || []).filter(p => p.statut === 'visite').length;
                const aIncidents = !!t.incidents && t.incidents !== 'Aucun incident signalé';
                const estVol = aIncidents && (
                  t.incidents?.toLowerCase().includes('vol') ||
                  t.incidents?.toLowerCase().includes('disparu') ||
                  t.incidents?.toLowerCase().includes('déplacé')
                );

                return (
                  <Card
                    key={t.id}
                    withBorder
                    p="xs"
                    radius="md"
                    style={{
                      cursor: 'pointer',
                      borderColor: isSelected ? '#1c7ed6' : estVol ? '#fa5252' : undefined,
                      backgroundColor: isSelected ? '#f1f7ff' : estVol ? '#fff5f5' : undefined,
                    }}
                    onClick={() => setTourneeActive(t)}
                  >
                    <Group justify="space-between" mb={4}>
                      <Group gap={6}>
                        <Text fw={700} size="xs" c="dark.9">
                          {t.date}
                        </Text>
                        <Badge
                          size="xs"
                          color={t.statut === 'terminee' ? 'teal' : t.statut === 'en_cours' ? 'orange' : 'blue'}
                        >
                          {t.statut.toUpperCase()}
                        </Badge>
                      </Group>

                      {estVol ? (
                        <Badge size="xs" color="red" variant="filled">
                          🚨 Vol Signalé
                        </Badge>
                      ) : aIncidents ? (
                        <Badge size="xs" color="orange" variant="light">
                          ⚠️ Incident
                        </Badge>
                      ) : t.statut === 'terminee' ? (
                        <Badge size="xs" color="teal" variant="light">
                          ✓ Sans incident
                        </Badge>
                      ) : null}
                    </Group>

                    <Group justify="space-between" mb={4}>
                      <Text size="xs" c="dimmed">
                        {collectes}/{totalPts} bacs • {t.distance_totale != null ? `${t.distance_totale.toFixed(1)} km` : '0 km'}
                      </Text>
                      {t.chauffeur ? (
                        <Text size="xs" fw={600} c="blue.7">
                          👤 {t.chauffeur.nom}
                        </Text>
                      ) : (
                        <Text size="xs" c="dimmed">Non assigné</Text>
                      )}
                    </Group>

                    {/* Extrait d'incident si présent */}
                    {aIncidents && (
                      <Paper p={4} px={6} mb={6} radius="xs" bg={estVol ? 'red.1' : 'orange.1'}>
                        <Text size="11px" c={estVol ? 'red.9' : 'orange.9'} lineClamp={1}>
                          {t.incidents}
                        </Text>
                      </Paper>
                    )}

                    <Button
                      size="compact-xs"
                      variant="light"
                      color="blue"
                      fullWidth
                      leftSection={<IconFileText size={12} />}
                      onClick={(e) => {
                        e.stopPropagation();
                        setTourneeDebriefing(t);
                      }}
                    >
                      Consulter le Rapport de Mission
                    </Button>
                  </Card>
                );
              })}

              {(tournees || []).length === 0 && (
                <Text size="xs" c="dimmed" ta="center" py="xl">
                  Aucun historique de tournée disponible.
                </Text>
              )}
            </Stack>
          </ScrollArea>
        </Tabs.Panel>

        {/* ========================================================================= */}
        {/* ONGLET 4 : CHAUFFEURS                                                     */}
        {/* ========================================================================= */}
        <Tabs.Panel value="equipe" style={{ flex: 1, overflowY: 'auto' }}>
          <ScrollArea style={{ height: 'calc(100vh - 140px)' }} offsetScrollbars>
            <Stack gap="xs" pr="xs">
              {(chauffeurs || []).map((c) => {
                let badgeColor = 'teal';
                let badgeLabel = 'En Service';
                if (c.statut_activite === 'en_retard') {
                  badgeColor = 'orange';
                  badgeLabel = 'En Retard';
                } else if (c.statut_activite === 'en_conge') {
                  badgeColor = 'yellow';
                  badgeLabel = 'En Congé';
                } else if (c.statut_activite === 'suspendu') {
                  badgeColor = 'red';
                  badgeLabel = 'Suspendu';
                } else if (c.statut_activite === 'abandonne') {
                  badgeColor = 'dark';
                  badgeLabel = 'Abandonné';
                } else if (!c.actif) {
                  badgeColor = 'gray';
                  badgeLabel = 'Inactif';
                }

                return (
                  <Card
                    key={c.id}
                    withBorder
                    p="xs"
                    radius="md"
                    style={{
                      cursor: 'pointer',
                      transition: 'transform 0.1s ease, border-color 0.15s ease',
                    }}
                    onClick={() => setChauffeurDetail(c)}
                  >
                    <Group justify="space-between" mb={4}>
                      <Group gap="xs">
                        <Box
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            backgroundColor: '#e7f5ff',
                            color: '#1971c2',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        >
                          {c.nom.charAt(0)}
                        </Box>
                        <div>
                          <Text fw={700} size="xs" c="#0f172a">
                            {c.nom}
                          </Text>
                          <Text size="10px" c="dimmed">
                            {c.numero_permis ? `Permis : ${c.numero_permis}` : c.email}
                          </Text>
                        </div>
                      </Group>
                      <Badge size="xs" color={badgeColor} variant="filled">
                        {badgeLabel}
                      </Badge>
                    </Group>

                    <Divider my={4} opacity={0.6} />

                    <Group justify="space-between" wrap="nowrap">
                      <Group gap={4}>
                        <IconPhone size={12} color="#1c7ed6" />
                        <Text size="11px" fw={600} c="blue.8">
                          {c.telephone || 'Sans tél'}
                        </Text>
                      </Group>

                      <Group gap="xs">
                        {(c.nb_retards || 0) > 0 && (
                          <Badge size="xs" variant="light" color="orange">
                            {c.nb_retards} retard{c.nb_retards! > 1 ? 's' : ''}
                          </Badge>
                        )}
                        <Text size="10px" c="dimmed">
                          {c.total_tournees || 0} tournées
                        </Text>
                      </Group>
                    </Group>
                  </Card>
                );
              })}

              {(chauffeurs || []).length === 0 && (
                <Text size="xs" c="dimmed" ta="center" py="xl">
                  Aucun chauffeur enregistré pour le moment. Cliquez sur « Chauffeur » dans l'en-tête pour en créer un.
                </Text>
              )}
            </Stack>
          </ScrollArea>
        </Tabs.Panel>

        {/* ========================================================================= */}
        {/* ONGLET 5 : ALERTES DE SÉCURITÉ & VOL                                     */}
        {/* ========================================================================= */}
        <Tabs.Panel value="alertes" style={{ flex: 1, overflowY: 'auto' }}>
          <Stack gap="xs" pr="xs">
            <Group justify="space-between" mb="xs">
              <Text size="xs" fw={700} c="dimmed">
                Alertes Systèmes ({alertes.length})
              </Text>
              <Button
                size="compact-xs"
                variant="subtle"
                leftSection={<IconRefresh size={12} />}
                onClick={chargerAlertes}
                loading={loadingAlertes}
              >
                Actualiser
              </Button>
            </Group>

            <ScrollArea style={{ height: 'calc(100vh - 180px)' }} offsetScrollbars>
              <Stack gap="xs">
                {alertes.map((a) => {
                  const estActive = a.statut === 'ACTIVE';
                  return (
                    <Card
                      key={a.id}
                      withBorder
                      p="xs"
                      radius="sm"
                      style={{
                        borderColor: estActive ? '#fa5252' : '#ced4da',
                        backgroundColor: estActive ? '#fff5f5' : '#f8f9fa',
                      }}
                    >
                      <Group justify="space-between" mb={4}>
                        <Group gap={6}>
                          <Badge
                            size="xs"
                            color={estActive ? 'red' : 'gray'}
                            variant="filled"
                          >
                            {a.type_alerte}
                          </Badge>
                          {a.poubelle?.code_plaque && (
                            <Badge size="xs" variant="outline" color="dark">
                              {a.poubelle.code_plaque}
                            </Badge>
                          )}
                        </Group>

                        <Badge size="xs" color={estActive ? 'red' : 'teal'}>
                          {a.statut}
                        </Badge>
                      </Group>

                      {a.poubelle && (
                        <Text size="xs" fw={600} c="dark.7">
                          Bac {a.poubelle.bin_id} ({a.poubelle.localisation || 'Goma'})
                        </Text>
                      )}

                      {a.distance_ecart_metres != null && (
                        <Text size="xs" c="red.8" fw={600}>
                          Écart spatial : {a.distance_ecart_metres.toFixed(1)} mètres
                        </Text>
                      )}

                      {a.details && (
                        <Text size="11px" c="dimmed" mt={2} mb={6}>
                          {a.details}
                        </Text>
                      )}

                      <Group justify="space-between" align="center" mt={4}>
                        <Text size="10px" c="dimmed">
                          {new Date(a.date_alerte).toLocaleString()}
                        </Text>

                        {estActive && (
                          <Button
                            size="compact-xs"
                            color="teal"
                            variant="light"
                            leftSection={<IconCheck size={12} />}
                            loading={actionAlerteId === a.id}
                            onClick={() => handleResoudreAlerte(a.id)}
                          >
                            Acquitter
                          </Button>
                        )}
                      </Group>
                    </Card>
                  );
                })}

                {alertes.length === 0 && (
                  <Text size="xs" c="dimmed" ta="center" py="xl">
                    Aucune alerte de sécurité. Tous les bacs sont sécurisés.
                  </Text>
                )}
              </Stack>
            </ScrollArea>
          </Stack>
        </Tabs.Panel>
      </Tabs>

      {/* Modale Plaque Laser Vectorielle HD 80x80mm */}
      <ModalPlaqueLaser
        opened={!!poubellePlaque}
        onClose={() => setPoubellePlaque(null)}
        poubelle={poubellePlaque}
      />

      {/* Modale Déménagement de Ménage */}
      <ModalDemenagement
        opened={!!poubelleDemenagement}
        onClose={() => setPoubelleDemenagement(null)}
        poubelle={poubelleDemenagement}
        onSuccess={() => {
          fetchPoubelles();
          chargerAlertes();
        }}
      />

      {/* Modale Fiche Employé Conducteur */}
      <ModalDetailChauffeur
        opened={!!chauffeurDetail}
        onClose={() => setChauffeurDetail(null)}
        chauffeur={chauffeurDetail}
      />

      {/* Modale Débriefing de Mission & Rapport Chauffeur */}
      <ModalDebriefingTournee
        opened={!!tourneeDebriefing}
        onClose={() => setTourneeDebriefing(null)}
        tournee={tourneeDebriefing}
      />
    </Paper>
  );
};

