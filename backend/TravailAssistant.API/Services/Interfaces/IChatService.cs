using TravailAssistant.API.DTOs;

namespace TravailAssistant.API.Services.Interfaces;

public interface IChatService
{
    Task<ChatResponse> AskAsync(ChatRequest request);
    IAsyncEnumerable<string> AskStreamAsync(ChatRequest request, CancellationToken cancellationToken = default);
    Task<List<ChatHistoryDto>> GetHistoryAsync(int userId);
    Task<ChatHistoryDto?> GetChatAsync(int chatId);
    Task<int> CreateChatAsync(int userId, string title = "New Chat");
    Task DeleteChatAsync(int chatId);
}
