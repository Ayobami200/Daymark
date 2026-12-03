"""Zero-cost rule-based journal categorization and tag suggestions."""

CATEGORY_KEYWORDS: list[tuple[str, tuple[str, ...]]] = [
    ("gratitude", ("grateful", "thankful", "blessed", "appreciate", "gratitude")),
    ("lesson_learned", ("learned", "realized", "lesson", "mistake", "insight")),
    ("achievement", ("finished", "completed", "achieved", "accomplished", "proud", "shipped")),
    ("challenge", ("struggled", "difficult", "hard", "challenge", "frustrated", "anxious")),
    ("idea", ("idea", "what if", "brainstorm", "concept", "build", "project")),
    ("memorable_moment", ("memorable", "unforgettable", "special", "milestone", "celebrated")),
    ("personal_reflection", ("reflect", "reflection", "thinking about", "wonder", "feel")),
]


def suggest_category(text: str) -> str:
    """Infer a sensible default category from entry text without external AI."""
    lowered = text.lower()
    for category, keywords in CATEGORY_KEYWORDS:
        if any(kw in lowered for kw in keywords):
            return category
    return "daily_experience"
