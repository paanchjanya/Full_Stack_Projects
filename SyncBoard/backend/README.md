# Collaborative Notes/Whiteboard Sync Backend

FastAPI + Motor backend for room-based realtime document synchronization.

## Run locally

```powershell
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
$env:MONGO_URI = "mongodb://localhost:27017"
uvicorn app.main:app --reload
```

The API uses database `collab_app` and enables CORS for `http://localhost:3000`.

## WebSocket

Connect to:

```text
ws://localhost:8000/ws/{doc_id}?user_id={user_id}
```

The server sends `sync_init` with the collapsed snapshot and operations after
that snapshot, then broadcasts validated operations to the rest of the room.

## REST

- `POST /documents`
- `GET /documents/{doc_id}`
- `GET /documents?user_id={user_id}`
- `POST /documents/{doc_id}/collapse`
- `GET /health`
