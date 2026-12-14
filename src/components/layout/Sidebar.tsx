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
  SegmentedControl,
  MultiSelect,
  Avatar,
  Collapse,
  Tooltip,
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
  IconBuildingWarehouse,
  IconFileText,
  IconEye,
  IconChevronDown,
  IconChevronUp,
  IconUserX,
  IconX,
} from '@tabler/icons-react';
import { useAppStore } from '../../store/useAppStore';
import { securiteApi } from '../../api/client';
import type { AlerteSecuriteItem, Poubelle, Tournee, Utilisateur } from '../../types';
import { ModalPlaqueLaser } from '../modals/ModalPlaqueLaser';
import { ModalDemenagement } from '../modals/ModalDemenagement';
import { ModalDetailChauffeur } from '../modals/ModalDetailChauffeur';
import { ModalDebriefingTournee } from '../modals/ModalDebriefingTournee';
import { getPaletteChauffeur } from '../../utils/colors';

interface SidebarProps {
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onClose }) => {
  const {
    poubelles,
    poubellesACollecter,
    tournees,
    tourneeActive,
    tourneesMultiActives,
    vueTourneeSelectionnee,
    setVueTourneeSelectionnee,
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
    sidebarTab,
    setSidebarTab,
    fetchPoubelles,
    assignerTournee,
    desaffecterTournee,
    desaffecterFlotte,
    desaffecterChauffeurTotal,
    reinitialiserTournees,
  } = useAppStore();

  const [modeRoutage, setModeRoutage] = useState<'auto' | 'road' | 'haversine'>('auto');
  const [selectedChauffeurId, setSelectedChauffeurId] = useState<string | null>(null);

  // Mode de génération : Individuel vs Multi-chauffeurs partitionné (VRP)
  const [typeGeneration, setTypeGeneration] = useState<'individuelle' | 'multi'>('individuelle');
  // Chauffeurs sélectionnés pour la flotte multi-camions
  const [selectedMultiChauffeurIds, setSelectedMultiChauffeurIds] = useState<string[]>([]);
  // Étapes dépliées par tournée dans le mode multi
  const [expandedTourneeId, setExpandedTourneeId] = useState<string | null>(null);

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

  // Chauffeurs actifs disponibles
  const chauffeursActifs = (chauffeurs || []).filter((c) => c.actif);

  // Initialisation des chauffeurs sélectionnés par défaut pour le multi
  useEffect(() => {
    if (selectedMultiChauffeurIds.length === 0 && chauffeursActifs.length >= 2) {
      setSelectedMultiChauffeurIds(chauffeursActifs.slice(0, 2).map((c) => c.id));
    }
  }, [chauffeursActifs]);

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

  // Disparition automatique des messages d'action après exactement 7 secondes
  useEffect(() => {
    if (actionMessage && actionMessage.type === 'success') {
      const timer = setTimeout(() => {
        clearActionMessage();
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [actionMessage, clearActionMessage]);

  const handleResoudreAlerte = async (alerteId: string) => {
    setActionAlerteId(alerteId);
    try {
      await securiteApi.resoudreAlerte(alerteId);
      await chargerAlertes();
      await fetchPoubelles();
    } catch (err) {
      console.error('Erreur acquittement alerte:', err);
    } finally {
      setActionAlerteId(null);
    }
  };

  const handleGenererTournee = async () => {
    // Point de départ et siège officiel de la flotte : Campus Salomon (ULPGL) - 061, Goma
    const departLat = -1.65854;
    const departLon = 29.18286;
    const nomDepart = 'Campus Salomon (ULPGL) — Faculté des Sciences et Technologies Appliquées (061, Goma)';

    if (typeGeneration === 'multi') {
      const activeIds = chauffeursActifs.map((c) => c.id);
      const idsToUse = selectedMultiChauffeurIds.length >= 2 ? selectedMultiChauffeurIds : activeIds.slice(0, 2);

      if (idsToUse.length < 2) {
        alert("Veuillez sélectionner au moins 2 chauffeurs pour le mode multi-véhicules VRP.");
        return;
      }

      await genererTourneesMulti({
        chauffeur_ids: idsToUse,
        mode: modeRoutage,
        depart_latitude: departLat,
        depart_longitude: departLon,
        nom_point_depart: nomDepart,
      });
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

  const nbBacsCritiques = (poubellesACollecter || []).length;

  return (
    <Paper
      shadow="xl"
      p="sm"
      style={{
        width: 392,
        height: 'calc(100vh - 84px)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderRadius: 16,
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.18), 0 0 0 1px rgba(0, 0, 0, 0.05)',
      }}
    >
      {/* Message flash d'action avec auto-disparition à 7 secondes */}
      {actionMessage && (
        <Box mb="xs" style={{ position: 'relative', overflow: 'hidden', borderRadius: 8 }}>
          <Alert
            withCloseButton
            onClose={clearActionMessage}
            color={actionMessage.type === 'success' ? 'teal' : 'red'}
            title={actionMessage.type === 'success' ? 'Succès' : 'Information'}
            icon={<IconInfoCircle size={16} />}
            styles={{
              root: {
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                border: actionMessage.type === 'success' ? '1px solid #63e6be' : '1px solid #ffa8a8',
              },
            }}
          >
            <Text size="xs" fw={500}>
              {actionMessage.text}
            </Text>
          </Alert>
          {actionMessage.type === 'success' && (
            <Box
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                height: 3,
                backgroundColor: '#20c997',
                width: '100%',
                animation: 'shrinkProgress 7s linear forwards',
              }}
            />
          )}
        </Box>
      )}

      <Tabs value={sidebarTab} onChange={(val) => setSidebarTab((val as any) || 'tournee')} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <Group justify="space-between" mb="xs" wrap="nowrap" align="center">
          <Tabs.List grow style={{ flex: 1, minWidth: 0 }}>
            <Tabs.Tab value="tournee" leftSection={<IconTruck size={15} />}>
              Tournée
            </Tabs.Tab>
            <Tabs.Tab
              value="bacs"
              leftSection={<IconTrash size={15} />}
              rightSection={
                nbBacsCritiques > 0 ? (
                  <Badge size="xs" color="red" circle>
                    {nbBacsCritiques}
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
          {onClose && (
            <Tooltip label="Masquer le panneau latéral (Carte plein écran)" withArrow>
              <ActionIcon variant="subtle" color="gray" size="sm" onClick={onClose} ml={2}>
                <IconX size={16} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>

        {/* ========================================================================= */}
        {/* ONGLET 1 : TOURNÉE & OPTIMISATION MULTI-CHAUFFEURS (VRP)                  */}
        {/* ========================================================================= */}
        <Tabs.Panel value="tournee" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <ScrollArea style={{ flex: 1 }} type="auto" offsetScrollbars scrollbarSize={8}>
            <Stack gap="md" pr="xs">
              <Card withBorder radius="md" p="sm" bg="blue.0">
                <Title order={5} c="blue.9" mb={4}>
                  Génération d'Itinéraire Optimisé
                </Title>
                <Text size="xs" c="dimmed" mb="xs">
                  Résout le TSP / VRP multi-véhicules sur les bacs au seuil critique (Remplissage ≥ 80%).
                </Text>

                <Stack gap="xs">
                  {/* Choix Mode d'Affectation */}
                  <div>
                    <Text size="xs" fw={600} mb={3}>
                      Mode d'Affectation Véhicules
                    </Text>
                    <SegmentedControl
                      size="xs"
                      fullWidth
                      value={typeGeneration}
                      onChange={(val: any) => setTypeGeneration(val)}
                      data={[
                        { label: '🚛 Camion Unique (TSP)', value: 'individuelle' },
                        { label: '🚛🚛 Flotte Multi-Camions (VRP)', value: 'multi' },
                      ]}
                    />
                  </div>

                  {/* Configuration Multi-Chauffeurs */}
                  {typeGeneration === 'multi' && (
                    <Box p="xs" style={{ backgroundColor: '#ffffff', borderRadius: 8, border: '1px solid #bfdbfe' }}>
                      <Group justify="space-between" mb={4}>
                        <Text size="xs" fw={700} c="blue.9">
                          Chauffeurs mobilisés ({selectedMultiChauffeurIds.length}) :
                        </Text>
                        <Group gap={4}>
                          <Button
                            size="compact-xs"
                            variant={selectedMultiChauffeurIds.length === 2 ? 'filled' : 'subtle'}
                            color="blue"
                            onClick={() => {
                              const active = chauffeursActifs.map((c) => c.id);
                              setSelectedMultiChauffeurIds(active.slice(0, 2));
                            }}
                          >
                            2 Camions
                          </Button>
                          <Button
                            size="compact-xs"
                            variant={selectedMultiChauffeurIds.length === 3 ? 'filled' : 'subtle'}
                            color="blue"
                            onClick={() => {
                              const active = chauffeursActifs.map((c) => c.id);
                              setSelectedMultiChauffeurIds(active.slice(0, 3));
                            }}
                          >
                            3 Camions
                          </Button>
                          <Button
                            size="compact-xs"
                            variant={selectedMultiChauffeurIds.length === chauffeursActifs.length ? 'filled' : 'subtle'}
                            color="blue"
                            onClick={() => {
                              setSelectedMultiChauffeurIds(chauffeursActifs.map((c) => c.id));
                            }}
                          >
                            Tous ({chauffeursActifs.length})
                          </Button>
                        </Group>
                      </Group>

                      <MultiSelect
                        size="xs"
                        placeholder="Sélectionner 2, 3 ou plus de chauffeurs..."
                        data={chauffeursActifs.map((c) => ({
                          value: c.id,
                          label: `${c.nom} (${c.telephone || 'Chauffeur'})`,
                        }))}
                        value={selectedMultiChauffeurIds}
                        onChange={setSelectedMultiChauffeurIds}
                        searchable
                        clearable
                      />

                      <Alert color="indigo" variant="light" p="xs" mt="xs">
                        <Text size="11px">
                          💡 <b>Algorithme VRP (Balayage Polaire & 2-Opt)</b> : Les <b>{nbBacsCritiques} bacs critiques</b> seront découpés en <b>{selectedMultiChauffeurIds.length || 2} secteurs équilibrés</b> d'environ {Math.ceil(nbBacsCritiques / (selectedMultiChauffeurIds.length || 2))} bacs par camion sans aucun chevauchement.
                        </Text>
                      </Alert>
                    </Box>
                  )}

                  {/* Point de Départ & Base Flotte Unique */}
                  <Box
                    p="xs"
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: 8,
                      border: '1px solid #bfdbfe',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                    }}
                  >
                    <Group justify="space-between" mb={4}>
                      <Text size="xs" fw={700} c="blue.9">
                        Point de Départ & Siège de l'Entreprise
                      </Text>
                      <Badge size="xs" color="teal" variant="light">
                        Base Flotte
                      </Badge>
                    </Group>
                    <Group gap="xs" wrap="nowrap">
                      <Box
                        style={{
                          backgroundColor: '#e7f5ff',
                          borderRadius: 6,
                          padding: '6px 8px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#1864ab',
                        }}
                      >
                        <IconBuildingWarehouse size={18} />
                      </Box>
                      <Box style={{ flex: 1, minWidth: 0 }}>
                        <Text size="xs" fw={700} c="dark.8" lineClamp={1}>
                          ULPGL — Campus Salomon (061, Goma)
                        </Text>
                        <Text size="11px" c="dimmed" lineClamp={1}>
                          Faculté des Sciences et Technologies Appliquées
                        </Text>
                        <Text size="10px" c="teal.8" fw={500}>
                          Départ de toute la flotte (-1.6585, 29.1829)
                        </Text>
                      </Box>
                    </Group>
                  </Box>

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
                      ? `Générer les ${selectedMultiChauffeurIds.length} Tournées Multi-Chauffeurs VRP`
                      : 'Optimiser la Tournée (1 Camion)'}
                  </Button>

                  {(tourneeActive || tourneesMultiActives.length > 0 || tournees.length > 0) && (
                    <Button
                      onClick={async () => {
                        await reinitialiserTournees();
                      }}
                      loading={isLoadingTournee}
                      fullWidth
                      color="red"
                      variant="light"
                      size="xs"
                      leftSection={<IconRefresh size={14} />}
                    >
                      Réinitialiser les tournées (Nettoyage TSP / VRP)
                    </Button>
                  )}
                </Stack>
              </Card>

              {/* ================================================================= */}
              {/* TABLEAU DE BORD DE LA FLOTTE MULTI-CHAUFFEURS OU TOURNÉE ACTIVE   */}
              {/* ================================================================= */}
              {tourneesMultiActives && tourneesMultiActives.length > 1 ? (
                <Card withBorder radius="md" p="sm" bg="gray.0">
                  <Group justify="space-between" mb="xs">
                    <div>
                      <Title order={5}>Flotte VRP en Mission</Title>
                      <Text size="xs" c="dimmed">
                        {tourneesMultiActives.length} camions mobilisés
                      </Text>
                    </div>
                    <Group gap={6}>
                      <Button
                        size="compact-xs"
                        color="red"
                        variant="light"
                        leftSection={<IconUserX size={12} />}
                        onClick={async () => {
                          if (
                            window.confirm(
                              `Désaffecter tous les chauffeurs de la flotte (${tourneesMultiActives.length} tournées) ? Les tournées resteront prêtes à être réaffectées.`
                            )
                          ) {
                            await desaffecterFlotte();
                          }
                        }}
                      >
                        Désaffecter la Flotte
                      </Button>
                      <Badge color="indigo" size="sm">
                        VRP Multi-Véhicules
                      </Badge>
                    </Group>
                  </Group>

                  {/* Sélecteur de vue cartographique */}
                  <Box mb="xs">
                    <Text size="xs" fw={700} c="dimmed" mb={4}>
                      Affichage sur la Carte Mapbox :
                    </Text>
                    <Group gap={6}>
                      <Button
                        size="compact-xs"
                        variant={vueTourneeSelectionnee === 'toutes' ? 'filled' : 'outline'}
                        color="dark"
                        onClick={() => setVueTourneeSelectionnee('toutes')}
                      >
                        🌐 Toute la Flotte
                      </Button>
                      {tourneesMultiActives.map((t, idx) => {
                        const palette = getPaletteChauffeur(idx);
                        const estActif = vueTourneeSelectionnee === t.id;
                        return (
                          <Button
                            key={t.id}
                            size="compact-xs"
                            variant={estActif ? 'filled' : 'light'}
                            style={{
                              backgroundColor: estActif ? palette.color : palette.badgeBg,
                              color: estActif ? '#fff' : palette.badgeText,
                              borderColor: palette.color,
                            }}
                            onClick={() => {
                              setVueTourneeSelectionnee(t.id);
                              setTourneeActive(t);
                            }}
                          >
                            C{idx + 1} ({t.chauffeur?.nom?.split(' ')[0] || `Secteur ${idx + 1}`})
                          </Button>
                        );
                      })}
                    </Group>
                  </Box>

                  {/* Récapitulatif collectif */}
                  <Group grow mb="sm">
                    <Paper withBorder p="xs" ta="center" bg="white">
                      <Text size="11px" c="dimmed">Bacs Collectés</Text>
                      <Text fw={700} size="md" c="blue.8">
                        {tourneesMultiActives.reduce((acc, t) => acc + (t.points?.length || 0), 0)} bacs
                      </Text>
                    </Paper>
                    <Paper withBorder p="xs" ta="center" bg="white">
                      <Text size="11px" c="dimmed">Distance Flotte</Text>
                      <Text fw={700} size="md" c="teal.8">
                        {tourneesMultiActives.reduce((acc, t) => acc + (t.distance_totale || 0), 0).toFixed(1)} km
                      </Text>
                    </Paper>
                    <Paper withBorder p="xs" ta="center" bg="white">
                      <Text size="11px" c="dimmed">Durée Cumulée</Text>
                      <Text fw={700} size="md" c="indigo.8">
                        {tourneesMultiActives.reduce((acc, t) => acc + (t.duree_estimee || 0), 0)} min
                      </Text>
                    </Paper>
                  </Group>

                  {/* Cartes par secteur / Chauffeur */}
                  <Stack gap="xs">
                    {tourneesMultiActives.map((t, idx) => {
                      const palette = getPaletteChauffeur(idx);
                      const isExpanded = expandedTourneeId === t.id;
                      const isSelected = vueTourneeSelectionnee === t.id;

                      return (
                        <Card
                          key={t.id}
                          withBorder
                          p="xs"
                          radius="md"
                          bg="white"
                          style={{
                            borderLeft: `5px solid ${palette.color}`,
                            boxShadow: isSelected ? '0 0 0 2px ' + palette.color : undefined,
                          }}
                        >
                          <Group justify="space-between" mb={4}>
                            <Group gap={6}>
                              <Badge style={{ backgroundColor: palette.color, color: '#fff' }} size="sm">
                                Secteur {idx + 1}
                              </Badge>
                              <Badge
                                size="xs"
                                color={t.chauffeur ? 'teal' : 'orange'}
                                variant="light"
                              >
                                {t.chauffeur ? t.chauffeur.nom : 'En attente d’affectation'}
                              </Badge>
                            </Group>
                            <Badge size="xs" variant="outline" color="gray">
                              {t.points?.length || 0} bacs
                            </Badge>
                          </Group>

                          {/* Contrôle d'affectation / désaffectation du secteur */}
                          <Box mb={6} p={4} bg="gray.0" style={{ borderRadius: 6 }}>
                            {t.statut === 'terminee' ? (
                              <Text size="11px" c="dimmed">
                                🔒 Mission Clôturée
                              </Text>
                            ) : (
                              <Stack gap={4}>
                                <Group gap={6} align="center">
                                  <Box style={{ flex: 1 }}>
                                    <Select
                                      size="xs"
                                      placeholder="Affecter un chauffeur pour tracer..."
                                      data={chauffeursOptions}
                                      value={t.chauffeur?.id || null}
                                      onChange={async (newId) => {
                                        if (newId) {
                                          await assignerTournee(t.id, newId);
                                        } else {
                                          await desaffecterTournee(t.id);
                                        }
                                      }}
                                      clearable
                                    />
                                  </Box>
                                  {t.chauffeur && (
                                    <ActionIcon
                                      color="red"
                                      variant="light"
                                      size="sm"
                                      title="Désaffecter ce chauffeur (désactive le tracé)"
                                      onClick={async () => {
                                        await desaffecterTournee(t.id);
                                      }}
                                    >
                                      <IconUserX size={14} />
                                    </ActionIcon>
                                  )}
                                </Group>
                                {!t.chauffeur && (
                                  <Text size="10px" c="orange.7" fw={600}>
                                    Tracé désactivé — Sélectionnez un chauffeur pour activer sur la carte
                                  </Text>
                                )}
                              </Stack>
                            )}
                          </Box>

                          <Group justify="space-between" mb={6}>
                            <Text size="11px" c="dimmed">
                              📏 {(t.distance_totale || 0).toFixed(1)} km — ⏱️ {t.duree_estimee || 0} min
                            </Text>
                            <Group gap={4}>
                              <Button
                                size="compact-xs"
                                variant={isSelected ? 'filled' : 'subtle'}
                                color="blue"
                                leftSection={<IconEye size={12} />}
                                onClick={() => {
                                  setVueTourneeSelectionnee(t.id);
                                  setTourneeActive(t);
                                }}
                              >
                                Isoler
                              </Button>
                              <ActionIcon
                                size="xs"
                                variant="subtle"
                                onClick={() => setExpandedTourneeId(isExpanded ? null : t.id)}
                              >
                                {isExpanded ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
                              </ActionIcon>
                            </Group>
                          </Group>

                          {/* Liste déroulante des arrêts ordonnés */}
                          <Collapse in={isExpanded || isSelected}>
                            <Box pt={6} style={{ borderTop: '1px dashed #e9ecef' }}>
                              <Text size="11px" fw={700} c="dimmed" mb={4}>
                                Ordre de passage 2-Opt :
                              </Text>
                              <List spacing={3} size="xs">
                                {(t.points || []).map((pt) => (
                                  <List.Item
                                    key={pt.id}
                                    icon={
                                      <Badge
                                        size="xs"
                                        circle
                                        style={{ backgroundColor: palette.color, color: '#fff' }}
                                      >
                                        {pt.ordre}
                                      </Badge>
                                    }
                                  >
                                    <Group justify="space-between" wrap="nowrap">
                                      <Box
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => pt.poubelle && setSelectedPoubelle(pt.poubelle)}
                                      >
                                        <Text fw={600} span size="xs">
                                          {pt.poubelle?.bin_id}
                                        </Text>{' '}
                                        <Text size="10px" c="dimmed" span>
                                          ({pt.poubelle?.localisation || 'Goma'})
                                        </Text>
                                      </Box>
                                      <Badge size="10px" variant="light" color={pt.poubelle?.niveau_remplissage >= 80 ? 'red' : 'teal'}>
                                        {pt.poubelle?.niveau_remplissage?.toFixed(0)}%
                                      </Badge>
                                    </Group>
                                  </List.Item>
                                ))}
                              </List>
                            </Box>
                          </Collapse>
                        </Card>
                      );
                    })}
                  </Stack>
                </Card>
              ) : tourneeActive ? (
                /* Cas Tournée Individuelle */
                <Card withBorder radius="md" p="sm">
                  <Group justify="space-between" mb="xs">
                    <Title order={5}>Tournée en Cours</Title>
                    <Badge
                      variant="filled"
                      color={tourneeActive.mode_calcul === 'routier_mapbox' ? 'teal' : 'blue'}
                      size="xs"
                    >
                      {tourneeActive.mode_calcul === 'routier_mapbox' ? 'Routier Mapbox' : 'Haversine 2-Opt'}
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
                    {tourneeActive.statut === 'terminee' ? (
                      <Paper withBorder p="xs" bg="gray.1" radius="sm">
                        <Group justify="space-between">
                          <Group gap="xs">
                            <IconLock size={14} color="#868e96" />
                            <Text size="xs" fw={700} c="dark.8">
                              {tourneeActive.chauffeur?.nom || 'Non assigné'}
                            </Text>
                          </Group>
                          <Badge size="xs" color="teal" variant="light">
                            Mission Clôturée
                          </Badge>
                        </Group>
                      </Paper>
                    ) : (
                      <Stack gap={4}>
                        <Group gap="xs" align="center">
                          <Box style={{ flex: 1 }}>
                            <Select
                              size="xs"
                              placeholder="Assigner un chauffeur pour tracer..."
                              data={chauffeursOptions}
                              value={tourneeActive.chauffeur?.id || null}
                              onChange={async (newChauffeurId) => {
                                if (newChauffeurId) {
                                  await assignerTournee(tourneeActive.id, newChauffeurId);
                                } else {
                                  await desaffecterTournee(tourneeActive.id);
                                }
                              }}
                              clearable
                            />
                          </Box>
                          {tourneeActive.chauffeur && (
                            <Button
                              size="xs"
                              color="red"
                              variant="light"
                              leftSection={<IconUserX size={14} />}
                              onClick={async () => {
                                await desaffecterTournee(tourneeActive.id);
                              }}
                            >
                              Désaffecter
                            </Button>
                          )}
                        </Group>
                        {!tourneeActive.chauffeur && (
                          <Text size="11px" c="orange.7" fw={600}>
                            Tracé désactivé — Affectez un chauffeur pour afficher l&apos;itinéraire sur la carte
                          </Text>
                        )}
                      </Stack>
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
                              ({pt.poubelle?.localisation || 'Sans adresse'})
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
        <Tabs.Panel value="bacs" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <Group justify="space-between" mb="xs" pr="xs">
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
                À Collecter ({nbBacsCritiques})
              </Button>
            </Button.Group>
          </Group>

          <ScrollArea style={{ flex: 1 }} type="auto" offsetScrollbars scrollbarSize={8}>
            <Stack gap="xs" pr="xs">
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
                      color={isCritical ? 'red' : p.niveau_remplissage >= 50 ? 'orange' : 'teal'}
                      size="xs"
                      radius="xl"
                      mb={6}
                    />

                    {/* Actions laser, déménagement et public */}
                    <Group justify="space-between" mt={4}>
                      <Group gap={6}>
                        <Button
                          size="compact-xs"
                          variant="light"
                          color="dark"
                          leftSection={<IconQrcode size={12} />}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPoubellePlaque(p);
                          }}
                        >
                          Plaque Laser
                        </Button>

                        <Button
                          size="compact-xs"
                          variant="light"
                          color="grape"
                          leftSection={<IconTruckDelivery size={12} />}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPoubelleDemenagement(p);
                          }}
                        >
                          Déménagement
                        </Button>
                      </Group>

                      {p.code_plaque && (
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="blue"
                          title="Voir le portail citoyen public"
                          onClick={(e) => {
                            e.stopPropagation();
                            window.open(`/bac/${p.code_plaque}`, '_blank');
                          }}
                        >
                          <IconExternalLink size={14} />
                        </ActionIcon>
                      )}
                    </Group>
                  </Card>
                );
              })}
            </Stack>
          </ScrollArea>
        </Tabs.Panel>

        {/* ========================================================================= */}
        {/* ONGLET 3 : HISTORIQUE DES TOURNÉES                                        */}
        {/* ========================================================================= */}
        <Tabs.Panel value="historique" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <ScrollArea style={{ flex: 1 }} type="auto" offsetScrollbars scrollbarSize={8}>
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
                      backgroundColor: isSelected ? '#f8f9fa' : undefined,
                    }}
                    onClick={() => {
                      setTourneeActive(t);
                      setVueTourneeSelectionnee(t.id);
                    }}
                  >
                    <Group justify="space-between" mb={4}>
                      <Text fw={700} size="sm">
                        Tournée du {t.date}
                      </Text>
                      <Badge
                        size="xs"
                        color={
                          t.statut === 'terminee'
                            ? 'teal'
                            : t.statut === 'en_cours'
                            ? 'orange'
                            : 'blue'
                        }
                      >
                        {t.statut.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </Group>

                    <Text size="xs" c="dimmed">
                      Chauffeur : <b>{t.chauffeur?.nom || 'Non assigné'}</b>
                    </Text>

                    <Group justify="space-between" mt={4}>
                      <Text size="11px" c="dimmed">
                        Distance : {t.distance_totale ? `${t.distance_totale.toFixed(1)} km` : '—'}
                      </Text>
                      <Text size="11px" c="dimmed">
                        Durée : {t.duree_estimee ? `${t.duree_estimee} min` : '—'}
                      </Text>
                      <Text size="11px" fw={600} c={collectes === totalPts && totalPts > 0 ? 'teal.7' : 'dark.5'}>
                        {collectes}/{totalPts} collectés
                      </Text>
                    </Group>

                    {/* Alerte si incident ou vol survenu sur le terrain */}
                    {aIncidents && (
                      <Alert
                        color={estVol ? 'red' : 'yellow'}
                        variant="light"
                        p={6}
                        mt={6}
                        icon={<IconAlertTriangle size={14} />}
                      >
                        <Text size="11px" fw={600}>
                          {t.incidents}
                        </Text>
                      </Alert>
                    )}

                    {/* Bouton de débriefing officiel du superviseur */}
                    <Group justify="flex-end" mt={6}>
                      <Button
                        size="compact-xs"
                        variant="subtle"
                        color="blue"
                        leftSection={<IconFileText size={12} />}
                        onClick={(e) => {
                          e.stopPropagation();
                          setTourneeDebriefing(t);
                        }}
                      >
                        Rapport de Mission
                      </Button>
                    </Group>
                  </Card>
                );
              })}
            </Stack>
          </ScrollArea>
        </Tabs.Panel>

        {/* ========================================================================= */}
        {/* ONGLET 4 : CHAUFFEURS                                                     */}
        {/* ========================================================================= */}
        <Tabs.Panel value="equipe" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <ScrollArea style={{ flex: 1 }} type="auto" offsetScrollbars scrollbarSize={8}>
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
                      borderLeft: `4px solid ${badgeColor === 'teal' ? '#20c997' : badgeColor === 'orange' ? '#fd7e14' : '#fa5252'}`,
                    }}
                    onClick={() => setChauffeurDetail(c)}
                  >
                    <Group justify="space-between" mb={4}>
                      <Group gap="xs">
                        <Avatar color="blue" radius="xl" size="sm">
                          {c.nom.charAt(0)}
                        </Avatar>
                        <div>
                          <Text fw={700} size="sm">
                            {c.nom}
                          </Text>
                          <Text size="11px" c="dimmed">
                            Permis: {c.numero_permis || 'Non renseigné'}
                          </Text>
                        </div>
                      </Group>
                      <Badge size="xs" color={badgeColor}>
                        {badgeLabel}
                      </Badge>
                    </Group>

                    <Group justify="space-between" mt={4}>
                      <Group gap={4}>
                        <IconPhone size={12} color="gray" />
                        <Text size="11px" c="dimmed">
                          {c.telephone || 'Sans tél'}
                        </Text>
                      </Group>
                      <Group gap={6}>
                        <Badge size="xs" variant="outline" color="blue">
                          {c.total_tournees || 0} tournées
                        </Badge>
                        {(c.nb_retards || 0) > 0 && (
                          <Badge size="xs" variant="outline" color="red">
                            {c.nb_retards} retards
                          </Badge>
                        )}
                      </Group>
                    </Group>

                    {/* Indicateur de tournée(s) planifiée(s) et bouton de désaffectation immédiate */}
                    {(() => {
                      const tPlanifiees = (tournees || []).filter(
                        (t) => t.chauffeur?.id === c.id && t.statut === 'planifiee'
                      );
                      if (tPlanifiees.length === 0) return null;
                      return (
                        <Group justify="space-between" mt={6} pt={4} style={{ borderTop: '1px dashed #e9ecef' }}>
                          <Badge size="xs" color="indigo" variant="light">
                            {tPlanifiees.length} tournée(s) assignée(s)
                          </Badge>
                          <Button
                            size="compact-xs"
                            color="red"
                            variant="light"
                            leftSection={<IconUserX size={12} />}
                            onClick={async (e) => {
                              e.stopPropagation();
                              if (
                                window.confirm(
                                  `Désaffecter le chauffeur ${c.nom} de ses ${tPlanifiees.length} tournée(s) planifiée(s) ? Les tournées resteront prêtes à être réaffectées.`
                                )
                              ) {
                                await desaffecterChauffeurTotal(c.id);
                              }
                            }}
                          >
                            Désaffecter ({tPlanifiees.length})
                          </Button>
                        </Group>
                      );
                    })()}
                  </Card>
                );
              })}
            </Stack>
          </ScrollArea>
        </Tabs.Panel>

        {/* ========================================================================= */}
        {/* ONGLET 5 : ALERTES DE SÉCURITÉ & VOL                                     */}
        {/* ========================================================================= */}
        <Tabs.Panel value="alertes" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <Group justify="space-between" mb="xs" pr="xs">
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

          <ScrollArea style={{ flex: 1 }} type="auto" offsetScrollbars scrollbarSize={8}>
            <Stack gap="xs" pr="xs">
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
                      <Text size="11px" c="red.8" fw={700} mt={2}>
                        🚨 Écart mesuré : {a.distance_ecart_metres.toFixed(1)} mètres de la parcelle
                      </Text>
                    )}

                    {a.details && (
                      <Text size="11px" c="dimmed" mt={2}>
                        {a.details}
                      </Text>
                    )}

                    <Group justify="space-between" mt={8}>
                      <Text size="10px" c="dimmed">
                        {new Date(a.date_alerte).toLocaleString()}
                      </Text>

                      {estActive && (
                        <Button
                          size="compact-xs"
                          color="teal"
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
                  Aucune alerte de sécurité active. Tout est en ordre.
                </Text>
              )}
            </Stack>
          </ScrollArea>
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
