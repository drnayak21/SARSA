import unittest
from uuid import uuid4
from fastapi.testclient import TestClient
from src.sarsa.api import app


class PlaytestTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.path = f"/api/rooms/{uuid4()}"
        self.reset()

    def tearDown(self):
        self.client.post(self.path + "/close")
        self.client.close()

    def reset(self):
        return self.client.post(self.path + "/reset").json()

    def step(self, action):
        return self.client.post(self.path + "/step", params={"action": action})

    def test_wall_win_and_reset(self):
        self.assertEqual(self.step("right").json()["position"], [1, 2])
        self.assertTrue(self.step("right").json()["blocked"])
        final = self.step("up").json()
        self.assertEqual((final["status"], final["total"]), ("won", 8))
        self.assertEqual(self.step("up").status_code, 409)
        self.assertEqual(self.reset()["turn"], 0)

    def test_two_step_win(self):
        self.step("up")
        self.assertEqual(self.step("right").json()["total"], 9)

    def test_timeout(self):
        for _ in range(20):
            final = self.step("down").json()
        self.assertEqual((final["status"], final["total"]), ("turn limit", -20))
