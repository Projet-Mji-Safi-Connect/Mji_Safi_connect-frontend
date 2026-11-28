import React, { useState, useEffect } from 'react';
import {
  Modal,
  TextInput,
  NumberInput,
  Button,
  Stack,
  Group,
  SimpleGrid,
  Divider,
  Text,
  Badge,
} from '@mantine/core';
import { IconCrosshair, IconMapPin } from '@tabler/icons-react';
import { useAppStore } from '../../store/useAppStore';
import {
  validateBinId,
  validateNoeudId,
  validateMacAddress,
  validateGps,
} from '../../utils/validators';

interface ModalAjoutPoubelleProps {
  opened: boolean;
  onClose: () => void;
}

export const ModalAjoutPoubelle: React.FC<ModalAjoutPoubelleProps> = ({
  opened,
  onClose,
}) => {
  const {
    creerPoubelle,
    modeViseeParcelle,
    setModeViseeParcelle,
    coordonneesVisees,
    setCoordonneesVisees,
  } = useAppStore();
  const [loading, setLoading] = useState(false);

  const [binId, setBinId] = useState('');
  const [localisation, setLocalisation] = useState('');
  const [nomMenage, setNomMenage] = useState('');
  const [telephoneReferent, setTelephoneReferent] = useState('');
  const [lienMaps, setLienMaps] = useState('');
  const [latitude, setLatitude] = useState<number | string>(-1.65854);
  const [longitude, setLongitude] = useState<number | string>(29.18286);
  const [hauteur, setHauteur] = useState<number | string>(1000);
  const [seuilAlerte, setSeuilAlerte] = useState<number | string>(80);

  useEffect(() => {
    if (coordonneesVisees) {
      setLatitude(coordonneesVisees.latitude);
      setLongitude(coordonneesVisees.longitude);
      setErrors((prev) => ({
        ...prev,
        gps: validateGps(coordonneesVisees.latitude, coordonneesVisees.longitude),
      }));
      setCoordonneesVisees(null);
    }
  }, [coordonneesVisees, setCoordonneesVisees]);

  const extraireLienMaps = (valeur: string) => {
    setLienMaps(valeur);
    const match = valeur.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
    if (match) {
      const lat = parseFloat(match[1]);
      const lon = parseFloat(match[2]);
      if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
        setLatitude(Number(lat.toFixed(6)));
        setLongitude(Number(lon.toFixed(6)));
        setErrors((prev) => ({ ...prev, gps: validateGps(lat, lon) }));
      }
    }
  };

  const [noeudId, setNoeudId] = useState('');
  const [adresseMac, setAdresseMac] = useState('');
  const [firmware, setFirmware] = useState('v1.0.0');
  const [error, setError] = useState<string | null>(null);

  const [errors, setErrors] = useState<{
    binId?: string | null;
    noeudId?: string | null;
    adresseMac?: string | null;
    gps?: string | null;
  }>({});

  const handleClose = () => {
    setError(null);
    setErrors({});
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const errBin = validateBinId(binId);
    const errNoeud = validateNoeudId(noeudId);
    const errMac = adresseMac ? validateMacAddress(adresseMac, false) : null;
    const errGps = validateGps(latitude, longitude);

    const newErrors = {
      binId: errBin,
      noeudId: errNoeud,
      adresseMac: errMac,
      gps: errGps,
    };
    setErrors(newErrors);

    if (errBin || errNoeud || errMac || errGps) {
      setError('Veuillez corriger les informations saisies avant de continuer.');
      return;
    }

    setLoading(true);
    try {
      await creerPoubelle({
        bin_id: binId.trim().toUpperCase(),
        localisation: localisation.trim() || undefined,
        nom_menage: nomMenage.trim() || undefined,
        telephone_referent: telephoneReferent.trim() || undefined,
        latitude: Number(latitude),
        longitude: Number(longitude),
        hauteur: Number(hauteur),
        seuil_alerte: Number(seuilAlerte),
        noeud: {
          identifiant: noeudId.trim().toUpperCase(),
          adresse_mac: adresseMac.trim() ? adresseMac.trim().toUpperCase() : undefined,
          version_firmware: firmware.trim() || undefined,
        },
      });
      setBinId('');
      setLocalisation('');
      setNomMenage('');
      setTelephoneReferent('');
      setLienMaps('');
      setNoeudId('');
      setAdresseMac('');
      setErrors({});
      handleClose();
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : err.message || 'Impossible de créer la poubelle.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      opened={opened && !modeViseeParcelle}
      onClose={handleClose}
      title={
        <Group gap="xs">
          <Text fw={700}>Ajouter une Poubelle Connectée</Text>
          <Badge size="xs" color="cyan" variant="light">
            Phase 1 : Pré-localisation
          </Badge>
        </Group>
      }
      size="md"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="sm">
          {error && (
            <Text size="xs" c="red.8" fw={600} bg="red.0" p="xs" style={{ borderRadius: 6 }}>
              {error}
            </Text>
          )}
          <Text size="xs" c="dimmed">
            Enregistre une nouvelle poubelle instrumentée dans le système Mji Safi Connect.
          </Text>

          <SimpleGrid cols={2}>
            <TextInput
              required
              label="Identifiant Poubelle"
              placeholder="ex: BIN-005"
              value={binId}
              error={errors.binId}
              onChange={(e) => {
                setBinId(e.currentTarget.value);
                if (errors.binId) setErrors((prev) => ({ ...prev, binId: validateBinId(e.currentTarget.value) }));
              }}
            />
            <TextInput
              required
              label="ID Nœud IoT"
              placeholder="ex: NOEUD-005"
              value={noeudId}
              error={errors.noeudId}
              onChange={(e) => {
                setNoeudId(e.currentTarget.value);
                if (errors.noeudId) setErrors((prev) => ({ ...prev, noeudId: validateNoeudId(e.currentTarget.value) }));
              }}
            />
          </SimpleGrid>

          <SimpleGrid cols={2}>
            <TextInput
              label="Client / Ménage (Optionnel)"
              placeholder="ex: Famille Kambale"
              value={nomMenage}
              onChange={(e) => setNomMenage(e.currentTarget.value)}
            />
            <TextInput
              label="Téléphone Client (Optionnel)"
              placeholder="ex: +243998556899"
              value={telephoneReferent}
              onChange={(e) => setTelephoneReferent(e.currentTarget.value)}
            />
          </SimpleGrid>

          <TextInput
            label="Localisation / Quartier"
            placeholder="ex: Quartier Kyeshero, Avenue ULPGL"
            value={localisation}
            onChange={(e) => setLocalisation(e.currentTarget.value)}
          />

          <Button
            type="button"
            variant="light"
            color="cyan"
            leftSection={<IconCrosshair size={16} />}
            onClick={() => setModeViseeParcelle(true)}
            fullWidth
          >
            Pointer la parcelle sur la carte Satellite HD
          </Button>

          <TextInput
            size="xs"
            leftSection={<IconMapPin size={14} />}
            label="Ou coller un lien WhatsApp / Google Maps (Optionnel)"
            placeholder="ex: https://maps.google.com/?q=-1.65854,29.18286"
            value={lienMaps}
            onChange={(e) => extraireLienMaps(e.currentTarget.value)}
          />

          <SimpleGrid cols={2}>
            <NumberInput
              required
              label="Latitude GPS"
              decimalScale={6}
              value={latitude}
              error={errors.gps}
              onChange={setLatitude}
            />
            <NumberInput
              required
              label="Longitude GPS"
              decimalScale={6}
              value={longitude}
              error={errors.gps}
              onChange={setLongitude}
            />
          </SimpleGrid>

          <SimpleGrid cols={2}>
            <NumberInput
              required
              label="Hauteur Hs (mm)"
              description="Distance capteur-fond"
              min={100}
              max={3000}
              value={hauteur}
              onChange={setHauteur}
            />
            <NumberInput
              required
              label="Seuil d'alerte Fs (%)"
              description="Déclenchement collecte"
              min={10}
              max={100}
              value={seuilAlerte}
              onChange={setSeuilAlerte}
            />
          </SimpleGrid>

          <Divider label="Informations Matériel IoT (Heltec V3)" labelPosition="center" />

          <SimpleGrid cols={2}>
            <TextInput
              label="Adresse MAC (Optionnel)"
              placeholder="ex: 24:6F:28:AB:CD:EF"
              value={adresseMac}
              error={errors.adresseMac}
              onChange={(e) => {
                setAdresseMac(e.currentTarget.value);
                if (errors.adresseMac) setErrors((prev) => ({ ...prev, adresseMac: e.currentTarget.value.trim() ? validateMacAddress(e.currentTarget.value, false) : null }));
              }}
            />
            <TextInput
              label="Version Firmware"
              placeholder="ex: v1.0.0"
              value={firmware}
              onChange={(e) => setFirmware(e.currentTarget.value)}
            />
          </SimpleGrid>

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" loading={loading} color="blue">
              Enregistrer
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
};
