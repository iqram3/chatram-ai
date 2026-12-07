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

  // This ref prevents the cleanup from aborting a session that just started
  const isStartingRef = useRef(false);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (transcript) onResult(transcript);
    };

    recognition.onerror = (event: any) => {
      // Ignore 'aborted' completely. It's noise from Strict Mode or user actions.
      if (event.error === "aborted") {
        return;
      }

      if (event.error === "not-allowed") {
        setError("Microphone access denied. Check browser settings.");
      } else if (event.error === "no-speech") {
        // Ignore, user just didn't speak
      } else {
        setError(`Error: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    // FIX: Only abort if we are NOT in the middle of a start sequence
    return () => {
      if (recognitionRef.current && !isStartingRef.current) {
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
    isStartingRef.current = true; // Mark that we are starting

    try {
      recognitionRef.current?.start();
      setIsListening(true);
    } catch (err: any) {
      console.error("Mic start error:", err);
      // If it's already started, ignore the error
      if (err.name !== "InvalidStateError") {
        setError("Could not start microphone.");
      }
    } finally {
      // Release the lock slightly after start to let the browser settle
      setTimeout(() => {
        isStartingRef.current = false;
      }, 300);
    }
  }, [isListening, isSupported]);

  return { isListening, isSupported, error, toggleListening };
}
