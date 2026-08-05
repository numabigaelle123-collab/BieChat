import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import OpenAI from "openai";

dotenv.config();

const app = express();

app.use(cors());

// Uploaded images and PDFs can be large.
app.use(express.json({ limit: "50mb" }));

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/*
  NORMAL CHAT
  Supports:
  - Text
  - Image understanding
  - PDF understanding
*/
app.post("/chat", async (req, res) => {
  try {
    const { message, image, pdf } = req.body;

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

Keep your introduction natural and short. Then respond to the request.

Do not say that Abigaelle created the underlying AI model.
`
      : `
You are BieChat, a friendly, intelligent, and helpful AI assistant.

Answer naturally and directly.

Do not introduce yourself.
Do not begin with "I am BieChat."
Do not repeat your name unless the user asks who you are.

Be concise unless the user requests more detail.

When analyzing an image, describe only what you can reasonably observe.

When analyzing a PDF, answer from the document. If the requested information is not present, say so instead of guessing.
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
    console.error("❌ BieChat chat error:", error);

    return res.status(500).json({
      reply:
        "Something went wrong while processing your request.",
    });
  }
});

/*
  IMAGE GENERATION
  Example prompt:
  "Create a realistic blue sports car at night."
*/
app.post("/generate-image", async (req, res) => {
  try {
    const prompt =
      typeof req.body?.prompt === "string"
        ? req.body.prompt.trim()
        : "";

    if (!prompt) {
      return res.status(400).json({
        error:
          "Please describe the image you want BieChat to create.",
      });
    }

    console.log("🎨 Image generation request:", prompt);

    const result = await client.images.generate({
      model: "gpt-image-2",
      prompt,
      size: "1024x1024",
      quality: "medium",
      n: 1,
    });

    const imageBase64 =
      result.data?.[0]?.b64_json;

    if (!imageBase64) {
      throw new Error(
        "OpenAI did not return image data."
      );
    }

    return res.json({
      type: "image",
      image: `data:image/png;base64,${imageBase64}`,
      prompt,
    });
  } catch (error) {
    console.error(
      "❌ BieChat image generation error:",
      error
    );

    return res.status(500).json({
      error:
        "BieChat could not generate the image. Please try again.",
    });
  }
});

app.listen(3001, () => {
  console.log(
    "✅ BieChat server running on http://localhost:3001"
  );
});