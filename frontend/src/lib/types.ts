export type Status = 'OK' | 'WARNING' | 'CRITICAL';
export type AssetType = 'vehicle' | 'generator' | 'radio';

export interface User {
  email: string;
  role: 'VIEWER' | 'OPERATOR';
}

export interface Reading {
  assetId: string;
  type: AssetType;
  latitude: number;
  longitude: number;
  fuelPercent: number;
  lastServiceDate: string;
  faultCodes: string[];
}

export type Asset = Reading & { status: Status; reasons: string[]; updatedAt: string };
