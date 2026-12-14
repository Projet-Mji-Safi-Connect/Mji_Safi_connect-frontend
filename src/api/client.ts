import axios from 'axios';
import type {
  TokenResponse,
  Utilisateur,
  Poubelle,
  PoubelleCreate,
  Tournee,
  TourneeGenererRequest,
  TourneeMultiGenererRequest,
  UtilisateurCreate,
  UtilisateurUpdate,
  MesureCreate,
  Mesure,
  AlerteSecuriteItem,
} from '../types';

export const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour injecter automatiquement le jeton JWT
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('mji_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Intercepteur de réponse pour gérer les sessions expirées
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Éviter de boucler si la tentative était déjà sur /auth/login
      if (!error.config.url.includes('/auth/login')) {
        localStorage.removeItem('mji_token');
        localStorage.removeItem('mji_user');
        window.dispatchEvent(new Event('auth:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

// --- 1. Module Authentification ---
export const authApi = {
  login: async (email: string, mot_de_passe: string): Promise<TokenResponse> => {
    const res = await apiClient.post<TokenResponse>('/auth/login', { email, mot_de_passe });
    return res.data;
  },
  monProfil: async (): Promise<Utilisateur> => {
    const res = await apiClient.get<Utilisateur>('/auth/moi');
    return res.data;
  },
  changerMotDePasse: async (ancien_mot_de_passe: string, nouveau_mot_de_passe: string): Promise<void> => {
    await apiClient.put('/auth/changer-mot-de-passe', { ancien_mot_de_passe, nouveau_mot_de_passe });
  },
};

// --- 2. Module Poubelles ---
export const poubellesApi = {
  lister: async (): Promise<Poubelle[]> => {
    const res = await apiClient.get<Poubelle[]>('/poubelles');
    return res.data;
  },
  listerACollecter: async (): Promise<Poubelle[]> => {
    const res = await apiClient.get<Poubelle[]>('/poubelles/a-collecter');
    return res.data;
  },
  obtenir: async (id: string): Promise<Poubelle> => {
    const res = await apiClient.get<Poubelle>(`/poubelles/${id}`);
    return res.data;
  },
  creer: async (payload: PoubelleCreate): Promise<Poubelle> => {
    const res = await apiClient.post<Poubelle>('/poubelles', payload);
    return res.data;
  },
};

// --- 3. Module Tournées & Optimisation ---
export const tourneesApi = {
  generer: async (payload: TourneeGenererRequest = {}): Promise<Tournee> => {
    const res = await apiClient.post<Tournee>('/tournees/generer', payload);
    return res.data;
  },
  genererMulti: async (payload: TourneeMultiGenererRequest): Promise<Tournee[]> => {
    const res = await apiClient.post<Tournee[]>('/tournees/generer-multi', payload);
    return res.data;
  },
  lister: async (): Promise<Tournee[]> => {
    const res = await apiClient.get<Tournee[]>('/tournees');
    return res.data;
  },
  obtenir: async (id: string): Promise<Tournee> => {
    const res = await apiClient.get<Tournee>(`/tournees/${id}`);
    return res.data;
  },
  assigner: async (id: string, chauffeurId?: string | null): Promise<Tournee> => {
    const res = await apiClient.patch<Tournee>(`/tournees/${id}/assigner`, {
      chauffeur_id: chauffeurId || null,
    });
    return res.data;
  },
  desaffecter: async (id: string): Promise<Tournee> => {
    const res = await apiClient.patch<Tournee>(`/tournees/${id}/desaffecter`);
    return res.data;
  },
  desaffecterLot: async (payload: {
    tournee_ids?: string[];
    chauffeur_ids?: string[];
  }): Promise<{ nb_desaffectees: number; tournees: Tournee[]; avertissements: string[] }> => {
    const res = await apiClient.post<{ nb_desaffectees: number; tournees: Tournee[]; avertissements: string[] }>(
      '/tournees/desaffecter-lot',
      payload
    );
    return res.data;
  },
  affecterLot: async (affectations: { tournee_id: string; chauffeur_id: string }[]): Promise<Tournee[]> => {
    const res = await apiClient.post<Tournee[]>('/tournees/affecter-lot', { affectations });
    return res.data;
  },
  reinitialiser: async (): Promise<{ nb_tournees_supprimees: number; message: string }> => {
    const res = await apiClient.delete<{ nb_tournees_supprimees: number; message: string }>(
      '/tournees/reinitialiser'
    );
    return res.data;
  },
};

// --- 4. Module Utilisateurs (Chauffeurs / Gestionnaires) ---
export const utilisateursApi = {
  lister: async (): Promise<Utilisateur[]> => {
    const res = await apiClient.get<Utilisateur[]>('/utilisateurs');
    return res.data;
  },
  creer: async (payload: UtilisateurCreate): Promise<Utilisateur> => {
    const res = await apiClient.post<Utilisateur>('/utilisateurs', payload);
    return res.data;
  },
  modifier: async (id: string, payload: UtilisateurUpdate): Promise<Utilisateur> => {
    const res = await apiClient.patch<Utilisateur>(`/utilisateurs/${id}`, payload);
    return res.data;
  },
  desactiver: async (id: string): Promise<Utilisateur> => {
    const res = await apiClient.patch<Utilisateur>(`/utilisateurs/${id}/desactiver`);
    return res.data;
  },
  supprimer: async (id: string): Promise<void> => {
    await apiClient.delete(`/utilisateurs/${id}`);
  },
};

// --- 5. Module Mesures IoT (Simulation directe depuis l'interface) ---
export const mesuresApi = {
  simuler: async (payload: MesureCreate, apiKey = 'change-moi-cle-passerelle'): Promise<Mesure> => {
    const res = await apiClient.post<Mesure>('/mesures', payload, {
      headers: {
        'X-API-Key': apiKey,
      },
    });
    return res.data;
  },
};

// --- 6. Module Sécurité, Recalibrage & Alertes ---
export const securiteApi = {
  listerAlertes: async (): Promise<AlerteSecuriteItem[]> => {
    const res = await apiClient.get<AlerteSecuriteItem[]>('/securite/alertes');
    return res.data;
  },
  resoudreAlerte: async (id: string, notes?: string): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.post<{ success: boolean; message: string }>(
      `/securite/alertes/${id}/resoudre`,
      null,
      { params: { notes } }
    );
    return res.data;
  },
  declarerDemenagement: async (
    poubelleId: string,
    payload: { motif: string; nouvelle_latitude?: number; nouvelle_longitude?: number }
  ): Promise<any> => {
    const res = await apiClient.post(`/securite/poubelles/${poubelleId}/demenagement`, payload);
    return res.data;
  },
  scanRestitution: async (payload: {
    code_plaque: string;
    latitude: number;
    longitude: number;
    tournee_id?: string;
  }): Promise<any> => {
    const res = await apiClient.post('/securite/scan-restitution', {
      code_ou_id: payload.code_plaque,
      latitude: payload.latitude,
      longitude: payload.longitude,
    });
    return res.data;
  },
};
