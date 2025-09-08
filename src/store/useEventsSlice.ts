import { create } from 'zustand';
import { Activity } from '@/types/basic';

interface EventsSlice {
  liveEvents: Activity[];
  unreadCount: number;
  pushEvent: (activity: Activity) => void;
  markAllRead: () => void;
}

export const useEventsSlice = create<EventsSlice>((set) => ({
  liveEvents: [],
  unreadCount: 0,
  
  pushEvent: (activity) => set((state) => {
    const newEvents = [activity, ...state.liveEvents].slice(0, 50); // Cap at 50
    return {
      liveEvents: newEvents,
      unreadCount: state.unreadCount + 1,
    };
  }),
  
  markAllRead: () => set({ unreadCount: 0 }),
}));