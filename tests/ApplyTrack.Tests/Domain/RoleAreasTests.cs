using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;
using ApplyTrack.Domain.Services;

namespace ApplyTrack.Tests.Domain;

/// <summary>The kind of work suggested from a job title.</summary>
public sealed class RoleAreasTests
{
    [Theory]
    [InlineData("AI Developer Intern", RoleArea.AiData)]
    [InlineData("AI Engineer Intern", RoleArea.AiData)]
    [InlineData("Data Science Trainee", RoleArea.AiData)]
    [InlineData("Software Intern", RoleArea.Software)]
    [InlineData("Intern (Frontend Development)", RoleArea.Software)]
    [InlineData("Full-stack Developer", RoleArea.Software)]
    [InlineData("Junior .NET Developer", RoleArea.Software)]
    [InlineData("Intern Database Engineer", RoleArea.Software)]
    [InlineData("Associate Software Engineer (Implementation & Support)", RoleArea.Software)]
    [InlineData("Business Development Executive", RoleArea.BusinessSales)]
    [InlineData("IT Intern", RoleArea.ItSecurity)]
    [InlineData("Cyber Security Intern", RoleArea.ItSecurity)]
    [InlineData("Digital Marketing Intern", RoleArea.Marketing)]
    [InlineData("HR Intern", RoleArea.HumanResources)]
    [InlineData("Graphic Designer", RoleArea.Design)]
    [InlineData("Accounts Intern", RoleArea.Finance)]
    [InlineData("Admin Intern", RoleArea.Operations)]
    [InlineData("Email Writer", RoleArea.Other)]
    [InlineData("Intern", RoleArea.Other)]
    public void Suggests_the_area_from_the_title(string role, RoleArea expected) => Assert.Equal(expected, RoleAreas.Suggest(role));

    [Fact]
    public void The_choice_of_the_user_wins_over_the_suggestion()
    {
        var today = new DateOnly(2026, 1, 1);
        var details = new ApplicationDetails { Company = "Acme", Role = "AI Developer" };

        Assert.Equal(RoleArea.AiData, Create(details).RoleArea);
        Assert.Equal(RoleArea.Software, Create(details with { RoleArea = RoleArea.Software }).RoleArea);

        JobApplication Create(ApplicationDetails d) => JobApplication.Create(Guid.NewGuid(), d, ApplicationStatus.Saved, null, null, today);
    }
}
