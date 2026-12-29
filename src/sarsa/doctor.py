"""Validate a fresh instance without advancing the user's live episode."""
import math
from numbers import Real
import numpy as np
from .environments import action_names


def check_observation(env, obs):
    if not env.observation_space.contains(obs):
        actual = np.asarray(obs)
        raise ValueError(f"Expected {env.observation_space}; received shape {actual.shape}, "
                         f"dtype {actual.dtype}, value {str(obs)[:120]}. Check the adapter output.")


def diagnose(factory):
    report = []
    env = None
    stage = "Load environment"
    def record(detail, level="pass"):
        report.append({"check": stage, "level": level, "detail": detail})
    try:
        env = factory()
        record(type(env.unwrapped).__name__)
        stage = "Action space"
        record(", ".join(action_names(env)))
        stage = "Reset and observation"
        for _ in range(2):
            obs, info = env.reset(seed=7)
            check_observation(env, obs)
            if not isinstance(info, dict):
                raise ValueError("reset must return (observation, info_dict).")
        record(str(env.observation_space))
        stage = "Sample transitions"
        ended = False
        env.action_space.seed(7)
        for _ in range(32):
            action = env.action_space.sample()
            if not env.action_space.contains(action):
                raise ValueError("Sampled action is outside the declared space.")
            obs, reward, terminal, truncated, info = env.step(action)
            check_observation(env, obs)
            if not isinstance(reward, Real) or not math.isfinite(reward):
                raise ValueError("Return one finite numeric reward.")
            if not all(isinstance(v, (bool, np.bool_)) for v in (terminal, truncated)):
                raise ValueError("Return separate boolean terminated and truncated flags.")
            if not isinstance(info, dict):
                raise ValueError("Step diagnostics must be a dictionary.")
            if terminal or truncated:
                ended = True
                break
        record("Episode ending observed." if ended else "32 valid steps; no ending observed.")
        stage = "Rendering"
        if env.render_mode == "rgb_array":
            frame = np.asarray(env.render())
            if frame.ndim != 3 or frame.shape[-1] != 3 or frame.dtype != np.uint8:
                raise ValueError("rgb_array must return an H × W × 3 uint8 frame.")
            record(f"{frame.shape[1]} × {frame.shape[0]} RGB")
        else:
            record("Observation-only preview.", "info")
    except Exception as error:
        record(str(error), "error")
    finally:
        if env is not None:
            env.close()
    return report
