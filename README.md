# Travail — AI Travel Assistant (Powered by Groq)

A ChatGPT-style travel assistant using **Groq** — a free cloud AI that is
10× faster than OpenAI, requires **no credit card**, and takes 2 minutes to set up.

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS + React Router |
| Backend | ASP.NET Core 8 Web API |
| Database | SQL Server + Entity Framework Core 8 |
| AI Chat | Groq `llama-3.3-70b-versatile` (free) |
| Voice | Groq `whisper-large-v3` (free) |

---

## Setup — 4 Steps

### Step 1 — Get a free Groq API key

1. Go to **https://console.groq.com**
2. Click **Sign Up** — use Google or email (no credit card asked)
3. Go to **API Keys** → click **Create API Key**
4. Copy the key — it starts with `gsk_...`

### Step 2 — Add the key to the project

Open [backend/TravailAssistant.API/appsettings.json](backend/TravailAssistant.API/appsettings.json)
and replace the placeholder:

```json
"Groq": {
  "ApiKey": "gsk_YOUR_KEY_HERE",
  "ChatModel": "llama-3.3-70b-versatile",
  "AudioModel": "whisper-large-v3"
}
```

### Step 3 — Start the backend

```bash
cd backend/TravailAssistant.API
dotnet run
```

The API starts on **http://localhost:5000**.
The database is created and migrated automatically on first run.

> Requires: [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
> and [SQL Server](https://www.microsoft.com/en-us/sql-server/sql-server-downloads) (LocalDB, Express, or full).

### Step 4 — Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** — done!

---

## Features

| Feature | Details |
|---|---|
| Streaming chat | Responses appear token-by-token (Server-Sent Events) |
| Document Q&A | Upload PDF / DOCX / TXT → answers come from your files (RAG) |
| Voice input | Click mic → speak → transcribed by Groq Whisper |
| Chat history | All conversations saved in SQL Server |

---

## Groq Free Tier Limits

| Resource | Free limit |
|---|---|
| Chat requests | 30 requests / minute · 14,400 / day |
| Audio transcription | 2 hours / day |
| Cost | $0 — completely free |

---

## Configuration

`backend/TravailAssistant.API/appsettings.json`:

```json
{
  "Groq": {
    "ApiKey": "gsk_...",
    "ChatModel": "llama-3.3-70b-versatile",
    "AudioModel": "whisper-large-v3"
  },
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=TravailAssistantDb;Trusted_Connection=True;TrustServerCertificate=True;"
  }
}
```

### Alternative Groq models

| Model | Speed | Quality |
|---|---|---|
| `llama-3.3-70b-versatile` | Fast | Best (default) |
| `llama-3.1-8b-instant` | Fastest | Good |
| `mixtral-8x7b-32768` | Fast | Good, longer context |

Change `ChatModel` in `appsettings.json` to switch.

---

## Project Structure

```
Travill Assistant/
├── backend/TravailAssistant.API/
│   ├── Controllers/
│   │   ├── ChatController.cs        POST /api/chat/ask  POST /api/chat/stream
│   │   ├── DocumentController.cs    POST /api/document/upload  GET /list  DELETE
│   │   └── VoiceController.cs       POST /api/voice/transcribe (Groq Whisper)
│   ├── Services/
│   │   ├── Interfaces/
│   │   │   ├── ILlmService.cs
│   │   │   ├── IChatService.cs
│   │   │   └── IDocumentService.cs
│   │   ├── OpenAIService.cs         ← contains GroqService
│   │   ├── ChatService.cs           Conversation management + RAG routing
│   │   └── DocumentService.cs       PDF/DOCX/TXT extract + keyword chunk search
│   ├── Models/                      User  Chat  Message  Document  DocumentChunk
│   ├── DTOs/                        ChatDtos  DocumentDtos  VoiceDtos
│   ├── Data/ApplicationDbContext.cs
│   ├── Helpers/DocumentTextExtractor.cs
│   ├── Migrations/
│   ├── appsettings.json
│   └── Program.cs
└── frontend/src/
    ├── components/
    │   ├── Sidebar.jsx              Chat history list + new-chat button
    │   ├── ChatWindow.jsx           Message list + suggestion prompts
    │   ├── MessageBubble.jsx        Markdown-rendered chat bubbles
    │   ├── MessageInput.jsx         Textarea + send / stop / voice / file
    │   ├── FileUpload.jsx           Drag-drop upload panel + document list
    │   ├── VoiceRecorder.jsx        Groq Whisper → browser speech fallback
    │   └── TypingIndicator.jsx      Animated dots
    ├── context/ChatContext.jsx      Global state (messages, history, docs)
    ├── services/api.js              Axios + SSE stream helpers
    └── pages/
        ├── HomePage.jsx
        └── ChatPage.jsx
```

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/chat/ask` | Single-shot chat response |
| POST | `/api/chat/stream` | Streaming SSE response |
| GET | `/api/chat/history` | All chats for user |
| DELETE | `/api/chat/{id}` | Delete a chat |
| POST | `/api/document/upload` | Upload PDF/DOCX/TXT |
| GET | `/api/document/list` | List uploaded documents |
| DELETE | `/api/document/{id}` | Delete a document |
| POST | `/api/voice/transcribe` | Transcribe audio via Groq Whisper |

---

## Troubleshooting

**"Groq:ApiKey is missing"**
→ Add your key to `appsettings.json` (Step 2 above).

**"Invalid API key"**
→ Double-check the key starts with `gsk_` and was copied in full.

**Database error on startup**
→ Make sure SQL Server is running. For LocalDB: open SQL Server Object Explorer in VS and start the `(localdb)\MSSQLLocalDB` instance.

**Voice button not working**
→ Use Chrome or Edge — Firefox doesn't support the MediaRecorder/Speech API fully.
