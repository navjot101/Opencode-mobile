"""Unit tests for the pure part of FormCoach (no camera, no MediaPipe)."""

import csv
import os
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from shared.geometry import angle_deg
from form_logic import (
    CURL,
    EXERCISES,
    SQUAT,
    CueBook,
    RepCounter,
    SessionLog,
    pick_side,
    score_rep,
    torso_lean_deg,
)


class AngleTests(unittest.TestCase):
    def test_right_angle(self):
        self.assertAlmostEqual(angle_deg((1, 0), (0, 0), (0, 1)), 90.0, places=4)

    def test_straight_line(self):
        self.assertAlmostEqual(angle_deg((1, 0), (0, 0), (-1, 0)), 180.0, places=4)

    def test_same_direction(self):
        self.assertAlmostEqual(angle_deg((1, 0), (0, 0), (2, 0)), 0.0, places=4)


class RepCounterTests(unittest.TestCase):
    def run_angles(self, counter, angles, torso=0.0):
        events = []
        for angle in angles:
            counted, info = counter.update(angle, torso)
            if counted:
                events.append(info)
        return events

    def test_one_rep_from_down_and_up(self):
        counter = RepCounter(SQUAT)
        events = self.run_angles(counter, [160, 150, 120, 95, 120, 150, 165])
        self.assertEqual(len(events), 1)
        self.assertEqual(counter.reps, 1)
        self.assertAlmostEqual(events[0]["min_angle"], 95.0, places=1)
        self.assertTrue(0 <= events[0]["quality"] <= 100)

    def test_jitter_does_not_double_count(self):
        counter = RepCounter(SQUAT)
        self.run_angles(counter, [160, 95, 165])       # one real rep
        self.run_angles(counter, [99, 101, 99, 101, 165])  # hovering, no new rep
        self.assertEqual(counter.reps, 1)

    def test_hover_around_down_threshold(self):
        counter = RepCounter(SQUAT)
        self.run_angles(counter, [160, 99, 101, 99, 101, 160])
        self.assertEqual(counter.reps, 0)

    def test_two_reps_in_sequence(self):
        counter = RepCounter(SQUAT)
        events = self.run_angles(counter, [160, 99, 120, 165,
                                           150, 99, 120, 165])
        self.assertEqual(counter.reps, 2)
        self.assertEqual([event["rep"] for event in events], [1, 2])

    def test_short_blip_is_not_a_rep(self):
        # The angle crosses up for a single frame only: min_hold = 2 rejects it.
        counter = RepCounter(SQUAT)
        self.run_angles(counter, [160, 95, 165, 120])
        self.assertEqual(counter.reps, 0)

    def test_rejected_blip_cannot_resurface(self):
        # A rejected fast dip must be forgotten, not counted on a later
        # stand-up frame even when the angle never goes down again.
        counter = RepCounter(SQUAT)
        self.run_angles(counter, [160, 95, 165])
        self.run_angles(counter, [120, 165])
        self.assertEqual(counter.reps, 0)

    def test_reset_stage_keeps_totals(self):
        counter = RepCounter(SQUAT)
        self.run_angles(counter, [160, 99, 120, 165])
        counter.reset_stage()
        self.assertEqual(counter.reps, 1)
        self.assertEqual(counter.stage, "up")
        self.assertEqual(counter.min_angle, 180.0)

    def test_set_exercise_resets_stage_only(self):
        counter = RepCounter(SQUAT)
        self.run_angles(counter, [160, 99, 120, 165])
        counter.set_exercise(CURL)
        self.assertEqual(counter.reps, 1)
        self.assertEqual(counter.stage, "up")
        self.assertEqual(counter.exercise.key, "curl")


class ScoreTests(unittest.TestCase):
    def test_scores_are_in_range(self):
        for angle in (0, 40, 75, 99, 120, 180):
            score = score_rep(SQUAT, angle, 0)
            self.assertIsInstance(score, int)
            self.assertGreaterEqual(score, 0)
            self.assertLessEqual(score, 100)

    def test_deeper_rep_scores_better(self):
        shallow = score_rep(SQUAT, 98)
        good = score_rep(SQUAT, 75)
        self.assertGreater(good, shallow)

    def test_full_rep_scores_100(self):
        self.assertEqual(score_rep(SQUAT, SQUAT.target), 100)
        self.assertEqual(score_rep(SQUAT, 10), 100)

    def test_threshold_rep_still_scores_50(self):
        self.assertEqual(score_rep(SQUAT, SQUAT.down), 50)

    def test_squat_lean_costs_points(self):
        upright = score_rep(SQUAT, 80, 0)
        leaning = score_rep(SQUAT, 80, 45)
        self.assertLess(leaning, upright)

    def test_curl_ignores_torso(self):
        self.assertEqual(score_rep(CURL, 45, 0), score_rep(CURL, 45, 60))

    def test_all_exercises_have_sane_thresholds(self):
        for exercise in EXERCISES.values():
            self.assertLess(exercise.target, exercise.down)
            self.assertLess(exercise.down, exercise.up)
            self.assertLessEqual(exercise.up, 180)


class TorsoLeanTests(unittest.TestCase):
    def test_upright_is_zero(self):
        shoulder = (0, -100)
        hip = (0, 0)
        knee = (0, 100)
        self.assertAlmostEqual(torso_lean_deg(shoulder, hip, knee), 0.0, places=3)

    def test_thirty_degree_lean(self):
        shoulder = (50, -86.6)
        hip = (0, 0)
        knee = (100, 0)
        self.assertAlmostEqual(torso_lean_deg(shoulder, hip, knee), 30.0, places=1)


class SidePickTests(unittest.TestCase):
    def make_landmarks(self, left_vis, right_vis):
        points = [(0.5, 0.5, 0.5) for _ in range(33)]
        for index in (11, 13, 15):
            points[index] = (0.5, 0.5, left_vis)
        for index in (12, 14, 16):
            points[index] = (0.5, 0.5, right_vis)
        return points

    def test_picks_more_visible_side(self):
        joints = ((11, 13, 15), (12, 14, 16))
        self.assertEqual(pick_side(self.make_landmarks(0.9, 0.2), joints), "left")
        self.assertEqual(pick_side(self.make_landmarks(0.2, 0.9), joints), "right")

    def test_works_with_objects(self):
        class FakeLandmark:
            def __init__(self, visibility):
                self.visibility = visibility

        landmarks = [FakeLandmark(0.5) for _ in range(33)]
        for index in (23, 25, 27):
            landmarks[index] = FakeLandmark(0.2)
        for index in (24, 26, 28):
            landmarks[index] = FakeLandmark(0.95)
        self.assertEqual(pick_side(landmarks, (SQUAT.left, SQUAT.right)), "right")

    def test_empty_landmarks_default_left(self):
        self.assertEqual(pick_side([]), "left")


class CueTests(unittest.TestCase):
    def test_lean_cue_wins(self):
        text, tone = CueBook().cue(SQUAT, "down", 90, 40)
        self.assertEqual(text, "Straighten up")
        self.assertEqual(tone, "warn")

    def test_deep_squat_cue(self):
        text, tone = CueBook().cue(SQUAT, "down", 70, 0)
        self.assertEqual(text, "Nice depth")
        self.assertEqual(tone, "good")

    def test_no_pose_cue(self):
        self.assertEqual(CueBook().cue(SQUAT, "up", None)[0], "Waiting for pose")


class CsvTests(unittest.TestCase):
    def test_row_is_written_with_header(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "reps.csv")
            log = SessionLog(path)
            log.add(SQUAT, 1, 88.25, 91)
            log.add(CURL, 2, 52.0, 84,
                    when=datetime(2026, 1, 2, 3, 4, 5))

            with open(path, newline="", encoding="utf-8") as handle:
                rows = list(csv.reader(handle))

            self.assertEqual(rows[0], ["timestamp", "exercise", "rep",
                                       "min_angle", "quality"])
            self.assertEqual(rows[1][1:], ["Squat", "1", "88.2", "91"])
            self.assertEqual(rows[2][0], "2026-01-02T03:04:05")
            self.assertEqual(rows[2][1:], ["Bicep Curl", "2", "52.0", "84"])
            self.assertEqual(len(log.rows), 2)


if __name__ == "__main__":
    unittest.main()
