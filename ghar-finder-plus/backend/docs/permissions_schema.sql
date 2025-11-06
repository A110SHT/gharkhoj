-- PostgreSQL schema for dynamic permission management
-- Aligns with requested spec: Roles, FrontendMenus, ApiEndpoints, FrontendToEndpointMappings,
-- RoleFrontendPermissions, RoleApiPermissions, UserRoles

-- Enable UUID generation (choose one extension based on your environment)
-- If pgcrypto is preferred: CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Roles table
CREATE TABLE IF NOT EXISTS roles (
    id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        varchar(100) NOT NULL,
    description varchar(255),
    CONSTRAINT uq_roles_name UNIQUE (name)
);

-- FrontendMenus table (unique Path required)
CREATE TABLE IF NOT EXISTS frontend_menus (
    id    uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name  varchar(100) NOT NULL,
    path  varchar(255) NOT NULL,
    CONSTRAINT uq_frontend_menus_path UNIQUE (path)
);
CREATE INDEX IF NOT EXISTS ix_frontend_menus_path ON frontend_menus (path);

-- ApiEndpoints table
CREATE TABLE IF NOT EXISTS api_endpoints (
    id         uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    controller varchar(100) NOT NULL,
    action     varchar(100) NOT NULL,
    method     varchar(10)  NOT NULL,
    path       varchar(255) NOT NULL,
    CONSTRAINT uq_api_endpoints_method_path UNIQUE (method, path)
);
CREATE INDEX IF NOT EXISTS ix_api_endpoints_method_path ON api_endpoints (method, path);

-- FrontendToEndpointMappings table
CREATE TABLE IF NOT EXISTS frontend_to_endpoint_mappings (
    id                uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    frontend_menu_id  uuid NOT NULL,
    api_endpoint_id   uuid NOT NULL,
    CONSTRAINT fk_f2e_frontend_menu FOREIGN KEY (frontend_menu_id)
        REFERENCES frontend_menus (id) ON DELETE CASCADE,
    CONSTRAINT fk_f2e_api_endpoint FOREIGN KEY (api_endpoint_id)
        REFERENCES api_endpoints (id) ON DELETE CASCADE,
    CONSTRAINT uq_f2e UNIQUE (frontend_menu_id, api_endpoint_id)
);
CREATE INDEX IF NOT EXISTS ix_f2e_frontend_menu ON frontend_to_endpoint_mappings (frontend_menu_id);
CREATE INDEX IF NOT EXISTS ix_f2e_api_endpoint ON frontend_to_endpoint_mappings (api_endpoint_id);

-- RoleFrontendPermissions table
CREATE TABLE IF NOT EXISTS role_frontend_permissions (
    id               uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_id          uuid NOT NULL,
    frontend_menu_id uuid NOT NULL,
    CONSTRAINT fk_rfp_role FOREIGN KEY (role_id)
        REFERENCES roles (id) ON DELETE CASCADE,
    CONSTRAINT fk_rfp_frontend_menu FOREIGN KEY (frontend_menu_id)
        REFERENCES frontend_menus (id) ON DELETE CASCADE,
    CONSTRAINT uq_rfp UNIQUE (role_id, frontend_menu_id)
);
CREATE INDEX IF NOT EXISTS ix_rfp_role ON role_frontend_permissions (role_id);
CREATE INDEX IF NOT EXISTS ix_rfp_frontend_menu ON role_frontend_permissions (frontend_menu_id);

-- RoleApiPermissions table
CREATE TABLE IF NOT EXISTS role_api_permissions (
    id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_id         uuid NOT NULL,
    api_endpoint_id uuid NOT NULL,
    CONSTRAINT fk_rap_role FOREIGN KEY (role_id)
        REFERENCES roles (id) ON DELETE CASCADE,
    CONSTRAINT fk_rap_api_endpoint FOREIGN KEY (api_endpoint_id)
        REFERENCES api_endpoints (id) ON DELETE CASCADE,
    CONSTRAINT uq_rap UNIQUE (role_id, api_endpoint_id)
);
CREATE INDEX IF NOT EXISTS ix_rap_role ON role_api_permissions (role_id);
CREATE INDEX IF NOT EXISTS ix_rap_api_endpoint ON role_api_permissions (api_endpoint_id);

-- UserRoles table
CREATE TABLE IF NOT EXISTS user_roles (
    user_id uuid NOT NULL,
    role_id uuid NOT NULL,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id)
        REFERENCES roles (id) ON DELETE CASCADE,
    CONSTRAINT pk_user_roles PRIMARY KEY (user_id, role_id)
);
CREATE INDEX IF NOT EXISTS ix_user_roles_user ON user_roles (user_id);
CREATE INDEX IF NOT EXISTS ix_user_roles_role ON user_roles (role_id);

-- Seed SuperAdmin role (name unique ensures idempotency)
INSERT INTO roles (name, description)
SELECT 'SuperAdmin', 'Full access bypass role'
WHERE NOT EXISTS (
    SELECT 1 FROM roles r WHERE LOWER(r.name) = LOWER('SuperAdmin')
);

-- Note: Seeding RoleApiPermissions for SuperAdmin should be performed by application service
-- after endpoint discovery runs, to grant access to all discovered endpoints.
-- Example pseudocode: INSERT INTO role_api_permissions (role_id, api_endpoint_id)
-- SELECT super_admin_id, e.id FROM api_endpoints e
-- WHERE NOT EXISTS (
--   SELECT 1 FROM role_api_permissions rap WHERE rap.role_id = super_admin_id AND rap.api_endpoint_id = e.id
-- );