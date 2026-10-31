import React from 'react';
import { Source, Layer } from 'react-map-gl/mapbox';
import type { FeatureCollection, LineString } from 'geojson';
import { useAppStore } from '../store/useAppStore';

// Coordonnées du Dépôt ULPGL
const DEPOT_LATITUDE = -1.6792;
const DEPOT_LONGITUDE = 29.2228;

interface RouteLayerProps {
  geojson?: any | null;
}

const RouteLayer: React.FC<RouteLayerProps> = ({ geojson }) => {
  const { tourneeActive } = useAppStore();

  // Si du GeoJSON direct est fourni en props, on l'utilise
  let dataToRender: any = geojson;

  // Sinon, si une tournée active existe avec des points ordonnés,
  // nous générons un GeoJSON LineString reliant Dépôt -> Point 1 -> ... -> Point n -> Dépôt
  if (!dataToRender && tourneeActive && tourneeActive.points && tourneeActive.points.length > 0) {
    const coordinates: [number, number][] = [];

    // Point de départ : Dépôt
    coordinates.push([
      tourneeActive.depot_depart_longitude ?? DEPOT_LONGITUDE,
      tourneeActive.depot_depart_latitude ?? DEPOT_LATITUDE,
    ]);

    // Points de collecte ordonnés
    const sortedPoints = [...tourneeActive.points].sort((a, b) => a.ordre - b.ordre);
    sortedPoints.forEach((pt) => {
      if (pt.poubelle) {
        coordinates.push([pt.poubelle.longitude, pt.poubelle.latitude]);
      }
    });

    // Retour au dépôt d'arrivée
    coordinates.push([
      tourneeActive.depot_arrivee_longitude ?? DEPOT_LONGITUDE,
      tourneeActive.depot_arrivee_latitude ?? DEPOT_LATITUDE,
    ]);

    dataToRender = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            tournee_id: tourneeActive.id,
            distance_totale: tourneeActive.distance_totale,
            statut: tourneeActive.statut,
          },
          geometry: {
            type: 'LineString',
            coordinates,
          },
        },
      ],
    } as FeatureCollection<LineString>;
  }

  if (!dataToRender) return null;

  return (
    <Source id="optimal-route-source" type="geojson" data={dataToRender}>
      {/* Halo extérieur pour visibilité contrastée sur fond satellite/carte */}
      <Layer
        id="route-casing"
        type="line"
        layout={{
          'line-join': 'round',
          'line-cap': 'round',
        }}
        paint={{
          'line-color': '#0d5c3a',
          'line-width': 8,
          'line-opacity': 0.6,
        }}
      />
      {/* Ligne principale du trajet optimisé Mji Safi Connect */}
      <Layer
        id="route-main"
        type="line"
        layout={{
          'line-join': 'round',
          'line-cap': 'round',
        }}
        paint={{
          'line-color': '#20c997',
          'line-width': 4.5,
          'line-opacity': 0.95,
        }}
      />
    </Source>
  );
};

export default RouteLayer;
