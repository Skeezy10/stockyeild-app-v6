-- ============================================
-- PROCUREMENT HISTORY DATA LAYER
-- Append-only store for historical procurement transactions
-- ============================================

-- Procurement transactions (append-only)
CREATE TABLE IF NOT EXISTS procurement_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Transaction identification
  transaction_date DATE NOT NULL,
  transaction_ref VARCHAR(100),                    -- Optional internal reference
  
  -- Supplier information
  supplier_id VARCHAR(100),                        -- Supplier code/ID
  supplier_name VARCHAR(255),                      -- Supplier name
  supplier_group VARCHAR(100),                     -- Parent group (if applicable)
  supplier_type VARCHAR(50),                       -- producer, feedlot, agent, processor, wholesaler
  
  -- Procurement channel
  channel VARCHAR(50) NOT NULL,                    -- grid, direct, contracted, spot, wholesale, auction, tender
  contract_type VARCHAR(50),                       -- spot, forward, annual, monthly, weekly
  
  -- Product classification
  category VARCHAR(50) NOT NULL,                   -- cattle, lamb, pork, poultry, seafood, etc.
  product_class VARCHAR(100),                      -- yearling, heavy_steer, trade_lamb, etc.
  specification VARCHAR(255),                      -- MSA, grassfed, organic, etc.
  
  -- Location
  region VARCHAR(50) NOT NULL,                     -- NSW, VIC, QLD, SA, WA, NT, or global equivalents
  plant_id VARCHAR(100),                           -- Receiving plant/facility
  origin_location VARCHAR(255),                    -- Source location
  
  -- Pricing
  price_per_unit DECIMAL(12, 4),                   -- Price in local currency
  price_unit VARCHAR(20) DEFAULT 'ckg_dw',         -- ckg_dw, ckg_lw, head, tonne, etc.
  currency VARCHAR(3) DEFAULT 'AUD',               -- ISO currency code
  total_value DECIMAL(14, 2),                      -- Total transaction value
  
  -- Volume
  volume_quantity DECIMAL(12, 2),                  -- Quantity
  volume_unit VARCHAR(20) DEFAULT 'head',          -- head, kg, tonnes, cartons
  estimated_weight_kg DECIMAL(12, 2),              -- Estimated total weight
  
  -- Quality/Outcome (optional, filled post-delivery)
  quality_score DECIMAL(5, 2),                     -- 0-100 or grading scale
  quality_grade VARCHAR(50),                       -- A, B, C or MSA score, etc.
  delivery_variance_days INTEGER,                  -- Days early (-) or late (+)
  rejection_rate DECIMAL(5, 2),                    -- % rejected
  
  -- Context (for regime analysis)
  market_conditions VARCHAR(50),                   -- tight, normal, oversupply, disrupted
  urgency_level VARCHAR(20),                       -- planned, opportunistic, urgent, emergency
  
  -- Metadata
  notes TEXT,                                      -- Free text notes
  tags VARCHAR(255)[],                             -- Searchable tags
  
  -- System fields
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by VARCHAR(100),
  source VARCHAR(50) DEFAULT 'manual',             -- manual, csv_import, api, erp_sync
  batch_id UUID,                                   -- For tracking import batches
  
  -- Immutability constraint
  CONSTRAINT no_updates CHECK (TRUE)               -- Symbolic - app enforces append-only
);

-- Indexes for agent queries
CREATE INDEX idx_procurement_date ON procurement_transactions(transaction_date DESC);
CREATE INDEX idx_procurement_supplier ON procurement_transactions(supplier_id, supplier_name);
CREATE INDEX idx_procurement_channel ON procurement_transactions(channel);
CREATE INDEX idx_procurement_category ON procurement_transactions(category);
CREATE INDEX idx_procurement_region ON procurement_transactions(region);
CREATE INDEX idx_procurement_created ON procurement_transactions(created_at DESC);

-- Import batches (for tracking data loads)
CREATE TABLE IF NOT EXISTS procurement_import_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename VARCHAR(255),
  rows_imported INTEGER,
  rows_failed INTEGER,
  status VARCHAR(20) DEFAULT 'pending',            -- pending, processing, completed, failed
  error_log TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_by VARCHAR(100)
);

-- Agent insights (generated, not raw data)
CREATE TABLE IF NOT EXISTS agent_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Insight classification
  insight_type VARCHAR(50) NOT NULL,               -- pattern, warning, observation, post_mortem
  category VARCHAR(50),                            -- supplier, channel, timing, regime, cost
  severity VARCHAR(20) DEFAULT 'info',             -- info, notable, warning, significant
  
  -- Context
  applies_to_region VARCHAR(50),
  applies_to_category VARCHAR(50),
  applies_to_channel VARCHAR(50),
  applies_to_supplier VARCHAR(100),
  
  -- Content
  title VARCHAR(255) NOT NULL,
  summary TEXT NOT NULL,
  evidence_summary TEXT,                           -- High-level evidence description
  confidence_level VARCHAR(20),                    -- high, medium, low
  
  -- Time relevance
  observation_period_start DATE,
  observation_period_end DATE,
  is_current BOOLEAN DEFAULT TRUE,
  
  -- Metadata
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  transaction_count INTEGER,                       -- How many transactions informed this
  
  -- Display control
  display_context VARCHAR(50),                     -- dashboard, channel_view, supplier_view, etc.
  priority INTEGER DEFAULT 50                      -- 1-100, higher = more prominent
);

CREATE INDEX idx_insights_current ON agent_insights(is_current) WHERE is_current = TRUE;
CREATE INDEX idx_insights_context ON agent_insights(display_context, priority DESC);

-- Supplier performance summary (materialized by agent)
CREATE TABLE IF NOT EXISTS supplier_performance_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  supplier_id VARCHAR(100) NOT NULL,
  supplier_name VARCHAR(255),
  
  -- Volume metrics
  total_transactions INTEGER,
  total_volume_kg DECIMAL(14, 2),
  first_transaction DATE,
  last_transaction DATE,
  
  -- Price metrics
  avg_price_index DECIMAL(8, 4),                   -- Relative to market average
  price_variance DECIMAL(8, 4),
  
  -- Reliability metrics
  avg_delivery_variance_days DECIMAL(5, 2),
  on_time_rate DECIMAL(5, 2),                      -- % on time
  rejection_rate_avg DECIMAL(5, 2),
  
  -- Classification
  reliability_class VARCHAR(20),                   -- reliable, variable, unreliable
  cost_class VARCHAR(20),                          -- competitive, market, premium
  
  -- Regime behaviour
  performs_well_in VARCHAR(50)[],                  -- tight_supply, normal, oversupply
  performs_poorly_in VARCHAR(50)[],
  
  -- Metadata
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  transaction_count INTEGER
);

CREATE UNIQUE INDEX idx_supplier_perf_id ON supplier_performance_summary(supplier_id);

-- Channel effectiveness summary (materialized by agent)
CREATE TABLE IF NOT EXISTS channel_effectiveness_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  channel VARCHAR(50) NOT NULL,
  category VARCHAR(50) NOT NULL,
  region VARCHAR(50) NOT NULL,
  
  -- Usage metrics
  transaction_count INTEGER,
  volume_share DECIMAL(5, 2),                      -- % of total volume
  
  -- Cost effectiveness
  avg_cost_index DECIMAL(8, 4),                    -- Relative to alternatives
  cost_variance DECIMAL(8, 4),
  
  -- Reliability
  avg_fill_rate DECIMAL(5, 2),                     -- % of requested volume filled
  lead_time_avg_days DECIMAL(5, 2),
  
  -- Regime performance
  effective_in_regimes VARCHAR(50)[],
  ineffective_in_regimes VARCHAR(50)[],
  
  -- Classification
  effectiveness_class VARCHAR(30),                 -- highly_effective, effective, conditional, ineffective
  
  -- Metadata
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  observation_start DATE,
  observation_end DATE
);

CREATE INDEX idx_channel_eff ON channel_effectiveness_summary(channel, category, region);

-- Row-Level Security (optional, for multi-tenant)
-- ALTER TABLE procurement_transactions ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY tenant_isolation ON procurement_transactions FOR ALL USING (tenant_id = current_setting('app.tenant_id'));
