# 🗑️ Mji Safi Connect — Frontend

> **Plateforme IoT & SIG de Gestion Intelligente et d'Optimisation des Déchets Urbains à Goma (Nord-Kivu, RD Congo)**

[![React](https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Mapbox GL](https://img.shields.io/badge/Mapbox_GL-3.16-000000?style=for-the-badge&logo=mapbox&logoColor=white)](https://www.mapbox.com/)
[![Mantine](https://img.shields.io/badge/Mantine-8.3-339AF0?style=for-the-badge&logo=mantine&logoColor=white)](https://mantine.dev/)
[![Zustand](https://img.shields.io/badge/Zustand-5.0-orange?style=for-the-badge)](https://github.com/pmndrs/zustand)
[![Axios](https://img.shields.io/badge/Axios-1.13-5A29E4?style=for-the-badge&logo=axios&logoColor=white)](https://axios-http.com/)

---

## 📋 Table des matières

1. [🌍 Vision & Contexte du Projet](#-vision--contexte-du-projet)
2. [✨ Écosystème & Fonctionnalités Clés](#-écosystème--fonctionnalités-clés)
   - [🖥️ 1. Tableau de Bord d'Administration & Supervision (`/`)](#1-tableau-de-bord-dadministration--supervision-)
   - [🚚 2. Application Mobile Chauffeur Terrain (`/chauffeur`)](#2-application-mobile-chauffeur-terrain-chauffeur)
   - [📱 3. Portail Public Citoyen via QR Code (`/bac/:code`)](#3-portail-public-citoyen-via-qr-code-baccode)
3. [🏗️ Architecture Technique](#-architecture-technique)
4. [🛠️ Stack Technologique](#-stack-technologique)
5. [📁 Structure Détaillée du Projet](#-structure-détaillée-du-projet)
6. [🔌 Intégration API & Modèle de Données](#-intégration-api--modèle-de-données)
7. [⚙️ Configuration & Variables d'Environnement](#-configuration--variables-denvironnement)
8. [🚀 Installation & Démarrage Rapide](#-installation--démarrage-rapide)
9. [🧪 Qualité du Code & Compilation](#-qualité-du-code--compilation)
10. [👥 Auteur & Cadre Académique](#-auteur--cadre-académique)

---

## 🌍 Vision & Contexte du Projet

Dans les agglomérations à forte densité comme la ville de **Goma** (RDC), la collecte traditionnelle des déchets fait face à des défis majeurs : ramassage à l'aveugle de bacs à moitié vides, débordement anarchique de poubelles provoquant des risques sanitaires, surconsommation de carburant des camions de collecte et manque de traçabilité.

**Mji Safi Connect** (« *Ville Propre Connectée* » en Swahili) apporte une solution concrète combinant **l'Internet des Objets (IoT)**, les **Systèmes d'Information Géographique (SIG)** et les **algorithmes d'optimisation opérationnelle** :
- 📡 **Télémétrie en temps réel** : surveillance constante du niveau de remplissage, de la tension de batterie et de la position GPS des bacs.
- 🚛 **Optimisation des tournées** : génération dynamique d'itinéraires de collecte pour les poubelles critiques ($\ge 80\%$) via le moteur de routage Mapbox, réduisant drastiquement le kilométrage et le temps de trajet.
- 🚨 **Sécurité & Télésurveillance anti-vol** : géofencing automatique détectant tout déplacement suspect ou acte de vandalisme d'un bac hors de sa zone assignée.
- 👥 **Inclusion citoyenne** : plaques signalétiques découpées au laser avec QR Code pour permettre aux habitants de consulter l'état d'un bac et de signaler tout problème.

---

## ✨ Écosystème & Fonctionnalités Clés

L'application frontend intègre trois interfaces complémentaires adaptées aux différents acteurs de la chaîne de gestion :

### 1. Tableau de Bord d'Administration & Supervision (`/`)
*Réservé aux régulateurs municipaux et gestionnaires de collecte (authentification JWT).*
- **Cartographie interactive Mapbox GL** :
  - Centrage dynamique sur la ville de Goma avec affichage des limites communales (Karisimbi, Goma).
  - Marqueurs interactifs stylisés (`BinMarker`) avec code couleur instantané :
    - 🟢 **Vert** : Remplissage normal ($< 50\%$)
    - 🟠 **Orange** : Vigilance ($50\% - 79\%$)
    - 🔴 **Rouge clignotant** : Seuil critique ($\ge 80\%$), collecte requise d'urgence.
  - Tracé dynamique de la tournée optimale en GeoJSON (`RouteLayer`) avec points d'arrêt numérotés et marqueur du dépôt de départ.
- **Panneau latéral de contrôle multi-onglets** :
  - **Onglet Poubelles** : recherche textuelle instantanée, filtrage par statut de remplissage, centrage sur la carte, génération de QR Code laser, déclenchement de déplacement ou simulation de capteur.
  - **Onglet Tournées** : calcul automatique d'itinéraire optimal avec sélection du point de départ (siège de l'entreprise ou GPS de l'opérateur), estimation précise de la distance (km) et de la durée (min), assignation d'un chauffeur et accès direct au débriefing.
  - **Onglet Chauffeurs** : gestion de la flotte de conducteurs, statuts en temps réel (*Disponible*, *En tournée*, *En pause*), appel téléphonique direct, assignation de véhicule et historique des performances.
  - **Onglet Sécurité** : journal d'alertes en direct pour tout bac subissant un déplacement anormal (delta GPS), avec bouton d'acquittement et de résolution immédiate.
- **En-tête de pilotage (`Header`)** : compteurs synthétiques (bacs totaux, critiques, actifs), boutons d'action rapide (+ Poubelle, + Chauffeur, Simuler mesure, Basculer filtres, Rafraîchissement forcé) et menu profil avec déconnexion.

### 2. Application Mobile Chauffeur Terrain (`/chauffeur`)
*Conçue spécifiquement pour les terminaux mobiles et tablettes des conducteurs de camions.*
- Interface tactile épurée adaptée aux environnements de conduite.
- Localisation GPS en direct du véhicule sur le réseau routier de Goma.
- Feuille de route ordonnée étape par étape avec nom des rues, quartiers et volume à collecter.
- Bouton d'action à grand contraste **« Valider le ramassage »** vidant virtuellement le bac et réinitialisant son taux à $0\%$.
- Synchronisation ascendante automatique toutes les 4 secondes vers le poste de commande.

### 3. Portail Public Citoyen via QR Code (`/bac/:code`)
*Accessible à tout citoyen scannant le QR Code gravé sur un bac dans la ville.*
- Visualisation instantanée de l'état du bac (nom, quartier, niveau de remplissage actuel).
- Formulaire d'alerte citoyenne (bac endommagé, déchets aux abords, odeurs anormales).
- Fiches éducatives et sensibilisation au tri sélectif et aux gestes écocitoyens.

---

## 🏗️ Architecture Technique

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            FRONTEND REACT 19 (SPA)                          │
│                                                                             │
│  ┌─────────────────────────┐  ┌──────────────────────────────────────────┐  │
│  │   Pages & Routing       │  │             Layout & Composants          │  │
│  │   • Admin Dashboard (/) │  │  • Header (KPIs, Actions Rapides)        │  │
│  │   • Mobile (/chauffeur) │  │  • Sidebar (Bacs, Tournées, Flotte, GPS) │  │
│  │   • Public (/bac/:code) │  │  • MapContainer (Mapbox GL + GeoJSON)    │  │
│  │   • Auth (/login)       │  │  • Modales (Ajout, Débrief, QR Laser)    │  │
│  └────────────┬────────────┘  └────────────────────┬─────────────────────┘  │
│               │                                    │                        │
│               ▼                                    ▼                        │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                   Gestion d'État Global (Zustand)                     │  │
│  │   • useAppStore   : Bacs, Tournées, Chauffeurs, Alertes, Filtres      │  │
│  │   • useAuthStore  : JWT Token, Rôles, Session, Persistance locale     │  │
│  └───────────────────────────────────┬───────────────────────────────────┘  │
│                                      │                                      │
│                                      ▼                                      │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                     Couche Réseau & API (Axios)                       │  │
│  │   • Intercepteurs JWT automatiques (Bearer Auth)                      │  │
│  │   • Gestion d'erreurs normalisée & Redirection 401                    │  │
│  │   • Modules dédiés : auth, poubelles, tournees, chauffeurs, securite  │  │
│  └───────────────────────────────────┬───────────────────────────────────┘  │
└──────────────────────────────────────┼──────────────────────────────────────┘
                                       │ HTTP / REST (Vite Reverse Proxy)
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                       BACKEND REST API (FastAPI / Python)                   │
│   • /api/v1/poubelles        • /api/v1/tournees       • /api/v1/chauffeurs  │
│   • /api/v1/securite/alertes • /api/v1/auth           • /api/v1/citoyen     │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Stack Technologique

| Outil / Bibliothèque | Version | Rôle & Justification Technique |
|---|---|---|
| **React** | `19.2` | Rendu déclaratif ultra-performant et gestion moderne du cycle de vie |
| **TypeScript** | `5.9` | Typage strict de bout en bout pour garantir la robustesse du code |
| **Vite** | `7.2` | Environnement de développement rapide et bundler de production optimisé |
| **Mapbox GL JS** | `3.16` | Moteur SIG WebGL pour le rendu fluide de la cartographie haute définition |
| **react-map-gl** | `8.1` | Intégration déclarative et réactive de Mapbox dans l'écosystème React |
| **Mantine Core** | `8.3` | Système de composants UI complet, accessible et hautement personnalisable |
| **Mantine Hooks** | `8.3` | Utilitaires réactifs (debounce, media queries, local storage, etc.) |
| **Tabler Icons** | `3.49` | Jeu d'icônes vectorielles moderne et homogène |
| **Zustand** | `5.0` | Store d'état global léger, performant et sans boilerplate inutile |
| **Axios** | `1.13` | Client HTTP robuste avec intercepteurs de requêtes et de réponses |
| **PostCSS** | `8.5` | Pipeline de traitement CSS compatible avec le système de thèmes Mantine |
| **ESLint** | `9.39` | Analyse statique et respect strict des règles de qualité de code React |

---

## 📁 Structure Détaillée du Projet

```
Mji_Safi_connect-frontend/
├── public/                          # Fichiers statiques servis à la racine
│   └── vite.svg                     # Favicon
├── src/
│   ├── api/                         # Couche de communication API Backend
│   │   └── client.ts                # Client Axios unifié (auth, poubelles, tournées, chauffeurs...)
│   ├── assets/                      # Ressources graphiques et illustrations
│   │   └── react.svg
│   ├── components/                  # Composants visuels modulaires
│   │   ├── layout/                  # Composants structurants de mise en page
│   │   │   ├── Header.tsx           # Barre supérieure avec KPI, actions rapides et compte
│   │   │   └── Sidebar.tsx          # Volet latéral 4 onglets (Bacs, Tournées, Flotte, Alertes)
│   │   ├── modals/                  # Modales contextuelles d'interaction
│   │   │   ├── ModalAjoutChauffeur.tsx     # Enregistrement d'un conducteur
│   │   │   ├── ModalAjoutPoubelle.tsx      # Enregistrement d'un nouveau bac
│   │   │   ├── ModalChangerMotDePasse.tsx  # Mise à jour des identifiants
│   │   │   ├── ModalDebriefingTournee.tsx  # Synthèse post-collecte
│   │   │   ├── ModalDemenagement.tsx       # Déplacement géographique d'un bac
│   │   │   ├── ModalDetailChauffeur.tsx    # Profil & métriques chauffeur
│   │   │   ├── ModalPlaqueLaser.tsx        # Gabarit laser et QR Code à imprimer
│   │   │   └── ModalSimulationMesure.tsx   # Injection de télémétrie de test
│   │   ├── BinMarker.tsx            # Marqueur interactif de poubelle avec popup détaillée
│   │   ├── ErrorBoundary.tsx        # Gestion gracieuse des erreurs d'exécution React
│   │   ├── MapContainer.tsx         # Conteneur cartographique Mapbox GL
│   │   └── RouteLayer.tsx           # Couche GeoJSON du tracé de collecte
│   ├── data/
│   │   └── gomaBoundary.ts          # Polygone GeoJSON des frontières de la ville de Goma
│   ├── hooks/
│   │   └── useBins.ts               # Hook de synchronisation et de cycle de vie des bacs
│   ├── pages/                       # Vues applicatives principales
│   │   ├── ChauffeurMobilePage.tsx  # Interface mobile dédiée aux chauffeurs terrain
│   │   ├── LoginPage.tsx            # Écran de connexion sécurisé pour l'administration
│   │   └── PortailCitoyenPage.tsx   # Portail d'information et d'alerte citoyenne
│   ├── store/                       # Stores de gestion d'état Zustand
│   │   ├── useAppStore.ts           # État métier (bacs, tournées, flotte, alertes, filtres)
│   │   └── useAuthStore.ts          # État d'authentification (tokens JWT, utilisateur connecté)
│   ├── types/
│   │   └── index.ts                 # Contrats d'interfaces TypeScript stricts
│   ├── App.css                      # Feuilles de style applicatives
│   ├── App.tsx                      # Routeur principal & assemblage de l'application
│   ├── index.css                    # Styles globaux et normalisation CSS
│   ├── main.tsx                     # Point d'entrée React (MantineProvider, Notifications)
│   └── types.ts                     # Réexport centralisé des types
├── .env                             # Variables d'environnement locales (non versionnées)
├── .env.example                     # Modèle de variables d'environnement
├── .gitignore                       # Fichiers et dossiers exclus du suivi Git
├── eslint.config.js                 # Configuration moderne ESLint v9 (Flat Config)
├── index.html                       # Document HTML racine pour Vite
├── package.json                     # Dépendances npm et scripts du projet
├── postcss.config.cjs               # Configuration PostCSS Mantine
├── tsconfig.app.json                # Paramètres du compilateur TypeScript pour l'app
├── tsconfig.json                    # Configuration TypeScript globale
├── tsconfig.node.json               # Paramètres TypeScript pour les scripts Node/Vite
└── vite.config.ts                   # Configuration de compilation Vite et reverse proxy API
```

---

## 🔌 Intégration API & Modèle de Données

Toutes les requêtes vers `/api/*` sont automatiquement redirigées par le proxy Vite vers l'instance FastAPI (`http://127.0.0.1:8000`).

### Principaux services API exposés (`src/api/client.ts`) :

- **`authApi`** :
  - `login(credentials)` : Authentification par token Bearer.
  - `profil()` : Récupération des informations de l'opérateur connecté.
  - `changerMotDePasse(payload)` : Modification sécurisée du mot de passe.
- **`poubellesApi`** :
  - `lister()` : Liste complète des poubelles et de leur dernière télémétrie.
  - `creer(data)` : Création et géolocalisation d'un nouveau bac.
  - `demenager(id, coords)` : Mise à jour des coordonnées officielles.
  - `simulerMesure(id, lecture)` : Injection d'une lecture IoT simulée (taux, batterie, inclinaison).
- **`tourneesApi`** :
  - `lister()` : Historique des tournées de ramassage.
  - `genererOptimale(params)` : Calcul d'itinéraire d'optimisation TSP/VRP.
  - `debriefing(id)` : Clôture et rapport statistique d'une tournée.
  - `assignerChauffeur(id, chauffeurId)` : Affectation d'un camion/conducteur.
- **`chauffeursApi`** :
  - `lister()`, `creer()`, `supprimer()`, `majStatut()`.
- **`securiteApi`** :
  - `alertesActives()` : Flux d'incidents de vol ou déplacement suspect.
  - `resoudreAlerte(id, note)` : Traitement et acquittement de l'incident.
- **`citoyenApi`** :
  - `consulterBac(code)` : Données publiques d'un bac pour les citoyens.

---

## ⚙️ Configuration & Variables d'Environnement

Créez un fichier `.env` à la racine du projet avec votre clé Mapbox :

```env
# Token d'accès public Mapbox GL
VITE_MAPBOX_TOKEN=pk.eyJ1Ijoixxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# URL du backend API (optionnel si proxy Vite actif)
VITE_API_URL=http://127.0.0.1:8000
```

> [!TIP]
> Vous pouvez obtenir un jeton d'accès public gratuitement sur [mapbox.com](https://account.mapbox.com/access-tokens/).

---

## 🚀 Installation & Démarrage Rapide

### 1. Prérequis
- **Node.js** version 18.x ou supérieure
- Gestionnaire de paquets **npm**, **pnpm** ou **yarn**
- Dépôt backend **Mji Safi Connect Backend** actif sur le port `8000`

### 2. Cloner et installer
```bash
# Cloner le dépôt
git clone https://github.com/Projet-Mji-Safi-Connect/Mji_Safi_connect-frontend.git

# Accéder au dossier
cd Mji_Safi_connect-frontend

# Installer les dépendances
npm install
```

### 3. Lancer en mode développement
```bash
npm run dev
```
L'application démarre immédiatement sur **http://localhost:5173**.

### 4. Accès aux différentes interfaces en local
- **Tableau de bord Admin** : `http://localhost:5173/`
- **Application Chauffeur** : `http://localhost:5173/chauffeur`
- **Portail Citoyen (Exemple)** : `http://localhost:5173/bac/BAC-001`

---

## 🧪 Qualité du Code & Compilation

Le projet suit des standards stricts de développement :

```bash
# Vérification du typage statique TypeScript
npx tsc -b

# Linter ESLint (analyse des composants et hooks)
npm run lint

# Compilation pour mise en production
npm run build

# Prévisualisation locale du bundle de production
npm run preview
```

Le bundle généré dans `dist/` est optimisé pour un chargement rapide (code-splitting, compression gzip, minification CSS/JS).

---

## 👥 Auteur & Cadre Académique

- **Projet** : Mji Safi Connect — Système Intégré de Gestion Intelligente des Déchets Urbains
- **Cadre** : Travail de Fin de Cycle (TFC) / Mémoire d'Ingénieur en Génie Électrique & Informatique
- **Zone d'application pilote** : Ville de Goma, Nord-Kivu, République Démocratique du Congo 🇨🇩

---

<p align="center">
  <strong>🌱 Mji Safi Connect — L'innovation technologique au service d'une ville propre et durable 🌱</strong>
</p>
