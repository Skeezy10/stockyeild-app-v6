// ============================================
// TRANSPORT COST CALCULATOR
// ============================================

import { Region, TransportSettings } from '../types';
import { DEFAULT_TRANSPORT_SETTINGS } from '../constants';

// In-memory settings (in production, load from Supabase)
let transportSettings: TransportSettings[] = [...DEFAULT_TRANSPORT_SETTINGS];

/**
 * Get transport cost for a region in c/kg
 */
export function getTransportCost(region: Region): number {
  const settings = transportSettings.find(s => s.region === region);
  return settings?.effective_cost_per_kg ?? 5.0; // Default 5c/kg
}

/**
 * Calculate transport cost from distance and fuel assumptions
 */
export function calculateTransportCost(
  distanceKm: number,
  baseRatePerKm: number,
  fuelSurchargePct: number,
  avgHeadPerTruck: number,
  avgKgPerHead: number
): number {
  // Total truck cost
  const truckCost = distanceKm * baseRatePerKm * (1 + fuelSurchargePct / 100);
  
  // Total kg per truck
  const kgPerTruck = avgHeadPerTruck * avgKgPerHead;
  
  // Cost per kg in cents
  const costPerKg = (truckCost / kgPerTruck) * 100;
  
  return Math.round(costPerKg * 10) / 10; // Round to 1 decimal
}

/**
 * Get all transport settings
 */
export function getAllTransportSettings(): TransportSettings[] {
  return [...transportSettings];
}

/**
 * Update transport settings for a region
 */
export function updateTransportSettings(
  region: Region,
  updates: Partial<TransportSettings>
): TransportSettings {
  const index = transportSettings.findIndex(s => s.region === region);
  
  if (index === -1) {
    throw new Error(`Region ${region} not found`);
  }
  
  // Update the settings
  transportSettings[index] = {
    ...transportSettings[index],
    ...updates,
  };
  
  // Recalculate effective cost if any transport params changed
  const s = transportSettings[index];
  if (updates.distance_km || updates.base_rate_per_km || updates.fuel_surcharge_pct || 
      updates.avg_head_per_truck || updates.avg_kg_per_head) {
    s.effective_cost_per_kg = calculateTransportCost(
      s.distance_km,
      s.base_rate_per_km,
      s.fuel_surcharge_pct,
      s.avg_head_per_truck,
      s.avg_kg_per_head
    );
  }
  
  return transportSettings[index];
}

/**
 * Reset transport settings to defaults
 */
export function resetTransportSettings(): void {
  transportSettings = [...DEFAULT_TRANSPORT_SETTINGS];
}

/**
 * Check if a region is considered remote (high freight)
 */
export function isRemoteRegion(region: Region): boolean {
  return region === 'WA' || region === 'NT';
}

/**
 * Get full transport details for price breakdown (FIX 4)
 */
export interface TransportDetails {
  effectiveCostPerKg: number;
  baseRatePerKm: number;
  distanceKm: number;
  fuelSurchargePct: number;
  avgHeadPerTruck: number;
  avgKgPerHead: number;
  isRemote: boolean;
  description: string;
}

export function getTransportDetails(region: Region): TransportDetails {
  const settings = transportSettings.find(s => s.region === region);
  
  if (!settings) {
    return {
      effectiveCostPerKg: 5.0,
      baseRatePerKm: 4.50,
      distanceKm: 300,
      fuelSurchargePct: 15,
      avgHeadPerTruck: 40,
      avgKgPerHead: 320,
      isRemote: false,
      description: 'Default Freight',
    };
  }
  
  return {
    effectiveCostPerKg: settings.effective_cost_per_kg,
    baseRatePerKm: settings.base_rate_per_km,
    distanceKm: settings.distance_km,
    fuelSurchargePct: settings.fuel_surcharge_pct,
    avgHeadPerTruck: settings.avg_head_per_truck,
    avgKgPerHead: settings.avg_kg_per_head,
    isRemote: isRemoteRegion(region),
    description: getFreightDescription(region),
  };
}

/**
 * Get freight premium description for UI
 */
export function getFreightDescription(region: Region): string {
  const cost = getTransportCost(region);
  
  if (cost >= 15) return 'Very High Freight';
  if (cost >= 10) return 'High Freight';
  if (cost >= 5) return 'Moderate Freight';
  return 'Low Freight';
}
