import React, { useState } from 'react';
import { Marker, Popup } from 'react-map-gl/mapbox';
import type { Poubelle } from '../types';
import { Text, Badge, Stack, Progress, Group, Box, Divider } from '@mantine/core';
import { IconTrash, IconCpu } from '@tabler/icons-react';

interface BinMarkerProps {
  bin: Poubelle;
  orderNumber?: number;
  isSelected?: boolean;
  onClick: () => void;
}

export const BinMarker: React.FC<BinMarkerProps> = ({
  bin,
  orderNumber,
  isSelected,
  onClick,
}) => {
  const [showPopup, setShowPopup] = useState(false);

  const niveau = bin.niveau_remplissage ?? 0;
  const isCritical = niveau >= bin.seuil_alerte;

  let bgColor = '#20c997'; // Vert (normal)
  if (isCritical) {
    bgColor = '#fa5252'; // Rouge (critique)
  } else if (niveau >= 50) {
    bgColor = '#fd7e14'; // Orange (vigilance)
  }

  return (
    <>
      <Marker
        latitude={bin.latitude}
        longitude={bin.longitude}
        anchor="bottom"
        onClick={(e: { originalEvent: Event }) => {
          e.originalEvent.stopPropagation();
          setShowPopup(true);
          onClick();
        }}
      >
        <div
          style={{
            position: 'relative',
            cursor: 'pointer',
            zIndex: orderNumber !== undefined ? 60 : 10,
            transform: isSelected ? 'scale(1.25)' : 'scale(1)',
            transition: 'transform 0.2s ease',
          }}
        >
          {/* Badge d'ordre si dans la tournée active */}
          {orderNumber !== undefined && (
            <div
              style={{
                position: 'absolute',
                top: -10,
                right: -10,
                backgroundColor: '#1971c2',
                color: '#fff',
                fontSize: 11,
                fontWeight: 900,
                width: 22,
                height: 22,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px solid #ffffff',
                boxShadow: '0 2px 6px rgba(0,0,0,0.5)',
                zIndex: 70,
              }}
            >
              {orderNumber}
            </div>
          )}

          {/* Marqueur principal */}
          <div
            style={{
              width: 32,
              height: 32,
              backgroundColor: bgColor,
              borderRadius: '50%',
              border: isSelected
                ? '3px solid #1864ab'
                : orderNumber !== undefined
                ? '2.5px solid #1971c2'
                : '2px solid white',
              boxShadow: isCritical
                ? '0 0 12px rgba(250, 82, 82, 0.8)'
                : '0 2px 6px rgba(0,0,0,0.3)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: 10,
              fontWeight: 700,
            }}
          >
            {niveau.toFixed(0)}%
          </div>
        </div>
      </Marker>

      {showPopup && (
        <Popup
          latitude={bin.latitude}
          longitude={bin.longitude}
          anchor="top"
          onClose={() => setShowPopup(false)}
          closeOnClick={false}
          style={{ zIndex: 1000 }}
        >
          <Stack gap={6} p={4} style={{ minWidth: 200 }}>
            <Group justify="space-between" wrap="nowrap">
              <Group gap={6}>
                <IconTrash size={16} color={bgColor} />
                <Text fw={700} size="sm">
                  {bin.bin_id}
                </Text>
              </Group>
              <Badge size="xs" color={isCritical ? 'red' : 'teal'}>
                {isCritical ? 'À Collecter' : 'Normale'}
              </Badge>
            </Group>

            <Text size="xs" c="dimmed" lineClamp={2}>
              {bin.localisation || 'Emplacement résidentiel non précisé'}
            </Text>

            <Box mt={4}>
              <Group justify="space-between" mb={2}>
                <Text size="11px" c="dimmed">
                  Remplissage :
                </Text>
                <Text size="11px" fw={600}>
                  {niveau.toFixed(1)}% (Seuil {bin.seuil_alerte}%)
                </Text>
              </Group>
              <Progress
                value={niveau}
                color={isCritical ? 'red' : niveau >= 50 ? 'orange' : 'teal'}
                size="sm"
                radius="xl"
              />
            </Box>

            <Divider my={4} />

            <Group justify="space-between">
              <Group gap={4}>
                <IconCpu size={12} color="gray" />
                <Text size="10px" c="dimmed">
                  Nœud : {bin.noeud?.identifiant || 'N/A'}
                </Text>
              </Group>

              {bin.noeud?.etat && (
                <Badge size="10px" variant="light" color={bin.noeud.etat === 'actif' ? 'teal' : 'red'}>
                  {bin.noeud.etat}
                </Badge>
              )}
            </Group>
          </Stack>
        </Popup>
      )}
    </>
  );
};

export default BinMarker;
