using System.Text;
using ApplyTrack.Application.Features.Export;
using ApplyTrack.Domain.Entities;
using ApplyTrack.Domain.Enums;

namespace ApplyTrack.Tests.Application;

/// <summary>The CSV export.</summary>
public sealed class CsvWriterTests
{
    private static readonly DateOnly Today = new(2026, 12, 23);

    private static byte[] Write(ApplicationDetails details) => CsvWriter.Write(
        ExportColumns.For(new Dictionary<Guid, string>()),
        [JobApplication.Create(Guid.NewGuid(), details, ApplicationStatus.Applied, Today, null, Today)]);

    private static string Row(ApplicationDetails details) => Encoding.UTF8.GetString(Write(details)).Split("\r\n", 2)[1];

    [Fact]
    public void Starts_with_the_mark_that_makes_excel_read_bangla()
    {
        var file = Write(new ApplicationDetails { Company = "ঢাকা সফট", Role = "Developer" });
        Assert.Equal([0xEF, 0xBB, 0xBF], file[..3]);
        Assert.Contains("ঢাকা সফট", Encoding.UTF8.GetString(file), StringComparison.Ordinal);
    }

    [Fact]
    public void Writes_the_columns_in_order_with_plain_dates_and_numbers()
    {
        var file = Encoding.UTF8.GetString(Write(new ApplicationDetails { Company = "Acme", Role = "Developer", JobType = JobType.FullTime, SalaryMin = 25_000.50m }));
        Assert.StartsWith(
            "\uFEFFCompany,Role,Status,Source,Job type,Work model,Location,Applied on,Deadline,Salary min,Salary max,Currency,CV version,Recruiter,Recruiter email,Recruiter phone,Job link,Notes,Role type\r\n"
            + "Acme,Developer,Applied,Other,Full-time,,,2026-12-23,,25000.5,,BDT,",
            file, StringComparison.Ordinal);
    }

    [Fact]
    public void Quotes_commas_quotes_and_new_lines() =>
        Assert.EndsWith(
            "\"One, \"\"two\"\"\nthree\",Software\r\n",
            Row(new ApplicationDetails { Company = "Acme", Role = "Developer", Notes = "One, \"two\"\nthree" }),
            StringComparison.Ordinal);

    [Theory]
    [InlineData("=1+1", "'=1+1")]
    [InlineData("+880 1700", "'+880 1700")]
    [InlineData("-5", "'-5")]
    [InlineData("@SUM(A1)", "'@SUM(A1)")]
    [InlineData("a=1", "a=1")]
    public void Text_that_looks_like_a_formula_is_made_harmless(string company, string expected) =>
        Assert.StartsWith($"{expected},Developer,", Row(new ApplicationDetails { Company = company, Role = "Developer" }), StringComparison.Ordinal);
}
