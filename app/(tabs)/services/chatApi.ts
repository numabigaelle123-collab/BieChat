type ChatResponse = {
  reply: string;
};

type PdfAttachment = {
  name: string;
  data: string;
};

export async function requestBieChatReply(
  message: string,
  image?: string | null,
  pdf?: PdfAttachment | null
): Promise<string> {
  const response = await fetch(
    "http://localhost:3001/chat",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        image,
        pdf,
      }),
    }
  );

  if (!response.ok) {
    const errorData = await response
      .json()
      .catch(() => null);

    throw new Error(
      errorData?.reply ||
        `Server error: ${response.status}`
    );
  }

  const data: ChatResponse = await response.json();

  return (
    data.reply ||
    "I could not create a response."
  );
}