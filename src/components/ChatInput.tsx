import { useState, useRef, useEffect } from "react";
import { useVoiceInput } from "../hooks/useVoiceInput";

interface ChatInputProps {
  onSend: (text: string, images: string[], fileText: string) => void;
  isGenerating: boolean;
  onStop: () => void;
  selectedModel: string;
  setSelectedModel: (model: string) => void;
}

export function ChatInput({
  onSend,
  isGenerating,
  onStop,
  selectedModel,
  setSelectedModel,
}: ChatInputProps) {
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<
    { type: "image" | "file"; name: string; data: string }[]
  >([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  // Custom Dropdown State
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [models, setModels] = useState<{ id: string; name: string }[]>([
    { id: "qwen/qwen3.8-27b", name: "Qwen 3.8 27B (Vision)" },
  ]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Initialize Voice Input
  const {
    isListening,
    isSupported,
    error: voiceError,
    toggleListening,
  } = useVoiceInput((transcript) => {
    setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  // Fetch available models on mount
  useEffect(() => {
    let isMounted = true;
    fetch("http://localhost:3000/api/models") // Replace with your Render URL in production
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && Array.isArray(data)) setModels(data);
      })
      .catch((err) => console.error("Failed to load models:", err));

    return () => {
      isMounted = false;
    };
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsModelDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // --- Camera Logic ---
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 100);
    } catch (err) {
      alert("Could not access camera. Please check your browser permissions.");
    }
  };

  const closeCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext("2d");
      if (context) {
        canvasRef.current.width = 512;
        canvasRef.current.height = 384;
        context.drawImage(videoRef.current, 0, 0, 512, 384);
        const base64 = canvasRef.current.toDataURL("image/jpeg", 0.6);
        setAttachments((prev) => [
          ...prev,
          { type: "image", name: "Camera Capture.jpg", data: base64 },
        ]);
        closeCamera();
      }
    }
  };

  // --- File Upload Logic ---
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setIsProcessing(true);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setAttachments((prev) => [
            ...prev,
            { type: "image", name: file.name, data: reader.result as string },
          ]);
        };
        reader.readAsDataURL(file);
      } else if (
        file.type === "application/pdf" ||
        file.type === "text/plain" ||
        file.name.endsWith(".docx") ||
        file.name.endsWith(".csv")
      ) {
        const formData = new FormData();
        formData.append("file", file);

        try {
          // Replace with your Render URL in production
          const response = await fetch("http://localhost:3000/api/parse-file", {
            method: "POST",
            body: formData,
          });

          if (!response.ok) throw new Error("Failed to parse file");

          const data = await response.json();
          setAttachments((prev) => [
            ...prev,
            { type: "file", name: data.filename, data: data.text },
          ]);
        } catch (error) {
          alert(
            `Could not process ${file.name}. Make sure the backend is running.`,
          );
        }
      } else {
        alert(`Unsupported file type: ${file.name}`);
      }
    }
    setIsProcessing(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (
      (text.trim() || attachments.length > 0) &&
      !isGenerating &&
      !isProcessing
    ) {
      const images = attachments
        .filter((a) => a.type === "image")
        .map((a) => a.data);
      const fileText = attachments
        .filter((a) => a.type === "file")
        .map((a) => `--- FILE: ${a.name} ---\n${a.data}`)
        .join("\n\n");

      onSend(text, images, fileText);

      setText("");
      setAttachments([]);
    }
  };

  return (
    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/90 to-transparent pt-12 pb-6 px-4">
      {/* Camera Modal */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4 backdrop-blur-md">
          <div className="relative w-full max-w-2xl">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="rounded-2xl w-full border border-white/20 shadow-2xl"
            />
            <canvas ref={canvasRef} className="hidden" />
          </div>
          <div className="flex gap-4 mt-6">
            <button
              onClick={closeCamera}
              className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all"
            >
              Cancel
            </button>
            <button
              onClick={capturePhoto}
              className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl transition-all"
            >
              Take Photo
            </button>
          </div>
        </div>
      )}

      <div className="max-w-3xl mx-auto flex flex-col w-full">
        {/* Attachment Previews */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3 ml-2">
            {attachments.map((att, i) => (
              <div key={i} className="relative group">
                {att.type === "image" ? (
                  <img
                    src={att.data}
                    alt={att.name}
                    className="h-16 w-16 object-cover rounded-lg border border-white/20 shadow-lg"
                  />
                ) : (
                  <div className="h-16 px-3 flex items-center justify-center bg-white/10 border border-white/20 rounded-lg text-xs text-white">
                    📄 {att.name.slice(0, 10)}...
                  </div>
                )}
                <button
                  onClick={() =>
                    setAttachments((prev) => prev.filter((_, idx) => idx !== i))
                  }
                  className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                  aria-label={`Remove ${att.name}`}
                >
                  <svg
                    className="w-3 h-3"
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
            ))}
          </div>
        )}

        {/* Model Selector - Custom Accessible Dropdown */}
        <div
          className="flex justify-start mb-2 px-1 relative"
          ref={dropdownRef}
        >
          <button
            type="button"
            onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
            aria-haspopup="listbox"
            aria-expanded={isModelDropdownOpen}
            aria-label="Select AI Model"
            className="glass-panel text-gray-300 text-xs rounded-lg px-3 py-1.5 flex items-center gap-2 outline-none focus:ring-2 focus:ring-brand-500 transition-colors cursor-pointer"
          >
            {models.find((m) => m.id === selectedModel)?.name || "Select Model"}
            <svg
              className={`w-3 h-3 transition-transform ${isModelDropdownOpen ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 9l-7 7-7-7"
              ></path>
            </svg>
          </button>

          {/* Dropdown Menu */}
          {isModelDropdownOpen && (
            <div
              role="listbox"
              className="absolute bottom-full left-0 mb-2 w-48 max-h-60 overflow-y-auto glass-panel border border-white/10 rounded-xl shadow-2xl z-50 flex flex-col py-1"
            >
              {models.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="option"
                  aria-selected={selectedModel === m.id}
                  onClick={() => {
                    setSelectedModel(m.id);
                    setIsModelDropdownOpen(false);
                  }}
                  className={`text-left px-3 py-2 text-xs transition-colors hover:bg-white/10 outline-none focus:bg-white/10 ${
                    selectedModel === m.id
                      ? "text-brand-500 font-medium bg-white/5"
                      : "text-gray-300"
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="w-full relative flex items-end gap-2 glass-panel rounded-[24px] p-2.5 focus-within:ring-1 focus-within:ring-brand-500/50 transition-all shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
        >
          <input
            type="file"
            multiple
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
            accept="image/*,.pdf,.txt,.csv,.docx"
            aria-hidden="true"
          />

          {/* Attach File Button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing || isListening}
            className="p-2.5 mb-0.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0 disabled:opacity-50 outline-none focus:ring-2 focus:ring-brand-500"
            title="Attach File"
            aria-label="Attach File"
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
                d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
              ></path>
            </svg>
          </button>

          {/* Camera Button */}
          <button
            type="button"
            onClick={startCamera}
            disabled={isListening}
            className="p-2.5 mb-0.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0 disabled:opacity-50 outline-none focus:ring-2 focus:ring-brand-500"
            title="Take Photo"
            aria-label="Take Photo"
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
                d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
              ></path>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
              ></path>
            </svg>
          </button>

          {/* Microphone Button */}
          {isSupported && (
            <div className="relative flex items-center">
              <button
                type="button"
                onClick={toggleListening}
                className={`p-2.5 mb-0.5 rounded-full transition-all flex-shrink-0 outline-none focus:ring-2 focus:ring-brand-500 ${
                  isListening
                    ? "bg-red-500 text-white animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.5)]"
                    : "text-gray-400 hover:text-white hover:bg-white/10"
                }`}
                title={isListening ? "Listening..." : "Voice input"}
                aria-label={
                  isListening ? "Stop listening" : "Start voice input"
                }
              >
                {isListening ? (
                  <svg
                    className="w-5 h-5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <rect x="6" y="6" width="12" height="12" rx="2" />
                  </svg>
                ) : (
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
                      d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                    ></path>
                  </svg>
                )}
              </button>

              {/* Error Tooltip */}
              {voiceError && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 px-3 py-1.5 bg-red-500 text-white text-xs rounded-lg whitespace-nowrap shadow-lg z-50">
                  {voiceError}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-red-500"></div>
                </div>
              )}
            </div>
          )}

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={
              isListening
                ? "Listening... speak now."
                : isProcessing
                  ? "Processing file..."
                  : "Message AI..."
            }
            disabled={isProcessing}
            className="flex-1 w-full bg-transparent text-white text-[15px] outline-none resize-none max-h-[200px] py-2 px-1 placeholder:text-gray-500 overflow-y-auto disabled:opacity-50"
            rows={1}
            aria-label="Chat input"
          />

          {/* Send / Stop Button */}
          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              className="p-2.5 mb-0.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all flex-shrink-0 active:scale-95 outline-none focus:ring-2 focus:ring-brand-500"
              aria-label="Stop generating"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            </button>
          ) : (
            <button
              type="submit"
              disabled={
                (!text.trim() && attachments.length === 0) ||
                isGenerating ||
                isProcessing
              }
              className="p-2.5 mb-0.5 rounded-full bg-brand-500 hover:bg-brand-600 disabled:bg-white/5 disabled:text-gray-500 text-white transition-all flex-shrink-0 active:scale-95 outline-none focus:ring-2 focus:ring-brand-500"
              aria-label="Send message"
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
                  d="M5 12h14M12 5l7 7-7 7"
                ></path>
              </svg>
            </button>
          )}
        </form>

        <div className="text-center text-[11px] text-gray-400 mt-3 font-medium">
          AI can make mistakes. Consider verifying important information.
        </div>
      </div>
    </div>
  );
}
