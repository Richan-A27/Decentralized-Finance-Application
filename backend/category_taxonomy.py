from typing import Optional


CANONICAL_CATEGORIES = [
    "Food & Drinks",
    "Shopping",
    "Bills",
    "Transport",
    "Medical",
    "Subscriptions",
    "Investment",
    "Transfers",
    "Income",
    "Cash",
    "Entertainment",
    "Other",
]


CATEGORY_ALIASES = {
    "groceries": "Food & Drinks",
    "dining out": "Food & Drinks",
    "food & drinks": "Food & Drinks",
    "food": "Food & Drinks",
    "restaurant": "Food & Drinks",
    "shopping": "Shopping",
    "rent": "Bills",
    "utilities": "Bills",
    "bill": "Bills",
    "bills": "Bills",
    "transportation": "Transport",
    "transport": "Transport",
    "travel": "Transport",
    "healthcare": "Medical",
    "medical": "Medical",
    "pharmacy": "Medical",
    "subscription": "Subscriptions",
    "subscriptions": "Subscriptions",
    "investment": "Investment",
    "investments": "Investment",
    "return": "Transfers",
    "self transfer": "Transfers",
    "transfers": "Transfers",
    "transfer": "Transfers",
    "salary": "Income",
    "pocket money": "Income",
    "interest": "Income",
    "income": "Income",
    "cash deposit": "Cash",
    "cash withdrawal": "Cash",
    "cash": "Cash",
    "entertainment": "Entertainment",
    "hidden charges": "Other",
    "others": "Other",
    "other": "Other",
}


def normalize_category(category: Optional[str]) -> str:
    cleaned = (category or "").strip()
    if not cleaned:
        return "Other"

    mapped = CATEGORY_ALIASES.get(cleaned.lower())
    return mapped or cleaned.title()
