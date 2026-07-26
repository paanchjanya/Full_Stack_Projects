import requests
import re
from urllib.parse import urlparse, urlunparse, parse_qsl, urlencode
from bs4 import BeautifulSoup
from datetime import datetime
from typing import Dict, Any, Optional
from app.core.logging import logger
from app.core.exceptions import ValidationException

class ScraperService:
    # Rotate common user agents to prevent blockages
    USER_AGENTS = [
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0",
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1"
    ]

    # Standard tracking parameters to strip for canonical normalization
    TRACKING_PARAMS = {
        "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id",
        "fbclid", "gclid", "dclid", "msclkid", "ref", "mc_cid", "mc_eid"
    }

    def validate_and_normalize_url(self, url: str) -> str:
        if not url:
            raise ValidationException("URL cannot be empty.")
            
        parsed = urlparse(url.strip())
        
        # 1. Scheme Check
        if parsed.scheme not in ("http", "https"):
            raise ValidationException("Invalid URL protocol. Only HTTP and HTTPS are supported.")
            
        # 2. Network Location Check
        if not parsed.netloc:
            raise ValidationException("Invalid domain destination.")
            
        # 3. Strip Tracking Parameters
        if parsed.query:
            query_params = parse_qsl(parsed.query)
            clean_query = [(k, v) for k, v in query_params if k.lower() not in self.TRACKING_PARAMS]
            query_str = urlencode(clean_query)
        else:
            query_str = ""
            
        # Re-assemble URL without fragment or tracking query params
        normalized = urlunparse((
            parsed.scheme,
            parsed.netloc.lower(),
            parsed.path,
            parsed.params,
            query_str,
            "" # Fragment removed
        ))
        
        return normalized

    def scrape_url(self, url: str) -> Dict[str, Any]:
        normalized_url = self.validate_and_normalize_url(url)
        parsed_url = urlparse(normalized_url)
        domain = parsed_url.netloc
        
        logger.info(f"Initiating scrape for: {normalized_url}")
        
        headers = {
            "User-Agent": self.USER_AGENTS[hash(normalized_url) % len(self.USER_AGENTS)],
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5"
        }
        
        # 1. Download Content
        try:
            # Enforce 8-second connection timeout
            response = requests.get(normalized_url, headers=headers, timeout=8, allow_redirects=True)
            response.raise_for_status()
        except requests.RequestException as e:
            logger.error(f"HTTP request failed for {normalized_url}: {str(e)}")
            raise ValidationException(f"Failed to reach the website. Error: {type(e).__name__}")
            
        # 2. Verify Content Type
        content_type = response.headers.get("Content-Type", "")
        if "text/html" not in content_type and "application/xhtml+xml" not in content_type:
            logger.warning(f"Rejected non-HTML content type {content_type} for {normalized_url}")
            raise ValidationException("Only standard HTML web pages can be scraped.")
            
        html_content = response.text
        soup = BeautifulSoup(html_content, "html.parser")
        
        # 3. Clean page elements to isolate real article text
        for tag in soup(["script", "style", "nav", "footer", "header", "aside", "form", "iframe"]):
            tag.decompose()
            
        # 4. Extract Title
        title = ""
        og_title = soup.find("meta", property="og:title")
        if og_title and og_title.get("content"):
            title = og_title["content"].strip()
        else:
            title_tag = soup.find("title")
            title = title_tag.string.strip() if title_tag and title_tag.string else "Untitled Page"
            
        # 5. Extract Description
        description = ""
        og_desc = soup.find("meta", property="og:description")
        if og_desc and og_desc.get("content"):
            description = og_desc["content"].strip()
        else:
            meta_desc = soup.find("meta", attrs={"name": "description"})
            if meta_desc and meta_desc.get("content"):
                description = meta_desc["content"].strip()
                
        # 6. Extract Open Graph Image
        og_image = ""
        og_img_tag = soup.find("meta", property="og:image")
        if og_img_tag and og_img_tag.get("content"):
            og_image = og_img_tag["content"].strip()
            
        # 7. Extract Favicon
        favicon = ""
        icon_tags = soup.find_all("link", rel=lambda x: x and "icon" in x.lower())
        if icon_tags:
            # Sort by sizes if available or pick the first
            favicon_path = icon_tags[0].get("href", "")
            if favicon_path:
                if favicon_path.startswith("http"):
                    favicon = favicon_path
                else:
                    # Combine domain with relative path
                    base_url = f"{parsed_url.scheme}://{parsed_url.netloc}"
                    if favicon_path.startswith("/"):
                        favicon = f"{base_url}{favicon_path}"
                    else:
                        favicon = f"{base_url}/{favicon_path}"
        if not favicon:
            # Fallback to standard favicon.ico location
            favicon = f"{parsed_url.scheme}://{parsed_url.netloc}/favicon.ico"
            
        # 8. Extract Author
        author = "Unknown"
        author_meta = (
            soup.find("meta", attrs={"name": "author"}) or
            soup.find("meta", property="article:author") or
            soup.find("meta", attrs={"name": "twitter:creator"})
        )
        if author_meta and author_meta.get("content"):
            author = author_meta["content"].strip()
        else:
            # Basic span class author lookups
            author_span = soup.find(class_=re.compile("author|byline|writer", re.I))
            if author_span and author_span.text:
                author = author_span.text.strip()
                
        # 9. Extract Publication Date
        pub_date = None
        pub_meta = (
            soup.find("meta", property="article:published_time") or
            soup.find("meta", attrs={"property": "datePublished"}) or
            soup.find("meta", attrs={"name": "dcterms.created"})
        )
        if pub_meta and pub_meta.get("content"):
            try:
                # ISO datetime parsing
                pub_date = datetime.fromisoformat(pub_meta["content"].strip().replace("Z", "+00:00"))
            except Exception:
                pass
                
        # 10. Extract Clean Body Text
        # Find paragraphs inside primary elements
        body_elements = soup.find_all(["p", "h1", "h2", "h3", "h4", "article"])
        text_blocks = []
        for elem in body_elements:
            t = elem.get_text().strip()
            if len(t) > 30: # Only retain substantial sentences
                text_blocks.append(t)
                
        clean_text = "\n\n".join(text_blocks)
        if not clean_text:
            clean_text = soup.get_text(separator="\n").strip()
            
        # Remove extra whitespace
        clean_text = re.sub(r'\n{3,}', '\n\n', clean_text)
        
        # 11. Language Detection
        detected_lang = "en"
        html_tag = soup.find("html")
        if html_tag and html_tag.get("lang"):
            detected_lang = html_tag["lang"].split("-")[0].strip().lower()
            
        # 12. Calculate Word Count & Reading Time
        word_count = len(clean_text.split())
        reading_time = max(1, int(word_count / 200)) # ~200 WPM
        
        return {
            "url": normalized_url,
            "original_url": url,
            "domain_name": domain,
            "title": title[:200], # Cap title length
            "description": description[:500], # Cap desc
            "content_snippet": clean_text[:400] + "..." if len(clean_text) > 400 else clean_text,
            "clean_text": clean_text,
            "favicon": favicon,
            "og_image": og_image,
            "author": author[:100],
            "publication_date": pub_date,
            "estimated_reading_time": reading_time,
            "word_count": word_count,
            "content_length": len(clean_text),
            "detected_language": detected_lang,
            "scraping_timestamp": datetime.utcnow()
        }

scraper_service = ScraperService()
