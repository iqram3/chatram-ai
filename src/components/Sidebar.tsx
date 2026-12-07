import { cn } from "../lib/utils";
import type { Conversation } from "../types";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDeleteRequest: (id: string, title: string) => void;
  isOpen: boolean;
  onClose: () => void;
  isCurrentChatEmpty?: boolean;
}

export function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onDeleteRequest,
  isOpen,
  onClose,
  isCurrentChatEmpty,
}: SidebarProps) {
  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={cn(
          "fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-opacity",
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none",
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={cn(
          "fixed md:absolute inset-y-0 left-0 z-50 w-[280px] glass-panel border-r border-white/5 flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Sidebar"
      >
        {/* Branding & Close Button */}
        <div className="p-4 flex items-center justify-between border-b border-white/5 mb-2">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center shadow-lg">
              <svg
                className="w-5 h-5 text-white"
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
            <span className="text-lg font-bold text-white tracking-tight">
              ChatRam
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors focus:ring-2 focus:ring-brand-500 outline-none"
            aria-label="Close sidebar"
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
                d="M6 18L18 6M6 6l12 12"
              ></path>
            </svg>
          </button>
        </div>

        <div className="px-3">
          <button
            onClick={onNewChat}
            aria-label="New Chat"
            disabled={isCurrentChatEmpty}
            className="flex items-center gap-2 w-full p-3 text-sm font-medium bg-white/5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed border border-white/5 rounded-xl transition-all active:scale-[0.98]"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 4v16m8-8H4"
              ></path>
            </svg>
            New Chat
          </button>
        </div>

        <div className="px-5 py-2 text-[11px] font-semibold text-gray-400 uppercase tracking-widest mt-2">
          Recent
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-1 pb-4">
          {conversations.map((c) => (
            <div
              key={c.id}
              className={cn(
                "group relative flex items-center rounded-xl transition-colors pr-10", // Added pr-10 to make room for the icon
                activeId === c.id ? "bg-white/10" : "hover:bg-white/5",
              )}
            >
              <button
                aria-label={`Select chat: ${c.title}`}
                onClick={() => onSelect(c.id)}
                className={cn(
                  "flex-1 text-left px-3 py-2.5 text-sm truncate outline-none focus:ring-2 focus:ring-brand-500 rounded-xl",
                  activeId === c.id
                    ? "text-white font-medium"
                    : "text-gray-400 group-hover:text-gray-200",
                )}
              >
                {c.title}
              </button>

              {/* Delete Button - Now always visible */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteRequest(c.id, c.title);
                }}
                className="absolute right-2 p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/20 rounded-md transition-all outline-none focus:ring-2 focus:ring-red-500"
                aria-label={`Delete chat: ${c.title}`}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  ></path>
                </svg>
              </button>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
