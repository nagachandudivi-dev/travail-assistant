using Microsoft.AspNetCore.Mvc;
using TravailAssistant.API.DTOs;
using TravailAssistant.API.Services.Interfaces;

namespace TravailAssistant.API.Controllers;

[ApiController]
[Route("api/voice")]
public class VoiceController : ControllerBase
{
    private readonly ILlmService _llm;

    public VoiceController(ILlmService llm) => _llm = llm;

    /// <summary>
    /// POST /api/voice/transcribe
    /// Attempts server-side transcription. With Ollama this is not supported,
    /// so a 503 is returned and the React frontend falls back to the browser
    /// Web Speech API automatically.
    /// </summary>
    [HttpPost("transcribe")]
    [RequestSizeLimit(25 * 1024 * 1024)]
    public async Task<ActionResult<TranscriptionResponse>> Transcribe(IFormFile audio)
    {
        if (audio is null || audio.Length == 0)
            return BadRequest("No audio file received.");

        try
        {
            await using var stream = audio.OpenReadStream();
            var text = await _llm.TranscribeAudioAsync(stream, audio.FileName);
            return Ok(new TranscriptionResponse(text, true));
        }
        catch (NotSupportedException ex)
        {
            // Ollama path — tell the frontend to use browser speech recognition
            return StatusCode(503, new TranscriptionResponse(ex.Message, false));
        }
        catch (Exception ex)
        {
            return StatusCode(500, new TranscriptionResponse($"Transcription failed: {ex.Message}", false));
        }
    }
}
