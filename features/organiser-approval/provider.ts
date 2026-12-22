export interface OrganiserRequest { uid: string; email: string; firstName: string; lastName: string; status: "pending" | "approved" | "rejected"; createdAt: number; decidedAt?: number; decidedByUid?: string; }
export interface ApprovalOverview { requests: OrganiserRequest[]; notifications: { id: string; status: string; read: boolean }[]; }
export interface ApprovalProvider { load(): Promise<ApprovalOverview>; decide(uid: string, decision: "approved" | "rejected"): Promise<void>; markRead(uid: string): Promise<void>; refreshClaims(): Promise<void>; }
