using System.ClientModel;
using System.Runtime.CompilerServices;
using OpenAI;
using OpenAI.Audio;
using OpenAI.Chat;
using TravailAssistant.API.Services.Interfaces;

namespace TravailAssistant.API.Services;

public class OpenAIService : ILlmService
{
    private readonly ChatClient _chatClient;
    private readonly AudioClient _audioClient;
    private readonly ILogger<OpenAIService> _logger;

    public OpenAIService(IConfiguration config, ILogger<OpenAIService> logger)
    {
        _logger = logger;

        var apiKey = config["OpenAI:ApiKey"]
            ?? throw new InvalidOperationException(
                "OpenAI:ApiKey is missing in appsettings.json. " +
                "Get your key at https://platform.openai.com/api-keys");

        var chatModel  = config["OpenAI:ChatModel"]  ?? "gpt-4o-mini";
        var audioModel = config["OpenAI:AudioModel"] ?? "whisper-1";

        // No custom endpoint — uses OpenAI directly
        var client = new OpenAIClient(new ApiKeyCredential(apiKey));

        _chatClient  = client.GetChatClient(chatModel);
        _audioClient = client.GetAudioClient(audioModel);
    }

    public async Task<string> GetChatCompletionAsync(
        string userMessage,
        IEnumerable<(string role, string content)> history,
        string? systemPrompt = null)
    {
        var messages = BuildMessages(userMessage, history, systemPrompt);
        try
        {
            var response = await _chatClient.CompleteChatAsync(messages);
            return response.Value.Content[0].Text;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "OpenAI chat completion failed");
            throw;
        }
    }

    public async IAsyncEnumerable<string> GetChatCompletionStreamAsync(
        string userMessage,
        IEnumerable<(string role, string content)> history,
        string? systemPrompt = null,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        var messages = BuildMessages(userMessage, history, systemPrompt);

        await foreach (var update in _chatClient
            .CompleteChatStreamingAsync(messages)
            .WithCancellation(cancellationToken))
        {
            foreach (var part in update.ContentUpdate)
            {
                if (!string.IsNullOrEmpty(part.Text))
                    yield return part.Text;
            }
        }
    }

    public async Task<string> TranscribeAudioAsync(Stream audioStream, string fileName)
    {
        try
        {
            var result = await _audioClient.TranscribeAudioAsync(audioStream, fileName);
            return result.Value.Text;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "OpenAI Whisper transcription failed");
            throw;
        }
    }

    private static List<ChatMessage> BuildMessages(
        string userMessage,
        IEnumerable<(string role, string content)> history,
        string? systemPrompt)
    {
        var messages = new List<ChatMessage>();

        var system = systemPrompt
            ?? "You are Travail, a knowledgeable and friendly AI travel assistant. "
             + "Help users plan trips, find destinations, get travel tips, and answer general questions. "
             + "Be concise, accurate, and enthusiastic about travel.";

        messages.Add(new SystemChatMessage(system));

        foreach (var (role, content) in history)
        {
            if (role.Equals("user", StringComparison.OrdinalIgnoreCase))
                messages.Add(new UserChatMessage(content));
            else if (role.Equals("assistant", StringComparison.OrdinalIgnoreCase))
                messages.Add(new AssistantChatMessage(content));
        }

        messages.Add(new UserChatMessage(userMessage));
        return messages;
    }
}
