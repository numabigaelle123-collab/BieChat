import { requestBieChatReply } from "./chatApi";
import { createWordDocument } from "./wordGenerator";

export type GeneratedWordDocument = {
  name: string;
  data: string;
  preview: string;
};

const blobToDataUrl = (
  blob: Blob
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }

      reject(
        new Error(
          "The Word document could not be converted."
        )
      );
    };

    reader.onerror = () => {
      reject(
        reader.error ||
          new Error(
            "The Word document could not be read."
          )
      );
    };

    reader.readAsDataURL(blob);
  });
};

const createFileName = (request: string) => {
  const cleanedName = request
    .replace(
      /\b(create|generate|make|write|prepare|give me|word|document|docx|file)\b/gi,
      ""
    )
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 6)
    .join("-")
    .toLowerCase();

  return `${cleanedName || "biechat-document"}.docx`;
};

export async function requestWordDocument(
  userRequest: string
): Promise<GeneratedWordDocument> {
  const cleanRequest = userRequest.trim();

  if (!cleanRequest) {
    throw new Error(
      "Please describe the Word document you want."
    );
  }

  const documentPrompt = `
Create the complete written content requested below.

User request:
${cleanRequest}

Requirements:
- Return only the finished document text.
- Do not mention that you are an AI.
- Do not include Markdown symbols such as #, **, or backticks.
- Use a clear title on the first line.
- Use complete, polished paragraphs.
- Follow any requested word count, tone, language, and structure.
`;

  const generatedText =
    await requestBieChatReply(documentPrompt);

  const lines = generatedText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const title =
    lines[0] || "BieChat Document";

  const content =
    lines.slice(1).join("\n\n") ||
    generatedText;

  const documentBlob =
    await createWordDocument(title, content);

  const documentData =
    await blobToDataUrl(documentBlob);

  return {
    name: createFileName(cleanRequest),
    data: documentData,
    preview: generatedText,
  };
}