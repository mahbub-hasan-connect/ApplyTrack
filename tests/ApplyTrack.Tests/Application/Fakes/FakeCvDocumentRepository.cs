using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Application.Features.CvDocuments;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Tests.Application.Fakes;

/// <summary>No CV has content or a file. The integration tests cover those on a real database.</summary>
internal sealed class FakeCvDocumentRepository : ICvDocumentRepository
{
    public Task<IReadOnlyDictionary<Guid, CvDocumentSummary>> ListForVersionsAsync(Guid userId, CancellationToken cancellationToken = default) =>
        Task.FromResult<IReadOnlyDictionary<Guid, CvDocumentSummary>>(new Dictionary<Guid, CvDocumentSummary>());

    public Task DeleteUnusedFilesAsync(Guid userId, CancellationToken cancellationToken = default) => Task.CompletedTask;

    public Task SaveChangesAsync(CancellationToken cancellationToken = default) => Task.CompletedTask;

    public Task<CvProfile?> FindProfileAsync(Guid userId, CancellationToken cancellationToken = default) => throw new NotSupportedException();

    public Task<CvDocument?> FindAsync(Guid userId, Guid documentId, CancellationToken cancellationToken = default) => throw new NotSupportedException();

    public Task<CvDocument?> FindForVersionAsync(Guid userId, Guid cvVersionId, CancellationToken cancellationToken = default) => throw new NotSupportedException();

    public Task<CvDocument?> FindForApplicationAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken = default) => throw new NotSupportedException();

    public Task<CvDocumentSummary?> SummaryForApplicationAsync(JobApplication application, CancellationToken cancellationToken = default) => throw new NotSupportedException();

    public Task<IReadOnlySet<Guid>> ListApplicationsWithCvAsync(Guid userId, CancellationToken cancellationToken = default) => throw new NotSupportedException();

    public Task<CvFile?> FindFileAsync(Guid userId, Guid fileId, CancellationToken cancellationToken = default) => throw new NotSupportedException();

    public Task<long> CountBytesAsync(Guid userId, CancellationToken cancellationToken = default) => throw new NotSupportedException();

    public void Add(CvProfile profile) => throw new NotSupportedException();

    public void Add(CvDocument document) => throw new NotSupportedException();

    public void Add(CvFile file) => throw new NotSupportedException();

    public void Remove(CvDocument document) => throw new NotSupportedException();
}
