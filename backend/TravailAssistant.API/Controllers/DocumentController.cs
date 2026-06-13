using Microsoft.AspNetCore.Mvc;
using TravailAssistant.API.DTOs;
using TravailAssistant.API.Services.Interfaces;

namespace TravailAssistant.API.Controllers;

[ApiController]
[Route("api/document")]
public class DocumentController : ControllerBase
{
    private readonly IDocumentService _documentService;

    public DocumentController(IDocumentService documentService) =>
        _documentService = documentService;

    /// <summary>POST /api/document/upload — multipart/form-data</summary>
    [HttpPost("upload")]
    [RequestSizeLimit(20 * 1024 * 1024)] // 20 MB
    public async Task<ActionResult<DocumentUploadResponse>> Upload(
        IFormFile file,
        [FromQuery] int userId = 1)
    {
        if (file is null || file.Length == 0)
            return BadRequest("No file received.");

        try
        {
            var result = await _documentService.UploadDocumentAsync(file, userId);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    /// <summary>GET /api/document/list?userId=1</summary>
    [HttpGet("list")]
    public async Task<ActionResult<List<DocumentListItem>>> List([FromQuery] int userId = 1)
    {
        var docs = await _documentService.GetDocumentsAsync(userId);
        return Ok(docs);
    }

    /// <summary>DELETE /api/document/{documentId}?userId=1</summary>
    [HttpDelete("{documentId:int}")]
    public async Task<IActionResult> Delete(int documentId, [FromQuery] int userId = 1)
    {
        await _documentService.DeleteDocumentAsync(documentId, userId);
        return NoContent();
    }
}
