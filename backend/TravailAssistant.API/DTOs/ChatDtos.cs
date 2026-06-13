namespace TravailAssistant.API.DTOs;

public record ChatRequest(
    string Message,
    int? ChatId,
    int UserId = 1
);

public record ChatResponse(
    int ChatId,
    string Message,
    DateTime Timestamp,
    bool IsFromDocument
);

public record ChatHistoryDto(
    int Id,
    string Title,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    List<MessageDto> Messages
);

public record MessageDto(
    int Id,
    string Content,
    string Role,
    DateTime CreatedAt,
    bool IsFromDocument
);

public record CreateChatRequest(
    string Title = "New Chat",
    int UserId = 1
);
