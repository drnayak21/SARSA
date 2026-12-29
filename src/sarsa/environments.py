"""Trusted local factories, plus two environments available out of the box."""
import importlib
import os
import gymnasium as gym
from .grid import GridEnv


def catalog():
    entries = {"grid": "Grid room", "CartPole-v1": "CartPole-v1"}
    if factory := os.getenv("SARSA_FACTORY"):
        entries["custom"] = factory
    if registered := os.getenv("SARSA_GYM_ID"):
        entries[registered] = registered
    return entries


def make_env(key):
    if key not in catalog():
        raise ValueError(f"Unknown environment: {key}")
    if key == "grid":
        return GridEnv()
    if key == "custom":
        module, attribute = os.environ["SARSA_FACTORY"].split(":")
        return getattr(importlib.import_module(module), attribute)()
    # Inspect advertised render modes so numeric-only games also work.
    env = gym.make(key)
    if "rgb_array" in env.metadata.get("render_modes", []):
        env.close()
        env = gym.make(key, render_mode="rgb_array")
    return env


def action_names(env):
    space = env.action_space
    if not isinstance(space, gym.spaces.Discrete):
        raise ValueError(f"Studio currently needs Discrete actions; received {space}.")
    names = env.metadata.get("action_names")
    if names is None and env.spec and env.spec.id == "CartPole-v1":
        names = ["Push left", "Push right"]
    if names is None:
        names = [str(i) for i in range(space.start, space.start + space.n)]
    if len(names) != space.n or not all(isinstance(n, str) for n in names) or len(set(names)) != len(names):
        raise ValueError("Provide one unique action name per discrete action.")
    return list(names)
