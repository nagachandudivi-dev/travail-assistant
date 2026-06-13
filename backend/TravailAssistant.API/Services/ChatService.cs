using System.Runtime.CompilerServices;
using Microsoft.EntityFrameworkCore;
using TravailAssistant.API.Data;
using TravailAssistant.API.DTOs;
using TravailAssistant.API.Models;
using TravailAssistant.API.Services.Interfaces;

namespace TravailAssistant.API.Services;

public class ChatService : IChatService
{
    private readonly ApplicationDbContext _db;
    private readonly ILlmService _llm;
    private readonly IDocumentService _documentService;
    private readonly ILogger<ChatService> _logger;

    // Minimum ratio of meaningful query words that must match a document chunk
    // before we consider the document relevant to the question.
    // 0.35 = at least 35 % of the meaningful query words found in the best chunk.
    private const double RelevanceThreshold = 0.35;

    // Words that signal the user is explicitly asking about an uploaded file.
    private static readonly HashSet<string> DocumentIntentWords = new(StringComparer.OrdinalIgnoreCase)
    {
        "document","documents","pdf","file","files","uploaded","upload","attachment",
        "attachments","according","based","summary","summarize","summarise","summarized",
        "report","mention","mentioned","mentions","says","states","stated","written",
        "listed","contents","content","excerpt","extract","passage","section",
        "pages","what's","whats","describe","described",
    };

    private const string NormalSystemPrompt =
        "You are Travail, a knowledgeable and friendly AI travel assistant. " +
        "Help users plan trips, suggest destinations, create itineraries, provide travel tips, " +
        "and answer any general questions. Be concise, accurate, and enthusiastic about travel.";

    public ChatService(
        ApplicationDbContext db,
        ILlmService llm,
        IDocumentService documentService,
        ILogger<ChatService> logger)
    {
        _db = db;
        _llm = llm;
        _documentService = documentService;
        _logger = logger;
    }

    public async Task<ChatResponse> AskAsync(ChatRequest request)
    {
        var chatId = await EnsureChatExistsAsync(request.ChatId, request.UserId, request.Message);
        await SaveMessageAsync(chatId, request.Message, MessageRole.User);

        var history = await GetConversationHistoryAsync(chatId);
        var (systemPrompt, isFromDocument) = await ResolvePromptAsync(request.Message, request.UserId);

        var answer = await _llm.GetChatCompletionAsync(request.Message, history, systemPrompt);

        await SaveMessageAsync(chatId, answer, MessageRole.Assistant, isFromDocument);
        await UpdateChatTitleIfFirstAsync(chatId, request.Message);

        return new ChatResponse(chatId, answer, DateTime.UtcNow, isFromDocument);
    }

    public async IAsyncEnumerable<string> AskStreamAsync(
        ChatRequest request,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        var chatId = await EnsureChatExistsAsync(request.ChatId, request.UserId, request.Message);
        await SaveMessageAsync(chatId, request.Message, MessageRole.User);

        var history = await GetConversationHistoryAsync(chatId);
        var (systemPrompt, isFromDocument) = await ResolvePromptAsync(request.Message, request.UserId);

        var fullResponse = new System.Text.StringBuilder();

        await foreach (var token in _llm.GetChatCompletionStreamAsync(request.Message, history, systemPrompt)
            .WithCancellation(cancellationToken))
        {
            fullResponse.Append(token);
            yield return token;
        }

        await SaveMessageAsync(chatId, fullResponse.ToString(), MessageRole.Assistant, isFromDocument);
        await UpdateChatTitleIfFirstAsync(chatId, request.Message);

        yield return $"\n\n__CHAT_ID__:{chatId}";
    }

    public async Task<List<ChatHistoryDto>> GetHistoryAsync(int userId)
    {
        var chats = await _db.Chats
            .Where(c => c.UserId == userId)
            .OrderByDescending(c => c.UpdatedAt)
            .Include(c => c.Messages.OrderBy(m => m.CreatedAt))
            .ToListAsync();

        return chats.Select(MapChatToDto).ToList();
    }

    public async Task<ChatHistoryDto?> GetChatAsync(int chatId)
    {
        var chat = await _db.Chats
            .Include(c => c.Messages.OrderBy(m => m.CreatedAt))
            .FirstOrDefaultAsync(c => c.Id == chatId);

        return chat is null ? null : MapChatToDto(chat);
    }

    public async Task<int> CreateChatAsync(int userId, string title = "New Chat")
    {
        var chat = new Chat { UserId = userId, Title = title };
        _db.Chats.Add(chat);
        await _db.SaveChangesAsync();
        return chat.Id;
    }

    public async Task DeleteChatAsync(int chatId)
    {
        var chat = await _db.Chats.FindAsync(chatId);
        if (chat is not null)
        {
            _db.Chats.Remove(chat);
            await _db.SaveChangesAsync();
        }
    }

    // ── Core routing logic ───────────────────────────────────────────────────

    /// <summary>
    /// Decides which system prompt to use:
    ///   • Normal mode  — travel assistant prompt, no document context
    ///   • Document mode — context injected from uploaded file
    ///
    /// Document mode is activated only when BOTH of the following are true:
    ///   Gate 1 (intent)    — user explicitly mentions the document/file/pdf
    ///                        OR the retrieved chunks are strongly relevant
    ///   Gate 2 (relevance) — at least one chunk scores >= RelevanceThreshold
    /// </summary>
    private async Task<(string systemPrompt, bool isFromDocument)> ResolvePromptAsync(
        string query, int userId)
    {
        // Fast path: no documents uploaded → always normal mode
        var hasDocuments = await _documentService.UserHasDocumentsAsync(userId);
        if (!hasDocuments)
            return (NormalSystemPrompt, false);

        var userIntendedDocument = IsDocumentQuery(query);

        var (chunks, relevanceScore) = await _documentService
            .SearchRelevantChunksWithScoreAsync(query, userId);

        _logger.LogDebug(
            "RAG decision — intentKeyword={Intent} relevance={Score:F2} chunks={Count}",
            userIntendedDocument, relevanceScore, chunks.Count);

        // Gate: use document context only when explicitly requested OR strongly relevant
        bool useDocumentContext =
            chunks.Count > 0 &&
            (userIntendedDocument || relevanceScore >= RelevanceThreshold);

        if (!useDocumentContext)
            return (NormalSystemPrompt, false);

        var context = string.Join("\n\n---\n\n", chunks);
        var documentPrompt =
            "You are Travail, a helpful AI assistant. " +
            "Answer the user's question using the document context provided below. " +
            "If the document does not contain enough information to answer, say so clearly " +
            "and then answer from your general knowledge if possible.\n\n" +
            $"DOCUMENT CONTEXT:\n{context}";

        return (documentPrompt, true);
    }

    /// <summary>Returns true if the query contains explicit document-intent keywords.</summary>
    private static bool IsDocumentQuery(string query)
    {
        var words = query.ToLowerInvariant()
            .Split(' ', StringSplitOptions.RemoveEmptyEntries);
        return words.Any(w => DocumentIntentWords.Contains(w));
    }

    // ── DB helpers ───────────────────────────────────────────────────────────

    private async Task<int> EnsureChatExistsAsync(int? chatId, int userId, string firstMessage)
    {
        if (chatId.HasValue && chatId.Value > 0)
        {
            var exists = await _db.Chats.AnyAsync(c => c.Id == chatId.Value && c.UserId == userId);
            if (exists) return chatId.Value;
        }
        return await CreateChatAsync(userId, TruncateForTitle(firstMessage));
    }

    private async Task SaveMessageAsync(
        int chatId, string content, MessageRole role, bool isFromDocument = false)
    {
        _db.Messages.Add(new Message
        {
            ChatId = chatId,
            Content = content,
            Role = role,
            IsFromDocument = isFromDocument
        });

        var chat = await _db.Chats.FindAsync(chatId);
        if (chat is not null) chat.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
    }

    private async Task<IEnumerable<(string role, string content)>> GetConversationHistoryAsync(int chatId)
    {
        var messages = await _db.Messages
            .Where(m => m.ChatId == chatId)
            .OrderBy(m => m.CreatedAt)
            .ToListAsync();

        return messages.Select(m => (m.Role.ToString().ToLower(), m.Content));
    }

    private async Task UpdateChatTitleIfFirstAsync(int chatId, string firstMessage)
    {
        var chat = await _db.Chats.FindAsync(chatId);
        if (chat is null || chat.Title != "New Chat") return;
        chat.Title = TruncateForTitle(firstMessage);
        await _db.SaveChangesAsync();
    }

    private static string TruncateForTitle(string text, int maxLength = 50)
    {
        text = text.Trim();
        return text.Length <= maxLength ? text : text[..maxLength].TrimEnd() + "…";
    }

    private static ChatHistoryDto MapChatToDto(Chat chat) => new(
        chat.Id,
        chat.Title,
        chat.CreatedAt,
        chat.UpdatedAt,
        chat.Messages.Select(m => new MessageDto(
            m.Id,
            m.Content,
            m.Role.ToString().ToLower(),
            m.CreatedAt,
            m.IsFromDocument)).ToList());
}
