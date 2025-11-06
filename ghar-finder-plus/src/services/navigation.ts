import { API_BASE_URL, createHeaders, handleResponse } from './api';

export interface NavigationNode {
  id: string;
  key: string;
  displayName?: string;
  path?: string;
  type: string;
  sortOrder: number;
  // Optional icon name selected in Client Menu (e.g., "Home", "Building2")
  icon?: string;
  children: NavigationNode[];
}

export const getNavigation = async (): Promise<NavigationNode[]> => {
  const response = await fetch(`${API_BASE_URL}/navigation`, {
    headers: createHeaders(true),
  });
  const raw: any = await handleResponse<any>(response);
  // Unwrap common ApiResponse shapes
  const nodes: any = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data)
      ? raw.data
      : Array.isArray(raw?.result?.data)
        ? raw.result.data
        : [];
  return nodes as NavigationNode[];
};

export const navigation = { get: getNavigation };