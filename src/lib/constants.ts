// ============================================
// CONSTANTS FOR RED MEAT PROCUREMENT OS
// ============================================

import { Region, Category, Channel, TransportSettings, AlertThreshold } from './types';

// All supported regions
export const REGIONS: Region[] = ['NSW', 'VIC', 'QLD', 'SA', 'WA', 'NT'];

// Categories we trade
export const CATEGORIES: Category[] = ['cattle', 'lamb'];

// Channels for procurement
export const CHANNELS: Channel[] = ['grid', 'saleyard', 'direct'];

// Region display names and metadata
export const REGION_CONFIG: Record<Region, {
  name: string;
  capital: string;
  isRemote: boolean;
  timezone: string;
}> = {
  NSW: { name: 'New South Wales', capital: 'Sydney', isRemote: false, timezone: 'Australia/Sydney' },
  VIC: { name: 'Victoria', capital: 'Melbourne', isRemote: false, timezone: 'Australia/Melbourne' },
  QLD: { name: 'Queensland', capital: 'Brisbane', isRemote: false, timezone: 'Australia/Brisbane' },
  SA: { name: 'South Australia', capital: 'Adelaide', isRemote: false, timezone: 'Australia/Adelaide' },
  WA: { name: 'Western Australia', capital: 'Perth', isRemote: true, timezone: 'Australia/Perth' },
  NT: { name: 'Northern Territory', capital: 'Darwin', isRemote: true, timezone: 'Australia/Darwin' },
};

// Default transport settings per region
// These represent average costs to get livestock TO the processor/destination
export const DEFAULT_TRANSPORT_SETTINGS: TransportSettings[] = [
  {
    region: 'NSW',
    destination: 'Sydney Processing',
    distance_km: 350,
    base_rate_per_km: 4.50,
    fuel_surcharge_pct: 15,
    avg_head_per_truck: 40,
    avg_kg_per_head: 320,
    effective_cost_per_kg: 4.5, // ~$1,800 truck / 12,800kg = 14c but averaged across sources
  },
  {
    region: 'VIC',
    destination: 'Melbourne Processing',
    distance_km: 250,
    base_rate_per_km: 4.50,
    fuel_surcharge_pct: 15,
    avg_head_per_truck: 40,
    avg_kg_per_head: 320,
    effective_cost_per_kg: 3.0,
  },
  {
    region: 'QLD',
    destination: 'Brisbane Processing',
    distance_km: 450,
    base_rate_per_km: 4.50,
    fuel_surcharge_pct: 15,
    avg_head_per_truck: 40,
    avg_kg_per_head: 320,
    effective_cost_per_kg: 5.5,
  },
  {
    region: 'SA',
    destination: 'Adelaide Processing',
    distance_km: 300,
    base_rate_per_km: 4.50,
    fuel_surcharge_pct: 15,
    avg_head_per_truck: 40,
    avg_kg_per_head: 320,
    effective_cost_per_kg: 3.5,
  },
  {
    region: 'WA',
    destination: 'Perth Processing',
    distance_km: 850,
    base_rate_per_km: 5.00,  // Higher rate for remote
    fuel_surcharge_pct: 20,
    avg_head_per_truck: 38,
    avg_kg_per_head: 300,
    effective_cost_per_kg: 12.0, // Significant freight penalty
  },
  {
    region: 'NT',
    destination: 'Darwin Processing',
    distance_km: 1200,
    base_rate_per_km: 5.50,  // Highest rate
    fuel_surcharge_pct: 25,
    avg_head_per_truck: 36,
    avg_kg_per_head: 290,
    effective_cost_per_kg: 18.0, // Major freight penalty
  },
];

// Default alert thresholds
export const DEFAULT_ALERT_THRESHOLDS: Omit<AlertThreshold, 'id'>[] = [
  {
    alert_type: 'divergence',
    metric: 'basis_grid_to_saleyard',
    operator: 'gt',
    value: 15, // c/kg - alert if grid premium > 15c
    enabled: true,
  },
  {
    alert_type: 'divergence',
    metric: 'basis_grid_to_saleyard',
    operator: 'lt',
    value: -10, // c/kg - alert if grid discount > 10c
    enabled: true,
  },
  {
    alert_type: 'sudden_move',
    metric: 'price_change_pct',
    operator: 'gt',
    value: 5, // % - alert if price moved > 5%
    enabled: true,
  },
  {
    alert_type: 'regime_shift',
    metric: 'regime_confidence',
    operator: 'gt',
    value: 70, // Only alert on high-confidence regime shifts
    enabled: true,
  },
  {
    alert_type: 'data_stale',
    metric: 'hours_since_update',
    operator: 'gt',
    value: 24, // Alert if no data for 24 hours
    enabled: true,
  },
];

// Baseline prices for mock data generation (c/kg dressed weight)
// These are roughly based on 2023-2024 Australian market levels
export const BASELINE_PRICES: Record<Category, Record<Channel, number>> = {
  cattle: {
    grid: 680,      // Premium grid price
    saleyard: 650,  // EYCI-like indicator
    direct: 660,    // Paddock sales
  },
  lamb: {
    grid: 780,      // Lamb grid
    saleyard: 750,  // ESTLI-like indicator
    direct: 760,    // Direct paddock
  },
};

// Price volatility parameters for mock data
export const VOLATILITY: Record<Category, number> = {
  cattle: 0.03,  // 3% daily volatility
  lamb: 0.04,   // 4% daily volatility (more volatile)
};

// Channel display config
export const CHANNEL_CONFIG: Record<Channel, {
  name: string;
  description: string;
  color: string;
}> = {
  grid: {
    name: 'Grid',
    description: 'Processor grid pricing',
    color: '#3b82f6', // blue
  },
  saleyard: {
    name: 'Saleyard',
    description: 'Auction market pricing',
    color: '#10b981', // green
  },
  direct: {
    name: 'Direct',
    description: 'Paddock/direct purchase',
    color: '#f59e0b', // amber
  },
};

// Regime descriptions for UI
export const REGIME_DESCRIPTIONS: Record<string, {
  title: string;
  description: string;
  buyerImplication: string;
  color: string;
}> = {
  supply_driven: {
    title: 'Supply Driven',
    description: 'Market dominated by livestock availability',
    buyerImplication: 'High supply = lower prices. Good time to buy.',
    color: '#10b981', // green
  },
  demand_driven: {
    title: 'Demand Driven',
    description: 'Market dominated by buyer demand',
    buyerImplication: 'High demand = higher prices. Consider locking in supply.',
    color: '#ef4444', // red
  },
  fx_driven: {
    title: 'FX Driven',
    description: 'Currency movements driving prices',
    buyerImplication: 'Watch AUD/USD. Weak AUD = export competition.',
    color: '#8b5cf6', // purple
  },
  liquidity_driven: {
    title: 'Liquidity Driven',
    description: 'Low market volumes affecting price discovery',
    buyerImplication: 'Thin market. Prices may be unreliable.',
    color: '#f59e0b', // amber
  },
  shock_driven: {
    title: 'Shock Event',
    description: 'Unusual event disrupting normal patterns',
    buyerImplication: 'Wait for clarity before major decisions.',
    color: '#ef4444', // red
  },
  neutral: {
    title: 'Neutral',
    description: 'No dominant market driver',
    buyerImplication: 'Normal conditions. Trade on fundamentals.',
    color: '#6b7280', // gray
  },
};

// CSV column mapping templates
export const GRID_CSV_COLUMNS = {
  required: ['grade', 'price'],
  optional: ['weight_min', 'weight_max', 'conditions', 'effective_from', 'region'],
  defaults: {
    weight_min: 200,
    weight_max: 400,
    conditions: '',
  },
};

export const SALEYARD_CSV_COLUMNS = {
  required: ['date', 'region', 'avg_price'],
  optional: ['saleyard_name', 'category', 'head_count', 'top_price', 'low_price'],
  defaults: {
    category: 'cattle',
    head_count: 0,
    saleyard_name: 'Unknown',
  },
};

// Confidence score weights
export const CONFIDENCE_WEIGHTS = {
  recency: 0.4,      // How fresh is the data
  volatility: 0.3,   // Lower volatility = higher confidence
  completeness: 0.3, // How complete is the data set
};

// Data freshness thresholds (hours)
export const FRESHNESS_THRESHOLDS = {
  live: 4,     // < 4 hours old
  recent: 24,  // < 24 hours old
  stale: 72,   // > 72 hours = stale
};
