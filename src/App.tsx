import { useState, useEffect, useRef } from "react";
import { useChat } from "./hooks/useChat";
import { Sidebar } from "./components/Sidebar";
import { ChatMessage } from "./components/ChatMessage";
import { ChatInput } from "./components/ChatInput";
import { lazy, Suspense } from "react";

const DeleteModal = lazy(() =>
  import("./components/DeleteModal").then((module) => ({
    default: module.DeleteModal,
  })),
);

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 768);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [selectedModel, setSelectedModel] = useState("qwen/qwen3.8-27b");

  // New state for System Prompt
  const [systemPrompt, setSystemPrompt] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const {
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
  } = useChat();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  // Smart Auto-scroll: only scroll if the user is already at the bottom
  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
    setAutoScroll(isAtBottom);
  };

  useEffect(() => {
    if (autoScroll) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeConversation?.messages, isGenerating, autoScroll]);

  const handleExport = () => {
    if (!activeConversation) return;
    let markdown = `# ${activeConversation.title}\n\n`;
    activeConversation.messages.forEach((m) => {
      markdown += `**${m.role === "user" ? "User" : "AI"}:**\n${m.content}\n\n---\n\n`;
    });

    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeConversation.title.replace(/\s+/g, "_")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-[100dvh] overflow-hidden font-sans relative">
      <Sidebar
        isCurrentChatEmpty={activeConversation?.messages.length === 0}
        conversations={conversations}
        activeId={activeId}
        onSelect={(id) => {
          setActiveId(id);
          setIsSidebarOpen(false);
        }}
        onNewChat={() => {
          createNewChat();
          setIsSidebarOpen(false);
        }}
        onDeleteRequest={(id, title) => setDeleteTarget({ id, title })}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="flex-1 flex flex-col relative min-w-0 z-10 w-full">
        <header className="h-16 flex items-center justify-between px-4 shrink-0 transition-all border-b border-white/5">
          <div className="flex items-center gap-3">
            {/* Hamburger Menu (Only shows on mobile OR when sidebar is closed on desktop) */}
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 -ml-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 outline-none focus:ring-2 focus:ring-brand-500 transition-colors"
              aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 6h16M4 12h16M4 18h16"
                ></path>
              </svg>
            </button>

            {/* App Branding (Always visible) */}
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-brand-500 rounded-md flex items-center justify-center shadow-sm">
                <svg
                  className="w-4 h-4 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                  ></path>
                </svg>
              </div>
              <span className="text-lg font-bold text-white tracking-tight hidden sm:block">
                ChatRam
              </span>
            </div>

            {/* Current Chat Title Divider */}
            <div className="h-5 w-px bg-white/10 mx-1 hidden sm:block"></div>
            <span className="text-sm font-medium text-gray-400 truncate max-w-[150px] sm:max-w-[300px]">
              {activeConversation?.title || "AI Chat"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="px-3 py-1.5 text-xs font-medium text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
            >
              System Prompt
            </button>
            <button
              onClick={handleExport}
              className="px-3 py-1.5 text-xs font-medium text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
            >
              Export
            </button>
          </div>
        </header>

        <div
          ref={chatContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto pb-48 w-full"
        >
          {activeConversation?.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center px-4 text-center mt-10">
              <div className="w-16 h-16 bg-brand-500/20 rounded-2xl flex items-center justify-center mb-6 text-brand-500 shadow-[0_0_30px_rgba(16,163,127,0.3)]">
                <svg
                  className="w-8 h-8"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  ></path>
                </svg>
              </div>
              <h1 className="text-3xl font-semibold mb-3 tracking-tight">
                Welcome to <span className="text-brand-500">ChatRam</span>
              </h1>
              <p className="text-gray-300 max-w-md text-lg">
                Hi, I'm Iqram's AI assistant. Upload a PDF, snap a photo, or
                just say hello to get started.
              </p>
            </div>
          ) : (
            <div className="flex flex-col w-full pt-4 pb-10">
              {activeConversation?.messages.map((msg, index) => {
                const isLastMessage =
                  index === activeConversation.messages.length - 1;
                return (
                  <ChatMessage
                    key={msg.id}
                    message={msg}
                    isGenerating={isLastMessage && isGenerating}
                    onRegenerate={
                      msg.role === "assistant"
                        ? () => regenerateMessage(selectedModel, systemPrompt)
                        : undefined
                    }
                  />
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <ChatInput
          onSend={(text, images, fileText) =>
            sendMessage(text, selectedModel, images, fileText)
          }
          isGenerating={isGenerating}
          onStop={stopGeneration}
          selectedModel={selectedModel}
          setSelectedModel={setSelectedModel}
        />
      </main>
      <Suspense fallback={null}>
        <DeleteModal
          isOpen={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => {
            if (deleteTarget) {
              deleteConversation(deleteTarget.id);
              setDeleteTarget(null);
            }
          }}
          title={deleteTarget?.title || ""}
        />
      </Suspense>

      {/* Settings Modal for System Prompt */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass-panel rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-2">System Prompt</h2>
            <p className="text-sm text-gray-400 mb-4">
              Define how the AI should behave (e.g., "You are a Senior React
              Developer").
            </p>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="w-full h-32 bg-black/20 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-brand-500 resize-none mb-4"
              placeholder="You are a helpful assistant..."
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setIsSettingsOpen(false)}
                aria-label="Cancel"
                className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => setIsSettingsOpen(false)}
                aria-label="Save"
                className="px-4 py-2 text-sm font-medium bg-brand-500 hover:bg-brand-600 text-white rounded-xl"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
