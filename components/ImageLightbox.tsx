'use client'

import { X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export function ImageLightbox({
  src,
  alt,
  onClose,
}: {
  src: string | null
  alt?: string
  onClose: () => void
}) {
  return (
    <AnimatePresence>
      {src && (
        <motion.div
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full rounded-2xl overflow-hidden bg-[#111113] border border-white/15 shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close image preview"
              className="absolute top-3 right-3 z-10 h-9 w-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer transition"
            >
              <X className="h-4 w-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt || 'Preview'}
              className="w-full max-h-[82vh] object-contain bg-[#09090B]"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
