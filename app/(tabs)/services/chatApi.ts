type ChatResponse = {
  reply: string;
};

export async function requestBieChatReply(
  message: string,
  image?: string | null
): Promise<string> {
  const response = await fetch("http://localhost:3001/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      image,
    }),
  });

  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`);
  }

  const data: ChatResponse = await response.json();

  return data.reply || "I could not create a response.";
}