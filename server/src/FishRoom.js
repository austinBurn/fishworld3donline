import { Room } from "@colyseus/core";
import { State, Food, Fish } from "../../shared/src/index.js";
import { initTestFish, initTestFood } from "./modules/tankUtils.js";
import {
  ensureTank,
  getTankState,
  setTankState,
  incrementViewers,
  decrementViewers,
} from "./tankRegistry.js";

function restoreTankState(state, snapshot) {
  if (!snapshot) return false;

  Object.entries(snapshot.fishes || {}).forEach(([key, fishData]) => {
    const fish = new Fish();
    Object.assign(fish, fishData);
    state.fishes.set(key, fish);
  });

  Object.entries(snapshot.peicesOfFood || {}).forEach(([key, foodData]) => {
    const food = new Food();
    Object.assign(food, foodData);
    state.peicesOfFood.set(key, food);
  });

  return true;
}

export class FishRoom extends Room {
  onCreate(options = {}) {
    this.tankId = options.tankId || this.roomId;
    this.ownerId = options.ownerId || "unknown-owner";

    ensureTank({
      tankId: this.tankId,
      ownerId: this.ownerId,
      displayName: options.displayName || `Tank ${this.tankId}`,
      isPublic: options.isPublic !== false,
    });

    this.setState(new State());
    this.setPatchRate(16.6);

    const snapshot = getTankState(this.tankId);
    const restored = restoreTankState(this.state, snapshot);

    if (!restored) {
      initTestFish(24, this.state);
      initTestFood(4, this.state);
    }

    this.setSimulationInterval((deltaTime) => this.update(deltaTime), 50);

    this.onMessage("add_food", () => {
      initTestFood(1, this.state);
    });
  }

  update() {
    this.state.updateAllFishes();
    this.state.updateAllFood();
  }

  onJoin(client) {
    incrementViewers(this.tankId);
    console.log(`Client ${client.sessionId} joined tank ${this.tankId}.`);
  }

  onLeave(client) {
    decrementViewers(this.tankId);
    console.log(`Client ${client.sessionId} left tank ${this.tankId}.`);
  }

  onDispose() {
    setTankState(this.tankId, this.state.toJSON());
    console.log(`FishRoom disposed for tank ${this.tankId}.`);
  }
}
