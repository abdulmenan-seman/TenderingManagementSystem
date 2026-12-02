namespace TmsApi.Application.Bids.DTOs;

// Request DTO: Data sent when a supplier submits a bid
public record SubmitBidRequestDto(
    int TenderId,
    int SupplierId,
    decimal FinancialProposalAmount
);

// Request DTO: Data sent when uploading bid supporting documents
public record AddBidDocumentRequestDto(
    int BidId,
    string DocumentType, // e.g., TechnicalProposal, ComplianceCert, FinancialBreakdown
    string FileName,
    string? FilePath,
    byte[] Content,
    string ContentType
);

// Response DTO: Output structure when retrieving bid details
public record BidResponseDto(
    int Id,
    int TenderId,
    int SupplierId,
    decimal FinancialProposalAmount,
    DateTime SubmissionDate,
    string Status,
    List<BidDocumentDto> Documents
);

public record BidDocumentDto(
    int Id,
    string DocumentType,
    string FileName,
    string FilePath,
    DateTime UploadedAt
);

public record BidderBidResponseDto(
    int Id,
    int TenderId,
    string TenderReferenceNumber,
    string TenderTitle,
    string TenderStatus,
    DateTime TenderDeadline,
    decimal EstimatedBudget,
    int SupplierId,
    decimal FinancialProposalAmount,
    DateTime SubmissionDate,
    string Status,
    List<BidDocumentDto> Documents
);

public record BidderResultDto(
    int TenderId,
    string ReferenceNumber,
    string TenderTitle,
    string TenderStatus,
    int MyBidId,
    decimal MyBidAmount,
    string MyBidStatus,
    bool IsWinner,
    decimal? AwardedAmount,
    DateTime? AwardedAt,
    string? SummaryNotes
);

public record BidderProfileDto(
    int UserId,
    string FullName,
    string Email,
    string? PhoneNumber,
    string CompanyName,
    string ContactPerson,
    string BusinessLicenseNo,
    string TaxId,
    string Address
);

public record UpdateBidderProfileRequestDto(
    string FullName,
    string? PhoneNumber,
    string CompanyName,
    string ContactPerson,
    string BusinessLicenseNo,
    string TaxId,
    string Address
);