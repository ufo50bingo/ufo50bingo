import { useCallback, useEffect, useRef } from "react";
import { SoundChoices } from "../common/NotificationsSection";
import { SOUNDS } from "../common/sounds";

export default function useSoundPlayer(
  soundChoices: SoundChoices,
): (soundType: keyof SoundChoices) => void {
  const pauseAudioRef = useRef<HTMLAudioElement | null>(null);
  const squareAudioRef = useRef<HTMLAudioElement | null>(null);
  const chatAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    pauseAudioRef.current =
      soundChoices.pause != null ? new Audio(SOUNDS[soundChoices.pause]) : null;
  }, [soundChoices.pause]);
  useEffect(() => {
    squareAudioRef.current =
      soundChoices.square != null
        ? new Audio(SOUNDS[soundChoices.square])
        : null;
  }, [soundChoices.square]);
  useEffect(() => {
    chatAudioRef.current =
      soundChoices.chat != null ? new Audio(SOUNDS[soundChoices.chat]) : null;
  }, [soundChoices.chat]);

  return useCallback((soundType: keyof SoundChoices) => {
    let audio: null | HTMLAudioElement = null;
    switch (soundType) {
      case "pause":
        audio = pauseAudioRef.current;
        break;
      case "chat":
        audio = chatAudioRef.current;
        break;
      case "square":
        audio = squareAudioRef.current;
        break;
      default:
        soundType satisfies never;
        break;
    }
    if (audio != null) {
      try {
        // eslint-disable-next-line react-hooks/immutability
        audio.currentTime = 0;
        audio.play();
      } catch {}
    }
  }, []);
}
