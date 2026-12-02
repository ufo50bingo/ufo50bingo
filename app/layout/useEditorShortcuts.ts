import { useEffect } from "react";

type Props = {
  undo: () => void;
  redo: () => void;
  copy: () => void;
  paste: () => void;
  save: null | (() => void);
};

export default function useEditorShortcuts({
  undo,
  redo,
  copy,
  paste,
  save,
}: Props) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const modifier = e.ctrlKey || e.metaKey;

      if (!modifier || e.altKey) {
        return;
      }

      const key = e.key.toLowerCase();

      if (key === "s" && !e.shiftKey) {
        e.preventDefault();
        save?.();
        return;
      }

      const target = e.target;

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }

      if (key === "z") {
        e.preventDefault();

        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if (key === "y" && !e.shiftKey) {
        e.preventDefault();
        redo();
      } else if (key === "c" && !e.shiftKey) {
        copy();
      } else if (key === "v" && !e.shiftKey) {
        paste();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [undo, redo, copy, paste, save]);
}
