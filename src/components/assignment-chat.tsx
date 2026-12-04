"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Bot, LoaderCircle, Maximize2, MessageCircleQuestion, Send, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

type ChatMessage = {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: Date | string;
};

export function AssignmentChat({
  assignmentId,
  initialMessages,
}: {
  assignmentId: string;
  initialMessages: ChatMessage[];
}) {
  const t = useTranslations("chat");
  const [messages, setMessages] = useState(initialMessages);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendQuestion(text = question) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/assignments/${assignmentId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const result = (await response.json()) as { error?: string; messages?: ChatMessage[] };
      if (!response.ok) throw new Error(result.error || t("failed"));
      setMessages((current) => [...current, ...(result.messages || [])]);
      setQuestion("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("failed"));
    } finally {
      setBusy(false);
    }
  }

  const renderMessages = (className: string) => (
    <div className={`space-y-3 overflow-y-auto p-4 sm:p-5 ${className}`}>
      {messages.length === 0 ? (
        <div className="py-2">
          <p className="mb-3 text-xs text-muted-foreground">{t("tryAsking")}</p>
          <div className="flex flex-wrap gap-2">
            {[t("promptEvidence"), t("promptEvaluation"), t("promptConclusion")].map((prompt) => (
              <button key={prompt} onClick={() => sendQuestion(prompt)} disabled={busy} className="rounded-full border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary disabled:opacity-50">{prompt}</button>
            ))}
          </div>
        </div>
      ) : (
        messages.map((message) => (
          <div key={message.id} className={`flex gap-2.5 ${message.role === "USER" ? "justify-end" : ""}`}>
            {message.role === "ASSISTANT" && <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Bot className="size-3.5" /></span>}
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-3.5 py-2.5 text-sm leading-6 ${message.role === "USER" ? "bg-primary text-primary-foreground" : "bg-muted/70"}`}>{message.content}</div>
            {message.role === "USER" && <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"><UserRound className="size-3.5" /></span>}
          </div>
        ))
      )}
      {busy && <div className="flex items-center gap-2 text-xs text-muted-foreground"><LoaderCircle className="size-3.5 animate-spin" /> {t("thinking")}</div>}
    </div>
  );

  const renderComposer = () => (
    <form
      className="border-t bg-muted/20 p-3 sm:p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void sendQuestion();
      }}
    >
      <div className="flex items-end gap-2">
        <Textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void sendQuestion();
            }
          }}
          placeholder={t("placeholder")}
          maxLength={2000}
          rows={2}
          className="min-h-11 resize-none bg-background"
          aria-label={t("yourQuestion")}
        />
        <Button type="submit" size="icon" aria-label={t("send")} disabled={busy || question.trim().length < 2} className="size-10">
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
        </Button>
      </div>
      <p className="mt-2 text-[10px] text-muted-foreground">{t("advisory")}</p>
    </form>
  );

  return (
    <section className="overflow-hidden border-y">
      <div className="flex items-start gap-3 border-b p-5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><MessageCircleQuestion className="size-4" /></span>
        <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">{t("title")}</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{t("subtitle")}</p>
          </div>
          <Dialog>
            <DialogTrigger render={<Button variant="outline" size="sm" aria-label={t("expand")} />}>
              <Maximize2 className="size-3.5" />
              <span className="hidden sm:inline">{t("expand")}</span>
            </DialogTrigger>
            <DialogContent className="flex h-[85vh] max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-5xl flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
              <DialogHeader className="shrink-0 border-b px-5 py-4 pe-12">
                <DialogTitle>{t("title")}</DialogTitle>
                <DialogDescription>{t("subtitle")}</DialogDescription>
              </DialogHeader>
              {renderMessages("min-h-0 flex-1")}
              {renderComposer()}
            </DialogContent>
          </Dialog>
        </div>
      </div>
      {renderMessages("max-h-[390px]")}
      {renderComposer()}
    </section>
  );
}
