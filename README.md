# Evergreen Staff

The employee app for Evergreen Traders, on **iPhone, Android and the web**. Staff photograph items, scan tags and move stock from the shop floor, and everything is saved straight into the POS.

| Phone | Laptop |
|---|---|
| <img src="docs/screenshots/phone-2-home.png" width="260"> | <img src="docs/screenshots/laptop-2-home.png" width="520"> |

## What employees can do

- **Sign in with their POS login.** Same username and password as the POS website. The POS decides their store and role.
- **Photograph an item.** Scan the tag (or type it), take up to 10 photos with on-screen prompts (front, back, stamps, serial…), and save. Photos are shrunk on the phone so they upload in seconds, and the first photo becomes the main photo when the item had none.
- **To shoot.** A list of every item on hand with no photos. Start shooting and the camera moves on to the next item after each save, so a whole case can be done in one go.
- **Find item.** Search by name, tag, serial number or barcode. Each result shows whether it has photos.
- **Move items.** Pick the case or shelf, scan items one after another, then move them all at once. Each line shows if it moved or why not.
- **Quote photos.** Buy, loan and sale quotes started on the POS website, with the items that still need photos.
- **Change store** (managers and owners), **tips for good photos**, and sign out.
- Home shows today's progress (photos taken, items moved, items still to shoot) and the last items worked on.

On phones the app has a bottom bar with a big Scan button in the middle; on tablets in landscape and on laptops it switches to a side menu.

## How it talks to the POS

The app has no server of its own. It calls the **existing** POS backend endpoints, signed in as the employee, so the POS code is not changed and every change is recorded under that employee in their own store.

| App feature | POS endpoint |
|---|---|
| Sign in | `POST /api/auth/login` |
| Store name, change store | `GET /api/stores/current`, `GET /api/stores`, `POST /api/stores/:id/set-current` |
| Scan / search | `GET /api/items/search?q=` (exact match on tag, serial, part number or product barcode) |
| Item details | `GET /api/jewelry/:id`, `GET /api/hardgoods/:id` |
| Add photos | `PUT /api/jewelry/:id/images`, `PUT /api/hardgoods/:id/images` (field `images`, up to 10) |
| Photo history (jewellery) | `POST /api/jewelry/history`, same as the POS website does |
| Move items | jewellery: `POST /api/jewelry/history` with a `location` change; merchandise: `PUT /api/hardgoods/:id` with `location` |
| Cases and shelves | `GET /api/storage-locations` |
| To shoot list | `GET /api/inventory/items` (items with no images) |
| Quotes | `GET /api/quotes`, `GET /api/quotes/:id/items` |

The POS refuses changes while the store is closed (`STORE_CLOSED`); the app explains that in plain words. A refreshed login sent back by the POS (`X-Refreshed-Token`) is kept so busy employees stay signed in.

## Running it

Requirements: Node 22.

```bash
npm install
cp .env.example .env              # set EXPO_PUBLIC_POS_URL to your POS backend
npm run web                       # web app on http://localhost:8081
npm start                         # Expo dev server: scan the QR code with Expo Go or a dev build
```

On a real phone, point at your computer or the deployed POS: `EXPO_PUBLIC_POS_URL=http://<your-computer-ip>:5000 npm start`.

### Without a POS

`npm run mock-pos` starts a small stand-in POS on port 5055 with demo stock (sign in as `demo` / `demo`):

```bash
npm run mock-pos
EXPO_PUBLIC_POS_URL=http://localhost:5055 npm run web
```

### Web app and CORS

Phones don't need anything extra. For the **web** version, the POS backend only accepts browsers from origins in its `FRONTEND_ORIGIN` setting, so add the address you host this web app on to that environment variable on the POS server (comma-separated). This is a setting, not a code change.

## Building for the stores

```bash
npx eas-cli build -p ios
npx eas-cli build -p android
npx expo export -p web            # then host the dist/ folder
```

## Checks

```bash
npm run typecheck
```

## Project layout

```
src/app/              screens (Expo Router)
  (tabs)/             Home, To shoot, Scan, Move, More
  capture/[kind]/[id] full-screen camera for one item
  item/[kind]/[id]    item details and photos
  quotes/             quote list and quote items
src/components/       UI kit, scanner, location picker
src/lib/              POS client, sign-in, item queries, photo prep, today's activity
scripts/mock-pos.mjs  stand-in POS for demos
```
