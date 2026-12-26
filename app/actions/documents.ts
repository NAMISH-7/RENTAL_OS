'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

const ALLOWED_CATEGORIES = ['Lease', 'ID Proof', 'Rules', 'Inspection', 'Other'] as const
const MAX_FILE_BYTES = 10 * 1024 * 1024 // 10 MB

export type UploadDocumentState = {
  ok?: boolean
  error?: string
}

export async function uploadDocument(
  _prevState: UploadDocumentState,
  formData: FormData
): Promise<UploadDocumentState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Authentication required.' }

  const unitId = String(formData.get('unitId') || '').trim()
  const title = String(formData.get('title') || '').trim()
  const category = String(formData.get('category') || 'Other').trim()
  const file = formData.get('file') as File | null

  if (!unitId || !title || !file || file.size === 0) {
    return { error: 'Title and file are required.' }
  }

  if (!ALLOWED_CATEGORIES.includes(category as (typeof ALLOWED_CATEGORIES)[number])) {
    return { error: 'Invalid document category.' }
  }

  if (file.size > MAX_FILE_BYTES) {
    return { error: 'File exceeds the 10 MB size limit.' }
  }

  const isPdf = file.type === 'application/pdf'
  const isImage = file.type.startsWith('image/')
  if (!isPdf && !isImage) {
    return { error: 'Only PDF and image files are supported.' }
  }

  const { data: unit } = await supabase
    .from('units')
    .select('id, landlord_id, tenant_id')
    .eq('id', unitId)
    .maybeSingle()

  if (!unit || (unit.landlord_id !== user.id && unit.tenant_id !== user.id)) {
    return { error: 'You do not have access to this unit.' }
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const filePath = `${unit.id}/${Date.now()}-${safeName}`
  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)

  const { error: uploadError } = await supabase.storage
    .from('rental-documents')
    .upload(filePath, buffer, { contentType: file.type, upsert: false })

  if (uploadError) {
    return { error: uploadError.message || 'Storage upload failed.' }
  }

  const { error: insertError } = await supabase.from('documents').insert({
    unit_id: unit.id,
    landlord_id: unit.landlord_id,
    tenant_id: unit.tenant_id,
    title,
    category,
    file_path: filePath,
    file_type: file.type,
    uploaded_by: user.id,
  })

  if (insertError) {
    await supabase.storage.from('rental-documents').remove([filePath])
    return { error: insertError.message || 'Could not save document record.' }
  }

  revalidatePath('/landlord')
  revalidatePath('/tenant')
  return { ok: true }
}

export async function getDocumentSignedUrl(
  documentId: string
): Promise<{ url?: string; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Authentication required.' }

  const { data: doc } = await supabase
    .from('documents')
    .select('id, unit_id, file_path')
    .eq('id', documentId)
    .maybeSingle()

  if (!doc) return { error: 'Document not found.' }

  const { data: unit } = await supabase
    .from('units')
    .select('id, landlord_id, tenant_id')
    .eq('id', doc.unit_id)
    .maybeSingle()

  if (!unit || (unit.landlord_id !== user.id && unit.tenant_id !== user.id)) {
    return { error: 'Access denied.' }
  }

  const { data: signed, error } = await supabase.storage
    .from('rental-documents')
    .createSignedUrl(doc.file_path, 300)

  if (error || !signed?.signedUrl) {
    return { error: error?.message || 'Could not generate signed URL.' }
  }

  return { url: signed.signedUrl }
}

export async function deleteDocument(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const documentId = String(formData.get('documentId') || '').trim()
  if (!documentId) return

  const { data: doc } = await supabase
    .from('documents')
    .select('id, unit_id, file_path, uploaded_by')
    .eq('id', documentId)
    .maybeSingle()

  if (!doc) return

  const { data: unit } = await supabase
    .from('units')
    .select('id, landlord_id')
    .eq('id', doc.unit_id)
    .maybeSingle()

  if (!unit || (unit.landlord_id !== user.id && doc.uploaded_by !== user.id)) return

  await supabase.storage.from('rental-documents').remove([doc.file_path])
  await supabase.from('documents').delete().eq('id', doc.id)

  revalidatePath('/landlord')
  revalidatePath('/tenant')
}
