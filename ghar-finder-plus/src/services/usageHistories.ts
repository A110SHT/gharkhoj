import { API_BASE_URL, createHeaders, handleResponse } from "./api";

export interface UsageHistory {
  id: string;
  // Optional identifiers returned by backend for cross-lookups
  tenantId?: string;
  propertyTitle: string;
  tenantName: string;
  chargeType: string;
  amount: number;
  usageDate: string;
  effectiveFrom: string;
  isActive: boolean;
  unit?: string | null;
  quantity?: number | null;
  floorUnitId?: string | null;
  // Add description field to consume backend-provided description (e.g., "Monthly Rent")
  description?: string | null;
}

export interface CreateUsageHistoryDto {
  propertyId: string;
  tenantId: string;
  chargeType: number; // Backend expects enum numeric value
  amount: number;
  usageDate: string;
  effectiveFrom?: string;
  unit?: string | null;
  quantity?: number | null;
  floorUnitId?: string | null;
  description?: string | null;
}

export interface UsageHistoryListDto {
  items: UsageHistory[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const usageHistoriesApi = {
  // Normalize varying backend response shapes into a consistent UsageHistoryListDto
  normalizeListResponse(raw: any): UsageHistoryListDto {
    const items: UsageHistory[] =
      raw?.items ?? raw?.usageHistories ?? raw?.UsageHistories ?? [];
    const totalCount: number = raw?.totalCount ?? raw?.TotalCount ?? items.length ?? 0;
    const page: number = raw?.page ?? raw?.Page ?? raw?.pageNumber ?? raw?.PageNumber ?? 1;
    const pageSize: number = raw?.pageSize ?? raw?.PageSize ?? 10;
    const totalPages: number = raw?.totalPages ?? raw?.TotalPages ?? Math.ceil((totalCount || 0) / (pageSize || 10));

    return { items, totalCount, page, pageSize, totalPages };
  },

  async getUsageHistories(params?: {
    page?: number;
    pageSize?: number;
    propertyId?: string;
    tenantId?: string;
    chargeType?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<UsageHistoryListDto> {
    const query = new URLSearchParams();
    if (params?.page) query.append("page", String(params.page));
    if (params?.pageSize) query.append("pageSize", String(params.pageSize));
    if (params?.propertyId) query.append("propertyId", params.propertyId);
    if (params?.tenantId) query.append("tenantId", params.tenantId);
    if (params?.chargeType) query.append("chargeType", params.chargeType);
    if (params?.fromDate) query.append("fromDate", params.fromDate);
    if (params?.toDate) query.append("toDate", params.toDate);
    const url = `${API_BASE_URL}/UsageHistories${query.toString() ? `?${query.toString()}` : ""}`;
    const res = await fetch(url, { headers: createHeaders() });
    const raw = await handleResponse<any>(res);
    return usageHistoriesApi.normalizeListResponse(raw);
  },

  async getById(id: string): Promise<UsageHistory> {
    const res = await fetch(`${API_BASE_URL}/UsageHistories/${id}`, { headers: createHeaders() });
    return handleResponse<UsageHistory>(res);
  },

  async getByProperty(propertyId: string, page = 1, pageSize = 10): Promise<UsageHistoryListDto> {
    const url = `${API_BASE_URL}/UsageHistories/property/${propertyId}?page=${page}&pageSize=${pageSize}`;
    const res = await fetch(url, { headers: createHeaders() });
    const raw = await handleResponse<any>(res);
    return usageHistoriesApi.normalizeListResponse(raw);
  },

  async getByTenant(tenantId: string, page = 1, pageSize = 10): Promise<UsageHistoryListDto> {
    const url = `${API_BASE_URL}/UsageHistories/tenant/${tenantId}?page=${page}&pageSize=${pageSize}`;
    const res = await fetch(url, { headers: createHeaders() });
    const raw = await handleResponse<any>(res);
    return usageHistoriesApi.normalizeListResponse(raw);
  },

  async getMine(page = 1, pageSize = 10): Promise<UsageHistoryListDto> {
    const url = `${API_BASE_URL}/UsageHistories/me?page=${page}&pageSize=${pageSize}`;
    const res = await fetch(url, { headers: createHeaders() });
    const raw = await handleResponse<any>(res);
    return usageHistoriesApi.normalizeListResponse(raw);
  },

  async create(dto: CreateUsageHistoryDto): Promise<UsageHistory> {
    const res = await fetch(`${API_BASE_URL}/UsageHistories`, {
      method: "POST",
      headers: createHeaders(),
      body: JSON.stringify(dto),
    });
    return handleResponse<UsageHistory>(res);
  },

  async delete(id: string): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/UsageHistories/${id}`, {
      method: "DELETE",
      headers: createHeaders(),
    });
    return handleResponse<void>(res);
  },
};