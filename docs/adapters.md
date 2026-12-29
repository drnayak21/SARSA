# Connect your game

From the project root, launch the server with a trusted local Python factory:

```bash
SARSA_FACTORY=examples.line_game:make_env python -m uvicorn src.sarsa.api:app --host 127.0.0.1 --port 8000
```

The part before the colon names an importable Python module. The part after it names a function taking no arguments. Studio calls that function each time it needs a fresh environment. Choose the factory from the Environment menu. To try a registered Gymnasium environment, use SARSA_GYM_ID=MountainCar-v0 in place of SARSA_FACTORY. Install any environment-specific dependencies locally first.

## Trace a move

Read examples/line_game.py first. Reset starts at station 0. The observation space describes four possible stations. The action space describes two possible commands. Choosing forward sends integer 1 to step. Three forward moves produce stations 1, 2, 3, rewards -1, -1, +5, and a final return of 3.

For an existing game, keep its movement and reward rules in the game. Have reset restart the game and return (observation, info). Have step map an action ID to a game command, advance one simulation tick, and return (new_observation, reward, terminated, truncated, info). Reaching the goal is a termination; exhausting an external time budget is truncation. Report success in info when your game defines it. The grid adapter in src/sarsa/grid.py shows this delegation with the original Room class.

This release supports single-agent Discrete actions. Optional metadata action_names provides a unique label per action. Observations and diagnostics should be JSON-compatible values or numeric NumPy arrays/scalars. Games may supply RGB frames by declaring rgb_array and returning an H × W × 3 uint8 image; an observation-only game can omit rendering. Close any game resources in close().

Run Environment Doctor to check two resets and up to 32 sampled transitions in a separate fresh instance, including space membership, finite reward, ending flags and rendering. A passing sample is evidence about those transitions only. Importing a factory runs Python under your local account. Use integrations you trust.
