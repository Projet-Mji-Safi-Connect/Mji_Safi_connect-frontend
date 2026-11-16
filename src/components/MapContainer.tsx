import React, { useState, useRef, useEffect } from 'react';
import Map, { NavigationControl, Marker, Popup, Source, Layer, type MapRef } from 'react-map-gl/mapbox';
import {
  Badge,
  Box,
  Button,
  Group,
  Paper,
  Text,
  TextInput,
  Tooltip,
  Card,
  ThemeIcon,
  Progress,
  Divider,
  SegmentedControl,
} from '@mantine/core';
import {
  IconBuildingWarehouse,
  IconKey,
  IconCheck,
  IconMap,
  IconTrash,
  IconCpu,
  IconFocusCentered,
  Icon3dCubeSphere,
  IconZoomIn,
} from '@tabler/icons-react';
import { useAppStore } from '../store/useAppStore';
import BinMarker from './BinMarker';
import RouteLayer from './RouteLayer';
import { GOMA_ZONE_GEOJSON, GOMA_BOUNDS } from '../data/gomaBoundary';
import { getPaletteChauffeur } from '../utils/colors';

// Coordonnées du Dépôt Central (ULPGL Goma)
const DEPOT_COORDS = {
  latitude: -1.6792,
  longitude: 29.2228,
  nom: 'Dépôt Central ULPGL Goma',
};

const MapContainer: React.FC = () => {
  const mapRef = useRef<MapRef>(null);
  const {
    poubelles,
    selectedPoubelle,
    setSelectedPoubelle,
    tourneeActive,
    tourneesMultiActives,
    vueTourneeSelectionnee,
    coordonneesEntreprise,
  } = useAppStore();
  const [showDepotPopup, setShowDepotPopup] = useState(false);
  const [is3D, setIs3D] = useState(false);

  // Point de départ réel et dynamique (Siège de l'entreprise ou Dépôt)
  const departureCoords = React.useMemo(() => {
    if (tourneeActive?.depot_depart_latitude && tourneeActive?.depot_depart_longitude) {
      return {
        latitude: tourneeActive.depot_depart_latitude,
        longitude: tourneeActive.depot_depart_longitude,
        nom: tourneeActive.nom_point_depart || "Siège Entreprise (Départ Réel Tournée)",
        isCustom: true,
      };
    }
    if (coordonneesEntreprise) {
      return {
        latitude: coordonneesEntreprise.latitude,
        longitude: coordonneesEntreprise.longitude,
        nom: coordonneesEntreprise.nom || "Siège Entreprise (Position Réelle)",
        isCustom: true,
      };
    }
    return {
      ...DEPOT_COORDS,
      isCustom: false,
    };
  }, [tourneeActive, coordonneesEntreprise]);

  // Style de carte : Satellite Toits HD, Sci-Fi Tactique 3D ou Rues Urbaines
  const [mapStyleType, setMapStyleType] = useState<'satellite' | 'scifi' | 'streets'>('satellite');

  // Token Mapbox
  const envToken = import.meta.env.VITE_MAPBOX_TOKEN || '';
  const [customToken, setCustomToken] = useState<string>(() => {
    return localStorage.getItem('mji_safi_mapbox_token') || envToken;
  });
  const [inputToken, setInputToken] = useState('');
  const [tokenConfigOpen, setTokenConfigOpen] = useState(false);

  // Position par défaut centrée sur les quartiers résidentiels de Goma à fort grossissement HD
  const initialViewState = {
    latitude: -1.6792,
    longitude: 29.2228,
    zoom: 15.4, // Grossissement direct permettant de voir immédiatement les toits des maisons et parcelles
  };

  // Centrage dynamique et précis sur la poubelle sélectionnée (zoom jusqu'à la parcelle)
  useEffect(() => {
    if (selectedPoubelle && mapRef.current) {
      mapRef.current.flyTo({
        center: [selectedPoubelle.longitude, selectedPoubelle.latitude],
        zoom: 18.5, // Zoom très précis au niveau bâtiment / parcelle
        pitch: is3D ? 60 : 0,
        duration: 1500,
        essential: true,
      });
    }
  }, [selectedPoubelle, is3D]);

  // Recadrer sur toute la ville de Goma
  const handleRecadrerGoma = () => {
    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [29.2228, -1.6792],
        zoom: 13.5,
        pitch: 0,
        bearing: 0,
        duration: 1200,
      });
      setIs3D(false);
    }
  };

  // Zoom direct HD Bâtiments, Maisons et Toitures
  const handleZoomBatimentsHD = () => {
    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [29.2228, -1.6792],
        zoom: 18.0,
        pitch: is3D ? 62 : 30,
        bearing: is3D ? -20 : 0,
        duration: 1400,
        essential: true,
      });
    }
  };

  // Basculer vue 3D isométrique avec extrusion des bâtiments
  const handleToggle3D = () => {
    const next3D = !is3D;
    setIs3D(next3D);
    if (mapRef.current) {
      mapRef.current.easeTo({
        pitch: next3D ? 60 : 0,
        bearing: next3D ? -20 : 0,
        duration: 1000,
      });
    }
  };

  // Dictionnaire enrichi associant chaque poubelle à son ordre de passage, couleur de camion et chauffeur
  const binRouteInfoMap = React.useMemo(() => {
    const dict: Record<
      string,
      { orderNumber: number; color: string; chauffeurNom?: string; sectorLabel?: string }
    > = {};

    let tourneesConcernees: any[] = [];
    if (vueTourneeSelectionnee === 'toutes' && tourneesMultiActives && tourneesMultiActives.length > 0) {
      tourneesConcernees = tourneesMultiActives;
    } else if (vueTourneeSelectionnee && vueTourneeSelectionnee !== 'toutes') {
      const cible = (tourneesMultiActives || []).find((t) => t.id === vueTourneeSelectionnee);
      tourneesConcernees = cible ? [cible] : (tourneeActive ? [tourneeActive] : []);
    } else if (tourneeActive) {
      tourneesConcernees = [tourneeActive];
    }

    tourneesConcernees.forEach((t, idx) => {
      const palette = getPaletteChauffeur(idx);
      if (t.points) {
        t.points.forEach((point: any) => {
          if (point.poubelle && point.poubelle.id) {
            dict[point.poubelle.id] = {
              orderNumber: point.ordre,
              color: palette.color,
              chauffeurNom: t.chauffeur?.nom,
              sectorLabel: `Secteur ${idx + 1}`,
            };
          }
        });
      }
    });

    return dict;
  }, [tourneeActive, tourneesMultiActives, vueTourneeSelectionnee]);

  const handleSaveToken = () => {
    if (inputToken.trim()) {
      localStorage.setItem('mji_safi_mapbox_token', inputToken.trim());
      setCustomToken(inputToken.trim());
      setTokenConfigOpen(false);
    }
  };

  const isRealToken =
    customToken &&
    customToken.startsWith('pk.') &&
    !customToken.includes('placeholder') &&
    customToken.length > 40;

  const currentMapStyle =
    mapStyleType === 'satellite'
      ? 'mapbox://styles/mapbox/satellite-streets-v12'
      : mapStyleType === 'scifi'
      ? 'mapbox://styles/mapbox/dark-v11'
      : 'mapbox://styles/mapbox/streets-v12';

  return (
    <Box style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      {/* ------------------------------------------------------------- */}
      {/* CAS 1 : TOKEN MAPBOX VALIDE -> RENDU MAPBOX GL COMPLET       */}
      {/* ------------------------------------------------------------- */}
      {isRealToken ? (
        <Box style={{ width: '100%', height: '100%', position: 'relative' }}>
          {/* Barre de contrôle supérieure : Sélecteur de style et Recadrage Goma */}
          <Paper
            p="xs"
            radius="md"
            style={{
              position: 'absolute',
              top: 14,
              left: 14,
              zIndex: 30,
              backgroundColor: 'rgba(255, 255, 255, 0.88)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(255, 255, 255, 0.7)',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.06)',
            }}
          >
            <Group gap="xs">
              <Badge color="teal" size="sm" variant="light">
                Cible : Ville de Goma
              </Badge>

              <SegmentedControl
                size="xs"
                value={mapStyleType}
                onChange={(val: any) => setMapStyleType(val)}
                data={[
                  { label: '🛰️ Satellite Toits HD', value: 'satellite' },
                  { label: '🛸 Sci-Fi Tactique 3D', value: 'scifi' },
                  { label: '🗺️ Rues & Cadastre', value: 'streets' },
                ]}
              />

              <Tooltip label="Basculer la perspective 3D isométrique avec extrusion des bâtiments">
                <Button
                  size="xs"
                  variant={is3D ? 'filled' : 'light'}
                  color={is3D ? 'indigo' : 'gray'}
                  leftSection={<Icon3dCubeSphere size={14} />}
                  onClick={handleToggle3D}
                >
                  {is3D ? '3D Active' : 'Vue 3D'}
                </Button>
              </Tooltip>

              <Tooltip label="Grossissement maximal HD au niveau des rues et toitures de parcelles">
                <Button
                  size="xs"
                  variant="subtle"
                  color="blue"
                  leftSection={<IconZoomIn size={14} />}
                  onClick={handleZoomBatimentsHD}
                >
                  Zoom Bâtiments HD
                </Button>
              </Tooltip>

              <Tooltip label="Recentrer la vue sur l'ensemble de la ville de Goma">
                <Button
                  size="xs"
                  variant="subtle"
                  color="teal"
                  leftSection={<IconFocusCentered size={14} />}
                  onClick={handleRecadrerGoma}
                >
                  Vue Globale
                </Button>
              </Tooltip>
            </Group>
          </Paper>

          <Map
            ref={mapRef}
            initialViewState={initialViewState}
            style={{ width: '100%', height: '100%' }}
            mapStyle={currentMapStyle}
            mapboxAccessToken={customToken}
            maxBounds={GOMA_BOUNDS} // Verrouille la caméra strictement sur Goma
            minZoom={12} // Interdit de dézoomer hors de Goma
            maxZoom={22} // Zoom maximal HD permettant de voir les routes, ruelles et parcelles
            maxPitch={85} // Permet l'inclinaison 3D perspective
            fadeDuration={0} // Supprime le délai d'estompement des tuiles pour affichage instantané
            renderWorldCopies={false} // Désactive la duplication du globe hors RDC (gain mémoire & GPU)
            maxTileCacheSize={100} // Cache étendu de 100 tuiles en RAM (fluidité de pan/zoom)
            crossSourceCollisions={false} // Accélération du calcul de collision de texte
          >
            <NavigationControl position="top-right" />

            {/* Calque 3D des Bâtiments & Maisons Haute Définition (Sci-Fi / Vue Aérienne) */}
            <Layer
              id="3d-buildings"
              source="composite"
              source-layer="building"
              filter={['==', 'extrude', 'true']}
              type="fill-extrusion"
              minzoom={12.5}
              paint={{
                'fill-extrusion-color': [
                  'interpolate',
                  ['linear'],
                  ['get', 'height'],
                  0, mapStyleType === 'scifi' ? '#38bdf8' : '#e2e8f0',
                  10, mapStyleType === 'scifi' ? '#0284c7' : '#cbd5e1',
                  25, mapStyleType === 'scifi' ? '#0369a1' : '#94a3b8',
                  50, mapStyleType === 'scifi' ? '#0c4a6e' : '#64748b',
                ],
                'fill-extrusion-height': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  12.5, 2,
                  14, ['coalesce', ['get', 'height'], 6],
                  16, ['coalesce', ['get', 'height'], 9],
                ],
                'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0],
                'fill-extrusion-opacity': is3D ? 0.85 : 0.40,
              }}
            />

            {/* Calque de délimitation de la zone de collecte de Goma */}
            <Source id="goma-boundary-source" type="geojson" data={GOMA_ZONE_GEOJSON}>
              {/* Remplissage discret */}
              <Layer
                id="goma-fill"
                type="fill"
                paint={{
                  'fill-color': '#12b886',
                  'fill-opacity': mapStyleType === 'satellite' ? 0.01 : 0.05,
                }}
              />
              {/* Ligne de délimitation de la ville */}
              <Layer
                id="goma-border"
                type="line"
                paint={{
                  'line-color': '#20c997',
                  'line-width': 2.5,
                  'line-dasharray': [3, 2],
                  'line-opacity': 0.85,
                }}
              />
            </Source>

            {/* 1. Point de Départ Réel (Siège Entreprise ou Dépôt Central) */}
            <Marker
              latitude={departureCoords.latitude}
              longitude={departureCoords.longitude}
              anchor="center"
              onClick={(e: { originalEvent: Event }) => {
                e.originalEvent.stopPropagation();
                setShowDepotPopup(!showDepotPopup);
              }}
            >
              <Tooltip label={`${departureCoords.nom} (Départ/Arrivée)`} withArrow position="top">
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    backgroundColor: departureCoords.isCustom ? '#1864ab' : '#1b4332',
                    border: '3px solid white',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <IconBuildingWarehouse size={22} />
                </div>
              </Tooltip>
            </Marker>

            {showDepotPopup && (
              <Popup
                latitude={departureCoords.latitude}
                longitude={departureCoords.longitude}
                anchor="bottom"
                onClose={() => setShowDepotPopup(false)}
                closeOnClick={false}
              >
                <Box p={6}>
                  <Text fw={700} size="sm" c={departureCoords.isCustom ? 'blue.9' : 'teal.9'}>
                    {departureCoords.nom}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {departureCoords.isCustom
                      ? 'Localisation réelle du siège / base de départ du camion'
                      : 'Base de départ du véhicule benne & serveur central'}
                  </Text>
                  <Group gap={6} mt={6}>
                    <Badge color={departureCoords.isCustom ? 'blue' : 'green'} size="xs">
                      v0 (Point de Départ)
                    </Badge>
                    <Badge color="gray" size="xs" variant="outline">
                      {departureCoords.latitude.toFixed(4)}, {departureCoords.longitude.toFixed(4)}
                    </Badge>
                  </Group>
                </Box>
              </Popup>
            )}

            {/* 2. Marqueurs des poubelles */}
            {(poubelles || []).map((poubelle) => {
              const routeInfo = binRouteInfoMap[poubelle.id];
              const isSelected = selectedPoubelle?.id === poubelle.id;
              return (
                <BinMarker
                  key={poubelle.id}
                  bin={poubelle}
                  orderNumber={routeInfo?.orderNumber}
                  orderColor={routeInfo?.color}
                  chauffeurNom={routeInfo?.chauffeurNom}
                  sectorLabel={routeInfo?.sectorLabel}
                  isSelected={isSelected}
                  onClick={() => setSelectedPoubelle(poubelle)}
                />
              );
            })}

            {/* 3. Tracé de la tournée optimisée */}
            <RouteLayer />
          </Map>
        </Box>
      ) : (
        /* ------------------------------------------------------------- */
        /* CAS 2 : PAS DE TOKEN -> CARTE SCHÉMATIQUE LOCALE SANS CRASH   */
        /* ------------------------------------------------------------- */
        <Box
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: '#e6f4ea',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Bandeau d'aide pour le token Mapbox */}
          <Paper
            p="md"
            withBorder
            radius="md"
            shadow="sm"
            style={{
              position: 'absolute',
              top: 16,
              left: 16,
              right: 16,
              zIndex: 20,
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(6px)',
              maxWidth: 550,
            }}
          >
            <Group justify="space-between" mb={6}>
              <Group gap={8}>
                <ThemeIcon color="teal" variant="light" size="md">
                  <IconMap size={18} />
                </ThemeIcon>
                <div>
                  <Text size="sm" fw={700} c="teal.9">
                    Supervision Cartographique — Ville de Goma
                  </Text>
                  <Text size="xs" c="dimmed">
                    Réseau IoT Mji Safi Connect en temps réel
                  </Text>
                </div>
              </Group>
              <Badge color="blue" variant="light">
                {(poubelles || []).length} poubelles actives
              </Badge>
            </Group>

            <Text size="xs" c="dimmed" mb={8}>
              Pour afficher les tuiles routières Mapbox précises, saisissez votre token public (obtenu gratuitement sur mapbox.com).
            </Text>

            {tokenConfigOpen ? (
              <Group gap={8}>
                <TextInput
                  size="xs"
                  placeholder="pk.eyJ1..."
                  value={inputToken}
                  onChange={(e) => setInputToken(e.currentTarget.value)}
                  style={{ flex: 1 }}
                />
                <Button size="xs" color="teal" onClick={handleSaveToken} leftSection={<IconCheck size={14} />}>
                  Appliquer
                </Button>
                <Button size="xs" variant="subtle" color="gray" onClick={() => setTokenConfigOpen(false)}>
                  Fermer
                </Button>
              </Group>
            ) : (
              <Button
                size="xs"
                variant="light"
                color="teal"
                leftSection={<IconKey size={14} />}
                onClick={() => setTokenConfigOpen(true)}
              >
                Activer le fond de carte Mapbox
              </Button>
            )}
          </Paper>

          {/* Grille cartographique interactive de Goma */}
          <Box
            style={{
              flex: 1,
              position: 'relative',
              background: 'radial-gradient(circle at 50% 80%, #bbf7d0 0%, #dcfce7 60%, #f0fdf4 100%)',
              overflow: 'auto',
              padding: 24,
              paddingTop: 140,
            }}
          >
            <div style={{ maxWidth: 1100, margin: '0 auto' }}>
              <Group justify="space-between" mb="md">
                <Text fw={700} size="sm" c="teal.9">
                  Emplacements des bacs instrumentés & Nœuds IoT LoRaWAN (Goma)
                </Text>
                {tourneeActive && (
                  <Badge color="teal" size="sm">
                    Tournée active : {tourneeActive.distance_totale?.toFixed(1) ?? '—'} km
                  </Badge>
                )}
              </Group>

              {/* Représentation spatiale des bacs */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                  gap: 16,
                }}
              >
                {/* Carte du Dépôt Central */}
                <Card withBorder radius="md" p="sm" bg="#1b4332" style={{ color: '#fff' }}>
                  <Group justify="space-between" mb={4}>
                    <Group gap={8}>
                      <IconBuildingWarehouse size={20} color="#69db7c" />
                      <Text fw={700} size="sm" c="white">
                        {DEPOT_COORDS.nom}
                      </Text>
                    </Group>
                    <Badge color="green" size="xs">
                      v0 (Départ)
                    </Badge>
                  </Group>
                  <Text size="xs" style={{ opacity: 0.85 }}>
                    Coordonnées : {DEPOT_COORDS.latitude}, {DEPOT_COORDS.longitude}
                  </Text>
                  <Text size="xs" style={{ opacity: 0.85 }}>
                    Station de base LoRaWAN & Véhicule de collecte
                  </Text>
                </Card>

                {/* Cartes des poubelles réelles */}
                {(poubelles || []).map((pb) => {
                  const niveau = pb.niveau_remplissage ?? 0;
                  const isCritical = niveau >= pb.seuil_alerte;
                  const orderNumber = binRouteInfoMap[pb.id]?.orderNumber;
                  const isSelected = selectedPoubelle?.id === pb.id;

                  return (
                    <Card
                      key={pb.id}
                      withBorder
                      radius="md"
                      p="sm"
                      style={{
                        backgroundColor: '#ffffff',
                        borderColor: isSelected ? '#1c7ed6' : isCritical ? '#ffa8a8' : '#e9ecef',
                        boxShadow: isSelected ? '0 0 0 2px #1c7ed6' : undefined,
                        cursor: 'pointer',
                        transition: 'transform 0.15s ease',
                      }}
                      onClick={() => setSelectedPoubelle(pb)}
                    >
                      <Group justify="space-between" mb={4}>
                        <Group gap={6}>
                          <IconTrash size={16} color={isCritical ? '#e03131' : '#2b8a3e'} />
                          <Text fw={700} size="sm">
                            {pb.bin_id}
                          </Text>
                        </Group>
                        {orderNumber !== undefined && (
                          <Badge color="blue" size="xs" circle>
                            #{orderNumber}
                          </Badge>
                        )}
                        <Badge color={isCritical ? 'red' : niveau >= 50 ? 'orange' : 'teal'} size="xs">
                          {isCritical ? 'À collecter' : 'Normal'}
                        </Badge>
                      </Group>

                      <Text size="xs" c="dimmed" lineClamp={1} mb={8}>
                        {pb.localisation || 'Emplacement non renseigné'}
                      </Text>

                      <Group justify="space-between" mb={4}>
                        <Text size="xs" c="dimmed">
                          Remplissage (F)
                        </Text>
                        <Text size="xs" fw={700} c={isCritical ? 'red' : 'dark'}>
                          {niveau.toFixed(0)}% / seuil {pb.seuil_alerte}%
                        </Text>
                      </Group>
                      <Progress
                        value={niveau}
                        color={isCritical ? 'red' : niveau >= 50 ? 'orange' : 'teal'}
                        size="sm"
                        radius="xl"
                        mb={8}
                      />

                      <Divider my={6} />
                      <Group justify="space-between">
                        <Group gap={4}>
                          <IconCpu size={14} color="#868e96" />
                          <Text size="11px" c="dimmed">
                            {pb.noeud?.identifiant || 'Sans nœud'}
                          </Text>
                        </Group>
                        <Text size="11px" c="dimmed">
                          {pb.latitude.toFixed(4)}, {pb.longitude.toFixed(4)}
                        </Text>
                      </Group>
                    </Card>
                  );
                })}
              </div>
            </div>
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default MapContainer;
