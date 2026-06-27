export interface Lecture {
  id: number;
  remplissage_pct: number;
  batterie_V: number;
  timestamp: string;
  poubelle_id: number;
}

export interface Poubelle {
  id: number;
  nom: string;
  device_id: string;
  latitude: number;
  longitude: number;
  last_lecture?: Lecture;
}

export interface RouteStats {
  total_distance_m: number;
  total_duration_s: number;
}

import type { GeoJSON } from 'geojson';

export interface MapboxTrip {
  geometry: GeoJSON;
  distance: number;
  duration: number;
}

export interface MapboxOptimizationResult {
  trips: MapboxTrip[];
}

export interface OptimizationResponse {
  optimization_result: MapboxOptimizationResult;
  poubelles_a_collecter: string[];
}
