namespace TravailAssistant.API.DTOs;

public record DocumentUploadResponse(
    int Id,
    string FileName,
    string OriginalFileName,
    long FileSize,
    DateTime UploadedAt,
    int ChunkCount
);

public record DocumentListItem(
    int Id,
    string OriginalFileName,
    string ContentType,
    long FileSize,
    DateTime UploadedAt
);
