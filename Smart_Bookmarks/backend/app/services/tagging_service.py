import re
from typing import List, Dict, Any
from app.core.logging import logger

class TaggingService:
    # Comprehensive set of common stop words
    STOP_WORDS = {
        "the", "a", "an", "and", "or", "but", "if", "then", "else", "when", "at", "by", "for", "with", "about", 
        "against", "between", "into", "through", "during", "before", "after", "above", "below", "to", "from", 
        "up", "down", "in", "out", "on", "off", "over", "under", "again", "further", "once", "here", "there", 
        "all", "any", "both", "each", "few", "more", "most", "other", "some", "such", "no", "nor", "not", "only", 
        "own", "same", "so", "than", "too", "very", "can", "will", "just", "should", "now", "i", "me", "my", 
        "we", "our", "you", "your", "he", "him", "his", "she", "her", "it", "its", "they", "them", "their", 
        "what", "which", "who", "whom", "this", "that", "these", "those", "am", "is", "are", "was", "were", 
        "be", "been", "being", "have", "has", "had", "having", "do", "does", "did", "doing", "would", "could", 
        "shouldn't", "wasn't", "weren't", "hasn't", "haven't", "hadn't", "doesn't", "don't", "didn't", "won't",
        "us", "use", "using", "used", "get", "make", "take", "go", "come", "see", "know", "how", "why", "where",
        "who", "what", "also", "many", "much", "some", "every", "all", "any", "one", "two", "three", "first",
        "new", "good", "great", "well", "like", "just", "time", "year", "people", "way", "day", "man", "thing"
    }

    def stem_word(self, word: str) -> str:
        word = word.lower().strip()
        if len(word) <= 3:
            return word
            
        # Basic Porter Stemmer suffix simplification rules
        if word.endswith("sses"):
            word = word[:-2]
        elif word.endswith("ies"):
            word = word[:-3] + "i"
        elif word.endswith("ss"):
            pass
        elif word.endswith("s") and not word.endswith("us") and not word.endswith("is") and not word.endswith("as"):
            word = word[:-1]
            
        if word.endswith("eed"):
            pass
        elif word.endswith("ing"):
            word = word[:-3]
            if word.endswith("at") or word.endswith("bl") or word.endswith("iz"):
                word += "e"
            elif len(word) > 1 and word[-1] == word[-2] and word[-1] not in ("l", "s", "z"):
                word = word[:-1]
        elif word.endswith("ed"):
            word = word[:-2]
            if word.endswith("at") or word.endswith("bl") or word.endswith("iz"):
                word += "e"
            elif len(word) > 1 and word[-1] == word[-2] and word[-1] not in ("l", "s", "z"):
                word = word[:-1]
            
        if word.endswith("er") and len(word) > 4:
            word = word[:-2]
            if len(word) > 1 and word[-1] == word[-2] and word[-1] not in ("l", "s", "z"):
                word = word[:-1]

        if word.endswith("tional"):
            word = word[:-6] + "tion"
        elif word.endswith("enci"):
            word = word[:-1] + "e"
        elif word.endswith("anci"):
            word = word[:-1] + "e"
        elif word.endswith("izer"):
            word = word[:-1]
        elif word.endswith("alli"):
            word = word[:-2]
        elif word.endswith("entli"):
            word = word[:-2]
        elif word.endswith("eli"):
            word = word[:-2]
        elif word.endswith("ousli"):
            word = word[:-2]
            
        return word

    def clean_and_tokenize(self, text: str) -> List[str]:
        if not text:
            return []
        # Replace non-alphabetic characters with spaces
        cleaned = re.sub(r'[^a-zA-Z\s]', ' ', text)
        words = cleaned.lower().split()
        # Filter stop words and short elements
        return [w for w in words if w not in self.STOP_WORDS and len(w) > 2]

    def extract_tags(self, title: str, description: str, body_text: str) -> List[str]:
        logger.info("Extracting auto-tags using token frequency and field importance.")
        
        # Tokenize each section
        title_tokens = self.clean_and_tokenize(title)
        desc_tokens = self.clean_and_tokenize(description)
        body_tokens = self.clean_and_tokenize(body_text)
        
        # Keep map of stem-to-original word to restore readable terms later
        stem_map = {}
        scores = {}
        
        # Process title tokens (highest weight: 10.0 per occurrence)
        for token in title_tokens:
            stem = self.stem_word(token)
            stem_map[stem] = stem_map.get(stem, token)
            scores[stem] = scores.get(stem, 0.0) + 10.0
            
        # Process description tokens (medium weight: 5.0 per occurrence)
        for token in desc_tokens:
            stem = self.stem_word(token)
            stem_map[stem] = stem_map.get(stem, token)
            scores[stem] = scores.get(stem, 0.0) + 5.0
            
        # Process body text tokens (base weight: 1.0 per occurrence)
        for token in body_tokens:
            stem = self.stem_word(token)
            stem_map[stem] = stem_map.get(stem, token)
            scores[stem] = scores.get(stem, 0.0) + 1.0
            
        if not scores:
            return ["general"]
            
        # Sort stems by their accumulated score
        sorted_stems = sorted(scores.items(), key=lambda x: x[1], reverse=True)
        
        # Pick top 5 stems, mapping them back to their original/readable representative word
        top_tags = []
        for stem, _ in sorted_stems:
            original_word = stem_map[stem]
            if original_word not in top_tags:
                top_tags.append(original_word.lower())
            if len(top_tags) >= 5:
                break
                
        # Ensure we always have at least one fallback tag
        if not top_tags:
            top_tags = ["general"]
            
        logger.info(f"Generated auto-tags: {top_tags}")
        return top_tags

tagging_service = TaggingService()
