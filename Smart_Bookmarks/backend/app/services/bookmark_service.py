from datetime import datetime
from typing import Dict, Any, List, Optional, Tuple
from fastapi import BackgroundTasks
from app.repositories.bookmark_repository import bookmark_repository
from app.services.scraper_service import scraper_service
from app.services.tagging_service import tagging_service
from app.services.clustering_service import clustering_service
from app.core.exceptions import NotFoundException, ConflictException, ForbiddenException
from app.core.logging import logger

class BookmarkService:
    def create_bookmark(self, url: str, user_id: str, background_tasks: BackgroundTasks) -> Dict[str, Any]:
        # 1. Normalize URL & verify duplicate
        normalized_url = scraper_service.validate_and_normalize_url(url)
        existing = bookmark_repository.find_one({"user_id": user_id, "url": normalized_url})
        if existing:
            raise ConflictException("You have already bookmarked this website.")

        # 2. Insert initial placeholder document
        now = datetime.utcnow()
        bookmark_doc = {
            "user_id": user_id,
            "url": normalized_url,
            "original_url": url,
            "domain_name": scraper_service.validate_and_normalize_url(url).split("://")[1].split("/")[0],
            "title": "Processing Link...",
            "description": "The page is currently being analyzed by the automated scraper.",
            "content_snippet": "Analysis in progress...",
            "clean_text": "",
            "favicon": "",
            "og_image": "",
            "author": "Pending",
            "publication_date": None,
            "estimated_reading_time": 0,
            "word_count": 0,
            "content_length": 0,
            "detected_language": "en",
            "tags": ["processing"],
            "favorite_status": False,
            "archived_status": False,
            "read_status": "unread",
            "last_opened_time": None,
            "reading_progress_percentage": 0,
            "notes": "",
            "scraping_status": "pending",
            "scraping_error": None,
            "processing_status": "queued",
            "cluster_id": None,
            "created_at": now.isoformat() if hasattr(now, "isoformat") else now,
            "updated_at": now.isoformat() if hasattr(now, "isoformat") else now
        }

        bookmark_id = bookmark_repository.insert(bookmark_doc)
        bookmark = bookmark_repository.get_by_id(bookmark_id)

        # 3. Add scraping job to background task
        background_tasks.add_task(self.async_scrape_and_process, bookmark_id, normalized_url, user_id)
        
        logger.info(f"Queued background scraping pipeline for bookmark: {bookmark_id}")
        return bookmark

    def async_scrape_and_process(self, bookmark_id: str, url: str, user_id: str) -> None:
        logger.info(f"Starting background scrape task for bookmark {bookmark_id}")
        
        # Mark as processing
        bookmark_repository.update(bookmark_id, {
            "scraping_status": "processing",
            "processing_status": "processing",
            "updated_at": datetime.utcnow().isoformat() if hasattr(datetime, "isoformat") else datetime.utcnow()
        })

        try:
            # 1. Scraping
            metadata = scraper_service.scrape_url(url)
            
            # 2. Keyword Auto-Tagging
            tags = tagging_service.extract_tags(
                title=metadata["title"],
                description=metadata["description"],
                body_text=metadata["clean_text"]
            )
            
            # 3. Formulate update payload
            update_data = {
                "title": metadata["title"],
                "description": metadata["description"],
                "content_snippet": metadata["content_snippet"],
                "clean_text": metadata["clean_text"],
                "favicon": metadata["favicon"],
                "og_image": metadata["og_image"],
                "author": metadata["author"],
                "publication_date": metadata["publication_date"].isoformat() if metadata["publication_date"] else None,
                "estimated_reading_time": metadata["estimated_reading_time"],
                "word_count": metadata["word_count"],
                "content_length": metadata["content_length"],
                "detected_language": metadata["detected_language"],
                "tags": tags,
                "scraping_status": "completed",
                "scraping_error": None,
                "processing_status": "completed",
                "updated_at": datetime.utcnow().isoformat() if hasattr(datetime, "isoformat") else datetime.utcnow()
            }
            
            # Update bookmark metadata
            bookmark_repository.update(bookmark_id, update_data)
            
            # 4. Clustering assignment
            scraped_bookmark = bookmark_repository.get_by_id(bookmark_id)
            cluster_id = clustering_service.assign_cluster_to_bookmark(scraped_bookmark, user_id)
            bookmark_repository.update(bookmark_id, {"cluster_id": cluster_id})
            
            logger.info(f"Successfully processed bookmark {bookmark_id} with cluster {cluster_id}")
            
        except Exception as e:
            logger.error(f"Error in scraping background job: {str(e)}", exc_info=True)
            bookmark_repository.update(bookmark_id, {
                "scraping_status": "failed",
                "scraping_error": str(e),
                "processing_status": "failed",
                "tags": ["failed"],
                "updated_at": datetime.utcnow().isoformat() if hasattr(datetime, "isoformat") else datetime.utcnow()
            })

    def get_bookmark(self, bookmark_id: str, user_id: str) -> Dict[str, Any]:
        bookmark = bookmark_repository.get_by_id(bookmark_id)
        if not bookmark:
            raise NotFoundException("Bookmark not found.")
        if bookmark.get("user_id") != user_id:
            raise ForbiddenException("You do not have access to this bookmark.")
        return bookmark

    def update_bookmark(self, bookmark_id: str, user_id: str, updates: Dict[str, Any]) -> Dict[str, Any]:
        # Validate existence and ownership
        self.get_bookmark(bookmark_id, user_id)
        
        # Restrict update fields for security
        allowed_keys = {
            "title", "notes", "favorite_status", "archived_status", 
            "read_status", "reading_progress_percentage", "tags"
        }
        filtered_updates = {k: v for k, v in updates.items() if k in allowed_keys}
        filtered_updates["updated_at"] = datetime.utcnow().isoformat() if hasattr(datetime, "isoformat") else datetime.utcnow()
        
        if "read_status" in filtered_updates and filtered_updates["read_status"] == "reading":
            filtered_updates["last_opened_time"] = datetime.utcnow().isoformat() if hasattr(datetime, "isoformat") else datetime.utcnow()

        bookmark_repository.update(bookmark_id, filtered_updates)
        
        # Trigger dynamic re-clustering if tags changed
        if "tags" in filtered_updates:
            clustering_service.recluster_all_user_bookmarks(user_id)
            
        return self.get_bookmark(bookmark_id, user_id)

    def delete_bookmark(self, bookmark_id: str, user_id: str) -> bool:
        self.get_bookmark(bookmark_id, user_id)
        return bookmark_repository.delete(bookmark_id)

    def search_bookmarks(
        self,
        user_id: str,
        query: str = None,
        tags: List[str] = None,
        domain: str = None,
        favorite_status: bool = None,
        archived_status: bool = None,
        read_status: str = None,
        skip: int = 0,
        limit: int = 20
    ) -> Tuple[List[Dict[str, Any]], int]:
        return bookmark_repository.search_bookmarks(
            user_id=user_id,
            query=query,
            tags=tags,
            domain=domain,
            favorite_status=favorite_status,
            archived_status=archived_status,
            read_status=read_status,
            skip=skip,
            limit=limit
        )

    def get_dashboard_analytics(self, user_id: str) -> Dict[str, Any]:
        stats = bookmark_repository.get_dashboard_stats(user_id)
        tags = bookmark_repository.get_tag_analytics(user_id, limit=6)
        domains = bookmark_repository.get_domain_analytics(user_id, limit=6)
        timeline = bookmark_repository.get_activity_timeline(user_id, days=7)
        
        return {
            "stats": stats,
            "common_tags": tags,
            "common_domains": domains,
            "timeline": timeline
        }

    def get_topics(self, user_id: str) -> List[Dict[str, Any]]:
        return bookmark_repository.get_cluster_groups(user_id)

bookmark_service = BookmarkService()
