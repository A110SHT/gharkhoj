import { API_BASE_URL, createHeaders, handleResponse, type PaginatedResponse } from './api';

export interface MeterReadingDto {
  id: string;
  propertyId: string;
  readingType: string; // "Electricity" | "Water" | "Gas"
  reading: number;
  readingDate: string; // ISO string
  previousReading?: number | null;
  usage?: number | null;
  unit?: string | null;
  notes?: string | null;
  recordedBy: string;
  floorUnitId?: string | null;
  createdAt: string;
  propertyTitle?: string | null;
  recordedByName?: string | null;
}

export interface MeterReadingListDto {
  items: MeterReadingDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateMeterReadingDto {
  propertyId: string;
  readingType: number; // enum numeric; 0=Electricity,1=Water,2=Gas
  reading: number;
  readingDate: string; // ISO
  previousReading?: number | null;
  usage?: number | null;
  unit?: string | null;
  notes?: string | null;
  recordedBy: string; // current user id
  floorUnitId?: string | null;
  unitNumber?: string | null; // optional unit label when FloorUnitId unknown
}

export const meterReadingsApi = {
  normalizeListResponse(raw: any): MeterReadingListDto {
    const items: MeterReadingDto[] =
      raw?.items ?? raw?.meterReadings ?? raw?.MeterReadings ?? raw?.data ?? [];
    const totalCount: number = raw?.totalCount ?? raw?.TotalCount ?? raw?.total ?? items.length ?? 0;
    const page: number = raw?.page ?? raw?.Page ?? raw?.pageNumber ?? raw?.PageNumber ?? 1;
    const pageSize: number = raw?.pageSize ?? raw?.PageSize ?? 10;
    const totalPages: number = raw?.totalPages ?? raw?.TotalPages ?? Math.ceil((totalCount || 0) / (pageSize || 10));
    return { items, totalCount, page, pageSize, totalPages };
  },

  async getMeterReadings(params?: {
    page?: number;
    pageSize?: number;
    propertyId?: string;
    floorUnitId?: string;
    readingType?: string; // "Electricity" | "Water" | "Gas"
    fromDate?: string; // ISO date
    toDate?: string;   // ISO date
  }): Promise<MeterReadingListDto> {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', String(params.page));
    if (params?.pageSize) query.append('pageSize', String(params.pageSize));
    if (params?.propertyId) query.append('propertyId', params.propertyId);
    if (params?.floorUnitId) query.append('floorUnitId', params.floorUnitId);
    if (params?.readingType) query.append('readingType', params.readingType);
    if (params?.fromDate) query.append('fromDate', params.fromDate);
    if (params?.toDate) query.append('toDate', params.toDate);
    const url = `${API_BASE_URL}/MeterReadings${query.toString() ? `?${query.toString()}` : ''}`;
    const res = await fetch(url, { headers: createHeaders() });
    const raw = await handleResponse<any>(res);
    return meterReadingsApi.normalizeListResponse(raw);
  },

  async getByProperty(propertyId: string, page = 1, pageSize = 10): Promise<MeterReadingListDto> {
    const url = `${API_BASE_URL}/MeterReadings/property/${propertyId}?page=${page}&pageSize=${pageSize}`;
    const res = await fetch(url, { headers: createHeaders() });
    const raw = await handleResponse<any>(res);
    return meterReadingsApi.normalizeListResponse(raw);
  },

  async getMyMeterReadings(page = 1, pageSize = 10): Promise<MeterReadingListDto> {
    const url = `${API_BASE_URL}/MeterReadings/me?page=${page}&pageSize=${pageSize}`;
    const res = await fetch(url, { headers: createHeaders() });
    const raw = await handleResponse<any>(res);
    return meterReadingsApi.normalizeListResponse(raw);
  },

  async getById(id: string): Promise<MeterReadingDto> {
    const res = await fetch(`${API_BASE_URL}/MeterReadings/${id}`, { headers: createHeaders() });
    return handleResponse<MeterReadingDto>(res);
  },

  async create(dto: CreateMeterReadingDto): Promise<MeterReadingDto> {
    const res = await fetch(`${API_BASE_URL}/MeterReadings`, {
      method: 'POST',
      headers: createHeaders(),
      body: JSON.stringify(dto),
    });
    return handleResponse<MeterReadingDto>(res);
  },

  async delete(id: string): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/MeterReadings/${id}`, {
      method: 'DELETE',
      headers: createHeaders(),
    });
    return handleResponse<void>(res);
  },
};