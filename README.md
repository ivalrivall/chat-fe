<image src="src/assets/images/thumbnail.png" style="border-radius:16px;margin-bottom:5px;"/>

## Features ⚡

This template is packed with a lot of features including:

- [x] Dark and light modes.
- [x] Messages with attachments.
- [x] Replies and pins.
- [x] Conversations with dynamic sidebar list rendering.
- [x] Room messages with rich text and attachment rendering.
- [x] Contacts list integrated with Users API (`GET /users`) showing email and role.
- [x] Settings.
- [x] Notifications.
- [x] Voice calls.
- [x] Sign in and sign up pages.
- [x] Password reset page.
- [x] and much more.

<br/>
<br/>

## Setup 🔧

Here is how to setup this template:

<p>1. Clone the repository.</p>

```bash
git clone https://github.com/demon-bixia/Avian-Template.git
```

<p>2. Install dependencies.</p>

```bash
yarn
```

<p>3. Run the development server.</p>

```bash
yarn dev
```

<p>4. Configure environment variables.</p>

```bash
VITE_API_BASE_URL=http://localhost:3030
VITE_STORAGE_BASE_URL=https://<project-ref>.supabase.co/storage/v1/object/public
```

- `VITE_API_BASE_URL` is used for API requests (auth, chats, messages).
- `VITE_STORAGE_BASE_URL` is used to resolve relative attachment file keys into browser-loadable URLs (recommended when files are stored in Supabase Storage).

<br/>
<br/>

## Folder Structure (Types) 🗂️

Type definitions are now split by domain for better maintainability:

```text
src/
  types/
    domain/
      api.types.ts
      auth.types.ts
      chat.types.ts
      conversation.types.ts
      user.types.ts
    index.ts
  types.ts
```

- `src/types/domain/*` contains grouped interfaces/types by feature domain.
- `src/types/domain/user.types.ts` contains user-list contracts for Contacts feature.
- `src/types/index.ts` is the central barrel export for all type modules.
- `src/types.ts` is kept as a compatibility shim that re-exports from `src/types/index.ts`.
- Existing imports like `import type { IConversation } from "@src/types";` remain supported.

<br/>
<br/>

## Frontend Feature Flow 🧭

This project is a frontend-focused chat interface template. It emphasizes reusable Vue components, view-level composition, and a clean user journey.

### Primary user flow

1. **Access flow** (`/access/:method/`)
   - `sign-in` and `sign-up` screens are rendered through `AccessView`.
   - Form UI and validation logic are organized in dedicated form sections/components.
2. **Main chat flow** (`/chat/` and `/chat/:id/`)
   - `HomeView` combines `Navigation`, `Sidebar`, and `Chat` regions.
   - Conversation selection controls what appears in the chat panel.
   - On small screens, route transitions are optimized to keep chat list behavior intuitive.
3. **Recovery flow** (`/reset/`)
   - A dedicated password reset screen is available for account recovery UX.

### UI and interaction highlights

- Responsive multi-panel layout (navigation, sidebar, main chat area).
- Dark/light theme support across views and shared UI components.
- Conversation list with last-message preview behavior.
- Message rendering supports text, replies, pins, and attachments.
- Modal-driven interactions for compose/search/attachments/call details.
- Settings and notification panels integrated into the sidebar experience.

## Frontend Architecture Overview 🏗️

This repository is structured around frontend concerns and feature-driven composition:

- **Views**: top-level page composition in `src/components/views/*`.
- **Shared components**: reusable UI blocks and modals in `src/components/shared/*`.
- **UI primitives**: buttons, inputs, transitions, tabs, and utility components in `src/components/ui/*`.
- **Composables**: view logic and stateful behaviors in `src/composables/*`.
- **Store**: centralized state via Pinia in `src/store/store.ts`.
- **Types**: domain-oriented TypeScript contracts in `src/types/domain/*`.

### Frontend data flow (high level)

`Route` → `View` → `Composable / Store` → `UI Components`

This flow keeps templates focused on presentation while encapsulating behavior and state management in composables/store modules.

## Auth Session & Current Profile

- Access token is stored after successful login and sent automatically through `src/services/api-client.ts`.
- Global axios response interceptor in `src/services/api-client.ts` handles unauthorized sessions:
  - when API returns `401` for bearer-token request, auth storage is cleared (`accessToken`, `accessTokenExpiry`, `authUser`)
  - user is redirected to `/access/sign-in/`
  - login route is guarded to avoid redirect loop
- Current logged-in profile is fetched from `GET /auth/me` via:
  - `src/services/auth.service.ts`
  - `src/composables/useAuth.ts`
- Session hydration runs on app startup (`src/App.vue`) so frontend user identity is always derived from backend profile.
- Chat message ownership (self/right vs other/left bubble) is resolved from authenticated profile id, using `senderId` from messages when available.

## Chat Integration (REST + Supabase pg_graphql)

- Conversation list is fetched via GraphQL-backed endpoint `GET /chats/graphql`.
- Room messages are fetched via GraphQL-backed REST endpoint `GET /chats/:chatId/messages/graphql`.
- Message search is fetched via REST endpoint `GET /chats/:chatId/messages` with `search` query param.
- Query shape follows Supabase `pg_graphql` conventions (`*Collection`, `edges`, `node`).
- Integration is implemented in `src/services/chat.service.ts`:
  - `getConversationList` reads chat list through `GET /chats/graphql`.
  - `getConversationMessages` reads room messages through `GET /chats/:chatId/messages/graphql` with `order/page/take` params.
  - `searchConversationMessages` reads searchable room messages through `GET /chats/:chatId/messages` with `order/page/take/search` params.
- Service responses are mapped back to existing frontend contracts (`IChatListResponse`, `IChatMessagesResponse`) so UI/composables stay compatible.
- Message mapping supports attachment collections from `chat_message_attachmentsCollection.edges[]`, preserving both `attachment` (first item, backward compatibility) and `attachments[]` (full set).
- Current participant display name fallback is derived from `users.email` (email prefix) because users schema currently exposes email but no profile display-name columns.
- Message send flow remains REST (`POST /chats/:chatId/messages`) and is intentionally unchanged.

## Users / Contacts Integration

- Contacts sidebar data is fetched from `GET /users`.
- Integration follows service + composable layering:
  - `src/services/user.service.ts` for API calls.
  - `src/composables/useContacts.ts` for mapping API user entities into UI/store `IContact`.
- Contacts UI is rendered in:
  - `src/components/views/HomeView/Sidebar/Contacts/Contacts.vue`
  - `src/components/views/HomeView/Sidebar/Contacts/SortedContacts.vue`
- Display behavior:
  - show **email** and **role**
  - do **not** display id.

## Contributor Notes (Frontend) 📝

- Prefer updating feature behavior inside **composables/store** rather than deeply in templates.
- Keep SFCs focused and reusable, especially in `views` and `shared/modals`.
- Reuse existing `src/types/domain/*` interfaces when extending features.
- Keep `.env.example` aligned with required frontend environment variables.

<br/>
<br/>

## Resources 📙

<p>The resources used to create this project are:</p>

- <a href="https://www.figma.com/design/afxhPVpXABmGzKPk146vlz/Avian-Messaging-Old?node-id=0-1&t=zUVzLyhGRmDk1KCn-0">Figma file</a>
- <a href="https://pinia.vuejs.org/">Pinia</a>
- <a href="https://heroicons.com/">Heroicons</a>
- <a href="https://github.com/dcastil/tailwind-merge">Tailwind merge</a>
- <a href="https://vueuse.org/">vueuse</a>
- <a href="https://wavesurfer-js.org/">Wavesurfer-js</a>
- <a href="https://github.com/Akryum/floating-vue">floating-vue</a>
