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
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (transcript) {
        onResult(transcript);
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);

      // "aborted" is a normal event when the user stops or browser cancels.
      // Do not show a scary error for this.
      if (event.error === "aborted") {
        setIsListening(false);
        return;
      }

      if (event.error === "not-allowed") {
        setError("Microphone access denied. Please check browser settings.");
      } else if (event.error === "no-speech") {
        // Ignore, user was silent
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

  const toggleListening = useCallback(() => {
    if (!isSupported) return;

    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    setError(null);

    try {
      // Just start. The browser handles the permission prompt automatically.
      recognitionRef.current?.start();
      setIsListening(true);
    } catch (err: any) {
      console.error("Mic start error:", err);
      setError("Could not start microphone.");
    }
  }, [isListening, isSupported]);

  return { isListening, isSupported, error, toggleListening };
}
