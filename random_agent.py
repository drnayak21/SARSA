"""Run one random episode using the same rules as the browser playtest."""
from src.sarsa.playtest import Room


def run_episode():
    room = Room()
    while room.status == "playing":
        start = room.position
        room.step()
        print(f"Start: {start} | Action: {room.action}")
        if room.blocked:
            print("Blocked by wall")
        print(f"Finish: {room.position} | Reward: {room.reward} | Total: {room.total}")
    return room.status == "won", room.turn, room.total


if __name__ == "__main__":
    won, turns, score = run_episode()
    print(f"Game over. Won: {won} | Turns: {turns} | Score: {score}")
