import { NextResponse } from "next/server";

type ChatRole = "user" | "assistant";

type ChatMessage = {
  role: ChatRole;
  content: string;
};

type HuggingFaceResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: string | { message?: string };
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { messages?: ChatMessage[] };
    const messages = body.messages ?? [];

    if (!messages.length) {
      return NextResponse.json(
        { error: "At least one message is required." },
        { status: 400 },
      );
    }

    if (!process.env.HF_API_KEY) {
      return NextResponse.json(
        { error: "HF_API_KEY is missing. Add it in .env.local to enable chat." },
        { status: 500 },
      );
    }

    const model = process.env.HF_MODEL ?? "meta-llama/Llama-3.1-8B-Instruct";
    const completion = await fetch(
      `https://router.huggingface.co/v1/chat/completions`,
      {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.HF_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are Star AI, a friendly and clear assistant for everyday questions.",
          },
          ...messages,
        ],
        max_tokens: 512,
        temperature: 0.7,
      }),
    },
    );

    const raw = await completion.text();
    let data: HuggingFaceResponse = {};
    try {
      data = JSON.parse(raw) as HuggingFaceResponse;
    } catch {
      // Non-JSON fallback is handled below.
    }

    if (!completion.ok) {
      const detailedError =
        typeof data.error === "string"
          ? data.error
          : data.error?.message || raw || completion.statusText;
      return NextResponse.json(
        {
          error: `Hugging Face API error (${completion.status}): ${detailedError}`,
        },
        { status: completion.status },
      );
    }

    const message = data.choices?.[0]?.message?.content?.trim();
    if (!message) {
      return NextResponse.json(
        { error: "The model returned an empty response." },
        { status: 502 },
      );
    }

    return NextResponse.json({ message });
  } catch {
    return NextResponse.json(
      { error: "Cannot reach Hugging Face API. Please try again shortly." },
      { status: 503 },
    );
  }
}
