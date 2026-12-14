# FRONTEND & LOCAL TEST SERVER HANDOFF SPECIFICATION (`handoff.md`)

## 0. EXECUTION & WORKFLOW DIRECTIVES (READ FIRST)

1. **Response Language:** All communication, explanations, status updates, and setup instructions returned to the user **MUST be written in Vietnamese**. (User-facing UI text inside the app must be in Vietnamese; code, comments, and variable names should be in English).
2. **Subagent Execution & Review Workflow:**
   - Delegate the implementation and code generation tasks to a **Sonnet** subagent (`claude-sonnet` / coding subagent).
   - Once written, perform a thorough architectural, UX, and bug-audit review using **Opus 5.5** (`opus-5.5` reviewer pass) to verify edge cases, mobile responsiveness, Mapbox layer filtering, and API contract compliance before delivering the final output.
3. **Localhost Deliverable & Mock Backend:**
   - Deliver a ready-to-run **localhost environment** (a lightweight Node.js `local-server.js` or Python `local_server.py` script with zero or minimal dependencies) that serves the static frontend on `http://localhost:3000` AND exposes mock `/api/votes` (`POST` and `GET`) endpoints matching the exact Google Apps Script JSON contract in Section 5.
   - Include a single toggle flag in `js/config.js` (`USE_LOCAL_MOCK: true` by default for local verification; switching to `false` routes traffic directly to `APPS_SCRIPT_URL` for GitHub Pages production deployment).

---

## 1. PROJECT OVERVIEW & ARCHITECTURE

Build a mobile-first, 4-step interactive Christmas dinner survey web application designed to be hosted statically on **GitHub Pages** (pure HTML5, Tailwind CSS via CDN, Vanilla ES6+ JavaScript, and **Mapbox GL JS v3** via CDN — no heavy bundler required for production).

- **Target Area:** Hanoi — Bách Khoa / Kinh Tế Quốc Dân / Xây Dựng (Bách-Kinh-Xây), Bạch Mai, Đại Cồ Việt, Vincom Bà Triệu, and Vincom Mega Mall Times City.
- **Reference Mockups:** Use the 4 attached UI reference images (`step1.png`, `step2.png`, `step3.png`, `step4.png`) as the exact visual benchmark for layout, typography, festive styling, and map presentation.

---

## 2. DESIGN SYSTEM & CHRISTMAS THEME

- **Color Palette:**
  - Festive Header/Background Gradients: Deep Crimson Red (`#8B1E24` to `#B91C1C`) blended with Forest Pine Green (`#143D29` to `#1B4D3E`).
  - Surface Cards: Warm Cream (`#FDFBF7` / `#FFF9F0`) with Metallic Gold borders (`#D4AF37` / `#F59E0B`).
  - Selected Card State: Candy-cane striped red-and-gold border, soft warm glow, gentle pop-up scale (`scale(1.03)`), and a `✓ Đã chọn` badge.
  - Primary CTA Buttons: Glossy festive red gradient with gold ribbon/border accents and warm drop shadow.
- **Ambient Effects:**
  - Subtle falling snow particle canvas (`pointer-events: none`) overlaid gently without blocking map panning, zooming, or card clicks.
  - Smooth step-to-step slide/fade transitions with a top progress bar across Steps 2–4.
  - Responsive container: Centered mobile card frame (`max-w-md` / `max-w-lg`) on desktop screens against a cozy dark Christmas backdrop; full-bleed responsive layout on mobile viewports.

---

## 3. STEP-BY-STEP UX & FUNCTIONAL REQUIREMENTS

### Step 1: Invitation Card & Name Input (`step1.png`)
- **UI:** Festive header `"CHỐT KÈO GIÁNG SINH"`, central cream card with a 3D-style Christmas gift box graphic, required input field `"Tên / Biệt danh của bạn"`, and primary CTA `"MỞ TIỆC NGAY 🎄"`.
- **Logic:**
  - Generate a persistent `deviceId` (e.g., `usr_<random_hex>`) in `localStorage` on first visit so repeat submissions overwrite the user's previous row in the backend.
  - Require non-empty name input before advancing to Step 2.

### Step 2: Dish Selection — Multi-Select (`step2.png`)
- **UI:** Personalized greeting banner (`"Chào [Name]! Chọn món yêu thích nào 🎄"`) and **2 large interactive cards** side-by-side:
  1. **🍲 Lẩu** (*"Ấm cúng, xì xụp đêm đông • ~150k - 250k/người"*)
  2. **🥩 Nướng** (*"Xèo xèo thịt nướng ấm áp • ~180k - 280k/người"*)
- **Logic:**
  - Support **multi-select** (user can select `Lẩu`, `Nướng`, or **both**).
  - Unlock `"TIẾP TỤC CHỌN QUÁN ➔"` only when at least 1 option is selected.

### Step 3: 2.5D Tilted Christmas Map & Venue Selection (`step3.png`)
- **Map Viewport & Camera:**
  - Centered around Bách-Kinh-Xây / Bạch Mai / Vincom Bà Triệu (`center: [105.8475, 21.0035]`, `zoom: 14.2`, `pitch: 55`, `bearing: -15`).
- **Custom Mapbox Styling (Critical):**
  - Keep real street geometry and Vietnamese street labels visible (Đại Cồ Việt, Bạch Mai, Trần Đại Nghĩa, Tạ Quang Bửu, Lê Thanh Nghị, Bà Triệu, Minh Khai...).
  - **Hide all default Mapbox POI / business / landmark icons and labels** (`poi-label`, `transit-label`, etc.) so the map remains completely clean and only shows our curated Hotpot/BBQ venues.
  - Restyle map layers into a snowy Christmas palette: snow-white/cream 3D extruded buildings (`fill-extrusion`), frosty light-slate roads with crisp labels, and icy pine-tinted parks/lakes.
- **Venue Pins, Callout Labels & Vincom Clustering:**
  - Standalone street venues render as small glowing red/gold map dots with a compact **callout label box** extending beside each pin showing the restaurant name (matching `step3.png`).
  - Venues located inside **Vincom Bà Triệu** or **Vincom Mega Mall Times City** must be grouped into **cluster markers** (e.g., `🎁 Cụm Vincom Bà Triệu (4 quán)`). Clicking/tapping a Vincom cluster opens a sleek bottom sheet or modal list of all restaurants inside that mall so the user can inspect and select them.
- **Smart Highlighting Based on Step 2:**
  - Always display **all** Hotpot (`Lẩu`) and BBQ (`Nướng`) venues on the map.
  - If the user selected only one category in Step 2 (e.g., `Lẩu`), automatically scale up and add a warm golden halo to matching venues (`scale(1.25)`), while keeping non-matching venues slightly smaller (`opacity: 0.75`). If both were selected, highlight all venues equally.
- **Interactive Hover/Tap Card & Selection Rules:**
  - Hovering or tapping a standalone pin enlarges it and opens a rich floating **Detail Card** containing: dish thumbnail, restaurant name, category tag (`Lẩu` / `Nướng`), Google Maps rating & review count (e.g., `4.8 ⭐ (220 đánh giá)`), estimated price/person, street address, 1 short review quote, and two action buttons:
    - `⭐ Chọn làm Quán Chính` (Primary Choice)
    - `➕ Thêm vào Option Phụ` (Backup Option)
  - **Mandatory Constraints:** Each user must pick **exactly 1 Primary Venue (#1)** AND **at least 2 Backup Venues (#2, #3+)**. Display a live status bar above the bottom CTA (`Chính: [Name] | Phụ: [2/2 quán]`) and enable `"CHỐT ĐỊA ĐIỂM NÀY 📍"` only when valid.

### Step 4: Confirmation & Live Results Dashboard (`step4.png`)
- **Confirmation Screen:** Summarizes Participant Name, Selected Food(s), Primary Venue (#1), Backup Venues (#2, #3+), and an optional `"Ghi chú thêm"` textarea. Clicking `"GỬI VOTE NOEL NGAY! 🎁"` disables the button, shows a loading spinner, `POST`s the payload, and transitions to **Live Results**.
- **Live Results View:** Immediately fetches `GET` results and renders:
  1. Total participant count + list of voter names.
  2. Visual comparison progress bar for **Lẩu** vs. **Nướng** votes.
  3. **Venue Leaderboard** ranked by score (`Primary = 3 pts`, `Backup = 1 pt`), showing total points, primary vote count, and backup vote count.
  4. `"Sửa lại lựa chọn của tôi"` button allowing the user to re-vote (overwriting their `deviceId` record).

---

## 4. CURATED VENUE DATASET (`js/data.js`)

Populate `js/data.js` with 10–12 realistic Hotpot & BBQ venues around Bách-Kinh-Xây, Bạch Mai, Vincom Bà Triệu, and Times City with accurate coordinates, ratings, prices, and review snippets:
- **Street Venues (`cluster: null`):**
  - Lẩu Thái MQ (Tạ Quang Bửu), Bò Nhúng Dấm 555 (Trần Đại Nghĩa), Lẩu Ếch Phong Ớ (Bạch Mai), Nướng Nhắng (Đại Cồ Việt), Bò Nướng Xuân Xuân (Lê Thanh Nghị), Lẩu Nấm Gia Khánh (Trần Đại Nghĩa).
- **Vincom Bà Triệu Cluster (`cluster: "vincom-ba-trieu"`):**
  - Kichi-Kichi Vincom Bà Triệu, Gogi House Vincom Bà Triệu, Manwah Taiwanese Hotpot Vincom Bà Triệu, King BBQ Vincom Bà Triệu.
- **Times City Cluster (`cluster: "vincom-times-city"`):**
  - Hotpot Story Times City, Yakimono Times City.

---

## 5. BACKEND INTEGRATION CONTRACT (`js/config.js` & `js/api.js`)

The Google Sheets + Google Apps Script backend is already implemented separately. Your frontend and local mock server MUST adhere strictly to the following configuration and JSON schemas:

    // js/config.js
    export const CONFIG = {
      USE_LOCAL_MOCK: true, // Set to false when deploying to GitHub Pages with live Apps Script
      LOCAL_API_URL: "http://localhost:3000/api/votes",
      APPS_SCRIPT_URL: "PASTE_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE",
      MAPBOX_TOKEN: "PASTE_MAPBOX_PUBLIC_TOKEN_HERE"
    };

### `POST` Payload Schema (Submitting a Vote)
*(Important CORS rule: When `USE_LOCAL_MOCK` is `false`, call `fetch(CONFIG.APPS_SCRIPT_URL, { method: "POST", body: JSON.stringify(payload) })` WITHOUT setting `Content-Type: application/json` so browsers skip CORS preflight `OPTIONS` requests that Google Apps Script rejects. Also deduplicate by `deviceId` in your local mock server just like the Google Sheet backend does.)*

    {
      "deviceId": "usr_8f92a1b4",
      "name": "Phú",
      "foodChoice": ["Lẩu", "Nướng"],
      "primaryPlace": "Lẩu Thái MQ - Tạ Quang Bửu",
      "backupPlaces": ["Gogi House - Vincom Bà Triệu", "Bò Nhúng Dấm 555"],
      "note": "Tầm 19h30 mình có mặt nhé"
    }

### `GET` Response Schema (Fetching Live Results)
Both your local mock backend (`GET /api/votes`) and the production Google Apps Script (`GET <APPS_SCRIPT_URL>`) return this exact JSON structure (scoring: Primary = 3 pts, Backup = 1 pt):

    {
      "status": "success",
      "totalVotes": 5,
      "voters": ["Phú", "Nam", "Hương", "Việt Anh", "Thư"],
      "foodStats": {
        "lau": 4,
        "nuong": 3
      },
      "leaderboard": [
        {
          "name": "Lẩu Thái MQ - Tạ Quang Bửu",
          "score": 10,
          "primaryCount": 3,
          "backupCount": 1
        },
        {
          "name": "Gogi House - Vincom Bà Triệu",
          "score": 6,
          "primaryCount": 1,
          "backupCount": 3
        }
      ]
    }

---

## 6. DELIVERABLE STRUCTURE

Produce clean, modular files ready for immediate local execution and seamless GitHub Pages deployment:
1. `index.html` — Main SPA container (Steps 1–4 + Live Results + Vincom cluster modal).
2. `css/style.css` — Snowfall animations, candy-cane card borders, custom Mapbox callout markers, and popups.
3. `js/config.js` — Environment switch (`USE_LOCAL_MOCK`), API URLs, and Mapbox token placeholder.
4. `js/data.js` — Curated Bách-Kinh-Xây & Vincom restaurant dataset with real GPS coordinates.
5. `js/map.js` — Mapbox 2.5D tilted Christmas map initialization, POI suppression, clustering, and venue selection state.
6. `js/app.js` — Step navigation, validation, `localStorage` `deviceId`, `POST`/`GET` handlers, and Live Results renderer.
7. `local-server.js` (or `local_server.py`) — Zero-dependency (or minimal) local HTTP server that serves static files on `http://localhost:3000` and implements in-memory/JSON-file `POST` & `GET` `/api/votes` endpoints with sample seed votes so the Live Results dashboard can be tested immediately.
8. `README.md` (in Vietnamese) — Step-by-step instructions to run `localhost:3000` for testing, followed by how to switch `USE_LOCAL_MOCK = false` and push to GitHub Pages.