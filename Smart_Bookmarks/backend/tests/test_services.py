import pytest
from datetime import datetime
from app.services.scraper_service import scraper_service
from app.services.tagging_service import tagging_service
from app.services.clustering_service import clustering_service
from app.services.session_service import session_service
from app.repositories.bookmark_repository import bookmark_repository
from app.core.exceptions import ValidationException

def test_url_validation_and_normalization():
    # Test tracking params removal
    url = "https://www.github.com/google/gemini?utm_source=news&fbclid=123#fragment"
    normalized = scraper_service.validate_and_normalize_url(url)
    assert normalized == "https://www.github.com/google/gemini"
    
    # Test invalid scheme
    with pytest.raises(ValidationException):
        scraper_service.validate_and_normalize_url("ftp://ftp.example.com")

def test_stemming_and_tagging():
    # Test custom stemmer
    assert tagging_service.stem_word("programming") == "program"
    assert tagging_service.stem_word("programmers") == "program"
    assert tagging_service.stem_word("categories") == "categori"
    
    # Test auto-tagging importance scores
    title = "Advanced JavaScript Programming"
    desc = "A comprehensive article about JS web development and JavaScript coding structures."
    body = "Javascript is a high-level, interpreted programming language. We write javascript code for browsers."
    
    tags = tagging_service.extract_tags(title, desc, body)
    assert "javascript" in tags
    assert len(tags) <= 5

def test_jaccard_clustering():
    # Test Leader Clustering
    bookmark_a = {"title": "Python Programming Guide", "tags": ["python", "code"], "description": "Intro to python coding."}
    bookmark_b = {"title": "FastAPI Web Apps", "tags": ["python", "fastapi", "code"], "description": "Python fastapi APIs."}
    bookmark_c = {"title": "JavaScript UI Tutorials", "tags": ["javascript", "react"], "description": "React components."}
    
    terms_a = clustering_service._get_bookmark_terms(bookmark_a)
    terms_b = clustering_service._get_bookmark_terms(bookmark_b)
    terms_c = clustering_service._get_bookmark_terms(bookmark_c)
    
    # Python A & B should have high overlap similarity
    sim_ab = len(terms_a & terms_b) / len(terms_a | terms_b)
    # Python A & JS C should have zero or low overlap
    sim_ac = len(terms_a & terms_c) / len(terms_a | terms_c)
    
    assert sim_ab > sim_ac
    assert sim_ab >= clustering_service.SIMILARITY_THRESHOLD

def test_user_agent_parsing():
    ua_str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    parsed = session_service.parse_user_agent(ua_str)
    assert parsed["browser"].startswith("Chrome")
    assert "Windows" in parsed["os"]
