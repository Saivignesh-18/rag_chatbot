"""Rule-based intent detection.

Classifies a query as:
  * a basic conversational intent that needs NO retrieval
      - GREETING, GRATITUDE, GOODBYE, HELP, ACK (acknowledgement)
      - POSITIVE_FEEDBACK                (context-gated: only with history)
  * a context-dependent intent that needs history + the RAG pipeline
      - NEGATIVE_FEEDBACK, FOLLOWUP, CLARIFICATION   (context-gated)
  * GENERAL - a real document question that goes straight to RAG.

Robustness for everyday chat (so the demo never refuses a "thanks"):
  * leading/trailing FILLER is stripped first, so "ok thank you", "alright
    thanks bro" still map to GRATITUDE and "ok", "cool", "got it" map to ACK;
  * gratitude is also detected whenever a thank-token is present and the rest of
    the message is just politeness words ("thank you so much", "thanks a lot");
  * a fuzzy pass catches short typos the speller may mangle ("thank tou",
    "helloo", "byee").

Still conservative: a real document question that merely contains a greeting word
is never treated as small talk, and feedback / follow-up / clarification are only
considered mid-conversation (``has_history``).
"""
from __future__ import annotations

import re
from enum import Enum

from app.nlp.fuzzy import best_match


class Intent(str, Enum):
    GREETING = "greeting"
    GRATITUDE = "gratitude"
    GOODBYE = "goodbye"
    HELP = "help"
    ACK = "acknowledgement"
    POSITIVE_FEEDBACK = "positive_feedback"
    NEGATIVE_FEEDBACK = "negative_feedback"
    FOLLOWUP = "followup"
    CLARIFICATION = "clarification"
    GENERAL = "general"


# Whole-message canonical phrases that map to a basic conversational intent.
_INTENT_PHRASES: dict[Intent, frozenset[str]] = {
    Intent.GREETING: frozenset(
        {
            "hi", "hii", "hiii", "hey", "heyy", "heya", "hiya", "yo", "sup",
            "hello", "helloo", "helo", "hlo", "heloo", "hallo",
            "hi there", "hey there", "hello there",
            "good morning", "good afternoon", "good evening", "good day",
            "greetings", "howdy", "hola", "namaste",
        }
    ),
    Intent.GRATITUDE: frozenset(
        {
            "thanks", "thank you", "thank u", "thankyou", "thx", "thnx", "tnx",
            "thnks", "thanx", "thankz", "ty", "tysm", "thanks a lot",
            "thank you so much", "thanks so much", "many thanks",
            "much appreciated", "appreciate it", "cheers",
        }
    ),
    Intent.GOODBYE: frozenset(
        {
            "bye", "byee", "byeee", "goodbye", "good bye", "bye bye", "see you",
            "see ya", "see you later", "cya", "take care", "catch you later",
            "talk later",
        }
    ),
    Intent.HELP: frozenset(
        {
            "help", "help me", "what can you do", "what do you do",
            "what can you help with", "how can you help", "how do you work",
            "how does this work", "what is this", "who are you",
            "what can i ask", "what can i ask you",
        }
    ),
}

# Leading words that carry no intent on their own and can be stripped.
_LEADING_FILLER = frozenset(
    {
        "ok", "okay", "okey", "okk", "oky", "k", "kk", "kay", "alright",
        "allright", "aight", "cool", "fine", "sure", "well", "so", "hmm", "oh",
        "ah", "um", "uh", "yeah", "yep", "yup", "ya", "now", "then", "and", "right",
    }
)
_TRAILING_FILLER = frozenset(
    {
        "please", "pls", "plz", "now", "then", "bro", "dude", "man", "buddy",
        "mate", "sir", "maam", "ok", "okay", "k", "cool", "alright", "right",
        "yeah", "yep",
    }
)

# Acknowledgement messages -> a short, friendly canned reply (no RAG).
_ACK = frozenset(
    {
        "ok", "okay", "okey", "okk", "oky", "k", "kk", "kay", "alright",
        "allright", "aight", "cool", "fine", "sure", "right", "got it", "gotit",
        "noted", "done", "understood", "makes sense", "sounds good", "okey dokey",
        "alright then", "cool cool", "ok cool",
    }
)

# Tokens that indicate gratitude.
_THANKS_TOKENS = frozenset(
    {
        "thank", "thanks", "thankyou", "thanku", "thanx", "thankz", "thnks",
        "thnx", "tnx", "thx", "ty", "tysm",
    }
)
# Politeness words allowed to surround a thank-token and still count as gratitude.
_GRAT_REMAINDER_OK = frozenset(
    {
        "you", "u", "yo", "a", "lot", "lots", "alot", "so", "much", "very",
        "really", "man", "bro", "dude", "buddy", "mate", "for", "that", "this",
        "it", "all", "heaps", "ton", "tons", "again", "friend", "sir", "maam",
        "everything", "the", "help", "your", "yourself",
    }
)

# Context-gated feedback phrases (only meaningful mid-conversation).
_POSITIVE_FEEDBACK = frozenset(
    {
        "good", "great", "awesome", "perfect", "nice", "excellent", "cool",
        "helpful", "very helpful", "that helps", "that helped", "well done",
        "amazing", "brilliant", "good job", "super", "fantastic", "wonderful",
        "good answer", "nice answer", "love it", "exactly", "thats helpful",
        "that is helpful", "ok good", "okay good", "great answer", "spot on",
    }
)
_NEGATIVE_FEEDBACK = frozenset(
    {
        "wrong", "incorrect", "unhelpful", "bad", "nope", "not right",
        "not correct", "wrong answer", "bad answer", "explain again",
        "explain it again", "try again", "that is wrong", "thats wrong",
        "this is wrong", "that's wrong",
    }
)
_NEGATIVE_SUBSTR = (
    "not helpful", "not what i asked", "not what i meant", "does not help",
    "doesnt help", "not correct", "not right", "wrong answer",
)

# Continuation follow-ups that carry no new topic.
_FOLLOWUP_EXACT = frozenset(
    {
        "tell me more", "more", "more details", "more detail", "explain that",
        "explain it", "elaborate", "can you elaborate", "please elaborate",
        "go on", "continue", "say more", "in detail", "explain in detail",
        "more info", "more information", "expand", "expand on that", "details",
        "what did you mention earlier", "what you mentioned earlier",
        "what did you say earlier", "give me another example", "another example",
        "one more example", "again", "say it again", "once more",
    }
)
_FOLLOWUP_PREFIX_RE = re.compile(
    r"^(what about|how about|what of|and|also|tell me more|then what about)\b",
    re.IGNORECASE,
)

_CLARIFICATION = frozenset(
    {
        "what do you mean", "what does that mean", "clarify", "can you clarify",
        "please clarify", "i dont understand", "didnt understand",
        "i didnt understand", "what", "huh", "come again", "i am confused",
        "im confused", "not clear", "confusing", "meaning",
    }
)

_MAX_INTENT_WORDS = 5
_MAX_GRATITUDE_WORDS = 8
_MAX_FEEDBACK_WORDS = 6

_NON_ALNUM_RE = re.compile(r"[^a-z0-9\s]")
_WHITESPACE_RE = re.compile(r"\s+")
_FEEDBACK_FUZZY_CUTOFF = 90.0
_BASIC_FUZZY_CUTOFF = 85.0


def _canonical(text: str) -> str:
    """Lowercase, strip punctuation/symbols, and collapse whitespace."""
    text = (text or "").lower()
    text = _NON_ALNUM_RE.sub(" ", text)
    return _WHITESPACE_RE.sub(" ", text).strip()


def _strip_filler(words: list[str]) -> list[str]:
    out = list(words)
    while out and out[0] in _LEADING_FILLER:
        out.pop(0)
    while out and out[-1] in _TRAILING_FILLER:
        out.pop()
    return out


def _is_gratitude(words: list[str]) -> bool:
    if not any(w in _THANKS_TOKENS for w in words):
        return False
    remainder = [
        w
        for w in words
        if w not in _THANKS_TOKENS and w not in _LEADING_FILLER and w not in _TRAILING_FILLER
    ]
    return all(w in _GRAT_REMAINDER_OK for w in remainder)


def _fuzzy_basic(text: str) -> Intent | None:
    """Closest basic conversational intent for a short, typo'd message."""
    best_intent: Intent | None = None
    best_score = 0.0
    for intent, phrases in _INTENT_PHRASES.items():
        hit = best_match(text, phrases, score_cutoff=_BASIC_FUZZY_CUTOFF)
        if hit is not None and hit[1] > best_score:
            best_score = hit[1]
            best_intent = intent
    return best_intent


def _is_positive_feedback(canon: str, words: list[str]) -> bool:
    if canon in _POSITIVE_FEEDBACK:
        return True
    if len(words) <= 3:
        return best_match(canon, _POSITIVE_FEEDBACK, score_cutoff=_FEEDBACK_FUZZY_CUTOFF) is not None
    return False


def _is_negative_feedback(canon: str) -> bool:
    if canon in _NEGATIVE_FEEDBACK:
        return True
    return any(phrase in canon for phrase in _NEGATIVE_SUBSTR)


def _is_followup(canon: str) -> bool:
    if canon in _FOLLOWUP_EXACT:
        return True
    return bool(_FOLLOWUP_PREFIX_RE.match(canon))


def detect_intent(text: str, *, has_history: bool = False) -> Intent:
    """Return the detected :class:`Intent` for ``text``.

    ``has_history`` gates feedback / follow-up / clarification to mid-conversation
    use. The one-argument call preserves the original greeting/gratitude/goodbye/
    help/general behaviour.
    """
    canon = _canonical(text)
    if not canon:
        return Intent.GENERAL
    words = canon.split()
    core = _strip_filler(words)
    core_str = " ".join(core)

    # 1) Exact phrase match on the whole message OR its filler-stripped core, so
    #    "ok thank you" -> "thank you" -> GRATITUDE, "ok hi" -> "hi" -> GREETING.
    if len(words) <= _MAX_INTENT_WORDS:
        for intent, phrases in _INTENT_PHRASES.items():
            if canon in phrases or (core_str and core_str in phrases):
                return intent

    # 2) Acknowledgement: "ok", "got it", "noted", or a message that is pure
    #    filler once stripped ("ok cool", "alright then").
    if canon in _ACK or core_str in _ACK or (words and not core):
        return Intent.ACK

    # 3) Gratitude by token: a thank-word plus only politeness words.
    if len(words) <= _MAX_GRATITUDE_WORDS and _is_gratitude(words):
        return Intent.GRATITUDE

    # 4) Fuzzy pass for short typos the speller may mangle ("thank tou", "byee").
    if 1 <= len(core) <= 3:
        fuzzy = _fuzzy_basic(core_str or canon)
        if fuzzy is not None:
            return fuzzy

    # 5) Context-dependent intents: only when reacting to a previous answer.
    if has_history:
        if len(words) <= _MAX_FEEDBACK_WORDS:
            if _is_positive_feedback(canon, words):
                return Intent.POSITIVE_FEEDBACK
            if _is_negative_feedback(canon):
                return Intent.NEGATIVE_FEEDBACK
        if _is_followup(canon):
            return Intent.FOLLOWUP
        if canon in _CLARIFICATION:
            return Intent.CLARIFICATION

    return Intent.GENERAL
