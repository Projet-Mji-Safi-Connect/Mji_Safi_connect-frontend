export type Role = 'admin' | 'chauffeur';
export type EtatPoubelle = 'normale' | 'a_collecter';
export type EtatNoeud = 'actif' | 'inactif' | 'en_panne';
export type StatutTournee = 'planifiee' | 'en_cours' | 'terminee';
export type StatutPoint = 'en_attente' | 'visite' | 'non_collecte';
export type StatutCollecte = 'effectuee' | 'non_effectuee';

export type StatutActiviteChauffeur = 'actif' | 'en_service' | 'en_retard' | 'en_conge' | 'suspendu' | 'abandonne';

export interface Utilisateur {
  id: string;
  nom: string;
  email: string;
  telephone?: string | null;
  role: Role;
  actif: boolean;
  numero_permis?: string | null;
  date_embauche?: string | null;
  statut_activite?: StatutActiviteChauffeur | string | null;
  adresse_residence?: string | null;
  contact_urgence?: string | null;
  nb_retards?: number;
  total_tournees?: number;
  notes_administrateur?: string | null;
}

export interface UtilisateurCreate {
  nom: string;
  email: string;
  telephone?: string;
  mot_de_passe: string;
  role?: Role;
  numero_permis?: string;
  date_embauche?: string;
  statut_activite?: string;
  adresse_residence?: string;
  contact_urgence?: string;
  notes_administrateur?: string;
}

export interface UtilisateurUpdate {
  nom?: string;
  email?: string;
  telephone?: string;
  numero_permis?: string;
  date_embauche?: string;
  statut_activite?: string;
  adresse_residence?: string;
  contact_urgence?: string;
  nb_retards?: number;
  total_tournees?: number;
  notes_administrateur?: string;
  actif?: boolean;
}

export interface NoeudIoT {
  id: string;
  identifiant: string;
  adresse_mac?: string | null;
  version_firmware?: string | null;
  etat: EtatNoeud;
  tension_batterie?: number | null;
  derniere_communication?: string | null;
}

export interface Poubelle {
  id: string;
  bin_id: string;
  code_plaque?: string | null;
  localisation?: string | null;
  latitude: number;
  longitude: number;
  hauteur: number;
  seuil_alerte: number;
  niveau_remplissage: number;
  etat: EtatPoubelle;
  statut_securite?: 'securise' | 'suspicion_vol' | 'en_demenagement' | 'maintenance_requise';
  solde_abonnement?: number;
  abonnement_valide?: boolean;
  telephone_referent?: string | null;
  nom_menage?: string | null;
  tension_batterie?: number | null;
  batterie_pct?: number | null;
  plaque_data_url?: string | null;
  date_installation: string;
  statut_geo?: 'PRE_LOCALISEE' | 'CALIBREE_TERRAIN' | 'LITIGE_POSITION' | string;
  precision_gps_m?: number | null;
  lat_prelocalisation?: number | null;
  lon_prelocalisation?: number | null;
  lat_arret_camion?: number | null;
  lon_arret_camion?: number | null;
  date_calibration?: string | null;
  noeud?: NoeudIoT | null;
}

export interface AlerteSecuriteItem {
  id: string;
  date_alerte: string;
  type_alerte: string;
  distance_ecart_metres?: number | null;
  latitude_relevee?: number | null;
  longitude_relevee?: number | null;
  statut: 'ACTIVE' | 'RESOLUE' | 'CLASSEE';
  details?: string | null;
  poubelle?: {
    id: string;
    bin_id: string;
    code_plaque?: string | null;
    localisation?: string | null;
    statut_securite: string;
    batterie_pct?: number | null;
  } | null;
}

export interface PoubelleCreate {
  bin_id: string;
  code_plaque?: string;
  localisation?: string;
  latitude: number;
  longitude: number;
  hauteur: number;
  seuil_alerte?: number;
  nom_menage?: string;
  telephone_referent?: string;
  noeud: {
    identifiant: string;
    adresse_mac?: string;
    version_firmware?: string;
  };
}

export interface PointCollecte {
  id: string;
  ordre: number;
  distance_depuis_precedent?: number | null;
  statut: StatutPoint;
  poubelle: Poubelle;
}

export interface EtapeTournee {
  poubelle_id: string;
  ordre_passage: number;
  distance_km?: number;
}

export interface Tournee {
  id: string;
  date: string;
  distance_totale?: number | null;
  distance_totale_km?: number | null;
  duree_estimee?: number | null;
  mode_calcul?: string | null;
  statut: StatutTournee;
  heure_debut?: string | null;
  heure_fin?: string | null;
  incidents?: string | null;
  bacs_collectes?: number;
  chauffeur?: Utilisateur | null;
  points: PointCollecte[];
  etapes?: EtapeTournee[];
  depot_depart_latitude?: number | null;
  depot_depart_longitude?: number | null;
  nom_point_depart?: string | null;
  depot_arrivee_latitude?: number;
  depot_arrivee_longitude?: number;
}

export interface TourneeGenererRequest {
  chauffeur_id?: string | null;
  mode?: 'auto' | 'road' | 'haversine';
  depart_latitude?: number | null;
  depart_longitude?: number | null;
  nom_point_depart?: string | null;
  exclure_bacs_en_cours?: boolean;
  poubelle_ids?: string[];
}

export interface TourneeMultiGenererRequest {
  chauffeur_ids: string[];
  mode?: 'auto' | 'road' | 'haversine';
  depart_latitude?: number | null;
  depart_longitude?: number | null;
  nom_point_depart?: string | null;
}

export interface MesureCreate {
  bin_id: string;
  niveau_remplissage: number;
  distance_mesuree?: number;
  tension_batterie?: number;
}

export interface Mesure {
  id: string;
  niveau_remplissage: number;
  distance_mesuree?: number | null;
  tension_batterie?: number | null;
  date_heure: string;
  poubelle_id: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}
