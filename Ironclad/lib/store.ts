import { create } from "zustand";

export interface User {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  description: string;
  read: boolean;
  createdAt: string;
}

interface AppState {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  activeWorkspaceId: string | null;
  setActiveWorkspaceId: (id: string | null) => void;
  activeBoardId: string | null;
  setActiveBoardId: (id: string | null) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  notifications: Notification[];
  setNotifications: (notifications: Notification[]) => void;
  refreshTrigger: number;
  triggerRefresh: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentUser: null,
  setCurrentUser: (user) => set({ currentUser: user }),
  activeWorkspaceId: null,
  setActiveWorkspaceId: (id) => set({ activeWorkspaceId: id }),
  activeBoardId: null,
  setActiveBoardId: (id) => set({ activeBoardId: id }),
  searchQuery: "",
  setSearchQuery: (query) => set({ searchQuery: query }),
  notifications: [],
  setNotifications: (notifications) => set({ notifications }),
  refreshTrigger: 0,
  triggerRefresh: () => set((state) => ({ refreshTrigger: state.refreshTrigger + 1 })),
}));
