using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Application.Features.CvVersions;
using ApplyTrack.Domain.Common;
using ApplyTrack.Tests.Application.Fakes;

namespace ApplyTrack.Tests.Application;

public sealed class CvVersionServiceTests
{
    private readonly Guid _userId = Guid.NewGuid();
    private readonly FakeCvVersionRepository _repository = new();
    private readonly CvVersionService _service;

    public CvVersionServiceTests() => _service = new CvVersionService(_repository, new FakeCvDocumentRepository());

    [Fact]
    public async Task Same_name_in_another_case_is_refused_but_another_user_can_use_it()
    {
        await _service.CreateAsync(_userId, new("Backend CV", null));

        var error = await Assert.ThrowsAsync<DomainException>(() => _service.CreateAsync(_userId, new(" backend cv ", null)));
        Assert.Equal("You already have a CV version named \"backend cv\".", error.Message);
        await _service.CreateAsync(Guid.NewGuid(), new("Backend CV", null));
    }

    [Fact]
    public async Task Renaming_only_the_case_of_its_own_name_is_allowed()
    {
        var version = await _service.CreateAsync(_userId, new("backend cv", null));

        var renamed = await _service.UpdateAsync(_userId, version.Id, new("Backend CV", "For .NET jobs"));

        Assert.Equal(("Backend CV", "For .NET jobs"), (renamed.Name, renamed.Note));
    }

    [Fact]
    public async Task Version_in_use_can_be_archived_but_not_deleted()
    {
        var version = await _service.CreateAsync(_userId, new("Backend CV", null));
        _repository.Uses[version.Id] = 2;

        await Assert.ThrowsAsync<DomainException>(() => _service.DeleteAsync(_userId, version.Id));
        var archived = await _service.ArchiveAsync(_userId, version.Id);

        Assert.True(archived.IsArchived);
        Assert.Equal(2, archived.UseCount);
        Assert.False((await _service.RestoreAsync(_userId, version.Id)).IsArchived);
    }

    [Fact]
    public async Task Unused_version_can_be_deleted_only_by_its_owner()
    {
        var version = await _service.CreateAsync(_userId, new("Backend CV", null));

        await Assert.ThrowsAsync<NotFoundException>(() => _service.DeleteAsync(Guid.NewGuid(), version.Id));
        await _service.DeleteAsync(_userId, version.Id);

        Assert.Empty(await _service.ListAsync(_userId));
    }
}
