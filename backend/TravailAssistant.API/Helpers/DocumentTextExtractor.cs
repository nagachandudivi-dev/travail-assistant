using System.Text;
using DocumentFormat.OpenXml.Packaging;
using UglyToad.PdfPig;
using UglyToad.PdfPig.Content;

namespace TravailAssistant.API.Helpers;

public static class DocumentTextExtractor
{
    public static string ExtractText(string filePath, string contentType)
    {
        return contentType.ToLowerInvariant() switch
        {
            "application/pdf" => ExtractFromPdf(filePath),
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document" => ExtractFromDocx(filePath),
            "text/plain" => File.ReadAllText(filePath),
            _ => File.ReadAllText(filePath)
        };
    }

    private static string ExtractFromPdf(string filePath)
    {
        var sb = new StringBuilder();
        using var pdf = PdfDocument.Open(filePath);
        foreach (Page page in pdf.GetPages())
            sb.AppendLine(page.Text);
        return sb.ToString();
    }

    private static string ExtractFromDocx(string filePath)
    {
        var sb = new StringBuilder();
        using var doc = WordprocessingDocument.Open(filePath, false);
        var body = doc.MainDocumentPart?.Document?.Body;
        if (body is null) return string.Empty;
        foreach (var para in body.Descendants<DocumentFormat.OpenXml.Wordprocessing.Paragraph>())
            sb.AppendLine(para.InnerText);
        return sb.ToString();
    }

    public static List<string> SplitIntoChunks(string text, int chunkSize = 800, int overlap = 100)
    {
        var chunks = new List<string>();
        if (string.IsNullOrWhiteSpace(text)) return chunks;

        var words = text.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var current = new StringBuilder();
        int wordCount = 0;

        for (int i = 0; i < words.Length; i++)
        {
            current.Append(words[i]).Append(' ');
            wordCount++;

            if (wordCount >= chunkSize)
            {
                chunks.Add(current.ToString().Trim());
                // Move back by overlap words
                i -= overlap;
                current.Clear();
                wordCount = 0;
            }
        }

        if (current.Length > 0)
            chunks.Add(current.ToString().Trim());

        return chunks;
    }
}
