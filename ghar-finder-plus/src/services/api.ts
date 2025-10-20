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
}

export interface ChangePasswordRequest {
  currentPassword?: string;
  newPassword: string;
  confirmNewPassword: string;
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
};

const propertiesApi = {
  getAll: async (page: number = 1, pageSize: number = 10): Promise<PaginatedResponse<Property>> => {
    const response = await fetch(`${API_BASE_URL}/properties?page=${page}&pageSize=${pageSize}`, {
      headers: createHeaders(true),
    });
    const data = await handleResponse<PaginatedResponse<Property>>(response);
    // Normalize image URLs for each property item
    return {
      ...data,
      data: (data.data || []).map(p => ({
        ...p,
        images: (p.images || []).map(img => resolveImageUrl(img)!)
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
      images: (p.images || []).map(img => resolveImageUrl(img)!)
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
    const response = await fetch(`${API_BASE_URL}/properties/${propertyId}/tenants`, {
      headers: createHeaders(true),
    });
    return handleResponse<Tenant[]>(response);
  },
};

const usersApi = {
  getAll: async (page: number = 1, pageSize: number = 10, role?: string): Promise<PaginatedResponse<User>> => {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: pageSize.toString(),
    });
    if (role) params.append('role', role);
    
    const response = await fetch(`${API_BASE_URL}/users?${params}`, {
      headers: createHeaders(true),
    });
    return handleResponse<PaginatedResponse<User>>(response);
  },

  getById: async (id: string): Promise<User> => {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      headers: createHeaders(true),
    });
    const user = await handleResponse<User>(response);
    user.avatarUrl = resolveImageUrl(user.avatarUrl);
    return user;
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
  },
};

export default api;