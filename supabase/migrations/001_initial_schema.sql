-- =============================================
-- RED MEAT PROCUREMENT OS - DATABASE SCHEMA
-- Run this in your Supabase SQL Editor
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- PRICES TABLE
-- Stores all price points from all sources
-- =============================================
CREATE TABLE IF NOT EXISTS prices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  date DATE NOT NULL,
  region VARCHAR(10) NOT NULL CHECK (region IN ('NSW', 'VIC', 'QLD', 'SA', 'WA', 'NT')),
  category VARCHAR(20) NOT NULL CHECK (category IN ('cattle', 'lamb')),
  channel VARCHAR(20) NOT NULL CHECK (channel IN ('grid', 'saleyard', 'direct')),
  base_price DECIMAL(10,2) NOT NULL,
  effective_price DECIMAL(10,2) NOT NULL,
  transport_cost DECIMAL(10,2) DEFAULT 0,
  confidence INTEGER DEFAULT 70 CHECK (confidence >= 0 AND confidence <= 100),
  source VARCHAR(100) NOT NULL,
  metadata JSONB,
  
  -- Index for common queries
  CONSTRAINT unique_price_point UNIQUE (date, region, category, channel, source)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_prices_date ON prices(date DESC);
CREATE INDEX IF NOT EXISTS idx_prices_region_category ON prices(region, category);
CREATE INDEX IF NOT EXISTS idx_prices_channel ON prices(channel);
CREATE INDEX IF NOT EXISTS idx_prices_source ON prices(source);

-- =============================================
-- GRIDS TABLE
-- Stores uploaded processor grids
-- =============================================
CREATE TABLE IF NOT EXISTS grids (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  name VARCHAR(255) NOT NULL,
  category VARCHAR(20) NOT NULL CHECK (category IN ('cattle', 'lamb')),
  region VARCHAR(10) NOT NULL CHECK (region IN ('NSW', 'VIC', 'QLD', 'SA', 'WA', 'NT')),
  effective_from DATE NOT NULL,
  effective_to DATE,
  prices JSONB NOT NULL, -- Array of {grade, price, weight_min, weight_max, conditions}
  metadata JSONB,
  user_id UUID REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_grids_category_region ON grids(category, region);
CREATE INDEX IF NOT EXISTS idx_grids_effective ON grids(effective_from, effective_to);

-- =============================================
-- ALERTS TABLE
-- Stores generated alerts
-- =============================================
CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  type VARCHAR(50) NOT NULL CHECK (type IN ('divergence', 'sudden_move', 'regime_shift', 'data_stale', 'opportunity')),
  severity VARCHAR(20) NOT NULL CHECK (severity IN ('critical', 'warning', 'info')),
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  region VARCHAR(10) CHECK (region IN ('NSW', 'VIC', 'QLD', 'SA', 'WA', 'NT')),
  category VARCHAR(20) CHECK (category IN ('cattle', 'lamb')),
  channel VARCHAR(20) CHECK (channel IN ('grid', 'saleyard', 'direct')),
  value DECIMAL(10,2),
  threshold DECIMAL(10,2),
  suggested_action TEXT NOT NULL,
  acknowledged BOOLEAN DEFAULT FALSE,
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by UUID REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_type ON alerts(type);
CREATE INDEX IF NOT EXISTS idx_alerts_acknowledged ON alerts(acknowledged);
CREATE INDEX IF NOT EXISTS idx_alerts_created ON alerts(created_at DESC);

-- =============================================
-- TRANSPORT_SETTINGS TABLE
-- Configurable transport costs per region
-- =============================================
CREATE TABLE IF NOT EXISTS transport_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  region VARCHAR(10) NOT NULL UNIQUE CHECK (region IN ('NSW', 'VIC', 'QLD', 'SA', 'WA', 'NT')),
  destination VARCHAR(255) NOT NULL,
  distance_km INTEGER NOT NULL,
  base_rate_per_km DECIMAL(10,2) NOT NULL,
  fuel_surcharge_pct DECIMAL(5,2) DEFAULT 15,
  avg_head_per_truck INTEGER DEFAULT 40,
  avg_kg_per_head INTEGER DEFAULT 320,
  effective_cost_per_kg DECIMAL(10,2) NOT NULL
);

-- =============================================
-- ALERT_THRESHOLDS TABLE
-- Configurable alert trigger thresholds
-- =============================================
CREATE TABLE IF NOT EXISTS alert_thresholds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  alert_type VARCHAR(50) NOT NULL,
  metric VARCHAR(100) NOT NULL,
  operator VARCHAR(20) NOT NULL CHECK (operator IN ('gt', 'lt', 'gte', 'lte', 'eq', 'change_pct')),
  value DECIMAL(10,2) NOT NULL,
  enabled BOOLEAN DEFAULT TRUE,
  
  CONSTRAINT unique_threshold UNIQUE (alert_type, metric, operator)
);

-- =============================================
-- INGESTION_LOG TABLE
-- Tracks data ingestion runs
-- =============================================
CREATE TABLE IF NOT EXISTS ingestion_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  adapter_name VARCHAR(100) NOT NULL,
  success BOOLEAN NOT NULL,
  records_ingested INTEGER DEFAULT 0,
  duration_ms INTEGER,
  error_message TEXT,
  metadata JSONB
);

CREATE INDEX IF NOT EXISTS idx_ingestion_log_adapter ON ingestion_log(adapter_name);
CREATE INDEX IF NOT EXISTS idx_ingestion_log_created ON ingestion_log(created_at DESC);

-- =============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================

-- Enable RLS on all tables
ALTER TABLE prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE grids ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transport_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_thresholds ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingestion_log ENABLE ROW LEVEL SECURITY;

-- Prices: Read-only for authenticated users
CREATE POLICY "Prices are viewable by authenticated users" ON prices
  FOR SELECT USING (auth.role() = 'authenticated');

-- Grids: Users can manage their own grids
CREATE POLICY "Users can view all grids" ON grids
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert their own grids" ON grids
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own grids" ON grids
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own grids" ON grids
  FOR DELETE USING (auth.uid() = user_id);

-- Alerts: Authenticated users can view and acknowledge
CREATE POLICY "Alerts are viewable by authenticated users" ON alerts
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update alerts" ON alerts
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Settings: Read-only for authenticated users
CREATE POLICY "Settings are viewable by authenticated users" ON transport_settings
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Thresholds are viewable by authenticated users" ON alert_thresholds
  FOR SELECT USING (auth.role() = 'authenticated');

-- Ingestion log: Read-only for authenticated users
CREATE POLICY "Ingestion log is viewable by authenticated users" ON ingestion_log
  FOR SELECT USING (auth.role() = 'authenticated');

-- =============================================
-- FUNCTIONS AND TRIGGERS
-- =============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to settings tables
CREATE TRIGGER update_transport_settings_updated_at
  BEFORE UPDATE ON transport_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alert_thresholds_updated_at
  BEFORE UPDATE ON alert_thresholds
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
