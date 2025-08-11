import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Organization, OrganizationWithRole } from '@/types';

interface StoreState {
  currentOrganization: OrganizationWithRole | null;
  organizations: OrganizationWithRole[];
  setCurrentOrganization: (org: OrganizationWithRole | null) => void;
  setOrganizations: (orgs: OrganizationWithRole[]) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      currentOrganization: null,
      organizations: [],
      sidebarCollapsed: false,
      
      setCurrentOrganization: (org) => set({ currentOrganization: org }),
      
      setOrganizations: (orgs) => {
        const currentOrg = get().currentOrganization;
        const updatedCurrentOrg = orgs.find(org => org.id === currentOrg?.id) || orgs[0] || null;
        
        set({ 
          organizations: orgs,
          currentOrganization: updatedCurrentOrg
        });
      },
      
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
    }),
    {
      name: 'humanly-social-store',
      partialize: (state) => ({
        currentOrganization: state.currentOrganization,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
