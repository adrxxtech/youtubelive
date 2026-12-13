# Broadcaster Authentication API

The Django server provides username/password authentication for the broadcaster.
Streaming is handled locally by the Electron application and is not exposed by
this server.

## Setup

```bash
cd server
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

## Authentication endpoints

- `POST /api/auth/login/` — accepts `{"username":"...","password":"..."}` and returns a serialized user and DRF token.
- `POST /api/auth/token/` — alias of the login endpoint for token clients.
- `GET /api/auth/me/` — returns the signed-in user. Send `Authorization: Token YOUR_TOKEN`.
- `POST /api/auth/logout/` — deletes the signed-in user's token(s).

```bash
curl -X POST http://127.0.0.1:8000/api/auth/login/ \
  -H 'Content-Type: application/json' \
  -d '{"username":"streamer","password":"your-password"}'
```
