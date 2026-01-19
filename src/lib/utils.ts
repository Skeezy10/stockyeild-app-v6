// ============================================
// UTILITY FUNCTIONS
// ============================================

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isAfter, subHours } from 'date-fns';

// Tailwind class merger (for shadcn/ui)
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format price in c/kg
export function formatPrice(cents: number, decimals: number = 1): string {
  return `${cents.toFixed(decimals)}c`;
}

// Format price change with arrow
export function formatPriceChange(change: number): string {
  const sign = change >= 0 ? '+' : '';
  return `${sign}${change.toFixed(1)}c`;
}

// Format percentage
export function formatPercent(value: number, decimals: number = 1): string {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

// Format confidence score
export function formatConfidence(score: number): string {
  if (score >= 80) return 'High';
  if (score >= 50) return 'Medium';
  return 'Low';
}

// Get confidence color
export function getConfidenceColor(score: number): string {
  if (score >= 80) return 'text-green-600';
  if (score >= 50) return 'text-yellow-600';
  return 'text-red-600';
}

// Format date for display
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'dd MMM yyyy');
}

// Format datetime for display
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'dd MMM yyyy HH:mm');
}

// Format relative time
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
}

// Check if data is fresh (within hours)
export function isDataFresh(date: Date | string, hoursThreshold: number = 4): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const threshold = subHours(new Date(), hoursThreshold);
  return isAfter(d, threshold);
}

// Get signal color for recommendations
export function getSignalColor(signal: string): string {
  switch (signal) {
    case 'strong_buy':
      return 'bg-green-600 text-white';
    case 'buy':
      return 'bg-green-100 text-green-800';
    case 'neutral':
      return 'bg-gray-100 text-gray-800';
    case 'avoid':
      return 'bg-red-100 text-red-800';
    case 'strong_avoid':
      return 'bg-red-600 text-white';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

// Get signal text
export function getSignalText(signal: string): string {
  switch (signal) {
    case 'strong_buy':
      return 'STRONG BUY';
    case 'buy':
      return 'BUY';
    case 'neutral':
      return 'NEUTRAL';
    case 'avoid':
      return 'AVOID';
    case 'strong_avoid':
      return 'STRONG AVOID';
    default:
      return signal.toUpperCase();
  }
}

// Get price direction color (from buyer perspective - down is good)
export function getPriceDirectionColor(change: number): string {
  if (change < -1) return 'text-green-600'; // Prices down = good for buyer
  if (change > 1) return 'text-red-600';    // Prices up = bad for buyer
  return 'text-gray-600';
}

// Get price direction icon
export function getPriceDirectionIcon(change: number): string {
  if (change < -0.5) return '↓';
  if (change > 0.5) return '↑';
  return '->';
}

// Generate a unique ID
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

// Clamp a number between min and max
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// Calculate percentage change
export function percentChange(current: number, previous: number): number {
  if (previous === 0) return 0;
  return ((current - previous) / previous) * 100;
}

// Round to nearest decimal places
export function roundTo(value: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

// Parse CSV safely
export function parseNumber(value: string | number | undefined, defaultValue: number = 0): number {
  if (value === undefined || value === null || value === '') return defaultValue;
  const parsed = typeof value === 'number' ? value : parseFloat(value);
  return isNaN(parsed) ? defaultValue : parsed;
}

// Capitalize first letter
export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// Format category for display
export function formatCategory(category: string): string {
  return capitalize(category);
}

// Format channel for display
export function formatChannel(channel: string): string {
  return capitalize(channel);
}

// Format region for display
export function formatRegion(region: string): string {
  return region.toUpperCase();
}

// Get severity color
export function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'critical':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'warning':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'info':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

// Debounce function
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

// Sleep utility for async operations
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
