from app.repositories.base import BaseRepository
from bson import ObjectId
from datetime import datetime, timedelta
from typing import List, Dict, Any, Tuple
from app.core.database import is_mock_db
from app.core.logging import logger

class BookmarkRepository(BaseRepository):
    def __init__(self):
        super().__init__("bookmarks")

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
        limit: int = 20,
        sort_by: str = "created_at",
        sort_desc: bool = True
    ) -> Tuple[List[Dict[str, Any]], int]:
        
        # Build filter query
        filter_query = {"user_id": user_id}
        
        if favorite_status is not None:
            filter_query["favorite_status"] = favorite_status
        if archived_status is not None:
            filter_query["archived_status"] = archived_status
        if read_status is not None:
            filter_query["read_status"] = read_status
        if domain:
            filter_query["domain_name"] = domain.strip().lower()
        if tags:
            # Match documents that have all specified tags
            filter_query["tags"] = {"$all": tags}
            
        now = datetime.utcnow()
        
        if is_mock_db:
            # Python-based search fallback
            self.collection._load()
            all_docs = []
            for doc in self.collection.data.values():
                if doc.get("user_id") != user_id:
                    continue
                if favorite_status is not None and doc.get("favorite_status") != favorite_status:
                    continue
                if archived_status is not None and doc.get("archived_status") != archived_status:
                    continue
                if read_status is not None and doc.get("read_status") != read_status:
                    continue
                if domain and doc.get("domain_name") != domain.strip().lower():
                    continue
                if tags and not all(t in doc.get("tags", []) for t in tags):
                    continue
                
                # Free text keyword search
                score = 0.0
                if query:
                    q = query.lower()
                    title = doc.get("title", "").lower()
                    desc = doc.get("description", "").lower()
                    content = doc.get("clean_text", "").lower()
                    doc_tags = [t.lower() for t in doc.get("tags", [])]
                    
                    if q in title:
                        score += 10.0
                    if any(q in t for t in doc_tags):
                        score += 5.0
                    if q in desc:
                        score += 3.0
                    if q in content:
                        score += 1.0
                        
                    if score == 0.0:
                        # Skip if query does not match any field
                        continue
                        
                doc_copy = dict(doc)
                doc_copy["score"] = score
                all_docs.append(doc_copy)
                
            total_count = len(all_docs)
            
            # Sort
            if query:
                all_docs.sort(key=lambda x: x.get("score", 0), reverse=True)
            else:
                # Default sorting by requested field
                def get_val(x):
                    v = x.get(sort_by)
                    if isinstance(v, str):
                        try:
                            return datetime.fromisoformat(v)
                        except Exception:
                            return v
                    return v or datetime.min
                all_docs.sort(key=get_val, reverse=sort_desc)
                
            sliced = all_docs[skip:skip+limit]
            return [self._normalize_id(d) for d in sliced], total_count
            
        else:
            # MongoDB search implementation
            projection = {}
            sort_expression = []
            
            if query:
                # Text search
                filter_query["$text"] = {"$search": query}
                projection = {"score": {"$meta": "textScore"}}
                sort_expression = [("score", {"$meta": "textScore"})]
            else:
                direction = -1 if sort_desc else 1
                sort_expression = [(sort_by, direction)]
                
            cursor = self.collection.find(filter_query, projection)
            if sort_expression:
                cursor = cursor.sort(sort_expression)
                
            total_count = self.collection.count_documents(filter_query)
            cursor = cursor.skip(skip).limit(limit)
            
            results = [self._normalize_id(doc) for doc in cursor]
            return results, total_count

    def get_dashboard_stats(self, user_id: str) -> Dict[str, Any]:
        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        
        if is_mock_db:
            self.collection._load()
            total = 0
            favorites = 0
            archived = 0
            unread = 0
            added_today = 0
            
            for doc in self.collection.data.values():
                if doc.get("user_id") != user_id:
                    continue
                total += 1
                if doc.get("favorite_status"):
                    favorites += 1
                if doc.get("archived_status"):
                    archived += 1
                if doc.get("read_status") == "unread":
                    unread += 1
                
                created = doc.get("created_at")
                if created:
                    if isinstance(created, str):
                        created = datetime.fromisoformat(created)
                    if created >= today_start:
                        added_today += 1
                        
            return {
                "total_bookmarks": total,
                "added_today": added_today,
                "unread_articles": unread,
                "favorite_articles": favorites,
                "archived_articles": archived
            }
        else:
            # MongoDB Aggregations
            total = self.collection.count_documents({"user_id": user_id})
            favorites = self.collection.count_documents({"user_id": user_id, "favorite_status": True})
            archived = self.collection.count_documents({"user_id": user_id, "archived_status": True})
            unread = self.collection.count_documents({"user_id": user_id, "read_status": "unread"})
            added_today = self.collection.count_documents({
                "user_id": user_id,
                "created_at": {"$gte": today_start}
            })
            
            return {
                "total_bookmarks": total,
                "added_today": added_today,
                "unread_articles": unread,
                "favorite_articles": favorites,
                "archived_articles": archived
            }

    def get_tag_analytics(self, user_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        if is_mock_db:
            self.collection._load()
            tag_counts = {}
            for doc in self.collection.data.values():
                if doc.get("user_id") != user_id:
                    continue
                for tag in doc.get("tags", []):
                    tag_counts[tag] = tag_counts.get(tag, 0) + 1
            sorted_tags = sorted(tag_counts.items(), key=lambda x: x[1], reverse=True)[:limit]
            return [{"tag": t, "count": c} for t, c in sorted_tags]
        else:
            pipeline = [
                {"$match": {"user_id": user_id}},
                {"$unwind": "$tags"},
                {"$group": {"_id": "$tags", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}},
                {"$limit": limit},
                {"$project": {"_id": 0, "tag": "$_id", "count": 1}}
            ]
            return list(self.collection.aggregate(pipeline))

    def get_domain_analytics(self, user_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        if is_mock_db:
            self.collection._load()
            domain_counts = {}
            for doc in self.collection.data.values():
                if doc.get("user_id") != user_id:
                    continue
                domain = doc.get("domain_name")
                if domain:
                    domain_counts[domain] = domain_counts.get(domain, 0) + 1
            sorted_domains = sorted(domain_counts.items(), key=lambda x: x[1], reverse=True)[:limit]
            return [{"domain": d, "count": c} for d, c in sorted_domains]
        else:
            pipeline = [
                {"$match": {"user_id": user_id, "domain_name": {"$ne": None}}},
                {"$group": {"_id": "$domain_name", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}},
                {"$limit": limit},
                {"$project": {"_id": 0, "domain": "$_id", "count": 1}}
            ]
            return list(self.collection.aggregate(pipeline))

    def get_activity_timeline(self, user_id: str, days: int = 7) -> List[Dict[str, Any]]:
        start_date = datetime.utcnow() - timedelta(days=days-1)
        start_date = start_date.replace(hour=0, minute=0, second=0, microsecond=0)
        
        dates_list = [(start_date + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(days)]
        
        activity = {d: 0 for d in dates_list}
        
        if is_mock_db:
            self.collection._load()
            for doc in self.collection.data.values():
                if doc.get("user_id") != user_id:
                    continue
                created = doc.get("created_at")
                if created:
                    if isinstance(created, str):
                        created = datetime.fromisoformat(created)
                    date_str = created.strftime("%Y-%m-%d")
                    if date_str in activity:
                        activity[date_str] += 1
        else:
            pipeline = [
                {
                    "$match": {
                        "user_id": user_id,
                        "created_at": {"$gte": start_date}
                    }
                },
                {
                    "$group": {
                        "_id": {
                            "$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}
                        },
                        "count": {"$sum": 1}
                    }
                }
            ]
            results = self.collection.aggregate(pipeline)
            for r in results:
                date_str = r.get("_id")
                if date_str in activity:
                    activity[date_str] = r.get("count", 0)
                    
        return [{"date": d, "count": activity[d]} for d in dates_list]

    def get_cluster_groups(self, user_id: str) -> List[Dict[str, Any]]:
        # Groups bookmarks by cluster_id, returning a list of topics with titles
        if is_mock_db:
            self.collection._load()
            clusters = {}
            for doc in self.collection.data.values():
                if doc.get("user_id") != user_id:
                    continue
                cid = doc.get("cluster_id") or "Unsorted"
                if cid not in clusters:
                    clusters[cid] = []
                clusters[cid].append(self._normalize_id(doc))
            return [{"cluster_id": cid, "bookmarks": bmarks, "count": len(bmarks)} for cid, bmarks in clusters.items()]
        else:
            pipeline = [
                {"$match": {"user_id": user_id}},
                {
                    "$group": {
                        "_id": {"$ifNull": ["$cluster_id", "Unsorted"]},
                        "bookmarks": {"$push": {
                            "id": {"$toString": "$_id"},
                            "title": "$title",
                            "url": "$url",
                            "tags": "$tags",
                            "description": "$description",
                            "read_status": "$read_status",
                            "favorite_status": "$favorite_status",
                            "created_at": "$created_at"
                        }},
                        "count": {"$sum": 1}
                    }
                },
                {"$project": {"_id": 0, "cluster_id": "$_id", "bookmarks": 1, "count": 1}}
            ]
            return list(self.collection.aggregate(pipeline))

bookmark_repository = BookmarkRepository()
