import React from 'react';
import {
  Modal,
  Stack,
  Group,
  Text,
  Button,
  Badge,
  Paper,
  Divider,
  ThemeIcon,
} from '@mantine/core';
import {
  IconDownload,
  IconPrinter,
  IconExternalLink,
  IconShieldCheck,
  IconCpu,
  IconMapPin,
} from '@tabler/icons-react';
import type { Poubelle } from '../../types';

interface ModalPlaqueLaserProps {
  opened: boolean;
  onClose: () => void;
  poubelle: Poubelle | null;
}

export const ModalPlaqueLaser: React.FC<ModalPlaqueLaserProps> = ({
  opened,
  onClose,
  poubelle,
}) => {
  if (!poubelle) return null;

  const codePlaque = poubelle.code_plaque || poubelle.bin_id;
  const quartier = poubelle.localisation?.split(',')[0] || 'Goma';
  const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
  const downloadSvgUrl = `${apiBaseUrl}/public/bacs/${poubelle.bin_id}/plaque-svg`;
  const portalUrl = `/bac/${codePlaque}`;

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Fiche Plaque Métallique - ${codePlaque}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; text-align: center; padding: 40px; }
            .plaque-box { display: inline-block; padding: 20px; border: 2px solid #334155; border-radius: 16px; }
            img { max-width: 320px; height: auto; }
            h2 { color: #0f172a; margin-bottom: 4px; }
            p { color: #475569; margin: 4px 0; }
            .meta { margin-top: 20px; font-size: 14px; color: #64748b; }
          </style>
        </head>
        <body>
          <h2>Mji Safi Connect — Ville de Goma</h2>
          <p>Fiche Technique d'Identification &amp; Gabarit de Gravure Laser</p>
          <br/>
          <div class="plaque-box">
            <img src="${poubelle.plaque_data_url}" alt="Plaque Métallique ${codePlaque}" />
          </div>
          <div class="meta">
            <p><strong>Identifiant Unique :</strong> ${poubelle.bin_id} (${codePlaque})</p>
            <p><strong>Localisation :</strong> ${poubelle.localisation || 'Quartier ' + quartier}</p>
            <p><strong>Coordonnées GPS :</strong> ${poubelle.latitude}, ${poubelle.longitude}</p>
            <p><strong>Standard Industriel :</strong> Plaque Aluminium / Acier Inox 80x80 mm avec 4 rivets</p>
          </div>
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="xs">
          <ThemeIcon color="teal" variant="light" size="md">
            <IconShieldCheck size={18} />
          </ThemeIcon>
          <Text fw={700} size="md">
            Plaque Métallique Laser &amp; QR Code Inviolable
          </Text>
        </Group>
      }
      size="lg"
      radius="md"
      centered
    >
      <Stack gap="md">
        {/* En-tête informatif */}
        <Group justify="space-between" align="center">
          <div>
            <Text fw={800} size="lg" c="teal.9">
              {poubelle.bin_id}{' '}
              <Badge color="dark" size="sm" variant="filled">
                {codePlaque}
              </Badge>
            </Text>
            <Group gap={6} mt={2}>
              <IconMapPin size={14} color="#64748b" />
              <Text size="xs" c="dimmed">
                {poubelle.localisation || quartier}
              </Text>
            </Group>
          </div>
          <Badge
            color={
              poubelle.statut_securite === 'suspicion_vol'
                ? 'red'
                : poubelle.statut_securite === 'en_demenagement'
                ? 'blue'
                : 'teal'
            }
            variant="light"
          >
            {poubelle.statut_securite === 'suspicion_vol'
              ? '⚠️ Suspicion Vol'
              : poubelle.statut_securite === 'en_demenagement'
              ? '📦 En Déménagement'
              : '🛡️ Sécurisé'}
          </Badge>
        </Group>

        <Divider />

        {/* Aperçu HD de la Plaque Métallique Laser (Inox / Alu gravé) */}
        <Paper
          p="md"
          radius="md"
          withBorder
          bg="#0f172a"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.5)',
          }}
        >
          <Text size="xs" c="gray.4" mb="sm" fw={600} style={{ letterSpacing: 1 }}>
            GABARIT INDUSTRIEL 1:1 (ALUMINIUM ANODISÉ / INOX RIVETÉ 4 COINS)
          </Text>

          {poubelle.plaque_data_url ? (
            <div
              style={{
                width: 280,
                height: 280,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                filter: 'drop-shadow(0 10px 15px rgba(0,0,0,0.5))',
              }}
            >
              <img
                src={poubelle.plaque_data_url}
                alt={`Plaque laser ${poubelle.bin_id}`}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
          ) : (
            <Text c="dimmed" size="sm">
              Chargement de la plaque...
            </Text>
          )}

          <Group justify="center" gap="xs" mt="sm">
            <Badge size="xs" variant="outline" color="gray">
              Dimensions : 80 × 80 mm
            </Badge>
            <Badge size="xs" variant="outline" color="gray">
              Fixation : Rivets Ø 4 mm
            </Badge>
            <Badge size="xs" variant="outline" color="teal">
              Reed-Solomon Level H (30%)
            </Badge>
          </Group>
        </Paper>

        {/* Caractéristiques de sécurité */}
        <Paper p="xs" radius="sm" bg="gray.0" withBorder>
          <Group justify="space-between">
            <Group gap="xs">
              <IconCpu size={16} color="#0f766e" />
              <Text size="xs" fw={600} c="gray.8">
                Liaison Nœud IoT :
              </Text>
              <Text size="xs" c="dimmed">
                {poubelle.noeud?.identifiant || 'NODE-LORA-GOM'}
              </Text>
            </Group>
            <Text size="xs" c="teal.8" fw={700}>
              Batterie : {poubelle.batterie_pct ?? 95}% ({(poubelle.tension_batterie ?? 4.05).toFixed(2)}V)
            </Text>
          </Group>
        </Paper>

        <Divider />

        {/* Boutons d'Action Pro */}
        <Group justify="space-between">
          <Button
            component="a"
            href={portalUrl}
            target="_blank"
            variant="light"
            color="indigo"
            size="xs"
            leftSection={<IconExternalLink size={14} />}
          >
            Tester le Portail Citoyen
          </Button>

          <Group gap="xs">
            <Button
              variant="default"
              size="xs"
              leftSection={<IconPrinter size={14} />}
              onClick={handlePrint}
            >
              Imprimer
            </Button>
            <Button
              component="a"
              href={downloadSvgUrl}
              download={`plaque_laser_${codePlaque}.svg`}
              color="teal"
              size="xs"
              leftSection={<IconDownload size={14} />}
            >
              Télécharger SVG Laser
            </Button>
          </Group>
        </Group>
      </Stack>
    </Modal>
  );
};
