"""A tiny custom game with no graphics. Goal: reach station 3."""
import gymnasium as gym


class LineGame(gym.Env):
    metadata = {"render_modes": [], "action_names": ["back", "forward"]}

    def __init__(self):
        self.action_space = gym.spaces.Discrete(2)
        self.observation_space = gym.spaces.Discrete(4)

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        self.station = 0
        self.turn = 0
        return self.station, {}

    def step(self, action):
        if not self.action_space.contains(action):
            raise ValueError(f"Unknown action: {action}")
        direction = 1 if action == 1 else -1
        self.station = max(0, min(3, self.station + direction))
        self.turn += 1
        arrived = self.station == 3
        return self.station, (5 if arrived else -1), arrived, self.turn >= 10 and not arrived, {"success": arrived}


def make_env():
    return LineGame()
