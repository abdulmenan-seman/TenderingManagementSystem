namespace TmsApi.Application.Tenders.Handlers;

using MediatR;
using Microsoft.EntityFrameworkCore;
using TmsApi.Application.Common.Interfaces;
using TmsApi.Application.Common.Models;
using TmsApi.Application.Tenders.QueriesAndCommands;

public class PublishTenderCommandHandler : IRequestHandler<PublishTenderCommand, Result<bool>>
{
    private readonly ITmsDbContext _context;
    private readonly INotificationService _notificationService;

    public PublishTenderCommandHandler(ITmsDbContext context, INotificationService notificationService)
    {
        _context = context;
        _notificationService = notificationService;
    }

    public async Task<Result<bool>> Handle(PublishTenderCommand request, CancellationToken cancellationToken)
    {
        var tender = await _context.Tenders
            .FirstOrDefaultAsync(t => t.Id == request.Id && !t.IsDeleted, cancellationToken);

        if (tender is null)
            return Result<bool>.Failure($"Tender with ID {request.Id} was not found.");

        try
        {
            tender.Publish();
            await _context.SaveChangesAsync(cancellationToken);

            await _notificationService.SendNotificationToRoleAsync(
                "Bidder",
                "New Tender Published",
                $"Tender '{tender.Title}' ({tender.ReferenceNumber}) is now open for bidding.",
                "TenderPublished",
                cancellationToken);

            return Result<bool>.Success(true);
        }
        catch (InvalidOperationException ex)
        {
            return Result<bool>.Failure(ex.Message);
        }
    }
}
