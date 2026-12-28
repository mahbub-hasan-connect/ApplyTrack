using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.CvDocuments;

/// <summary>Reading and saving "My Profile".</summary>
/// <param name="documents">Stored profiles.</param>
/// <param name="accounts">Gives the name and email that a new profile starts with.</param>
public sealed class CvProfileService(ICvDocumentRepository documents, IUserAccountService accounts)
{
    /// <summary>The profile. Before the first save it has the name and email of the account.</summary>
    public async Task<CvProfileResponse> GetAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        if (await documents.FindProfileAsync(userId, cancellationToken) is { } profile)
        {
            return new CvProfileResponse(profile.Content, profile.UpdatedAtUtc);
        }

        var account = await accounts.FindAsync(userId) ?? throw new NotFoundException("User not found.");
        return new CvProfileResponse(CvContent.StartOf(account.FullName, account.Email), null);
    }

    /// <summary>Saves the whole profile. No CV changes with it.</summary>
    public async Task<CvProfileResponse> SaveAsync(Guid userId, SaveCvContentRequest request, CancellationToken cancellationToken = default)
    {
        var content = request.Content ?? throw new DomainException("The profile is empty.");
        var profile = await documents.FindProfileAsync(userId, cancellationToken);
        if (profile?.UpdatedAtUtc != request.UpdatedAtUtc?.ToUniversalTime())
        {
            throw new ConflictException("Your profile was changed in another tab or on another device. Reload the page and try again.");
        }

        if (profile is null)
        {
            profile = CvProfile.Create(userId, content);
            documents.Add(profile);
        }
        else
        {
            profile.Update(content);
        }

        await documents.SaveChangesAsync(cancellationToken);
        return new CvProfileResponse(profile.Content, profile.UpdatedAtUtc);
    }
}
