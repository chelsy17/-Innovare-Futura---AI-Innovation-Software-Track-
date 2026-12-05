/**
 * Small design helpers that mirror tokens.css. Safe for any component to import.
 */
import type { AccentHex, Borough, CampusMini } from './types';

export const ACCENTS: { hex: AccentHex; name: string; token: string }[] = [
  { hex: '#1C3FAA', name: 'Manhattan blue', token: '--line-manhattan' },
  { hex: '#E8432E', name: 'Brooklyn red', token: '--line-brooklyn' },
  { hex: '#9B3FB5', name: 'Queens purple', token: '--line-queens' },
  { hex: '#138A4A', name: 'Bronx green', token: '--line-bronx' },
  { hex: '#FF6319', name: 'Staten Island orange', token: '--line-staten' },
  { hex: '#F5C518', name: 'Signal yellow', token: '--line-signal' },
  { hex: '#8B8E91', name: 'Steel', token: '--line-steel' },
];

export const BOROUGH_LINE: Record<Borough, AccentHex> = {
  MANHATTAN: '#1C3FAA',
  BROOKLYN: '#E8432E',
  QUEENS: '#9B3FB5',
  BRONX: '#138A4A',
  STATEN_ISLAND: '#FF6319',
};

export const BOROUGH_NAME: Record<Borough, string> = {
  MANHATTAN: 'Manhattan',
  BROOKLYN: 'Brooklyn',
  QUEENS: 'Queens',
  BRONX: 'The Bronx',
  STATEN_ISLAND: 'Staten Island',
};

/**
 * Text color to use ON an accent fill (checked for contrast).
 * Yellow, orange and steel take ink; the others take white (Brooklyn red and Bronx green: bold/large text only).
 */
export function onAccent(hex: AccentHex | string): '#17171A' | '#FFFFFF' {
  return ['#F5C518', '#FF6319', '#8B8E91'].includes(hex.toUpperCase()) ? '#17171A' : '#FFFFFF';
}

/** Route color for a campus bullet (by borough; steel when unknown / all-CUNY). */
export function campusLine(campus: CampusMini | null | undefined): AccentHex {
  return campus ? BOROUGH_LINE[campus.borough] : '#8B8E91';
}

/** Inline style that sets --accent and --on-accent for a subtree. */
export function accentStyle(hex: AccentHex | string): Record<string, string> {
  return { '--accent': hex, '--on-accent': onAccent(hex) };
}
