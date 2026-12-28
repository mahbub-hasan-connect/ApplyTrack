using System.IO.Compression;
using ApplyTrack.Domain.Common;
using ApplyTrack.Domain.Entities;

namespace ApplyTrack.Application.Features.CvDocuments;

/// <summary>Accepts only PDF and Word files. The content decides, because a name or a header can say anything.</summary>
public static class CvFileCheck
{
    /// <summary>The largest file.</summary>
    public const int MaxBytes = 5 * 1024 * 1024;

    /// <summary>The most that all files of one user can have together.</summary>
    public const long MaxBytesPerUser = 25 * 1024 * 1024;

    /// <summary>Media type of a PDF.</summary>
    public const string Pdf = "application/pdf";

    /// <summary>Media type of a Word document.</summary>
    public const string Word = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    /// <summary>Said when a file is too large.</summary>
    public const string TooLarge = "The file can be 5 MB at most.";

    /// <summary>Checks an uploaded file and makes it ready to save.</summary>
    /// <exception cref="DomainException">When it is too large or not a PDF or Word document.</exception>
    public static CvFile Check(Guid userId, string? name, byte[] content)
    {
        if (content.Length > MaxBytes)
        {
            throw new DomainException(TooLarge);
        }

        var (type, ending) = content.AsSpan().StartsWith("%PDF-"u8) ? (Pdf, ".pdf")
            : IsWord(content) ? (Word, ".docx")
            : throw new DomainException("Choose a PDF or a Word (.docx) file.");
        return new CvFile(userId, CleanName(name, ending), type, content);
    }

    private static bool IsWord(byte[] content)
    {
        if (!content.AsSpan().StartsWith("PK\u0003\u0004"u8))
        {
            return false;
        }

        try
        {
            // Only the list of names is read. Nothing is unpacked.
            using var zip = new ZipArchive(new MemoryStream(content), ZipArchiveMode.Read);
            return zip.GetEntry("word/document.xml") is not null;
        }
        catch (InvalidDataException)
        {
            return false;
        }
    }

    /// <summary>The name without folders and unusual characters, always with the ending that fits the content.</summary>
    private static string CleanName(string? name, string ending)
    {
        var last = (name ?? string.Empty).Split('/', '\\')[^1];
        var clean = string.Concat(last.Where(c => !char.IsControl(c) && !"<>:\"|?*".Contains(c))).Trim();
        if (clean.EndsWith(ending, StringComparison.OrdinalIgnoreCase))
        {
            clean = clean[..^ending.Length].Trim();
        }

        var maxLength = CvFile.NameMaxLength - ending.Length;
        return (clean.Length == 0 ? "cv" : clean.Length > maxLength ? clean[..maxLength] : clean) + ending;
    }
}
