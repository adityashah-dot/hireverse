from question_engine import choose_next_question, get_fallback_questions, load_existing_questions


def test_fallback_pool_covers_all_difficulties():
    pool = get_fallback_questions()
    levels = {item["difficulty"] for item in pool}
    assert levels == {"easy", "medium", "hard"}
    assert all(len(item["question"]) >= 10 for item in pool)


def test_question_pool_file_loads():
    pool = load_existing_questions(silent=True)
    assert isinstance(pool, list) and len(pool) > 0


def test_choice_is_deterministic_per_session():
    pool = get_fallback_questions()
    first = choose_next_question(pool, "medium", session_id="session-abc")
    again = choose_next_question(pool, "medium", session_id="session-abc")
    assert first == again
    assert first["difficulty"] == "medium"


def test_skips_answered_and_malformed_questions():
    pool = [
        {"question": "Already answered question text", "difficulty": "easy", "ans": "yes"},
        {"question": "**Heading** not a question", "difficulty": "easy", "ans": ""},
        {"question": "short", "difficulty": "easy", "ans": ""},
        {"question": "The only valid easy question here", "difficulty": "easy", "ans": ""},
    ]
    chosen = choose_next_question(pool, "easy", session_id="s")
    assert chosen["question"] == "The only valid easy question here"


def test_falls_back_to_other_difficulty_then_none():
    pool = [{"question": "A medium level question text", "difficulty": "medium", "ans": ""}]
    assert choose_next_question(pool, "hard")["difficulty"] == "medium"
    pool[0]["ans"] = "answered"
    assert choose_next_question(pool, "hard") is None
