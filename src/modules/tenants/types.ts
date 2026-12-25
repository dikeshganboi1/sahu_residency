export interface AdminTenantDocument {
  label: string;
  storageKey: string;
  uploadedAt: string;
}

export interface TenantTenancySummary {
  id: string;
  roomNumber: string;
  roomTitle: string;
  status: "active" | "upcoming" | "ended";
  startDate: string;
  expectedEndDate: string | null;
  actualMoveOutDate: string | null;
  agreedRentPaise: number;
}

export interface AdminTenant {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  permanentAddress: string | null;
  emergencyContact: string | null;
  documents: AdminTenantDocument[];
  notes: string | null;
  isArchived: boolean;
  activeRoom: { roomId: string; roomNumber: string; roomTitle: string } | null;
  tenancies: TenantTenancySummary[];
  createdAt: string;
  updatedAt: string;
}
