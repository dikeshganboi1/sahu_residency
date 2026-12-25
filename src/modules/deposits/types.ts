export type DepositTransactionType = "collection" | "refund" | "deduction";

export interface AdminDepositTransaction {
  id: string;
  tenancyId: string;
  tenantId: string;
  type: DepositTransactionType;
  amountPaise: number;
  reason: string;
  date: string;
  method: string;
  notes: string | null;
}

export interface TenancyDepositSummary {
  tenancyId: string;
  roomNumber: string;
  roomTitle: string;
  tenantId: string;
  tenantName: string;
  tenantPhone: string;
  tenancyStatus: "active" | "upcoming" | "ended";
  agreedDepositPaise: number;
  totalCollectedPaise: number;
  totalDeductionsPaise: number;
  totalRefundedPaise: number;
  netHeldPaise: number;
  transactions: AdminDepositTransaction[];
}

export interface DepositOverviewStats {
  totalNetHeldPaise: number;
}
