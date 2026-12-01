from utils import calculate_final_score, update_difficulty


def q(score, difficulty="medium", threshold=55):
    return {"score": score, "difficulty": difficulty, "passing_threshold": threshold}


def test_update_difficulty_steps_up_down_and_jumps():
    assert update_difficulty("easy", 95, 65) == "hard"      # >= threshold + 25 from easy jumps to hard
    assert update_difficulty("easy", 76, 65) == "medium"    # >= threshold + 10 steps up
    assert update_difficulty("medium", 66, 55) == "hard"
    assert update_difficulty("hard", 99, 50) == "hard"      # already at top
    assert update_difficulty("medium", 40, 55) == "easy"    # < threshold - 5 steps down
    assert update_difficulty("easy", 10, 65) == "easy"      # already at bottom
    assert update_difficulty("medium", 55, 55) == "medium"  # in the dead zone stays put
    assert update_difficulty("unknown", 0, 50) == "unknown" # unknown level treated as easy, no change


def test_final_score_weights_by_difficulty():
    result = calculate_final_score([q(100, "hard", 50), q(0, "easy", 65)])
    # (100*2.0 + 0*1.0) / 3.0
    assert result["final_score"] == round(200 / 3, 1)
    assert result["questions_answered"] == 2
    assert result["questions_passed"] == 1
    assert result["pass_rate"] == 50.0
    assert result["by_difficulty"]["hard"] == {"avg_score": 100.0, "count": 1, "passed": 1}


def test_unanswered_questions_are_penalised():
    full = calculate_final_score([q(80), q(80)])
    partial = calculate_final_score([q(80), q(80)], expected_total_questions=4)
    assert full["final_score"] == 80.0
    assert partial["final_score"] == 40.0
    assert partial["pass_rate"] == 50.0
    assert partial["total_questions"] == 4


def test_blank_scores_are_ignored_and_empty_input_is_safe():
    assert calculate_final_score([{"score": "", "difficulty": "easy"}])["final_score"] == 0
    empty = calculate_final_score([])
    assert empty["final_score"] == 0
    assert empty["recommendation"] == "Insufficient data"


def test_recommendation_bands():
    assert calculate_final_score([q(90)] * 5)["overall_status"] == "Excellent"
    assert calculate_final_score([q(90)] * 3 + [q(10)] * 2)["overall_status"] == "Good"
    assert calculate_final_score([q(90)] * 2 + [q(10)] * 3)["overall_status"] == "Fair"
    assert calculate_final_score([q(10)] * 5)["overall_status"] == "Needs Improvement"
