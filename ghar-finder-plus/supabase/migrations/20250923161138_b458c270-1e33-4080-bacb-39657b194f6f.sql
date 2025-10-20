-- Fix missing RLS policies for invoice_templates
CREATE POLICY "Users can view their own invoice templates" ON public.invoice_templates
    FOR SELECT USING (auth.uid() = owner_id);

CREATE POLICY "Users can create their own invoice templates" ON public.invoice_templates
    FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users can update their own invoice templates" ON public.invoice_templates
    FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Users can delete their own invoice templates" ON public.invoice_templates
    FOR DELETE USING (auth.uid() = owner_id);

-- Fix missing RLS policies for payment_reminders
CREATE POLICY "Property owners can view payment reminders for their properties" ON public.payment_reminders
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.invoices 
            JOIN public.properties ON properties.id = invoices.property_id
            WHERE invoices.id = payment_reminders.invoice_id 
            AND properties.owner_id = auth.uid()
        )
    );

CREATE POLICY "Property owners can manage payment reminders for their properties" ON public.payment_reminders
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.invoices 
            JOIN public.properties ON properties.id = invoices.property_id
            WHERE invoices.id = payment_reminders.invoice_id 
            AND properties.owner_id = auth.uid()
        )
    );

-- Fix missing RLS policies for support_tickets
CREATE POLICY "Property owners can view support tickets for their properties" ON public.support_tickets
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenants 
            JOIN public.properties ON properties.id = tenants.property_id
            WHERE tenants.id = support_tickets.tenant_id 
            AND properties.owner_id = auth.uid()
        )
    );

CREATE POLICY "Tenants can view their own support tickets" ON public.support_tickets
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenants 
            WHERE tenants.id = support_tickets.tenant_id 
            AND tenants.user_id = auth.uid()
        )
    );

CREATE POLICY "Tenants can create their own support tickets" ON public.support_tickets
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.tenants 
            WHERE tenants.id = support_tickets.tenant_id 
            AND tenants.user_id = auth.uid()
        )
    );

CREATE POLICY "Property owners can update support tickets for their properties" ON public.support_tickets
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.tenants 
            JOIN public.properties ON properties.id = tenants.property_id
            WHERE tenants.id = support_tickets.tenant_id 
            AND properties.owner_id = auth.uid()
        )
    );

-- Fix function search paths
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.generate_invoice_number()
RETURNS TEXT AS $$
DECLARE
    next_number INTEGER;
    formatted_number TEXT;
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM '[0-9]+') AS INTEGER)), 0) + 1
    INTO next_number
    FROM public.invoices
    WHERE invoice_number ~ '^INV-[0-9]+$';
    
    formatted_number := 'INV-' || LPAD(next_number::TEXT, 6, '0');
    RETURN formatted_number;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.set_invoice_number()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
        NEW.invoice_number = public.generate_invoice_number();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;