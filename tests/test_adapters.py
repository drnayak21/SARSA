import os
import unittest
from unittest.mock import patch
from uuid import uuid4
from fastapi.testclient import TestClient
from src.sarsa.api import app
from src.sarsa.doctor import diagnose
from src.sarsa.environments import make_env
from examples.line_game import LineGame


class AdapterTests(unittest.TestCase):
    def test_builtin_doctors(self):
        for key in ("grid", "CartPole-v1"):
            report = diagnose(lambda: make_env(key))
            self.assertFalse(any(c["level"] == "error" for c in report), report)

    def test_bad_observation(self):
        class Broken(LineGame):
            def reset(self, **kwargs):
                return 99, {}
        report = diagnose(Broken)
        self.assertEqual(report[-1]["level"], "error")
        self.assertIn("Expected Discrete(4)", report[-1]["detail"])

    def test_same_routes_and_custom_factory(self):
        with patch.dict(os.environ, SARSA_FACTORY="examples.line_game:make_env"), TestClient(app) as client:
            path = f"/api/rooms/{uuid4()}"
            for key, action in [("grid", "up"), ("CartPole-v1", "Push left"), ("custom", "forward")]:
                state = client.post(path+"/reset", params={"environment": key}).json()
                self.assertIn(action, state["actions"])
                self.assertEqual(client.post(path+"/step", params={"action": action}).json()["turn"], 1)
                self.assertEqual(client.post(path+"/step", params={"action": "typo"}).status_code, 422)
            self.assertIsNone(state["frame"])
            for _ in range(2):
                state = client.post(path+"/step", params={"action": action}).json()
            self.assertTrue(state["terminated"])
