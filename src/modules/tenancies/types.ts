export interface AdminTenancy {
  id: string;
  roomId: string;
  roomNumber: string;
  roomTitle: string;
  roomSlug: string;
  tenantId: string;
  tenantName: string;
  tenantPhone: string;
  startDate: string;
  expectedEndDate: string | null;
  actualMoveOutDate: string | null;
  agreedRentPaise: number;
  agreedDepositPaise: number;
  rentDueDay: number;
  status: "active" | "upcoming" | "ended";
  agreement: {
    storageKey: string | null;
    signedAt: string | null;
    notes: string | null;
  };
  createdAt: string;
}

export interface TenancyOverviewStats {
  activeTenanciesCount: number;
  upcomingVacanciesCount: number;
}
