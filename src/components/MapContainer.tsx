import React, { useState, useRef, useEffect, useMemo } from 'react';
import Map, { Marker, Popup, Source, Layer, type MapRef } from 'react-map-gl/mapbox';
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
  IconAlertCircle,
  IconExternalLink,
  IconRefresh,
  IconPlus,
  IconMinus,
} from '@tabler/icons-react';
import { useAppStore } from '../store/useAppStore';
import BinMarker from './BinMarker';
import RouteLayer from './RouteLayer';
import { GOMA_ZONE_GEOJSON, GOMA_BOUNDS, GOMA_REPERES_GEOJSON } from '../data/gomaBoundary';
import { getPaletteChauffeur } from '../utils/colors';

// Coordonnées exactes du Dépôt Central & Siège de l'Entreprise (Campus Salomon ULPGL - 061, Goma)
const DEPOT_COORDS = {
  latitude: -1.65854,
  longitude: 29.18286,
  nom: 'Campus Salomon (ULPGL) — Faculté des Sciences et Technologies Appliquées (061, Goma)',
};

// ---------------------------------------------------------------------------
// STYLE SATELLITE ULTRA-HD HYBRIDE CRISTALLIN (MAXAR / ESRI + TOPONYMIE HD)
// - Couche 1 (Fond) : Orthomosaïque Maxar WorldView-3 / GeoEye 100% homogène,
//   zéro coupure de bande, netteté submétrique (toits, parcelles, ruelles).
//   Verrouillée à maxzoom: 18 pour sur-échantillonner jusqu'à zoom 22 sans carré gris.
// - Couche 2 (Incrustation) : Rues, Avenues, Ruelles, Quartiers et Repères
//   en haute résolution retina transparente (Google HD lyrs=h, zéro dollars).
// ---------------------------------------------------------------------------
const SATELLITE_HD_HYBRID_STYLE: any = {
  version: 8,
  name: 'Satellite Ultra-HD Hybride Toits, Rues & Quartiers',
  sources: {
    'satellite-hybrid-source': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 18, // Stoppe les requêtes à 18 : Mapbox sur-échantillonne jusqu'à 22 sans aucun carré gris
      attribution: '© Esri, Maxar, Earthstar Geographics',
    },
    'roads-and-labels-source': {
      type: 'raster',
      tiles: [
        'https://mt0.google.com/vt/lyrs=h&x={x}&y={y}&z={z}&scale=2&hl=fr',
        'https://mt1.google.com/vt/lyrs=h&x={x}&y={y}&z={z}&scale=2&hl=fr',
        'https://mt2.google.com/vt/lyrs=h&x={x}&y={y}&z={z}&scale=2&hl=fr',
        'https://mt3.google.com/vt/lyrs=h&x={x}&y={y}&z={z}&scale=2&hl=fr',
      ],
      tileSize: 256,
      maxzoom: 22,
      attribution: '© Google (Avenues, Rues, Quartiers & Repères)',
    },
  },
  layers: [
    {
      id: 'satellite-hybrid-layer',
      type: 'raster',
      source: 'satellite-hybrid-source',
      minzoom: 0,
      maxzoom: 22,
      paint: {
        'raster-opacity': 1.0,
        'raster-resampling': 'linear',
        'raster-contrast': 0.12,        // Découpe nette des arêtes sans brûler les blancs
        'raster-saturation': 0.18,      // Couleurs équilibrées et naturelles sur tout Goma
        'raster-brightness-min': 0.05,  // Rehausse la clarté des sols volcaniques et des ruelles
        'raster-brightness-max': 1.0,   // Éclat optimal des surfaces
        'raster-fade-duration': 0,      // Affichage immédiat et net sans flou
      },
    },
    {
      id: 'roads-and-labels-layer',
      type: 'raster',
      source: 'roads-and-labels-source',
      minzoom: 12,
      maxzoom: 22,
      paint: {
        'raster-opacity': 0.95,         // Rues, avenues et toponymes ultra-lisibles en superposition
        'raster-resampling': 'linear',
        'raster-fade-duration': 0,
      },
    },
  ],
};

// Styles cartographiques actifs
const MAP_STYLES: Record<'satellite' | 'streets', any> = {
  satellite: SATELLITE_HD_HYBRID_STYLE, // Vue satellite réelle HD où chaque toiture et parcelle est visible
  streets: 'mapbox://styles/mapbox/streets-v12', // Vue vectorielle urbaine claire et rapide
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
    mapStyleType,
    setMapStyleType,
    mapFlyToTarget,
    setMapFlyToTarget,
    modeViseeParcelle,
    setModeViseeParcelle,
    setCoordonneesVisees,
  } = useAppStore();
  const [showDepotPopup, setShowDepotPopup] = useState(false);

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

  // Position par défaut centrée sur le Campus Salomon ULPGL (Siège Flotte 061, Goma)
  const initialViewState = {
    latitude: -1.65854,
    longitude: 29.18286,
    zoom: 16.5, // Grossissement direct permettant de voir immédiatement les toits des bâtiments du campus
    pitch: 0,   // Vue du dessus à plat (2D professionnelle, nette et sans déformation)
    bearing: 0,
  };

  // Point de départ réel et unique de la flotte : Campus ULPGL Salomon
  const departureCoords = useMemo(() => {
    return {
      ...DEPOT_COORDS,
      isCustom: false,
    };
  }, []);

  // Pré-chargement des tuiles satellites et toponymiques de Goma pour ouverture instantanée 0 ms
  useEffect(() => {
    const tileCoords = [
      { z: 13, x: 4760, y: 4172 },
      { z: 13, x: 4761, y: 4172 },
      { z: 14, x: 9521, y: 8344 },
      { z: 14, x: 9522, y: 8344 },
      { z: 15, x: 19044, y: 16689 },
      { z: 15, x: 19045, y: 16689 },
    ];
    tileCoords.forEach(({ z, x, y }) => {
      const imgSat = new Image();
      imgSat.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
      const imgLabels = new Image();
      imgLabels.src = `https://mt${(x + y) % 4}.google.com/vt/lyrs=h&x=${x}&y=${y}&z=${z}&scale=2&hl=fr`;
    });
  }, []);

  // Centrage dynamique et précis sur la poubelle sélectionnée (zoom jusqu'à la parcelle)
  useEffect(() => {
    if (selectedPoubelle && mapRef.current) {
      mapRef.current.flyTo({
        center: [selectedPoubelle.longitude, selectedPoubelle.latitude],
        zoom: 18.5, // Zoom très précis au niveau bâtiment / parcelle
        pitch: 0,
        bearing: 0,
        duration: 1200,
        essential: true,
      });
    }
  }, [selectedPoubelle]);

  // Déplacement fluide vers une cible envoyée par le menu Google Maps ou la recherche
  useEffect(() => {
    if (mapFlyToTarget && mapRef.current) {
      mapRef.current.flyTo({
        center: [mapFlyToTarget.longitude, mapFlyToTarget.latitude],
        zoom: mapFlyToTarget.zoom ?? 18.5,
        pitch: 0,
        bearing: 0,
        duration: 1200,
        essential: true,
      });
      setMapFlyToTarget(null);
    }
  }, [mapFlyToTarget, setMapFlyToTarget]);

  // Recadrer sur toute la ville de Goma
  const handleRecadrerGoma = () => {
    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [29.2228, -1.6792],
        zoom: 13.8,
        pitch: 0,
        bearing: 0,
        duration: 1200,
      });
    }
  };

  // Zoom direct HD Bâtiments, Maisons et Toitures (centré sur le Campus Salomon ULPGL - 061, Goma)
  const handleZoomBatimentsHD = () => {
    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [DEPOT_COORDS.longitude, DEPOT_COORDS.latitude],
        zoom: 18.5,
        pitch: 0,
        bearing: 0,
        duration: 1200,
        essential: true,
      });
    }
  };

  // Changement explicite de style (Satellite ou Rues)
  const handleStyleChange = (nextType: 'satellite' | 'streets') => {
    setMapStyleType(nextType);
    const map = mapRef.current?.getMap();
    if (map) {
      map.setStyle(MAP_STYLES[nextType]);
    }
  };

  // Enregistrement du token dans localStorage
  const handleSaveToken = () => {
    if (inputToken.trim()) {
      localStorage.setItem('mji_safi_mapbox_token', inputToken.trim());
      setCustomToken(inputToken.trim());
      setTokenModalOpen(false);
    }
  };

  // Test complet des scopes du token Mapbox
  const handleTestTokenScopes = async (tokenToTest: string) => {
    const clean = tokenToTest.trim();
    if (!clean || !clean.startsWith('pk.')) {
      setTestStatus('invalid');
      setTestMessage("Le jeton doit commencer par 'pk.' et être un jeton public Mapbox valide.");
      return;
    }

    setTestStatus('testing');
    try {
      const resVector = await fetch(
        `https://api.mapbox.com/styles/v1/mapbox/streets-v12?access_token=${clean}`
      );
      if (!resVector.ok) {
        setTestStatus('invalid');
        setTestMessage(`Jeton rejeté par Mapbox (Code HTTP ${resVector.status} : ${resVector.statusText}).`);
        return;
      }

      const resRaster = await fetch(
        `https://api.mapbox.com/v4/mapbox.satellite/15/19044/16689@2x.jpg90?access_token=${clean}`
      );
      if (resRaster.ok) {
        setTestStatus('success');
        setTestMessage('Jeton parfaitement valide ! Tuiles vectorielles et tuiles satellite Maxar autorisées.');
      } else {
        setTestStatus('raster_error');
        setTestMessage(
          `Tuiles vectorielles autorisées, mais tuiles satellite raster bloquées (HTTP ${resRaster.status}). Vérifiez que les scopes styles:tiles et tilesets:read sont bien cochés sur account.mapbox.com.`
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
      {/* CAS 1 : TOKEN MAPBOX VALIDE -> RENDU OFFICIEL PROPRE           */}
      {/* ------------------------------------------------------------- */}
      {isRealToken ? (
        <Box style={{ width: '100%', height: '100%', position: 'relative' }}>
          {/* Boîte Calques style Google Maps (Bas-Gauche) */}
          <Tooltip label={mapStyleType === 'satellite' ? "Basculer vers Rues & Cadastre" : "Basculer vers Satellite HD Toits"} position="top-start" withArrow>
            <Paper
              component="button"
              onClick={() => handleStyleChange(mapStyleType === 'satellite' ? 'streets' : 'satellite')}
              style={{
                position: 'absolute',
                bottom: 24,
                left: 16,
                zIndex: 40,
                width: 60,
                height: 60,
                borderRadius: 14,
                overflow: 'hidden',
                border: '2.5px solid #ffffff',
                boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
                cursor: 'pointer',
                padding: 0,
                background: mapStyleType === 'satellite'
                  ? 'url("https://a.tile.openstreetmap.org/15/19044/16689.png") center/cover no-repeat'
                  : 'linear-gradient(135deg, #1864ab 0%, #0ca678 100%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                transition: 'transform 0.15s ease',
              }}
            >
              <Box
                style={{
                  width: '100%',
                  backgroundColor: 'rgba(0, 0, 0, 0.68)',
                  color: '#ffffff',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  textAlign: 'center',
                  padding: '2px 0',
                }}
              >
                Calques
              </Box>
            </Paper>
          </Tooltip>

          {/* Contrôles de Navigation & Zoom style Google Maps (Bas-Droite) */}
          <Paper
            shadow="md"
            radius="md"
            style={{
              position: 'absolute',
              bottom: 24,
              right: 16,
              zIndex: 40,
              backgroundColor: '#ffffff',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 2px 8px rgba(0,0,0,0.22)',
              overflow: 'hidden',
              borderRadius: 10,
            }}
          >
            <Tooltip label="Zoom avant" position="left" withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                size={36}
                radius={0}
                onClick={() => mapRef.current?.zoomIn()}
              >
                <IconPlus size={18} />
              </ActionIcon>
            </Tooltip>

            <Divider />

            <Tooltip label="Zoom arrière" position="left" withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                size={36}
                radius={0}
                onClick={() => mapRef.current?.zoomOut()}
              >
                <IconMinus size={18} />
              </ActionIcon>
            </Tooltip>

            <Divider />

            <Tooltip label="Centrer sur Campus Salomon ULPGL (Siège Flotte 061)" position="left" withArrow>
              <ActionIcon
                variant="subtle"
                color="teal"
                size={36}
                radius={0}
                onClick={handleZoomBatimentsHD}
              >
                <IconBuildingWarehouse size={18} />
              </ActionIcon>
            </Tooltip>

            <Divider />

            <Tooltip label="Recadrer sur toute la Ville de Goma" position="left" withArrow>
              <ActionIcon
                variant="subtle"
                color="blue"
                size={36}
                radius={0}
                onClick={handleRecadrerGoma}
              >
                <IconFocusCentered size={18} />
              </ActionIcon>
            </Tooltip>

            <Divider />

            <Tooltip label="Configurer jeton Mapbox" position="left" withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                size={36}
                radius={0}
                onClick={() => setTokenModalOpen(true)}
              >
                <IconKey size={16} />
              </ActionIcon>
            </Tooltip>
          </Paper>

          {modeViseeParcelle && (
            <Paper
              shadow="lg"
              radius="xl"
              px="lg"
              py="xs"
              withBorder
              style={{
                position: 'absolute',
                top: 76,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 50,
                backgroundColor: 'rgba(15, 23, 42, 0.94)',
                borderColor: '#38bdf8',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <Text size="sm" fw={700} c="cyan.3">
                Mode Visée Parcelle HD : Zoomez sur le toit du client et cliquez directement sur sa parcelle
              </Text>
              <Button
                size="xs"
                color="red"
                variant="light"
                radius="xl"
                onClick={() => setModeViseeParcelle(false)}
              >
                Annuler
              </Button>
            </Paper>
          )}

          <Map
            ref={mapRef}
            initialViewState={initialViewState}
            cursor={modeViseeParcelle ? 'crosshair' : 'grab'}
            onClick={(e) => {
              if (modeViseeParcelle) {
                setCoordonneesVisees({
                  latitude: Number(e.lngLat.lat.toFixed(6)),
                  longitude: Number(e.lngLat.lng.toFixed(6)),
                });
                setModeViseeParcelle(false);
              }
            }}
            style={{
              width: '100%',
              height: '100%',
            }}
            mapStyle={MAP_STYLES[mapStyleType]}
            mapboxAccessToken={customToken}
            maxBounds={GOMA_BOUNDS} // Verrouille strictement sur Goma
            minZoom={12} // Interdit de dézoomer hors de Goma
            maxZoom={22} // Zoom maximal HD permettant de voir les ruelles, maisons et parcelles
            maxPitch={0} // Verrouille à plat en 2D pour éliminer toute inclinaison parasite
            dragRotate={false} // Désactive la rotation pour une navigation stable
            touchPitch={undefined}
            fadeDuration={0} // Affichage instantané des tuiles sans latence
            renderWorldCopies={false}
            maxTileCacheSize={350} // Cache GPU ultra-élargi pour fluidité 60fps et 0ms latence
            crossSourceCollisions={false}
          >
            {/* Calque de délimitation de la zone de collecte de Goma */}
            <Source id="goma-boundary-source" type="geojson" data={GOMA_ZONE_GEOJSON}>
              {/* Remplissage discret */}
              <Layer
                id="goma-fill"
                type="fill"
                paint={{
                  'fill-color': '#12b886',
                  'fill-opacity': mapStyleType === 'satellite' ? 0.0 : 0.04,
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

            {/* Calque des Toponymes & Repères Urbains Ultra-Lisibles (Quartiers, Avenues, Ruelles) */}
            <Source id="goma-reperes-source" type="geojson" data={GOMA_REPERES_GEOJSON}>
              {/* 1. Quartiers de Goma (Format majuscule grand & Cyan néon) */}
              <Layer
                id="goma-quartiers-labels"
                type="symbol"
                filter={['==', ['get', 'categorie'], 'quartier']}
                minzoom={12}
                maxzoom={16.5}
                layout={{
                  'text-field': ['get', 'nom'],
                  'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
                  'text-size': [
                    'interpolate',
                    ['linear'],
                    ['zoom'],
                    12, 11,
                    14, 13,
                    16, 16,
                  ],
                  'text-letter-spacing': 0.08,
                  'text-transform': 'uppercase',
                  'text-allow-overlap': false,
                  'text-ignore-placement': false,
                }}
                paint={{
                  'text-color': '#38bdf8',
                  'text-halo-color': '#020617',
                  'text-halo-width': 3,
                }}
              />

              {/* 2. Avenues & Ruelles (Format grand, Blanc pur & Halo noir profond) */}
              <Layer
                id="goma-avenues-labels"
                type="symbol"
                filter={['==', ['get', 'categorie'], 'avenue']}
                minzoom={14}
                maxzoom={22}
                layout={{
                  'text-field': ['get', 'nom'],
                  'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
                  'text-size': [
                    'interpolate',
                    ['linear'],
                    ['zoom'],
                    14, 11.5,
                    16, 14,
                    18, 17,
                  ],
                  'text-letter-spacing': 0.04,
                  'text-allow-overlap': true,
                  'text-ignore-placement': false,
                }}
                paint={{
                  'text-color': '#ffffff',
                  'text-halo-color': '#0b1329',
                  'text-halo-width': 2.5,
                }}
              />

              {/* 3. Repères Majeurs & Campus Salomon ULPGL */}
              <Layer
                id="goma-reperes-labels"
                type="symbol"
                filter={['==', ['get', 'categorie'], 'repere']}
                minzoom={13}
                maxzoom={22}
                layout={{
                  'text-field': ['get', 'label'],
                  'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
                  'text-size': [
                    'interpolate',
                    ['linear'],
                    ['zoom'],
                    13, 11,
                    16, 13.5,
                    19, 15.5,
                  ],
                  'text-allow-overlap': false,
                  'text-ignore-placement': false,
                }}
                paint={{
                  'text-color': '#fde047',
                  'text-halo-color': '#020617',
                  'text-halo-width': 2.5,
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
                    width: 38,
                    height: 38,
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
                  <IconBuildingWarehouse size={20} />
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
                  <Text fw={700} size="sm" c="teal.9">
                    {departureCoords.nom}
                  </Text>
                  <Text size="xs" c="dimmed">
                    Siège de l'entreprise & base de départ de toute la flotte Mji Safi Connect
                  </Text>
                  <Group gap={6} mt={6}>
                    <Badge color="green" size="xs">
                      v0 (Siège Entreprise & Dépôt Flotte)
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
              Pour afficher les tuiles routières et la vue satellite HD, saisissez votre jeton public obtenu gratuitement sur mapbox.com.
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
              Configuration du Jeton Mapbox
            </Text>
          </Group>
        }
        size="lg"
        radius="md"
      >
        <Stack gap="md">
          <Text size="xs" c="dimmed">
            Pour afficher l'imagerie satellite officielle Mapbox et le cadastre routier sans watermark, utilisez un jeton public Mapbox valide.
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
              Pour vérifier vos autorisations Mapbox :
            </Text>
            <Text size="xs" c="dimmed">
              1. Consultez votre compte sur{' '}
              <a href="https://account.mapbox.com/access-tokens/" target="_blank" rel="noreferrer" style={{ color: '#0ca678', fontWeight: 600 }}>
                account.mapbox.com/access-tokens <IconExternalLink size={11} style={{ verticalAlign: 'middle' }} />
              </a>.
            </Text>
            <Text size="xs" c="dimmed">
              2. Assurez-vous que les scopes <b>styles:read</b>, <b>styles:tiles</b> et <b>tilesets:read</b> sont activés.
            </Text>
          </Box>
        </Stack>
      </Modal>
    </Box>
  );
};

export default MapContainer;
