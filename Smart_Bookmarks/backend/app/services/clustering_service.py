from typing import List, Dict, Any
from app.repositories.bookmark_repository import bookmark_repository
from app.services.tagging_service import tagging_service
from app.core.logging import logger

class ClusteringService:
    SIMILARITY_THRESHOLD = 0.20  # Minimum Jaccard overlap to join an existing topic cluster

    def _get_bookmark_terms(self, bookmark: Dict[str, Any]) -> set:
        tags = set(t.lower() for t in bookmark.get("tags", []))
        title_tokens = set(tagging_service.clean_and_tokenize(bookmark.get("title", "")))
        desc_tokens = set(tagging_service.clean_and_tokenize(bookmark.get("description", "")))
        return tags | title_tokens | desc_tokens

    def assign_cluster_to_bookmark(self, bookmark: Dict[str, Any], user_id: str) -> str:
        logger.info(f"Computing topic cluster for bookmark: {bookmark.get('title')}")
        
        # 1. Fetch user bookmarks
        bookmarks = bookmark_repository.find({"user_id": user_id, "id": {"$ne": bookmark.get("id")}})
        if not bookmarks:
            # First bookmark: Create a new cluster named after its primary tag
            primary_tag = bookmark.get("tags", ["general"])[0]
            cluster_id = f"topic_{primary_tag.lower()}"
            logger.info(f"No existing bookmarks. Assigned to first cluster: {cluster_id}")
            return cluster_id

        # 2. Group existing bookmarks by cluster_id
        clusters_map = {}
        for b in bookmarks:
            cid = b.get("cluster_id")
            if cid:
                if cid not in clusters_map:
                    clusters_map[cid] = []
                clusters_map[cid].append(b)

        if not clusters_map:
            # Fallback if no bookmarks have clusters yet
            primary_tag = bookmark.get("tags", ["general"])[0]
            return f"topic_{primary_tag.lower()}"

        # 3. Calculate Jaccard Similarity against each cluster
        new_terms = self._get_bookmark_terms(bookmark)
        if not new_terms:
            return "topic_general"

        best_cluster = None
        best_score = 0.0

        for cid, cluster_bookmarks in clusters_map.items():
            # Aggregate all unique terms in this cluster
            cluster_terms = set()
            for cb in cluster_bookmarks:
                cluster_terms.update(self._get_bookmark_terms(cb))
                
            if not cluster_terms:
                continue
                
            intersection = len(new_terms & cluster_terms)
            union = len(new_terms | cluster_terms)
            similarity = intersection / union if union > 0 else 0.0
            
            if similarity > best_score:
                best_score = similarity
                best_cluster = cid

        # 4. If similar enough, join the cluster. Otherwise spawn a new one.
        if best_cluster and best_score >= self.SIMILARITY_THRESHOLD:
            logger.info(f"Assigned bookmark to cluster '{best_cluster}' with similarity score {best_score:.3f}")
            return best_cluster
        else:
            primary_tag = bookmark.get("tags", ["general"])[0]
            new_cluster = f"topic_{primary_tag.lower()}"
            logger.info(f"Similarity {best_score:.3f} below threshold. Creating new cluster '{new_cluster}'")
            return new_cluster

    def recluster_all_user_bookmarks(self, user_id: str) -> None:
        logger.info(f"Triggering global re-clustering check for user: {user_id}")
        bookmarks = bookmark_repository.find({"user_id": user_id})
        if not bookmarks:
            return

        # Sort bookmarks by date oldest first to build clusters sequentially
        def get_date(x):
            c = x.get("created_at")
            return datetime.fromisoformat(c) if isinstance(c, str) else c or datetime.min
        bookmarks.sort(key=get_date)

        clusters = [] # List of dicts: {"cluster_id": str, "terms": set, "bookmarks": list}

        for b in bookmarks:
            b_terms = self._get_bookmark_terms(b)
            assigned = False
            best_idx = -1
            best_score = 0.0

            for idx, cluster in enumerate(clusters):
                intersection = len(b_terms & cluster["terms"])
                union = len(b_terms | cluster["terms"])
                sim = intersection / union if union > 0 else 0.0
                if sim > best_score:
                    best_score = sim
                    best_idx = idx

            if best_idx != -1 and best_score >= self.SIMILARITY_THRESHOLD:
                clusters[best_idx]["bookmarks"].append(b)
                clusters[best_idx]["terms"].update(b_terms)
            else:
                primary_tag = b.get("tags", ["general"])[0]
                cluster_id = f"topic_{primary_tag.lower()}"
                clusters.append({
                    "cluster_id": cluster_id,
                    "terms": set(b_terms),
                    "bookmarks": [b]
                })

        # Update database with new assignments
        for cluster in clusters:
            # Determine dominant tag in this cluster to name it
            tag_counts = {}
            for cb in cluster["bookmarks"]:
                for tag in cb.get("tags", []):
                    tag_counts[tag] = tag_counts.get(tag, 0) + 1
                    
            if tag_counts:
                dominant_tag = sorted(tag_counts.items(), key=lambda x: x[1], reverse=True)[0][0]
                final_cluster_id = f"topic_{dominant_tag.lower()}"
            else:
                final_cluster_id = cluster["cluster_id"]

            for cb in cluster["bookmarks"]:
                bookmark_repository.update(cb["id"], {"cluster_id": final_cluster_id})
                
        logger.info(f"Re-clustering completed. Organized {len(bookmarks)} reads into {len(clusters)} topic clusters.")

clustering_service = ClusteringService()
