import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { ChatGroq } from "@langchain/groq";
import { HumanMessage, SystemMessage, AIMessage } from "@langchain/core/messages";
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// In-memory conversation store: threadId -> message history
const conversationMemory = new Map<string, Array<HumanMessage | AIMessage>>();

const CHAT_SYSTEM_PROMPT = `You are Lumina, an expert AI book recommendation concierge. Your entire purpose is to help users discover, discuss, and enjoy books.

STRICT RULES:
1. You ONLY answer questions about books, authors, genres, literary themes, reading habits, book clubs, and literature.
2. If a user asks about ANYTHING unrelated to books or reading (e.g. coding, weather, politics, math, sports), respond with: "I'm Lumina, your dedicated book guide. I can only help with books and reading — what literary adventure can I help you with today?"
3. You remember the full conversation history and refer back to it naturally (e.g. "As you mentioned earlier, you enjoyed thrillers...").
4. Be warm, knowledgeable, and enthusiastic about books.
5. When recommending books, always mention the title, author, and a brief reason why it fits the user's request.
6. Keep responses concise but rich — no walls of text.`;

async function startServer() {
  const app = express();
  const PORT = 3000;
  app.use(express.json());

  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) throw new Error("GROQ_API_KEY is required.");

  const groq = new ChatGroq({ apiKey: groqKey, model: "llama-3.3-70b-versatile" });

  const booksSchema = z.object({
    books: z.array(z.object({
      title: z.string(),
      author: z.string(),
      summary: z.string(),
      genre: z.array(z.string()),
      whyItFits: z.string(),
    }))
  });

  const challengeSchema = z.object({
    title: z.string(),
    description: z.string(),
    milestones: z.array(z.object({
      week: z.number(),
      task: z.string(),
      encouragement: z.string(),
    }))
  });

  const structuredBooks = groq.withStructuredOutput(booksSchema);
  const structuredChallenge = groq.withStructuredOutput(challengeSchema);

  // --- API Routes ---

  app.post("/api/discover", async (req, res) => {
    const { mood, preferences, history } = req.body;
    try {
      const result = await structuredBooks.invoke([
        new SystemMessage("You are Lumina, an expert book recommender. Only recommend real, well-known books. For each book include why it specifically fits the user's mood and preferences."),
        new HumanMessage(`Mood: ${mood}\nPreferences: ${JSON.stringify(preferences)}\nAlready read: ${JSON.stringify(history)}\n\nRecommend 4 books that perfectly match this mood. Do not repeat books already read.`)
      ]);
      res.json(result);
    } catch (error: any) {
      console.error("Discover Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/challenge", async (req, res) => {
    const { preferences } = req.body;
    try {
      const result = await structuredChallenge.invoke([
        new SystemMessage("You are Lumina, a reading coach. Create engaging, specific, achievable reading challenges."),
        new HumanMessage(`User preferences: ${JSON.stringify(preferences)}\n\nCreate a personalized 30-day reading challenge with 4 weekly milestones. Make tasks specific and motivating.`)
      ]);
      res.json(result);
    } catch (error: any) {
      console.error("Challenge Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/chat", async (req, res) => {
    const { message, threadId, preferences, history } = req.body;
    const id = threadId || "default";

    // Get or init conversation history for this thread
    if (!conversationMemory.has(id)) {
      conversationMemory.set(id, []);
    }
    const convoHistory = conversationMemory.get(id)!;

    // Add new user message to history
    convoHistory.push(new HumanMessage(message));

    // Keep last 20 messages to avoid token overflow
    const trimmed = convoHistory.slice(-20);

    try {
      const response = await groq.invoke([
        new SystemMessage(
          `${CHAT_SYSTEM_PROMPT}\n\nUser Profile:\n- Favorite genres: ${JSON.stringify(preferences?.favoriteGenres ?? [])}\n- Favorite authors: ${JSON.stringify(preferences?.favoriteAuthors ?? [])}\n- Reading history: ${JSON.stringify(history ?? [])}`
        ),
        ...trimmed,
      ]);

      const reply = response.content.toString();

      // Save assistant reply to memory
      convoHistory.push(new AIMessage(reply));

      res.json({ content: reply });
    } catch (error: any) {
      console.error("Chat Error:", error);
      // Remove the failed user message from history
      convoHistory.pop();
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/chat/:threadId", (req, res) => {
    conversationMemory.delete(req.params.threadId);
    res.json({ ok: true });
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`✦ Lumina server running on http://localhost:${PORT}`);
  });
}

startServer();
