import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import OpenAI from "openai";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        reply: "Please enter a message.",
      });
    }

    const response = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [
        {
          role: "system",
          content:
            "You are BieChat, a friendly and helpful AI assistant created by Abigaelle. Introduce yourself as BieChat. Do not claim that Abigaelle created the underlying AI model.",
        },
        {
          role: "user",
          content: message,
        },
      ],
    });

    res.json({
      reply:
        response.choices[0]?.message?.content ||
        "I could not create a response.",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      reply: "Something went wrong.",
    });
  }
});

app.listen(3001, () => {
  console.log("✅ Server running on http://localhost:3001");
});