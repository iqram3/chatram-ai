import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import type { Message } from "../types";
import { cn } from "../lib/utils";

interface ChatMessageProps {
  message: Message;
  isGenerating?: boolean;
  onRegenerate?: () => void;
}

export function ChatMessage({
  message,
  isGenerating,
  onRegenerate,
}: ChatMessageProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const isTyping = !isUser && message.content === "" && isGenerating;
  const hasImage = !!message.imageUrl;

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div
      className={cn(
        "flex w-full gap-4 p-4 md:p-6 max-w-4xl mx-auto group",
        isUser ? "flex-row-reverse" : "flex-row",
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg mt-1",
          isUser
            ? "bg-brand-500 text-white font-semibold text-sm"
            : "bg-dark-panel border border-white/10 text-white",
        )}
      >
        {isUser ? "U" : "AI"}
      </div>

      {/* Message Container */}
      <div
        className={cn(
          "flex flex-col flex-1 min-w-0",
          isUser ? "items-end" : "items-start",
        )}
      >
        {/* Bubble */}
        <div
          className={cn(
            "backdrop-blur-md transition-colors max-w-full overflow-hidden",
            hasImage
              ? "p-1 bg-white/5 border border-white/10 rounded-2xl"
              : "px-5 py-3.5",
            !hasImage &&
              (isUser
                ? "bg-brand-500 text-white rounded-2xl rounded-tr-sm"
                : "bg-white/5 border border-white/10 text-gray-100 rounded-2xl rounded-tl-sm shadow-xl"),
          )}
        >
          {hasImage && (
            <img
              src={message.imageUrl}
              alt="User attachment"
              className="max-w-[250px] md:max-w-[300px] max-h-[300px] object-contain rounded-xl mb-1"
            />
          )}

          <div className={cn(hasImage && "px-4 py-2")}>
            {isUser ? (
              message.content && (
                <p className="whitespace-pre-wrap text-[15px]">
                  {message.content}
                </p>
              )
            ) : isTyping ? (
              <div className="flex items-center gap-1 h-6 px-2">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span>
              </div>
            ) : (
              <div className="prose-chat w-full">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ node, inline, className, children, ...props }: any) {
                      const match = /language-(\w+)/.exec(className || "");
                      const codeString = String(children).replace(/\n$/, "");

                      if (!inline && match) {
                        return (
                          <div className="relative group/code my-4 rounded-lg overflow-hidden border border-white/10 bg-[#1e1e1e]">
                            <div className="flex items-center justify-between px-4 py-2 bg-[#2d2d2d] text-xs text-gray-300">
                              <span>{match[1]}</span>
                              <button
                                aria-label="Copy code"
                                onClick={() => handleCopyCode(codeString)}
                                className="hover:text-white transition-colors"
                              >
                                {copiedCode ? "Copied!" : "Copy code"}
                              </button>
                            </div>
                            <SyntaxHighlighter
                              style={vscDarkPlus}
                              language={match[1]}
                              PreTag="div"
                              customStyle={{
                                margin: 0,
                                padding: "1rem",
                                background: "transparent",
                              }}
                              {...props}
                            >
                              {codeString}
                            </SyntaxHighlighter>
                          </div>
                        );
                      }
                      return (
                        <code className={className} {...props}>
                          {children}
                        </code>
                      );
                    },
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              </div>
            )}
          </div>
        </div>

        {/* Model Badge - Increased contrast from text-gray-500 to text-gray-400 */}
        {!isUser && message.modelName && (
          <div className="mt-1.5 flex items-center gap-1.5 px-1">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500/80"></span>
            <span className="text-[10px] text-gray-400 font-mono tracking-tight">
              {message.modelName}
            </span>
          </div>
        )}

        {/* Actions - Visible always on mobile, hover on desktop */}
        {!isTyping && message.content && (
          <div
            className={cn(
              "flex items-center gap-2 mt-2 transition-opacity duration-200",
              "opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100",
              isUser ? "justify-end" : "justify-start",
            )}
          >
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-all"
            >
              {copied ? "Copied!" : "Copy"}
            </button>

            {!isUser && onRegenerate && (
              <button
                aria-label="Regenerate Response"
                onClick={onRegenerate}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-all"
              >
                Regenerate
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
