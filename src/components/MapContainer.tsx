import React, { useState, useRef, useEffect, useMemo } from 'react';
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
  Modal,
  Stack,
  Alert,
  ActionIcon,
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
  IconAlertCircle,
  IconExternalLink,
  IconRefresh,
  IconInfoCircle,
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

// ---------------------------------------------------------------------------
// STYLE SATELLITE DIRECT HD (ArcGIS / ESRI World Imagery + CartoDB Labels)
// 100% garanti : Aucune restriction de token ou quota Mapbox, affiche
// immédiatement les toitures (tôles, tuiles), allées et parcelles en HD.
// ---------------------------------------------------------------------------
const ESRI_SATELLITE_STYLE: any = {
  version: 8,
  name: 'ESRI Satellite HD Direct',
  sources: {
    'esri-imagery-source': {
      type: 'raster',
      tiles: [
        'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© Esri, Maxar, Earthstar Geographics',
    },
    'carto-labels-source': {
      type: 'raster',
      tiles: [
        'https://cartodb-basemaps-a.global.ssl.fastly.net/light_only_labels/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: 'esri-imagery-layer',
      type: 'raster',
      source: 'esri-imagery-source',
      minzoom: 0,
      maxzoom: 22,
      paint: {
        'raster-opacity': 1.0,
      },
    },
    {
      id: 'carto-labels-layer',
      type: 'raster',
      source: 'carto-labels-source',
      minzoom: 11,
      maxzoom: 22,
      paint: {
        'raster-opacity': 0.85,
      },
    },
  ],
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

  // État du cycle de vie du style Mapbox (gestion de style.load)
  const [isStyleLoaded, setIsStyleLoaded] = useState(false);
  const [hasCompositeSource, setHasCompositeSource] = useState(false);

  // Point de départ réel et dynamique (Siège de l'entreprise ou Dépôt)
  const departureCoords = useMemo(() => {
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

  // Source du satellite : 'direct' (ESRI HD Garanti sans blocage token) ou 'mapbox' (officiel)
  const [satelliteProvider, setSatelliteProvider] = useState<'direct' | 'mapbox'>('direct');

  // Token Mapbox
  const envToken = import.meta.env.VITE_MAPBOX_TOKEN || '';
  const [customToken, setCustomToken] = useState<string>(() => {
    return localStorage.getItem('mji_safi_mapbox_token') || envToken;
  });
  const [inputToken, setInputToken] = useState(customToken);
  const [tokenModalOpen, setTokenModalOpen] = useState(false);

  // Diagnostic et test de scopes du Token Mapbox
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'raster_error' | 'invalid'>('idle');
  const [testMessage, setTestMessage] = useState<string>('');
  const [mapNotice, setMapNotice] = useState<string | null>(null);

  // Position par défaut centrée sur les quartiers résidentiels de Goma à fort grossissement HD
  const initialViewState = {
    latitude: -1.6792,
    longitude: 29.2228,
    zoom: 15.4, // Grossissement direct permettant de voir immédiatement les toits des maisons et parcelles
  };

  // Calcul dynamique du style appliqué
  const currentMapStyle = useMemo(() => {
    if (mapStyleType === 'satellite') {
      return satelliteProvider === 'direct'
        ? ESRI_SATELLITE_STYLE
        : 'mapbox://styles/mapbox/satellite-streets-v12';
    }
    if (mapStyleType === 'scifi') {
      return 'mapbox://styles/mapbox/dark-v11';
    }
    return 'mapbox://styles/mapbox/streets-v12';
  }, [mapStyleType, satelliteProvider]);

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

  // Changement explicite et sécurisé de style de carte (avec appel impératif map.setStyle)
  const handleStyleChange = (nextType: 'satellite' | 'scifi' | 'streets') => {
    setMapStyleType(nextType);
    setIsStyleLoaded(false);
    setHasCompositeSource(false);

    const map = mapRef.current?.getMap();
    if (map) {
      let nextStyle: any;
      if (nextType === 'satellite') {
        nextStyle = satelliteProvider === 'direct'
          ? ESRI_SATELLITE_STYLE
          : 'mapbox://styles/mapbox/satellite-streets-v12';
      } else if (nextType === 'scifi') {
        nextStyle = 'mapbox://styles/mapbox/dark-v11';
      } else {
        nextStyle = 'mapbox://styles/mapbox/streets-v12';
      }
      map.setStyle(nextStyle);
    }
  };

  // Bascule du fournisseur satellite (Direct ESRI vs Mapbox Officiel)
  const handleToggleSatelliteProvider = (provider: 'direct' | 'mapbox') => {
    setSatelliteProvider(provider);
    setIsStyleLoaded(false);
    setHasCompositeSource(false);

    const map = mapRef.current?.getMap();
    if (map && mapStyleType === 'satellite') {
      const nextStyle = provider === 'direct'
        ? ESRI_SATELLITE_STYLE
        : 'mapbox://styles/mapbox/satellite-streets-v12';
      map.setStyle(nextStyle);
    }
  };

  // Synchronisation du chargement du style (style.load)
  const handleMapStyleData = () => {
    const map = mapRef.current?.getMap();
    if (map && map.isStyleLoaded()) {
      setIsStyleLoaded(true);
      setHasCompositeSource(Boolean(map.getSource('composite')));
    }
  };

  // Interception des erreurs de tuiles Mapbox (401/403) avec repli transparent sur Satellite Direct
  const handleMapError = (e: any) => {
    const status = e?.error?.status || e?.status;
    const msg = e?.error?.message || e?.message || '';
    if (status === 401 || status === 403 || msg.includes('Forbidden') || msg.includes('Unauthorized')) {
      if (mapStyleType === 'satellite' && satelliteProvider === 'mapbox') {
        setMapNotice('Tuiles satellite Mapbox bloquées (quota/droits). Bascule automatique en cours sur Satellite HD Direct (ESRI)...');
        handleToggleSatelliteProvider('direct');
      }
    }
  };

  // Enregistrement du token dans localStorage
  const handleSaveToken = () => {
    if (inputToken.trim()) {
      localStorage.setItem('mji_safi_mapbox_token', inputToken.trim());
      setCustomToken(inputToken.trim());
      setTokenModalOpen(false);
      setMapNotice('Token Mapbox mis à jour avec succès.');
      setTimeout(() => setMapNotice(null), 5000);
    }
  };

  // Test complet des scopes et de la facturation raster du token Mapbox
  const handleTestTokenScopes = async (tokenToTest: string) => {
    const clean = tokenToTest.trim();
    if (!clean || !clean.startsWith('pk.')) {
      setTestStatus('invalid');
      setTestMessage("Le jeton doit commencer par 'pk.' et être un jeton public Mapbox valide.");
      return;
    }

    setTestStatus('testing');
    try {
      // Test 1: Tuiles vectorielles
      const resVector = await fetch(
        `https://api.mapbox.com/styles/v1/mapbox/streets-v12?access_token=${clean}`
      );
      if (!resVector.ok) {
        setTestStatus('invalid');
        setTestMessage(`Jeton rejeté par Mapbox (Code HTTP ${resVector.status} : ${resVector.statusText}).`);
        return;
      }

      // Test 2: Tuiles raster satellite Maxar (Goma)
      const resRaster = await fetch(
        `https://api.mapbox.com/v4/mapbox.satellite/15/19044/16689@2x.jpg90?access_token=${clean}`
      );
      if (resRaster.ok) {
        setTestStatus('success');
        setTestMessage('Jeton parfaitement valide ! Tuiles vectorielles et tuiles satellite raster autorisées.');
      } else {
        setTestStatus('raster_error');
        setTestMessage(
          `Tuiles vectorielles autorisées, mais tuiles satellite raster bloquées (HTTP ${resRaster.status}). Cause fréquente : absence des scopes styles:tiles / tilesets:read ou compte Mapbox non vérifié. Le mode Satellite HD Direct (ESRI) est recommandé.`
        );
      }
    } catch (err: any) {
      setTestStatus('invalid');
      setTestMessage(`Erreur de connexion : ${err?.message || 'Serveur Mapbox injoignable'}`);
    }
  };

  // Dictionnaire enrichi associant chaque poubelle à son ordre de passage, couleur de camion et chauffeur
  const binRouteInfoMap = useMemo(() => {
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

  const isRealToken =
    customToken &&
    customToken.startsWith('pk.') &&
    !customToken.includes('placeholder') &&
    customToken.length > 40;

  return (
    <Box style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      {/* ------------------------------------------------------------- */}
      {/* CAS 1 : TOKEN MAPBOX VALIDE OU MOTEUR SATELLITE DIRECT         */}
      {/* ------------------------------------------------------------- */}
      {isRealToken ? (
        <Box style={{ width: '100%', height: '100%', position: 'relative' }}>
          {/* Notification discrète d'état ou d'auto-bascule */}
          {mapNotice && (
            <Alert
              icon={<IconInfoCircle size={16} />}
              color="teal"
              radius="md"
              withCloseButton
              onClose={() => setMapNotice(null)}
              style={{
                position: 'absolute',
                top: 76,
                left: 14,
                zIndex: 40,
                maxWidth: 480,
                boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
              }}
            >
              <Text size="xs" fw={600}>
                {mapNotice}
              </Text>
            </Alert>
          )}

          {/* Barre de contrôle supérieure : Sélecteur de style et Recadrage Goma */}
          <Paper
            p="xs"
            radius="md"
            style={{
              position: 'absolute',
              top: 14,
              left: 14,
              zIndex: 30,
              backgroundColor: 'rgba(255, 255, 255, 0.94)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(220, 225, 230, 0.9)',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.14), 0 2px 8px rgba(0, 0, 0, 0.08)',
            }}
          >
            <Group gap="xs" wrap="wrap">
              <Badge color="teal" size="sm" variant="filled">
                Cible : Ville de Goma
              </Badge>

              {/* Sélecteur de style haute visibilité avec sélection active nette */}
              <SegmentedControl
                size="xs"
                color="teal"
                value={mapStyleType}
                onChange={(val: any) => handleStyleChange(val)}
                data={[
                  { label: '🛰️ Satellite Toits HD', value: 'satellite' },
                  { label: '🛸 Sci-Fi Tactique 3D', value: 'scifi' },
                  { label: '🗺️ Rues & Cadastre', value: 'streets' },
                ]}
                styles={{
                  root: {
                    backgroundColor: '#e6fcf5',
                    border: '1.5px solid #20c997',
                    boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.06)',
                  },
                  indicator: {
                    backgroundColor: '#0ca678',
                    boxShadow: '0 2px 8px rgba(12, 166, 120, 0.5)',
                  },
                  label: {
                    fontWeight: 700,
                    fontSize: 11,
                  },
                }}
              />

              {/* Sélecteur de source satellite lorsqu'on est en mode Satellite */}
              {mapStyleType === 'satellite' && (
                <Tooltip label="Basculez entre la source HD Directe (ESRI sans blocage de quota) ou le flux officiel Mapbox">
                  <Button
                    size="xs"
                    variant="light"
                    color={satelliteProvider === 'direct' ? 'teal' : 'blue'}
                    leftSection={<IconRefresh size={12} />}
                    onClick={() =>
                      handleToggleSatelliteProvider(
                        satelliteProvider === 'direct' ? 'mapbox' : 'direct'
                      )
                    }
                  >
                    {satelliteProvider === 'direct' ? 'Source : Directe HD' : 'Source : Mapbox Sat'}
                  </Button>
                </Tooltip>
              )}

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

              <Tooltip label="Configurer et diagnostiquer les scopes du Token Mapbox">
                <ActionIcon
                  size="input-xs"
                  variant="light"
                  color="teal"
                  onClick={() => setTokenModalOpen(true)}
                >
                  <IconKey size={14} />
                </ActionIcon>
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
            renderWorldCopies={false} // Désactive la duplication du globe hors RDC
            maxTileCacheSize={100} // Cache étendu de 100 tuiles en RAM
            crossSourceCollisions={false}
            onLoad={handleMapStyleData}
            onStyleData={handleMapStyleData}
            onError={handleMapError}
          >
            <NavigationControl position="top-right" />

            {/* Calque 3D des Bâtiments Haute Définition (chargé uniquement si la source composite est prête) */}
            {isStyleLoaded && hasCompositeSource && (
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
            )}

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
        /* CAS 2 : MODE INITIAL OU TOKEN MANQUANT                         */
        /* ------------------------------------------------------------- */
        <Box
          style={{
            width: '100%',
            height: '100%',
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
              Pour afficher les tuiles routières et vectorielles Mapbox, saisissez votre jeton public obtenu gratuitement sur mapbox.com.
            </Text>

            <Stack gap="xs">
              <TextInput
                size="xs"
                placeholder="pk.eyJ1..."
                value={inputToken}
                onChange={(e) => setInputToken(e.currentTarget.value)}
              />
              <Group gap="xs">
                <Button size="xs" color="teal" onClick={handleSaveToken} leftSection={<IconCheck size={14} />}>
                  Activer la Carte Mapbox
                </Button>
                <Button
                  size="xs"
                  variant="light"
                  color="blue"
                  onClick={() => handleTestTokenScopes(inputToken)}
                  loading={testStatus === 'testing'}
                >
                  Tester le Token
                </Button>
              </Group>
              {testMessage && (
                <Alert
                  color={testStatus === 'success' ? 'teal' : 'red'}
                  icon={<IconAlertCircle size={14} />}
                >
                  <Text size="xs">{testMessage}</Text>
                </Alert>
              )}
            </Stack>
          </Paper>

          {/* Grille cartographique interactive de Goma */}
          <Box
            style={{
              flex: 1,
              position: 'relative',
              background: 'radial-gradient(circle at 50% 80%, #bbf7d0 0%, #dcfce7 60%, #f0fdf4 100%)',
              overflow: 'auto',
              padding: 24,
              paddingTop: 180,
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

      {/* ------------------------------------------------------------- */}
      {/* MODAL DE CONFIGURATION & DIAGNOSTIC DES SCOPES DU TOKEN       */}
      {/* ------------------------------------------------------------- */}
      <Modal
        opened={tokenModalOpen}
        onClose={() => setTokenModalOpen(false)}
        title={
          <Group gap="xs">
            <ThemeIcon color="teal" variant="light">
              <IconKey size={18} />
            </ThemeIcon>
            <Text fw={700} size="sm">
              Configuration & Diagnostic du Jeton Mapbox
            </Text>
          </Group>
        }
        size="lg"
        radius="md"
      >
        <Stack gap="md">
          <Text size="xs" c="dimmed">
            Mapbox sépare les autorisations vectorielles et raster. Pour afficher les tuiles satellite Maxar, votre jeton doit comporter les scopes <code>styles:tiles</code> et <code>tilesets:read</code> sur votre compte Mapbox.
          </Text>

          <TextInput
            label="Jeton d'accès public Mapbox (Public Token)"
            placeholder="pk.eyJ1..."
            value={inputToken}
            onChange={(e) => setInputToken(e.currentTarget.value)}
            description="Enregistré localement dans votre navigateur pour vos sessions administratives."
          />

          <Group justify="space-between">
            <Button
              size="xs"
              variant="outline"
              color="blue"
              onClick={() => handleTestTokenScopes(inputToken)}
              loading={testStatus === 'testing'}
              leftSection={<IconRefresh size={14} />}
            >
              Tester les Droits du Jeton
            </Button>
            <Button
              size="xs"
              color="teal"
              onClick={handleSaveToken}
              leftSection={<IconCheck size={14} />}
            >
              Enregistrer & Appliquer
            </Button>
          </Group>

          {testStatus !== 'idle' && (
            <Alert
              icon={testStatus === 'success' ? <IconCheck size={16} /> : <IconAlertCircle size={16} />}
              color={
                testStatus === 'success'
                  ? 'teal'
                  : testStatus === 'raster_error'
                  ? 'orange'
                  : 'red'
              }
              title={
                testStatus === 'success'
                  ? 'Diagnostic Positif'
                  : testStatus === 'raster_error'
                  ? 'Avertissement Scopes Satellite Raster'
                  : 'Erreur de Jeton'
              }
            >
              <Text size="xs">{testMessage}</Text>
            </Alert>
          )}

          <Divider />

          <Box p="xs" style={{ backgroundColor: '#f8f9fa', borderRadius: 8 }}>
            <Text size="xs" fw={700} mb={4} c="dark.4">
              Pistes de résolution Mapbox :
            </Text>
            <Text size="xs" c="dimmed">
              1. Rendez-vous sur votre console{' '}
              <a href="https://account.mapbox.com/access-tokens/" target="_blank" rel="noreferrer" style={{ color: '#0ca678', fontWeight: 600 }}>
                account.mapbox.com/access-tokens <IconExternalLink size={11} style={{ verticalAlign: 'middle' }} />
              </a>.
            </Text>
            <Text size="xs" c="dimmed">
              2. Vérifiez que les scopes suivants sont bien cochés : <b>styles:read</b>, <b>styles:tiles</b>, <b>tilesets:read</b>.
            </Text>
            <Text size="xs" c="dimmed">
              3. Si votre compte gratuit n'a pas de moyen de paiement associé, Mapbox bloque automatiquement les tuiles satellite raster. Dans ce cas, laissez le sélecteur sur <b>Source : Directe HD</b> (ArcGIS/ESRI) : l'affichage satellite fonctionnera parfaitement sans frais ni blocage.
            </Text>
          </Box>
        </Stack>
      </Modal>
    </Box>
  );
};

export default MapContainer;
