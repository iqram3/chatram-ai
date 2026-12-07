import { useState, useEffect, useCallback, useRef } from "react";

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export function useVoiceInput(onResult: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false; // Auto-stops after a pause
    recognition.interimResults = false; // Only send final result
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (transcript) {
        onResult(transcript);
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      if (event.error === "not-allowed") {
        setError("Microphone access denied. Please check browser settings.");
      } else if (event.error === "no-speech") {
        // Ignore no-speech errors, it just means user was silent
      } else {
        setError(`Error: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [onResult]);

  const toggleListening = useCallback(async () => {
    if (!isSupported) return;

    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    setError(null);

    try {
      // 1. Explicitly request permission FIRST.
      // This triggers the browser prompt if they haven't allowed it yet.
      await navigator.mediaDevices.getUserMedia({ audio: true });

      // 2. If we get here, permission is granted. Start listening.
      recognitionRef.current?.start();
      setIsListening(true);
    } catch (err: any) {
      console.error("Mic access error:", err);
      setError("Could not access microphone. Please allow permissions.");
    }
  }, [isListening, isSupported]);

  return { isListening, isSupported, error, toggleListening };
}
