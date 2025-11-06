
import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { API_ORIGIN } from '@/services/api';
import { navigation } from '@/services/navigation';

type MenuNode = {
  id: string;
  key: string;
  children: MenuNode[];
};

interface PermissionContextType {
  hasPermission: (key: string) => boolean;
  isLoading: boolean;
}

const PermissionContext = createContext<PermissionContextType>({ 
  hasPermission: () => false,
  isLoading: true,
});

export const usePermissions = () => useContext(PermissionContext);

const NAV_CACHE_KEY = 'nav_tree_cache';
const PERM_KEYS_CACHE_KEY = 'perm_keys_cache';

async function fetchUserNavigation(token: string | null) {
  if (!token) return [];
  try {
    // Prefer unified service which handles headers and response shapes
    const tree = await navigation.get();
    return tree || [];
  } catch (e) {
    console.error('Failed to fetch navigation:', e);
    return [];
  }
}

function flattenKeys(nodes: MenuNode[]): Set<string> {
  const keys = new Set<string>();
  function recurse(node: MenuNode) {
    if (node?.key) keys.add(node.key);
    if (node?.children) {
      node.children.forEach(recurse);
    }
  }
  nodes.forEach(recurse);
  return keys;
}

export const PermissionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authToken, isAuthenticated, isAdmin } = useAuth();
  const [allowedKeys, setAllowedKeys] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadPermissions = async () => {
      if (isAuthenticated && authToken) {
        setIsLoading(true);
        try {
          // Hydrate from cache quickly
          const cachedNavRaw = localStorage.getItem(NAV_CACHE_KEY);
          const cachedPermRaw = localStorage.getItem(PERM_KEYS_CACHE_KEY);
          if (cachedPermRaw) {
            try {
              const arr = JSON.parse(cachedPermRaw) as string[];
              setAllowedKeys(new Set(arr));
            } catch {}
          } else if (cachedNavRaw) {
            try {
              const cachedTree = JSON.parse(cachedNavRaw) as MenuNode[];
              const flatKeys = flattenKeys(cachedTree);
              setAllowedKeys(flatKeys);
            } catch {}
          }

          // Then fetch fresh navigation and update cache
          const navigationTree = await fetchUserNavigation(authToken);
          if (navigationTree && Array.isArray(navigationTree)) {
            try { localStorage.setItem(NAV_CACHE_KEY, JSON.stringify(navigationTree)); } catch {}
            const flatKeys = flattenKeys(navigationTree as any);
            setAllowedKeys(flatKeys);
            try { localStorage.setItem(PERM_KEYS_CACHE_KEY, JSON.stringify(Array.from(flatKeys))); } catch {}
          } else {
            // Fallback to empty
            setAllowedKeys(new Set());
          }
        } catch (error) {
          console.error('Failed to load user permissions:', error);
          setAllowedKeys(new Set());
        } finally {
          setIsLoading(false);
        }
      } else if (!isAuthenticated) {
        setAllowedKeys(new Set());
        setIsLoading(false);
        try {
          localStorage.removeItem(NAV_CACHE_KEY);
          localStorage.removeItem(PERM_KEYS_CACHE_KEY);
        } catch {}
      }
    };

    loadPermissions();
  }, [authToken, isAuthenticated]);

  const hasPermission = useMemo(() => (key: string) => {
    if (!key) return false;
    if (isAdmin) return true; // Admin override
    if (isLoading) return false; // default deny while loading
    if (allowedKeys.has(key)) return true;
    // Fallback: allow action keys if their parent menu key is allowed (prefix before last ':')
    const idx = key.lastIndexOf(':');
    if (idx > 0) {
      const parentKey = key.substring(0, idx);
      if (allowedKeys.has(parentKey)) return true;
    }
    return false;
  }, [allowedKeys, isLoading, isAdmin]);

  return (
    <PermissionContext.Provider value={{ hasPermission, isLoading }}>
      {children}
    </PermissionContext.Provider>
  );
};
