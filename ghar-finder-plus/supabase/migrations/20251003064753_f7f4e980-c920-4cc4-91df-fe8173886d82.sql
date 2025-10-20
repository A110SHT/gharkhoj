-- Create enum types for usage history
CREATE TYPE charge_type AS ENUM ('rent', 'water', 'electricity', 'service');
CREATE TYPE reading_type AS ENUM ('water', 'electricity');

-- Create usage_history table to track all price changes
CREATE TABLE public.usage_history (
  id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  property_id UUID NOT NULL,
  charge_type charge_type NOT NULL,
  service_name TEXT,
  value NUMERIC NOT NULL,
  units NUMERIC DEFAULT 1,
  effective_from DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create meter_readings table
CREATE TABLE public.meter_readings (
  id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  property_id UUID NOT NULL,
  reading_type reading_type NOT NULL,
  reading_value NUMERIC NOT NULL,
  reading_date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, reading_type, reading_date)
);

-- Enable Row Level Security
ALTER TABLE public.usage_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meter_readings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for usage_history
CREATE POLICY "Property owners can manage usage history for their properties"
ON public.usage_history
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = usage_history.property_id
    AND properties.owner_id = auth.uid()
  )
);

CREATE POLICY "Tenants can view their own usage history"
ON public.usage_history
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM tenants
    WHERE tenants.id = usage_history.tenant_id
    AND tenants.user_id = auth.uid()
  )
);

-- RLS Policies for meter_readings
CREATE POLICY "Property owners can manage meter readings for their properties"
ON public.meter_readings
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM properties
    WHERE properties.id = meter_readings.property_id
    AND properties.owner_id = auth.uid()
  )
);

CREATE POLICY "Tenants can view their own meter readings"
ON public.meter_readings
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM tenants
    WHERE tenants.id = meter_readings.tenant_id
    AND tenants.user_id = auth.uid()
  )
);

-- Create triggers for updated_at
CREATE TRIGGER update_usage_history_updated_at
BEFORE UPDATE ON public.usage_history
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_meter_readings_updated_at
BEFORE UPDATE ON public.meter_readings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_usage_history_tenant_id ON public.usage_history(tenant_id);
CREATE INDEX idx_usage_history_property_id ON public.usage_history(property_id);
CREATE INDEX idx_usage_history_effective_from ON public.usage_history(effective_from);
CREATE INDEX idx_meter_readings_tenant_id ON public.meter_readings(tenant_id);
CREATE INDEX idx_meter_readings_property_id ON public.meter_readings(property_id);
CREATE INDEX idx_meter_readings_reading_date ON public.meter_readings(reading_date);