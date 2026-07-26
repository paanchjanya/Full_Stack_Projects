from pydantic import BaseModel, HttpUrl
from datetime import datetime
from typing import Optional, List, Dict, Any

class BookmarkCreateRequest(BaseModel):
    url: str

class BookmarkUpdateRequest(BaseModel):
    title: Optional[str] = None
    notes: Optional[str] = None
    favorite_status: Optional[bool] = None
    archived_status: Optional[bool] = None
    read_status: Optional[str] = None # unread, reading, read
    reading_progress_percentage: Optional[int] = None
    tags: Optional[List[str]] = None

class BookmarkResponse(BaseModel):
    id: str
    user_id: str
    url: str
    original_url: str
    domain_name: str
    title: str
    description: str
    content_snippet: str
    clean_text: str
    favicon: str
    og_image: str
    author: str
    publication_date: Optional[datetime] = None
    estimated_reading_time: int
    word_count: int
    content_length: int
    detected_language: str
    tags: List[str]
    favorite_status: bool
    archived_status: bool
    read_status: str
    last_opened_time: Optional[datetime] = None
    reading_progress_percentage: int
    notes: str
    scraping_status: str # pending, processing, completed, failed
    scraping_error: Optional[str] = None
    processing_status: str # queued, completed, failed
    cluster_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class BookmarkSearchResponse(BaseModel):
    bookmarks: List[BookmarkResponse]
    total: int
    skip: int
    limit: int

class TagAnalyticItem(BaseModel):
    tag: str
    count: int

class DomainAnalyticItem(BaseModel):
    domain: str
    count: int

class TimelineAnalyticItem(BaseModel):
    date: str
    count: int

class DashboardStats(BaseModel):
    total_bookmarks: int
    added_today: int
    unread_articles: int
    favorite_articles: int
    archived_articles: int

class DashboardAnalyticsResponse(BaseModel):
    stats: DashboardStats
    common_tags: List[TagAnalyticItem]
    common_domains: List[DomainAnalyticItem]
    timeline: List[TimelineAnalyticItem]

class TopicClusterResponse(BaseModel):
    cluster_id: str
    bookmarks: List[Dict[str, Any]]
    count: int
