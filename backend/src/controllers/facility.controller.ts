import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';

interface FacilityRecord {
  id: number;
  name: string;
  type: string;
  address?: string;
  timezone: string;
  created_at: string;
  updated_at: string;
}

// In-memory store for facility config (in production this is tenant config
// in Firestore). This allows facilities to be on-boarded without a DB.
const facilities: Map<string, FacilityRecord> = new Map([
  {
    id: 1,
    name: 'General Hospital Med-Surg',
    type: 'hospital',
    timezone: 'America/Los_Angeles',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 2,
    name: 'County Medical Center ICU',
    type: 'hospital_icu',
    timezone: 'America/Los_Angeles',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 3,
    name: 'Summit Emergency Department',
    type: 'hospital_ed',
    timezone: 'America/Los_Angeles',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 4,
    name: 'Oakridge Nursing Home',
    type: 'nursing_home',
    timezone: 'America/Los_Angeles',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
].map(f => [String(f.id), f] as [string, FacilityRecord]));

export async function listFacilities(req: AuthenticatedRequest, res: Response) {
  const all = Array.from(facilities.values());
  res.json(all);
}

export async function getFacility(req: AuthenticatedRequest, res: Response) {
  const facility = facilities.get(req.params.id);
  if (!facility) {
    return res.status(404).json({ error: 'Facility not found' });
  }
  res.json(facility);
}

export async function createFacility(req: AuthenticatedRequest, res: Response) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can create facilities' });
  }

  const { name, type, address, timezone } = req.body;
  if (!name || !type) {
    return res.status(400).json({ error: 'name and type are required' });
  }

  const id = facilities.size + 1;
  const facility: FacilityRecord = {
    id,
    name,
    type,
    address,
    timezone: timezone || 'UTC',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  facilities.set(String(id), facility);
  res.status(201).json(facility);
}

export async function getFacilityTypes(req: Request, res: Response) {
  const types = Array.from(new Set(Array.from(facilities.values()).map(f => f.type)));
  res.json(types);
}
