-- Run this in your Supabase SQL editor to set up the database

-- Available dates that the admin has enabled for booking
CREATE TABLE available_dates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date DATE NOT NULL UNIQUE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Keyholders whose contact details are sent on approval
CREATE TABLE keyholders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Booking requests from clients
CREATE TABLE bookings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date DATE NOT NULL,
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  client_phone TEXT,
  event_description TEXT,
  expected_guests INTEGER,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  keyholder_id UUID REFERENCES keyholders(id),
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-update updated_at on bookings
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER bookings_updated_at
  BEFORE UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS Policies: allow public inserts on bookings, restrict reads to service role
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE available_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE keyholders ENABLE ROW LEVEL SECURITY;

-- Public can read available_dates (to show on calendar)
CREATE POLICY "Public read available_dates"
  ON available_dates FOR SELECT USING (true);

-- Public can insert bookings
CREATE POLICY "Public insert bookings"
  ON bookings FOR INSERT WITH CHECK (true);

-- Only service role (admin API) can read/update bookings and keyholders
-- (No additional policies needed — service role bypasses RLS)

-- Insert a sample keyholder
INSERT INTO keyholders (name, phone, email, notes)
VALUES ('John Smith', '+49 123 456 7890', 'john@yourbar.com', 'Main keyholder. Available 9am-11pm.');
