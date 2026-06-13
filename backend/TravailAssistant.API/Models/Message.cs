namespace TravailAssistant.API.Models;

public enum MessageRole
{
    User,
    Assistant,
    System
}

public class Message
{
    public int Id { get; set; }
    public string Content { get; set; } = string.Empty;
    public MessageRole Role { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public bool IsFromDocument { get; set; } = false;

    public int ChatId { get; set; }
    public Chat Chat { get; set; } = null!;
}
