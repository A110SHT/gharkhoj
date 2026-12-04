// Mock data for properties testing for pam  test 
export const MOCK_PROPERTIES = [
  {
    id: '1',
    name: 'Sunset Apartments',
    address: '123 Main St, Downtown',
    type: 'Apartment',
    units: 24,
    tenant_count: 20,
    owner_id: '2'
  },
  {
    id: '2',
    name: 'Green Valley Complex',
    address: '456 Oak Ave, Suburbs',
    type: 'Complex',
    units: 48,
    tenant_count: 45,
    owner_id: '2'
  },
  {
    id: '3',
    name: 'City Center Tower',
    address: '789 Business Blvd, City Center',
    type: 'High-rise',
    units: 120,
    tenant_count: 115,
    owner_id: '2'
  }
];

// Mock data for tenants
export const MOCK_TENANTS = [
  {
    id: '1',
    tenant_id: '3',
    property_id: '1',
    unit_number: 'A101',
    monthly_rent: 1200,
    security_deposit: 1200,
    lease_start: '2024-01-01',
    lease_end: '2024-12-31',
    status: 'active',
    tenant: {
      full_name: 'John Tenant',
      email: 'tenant@test.com',
      phone: '+1234567890'
    },
    property: {
      name: 'Sunset Apartments'
    }
  },
  {
    id: '2',
    tenant_id: '4',
    property_id: '1',
    unit_number: 'A102',
    monthly_rent: 1300,
    security_deposit: 1300,
    lease_start: '2024-02-01',
    lease_end: '2025-01-31',
    status: 'active',
    tenant: {
      full_name: 'Jane Smith',
      email: 'jane.smith@email.com',
      phone: '+1234567891'
    },
    property: {
      name: 'Sunset Apartments'
    }
  },
  {
    id: '3',
    tenant_id: '5',
    property_id: '2',
    unit_number: 'B205',
    monthly_rent: 1500,
    security_deposit: 1500,
    lease_start: '2024-03-01',
    lease_end: '2025-02-28',
    status: 'active',
    tenant: {
      full_name: 'Mike Johnson',
      email: 'mike.johnson@email.com',
      phone: '+1234567892'
    },
    property: {
      name: 'Green Valley Complex'
    }
  }
];

// Mock data for invoices
export const MOCK_INVOICES = [
  {
    id: '1',
    invoice_number: 'INV-000001',
    tenant_id: '3',
    property_id: '1',
    amount: 1200,
    due_date: '2024-01-31',
    status: 'paid',
    created_at: '2024-01-01',
    tenant: {
      full_name: 'John Tenant',
      email: 'tenant@test.com'
    },
    property: {
      name: 'Sunset Apartments'
    }
  },
  {
    id: '2',
    invoice_number: 'INV-000002',
    tenant_id: '4',
    property_id: '1',
    amount: 1300,
    due_date: '2024-02-29',
    status: 'pending',
    created_at: '2024-02-01',
    tenant: {
      full_name: 'Jane Smith',
      email: 'jane.smith@email.com'
    },
    property: {
      name: 'Sunset Apartments'
    }
  },
  {
    id: '3',
    invoice_number: 'INV-000003',
    tenant_id: '5',
    property_id: '2',
    amount: 1500,
    due_date: '2024-03-31',
    status: 'overdue',
    created_at: '2024-03-01',
    tenant: {
      full_name: 'Mike Johnson',
      email: 'mike.johnson@email.com'
    },
    property: {
      name: 'Green Valley Complex'
    }
  }
];


// Mock data for payments
export const MOCK_PAYMENTS = [
  {
    id: '1',
    invoice_id: '1',
    amount: 1200,
    payment_date: '2024-01-28',
    payment_method: 'bank_transfer',
    status: 'completed',
    invoice: {
      invoice_number: 'INV-000001',
      tenant: {
        full_name: 'John Tenant'
      }
    }
  },
  {
    id: '2',
    invoice_id: '2',
    amount: 650,
    payment_date: '2024-02-15',
    payment_method: 'credit_card',
    status: 'completed',
    invoice: {
      invoice_number: 'INV-000002',
      tenant: {
        full_name: 'Jane Smith'
      }
    }
  }
];
