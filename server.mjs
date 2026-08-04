import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import OpenAI from "openai";

dotenv.config();

const app = express();

app.use(cors());

// Images and PDFs sent as Base64 can be large.
app.use(express.json({ limit: "50mb" }));

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post("/chat", async (req, res) => {
  try {
    const { message, image, pdf } = req.body;
    console.log("PDF received:", pdf);

    const cleanMessage =
      typeof message === "string"
        ? message.trim()
        : "";

    const hasMessage = cleanMessage.length > 0;

    const hasImage =
      typeof image === "string" &&
      image.startsWith("data:image/");

    const hasPdf =
      pdf &&
      typeof pdf.name === "string" &&
      pdf.name.trim().length > 0 &&
      typeof pdf.data === "string" &&
      pdf.data.startsWith(
        "data:application/pdf;base64,"
      );

    if (!hasMessage && !hasImage && !hasPdf) {
      return res.status(400).json({
        reply:
          "Please enter a message or select an image or PDF.",
      });
    }

    console.log("✅ Chat request received", {
      message: cleanMessage,
      hasImage,
      hasPdf,
      imageLength: hasImage ? image.length : 0,
      pdfName: hasPdf ? pdf.name : null,
      pdfLength: hasPdf ? pdf.data.length : 0,
    });

    const greetingPattern =
      /^(hi|hello|hey|good morning|good afternoon|good evening|bonjour|salut)\b/i;

    const identityPattern =
      /\b(who are you|what are you|what is your name|tell me about yourself)\b/i;

    const shouldIntroduce =
      greetingPattern.test(cleanMessage) ||
      identityPattern.test(cleanMessage);

    const instructions = shouldIntroduce
      ? `
You are BieChat, a friendly, intelligent, and helpful AI assistant.

The user greeted you or asked who you are, so you may briefly introduce yourself as BieChat.

Keep your introduction natural and short. Then respond to the user's request.

Do not say that Abigaelle created the underlying AI model.
`
      : `
You are BieChat, a friendly, intelligent, and helpful AI assistant.

Answer the user's question naturally and directly.

Do not introduce yourself.
Do not begin with "I am BieChat."
Do not repeat your name unless the user specifically asks who you are.

Be concise unless the user requests more detail.

When analyzing an image, describe only what you can reasonably observe and clearly state uncertainty when necessary.

When analyzing a PDF, base your answer on the document. If the requested information is not present in the PDF, say that clearly instead of guessing.
`;

    const defaultPrompt = hasPdf
      ? "Please summarize and explain this PDF."
      : hasImage
      ? "Please describe and explain this image."
      : cleanMessage;

    const userContent = [];

    if (hasPdf) {
      userContent.push({
        type: "input_file",
        filename: pdf.name,
        file_data: pdf.data,
        detail: "auto",
      });
    }

    if (hasImage) {
      userContent.push({
        type: "input_image",
        image_url: image,
      });
    }

    userContent.push({
      type: "input_text",
      text: hasMessage
        ? cleanMessage
        : defaultPrompt,
    });

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      instructions,
      input: [
        {
          role: "user",
          content: userContent,
        },
      ],
    });

    const reply =
      response.output_text?.trim() ||
      "I could not create a response.";

    return res.json({ reply });
  } catch (error) {
    console.error("❌ BieChat server error:", error);

    return res.status(500).json({
      reply:
        "Something went wrong while processing your request.",
    });
  }
});

app.listen(3001, () => {
  console.log(
    "✅ BieChat server running on http://localhost:3001"
  );
});