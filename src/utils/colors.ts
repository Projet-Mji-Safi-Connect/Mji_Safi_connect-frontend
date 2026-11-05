export interface ChauffeurPaletteItem {
  color: string;
  halo: string;
  badgeBg: string;
  badgeText: string;
  nomSecteur: string;
}

export const PALETTE_CHAUFFEURS: ChauffeurPaletteItem[] = [
  { color: '#10b981', halo: '#064e3b', badgeBg: '#d1fae5', badgeText: '#065f46', nomSecteur: 'Secteur 1 (Vert Émeraude)' },
  { color: '#2563eb', halo: '#1e3a8a', badgeBg: '#dbeafe', badgeText: '#1e40af', nomSecteur: 'Secteur 2 (Bleu Royal)' },
  { color: '#f59e0b', halo: '#78350f', badgeBg: '#fef3c7', badgeText: '#92400e', nomSecteur: 'Secteur 3 (Ambre / Orange)' },
  { color: '#8b5cf6', halo: '#4c1d95', badgeBg: '#ede9fe', badgeText: '#5b21b6', nomSecteur: 'Secteur 4 (Violet)' },
  { color: '#ec4899', halo: '#831843', badgeBg: '#fce7f3', badgeText: '#9d174d', nomSecteur: 'Secteur 5 (Rose Vif)' },
  { color: '#06b6d4', halo: '#164e63', badgeBg: '#cffafe', badgeText: '#155e75', nomSecteur: 'Secteur 6 (Cyan)' },
  { color: '#eab308', halo: '#713f12', badgeBg: '#fef9c3', badgeText: '#854d0e', nomSecteur: 'Secteur 7 (Jaune Doré)' },
  { color: '#6366f1', halo: '#312e81', badgeBg: '#e0e7ff', badgeText: '#3730a3', nomSecteur: 'Secteur 8 (Indigo)' },
];

export const getPaletteChauffeur = (index: number): ChauffeurPaletteItem => {
  return PALETTE_CHAUFFEURS[index % PALETTE_CHAUFFEURS.length];
};
