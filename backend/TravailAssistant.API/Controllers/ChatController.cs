using System.Text;
using Microsoft.AspNetCore.Mvc;
using TravailAssistant.API.DTOs;
using TravailAssistant.API.Services.Interfaces;

namespace TravailAssistant.API.Controllers;

[ApiController]
[Route("api/chat")]
public class ChatController : ControllerBase
{
    private readonly IChatService _chatService;

    public ChatController(IChatService chatService) => _chatService = chatService;

    /// <summary>POST /api/chat/ask — single-shot response</summary>
    [HttpPost("ask")]
    public async Task<ActionResult<ChatResponse>> Ask([FromBody] ChatRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Message))
            return BadRequest("Message cannot be empty.");

        var response = await _chatService.AskAsync(request);
        return Ok(response);
    }

    /// <summary>POST /api/chat/stream — Server-Sent Events streaming</summary>
    [HttpPost("stream")]
    public async Task Stream([FromBody] ChatRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Message))
        {
            Response.StatusCode = 400;
            return;
        }

        Response.Headers.Append("Content-Type", "text/event-stream");
        Response.Headers.Append("Cache-Control", "no-cache");
        Response.Headers.Append("X-Accel-Buffering", "no");

        await foreach (var token in _chatService.AskStreamAsync(request)
            .WithCancellation(cancellationToken))
        {
            if (cancellationToken.IsCancellationRequested) break;

            var data = $"data: {EscapeSse(token)}\n\n";
            await Response.Body.WriteAsync(Encoding.UTF8.GetBytes(data), cancellationToken);
            await Response.Body.FlushAsync(cancellationToken);
        }

        await Response.Body.WriteAsync(Encoding.UTF8.GetBytes("data: [DONE]\n\n"), cancellationToken);
        await Response.Body.FlushAsync(cancellationToken);
    }

    /// <summary>GET /api/chat/history?userId=1</summary>
    [HttpGet("history")]
    public async Task<ActionResult<List<ChatHistoryDto>>> GetHistory([FromQuery] int userId = 1)
    {
        var history = await _chatService.GetHistoryAsync(userId);
        return Ok(history);
    }

    /// <summary>GET /api/chat/{chatId}</summary>
    [HttpGet("{chatId:int}")]
    public async Task<ActionResult<ChatHistoryDto>> GetChat(int chatId)
    {
        var chat = await _chatService.GetChatAsync(chatId);
        return chat is null ? NotFound() : Ok(chat);
    }

    /// <summary>DELETE /api/chat/{chatId}</summary>
    [HttpDelete("{chatId:int}")]
    public async Task<IActionResult> DeleteChat(int chatId)
    {
        await _chatService.DeleteChatAsync(chatId);
        return NoContent();
    }

    private static string EscapeSse(string text) =>
        text.Replace("\n", "\\n").Replace("\r", "");
}
