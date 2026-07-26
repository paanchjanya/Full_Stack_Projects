import uvicorn
import os
from dotenv import load_dotenv

if __name__ == "__main__":
    load_dotenv()
    # Read port from environment or default to 8000
    port = int(os.getenv("PORT", 8000))
    print(f"Starting Smart Bookmarks Backend on http://localhost:{port}")
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, reload=True)
