using Microsoft.EntityFrameworkCore;
using TravailAssistant.API.Data;
using TravailAssistant.API.DTOs;
using TravailAssistant.API.Helpers;
using TravailAssistant.API.Models;
using TravailAssistant.API.Services.Interfaces;

namespace TravailAssistant.API.Services;

public class DocumentService : IDocumentService
{
    private readonly ApplicationDbContext _db;
    private readonly IWebHostEnvironment _env;
    private readonly ILogger<DocumentService> _logger;

    private static readonly HashSet<string> AllowedTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "text/plain"
    };

    // Common words that carry no topical meaning — excluded from relevance scoring
    private static readonly HashSet<string> StopWords = new(StringComparer.OrdinalIgnoreCase)
    {
        "the","and","for","are","but","not","you","all","can","her","was","one",
        "our","out","day","get","has","him","his","how","its","may","new","now",
        "old","see","two","way","who","did","this","that","with","from","they",
        "will","been","have","more","when","make","like","time","just","know",
        "take","into","year","your","some","them","then","than","also","back",
        "does","what","even","most","tell","much","come","well","very","here",
        "give","over","such","only","good","same","each","there","would","could",
        "should","about","other","after","first","these","those","being","their",
        "which","where","while","before","during","many","want","need","use",
        "used","using","going","going","will","shall","might","must","been","said",
        "plan","plans","trip","trips","travel","traveling","visit","visiting"
    };

    public DocumentService(
        ApplicationDbContext db,
        IWebHostEnvironment env,
        ILogger<DocumentService> logger)
    {
        _db = db;
        _env = env;
        _logger = logger;
    }

    public async Task<DocumentUploadResponse> UploadDocumentAsync(IFormFile file, int userId)
    {
        if (!AllowedTypes.Contains(file.ContentType))
            throw new InvalidOperationException($"File type '{file.ContentType}' is not supported.");

        var uploadsDir = Path.Combine(_env.ContentRootPath, "uploads");
        Directory.CreateDirectory(uploadsDir);

        var uniqueName = $"{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
        var filePath = Path.Combine(uploadsDir, uniqueName);

        await using (var stream = File.Create(filePath))
            await file.CopyToAsync(stream);

        var extractedText = DocumentTextExtractor.ExtractText(filePath, file.ContentType);
        var chunks = DocumentTextExtractor.SplitIntoChunks(extractedText);

        var document = new Document
        {
            FileName = uniqueName,
            OriginalFileName = file.FileName,
            ContentType = file.ContentType,
            FileSize = file.Length,
            FilePath = filePath,
            UserId = userId,
            Chunks = chunks.Select((c, i) => new DocumentChunk
            {
                Content = c,
                ChunkIndex = i
            }).ToList()
        };

        _db.Documents.Add(document);
        await _db.SaveChangesAsync();

        return new DocumentUploadResponse(
            document.Id,
            document.FileName,
            document.OriginalFileName,
            document.FileSize,
            document.UploadedAt,
            document.Chunks.Count);
    }

    public async Task<List<DocumentListItem>> GetDocumentsAsync(int userId)
    {
        return await _db.Documents
            .Where(d => d.UserId == userId)
            .OrderByDescending(d => d.UploadedAt)
            .Select(d => new DocumentListItem(
                d.Id,
                d.OriginalFileName,
                d.ContentType,
                d.FileSize,
                d.UploadedAt))
            .ToListAsync();
    }

    /// <summary>
    /// Returns the top-K matching chunks plus a normalised relevance score (0–1).
    /// Score = bestChunkMatchCount / meaningfulQueryWords.
    /// Only words longer than 3 chars and not in StopWords are counted.
    /// </summary>
    public async Task<(List<string> Chunks, double RelevanceScore)> SearchRelevantChunksWithScoreAsync(
        string query, int userId, int topK = 5)
    {
        var meaningfulWords = ExtractMeaningfulWords(query);

        if (meaningfulWords.Length == 0)
            return (new List<string>(), 0.0);

        var allChunks = await _db.DocumentChunks
            .Include(c => c.Document)
            .Where(c => c.Document.UserId == userId)
            .ToListAsync();

        var scored = allChunks
            .Select(c =>
            {
                var lower = c.Content.ToLowerInvariant();
                var hits = meaningfulWords.Count(w => lower.Contains(w));
                return new { Chunk = c, Hits = hits };
            })
            .Where(x => x.Hits > 0)
            .OrderByDescending(x => x.Hits)
            .Take(topK)
            .ToList();

        if (scored.Count == 0)
            return (new List<string>(), 0.0);

        // Normalise: best chunk's hit count divided by total meaningful query words
        var relevanceScore = (double)scored[0].Hits / meaningfulWords.Length;
        var chunks = scored.Select(x => x.Chunk.Content).ToList();

        return (chunks, relevanceScore);
    }

    public async Task DeleteDocumentAsync(int documentId, int userId)
    {
        var doc = await _db.Documents
            .FirstOrDefaultAsync(d => d.Id == documentId && d.UserId == userId);
        if (doc is null) return;

        if (File.Exists(doc.FilePath))
            File.Delete(doc.FilePath);

        _db.Documents.Remove(doc);
        await _db.SaveChangesAsync();
    }

    public async Task<bool> UserHasDocumentsAsync(int userId)
        => await _db.Documents.AnyAsync(d => d.UserId == userId);

    // ── Helpers ───────────────────────────────────────────────────────────────

    private static string[] ExtractMeaningfulWords(string query)
        => query.ToLowerInvariant()
               .Split(' ', StringSplitOptions.RemoveEmptyEntries)
               .Where(w => w.Length > 3 && !StopWords.Contains(w))
               .Distinct()
               .ToArray();
}
