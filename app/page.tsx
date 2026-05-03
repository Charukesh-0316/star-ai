"use client";

import { FormEvent, useState } from "react";

type ChatRole = "user" | "assistant";

type ChatMessage = {
  role: ChatRole;
  content: string;
};

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Hi, I'm Star AI. Ask me anything.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = input.trim();
    if (!text || isSending) return;

    const nextMessages = [...messages, { role: "user" as const, content: text }];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({ messages: nextMessages }),
      });

      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok || !data.message) {
        throw new Error(data.error || "Unable to get response.");
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", content: data.message as string },
      ]);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Something went wrong.";
      setMessages((current) => [
        ...current,
        { role: "assistant", content: `Sorry, I hit an error: ${message}` },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col p-4 md:p-8">
      <header className="mb-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-zinc-100 shadow">
        <h1 className="text-2xl font-bold">Star AI Chat</h1>
        <p className="text-sm text-zinc-300">Your personal AI assistant</p>
      </header>

      <section className="flex-1 space-y-3 overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
              message.role === "user"
                ? "ml-auto bg-zinc-900 text-zinc-100"
                : "bg-zinc-100 text-zinc-900"
            }`}
          >
            {message.content}
          </div>
        ))}
        {isSending && (
          <div className="max-w-[85%] rounded-2xl bg-zinc-100 px-4 py-3 text-sm text-zinc-600">
            Star AI is typing...
          </div>
        )}
      </section>

      <form onSubmit={onSubmit} className="mt-4 flex gap-2">
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Type your message..."
          className="flex-1 rounded-xl border border-zinc-300 px-4 py-3 outline-none ring-zinc-400 focus:ring-2"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </main>
  );
}
