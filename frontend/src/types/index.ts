export type Role = 'CITIZEN' | 'MUNICIPAL_OFFICER' | 'FIELD_OFFICER';

export type ComplaintStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'AWAITING_VERIFICATION'
  | 'REOPENED'
  | 'CLOSED';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface UserSummary {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  ward?: string;
}

export interface ComplaintImage {
  id: number;
  complaintId: number;
  url: string;
  type: 'report' | 'before' | 'after';
  uploadedBy: number;
  createdAt: string;
}

export interface ComplaintUpdate {
  id: number;
  complaintId: number;
  fieldOfficerId: number;
  status: ComplaintStatus;
  note?: string;
  contractor?: string;
  supervisor?: string;
  materials?: string;
  dispatchTime?: string;
  createdAt: string;
}

export interface VerificationRecord {
  id: number;
  complaintId: number;
  citizenId: number;
  level: number;
  result: string;
  comment?: string;
  createdAt: string;
}

export interface EscalationRecord {
  id: number;
  complaintId: number;
  escalatedAt: string;
  reason: string;
  escalationTier: number;
  escalatedTo: string;
}

export interface ComplaintView {
  id: number;
  code: string;
  title: string;
  description: string;
  category: string;
  status: ComplaintStatus;
  priority: Priority;
  lat: number;
  lng: number;
  address: string;
  area: string;
  citizenId: number;
  citizenName: string;
  citizenPhone?: string;
  officerId?: number;
  officerName?: string;
  department?: string;
  deadline?: string;
  closedAt?: string;
  localUuid?: string;
  rejectionReason?: string;
  instructions?: string;
  officerAccepted?: boolean | null;
  officerStage?: string;
  reportedByOfficer?: boolean;
  createdAt: string;
  updatedAt: string;
  voteCount: number;
  votedByMe: boolean;
  images: ComplaintImage[];
  updates: ComplaintUpdate[];
  verifications: VerificationRecord[];
  escalations: EscalationRecord[];
}

export interface NotificationItem {
  id: number;
  userId: number;
  complaintId?: number;
  type: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface DepartmentPerformance {
  department: string;
  total: number;
  resolved: number;
  pending: number;
  rate: number;
}

export interface TrendPoint {
  date: string;
  reported: number;
  resolved: number;
}

export interface AnalyticsSummary {
  total: number;
  closed: number;
  pendingCount: number;
  inProgressCount: number;
  resolvedCount: number;
  reopenedCount: number;
  avgResolutionHours: number;
  resolutionRate: number;
  byStatus: Record<string, number>;
  byCategory: Record<string, number>;
  byArea: Record<string, number>;
  byDepartment: DepartmentPerformance[];
  trends: TrendPoint[];
  monthly: Record<string, number>;
  recurring: Array<{
    area: string;
    category: string;
    count: number;
    lat: number;
    lng: number;
  }>;
}

export interface OfficerStat {
  officerId: number;
  name: string;
  email: string;
  ward: string;
  totalAssigned: number;
  completed: number;
  pending: number;
  overdue: number;
  solvedPercent: number;
  pendingPercent: number;
  avgHours: number;
  available: boolean;
}

export interface OfficerPerformanceSummary {
  totalOfficers: number;
  activeOfficers: number;
  municipalSolvedPercent: number;
  municipalPendingPercent: number;
  officers: OfficerStat[];
}

export interface OfflineDraft {
  id?: number;
  localUuid: string;
  title: string;
  description: string;
  category: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  photoDataUrl?: string;
  syncStatus: 'DRAFT_SAVED' | 'PENDING' | 'SYNCED' | 'FAILED';
  createdAt: string;
}
