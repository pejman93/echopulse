"""Fast, offline sentiment analysis for demos and graceful fallback.

This module avoids network calls and large model downloads. It uses a small
sentiment lexicon to estimate polarity, then delegates the richer emotion
category decision to the project's linguistic classifier.
"""

from __future__ import annotations

import re
from typing import Dict, List, Optional

from .advanced_classifier import AdvancedHopeSorrowClassifier


POSITIVE_WORDS = {
    "better", "calm", "confident", "delighted", "dream", "eager", "excited",
    "grateful", "grow", "happy", "heal", "hope", "joy", "learn", "love",
    "optimistic", "progress", "proud", "recover", "strong", "thankful",
    "thrilled", "wonderful",
}

NEGATIVE_WORDS = {
    "afraid", "angry", "anxious", "broken", "depressed", "destroyed", "fear",
    "gone", "grief", "hopeless", "hurt", "lonely", "loss", "lost", "miserable",
    "pain", "regret", "sad", "scared", "terrified", "tired", "unhappy",
    "worried",
}

NEGATIONS = {"not", "never", "no", "hardly", "without"}


class LocalSentimentAnalyzer:
    """Small deterministic analyzer suitable for local demos and tests."""

    def __init__(self) -> None:
        self.classifier = AdvancedHopeSorrowClassifier()

    @staticmethod
    def _sentiment_score(text: str) -> float:
        words = re.findall(r"[a-zA-Z']+", text.lower())
        if not words:
            return 0.0

        positive = 0.0
        negative = 0.0
        for index, word in enumerate(words):
            previous = words[max(0, index - 2):index]
            negated = any(item in NEGATIONS for item in previous)
            if word in POSITIVE_WORDS:
                negative += 1.0 if negated else 0.0
                positive += 0.0 if negated else 1.0
            elif word in NEGATIVE_WORDS:
                positive += 1.0 if negated else 0.0
                negative += 0.0 if negated else 1.0

        emotional_terms = positive + negative
        if emotional_terms == 0:
            return 0.0
        return max(-1.0, min(1.0, (positive - negative) / emotional_terms))

    @staticmethod
    def _label(score: float) -> str:
        if score >= 0.6:
            return "very_positive"
        if score >= 0.2:
            return "positive"
        if score <= -0.6:
            return "very_negative"
        if score <= -0.2:
            return "negative"
        return "neutral"

    def analyze(
        self,
        text: str,
        speaker_id: Optional[str] = None,
        context_window: Optional[List[str]] = None,
    ) -> Dict:
        clean_text = (text or "").strip()
        score = self._sentiment_score(clean_text)
        classification = self.classifier.classify_emotion(
            text=clean_text,
            sentiment_score=score,
            speaker_id=speaker_id or "local_demo",
            context_window=context_window,
        )

        return {
            "score": float(score),
            "label": self._label(score),
            "category": classification.category.value,
            "intensity": abs(float(score)),
            "confidence": float(classification.confidence),
            "classification_confidence": float(classification.confidence),
            "matched_patterns": [
                {
                    "pattern": pattern.description,
                    "weight": float(weight),
                    "category": pattern.category.value,
                }
                for pattern, weight in classification.matched_patterns
            ],
            "explanation": classification.explanation,
            "analysis_source": "local",
            "has_llm": False,
        }


_analyzer: Optional[LocalSentimentAnalyzer] = None


def analyze_sentiment_local(
    text: str,
    speaker_id: Optional[str] = None,
    context_window: Optional[List[str]] = None,
) -> Dict:
    global _analyzer
    if _analyzer is None:
        _analyzer = LocalSentimentAnalyzer()
    return _analyzer.analyze(text, speaker_id, context_window)
