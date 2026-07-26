from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from app.core.config import settings
from app.core.logging import setup_logging, logger
from app.core.exceptions import (
    AppException, 
    app_exception_handler, 
    validation_exception_handler, 
    general_exception_handler
)
from app.api.v1.router import api_router
from app.api.middleware import SecurityHeadersMiddleware, RateLimitMiddleware

# 1. Initialize global structured logging configuration
setup_logging()

# 2. Boot up FastAPI
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="A production-grade read-it-later service utilizing dynamic BeautifulSoup metadata extraction, suffix-stripping NLP auto-tagging, similarity-based Leader topic clustering, and active device-session auditing.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# 3. Add Custom Security Middleware
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimitMiddleware)

# 4. Add CORS Configuration
# Allow local Next.js frontend or production nodes to connect
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://localhost:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 5. Register Global Exception Handlers
app.add_exception_handler(AppException, app_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, general_exception_handler)

# 6. Include Router
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.on_event("startup")
def startup_event():
    logger.info(f"Booting up {settings.PROJECT_NAME} version 1.0.0...")
    logger.info("Structured API middleware and routers successfully configured.")

@app.on_event("shutdown")
def shutdown_event():
    logger.info(f"Stopping {settings.PROJECT_NAME}. Cleaning active resources...")
