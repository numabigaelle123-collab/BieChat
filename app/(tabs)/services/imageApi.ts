type GenerateImageResponse = {
  type: "image";
  image: string;
  prompt: string;
};

type GenerateImageError = {
  error?: string;
};

export async function requestGeneratedImage(
  prompt: string
): Promise<string> {
  const cleanPrompt = prompt.trim();

  if (!cleanPrompt) {
    throw new Error(
      "Please describe the image you want to create."
    );
  }

  const response = await fetch(
    "http://localhost:3001/generate-image",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: cleanPrompt,
      }),
    }
  );

  const data:
    | GenerateImageResponse
    | GenerateImageError = await response.json();

  if (!response.ok) {
    throw new Error(
      "error" in data && data.error
        ? data.error
        : `Server error: ${response.status}`
    );
  }

  if (
    !("image" in data) ||
    typeof data.image !== "string"
  ) {
    throw new Error(
      "BieChat did not receive the generated image."
    );
  }

  return data.image;
}