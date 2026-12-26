'use client'

import { useActionState, useState } from 'react'
import {
  AlertCircle,
  ExternalLink,
  FileText,
  FolderLock,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  deleteDocument,
  getDocumentSignedUrl,
  uploadDocument,
  type UploadDocumentState,
} from '@/app/actions/documents'
import { SubmitButton } from '@/components/SubmitButton'

export type DocumentRow = {
  id: string
  unit_id: string
  title: string
  category: string
  file_path: string
  file_type: string
  uploaded_by: string
  created_at: string
}

const CATEGORIES = ['Lease', 'ID Proof', 'Rules', 'Inspection', 'Other'] as const

const initialState: UploadDocumentState = {}

export function DocumentsVaultPanel({
  unitId,
  documents,
  currentUserId,
  isLandlord,
}: {
  unitId: string
  documents: DocumentRow[]
  currentUserId: string
  isLandlord: boolean
}) {
  const [state, formAction] = useActionState(uploadDocument, initialState)
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null)
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [openError, setOpenError] = useState<string | null>(null)

  const handleOpenDocument = async (docId: string) => {
    setOpenError(null)
    setOpeningId(docId)
    try {
      const res = await getDocumentSignedUrl(docId)
      if (res.url) {
        window.open(res.url, '_blank', 'noopener,noreferrer')
      } else {
        setOpenError(res.error || 'Could not open document.')
      }
    } finally {
      setOpeningId(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Upload Form */}
      <form
        action={formAction}
        className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/50 dark:bg-[#18181B]/50 p-4 space-y-3"
      >
        <input type="hidden" name="unitId" value={unitId} />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            <FolderLock className="h-3.5 w-3.5 text-indigo-500" />
            <span>Upload to Private Documents Vault</span>
          </div>
          <span className="text-[11px] text-zinc-400">PDF or Image · Max 10 MB</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            name="title"
            required
            placeholder="Document title (e.g. 2026 Signed Lease)"
            className="sm:col-span-2 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
          />
          <select
            name="category"
            defaultValue={isLandlord ? 'Lease' : 'ID Proof'}
            className="rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500 transition"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/10 cursor-pointer transition">
            <Upload className="h-3.5 w-3.5 text-zinc-500" />
            <span className="max-w-[200px] truncate">
              {selectedFileName || 'Choose PDF or Image'}
            </span>
            <input
              type="file"
              name="file"
              required
              accept="application/pdf,image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                setSelectedFileName(file ? file.name : null)
              }}
            />
          </label>

          <SubmitButton size="sm" pendingText="Uploading...">
            Upload Document
          </SubmitButton>
        </div>

        {state?.error && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{state.error}</span>
          </p>
        )}
      </form>

      {openError && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{openError}</span>
        </p>
      )}

      {/* Documents List */}
      {documents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 dark:border-white/10 bg-zinc-50/40 dark:bg-[#18181B]/30 p-6 text-center space-y-1">
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            No documents in this unit&apos;s vault yet
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Upload signed lease agreements, house rules, or ID proofs securely via private signed URLs.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-100 dark:divide-white/5 rounded-xl border border-zinc-200/80 dark:border-white/10 overflow-hidden">
          {documents.map((doc) => {
            const isLease = doc.category === 'Lease'
            const isPdf = doc.file_type === 'application/pdf'
            const canDelete = isLandlord || doc.uploaded_by === currentUserId

            return (
              <div
                key={doc.id}
                className={`px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs transition ${
                  isLease
                    ? 'bg-indigo-500/[0.04] dark:bg-indigo-500/[0.08]'
                    : 'bg-white dark:bg-[#111113]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isLease
                        ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                        : 'bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {isPdf ? (
                      <FileText className="h-4 w-4" />
                    ) : (
                      <ImageIcon className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-zinc-950 dark:text-white truncate">
                        {doc.title}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                          isLease
                            ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25'
                            : 'bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-white/10'
                        }`}
                      >
                        {doc.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Added {new Date(doc.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={openingId === doc.id}
                    onClick={() => handleOpenDocument(doc.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#18181B] px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-white/10 cursor-pointer disabled:opacity-60 transition"
                  >
                    {openingId === doc.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ExternalLink className="h-3.5 w-3.5" />
                    )}
                    <span>View / Download</span>
                  </button>

                  {canDelete && (
                    <form action={deleteDocument}>
                      <input type="hidden" name="documentId" value={doc.id} />
                      <button
                        type="submit"
                        aria-label={`Delete ${doc.title}`}
                        className="h-8 w-8 rounded-lg border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#18181B] text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-500/30 flex items-center justify-center cursor-pointer transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
