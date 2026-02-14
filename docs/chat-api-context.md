# Chat API Context

This document captures the current frontend integration contract for conversation list and room messages.

## Base URL

- Configured by: `VITE_API_BASE_URL`
- Example: `http://localhost:3030`

## Attachment URL Resolution

- FE maps relative attachment `fileKey` values in `src/composables/useConversations.ts`.
- Resolution priority:
  1. if `fileKey` is already absolute (`http://` or `https://`), use it directly
  2. else use `VITE_STORAGE_BASE_URL` when provided (recommended for Supabase Storage)
  3. else fallback to `VITE_API_BASE_URL` (backward compatibility)
- Recommended when using Supabase public bucket objects:
  - `VITE_STORAGE_BASE_URL=https://<project-ref>.supabase.co/storage/v1/object/public`

## Conversation List

- Endpoint: `GET /chats/graphql`
- Used in: `src/services/chat.service.ts` (`getConversationList`)
- Consumed by: `src/composables/useConversations.ts`

### Response shape notes

- Uses pg_graphql style collections:
  - `chat_participantsCollection.edges[].node`
  - nested `chat` object
  - nested `chat_messagesCollection.edges[].node` (last-message preview)

## Room Messages

- Endpoint: `GET /chats/:chatId/messages/graphql`
- Query params:
  - `order`: `ASC | DESC`
  - `page`: number
  - `take`: number
- Used in: `src/services/chat.service.ts` (`getConversationMessages`)
- Consumed by: `src/composables/useConversations.ts`

### Response shape notes

- Main collection path:
  - `data.chat_messagesCollection.edges[].node`
- Message node fields used by FE:
  - `id`, `chat_id`, `sender_id`, `content`, `message_type`, `status`, `sequence`, `sent_at`, timestamps
- Attachments collection path:
  - `chat_message_attachmentsCollection.edges[].node`

## Message Search

- Endpoint: `GET /chats/:chatId/messages`
- Query params:
  - `order`: `ASC | DESC`
  - `page`: number
  - `take`: number
  - `search`: string
- Used in: `src/services/chat.service.ts` (`searchConversationMessages`)
- Consumed by: `src/composables/useConversations.ts` (`searchMessagesInConversation`)
- UI consumer: `src/components/shared/modals/SearchModal/SearchModal.vue`

### Response shape notes

- Standard REST array payload in `data[]` (not pg_graphql collection).
- Message fields are camelCase (`createdAt`, `senderId`, `messageType`, `sentAt`, etc.).
- Attachment can be provided as:
  - `attachment` (single)
  - `attachments[]` (collection)

## Mapping Rules

### Message mapping

- FE domain type: `IChatMessageItem`
- `sequence` is normalized to number (`Number(sequence)`) because API can return string/number.
- `MIXED` messages must preserve both:
  - text content (`content`)
  - mapped attachments (`attachments[]`)

### Attachment mapping

- FE domain type: `IChatMessageAttachment`
- `size` is normalized to number (`Number(size)`) because API can return string/number.
- Backward compatibility is preserved by exposing both:
  - `attachment`: first attachment item
  - `attachments[]`: full attachment list

### UI mapping

- `useConversations` maps domain messages into UI `IMessage`.
- Priority order for UI attachments:
  1. `message.attachments[]` if present
  2. fallback to `message.attachment`
- UI then renders through:
  - `Message.vue`
  - `Attachments.vue`

## Related Files

- `src/services/chat.service.ts`
- `src/composables/useConversations.ts`
- `src/types/domain/chat.types.ts`
- `README.md`
- `AGENTS.md`
- `.env.example`

## Users / Contacts API Context

- Endpoint: `GET /users`
- Query params:
  - `order`: `ASC | DESC`
  - `page`: number
  - `take`: number
- Used in: `src/services/user.service.ts` (`getUsers`)
- Consumed by: `src/composables/useContacts.ts`
- UI consumer:
  - `src/components/views/HomeView/Sidebar/Contacts/Contacts.vue`
  - `src/components/views/HomeView/Sidebar/Contacts/SortedContacts.vue`

### Response shape notes

- REST list payload in `data[]`:
  - `id`, `createdAt`, `updatedAt`, `role`, `email`
- Pagination metadata in `meta`:
  - `page`, `take`, `itemCount`, `pageCount`, `hasPreviousPage`, `hasNextPage`

### Mapping rules

- API user entity is typed in `src/types/domain/user.types.ts`.
- Mapping into sidebar contact item is performed in `useContacts`:
  - `email` is displayed as primary text.
  - `role` is displayed as secondary text.
  - `id` is retained for internal state only and not displayed in UI.
- Personal Information action in Contacts dropdown opens a modal backed by API fields:
  - `email`, `role`, `id`, `createdAt`, `updatedAt`
