/*
# Add private chat attachments

1. New message data
- Add `messages.attachments` as a JSON array containing safe attachment metadata.
- Each attachment records its storage path, original filename, MIME type, and byte size.
- Existing messages receive an empty attachment list.

2. Private storage
- Create the private `chat-attachments` bucket.
- Limit uploads to 8 MB and the image, PDF, text, code, CSV, JSON, YAML, and XML formats supported by the chat UI.
- Store files under `<user_id>/<chat_id>/<file_id>-<filename>`.

3. Security
- Enable separate SELECT, INSERT, UPDATE, and DELETE policies on `storage.objects`.
- Every policy requires an authenticated user and checks that the first path segment matches `auth.uid()`.
- Files remain private and are only accessed through the signed-in user's session.
- Existing owner-scoped `messages` policies continue to protect attachment metadata through the parent chat.

4. Important notes
- This migration is additive and does not remove or rewrite existing messages.
- The server validates paths, file types, and sizes again before sending content to an AI provider.
*/

ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS attachments jsonb NOT NULL DEFAULT '[]'::jsonb;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chat-attachments',
  'chat-attachments',
  false,
  8388608,
  ARRAY[
    'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
    'application/pdf', 'text/plain', 'text/markdown', 'text/csv', 'text/html', 'text/css',
    'application/json', 'application/javascript', 'text/javascript', 'application/xml',
    'text/xml', 'application/x-yaml', 'text/yaml', 'application/octet-stream'
  ]::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 8388608,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "chat_attachments_select_own" ON storage.objects;
CREATE POLICY "chat_attachments_select_own"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'chat-attachments'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "chat_attachments_insert_own" ON storage.objects;
CREATE POLICY "chat_attachments_insert_own"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'chat-attachments'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "chat_attachments_update_own" ON storage.objects;
CREATE POLICY "chat_attachments_update_own"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'chat-attachments'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'chat-attachments'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "chat_attachments_delete_own" ON storage.objects;
CREATE POLICY "chat_attachments_delete_own"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'chat-attachments'
  AND (storage.foldername(name))[1] = auth.uid()::text
);