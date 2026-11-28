import React, { useMemo } from 'react';
import { Source, Layer } from 'react-map-gl/mapbox';
import type { FeatureCollection, LineString, Feature } from 'geojson';
import { useAppStore } from '../store/useAppStore';
import { getPaletteChauffeur } from '../utils/colors';

// Coordonnées du Dépôt Central ULPGL Campus Salomon (061, Goma)
const DEPOT_LATITUDE = -1.65854;
const DEPOT_LONGITUDE = 29.18286;

interface RouteLayerProps {
  geojson?: any | null;
}

const RouteLayer: React.FC<RouteLayerProps> = ({ geojson }) => {
  const { tourneeActive, tourneesMultiActives, vueTourneeSelectionnee } = useAppStore();

  const dataToRender = useMemo(() => {
    if (geojson) return geojson;

    // Déterminer la liste des tournées à afficher sur la carte
    let tourneesAAfficher: any[] = [];
    if (vueTourneeSelectionnee === 'toutes' && tourneesMultiActives && tourneesMultiActives.length > 0) {
      tourneesAAfficher = tourneesMultiActives;
    } else if (vueTourneeSelectionnee && vueTourneeSelectionnee !== 'toutes') {
      const cible = (tourneesMultiActives || []).find((t) => t.id === vueTourneeSelectionnee);
      tourneesAAfficher = cible ? [cible] : (tourneeActive ? [tourneeActive] : []);
    } else if (tourneeActive) {
      tourneesAAfficher = [tourneeActive];
    }

    if (tourneesAAfficher.length === 0) return null;

    const features: Feature<LineString>[] = [];

    tourneesAAfficher.forEach((t, idx) => {
      if (!t.points || t.points.length === 0) return;
      // Si aucun chauffeur n'est affecté à cette tournée (désaffectée), désactiver son tracé sur la carte
      if (!t.chauffeur && !t.chauffeur_id) return;

      const palette = getPaletteChauffeur(idx);
      const coordinates: [number, number][] = [];

      // Point de départ
      coordinates.push([
        t.depot_depart_longitude ?? DEPOT_LONGITUDE,
        t.depot_depart_latitude ?? DEPOT_LATITUDE,
      ]);

      // Points de collecte ordonnés
      const sortedPoints = [...t.points].sort((a, b) => a.ordre - b.ordre);
      sortedPoints.forEach((pt) => {
        if (pt.poubelle) {
          coordinates.push([pt.poubelle.longitude, pt.poubelle.latitude]);
        }
      });

      // Point d'arrivée (Dépôt ou Siège)
      coordinates.push([
        t.depot_arrivee_longitude ?? t.depot_depart_longitude ?? DEPOT_LONGITUDE,
        t.depot_arrivee_latitude ?? t.depot_depart_latitude ?? DEPOT_LATITUDE,
      ]);

      features.push({
        type: 'Feature',
        properties: {
          tournee_id: t.id,
          chauffeur: t.chauffeur?.nom || `Secteur ${idx + 1}`,
          color: palette.color,
          halo: palette.halo,
          distance_totale: t.distance_totale,
          statut: t.statut,
        },
        geometry: {
          type: 'LineString',
          coordinates,
        },
      });
    });

    if (features.length === 0) return null;

    return {
      type: 'FeatureCollection',
      features,
    } as FeatureCollection<LineString>;
  }, [geojson, tourneeActive, tourneesMultiActives, vueTourneeSelectionnee]);

  if (!dataToRender) return null;

  return (
    <Source id="optimal-multi-route-source" type="geojson" data={dataToRender}>
      {/* Halo extérieur contrasté teinté selon le secteur du chauffeur */}
      <Layer
        id="route-casing"
        type="line"
        layout={{
          'line-join': 'round',
          'line-cap': 'round',
        }}
        paint={{
          'line-color': ['get', 'halo'],
          'line-width': 8,
          'line-opacity': 0.7,
        }}
      />
      {/* Ligne principale du trajet optimisé selon la palette de chaque camion */}
      <Layer
        id="route-main"
        type="line"
        layout={{
          'line-join': 'round',
          'line-cap': 'round',
        }}
        paint={{
          'line-color': ['get', 'color'],
          'line-width': 4.5,
          'line-opacity': 0.95,
        }}
      />
    </Source>
  );
};

export default RouteLayer;
