namespace TravailAssistant.API.Services.Interfaces;

public interface ILlmService
{
    Task<string> GetChatCompletionAsync(
        string userMessage,
        IEnumerable<(string role, string content)> history,
        string? systemPrompt = null);

    IAsyncEnumerable<string> GetChatCompletionStreamAsync(
        string userMessage,
        IEnumerable<(string role, string content)> history,
        string? systemPrompt = null,
        CancellationToken cancellationToken = default);

    Task<string> TranscribeAudioAsync(Stream audioStream, string fileName);
}
