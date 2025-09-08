import { useEffect } from 'react';
import { useEventsSlice } from '@/store/useEventsSlice';

export const usePoller = () => {
  const { pushEvent } = useEventsSlice();

  useEffect(() => {
    // Real-time events will be handled by WebSocket in ProofTray
    // This hook is now a placeholder for future polling logic
  }, [pushEvent]);
};