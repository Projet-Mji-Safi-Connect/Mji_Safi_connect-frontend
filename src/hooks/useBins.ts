import { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

export const useBins = () => {
  const fetchPoubelles = useAppStore((state) => state.fetchPoubelles);

  useEffect(() => {
    fetchPoubelles();

    // Polling toutes les 30 secondes pour actualiser les données IoT
    const interval = setInterval(fetchPoubelles, 30000);
    return () => clearInterval(interval);
  }, [fetchPoubelles]);
};
