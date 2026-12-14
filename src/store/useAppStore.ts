import { create } from 'zustand';
import {
  poubellesApi,
  tourneesApi,
  utilisateursApi,
  mesuresApi,
} from '../api/client';
import type {
  Poubelle,
  Tournee,
  Utilisateur,
  PoubelleCreate,
  TourneeGenererRequest,
  TourneeMultiGenererRequest,
  UtilisateurCreate,
  UtilisateurUpdate,
  MesureCreate,
} from '../types';

interface AppState {
  poubelles: Poubelle[];
  poubellesACollecter: Poubelle[];
  tournees: Tournee[];
  tourneeActive: Tournee | null;
  tourneesMultiActives: Tournee[];
  vueTourneeSelectionnee: string | 'toutes';
  chauffeurs: Utilisateur[];
  selectedPoubelle: Poubelle | null;
  selectedChauffeur: Utilisateur | null;
  filtreEtat: 'tous' | 'a_collecter';
  coordonneesEntreprise: { latitude: number; longitude: number; nom: string } | null;

  // États pour l'expérience et le design Google Maps
  sidebarTab: 'tournee' | 'bacs' | 'historique' | 'equipe' | 'alertes';
  searchQuery: string;
  mapStyleType: 'satellite' | 'streets';
  mapFlyToTarget: { latitude: number; longitude: number; zoom?: number } | null;
  modeViseeParcelle: boolean;
  coordonneesVisees: { latitude: number; longitude: number } | null;

  isLoadingPoubelles: boolean;
  isLoadingTournee: boolean;
  isLoadingChauffeurs: boolean;
  actionMessage: { type: 'success' | 'error'; text: string } | null;

  fetchPoubelles: () => Promise<void>;
  actualiserDonnees: () => Promise<number>;
  fetchTournees: () => Promise<void>;
  fetchChauffeurs: () => Promise<void>;
  genererTournee: (options?: TourneeGenererRequest) => Promise<boolean>;
  genererTourneesMulti: (options: TourneeMultiGenererRequest) => Promise<boolean>;
  setCoordonneesEntreprise: (coords: { latitude: number; longitude: number; nom: string } | null) => void;
  assignerTournee: (tourneeId: string, chauffeurId?: string | null) => Promise<boolean>;
  desaffecterTournee: (tourneeId: string) => Promise<boolean>;
  desaffecterFlotte: (tourneeIds?: string[]) => Promise<boolean>;
  desaffecterChauffeurTotal: (chauffeurId: string) => Promise<boolean>;
  affecterFlotte: (affectations: { tournee_id: string; chauffeur_id: string }[]) => Promise<boolean>;
  reinitialiserTournees: () => Promise<boolean>;
  creerPoubelle: (payload: PoubelleCreate) => Promise<boolean>;
  creerChauffeur: (payload: UtilisateurCreate) => Promise<boolean>;
  modifierChauffeur: (id: string, payload: UtilisateurUpdate) => Promise<boolean>;
  supprimerChauffeur: (id: string) => Promise<boolean>;
  simulerMesure: (payload: MesureCreate) => Promise<boolean>;

  setSidebarTab: (tab: 'tournee' | 'bacs' | 'historique' | 'equipe' | 'alertes') => void;
  setSearchQuery: (query: string) => void;
  setMapStyleType: (style: 'satellite' | 'streets') => void;
  setMapFlyToTarget: (target: { latitude: number; longitude: number; zoom?: number } | null) => void;
  setModeViseeParcelle: (actif: boolean) => void;
  setCoordonneesVisees: (coords: { latitude: number; longitude: number } | null) => void;

  setSelectedPoubelle: (poubelle: Poubelle | null) => void;
  setSelectedChauffeur: (chauffeur: Utilisateur | null) => void;
  setTourneeActive: (tournee: Tournee | null) => void;
  setTourneesMultiActives: (tournees: Tournee[]) => void;
  setVueTourneeSelectionnee: (selection: string | 'toutes') => void;
  setFiltreEtat: (filtre: 'tous' | 'a_collecter') => void;
  clearActionMessage: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  poubelles: [],
  poubellesACollecter: [],
  tournees: [],
  tourneeActive: null,
  tourneesMultiActives: [],
  vueTourneeSelectionnee: 'toutes',
  chauffeurs: [],
  selectedPoubelle: null,
  selectedChauffeur: null,
  filtreEtat: 'tous',
  coordonneesEntreprise: {
    latitude: -1.65854,
    longitude: 29.18286,
    nom: 'Campus Salomon (ULPGL) — Faculté des Sciences et Technologies Appliquées (061, Goma)',
  },

  sidebarTab: 'tournee',
  searchQuery: '',
  mapStyleType: 'satellite',
  mapFlyToTarget: null,
  modeViseeParcelle: false,
  coordonneesVisees: null,

  setSidebarTab: (tab) => set({ sidebarTab: tab }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setMapStyleType: (style) => set({ mapStyleType: style }),
  setMapFlyToTarget: (target) => set({ mapFlyToTarget: target }),
  setModeViseeParcelle: (actif) => set({ modeViseeParcelle: actif }),
  setCoordonneesVisees: (coords) => set({ coordonneesVisees: coords }),

  isLoadingPoubelles: false,
  isLoadingTournee: false,
  isLoadingChauffeurs: false,
  actionMessage: null,

  fetchPoubelles: async () => {
    set({ isLoadingPoubelles: true });
    try {
      const toutes = await poubellesApi.lister();
      const pbArray = Array.isArray(toutes) ? toutes : [];
      const aCollecter = pbArray.filter((p) => p.niveau_remplissage >= (p.seuil_alerte ?? 80));
      set({
        poubelles: pbArray,
        poubellesACollecter: aCollecter,
        isLoadingPoubelles: false,
      });
    } catch (err: any) {
      console.error('Erreur chargement poubelles:', err);
      set({ isLoadingPoubelles: false });
    }
  },

  actualiserDonnees: async () => {
    const t0 = performance.now();
    try {
      const [toutes, tournees, users] = await Promise.all([
        poubellesApi.lister(),
        tourneesApi.lister().catch(() => []),
        utilisateursApi.lister().catch(() => []),
      ]);

      const pbArray = Array.isArray(toutes) ? toutes : [];
      const aCollecter = pbArray.filter((p) => p.niveau_remplissage >= (p.seuil_alerte ?? 80));
      const tourneesArray = Array.isArray(tournees) ? tournees : [];
      const usersArray = Array.isArray(users) ? users : [];
      const chauffeurs = usersArray.filter((u) => u.role === 'chauffeur' && u.actif);

      set({
        poubelles: pbArray,
        poubellesACollecter: aCollecter,
        tournees: tourneesArray,
        tourneeActive: get().tourneeActive
          ? tourneesArray.find((t) => t.id === get().tourneeActive?.id) || tourneesArray[0] || null
          : (tourneesArray[0] || null),
        chauffeurs,
      });

      return Math.round(performance.now() - t0);
    } catch (err: any) {
      console.error('Erreur actualisation rapide:', err);
      return Math.round(performance.now() - t0);
    }
  },

  fetchTournees: async () => {
    try {
      const liste = await tourneesApi.lister();
      const tourneesArray = Array.isArray(liste) ? liste : [];
      const actives = tourneesArray.filter(
        (t) => t.statut === 'planifiee' || t.statut === 'en_cours'
      );
      set({
        tournees: tourneesArray,
        tourneeActive: get().tourneeActive || (tourneesArray.length > 0 ? tourneesArray[0] : null),
        tourneesMultiActives: actives.length > 0 ? actives : (get().tourneeActive ? [get().tourneeActive!] : []),
      });
    } catch (err: any) {
      console.error('Erreur chargement tournées:', err);
      set({ tournees: [] });
    }
  },

  fetchChauffeurs: async () => {
    set({ isLoadingChauffeurs: true });
    try {
      const users = await utilisateursApi.lister();
      const usersArray = Array.isArray(users) ? users : [];
      const chauffeurs = usersArray.filter((u) => u.role === 'chauffeur' && u.actif);
      set({ chauffeurs, isLoadingChauffeurs: false });
    } catch (err: any) {
      console.error('Erreur chargement chauffeurs:', err);
      set({ chauffeurs: [], isLoadingChauffeurs: false });
    }
  },

  setCoordonneesEntreprise: (coords) => set({ coordonneesEntreprise: coords }),

  genererTournee: async (options: TourneeGenererRequest = {}) => {
    set({ isLoadingTournee: true, actionMessage: null });
    try {
      const nouvelleTournee = await tourneesApi.generer(options);

      set((state) => ({
        tourneeActive: nouvelleTournee,
        tournees: [nouvelleTournee, ...state.tournees],
        isLoadingTournee: false,
        actionMessage: {
          type: 'success',
          text: `Tournée générée avec succès (${nouvelleTournee.distance_totale ?? 0} km, départ: ${nouvelleTournee.nom_point_depart || 'Siège Entreprise'})`,
        },
      }));

      // Rafraîchir les poubelles
      get().fetchPoubelles();
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Erreur lors de la génération de la tournée';
      set({
        isLoadingTournee: false,
        actionMessage: { type: 'error', text: msg },
      });
      return false;
    }
  },

  genererTourneesMulti: async (options: TourneeMultiGenererRequest) => {
    set({ isLoadingTournee: true, actionMessage: null });
    try {
      const nouvellesTournees = await tourneesApi.genererMulti(options);
      const tourneesArray = Array.isArray(nouvellesTournees) ? nouvellesTournees : [];
      set((state) => ({
        tourneesMultiActives: tourneesArray,
        tourneeActive: tourneesArray[0] || state.tourneeActive,
        vueTourneeSelectionnee: 'toutes',
        tournees: [...tourneesArray, ...state.tournees],
        isLoadingTournee: false,
        actionMessage: {
          type: 'success',
          text: `✅ ${tourneesArray.length} tournées VRP créées avec succès (${tourneesArray.reduce((acc, t) => acc + (t.points?.length || 0), 0)} bacs répartis équitablement).`,
        },
      }));

      // Rafraîchir les poubelles
      get().fetchPoubelles();
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Erreur lors de la génération multi-véhicules';
      set({
        isLoadingTournee: false,
        actionMessage: { type: 'error', text: msg },
      });
      return false;
    }
  },

  assignerTournee: async (tourneeId: string, chauffeurId?: string | null) => {
    set({ isLoadingTournee: true, actionMessage: null });
    try {
      const tourneeMaj = await tourneesApi.assigner(tourneeId, chauffeurId);
      set((state) => ({
        tourneeActive: state.tourneeActive?.id === tourneeId ? tourneeMaj : state.tourneeActive,
        tourneesMultiActives: state.tourneesMultiActives.map((t) =>
          t.id === tourneeId ? tourneeMaj : t
        ),
        tournees: state.tournees.map((t) => (t.id === tourneeId ? tourneeMaj : t)),
        isLoadingTournee: false,
        actionMessage: {
          type: 'success',
          text: tourneeMaj.chauffeur
            ? `Tournée assignée avec succès au chauffeur ${tourneeMaj.chauffeur.nom}.`
            : 'Affectation du chauffeur réinitialisée.',
        },
      }));
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Erreur lors de l'assignation du chauffeur";
      set({
        isLoadingTournee: false,
        actionMessage: { type: 'error', text: msg },
      });
      return false;
    }
  },

  desaffecterTournee: async (tourneeId: string) => {
    set({ isLoadingTournee: true, actionMessage: null });
    try {
      const tourneeMaj = await tourneesApi.desaffecter(tourneeId);
      set((state) => ({
        tourneeActive: state.tourneeActive?.id === tourneeId ? tourneeMaj : state.tourneeActive,
        tourneesMultiActives: state.tourneesMultiActives.map((t) =>
          t.id === tourneeId ? tourneeMaj : t
        ),
        tournees: state.tournees.map((t) => (t.id === tourneeId ? tourneeMaj : t)),
        isLoadingTournee: false,
        actionMessage: {
          type: 'success',
          text: 'Chauffeur désaffecté avec succès. La tournée est prête pour une nouvelle attribution.',
        },
      }));
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Erreur lors de la désaffectation du chauffeur';
      set({
        isLoadingTournee: false,
        actionMessage: { type: 'error', text: msg },
      });
      return false;
    }
  },

  desaffecterFlotte: async (tourneeIds?: string[]) => {
    set({ isLoadingTournee: true, actionMessage: null });
    try {
      const targetIds =
        tourneeIds && tourneeIds.length > 0
          ? tourneeIds
          : get().tourneesMultiActives.map((t) => t.id);

      if (targetIds.length === 0) {
        set({
          isLoadingTournee: false,
          actionMessage: { type: 'error', text: 'Aucune tournée active à désaffecter.' },
        });
        return false;
      }

      const res = await tourneesApi.desaffecterLot({ tournee_ids: targetIds });
      const majMap = new Map(res.tournees.map((t) => [t.id, t]));

      set((state) => ({
        tourneeActive:
          state.tourneeActive && majMap.has(state.tourneeActive.id)
            ? majMap.get(state.tourneeActive.id)!
            : state.tourneeActive,
        tourneesMultiActives: state.tourneesMultiActives.map((t) =>
          majMap.has(t.id) ? majMap.get(t.id)! : t
        ),
        tournees: state.tournees.map((t) => (majMap.has(t.id) ? majMap.get(t.id)! : t)),
        isLoadingTournee: false,
        actionMessage: {
          type: 'success',
          text: `Flotte désaffectée : ${res.nb_desaffectees} tournée(s) réinitialisée(s) avec succès.`,
        },
      }));
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Erreur lors de la désaffectation de la flotte';
      set({
        isLoadingTournee: false,
        actionMessage: { type: 'error', text: msg },
      });
      return false;
    }
  },

  desaffecterChauffeurTotal: async (chauffeurId: string) => {
    set({ isLoadingTournee: true, actionMessage: null });
    try {
      const res = await tourneesApi.desaffecterLot({ chauffeur_ids: [chauffeurId] });
      const majMap = new Map(res.tournees.map((t) => [t.id, t]));

      set((state) => ({
        tourneeActive:
          state.tourneeActive && majMap.has(state.tourneeActive.id)
            ? majMap.get(state.tourneeActive.id)!
            : state.tourneeActive,
        tourneesMultiActives: state.tourneesMultiActives.map((t) =>
          majMap.has(t.id) ? majMap.get(t.id)! : t
        ),
        tournees: state.tournees.map((t) => (majMap.has(t.id) ? majMap.get(t.id)! : t)),
        isLoadingTournee: false,
        actionMessage: {
          type: 'success',
          text: `Chauffeur libéré : ${res.nb_desaffectees} tournée(s) planifiée(s) désaffectée(s).`,
        },
      }));
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Erreur lors de la désaffectation du chauffeur';
      set({
        isLoadingTournee: false,
        actionMessage: { type: 'error', text: msg },
      });
      return false;
    }
  },

  affecterFlotte: async (affectations: { tournee_id: string; chauffeur_id: string }[]) => {
    set({ isLoadingTournee: true, actionMessage: null });
    try {
      const tourneesMaj = await tourneesApi.affecterLot(affectations);
      const majMap = new Map(tourneesMaj.map((t) => [t.id, t]));

      set((state) => ({
        tourneeActive:
          state.tourneeActive && majMap.has(state.tourneeActive.id)
            ? majMap.get(state.tourneeActive.id)!
            : state.tourneeActive,
        tourneesMultiActives: state.tourneesMultiActives.map((t) =>
          majMap.has(t.id) ? majMap.get(t.id)! : t
        ),
        tournees: state.tournees.map((t) => (majMap.has(t.id) ? majMap.get(t.id)! : t)),
        isLoadingTournee: false,
        actionMessage: {
          type: 'success',
          text: `${tourneesMaj.length} tournée(s) réaffectée(s) avec succès.`,
        },
      }));
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Erreur lors de l'affectation par lot";
      set({
        isLoadingTournee: false,
        actionMessage: { type: 'error', text: msg },
      });
      return false;
    }
  },

  reinitialiserTournees: async () => {
    set({ isLoadingTournee: true, actionMessage: null });
    try {
      const res = await tourneesApi.reinitialiser();
      set({
        tournees: [],
        tourneeActive: null,
        tourneesMultiActives: [],
        vueTourneeSelectionnee: 'toutes',
        isLoadingTournee: false,
        actionMessage: {
          type: 'success',
          text: res.message || 'Tournées réinitialisées avec succès.',
        },
      });
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Erreur lors de la réinitialisation des tournées';
      set({
        isLoadingTournee: false,
        actionMessage: { type: 'error', text: msg },
      });
      return false;
    }
  },

  creerPoubelle: async (payload: PoubelleCreate) => {
    try {
      await poubellesApi.creer(payload);
      set({
        actionMessage: {
          type: 'success',
          text: `Poubelle ${payload.bin_id} enregistrée avec succès.`,
        },
      });
      await get().fetchPoubelles();
      return true;
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      const text = typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
        ? detail.map((d: any) => d.msg || d).join(', ')
        : 'Erreur lors de la création de la poubelle';
      set({ actionMessage: { type: 'error', text } });
      throw new Error(text);
    }
  },

  creerChauffeur: async (payload: UtilisateurCreate) => {
    try {
      await utilisateursApi.creer({ ...payload, role: 'chauffeur' });
      set({
        actionMessage: {
          type: 'success',
          text: `Compte chauffeur ${payload.nom} créé avec succès.`,
        },
      });
      await get().fetchChauffeurs();
      return true;
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      const text = typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
        ? detail.map((d: any) => d.msg || d).join(', ')
        : 'Erreur lors de la création du chauffeur';
      set({ actionMessage: { type: 'error', text } });
      throw new Error(text);
    }
  },

  modifierChauffeur: async (id: string, payload: UtilisateurUpdate) => {
    try {
      const maj = await utilisateursApi.modifier(id, payload);
      set((state) => ({
        chauffeurs: state.chauffeurs.map((c) => (c.id === id ? maj : c)),
        selectedChauffeur: state.selectedChauffeur?.id === id ? maj : state.selectedChauffeur,
        actionMessage: {
          type: 'success',
          text: `Fiche de ${maj.nom} mise à jour avec succès.`,
        },
      }));
      await get().fetchChauffeurs();
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Erreur lors de la mise à jour du chauffeur';
      set({ actionMessage: { type: 'error', text: msg } });
      return false;
    }
  },

  supprimerChauffeur: async (id: string) => {
    try {
      await utilisateursApi.supprimer(id);
      set((state) => ({
        chauffeurs: state.chauffeurs.filter((c) => c.id !== id),
        selectedChauffeur: state.selectedChauffeur?.id === id ? null : state.selectedChauffeur,
        actionMessage: {
          type: 'success',
          text: 'Chauffeur supprimé avec succès.',
        },
      }));
      await get().fetchChauffeurs();
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Erreur lors de la suppression du chauffeur';
      set({ actionMessage: { type: 'error', text: msg } });
      return false;
    }
  },

  simulerMesure: async (payload: MesureCreate) => {
    try {
      await mesuresApi.simuler(payload);
      set({
        actionMessage: {
          type: 'success',
          text: `Mesure envoyée pour ${payload.bin_id} (${payload.niveau_remplissage}%).`,
        },
      });
      await get().fetchPoubelles();
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Erreur lors de l'envoi de la mesure";
      set({ actionMessage: { type: 'error', text: msg } });
      return false;
    }
  },

  setSelectedPoubelle: (poubelle) => set({ selectedPoubelle: poubelle }),
  setSelectedChauffeur: (chauffeur) => set({ selectedChauffeur: chauffeur }),
  setTourneeActive: (tournee) => set({ tourneeActive: tournee }),
  setTourneesMultiActives: (tournees) => set({ tourneesMultiActives: tournees }),
  setVueTourneeSelectionnee: (selection) => set({ vueTourneeSelectionnee: selection }),
  setFiltreEtat: (filtre) => set({ filtreEtat: filtre }),
  clearActionMessage: () => set({ actionMessage: null }),
}));
