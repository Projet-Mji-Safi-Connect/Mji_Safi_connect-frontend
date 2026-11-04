/**
 * Module centralisé de validation Regex pour Mji Safi Connect (Frontend).
 * Garantit la cohérence stricte avec les contraintes Pydantic du Backend.
 */

export const REGEX_PATTERNS = {
  // Email RFC 5322 simplifié
  EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,

  // Téléphone RDC : +243, 243, ou 0 suivi de 8 ou 9 et 8 chiffres (Vodacom, Airtel, Orange)
  TELEPHONE_RDC: /^(\+243|243|0)?([89][0-9]{8})$/,

  // Mot de passe robuste : au moins 8 caractères, au moins une lettre et un chiffre
  MOT_DE_PASSE: /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/,

  // Nom complet : 2 à 60 caractères alphabétiques, espaces, tirets et apostrophes
  NOM: /^[a-zA-ZÀ-ÿ\s'.-]{2,60}$/,

  // Identifiant poubelle : doit commencer par "BIN-" suivi de 2 à 20 caractères alphanumériques
  BIN_ID: /^BIN-[A-Z0-9_-]{2,20}$/i,

  // Code plaque minéralogique : 3 à 20 caractères alphanumériques (ex: GOM-001, GOM-HIM-012)
  CODE_PLAQUE: /^[A-Z0-9_-]{3,20}$/i,

  // Nœud IoT : 3 à 25 caractères alphanumériques
  NOEUD_ID: /^[A-Z0-9_-]{3,25}$/i,

  // Adresse MAC : 6 paires d'hexadécimaux séparées par : ou -
  MAC_ADDRESS: /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/,

  // Numéro de permis de conduire : 4 à 20 caractères alphanumériques
  PERMIS: /^[A-Z0-9-]{4,20}$/i,

  // Montant monétaire : nombre décimal positif avec au plus 2 décimales
  MONTANT: /^\d+(\.\d{1,2})?$/,
};

/**
 * Normalise un numéro de téléphone RDC au format international officiel (+243xxxxxxxxx).
 */
export function normalizeTelephone(valeur: string): string {
  const propre = valeur.replace(/[\s.-]/g, '');
  const match = propre.match(REGEX_PATTERNS.TELEPHONE_RDC);
  if (match) {
    return `+243${match[2]}`;
  }
  return valeur.trim();
}

/**
 * Valide une adresse email.
 */
export function validateEmail(email: string): string | null {
  if (!email || !email.trim()) {
    return "L'adresse email est obligatoire.";
  }
  if (!REGEX_PATTERNS.EMAIL.test(email.trim())) {
    return 'Format email invalide (ex: utilisateur@mjisafi-connect.org).';
  }
  return null;
}

/**
 * Valide un numéro de téléphone RDC.
 */
export function validateTelephone(tel: string, required = false): string | null {
  if (!tel || !tel.trim() || tel.trim() === '+243') {
    return required ? 'Le numéro de téléphone est obligatoire.' : null;
  }
  const propre = tel.replace(/[\s.-]/g, '');
  if (!REGEX_PATTERNS.TELEPHONE_RDC.test(propre)) {
    return 'Format RDC invalide (+243 8x/9x xxxxxxxx ou 08x/09x xxxxxxxx).';
  }
  return null;
}

/**
 * Valide un mot de passe.
 */
export function validateMotDePasse(mdp: string): string | null {
  if (!mdp) {
    return 'Le mot de passe est obligatoire.';
  }
  if (mdp.length < 8) {
    return 'Le mot de passe doit comporter au moins 8 caractères.';
  }
  if (!REGEX_PATTERNS.MOT_DE_PASSE.test(mdp)) {
    return 'Le mot de passe doit comporter au moins une lettre et un chiffre.';
  }
  return null;
}

/**
 * Valide un nom complet.
 */
export function validateNom(nom: string): string | null {
  if (!nom || !nom.trim()) {
    return 'Le nom est obligatoire.';
  }
  if (!REGEX_PATTERNS.NOM.test(nom.trim())) {
    return 'Le nom doit comporter entre 2 et 60 caractères alphabétiques valides.';
  }
  return null;
}

/**
 * Valide un identifiant de poubelle (bin_id).
 */
export function validateBinId(binId: string): string | null {
  if (!binId || !binId.trim()) {
    return "L'identifiant du bac est obligatoire.";
  }
  if (!REGEX_PATTERNS.BIN_ID.test(binId.trim())) {
    return 'Format invalide : doit commencer par "BIN-" suivi de caractères alphanumériques (ex: BIN-GOM-001).';
  }
  return null;
}

/**
 * Valide un code plaque.
 */
export function validateCodePlaque(code: string, required = false): string | null {
  if (!code || !code.trim()) {
    return required ? 'Le code plaque est obligatoire.' : null;
  }
  if (!REGEX_PATTERNS.CODE_PLAQUE.test(code.trim())) {
    return 'Le code plaque doit comporter entre 3 et 20 caractères alphanumériques (ex: GOM-001).';
  }
  return null;
}

/**
 * Valide un identifiant de nœud IoT.
 */
export function validateNoeudId(noeudId: string): string | null {
  if (!noeudId || !noeudId.trim()) {
    return "L'identifiant du nœud IoT est obligatoire.";
  }
  if (!REGEX_PATTERNS.NOEUD_ID.test(noeudId.trim())) {
    return 'Format invalide (3 à 25 caractères alphanumériques, ex: NODE-ESP32-001).';
  }
  return null;
}

/**
 * Valide une adresse MAC.
 */
export function validateMacAddress(mac: string, required = false): string | null {
  if (!mac || !mac.trim()) {
    return required ? "L'adresse MAC est obligatoire." : null;
  }
  if (!REGEX_PATTERNS.MAC_ADDRESS.test(mac.trim())) {
    return "Format d'adresse MAC invalide (ex: 24:6F:28:AB:CD:EF).";
  }
  return null;
}

/**
 * Valide les coordonnées GPS (Latitude / Longitude).
 */
export function validateGps(lat: number | string, lon: number | string): string | null {
  const nLat = Number(lat);
  const nLon = Number(lon);
  if (isNaN(nLat) || nLat < -90 || nLat > 90) {
    return 'Latitude invalide (doit être comprise entre -90 et +90).';
  }
  if (isNaN(nLon) || nLon < -180 || nLon > 180) {
    return 'Longitude invalide (doit être comprise entre -180 et +180).';
  }
  // Alerte spécifique si hors de la région de Goma (informative)
  if (nLat > -1.5 || nLat < -1.8 || nLon < 29.1 || nLon > 29.35) {
    // Les coordonnées sont mathématiquement valides mais hors de Goma
  }
  return null;
}

/**
 * Valide un numéro de permis de conduire.
 */
export function validatePermis(permis: string, required = false): string | null {
  if (!permis || !permis.trim()) {
    return required ? 'Le numéro de permis est obligatoire.' : null;
  }
  if (!REGEX_PATTERNS.PERMIS.test(permis.trim())) {
    return 'Numéro de permis invalide (4 à 20 caractères alphanumériques).';
  }
  return null;
}

/**
 * Valide un montant Mobile Money.
 */
export function validateMontant(montant: string | number): string | null {
  const str = String(montant).trim();
  if (!str) {
    return 'Le montant est obligatoire.';
  }
  if (!REGEX_PATTERNS.MONTANT.test(str)) {
    return 'Montant invalide (ex: 5 ou 5.50).';
  }
  const num = parseFloat(str);
  if (num <= 0) {
    return 'Le montant doit être supérieur à 0 USD.';
  }
  if (num > 5000) {
    return 'Le montant ne peut pas dépasser 5 000 USD.';
  }
  return null;
}

/**
 * Valide le texte d'un signalement citoyen.
 */
export function validateSignalementTexte(texte: string): string | null {
  if (!texte || !texte.trim()) {
    return 'Veuillez saisir une description.';
  }
  if (texte.trim().length < 4) {
    return 'La description doit comporter au moins 4 caractères.';
  }
  if (texte.trim().length > 1000) {
    return 'La description ne doit pas dépasser 1000 caractères.';
  }
  return null;
}
