# SARSA

A local reinforcement-learning playtesting studio in development. Playtest Grid room, CartPole-v1, or a trusted local Gymnasium factory through the same controls. Inspect observations and rewards, and run Environment Doctor on a fresh instance. PPO training is planned.

## Run Studio locally

From the repository root in WSL, with Python 3.10+ and Node.js 22.12+ installed:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
(cd studio && npm ci && npm run build)
python -m uvicorn src.sarsa.api:app --host 127.0.0.1 --port 8000
```

Open http://localhost:8000 and select an environment. Each tab starts an independent episode. Choose a direction or random actions, then use Step or Run. Reset starts a fresh episode. Sessions live in memory while the server runs.

To verify a wall hit and a win, choose right and step twice, then choose up and step once. The inspector should show a blocked second move and a final return of 8. Every attempted move costs one point except reaching the exit, which earns ten. The episode ends at the exit or after twenty moves.

## Follow one move

See [Connect your game](docs/adapters.md) for registered IDs and local factories. The browser sends an action to `src/sarsa/api.py`. The session calls the active environment’s Gymnasium step method. The grid adapter delegates movement to Room; CartPole runs its own physics. The resulting position, action, reward, and status are returned to the inspector. Run `python3 random_agent.py` for a terminal episode using the same rules.

## Test

```bash
python -m pip install httpx
python -m unittest discover -s tests
```
