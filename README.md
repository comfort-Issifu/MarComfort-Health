# MarComfort

A fully static MarComfort app (HTML/CSS/JS) for GitHub Pages, now with an optional Node.js backend.

## Features

- User authentication (sign up, login, remember me)
- CRUD for doctors and appointments
- Per-appointment chat
- Address geocoding (OpenStreetMap Nominatim)
- Responsive, mobile-friendly UI
- 100% static: data stored in browser

## Backend (Node.js/Express)

To use the backend server (for real data persistence):

1. Install dependencies:
   ```bash
   npm install express body-parser cors
   ```
2. Run the backend:
   ```bash
   node server.js
   ```
   The backend will run on http://localhost:3001 by default.

3. The frontend can be updated to use the backend API endpoints at `/api/*` for users, doctors, appointments, and chat.

### API Endpoints
- `POST   /api/signup`         — Create user
- `POST   /api/login`          — Login user
- `GET    /api/users`          — List users
- `GET    /api/doctors`        — List doctors
- `POST   /api/doctors`        — Add doctor
- `PUT    /api/doctors/:id`    — Update doctor
- `DELETE /api/doctors/:id`    — Delete doctor
- `GET    /api/appointments`   — List appointments
- `POST   /api/appointments`   — Add appointment
- `PUT    /api/appointments/:id` — Update appointment
- `DELETE /api/appointments/:id` — Delete appointment
- `GET    /api/chat/:apptId`   — Get chat messages for appointment
- `POST   /api/chat/:apptId`   — Add chat message to appointment

Data is stored in the `data/` directory as JSON files.

## Run locally

Open `index.html` in your browser, or run:

```bash
python -m http.server 8080
# then open http://localhost:8080
```

## Deploy on GitHub Pages

1. Push these files to your repo root.
2. Add a `.nojekyll` file (empty).
3. In GitHub: Settings → Pages → Source: Deploy from a branch, Branch: main (root).
4. Visit your site at `https://<username>.github.io/<repo>/`
