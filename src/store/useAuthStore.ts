import { create } from 'zustand';
import { authApi } from '../api/client';
import type { Utilisateur } from '../types';

interface AuthState {
  token: string | null;
  user: Utilisateur | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (email: string, mot_de_passe: string) => Promise<boolean>;
  logout: () => void;
  loadProfile: () => Promise<void>;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

const initialToken = localStorage.getItem('mji_token');
let initialUser: Utilisateur | null = null;
try {
  const savedUser = localStorage.getItem('mji_user');
  if (savedUser) initialUser = JSON.parse(savedUser);
} catch {
  initialUser = null;
}

export const useAuthStore = create<AuthState>((set, get) => {
  // Écouter l'événement d'expiration de session émis par l'intercepteur Axios
  if (typeof window !== 'undefined') {
    window.addEventListener('auth:unauthorized', () => {
      get().logout();
    });
  }

  return {
    token: initialToken,
    user: initialUser,
    isAuthenticated: !!initialToken,
    isLoading: false,
    error: null,

    login: async (email: string, mot_de_passe: string) => {
      set({ isLoading: true, error: null });
      try {
        const tokenData = await authApi.login(email, mot_de_passe);
        const token = tokenData.access_token;
        localStorage.setItem('mji_token', token);

        set({ token, isAuthenticated: true });

        // Charger le profil utilisateur
        const profile = await authApi.monProfil();
        localStorage.setItem('mji_user', JSON.stringify(profile));

        set({ user: profile, isLoading: false });
        return true;
      } catch (err: any) {
        const msg =
          err.response?.data?.detail ||
          err.message ||
          'Échec de la connexion. Vérifiez vos identifiants.';
        set({ error: msg, isLoading: false, isAuthenticated: false });
        throw err;
      }
    },

    logout: () => {
      localStorage.removeItem('mji_token');
      localStorage.removeItem('mji_user');
      set({
        token: null,
        user: null,
        isAuthenticated: false,
        error: null,
      });
    },

    loadProfile: async () => {
      const token = get().token;
      if (!token) return;

      try {
        const profile = await authApi.monProfil();
        localStorage.setItem('mji_user', JSON.stringify(profile));
        set({ user: profile, isAuthenticated: true });
      } catch {
        get().logout();
      }
    },

    checkAuth: async () => {
      await get().loadProfile();
    },

    clearError: () => set({ error: null }),
  };
});
