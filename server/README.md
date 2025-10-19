# Cram.ai — Backend API (MVP)

This README describes the **backend** for Cram.ai and how the **frontend** should call it.

- **Stack:** Node.js, Express, MongoDB (Mongoose)
- **Auth:** JWT in **HttpOnly cookie**
- **AI:** *Stubbed* (roadmap + MCQs generated locally for now; Gemini later)
- **Base URL (dev):** `http://localhost:4000`

---

## Quick Start (Backend Only)

1. **Environment variables** — create `server/.env`:

   ```
   MONGO_URI=<your mongodb atlas uri>
   PORT=4000
   JWT_SECRET=dev_change_me
   CLIENT_ORIGIN=http://localhost:3000

   # rate limits (milliseconds & max hits)
   RATE_LIMIT_WINDOW_MS=60000
   RATE_LIMIT_MAX=30

   # ai stub (placeholder until Gemini)
   AI_PROVIDER=stub
   AI_MODEL=stub
   ```

2. **Install deps** (in `server/`):

   ```bash
   npm install
   ```

3. **Run**  
   - From repo root (recommended): `npm run dev` (runs server + client concurrently)  
   - Or backend only (inside `server/`): `node server.js` (or `nodemon server.js` if you added it)

---

## CORS & Auth Notes (Frontend Dev)

- The backend sets a **JWT cookie** on login/register.
- Frontend must send credentials on **every request**:

  ```ts
  // fetch
  fetch("/auth/me", { credentials: "include" });

  // axios
  axios.get("/auth/me", { withCredentials: true });
  ```

- In dev, the cookie uses `SameSite=Lax`. In production over HTTPS, it will use `SameSite=None; Secure`.

---

## API Reference

### Health
- **GET `/api`** → `{ message: "Welcome..." }`
- **GET `/api/health`** → `{ ok: true }`

---

### Auth

> All responses include user **public** fields (no password hash).

#### Register
- **POST** `/auth/register`  
  **Body (JSON):**
  ```json
  { "email": "a@b.com", "password": "secret", "name": "Alice" }
  ```
  **Sets** an HttpOnly cookie.  
  **Resp 201:**
  ```json
  { "user": { "_id":"...", "email":"a@b.com", "name":"Alice", "xp":0, "money":0, "hintCount":0, "skipCount":0, "dooCount":0 } }
  ```

#### Login
- **POST** `/auth/login`  
  **Body (JSON):**
  ```json
  { "email": "a@b.com", "password": "secret" }
  ```
  **Sets** an HttpOnly cookie.  
  **Resp 200:** same as register.

#### Me
- **GET** `/auth/me`  
  **Requires** cookie.  
  **Resp 200:** `{ "user": { ... } }`

#### Logout
- **POST** `/auth/logout`  
  **Clears** cookie.  
  **Resp 200:** `{ "ok": true }`

---

### Courses

#### Create course
- **POST** `/courses`  
  **Body (JSON):**
  ```json
  { "name": "Physics Basics", "description": "optional" }
  ```
  **Resp 201:**
  ```json
  { "course": { "_id":"...", "name":"Physics Basics", "owner":"...", "roadmap":[], "location":0, "notes":[] } }
  ```

#### List my courses
- **GET** `/courses`  
  **Resp 200:** `{ "courses": [ ... ] }`

#### Get course
- **GET** `/courses/:id`  
  **Resp 200:** `{ "course": { ... } }`

---

### Notes (Upload + List)

- Accepts **PDF** (text extracted with `pdf-parse`) and **TXT** (UTF-8).  
- **Field name:** `files[]`  
- **Limits:** up to **5** files, each **≤ 10MB**

#### Upload notes
- **POST** `/courses/:id/notes`  
  **Form-Data:** `files[]` (PDF/TXT)  
  **Resp 201:**
  ```json
  { "notes": [ { "_id":"...", "name":"chapter1.pdf", "createdAt":"..." }, ... ] }
  ```

#### List notes
- **GET** `/courses/:id/notes`  
  **Resp 200:**
  ```json
  { "notes": [ { "_id":"...", "name":"chapter1.pdf", "preview":"First 200 chars...", "createdAt":"..." } ] }
  ```

> **Frontend tip:** Use `FormData` and do **not** set `Content-Type`; the browser will set the boundary.

```ts
const fd = new FormData();
files.forEach(f => fd.append("files", f));
await fetch(`/courses/${courseId}/notes`, { method: "POST", body: fd, credentials: "include" });
```

---

### Roadmap (Generate + Fetch)

- **Build**: Concatenates all note text → calls AI **stub** → stores string array in `course.roadmap` and resets `course.location = 0`.
- **Fetch**: Returns roadmap & current location.

#### Build roadmap
- **POST** `/courses/:id/roadmap/build`  
  **Resp 200:**
  ```json
  { "roadmap": ["Forces","Energy","Waves"], "location": 0 }
  ```

#### Get roadmap
- **GET** `/courses/:id/roadmap`  
  **Resp 200:** same shape.

---

### Gameplay — Nodes (Question + Answer)

- **nodeKey** must exist in `course.roadmap`.  
- Difficulty is **adaptive** per user/node (MVP stored in memory; resets when server restarts).  
- **Rewards** on correct: `xp = 5 * difficulty`, `money = 10 * difficulty`.

#### Get question
- **GET** `/courses/:id/nodes/:nodeKey/question`  
  **Resp 200:**
  ```json
  {
    "nodeKey": "Forces",
    "difficulty": 3,
    "question": {
      "type": "mcq",
      "prompt": "(Normal) Which statement best relates to \"Forces\"? (context: \"...\")",
      "choices": ["...", "...", "...", "..."],
      "hint": "Focus on how Forces is defined or used."
    }
  }
  ```
  > The **correct answer key** is kept **server-side** and not returned.

#### Submit answer
- **POST** `/courses/:id/nodes/:nodeKey/answer`  
  **Body (JSON):**
  ```json
  { "selected": "A" }
  ```
  **Resp 200:**
  ```json
  {
    "correct": true,
    "awards": { "xp": 15, "money": 30 },
    "nextDifficulty": 4,
    "location": 1
  }
  ```
  - On first **correct** for the **current** node, `location` advances (linear map).
  - On wrong answers: `{ "awards": { "xp":0, "money":0 }, "nextDifficulty": difficulty-1 }`

---

### Progress (Map State)

#### Get progress
- **GET** `/courses/:id/progress`  
  **Resp 200:**
  ```json
  {
    "location": 2,
    "roadmap": ["Forces","Energy","Waves"],
    "visited": { "Forces": true, "Energy": true, "Waves": false }
  }
  ```

> **Frontend usage:** Draw the roadmap; highlight index `location` as the current node; mark `visited[k]` as completed.

---

### Shop (Optional MVP)

#### List items
- **GET** `/shop/items`  
  **Resp 200:**
  ```json
  {
    "items": [
      { "sku":"hint-1","name":"1 Hint","priceCoins":50,"type":"hint" },
      { "sku":"hint-5","name":"5 Hints","priceCoins":200,"type":"hint" },
      { "sku":"skin-sunhat","name":"Avatar: Sun Hat","priceCoins":150,"type":"cosmetic" }
    ]
  }
  ```

#### Purchase item
- **POST** `/shop/purchase`  
  **Body (JSON):**
  ```json
  { "sku": "hint-1" }
  ```
  **Resp 200:** `{ "ok": true }`  
  (Deducts coins; increments `hintCount` for hint items.)

---

## Error Format & Status Codes

- Common status codes: **200/201**, **400** (bad input), **401** (unauthorized), **404** (not found), **429** (rate limited), **500** (server error)
- Error body:
  ```json
  { "error": "Message here" }
  ```

---

## Rate Limits (AI Endpoints)

- Global limiter: `RATE_LIMIT_MAX` per `RATE_LIMIT_WINDOW_MS`
- AI endpoints (`/courses/:id/roadmap/build`, `/courses/:id/nodes/*`) have a **tighter** limit (≈ half of global).
- In dev defaults: window **60s**, max **30** (global), **~15** (AI).

---

## Models (Frontend-Facing Shapes)

**User**
```ts
{
  _id: string;
  email: string;
  name: string;
  xp: number;
  money: number;
  hintCount: number;
  skipCount: number;
  dooCount: number;
  createdAt: string;
  updatedAt: string;
}
```

**Course**
```ts
{
  _id: string;
  name: string;
  owner: string;
  roadmap: string[];    // ["Forces", "Energy", ...]
  location: number;     // current index in roadmap
  notes: string[];      // Note ids
  createdAt: string;
  updatedAt: string;
}
```

**Note (list endpoint)**
```ts
{
  _id: string;
  name: string;
  preview: string;      // first 200 chars of extracted content
  createdAt: string;
}
```

---

## Frontend Integration Tips

- **Base URL:** in dev, proxy API via React dev server or use full URL `http://localhost:4000/...`.
- **Always** use `credentials: "include"` (fetch) or `withCredentials: true` (axios).
- **Uploads:** use `FormData` and append `files`. No manual `Content-Type`.
- **Gameplay flow:**
  1) GET roadmap → select `nodeKey` (string)  
  2) GET question → render `{ prompt, choices[] }`  
  3) POST answer → update UI using `{ correct, awards, nextDifficulty, location }`, then GET next question if continuing.

---

## Manual Test Plan (Postman)

1. **Auth:** register → me → logout → login → me  
2. **Course:** create → list → get  
3. **Notes:** upload (PDF/TXT) → list  
4. **Roadmap:** build → get  
5. **Gameplay:** get question → answer correct → get question → answer wrong  
6. **Progress:** get and verify `location` advanced after a correct  
7. **Shop (opt):** list → purchase → check balances

---

## Later: Switch to Gemini (no API changes)

When ready, replace the stubs in `server/services/aiService.js` with real Gemini calls (using SDK or REST).  
**Endpoints and response shapes will remain the same**, so the frontend won’t need to change.

---
