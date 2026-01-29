import React, { createContext, useContext, useState, ReactNode } from 'react';
import { FilterState, StatusThresholds } from '@/types/attendance';

interface AppContextType {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  thresholds: StatusThresholds;
  setThresholds: React.Dispatch<React.SetStateAction<StatusThresholds>>;
}

const defaultFilters: FilterState = {
  year: 2025,
  startDate: '2025-02-03',
  endDate: '2025-11-28',
  gradeLevel: 'all',
  shift: 'all',
  attendanceType: 'daily',
  enrollmentStatus: 'active',
};

const defaultThresholds: StatusThresholds = {
  criticalBelow: 75,
  alertBelow: 80,
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [thresholds, setThresholds] = useState<StatusThresholds>(defaultThresholds);

  return (
    <AppContext.Provider value={{ filters, setFilters, thresholds, setThresholds }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
