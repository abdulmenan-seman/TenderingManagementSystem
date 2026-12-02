export interface BidDocument {
  id: number;
  documentType: string;
  fileName: string;
  filePath: string;
  uploadedAt: string;
}

export interface Bid {
  id: number;
  tenderId: number;
  tenderReferenceNumber?: string;
  tenderTitle?: string;
  tenderStatus?: string;
  tenderDeadline?: string;
  estimatedBudget?: number;
  supplierId: number;
  financialProposalAmount: number;
  submissionDate: string;
  status: string;
  documents: BidDocument[];
}

export interface BidderResult {
  tenderId: number;
  referenceNumber: string;
  tenderTitle: string;
  tenderStatus: string;
  myBidId: number;
  myBidAmount: number;
  myBidStatus: string;
  isWinner: boolean;
  awardedAmount?: number | null;
  awardedAt?: string | null;
  summaryNotes?: string | null;
}

export interface BidderProfile {
  userId: number;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  companyName: string;
  contactPerson: string;
  businessLicenseNo: string;
  taxId: string;
  address: string;
}

export interface UpdateBidderProfileRequest {
  fullName: string;
  phoneNumber?: string | null;
  companyName: string;
  contactPerson: string;
  businessLicenseNo: string;
  taxId: string;
  address: string;
}
