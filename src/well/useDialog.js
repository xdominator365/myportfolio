import { useEffect, useRef } from "react";

/** A modal dialog that the top bar's "Ask the well" opens. */
export default function useDialog(onOpen) {
  const ref = useRef(null);
  useEffect(() => {
    const open = () => {
      ref.current.showModal();
      onOpen?.();
    };
    window.addEventListener("well:lamp", open);
    return () => window.removeEventListener("well:lamp", open);
  }, [onOpen]);
  const close = () => ref.current?.close();
  const backdrop = (e) => e.target === ref.current && close();
  return { ref, close, backdrop };
}
