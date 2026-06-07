import { create } from "zustand";

type DashboardStore = {
  activeRange: "7d" | "30d" | "90d";
  setActiveRange: (range: "7d" | "30d" | "90d") => void;
};

export const useDashboardStore = create<DashboardStore>((set) => ({
  activeRange: "30d",
  setActiveRange: (range) => set({ activeRange: range }),
}));
