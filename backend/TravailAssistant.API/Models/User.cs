namespace TravailAssistant.API.Models;

public class User
{
    public int Id { get; set; }
    public string Name { get; set; } = "Guest";
    public string Email { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Chat> Chats { get; set; } = new List<Chat>();
    public ICollection<Document> Documents { get; set; } = new List<Document>();
}
