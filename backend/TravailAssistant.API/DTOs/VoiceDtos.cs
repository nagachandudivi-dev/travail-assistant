namespace TravailAssistant.API.DTOs;

public record TranscriptionResponse(
    string Text,
    bool Success
);
