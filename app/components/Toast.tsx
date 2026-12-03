"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function Toast({
  message,
  onDismiss,
  duration = 2200,
}: {
  message: string | null;
  onDismiss: () => void;
  duration?: number;
}) {
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(onDismiss, duration);
    return () => clearTimeout(id);
  }, [message, duration, onDismiss]);

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          role="status"
          className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-text-primary text-bg text-caption px-4 py-2.5"
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
