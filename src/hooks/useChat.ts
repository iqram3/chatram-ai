import { useState, useCallback, useRef, useEffect } from "react";
import type { Conversation, Message } from "../types";
import { generateId } from "../lib/utils";

const STORAGE_KEY = "liquid-chat-history";

export function useChat() {
  // Initialize state from localStorage if it exists
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to load history", e);
    }
    return [
      { id: "default", title: "New Chat", messages: [], updatedAt: Date.now() },
    ];
  });

  const [activeId, setActiveId] = useState<string>(() => {
    return conversations[0]?.id || "default";
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Save to localStorage whenever conversations change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  }, [conversations]);

  const activeConversation =
    conversations.find((c) => c.id === activeId) || conversations[0];

  const updateConversation = (
    id: string,
    updater: (prev: Conversation) => Conversation,
  ) => {
    setConversations((prev) => prev.map((c) => (c.id === id ? updater(c) : c)));
  };

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
    }
  }, []);

  const fetchStream = async (apiMessages: any[], model: string) => {
    setIsGenerating(true);
    abortControllerRef.current = new AbortController();

    const timeoutId = setTimeout(() => {
      if (abortControllerRef.current)
        abortControllerRef.current.abort("timeout");
    }, 30000);

    const assistantMsgId = generateId();

    updateConversation(activeId, (prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        {
          id: assistantMsgId,
          role: "assistant",
          content: "",
          createdAt: Date.now(),
        },
      ],
    }));

    try {
      const response = await fetch(
        "https://chatram-backend.onrender.com/api/chat",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: apiMessages, model }),
          signal: abortControllerRef.current.signal,
        },
      );

      if (!response.ok)
        throw new Error(`Server responded with ${response.status}`);

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullText = "";
      let hasReceivedData = false;

      clearTimeout(timeoutId);

      while (true) {
        const { done, value } = await reader!.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);

            if (parsed.meta && parsed.meta.model) {
              updateConversation(activeId, (prev) => ({
                ...prev,
                messages: prev.messages.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, modelName: parsed.meta.model }
                    : m,
                ),
              }));
            }

            if (parsed.error) throw new Error(parsed.error);

            if (parsed.text) {
              hasReceivedData = true;
              fullText += parsed.text;
              updateConversation(activeId, (prev) => ({
                ...prev,
                messages: prev.messages.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: fullText } : m,
                ),
              }));
            }
          } catch (e) {}
        }
      }

      if (!hasReceivedData)
        throw new Error("Model returned an empty response.");
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === "AbortError") {
        // Handle abort
      } else {
        updateConversation(activeId, (prev) => ({
          ...prev,
          messages: prev.messages.map((m) =>
            m.id === assistantMsgId
              ? { ...m, content: `⚠️ **Error:** ${error.message}` }
              : m,
          ),
        }));
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  // Update the sendMessage signature:
  // Inside src/hooks/useChat.ts

  const sendMessage = async (
    content: string,
    model: string,
    images: string[] = [],
    fileText: string = "",
  ) => {
    // If there's no text, no images, AND no file text, do nothing
    if ((!content.trim() && images.length === 0 && !fileText) || isGenerating)
      return;

    // --- FIX: Provide a default prompt if the user only attached files ---
    let finalContent = content.trim();
    if (!finalContent) {
      if (images.length > 0 && fileText) {
        finalContent = "Please analyze the attached image and document.";
      } else if (images.length > 0) {
        finalContent = "Please analyze the attached image.";
      } else if (fileText) {
        finalContent = "Please summarize the attached document.";
      }
    }

    // Append the document text to the prompt
    if (fileText) {
      finalContent = `${finalContent}\n\n[Attached Document Context]:\n${fileText}`;
    }

    const userMsg: Message = {
      id: generateId(),
      role: "user",
      content: finalContent,
      imageUrl: images.length > 0 ? images[0] : undefined,
      createdAt: Date.now(),
    };

    let updatedHistory: Message[] = [];

    updateConversation(activeId, (prev) => {
      updatedHistory = [...prev.messages, userMsg];
      return {
        ...prev,
        messages: updatedHistory,
        // If the chat title was "New Chat" and they just uploaded a file, title it based on the file
        title:
          prev.messages.length === 0
            ? (content.slice(0, 30) || "File Analysis") + "..."
            : prev.title,
        updatedAt: Date.now(),
      };
    });

    const apiMessages = updatedHistory.map((m) => {
      if (m.imageUrl) {
        return {
          role: m.role,
          content: [
            { type: "text", text: m.content },
            { type: "image_url", image_url: { url: m.imageUrl } },
          ],
        };
      }
      return { role: m.role, content: m.content };
    });

    await fetchStream(apiMessages, model);
  };

  const regenerateMessage = async (model: string, systemPrompt?: string) => {
    if (isGenerating) return;

    const currentMessages = [...activeConversation.messages];
    const lastUserIndex = currentMessages
      .map((m) => m.role)
      .lastIndexOf("user");
    if (lastUserIndex === -1) return;

    // Delete the last AI message
    const truncatedMessages = currentMessages.slice(0, lastUserIndex + 1);
    updateConversation(activeId, (prev) => ({
      ...prev,
      messages: truncatedMessages,
    }));

    let apiMessages = truncatedMessages.map((m) => {
      if (m.imageUrl) {
        return {
          role: m.role,
          content: [
            { type: "text", text: m.content || "Analyze image." },
            { type: "image_url", image_url: { url: m.imageUrl } },
          ],
        };
      }
      return { role: m.role, content: m.content };
    });

    if (systemPrompt && systemPrompt.trim()) {
      apiMessages = [{ role: "system", content: systemPrompt }, ...apiMessages];
    }

    await fetchStream(apiMessages, model);
  };

  const createNewChat = () => {
    // 1. Check if the currently active conversation is already empty
    const currentActive = conversations.find((c) => c.id === activeId);

    if (currentActive && currentActive.messages.length === 0) {
      // If it's already an empty new chat, do nothing (just keep it active)
      return;
    }

    // 2. Otherwise, check if there is ALREADY an empty chat somewhere else in the history
    const existingEmptyChat = conversations.find(
      (c) => c.messages.length === 0,
    );

    if (existingEmptyChat) {
      // If an empty chat exists, just switch to it instead of creating a new one
      setActiveId(existingEmptyChat.id);
      return;
    }

    // 3. If no empty chats exist, create a brand new one
    const newId = generateId();
    setConversations((prev) => [
      { id: newId, title: "New Chat", messages: [], updatedAt: Date.now() },
      ...prev,
    ]);
    setActiveId(newId);
  };

  const deleteConversation = (id: string) => {
    setConversations((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      if (activeId === id) {
        if (filtered.length > 0) setActiveId(filtered[0].id);
        else {
          const newId = generateId();
          setActiveId(newId);
          return [
            {
              id: newId,
              title: "New Chat",
              messages: [],
              updatedAt: Date.now(),
            },
          ];
        }
      }
      return filtered;
    });
  };

  return {
    conversations,
    activeConversation,
    activeId,
    setActiveId,
    isGenerating,
    sendMessage,
    stopGeneration,
    regenerateMessage,
    createNewChat,
    deleteConversation,
  };
}
