using TravailAssistant.API.DTOs;

namespace TravailAssistant.API.Services.Interfaces;

public interface IDocumentService
{
    Task<DocumentUploadResponse> UploadDocumentAsync(IFormFile file, int userId);
    Task<List<DocumentListItem>> GetDocumentsAsync(int userId);

    // Returns chunks + a 0–1 relevance score (ratio of meaningful query words matched)
    Task<(List<string> Chunks, double RelevanceScore)> SearchRelevantChunksWithScoreAsync(
        string query, int userId, int topK = 5);

    Task DeleteDocumentAsync(int documentId, int userId);
    Task<bool> UserHasDocumentsAsync(int userId);
}
