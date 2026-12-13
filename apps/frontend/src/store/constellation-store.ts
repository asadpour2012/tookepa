'use client';

// P143a-fix2: Zustand store — selected star + hovered star
import { create } from 'zustand';
import type { StarNode } from '@/lib/constellation-data';

interface ConstellationState {
  selectedStar: StarNode | null;
  hoveredStar: string | null;
  selectStar: (star: StarNode | null) => void;
  hoverStar: (id: string | null) => void;
}

export const useConstellationStore = create<ConstellationState>((set) => ({
  selectedStar: null,
  hoveredStar: null,
  selectStar: (star) => set({ selectedStar: star }),
  hoverStar: (id) => set({ hoveredStar: id }),
}));