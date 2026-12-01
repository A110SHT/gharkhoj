// API service for GharKhoj backend integration
export const API_BASE_URL = 'http://localhost:5087/api';
// Origin (without /api) used to resolve backend-served image paths like /uploads/...
export const API_ORIGIN = 'http://localhost:5087';

// Normalize image URLs returned by backend. If path starts with '/', prefix API_ORIGIN.
export const resolveImageUrl = (url?: string): string | undefined => {
  if (!url) return url;
  // Already absolute http(s)
  if (/^https?:\/\//i.test(url)) return url;
  // Ensure leading slash
  const normalized = url.startsWith('/') ? url : `/${url}`;
  return `${API_ORIGIN}${normalized}`;
};

// ------- Lightweight in-memory caches to reduce duplicate calls on homepage -------
// Cache dropdowns for a short TTL and dedupe in-flight requests
let dropdownsCache: DropdownLists | null = null;
let dropdownsCacheAt: number = 0;
let dropdownsInflight: Promise<DropdownLists> | null = null;
const DROPDOWNS_TTL_MS = 5 * 60 * 1000; // 5 minutes

// Cache counts for search terms and property types with TTL and de-duplication
type CountCacheEntry = { count: number; ts: number; inflight?: Promise<number> };
const SEARCH_COUNT_TTL_MS = 5 * 60 * 1000; // 5 minutes
const TYPE_COUNT_TTL_MS = 5 * 60 * 1000; // 5 minutes
const searchCountCache = new Map<string, CountCacheEntry>();
const typeCountCache = new Map<string, CountCacheEntry>();

// Basic runtime validators to guard against malformed responses
const isRecordOfStringArray = (obj: any): obj is Record<string, string[]> => {
  if (!obj || typeof obj !== 'object') return false;
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (!Array.isArray(v) || !v.every((x) => typeof x === 'string')) return false;
  }
  return true;
};

const normalizeDropdowns = (raw: any): DropdownLists => {
  // Unwrap common API envelope shapes first
  const src = raw?.data ?? raw?.result?.data ?? raw;

  // Support both camelCase and PascalCase keys from backend
  const rawGroups = isRecordOfStringArray(src?.groups)
    ? src.groups
    : isRecordOfStringArray(src?.Groups)
    ? src.Groups
    : undefined;

  const groups: Record<string, string[]> = rawGroups ?? {
    'Property Types': Array.isArray(src?.propertyTypes)
      ? src.propertyTypes
      : Array.isArray(src?.PropertyTypes)
      ? src.PropertyTypes
      : [],
    'Rental Scopes': Array.isArray(src?.rentalScopes)
      ? src.rentalScopes
      : Array.isArray(src?.RentalScopes)
      ? src.RentalScopes
      : [],
    'Amenities': Array.isArray(src?.amenities)
      ? src.amenities
      : Array.isArray(src?.Amenities)
      ? src.Amenities
      : [],
  };

  // Derive explicit arrays from groups when envelope uses only groups
  const propertyTypes = Array.isArray(src?.propertyTypes)
    ? src.propertyTypes
    : Array.isArray(src?.PropertyTypes)
    ? src.PropertyTypes
    : groups['Property Types'];

  const rentalScopes = Array.isArray(src?.rentalScopes)
    ? src.rentalScopes
    : Array.isArray(src?.RentalScopes)
    ? src.RentalScopes
    : groups['Rental Scopes'];

  const amenities = Array.isArray(src?.amenities)
    ? src.amenities
    : Array.isArray(src?.Amenities)
    ? src.Amenities
    : groups['Amenities'];

  return {
    groups,
    propertyTypes,
    rentalScopes,
    amenities,
  };
};

// Exponential backoff with jitter for retries
const withRetry = async <T>(fn: () => Promise<T>, attempts = 3, baseDelayMs = 200): Promise<T> => {
  let lastErr: any;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const backoff = baseDelayMs * Math.pow(2, i) + Math.floor(Math.random() * 100);
      await new Promise((r) => setTimeout(r, backoff));
    }
  }
  throw lastErr;
};

// Types for API responses
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  data: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

// View model for role API permissions
export interface RoleApiPermissionView {
  role: string;
  controller: string;
  action: string;
  httpMethod: string;
  routeTemplate: string;
}

// Saved Properties types
export interface SavedProperty {
  id: string;
  userId: string;
  propertyId: string;
  savedAt: string;
  property?: Property;
}

export interface SavedPropertyListResponse {
  data: SavedProperty[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  createdAt: string;
  updatedAt: string;
  roles: string[];
  isVerified?: boolean;
}

// Request payload for updating a user profile
export interface UpdateUserRequest {
  fullName?: string;
  phone?: string;
  avatarUrl?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  isVerified?: boolean;
}

export interface ChangePasswordRequest {
  currentPassword?: string;
  newPassword: string;
  confirmNewPassword: string;
}

// System-configurable dropdown lists used across the app
export interface DropdownLists {
  // Dynamic groups: key is the main dropdown name
  groups: Record<string, string[]>;
  // Legacy fields for backward compatibility
  propertyTypes?: string[];
  rentalScopes?: string[];
  amenities?: string[];
}

// Additional services attached to a property (e.g., waste management)
export interface ServiceItem {
  name: string;
  price: number;
  type?: 'fixed' | 'per_unit';
}

export interface Property {
  id: string;
  title: string;
  description: string;
  price: number;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  bedrooms: number;
  bathrooms: number;
  squareFeet: number;
  propertyType: string;
  status: string;
  images: string[];
  // Main display image (resolved URL)
  displayImage?: string;
  amenities: string[];
  ownerId: string;
  ownerName: string;
  createdAt: string;
  updatedAt: string;
  // Rental mode and optional floors/units for "units" scope
  rentalScope?: 'full_house' | 'units';
  floors?: {
    floorNumber: number;
    units: {
      unitLabel: string;
      id?: string; // optional unit id for mapping
      bedrooms?: number;
      bathrooms?: number;
      areaSqft: number;
      rent?: number;
      securityDeposit?: number;
      images?: string[];
    }[];
  }[];
  // Geo coordinates
  latitude?: number;
  longitude?: number;
  // Utility pricing
  waterPricePerUnit?: number;
  electricityPricePerUnit?: number;
  // Additional services
  services?: ServiceItem[];
}

// Create property payloads support rental scopes and nested floors/units
export interface CreateUnitRequest {
  unitLabel: string;
  bedrooms?: number;
  bathrooms?: number;
  areaSqft: number;
  rent?: number;
  securityDeposit?: number;
  images?: string[]; // optional: if unit-level images are supported later
}

export interface CreateFloorRequest {
  floorNumber: number;
  units: CreateUnitRequest[];
}

export interface CreatePropertyRequest {
  title: string;
  description?: string;
  rentalScope: 'full_house' | 'units';
  // Common location fields
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  propertyType?: string;
  amenities?: string[];
  // Optional display image file name (set after upload)
  displayImage?: string;
  // Full house-only details
  price?: number;
  bedrooms?: number;
  bathrooms?: number;
  squareFeet?: number;
  // Units-only structure
  floors?: CreateFloorRequest[];
  // Geo coordinates
  latitude?: number;
  longitude?: number;
  // Utility pricing
  waterPricePerUnit?: number;
  electricityPricePerUnit?: number;
  // Additional services
  services?: ServiceItem[];
}

// Update property payload supports changing rentalScope and sending floors/units
export interface UpdatePropertyRequest {
  title?: string;
  description?: string;
  rentalScope?: 'full_house' | 'units';
  // Common location fields
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  propertyType?: string;
  amenities?: string[];
  status?: string;
  images?: string[];
  // Optional display image file name
  displayImage?: string;
  // Full house-only details
  price?: number;
  bedrooms?: number;
  bathrooms?: number;
  squareFeet?: number;
  // Units-only structure
  floors?: CreateFloorRequest[];
  // Geo coordinates
  latitude?: number;
  longitude?: number;
  // Utility pricing
  waterPricePerUnit?: number;
  electricityPricePerUnit?: number;
  // Additional services
  services?: ServiceItem[];
}

export interface Tenant {
  id: string;
  propertyId: string;
  userId?: string;
  name: string;
  email: string;
  phone: string;
  securityDeposit: number;
  monthlyRent: number;
  leaseStartDate: string;
  leaseEndDate: string;
  status: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  property?: Property;
  user?: User;
  unitNumber?: string;
  floorUnitId?: string | null;
}

export interface CreateTenantRequest {
  propertyId: string;
  userId?: string;
  name: string;
  email: string;
  phone: string;
  securityDeposit: number;
  monthlyRent: number;
  leaseStartDate: string;
  leaseEndDate: string;
  status?: string;
  notes?: string;
  unitNumber?: string;
}

export interface UpdateTenantRequest {
  name?: string;
  email?: string;
  phone?: string;
  securityDeposit?: number;
  monthlyRent?: number;
  leaseStartDate?: string;
  leaseEndDate?: string;
  status?: string;
  notes?: string;
  unitNumber?: string;
}

export interface TenantRequest {
  tenants: Tenant[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

// Tenant link request types
export interface TenantLinkRequest {
  id: string;
  propertyId: string;
  inviterUserId: string;
  inviteeEmail?: string;
  inviteePhone?: string;
  status: string;
  tokenExpiresAt: string;
  createdAt: string;
  acceptedAt?: string;
  rejectedAt?: string;
}

export interface InitiateTenantLinkPayload {
  propertyId: string;
  email?: string;
  phone?: string;
  message?: string;
  unitNumber?: string;
}

export interface InitiateTenantLinkResponse {
  success: boolean;
  token: string;
  requestId: string;
}

export interface VerifyTenantLinkPayload {
  token: string;
  accept: boolean;
}

export interface VerifyTenantLinkResponse {
  success?: boolean;
  requiresRegistration?: boolean;
  warnings?: string[];
}

// Invoice interfaces
export interface Invoice {
  id: string;
  invoiceNumber: string;
  propertyId: string;
  tenantId: string;
  issuedBy: string;
  issueDate: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  status: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  propertyTitle?: string;
  tenantName?: string;
  issuedByName?: string;
  unitNumber?: string;
  items: InvoiceItem[];
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  category?: string;
  createdAt: string;
}

export interface CreateInvoiceRequest {
  propertyId: string;
  tenantId: string;
  issuedBy: string;
  issueDate: string;
  dueDate: string;
  totalAmount: number;
  notes?: string;
  items: CreateInvoiceItemRequest[];
}

export interface CreateInvoiceItemRequest {
  description: string;
  quantity: number;
  unitPrice: number;
  category?: string;
}

export interface UpdateInvoiceRequest {
  issueDate?: string;
  dueDate?: string;
  totalAmount?: number;
  status?: string;
  notes?: string;
}

export interface InvoiceListResponse {
  invoices: Invoice[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface Payment {
  id: string;
  invoiceId: string;
  tenantId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  transactionId?: string;
  status: string;
  notes?: string;
  createdAt: string;
  invoiceNumber?: string;
  tenantName?: string;
  propertyTitle?: string;
}

export interface CreatePaymentRequest {
  invoiceId: string;
  tenantId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  transactionId?: string;
  notes?: string;
}

export interface PaymentListResponse {
  payments: Payment[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: User;
  errorMessage?: string;
  statusCode?: number;
  errors?: Record<string, string[]>;
}

// Helper function to get auth token from localStorage
const getAuthToken = (): string | null => {
  return localStorage.getItem('auth_token');
};

// Helper function to create headers with auth token
export const createHeaders = (includeAuth: boolean = true): HeadersInit => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (includeAuth) {
    const token = getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  return headers;
};

// Helper function to handle API responses
export const handleResponse = async <T>(response: Response): Promise<T> => {
  // Handle 204 No Content gracefully
  if (response.status === 204) {
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    // Return undefined for void responses
    return undefined as unknown as T;
  }

  const text = await response.text().catch(() => '');
  let json: any = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    // Non-JSON body; keep as text for error messaging
    json = { message: text };
  }

  if (!response.ok) {
    const message = json?.message || json?.error || `HTTP error! status: ${response.status}`;
    throw new Error(message);
  }
  return json as T;
};

// API Modules
const authApi = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: createHeaders(),
      body: JSON.stringify({ email, password }),
    });
    return handleResponse<AuthResponse>(response);
  },

  register: async (name: string, email: string, password: string, confirmPassword: string, role: string = 'Tenant', phone?: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: createHeaders(),
      body: JSON.stringify({ fullName: name, email, password, confirmPassword, phone, role }),
    });
    return handleResponse<AuthResponse>(response);
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: createHeaders(true),
    });
    const user = await handleResponse<User>(response);
    // Normalize avatarUrl to absolute URL for frontend rendering
    user.avatarUrl = resolveImageUrl(user.avatarUrl);
    return user;
  },

  verifyEmail: async (token: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_BASE_URL}/auth/verify-email`, {
      method: 'POST',
      headers: createHeaders(false),
      body: JSON.stringify({ token }),
    });
    return handleResponse<AuthResponse>(response);
  },

  resendVerification: async (email: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_BASE_URL}/auth/resend-verification`, {
      method: 'POST',
      headers: createHeaders(false),
      body: JSON.stringify({ email }),
    });
    return handleResponse<AuthResponse>(response);
  },

  forgotPassword: async (email: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: createHeaders(false),
      body: JSON.stringify({ email }),
    });
    return handleResponse<AuthResponse>(response);
  },

  resetPassword: async (token: string, newPassword: string): Promise<AuthResponse> => {
    const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: 'POST',
      headers: createHeaders(false),
      body: JSON.stringify({ token, newPassword }),
    });
    return handleResponse<AuthResponse>(response);
  },
};

// Roles API
const rolesApi = {
  getAllowed: async (): Promise<string[]> => {
    const response = await fetch(`${API_BASE_URL}/roles`, {
      headers: createHeaders(false),
    });
    return handleResponse<string[]>(response);
  },
  getPublic: async (): Promise<string[]> => {
    const response = await fetch(`${API_BASE_URL}/roles/public`, {
      headers: createHeaders(false),
    });
    return handleResponse<string[]>(response);
  },
  create: async (role: string, isPubliclyRegisterable: boolean = false): Promise<{ message: string }> => {
    const response = await fetch(`${API_BASE_URL}/roles`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify({ role, isPubliclyRegisterable }),
    });
    return handleResponse<{ message: string }>(response);
  },
  setPublic: async (role: string, isPublic: boolean): Promise<{ message: string }> => {
    const response = await fetch(`${API_BASE_URL}/roles/public/${encodeURIComponent(role)}`, {
      method: 'PUT',
      headers: createHeaders(true),
      body: JSON.stringify({ isPublic }),
    });
    return handleResponse<{ message: string }>(response);
  },
  rename: async (oldName: string, newName: string): Promise<{ message: string }> => {
    const response = await fetch(`${API_BASE_URL}/roles/rename`, {
      method: 'PUT',
      headers: createHeaders(true),
      body: JSON.stringify({ oldName, newName }),
    });
    return handleResponse<{ message: string }>(response);
  },
  remove: async (role: string): Promise<{ message: string }> => {
    const response = await fetch(`${API_BASE_URL}/roles/${encodeURIComponent(role)}`, {
      method: 'DELETE',
      headers: createHeaders(true),
    });
    return handleResponse<{ message: string }>(response);
  },
};

const propertiesApi = {
  getAll: async (
    page: number = 1,
    pageSize: number = 10,
    filters?: {
      search?: string;
      city?: string;
      propertyType?: string;
      status?: string;
      minPrice?: number;
      maxPrice?: number;
      bedrooms?: number;
      bathrooms?: number;
    }
  ): Promise<PaginatedResponse<Property>> => {
    const queryParams = new URLSearchParams();
    queryParams.append('pageNumber', page.toString());
    queryParams.append('pageSize', pageSize.toString());
    if (filters?.search) queryParams.append('search', filters.search);
    if (filters?.city) queryParams.append('city', filters.city);
    if (filters?.propertyType) queryParams.append('propertyType', filters.propertyType);
    if (filters?.status) queryParams.append('status', filters.status);
    if (typeof filters?.minPrice === 'number') queryParams.append('minPrice', String(filters!.minPrice));
    if (typeof filters?.maxPrice === 'number') queryParams.append('maxPrice', String(filters!.maxPrice));
    if (typeof filters?.bedrooms === 'number') queryParams.append('bedrooms', String(filters!.bedrooms));
    if (typeof filters?.bathrooms === 'number') queryParams.append('bathrooms', String(filters!.bathrooms));

    const response = await fetch(`${API_BASE_URL}/properties?${queryParams.toString()}`, {
      headers: createHeaders(false),
    });
    const data = await handleResponse<PaginatedResponse<Property>>(response);
    // Normalize image URLs for each property item
    return {
      ...data,
      data: (data.data || []).map(p => ({
        ...p,
        images: (p.images || []).map(img => resolveImageUrl(img)!),
        displayImage: resolveImageUrl(p.displayImage)
      }))
    };
  },

  // Fetch properties by owner ID (requires auth; Landlord or Admin)
  getByOwner: async (ownerId: string): Promise<Property[]> => {
    const response = await fetch(`${API_BASE_URL}/properties/owner/${ownerId}`, {
      method: 'GET',
      headers: createHeaders(true),
    });
    const data = await handleResponse<Property[]>(response);
    // Normalize image URLs
    return data.map(p => ({
      ...p,
      images: (p.images || []).map(img => resolveImageUrl(img)!),
      displayImage: resolveImageUrl(p.displayImage)
    }));
  },

  // Fetch properties owned by the authenticated user (Landlord)
  getMine: async (): Promise<Property[]> => {
    const response = await fetch(`${API_BASE_URL}/properties/me`, {
      method: 'GET',
      headers: createHeaders(true),
    });
    const data = await handleResponse<Property[]>(response);
    return data.map(p => ({
      ...p,
      images: (p.images || []).map(img => resolveImageUrl(img)!),
      displayImage: resolveImageUrl(p.displayImage)
    }));
  },

  getById: async (id: string): Promise<Property> => {
    const response = await fetch(`${API_BASE_URL}/properties/${id}`, {
      headers: createHeaders(true),
    });
    const data = await handleResponse<Property>(response);
    // Normalize image URLs similar to getByOwner
    return {
      ...data,
      images: (data.images || []).map((img) => resolveImageUrl(img)!),
      displayImage: resolveImageUrl(data.displayImage),
      floors: (data.floors || []).map((f) => ({
        ...f,
        units: (f.units || []).map((u) => ({
          ...u,
          images: (u.images || []).map((img) => resolveImageUrl(img)!)
        }))
      }))
    } as Property;
  },

  create: async (property: CreatePropertyRequest): Promise<Property> => {
    const response = await fetch(`${API_BASE_URL}/properties`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify(property),
    });
    return handleResponse<Property>(response);
  },

  update: async (id: string, property: UpdatePropertyRequest): Promise<Property> => {
    const response = await fetch(`${API_BASE_URL}/properties/${id}`, {
      method: 'PUT',
      headers: createHeaders(true),
      body: JSON.stringify(property),
    });
    return handleResponse<Property>(response);
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/properties/${id}`, {
      method: 'DELETE',
      headers: createHeaders(true),
    });
    await handleResponse<void>(response);
  },

  uploadImages: async (id: string, files: File[]): Promise<string[]> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    const response = await fetch(`${API_BASE_URL}/properties/${id}/images`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getAuthToken()}`,
      },
      body: formData,
    });
    const uploaded = await handleResponse<string[]>(response);
    // Normalize any relative URLs from backend
    return uploaded.map((u) => resolveImageUrl(u)!).filter(Boolean) as string[];
  },

  deleteImage: async (id: string, fileName: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/properties/${id}/images/${encodeURIComponent(fileName)}`, {
      method: 'DELETE',
      headers: createHeaders(true),
    });
    await handleResponse<void>(response);
  },

  // Lightweight count-only endpoint to avoid fetching full lists
  getCount: async (filters?: {
    search?: string;
    city?: string;
    propertyType?: string;
    status?: string;
    minPrice?: number;
    maxPrice?: number;
    bedrooms?: number;
    bathrooms?: number;
  }): Promise<number> => {
    const queryParams = new URLSearchParams();
    if (filters?.search) queryParams.append('search', filters.search);
    if (filters?.city) queryParams.append('city', filters.city);
    if (filters?.propertyType) queryParams.append('propertyType', filters.propertyType);
    if (filters?.status) queryParams.append('status', filters.status);
    if (typeof filters?.minPrice === 'number') queryParams.append('minPrice', String(filters!.minPrice));
    if (typeof filters?.maxPrice === 'number') queryParams.append('maxPrice', String(filters!.maxPrice));
    if (typeof filters?.bedrooms === 'number') queryParams.append('bedrooms', String(filters!.bedrooms));
    if (typeof filters?.bathrooms === 'number') queryParams.append('bathrooms', String(filters!.bathrooms));

    const response = await fetch(`${API_BASE_URL}/properties/count?${queryParams.toString()}`, {
      headers: createHeaders(false),
    });
    const raw: any = await handleResponse<any>(response);
    const count = Number(raw?.totalCount ?? raw?.TotalCount ?? 0);
    return Number.isFinite(count) ? count : 0;
  },

  // Bulk-count endpoint for multiple filter groups in one request
  getBulkCounts: async (
    items: Array<{
      key: string;
      search?: string;
      city?: string;
      propertyType?: string;
      status?: string;
      minPrice?: number;
      maxPrice?: number;
      bedrooms?: number;
      bathrooms?: number;
    }>
  ): Promise<Record<string, number>> => {
    const response = await fetch(`${API_BASE_URL}/properties/bulk-count`, {
      method: 'POST',
      headers: createHeaders(false),
      body: JSON.stringify({ items }),
    });
    const raw: any = await handleResponse<any>(response);
    const counts = raw?.counts ?? raw?.Counts ?? {};
    const normalized: Record<string, number> = {};
    for (const [k, v] of Object.entries(counts)) {
      const num = Number(v);
      normalized[k] = Number.isFinite(num) ? num : 0;
    }
    return normalized;
  },
};

// Homepage helpers: cached count lookups and deferred-friendly utilities
const homepageHelpers = {
  // Fetch aggregated homepage data from backend in a single call
  getSummary: async (): Promise<{
    areas: Record<string, number>;
    types: Record<string, number>;
  }> => {
    const response = await fetch(`${API_BASE_URL.replace(/\/$/, '')}/homepage`, {
      headers: createHeaders(false),
    });
    const raw: any = await handleResponse<any>(response);
    // Normalize various possible shapes
    const areaCounts = raw?.areaCounts ?? raw?.areas ?? raw?.AreaCounts ?? raw?.Areas ?? {};
    const typeCounts = raw?.typeCounts ?? raw?.types ?? raw?.TypeCounts ?? raw?.Types ?? {};
    const normalize = (src: any): Record<string, number> => {
      if (Array.isArray(src)) {
        const out: Record<string, number> = {};
        for (const itm of src) {
          const key = itm?.name ?? itm?.area ?? itm?.key ?? itm?.Name ?? itm?.Area ?? itm?.Key;
          const val = Number(itm?.count ?? itm?.Count ?? 0);
          if (key) out[String(key)] = Number.isFinite(val) ? val : 0;
        }
        return out;
      }
      if (src && typeof src === 'object') {
        const out: Record<string, number> = {};
        for (const [k, v] of Object.entries(src)) {
          const num = Number(v);
          out[k] = Number.isFinite(num) ? num : 0;
        }
        return out;
      }
      return {};
    };
    return {
      areas: normalize(areaCounts),
      types: normalize(typeCounts),
    };
  },
  // Get property totalCount by full-address search term with TTL cache and retry
  getCountBySearch: async (term: string): Promise<number> => {
    const key = term.trim().toLowerCase();
    if (!key) return 0;
    const entry = searchCountCache.get(key);
    const now = Date.now();
    if (entry && now - entry.ts < SEARCH_COUNT_TTL_MS && typeof entry.count === 'number') {
      return entry.count;
    }
    if (entry?.inflight) {
      try {
        return await entry.inflight;
      } catch {
        // Return stale count if available
        return typeof entry.count === 'number' ? entry.count : 0;
      }
    }
    const inflight = withRetry(async () => {
      const count = await propertiesApi.getCount({ search: term });
      searchCountCache.set(key, { count, ts: Date.now() });
      return count;
    }, 2);
    searchCountCache.set(key, { count: entry?.count ?? 0, ts: entry?.ts ?? 0, inflight });
    try {
      return await inflight;
    } catch {
      const stale = searchCountCache.get(key);
      return typeof stale?.count === 'number' ? stale!.count : 0;
    }
  },

  // Get property totalCount by propertyType with TTL cache and retry
  getCountByType: async (type: string): Promise<number> => {
    const key = type.trim().toLowerCase();
    if (!key) return 0;
    const entry = typeCountCache.get(key);
    const now = Date.now();
    if (entry && now - entry.ts < TYPE_COUNT_TTL_MS && typeof entry.count === 'number') {
      return entry.count;
    }
    if (entry?.inflight) {
      try {
        return await entry.inflight;
      } catch {
        return typeof entry.count === 'number' ? entry.count : 0;
      }
    }
    const inflight = withRetry(async () => {
      const count = await propertiesApi.getCount({ propertyType: type });
      typeCountCache.set(key, { count, ts: Date.now() });
      return count;
    }, 2);
    typeCountCache.set(key, { count: entry?.count ?? 0, ts: entry?.ts ?? 0, inflight });
    try {
      return await inflight;
    } catch {
      const stale = typeCountCache.get(key);
      return typeof stale?.count === 'number' ? stale!.count : 0;
    }
  },
  // Bulk counts for multiple area search terms in one call
  getCountsBySearchTerms: async (terms: string[]): Promise<Record<string, number>> => {
    const sanitized = (terms || []).map(t => String(t || '').trim()).filter(t => t.length > 0);
    if (sanitized.length === 0) return {};
    const items = sanitized.map(t => ({ key: t, search: t }));
    const result = await withRetry(async () => propertiesApi.getBulkCounts(items), 2);
    const now = Date.now();
    for (const t of sanitized) {
      const k = t.toLowerCase();
      const c = Number(result[t] ?? 0);
      searchCountCache.set(k, { count: c, ts: now });
    }
    return result;
  },

  // Bulk counts for multiple property types in one call
  getCountsByTypes: async (types: string[]): Promise<Record<string, number>> => {
    const sanitized = (types || []).map(t => String(t || '').trim()).filter(t => t.length > 0);
    if (sanitized.length === 0) return {};
    const items = sanitized.map(t => ({ key: t, propertyType: t }));
    const result = await withRetry(async () => propertiesApi.getBulkCounts(items), 2);
    const now = Date.now();
    for (const t of sanitized) {
      const k = t.toLowerCase();
      const c = Number(result[t] ?? 0);
      typeCountCache.set(k, { count: c, ts: now });
    }
    return result;
  },
  // Homepage Settings contracts
  getSettings: async (): Promise<{
    banner: {
      mediaType: 'image' | 'video';
      url: string;
      title?: string;
      subtitle?: string;
      ctaLabel?: string;
      ctaUrl?: string;
    };
    popularAreas: string[];
    propertyTiles: Array<{
      typeKey: string;
      label?: string;
      showCount: boolean;
      imageUrl?: string;
    }>;
  }> => {
    const res = await withRetry(() => fetch(`${API_BASE_URL}/Homepage/settings`, {
      headers: createHeaders(true),
    }));
    // Backend returns bare DTO on success via ApiResponse.CreateResult; on failure, an { error } object.
    // Also support optional envelopes like { success, data } when present.
    const rawAny: any = await handleResponse<any>(res);
    if (rawAny && typeof rawAny === 'object' && 'error' in rawAny && rawAny.error) {
      throw new Error(String(rawAny.error));
    }
    const raw = (rawAny?.data ?? rawAny?.result?.data ?? rawAny) || {};
    // Normalize shape with defaults
    return {
      banner: {
        mediaType: raw?.banner?.mediaType === 'video' ? 'video' : 'image',
        url: raw?.banner?.url || '/placeholder.svg',
        title: raw?.banner?.title || 'Find Your Perfect Home',
        subtitle: raw?.banner?.subtitle || 'Browse curated listings from trusted owners and agencies',
        ctaLabel: raw?.banner?.ctaLabel || 'Browse Properties',
        ctaUrl: raw?.banner?.ctaUrl || '/properties',
      },
      popularAreas: Array.isArray(raw?.popularAreas) ? raw.popularAreas.slice(0, 16) : [],
      propertyTiles: Array.isArray(raw?.propertyTiles) ? raw.propertyTiles.slice(0, 16).map((t: any) => ({
        typeKey: String(t?.typeKey || '').trim(),
        label: String(t?.label || '').trim() || undefined,
        showCount: Boolean(t?.showCount),
        imageUrl: t?.imageUrl ? String(t.imageUrl) : undefined,
      })) : [],
    };
  },

  updateSettings: async (payload: {
    banner: {
      mediaType: 'image' | 'video';
      url: string;
      title?: string;
      subtitle?: string;
      ctaLabel?: string;
      ctaUrl?: string;
    };
    popularAreas: string[];
    propertyTiles: Array<{
      typeKey: string;
      label?: string;
      showCount: boolean;
      imageUrl?: string;
    }>;
  }): Promise<{ message: string }> => {
    const res = await withRetry(() => fetch(`${API_BASE_URL}/Homepage/settings`, {
      method: 'PUT',
      headers: createHeaders(true),
      body: JSON.stringify(payload),
    }));
    // Accept both bare { message } and envelope shapes; surface API error if present
    const raw: any = await handleResponse<any>(res);
    if (raw && typeof raw === 'object' && 'error' in raw && raw.error) {
      throw new Error(String(raw.error) || 'Failed to update homepage settings');
    }
    const message = raw?.message || raw?.data?.message || 'Homepage settings updated';
    return { message };
  },
};

const tenantsApi = {
  getAll: async (page: number = 1, pageSize: number = 10): Promise<PaginatedResponse<Tenant>> => {
    const response = await fetch(`${API_BASE_URL}/tenants?page=${page}&pageSize=${pageSize}`, {
      headers: createHeaders(true),
    });
    // Normalize varying backend shapes to a consistent PaginatedResponse
    const raw: any = await handleResponse<any>(response);
    const tenantsArray: Tenant[] = Array.isArray(raw?.data)
      ? raw.data
      : Array.isArray(raw?.tenants)
        ? raw.tenants
        : [];

    const normalized: PaginatedResponse<Tenant> = {
      data: tenantsArray,
      totalCount: raw?.totalCount ?? raw?.total_count ?? tenantsArray.length,
      pageNumber: raw?.pageNumber ?? raw?.page_number ?? page,
      pageSize: raw?.pageSize ?? raw?.page_size ?? pageSize,
      totalPages: raw?.totalPages ?? raw?.total_pages ?? Math.max(1, Math.ceil((raw?.totalCount ?? tenantsArray.length) / (raw?.pageSize ?? pageSize))),
    };
    return normalized;
  },

  getMe: async (): Promise<Tenant> => {
    const response = await fetch(`${API_BASE_URL}/tenants/me`, {
      headers: createHeaders(true),
    });
    return handleResponse<Tenant>(response);
  },

  getById: async (id: string): Promise<Tenant> => {
    const response = await fetch(`${API_BASE_URL}/tenants/${id}`, {
      headers: createHeaders(true),
    });
    return handleResponse<Tenant>(response);
  },

  create: async (tenant: CreateTenantRequest): Promise<Tenant> => {
    const response = await fetch(`${API_BASE_URL}/tenants`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify(tenant),
    });
    return handleResponse<Tenant>(response);
  },

  update: async (id: string, tenant: UpdateTenantRequest): Promise<Tenant> => {
    const response = await fetch(`${API_BASE_URL}/tenants/${id}`, {
      method: 'PUT',
      headers: createHeaders(true),
      body: JSON.stringify(tenant),
    });
    return handleResponse<Tenant>(response);
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/tenants/${id}`, {
      method: 'DELETE',
      headers: createHeaders(true),
    });
    await handleResponse<void>(response);
  },

  getByProperty: async (propertyId: string): Promise<Tenant[]> => {
    const response = await fetch(`${API_BASE_URL}/tenants/property/${propertyId}`, {
      headers: createHeaders(true),
    });
    const raw: any = await handleResponse<any>(response);
    // Normalize varying backend shapes: array or { tenants/data }
    if (Array.isArray(raw)) return raw;
    const list = raw?.tenants ?? raw?.Tenants ?? raw?.data ?? raw?.Data ?? [];
    return Array.isArray(list) ? list : [];
  },
};

const usersApi = {
  getAll: async (
    page: number = 1,
    pageSize: number = 10,
    role?: string,
    search?: string
  ): Promise<PaginatedResponse<User>> => {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: pageSize.toString(),
    });
    if (role) params.append('role', role);
    if (search) params.append('search', search);

    const response = await fetch(`${API_BASE_URL}/users?${params}`, {
      headers: createHeaders(true),
    });
    // Normalize varying backend shapes to a consistent PaginatedResponse<User>
    const raw: any = await handleResponse<any>(response);
    const usersArray: any[] = Array.isArray(raw?.data)
      ? raw.data
      : Array.isArray(raw?.users)
        ? raw.users
        : Array.isArray(raw?.Users)
          ? raw.Users
          : [];

    const normalized: PaginatedResponse<User> = {
      data: usersArray.map((u: any) => ({
        ...u,
        isVerified: typeof u?.isVerified === 'boolean'
          ? u.isVerified
          : typeof u?.IsVerified === 'boolean'
            ? u.IsVerified
            : typeof u?.IsEmailVerified === 'boolean'
              ? u.IsEmailVerified
              : typeof u?.isEmailVerified === 'boolean'
                ? u.isEmailVerified
                : false,
        roles: Array.isArray(u?.roles)
          ? u.roles
          : Array.isArray(u?.Roles)
            ? u.Roles
            : [],
      })),
      totalCount: raw?.totalCount ?? raw?.TotalCount ?? usersArray.length,
      pageNumber: raw?.pageNumber ?? raw?.PageNumber ?? page,
      pageSize: raw?.pageSize ?? raw?.PageSize ?? pageSize,
      totalPages: raw?.totalPages ?? raw?.TotalPages ?? Math.max(1, Math.ceil((raw?.totalCount ?? usersArray.length) / (raw?.pageSize ?? pageSize))),
    };
    return normalized;
  },

  getById: async (id: string): Promise<User> => {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      headers: createHeaders(true),
    });
    const raw: any = await handleResponse<any>(response);
    const user: User = {
      ...raw,
      isVerified: typeof raw?.isVerified === 'boolean'
        ? raw.isVerified
        : typeof raw?.IsVerified === 'boolean'
          ? raw.IsVerified
          : typeof raw?.IsEmailVerified === 'boolean'
            ? raw.IsEmailVerified
            : typeof raw?.isEmailVerified === 'boolean'
              ? raw.isEmailVerified
              : false,
      roles: Array.isArray(raw?.roles)
        ? raw.roles
        : Array.isArray(raw?.Roles)
          ? raw.Roles
          : [],
    };
    user.avatarUrl = resolveImageUrl(user.avatarUrl);
    return user;
  },

  create: async (payload: { email: string; fullName?: string; phone?: string; roles?: string[]; isVerified?: boolean }): Promise<User> => {
    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify(payload),
    });
    const created = await handleResponse<User>(response);
    created.avatarUrl = resolveImageUrl(created.avatarUrl);
    return created;
  },

  update: async (id: string, user: UpdateUserRequest): Promise<User> => {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'PUT',
      headers: createHeaders(true),
      body: JSON.stringify(user),
    });
    const updated = await handleResponse<User>(response);
    updated.avatarUrl = resolveImageUrl(updated.avatarUrl);
    return updated;
  },

  uploadAvatar: async (id: string, file: File): Promise<User> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/users/${id}/avatar`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getAuthToken()}`,
      },
      body: formData,
    });
    const updated = await handleResponse<User>(response);
    updated.avatarUrl = resolveImageUrl(updated.avatarUrl);
    return updated;
  },

  changePassword: async (id: string, payload: ChangePasswordRequest): Promise<{ message: string }> => {
    const response = await fetch(`${API_BASE_URL}/users/${id}/change-password`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify(payload),
    });
    return handleResponse<{ message: string }>(response);
  },

  assignRole: async (userId: string, role: string): Promise<{ message: string }> => {
    const response = await fetch(`${API_BASE_URL}/users/assign-role`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify({ userId, role }),
    });
    return handleResponse<{ message: string }>(response);
  },

  // Bulk update roles in a single call; returns updated user
  updateRoles: async (userId: string, roles: string[]): Promise<User> => {
    const response = await fetch(`${API_BASE_URL}/users/${userId}/roles`, {
      method: 'PUT',
      headers: createHeaders(true),
      body: JSON.stringify({ roles }),
    });
    const raw: any = await handleResponse<any>(response);
    const user: User = {
      ...raw,
      isVerified: typeof raw?.isVerified === 'boolean'
        ? raw.isVerified
        : typeof raw?.IsVerified === 'boolean'
          ? raw.IsVerified
          : typeof raw?.IsEmailVerified === 'boolean'
            ? raw.IsEmailVerified
            : typeof raw?.isEmailVerified === 'boolean'
              ? raw.isEmailVerified
              : false,
      roles: Array.isArray(raw?.roles)
        ? raw.roles
        : Array.isArray(raw?.Roles)
          ? raw.Roles
          : [],
    };
    user.avatarUrl = resolveImageUrl(user.avatarUrl);
    return user;
  },

  removeRole: async (userId: string, role: string): Promise<{ message: string }> => {
    const response = await fetch(`${API_BASE_URL}/users/${userId}/roles/${encodeURIComponent(role)}`, {
      method: 'DELETE',
      headers: createHeaders(true),
    });
    return handleResponse<{ message: string }>(response);
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'DELETE',
      headers: createHeaders(true),
    });
    await handleResponse<void>(response);
  },
};

// Tenant link API
const tenantLinksApi = {
  initiate: async (payload: InitiateTenantLinkPayload): Promise<InitiateTenantLinkResponse> => {
    const response = await fetch(`${API_BASE_URL}/tenant-links/initiate`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify(payload),
    });
    return handleResponse<InitiateTenantLinkResponse>(response);
  },

  verify: async (payload: VerifyTenantLinkPayload): Promise<VerifyTenantLinkResponse> => {
    const response = await fetch(`${API_BASE_URL}/tenant-links/verify`, {
      method: 'POST',
      // Include auth header when available so accept can link the logged-in user
      headers: createHeaders(true),
      body: JSON.stringify(payload),
    });
    return handleResponse<VerifyTenantLinkResponse>(response);
  },

  getByProperty: async (propertyId: string): Promise<TenantLinkRequest[]> => {
    const response = await fetch(`${API_BASE_URL}/tenant-links/by-property/${propertyId}`, {
      method: 'GET',
      headers: createHeaders(true),
    });
    return handleResponse<TenantLinkRequest[]>(response);
  },
};

// Invoice API
const invoicesApi = {
  getAll: async (params?: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    propertyId?: string;
    tenantId?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<InvoiceListResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.propertyId) queryParams.append('propertyId', params.propertyId);
    if (params?.tenantId) queryParams.append('tenantId', params.tenantId);
    if (params?.fromDate) queryParams.append('fromDate', params.fromDate);
    if (params?.toDate) queryParams.append('toDate', params.toDate);

    const response = await fetch(`${API_BASE_URL}/invoices?${queryParams.toString()}`, {
      headers: createHeaders(true),
    });
    return handleResponse<InvoiceListResponse>(response);
  },

  getById: async (id: string): Promise<Invoice> => {
    const response = await fetch(`${API_BASE_URL}/invoices/${id}`, {
      headers: createHeaders(true),
    });
    return handleResponse<Invoice>(response);
  },

  create: async (invoice: CreateInvoiceRequest): Promise<Invoice> => {
    const response = await fetch(`${API_BASE_URL}/invoices`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify(invoice),
    });
    return handleResponse<Invoice>(response);
  },

  update: async (id: string, invoice: UpdateInvoiceRequest): Promise<Invoice> => {
    const response = await fetch(`${API_BASE_URL}/invoices/${id}`, {
      method: 'PUT',
      headers: createHeaders(true),
      body: JSON.stringify(invoice),
    });
    return handleResponse<Invoice>(response);
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/invoices/${id}`, {
      method: 'DELETE',
      headers: createHeaders(true),
    });
    await handleResponse<void>(response);
  },

  getByProperty: async (propertyId: string, params?: {
    page?: number;
    pageSize?: number;
  }): Promise<InvoiceListResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const response = await fetch(`${API_BASE_URL}/invoices/property/${propertyId}?${queryParams.toString()}`, {
      headers: createHeaders(true),
    });
    return handleResponse<InvoiceListResponse>(response);
  },

  getByTenant: async (tenantId: string, params?: {
    page?: number;
    pageSize?: number;
  }): Promise<InvoiceListResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const response = await fetch(`${API_BASE_URL}/invoices/tenant/${tenantId}?${queryParams.toString()}`, {
      headers: createHeaders(true),
    });
    return handleResponse<InvoiceListResponse>(response);
  },

  // Fetch invoices for the currently logged-in user (tenant)
  // Falls back to tenant lookup + getByTenant when /invoices/me is unavailable
  getMyInvoices: async (page: number = 1, pageSize: number = 10): Promise<InvoiceListResponse> => {
    const queryParams = new URLSearchParams();
    queryParams.append('page', page.toString());
    queryParams.append('pageSize', pageSize.toString());
    try {
      const response = await fetch(`${API_BASE_URL}/invoices/me?${queryParams.toString()}`, {
        headers: createHeaders(true),
      });
      return handleResponse<InvoiceListResponse>(response);
    } catch (err) {
      try {
        const me = await tenantsApi.getMe();
        return invoicesApi.getByTenant(me.id, { page, pageSize });
      } catch (innerErr) {
        throw err;
      }
    }
  },

  // Fetch invoices created/issued by the currently logged-in user
  // Falls back to fetching all and client-side filtering when /invoices/issued-by/me is unavailable
  getMyCreatedInvoices: async (page: number = 1, pageSize: number = 10): Promise<InvoiceListResponse> => {
    const queryParams = new URLSearchParams();
    queryParams.append('page', page.toString());
    queryParams.append('pageSize', pageSize.toString());
    try {
      const response = await fetch(`${API_BASE_URL}/invoices/issued-by/me?${queryParams.toString()}`, {
        headers: createHeaders(true),
      });
      return handleResponse<InvoiceListResponse>(response);
    } catch (err) {
      try {
        const me = await authApi.getCurrentUser();
        const all = await invoicesApi.getAll({ page, pageSize });
        const filtered = (all.invoices || []).filter((inv: any) => (inv?.issuedBy ?? inv?.IssuedBy) === me.id);
        return {
          invoices: filtered,
          totalCount: filtered.length,
          pageNumber: page,
          pageSize,
          totalPages: Math.max(1, Math.ceil((filtered.length || 0) / (pageSize || 10))),
        };
      } catch (innerErr) {
        throw err;
      }
    }
  },
};

// Payments API
const paymentsApi = {
  getAll: async (params?: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    propertyId?: string;
    tenantId?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<PaymentListResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.propertyId) queryParams.append('propertyId', params.propertyId);
    if (params?.tenantId) queryParams.append('tenantId', params.tenantId);
    if (params?.fromDate) queryParams.append('fromDate', params.fromDate);
    if (params?.toDate) queryParams.append('toDate', params.toDate);

    const response = await fetch(`${API_BASE_URL}/payments?${queryParams.toString()}`, {
      headers: createHeaders(true),
    });
    return handleResponse<PaymentListResponse>(response);
  },

  create: async (payload: CreatePaymentRequest): Promise<Payment> => {
    const response = await fetch(`${API_BASE_URL}/payments`, {
      method: 'POST',
      headers: createHeaders(true),
      body: JSON.stringify(payload),
    });
    return handleResponse<Payment>(response);
  },
};

// Export combined API
export const api = {
  auth: authApi,
  properties: propertiesApi,
  tenants: tenantsApi,
  users: usersApi,
  invoices: invoicesApi,
  roles: rolesApi,
  tenantLinks: tenantLinksApi,
  payments: paymentsApi,
  home: homepageHelpers,
  permissions: {
    getRoleApiPermissions: async (
      role?: string,
      search?: string
    ): Promise<RoleApiPermissionView[]> => {
      const params = new URLSearchParams();
      if (role) params.set('role', role);
      if (search) params.set('search', search);
      const res = await fetch(
        `${API_BASE_URL}/roles/api-permissions${params.toString() ? `?${params.toString()}` : ''}`,
        { headers: createHeaders(true) }
      );
      const raw = await handleResponse<any>(res);
      const list: any[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw?.result?.data)
        ? raw.result.data
        : [];
      return list.map((x: any) => ({
        role: String(x?.role ?? ''),
        controller: String(x?.controller ?? ''),
        action: String(x?.action ?? ''),
        httpMethod: String(x?.httpMethod ?? ''),
        routeTemplate: String(x?.routeTemplate ?? ''),
      }));
    },
  },
  settings: {
    getUserNotifications: async (): Promise<{
      email: boolean;
      sms: boolean;
      push: boolean;
      newProperties: boolean;
      priceUpdates: boolean;
      inquiries: boolean;
    }> => {
      const res = await fetch(`${API_BASE_URL}/settings/user/notifications`, {
        method: 'GET',
        headers: createHeaders(true),
      });
      return handleResponse(res);
    },

    updateUserNotifications: async (payload: {
      email: boolean;
      sms: boolean;
      push: boolean;
      newProperties: boolean;
      priceUpdates: boolean;
      inquiries: boolean;
    }): Promise<{ message: string }> => {
      const res = await fetch(`${API_BASE_URL}/settings/user/notifications`, {
        method: 'POST',
        headers: createHeaders(true),
        body: JSON.stringify(payload),
      });
      return handleResponse(res);
    },

    getUserPrivacy: async (): Promise<{
      profileVisibility: string;
      showContact: boolean;
      showActivity: boolean;
    }> => {
      const res = await fetch(`${API_BASE_URL}/settings/user/privacy`, {
        method: 'GET',
        headers: createHeaders(true),
      });
      return handleResponse(res);
    },

    updateUserPrivacy: async (payload: {
      profileVisibility: string;
      showContact: boolean;
      showActivity: boolean;
    }): Promise<{ message: string }> => {
      const res = await fetch(`${API_BASE_URL}/settings/user/privacy`, {
        method: 'POST',
        headers: createHeaders(true),
        body: JSON.stringify(payload),
      });
      return handleResponse(res);
    },

    // Dropdown lists management (admin) with TTL cache and in-flight dedupe
    getDropdowns: async (): Promise<DropdownLists> => {
      const now = Date.now();
      const cacheHasData = !!dropdownsCache && (
        (dropdownsCache.propertyTypes?.length ?? 0) > 0 ||
        (dropdownsCache.rentalScopes?.length ?? 0) > 0 ||
        (dropdownsCache.amenities?.length ?? 0) > 0 ||
        Object.values(dropdownsCache.groups || {}).some((arr) => Array.isArray(arr) && arr.length > 0)
      );
      const withinTtl = dropdownsCache && cacheHasData && now - dropdownsCacheAt < DROPDOWNS_TTL_MS;
      if (withinTtl) return dropdownsCache!;

      if (dropdownsInflight) {
        // Reuse in-flight request to prevent duplicates
        return dropdownsInflight;
      }

      dropdownsInflight = withRetry(async () => {
        const res = await fetch(`${API_BASE_URL}/settings/dropdowns`, {
          method: 'GET',
          headers: createHeaders(true),
        });
        const raw = await handleResponse<any>(res);
        const normalized = normalizeDropdowns(raw);
        dropdownsCache = normalized;
        dropdownsCacheAt = Date.now();
        dropdownsInflight = null;
        return normalized;
      }, 2);

      try {
        return await dropdownsInflight;
      } catch (err) {
        dropdownsInflight = null;
        // Fallback: return last known cache if available; else minimal empty shape
        return dropdownsCache ?? { groups: {}, propertyTypes: [], rentalScopes: [], amenities: [] };
      }
    },

    updateDropdowns: async (payload: DropdownLists): Promise<{ message: string }> => {
      const res = await fetch(`${API_BASE_URL}/settings/dropdowns`, {
        method: 'POST',
        headers: createHeaders(true),
        body: JSON.stringify({ groups: payload.groups }),
      });
      const result = await handleResponse<{ message: string }>(res);
      // Invalidate cache so fresh lists are fetched on next call
      dropdownsCache = null;
      dropdownsCacheAt = 0;
      return result;
    },
  },
  savedProperties: {
    getAll: async (page: number = 1, pageSize: number = 12): Promise<PaginatedResponse<SavedProperty>> => {
      const url = `${API_BASE_URL}/savedproperties?page=${page}&pageSize=${pageSize}`;
      const res = await fetch(url, { headers: createHeaders(true) });
      const list = await handleResponse<SavedPropertyListResponse>(res);
      // Normalize nested property image URLs for frontend safety
      const normalized = (list.data || []).map(sp => {
        if (sp.property) {
          sp.property.images = (sp.property.images || []).map(img => resolveImageUrl(img)!) as string[];
          sp.property.displayImage = resolveImageUrl(sp.property.displayImage);
          (sp.property.floors || []).forEach(f => {
            (f.units || []).forEach(u => {
              u.images = (u.images || []).map(img => resolveImageUrl(img)!) as string[];
            });
          });
        }
        return sp;
      });
      return {
        data: normalized,
        totalCount: list.totalCount,
        pageNumber: list.pageNumber,
        pageSize: list.pageSize,
        totalPages: list.totalPages,
      };
    },

    save: async (propertyId: string): Promise<SavedProperty> => {
      const url = `${API_BASE_URL}/savedproperties`;
      const res = await fetch(url, {
        method: 'POST',
        headers: createHeaders(true),
        body: JSON.stringify({ propertyId }),
      });
      const sp = await handleResponse<SavedProperty>(res);
      if (sp?.property) {
        sp.property.images = (sp.property.images || []).map(img => resolveImageUrl(img)!) as string[];
        sp.property.displayImage = resolveImageUrl(sp.property.displayImage);
        (sp.property.floors || []).forEach(f => {
          (f.units || []).forEach(u => {
            u.images = (u.images || []).map(img => resolveImageUrl(img)!) as string[];
          });
        });
      }
      return sp;
    },

    unsave: async (propertyId: string): Promise<{ message: string }> => {
      const url = `${API_BASE_URL}/savedproperties/${propertyId}`;
      const res = await fetch(url, { method: 'DELETE', headers: createHeaders(true) });
      // Backend returns plain string message via ApiResponse.CreateResult
      const msg = await handleResponse<string>(res);
      return { message: msg || 'Property unsaved successfully' };
    },
  },
};

export default api;