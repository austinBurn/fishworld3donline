import { TankMetadata } from "../../shared/src/index.js";

const tankStore = new Map();

function createTankMetadata({ tankId, ownerId, displayName, isPublic = true }) {
  return new TankMetadata({
    tankId,
    ownerId,
    displayName,
    isPublic,
    currentViewers: 0,
  });
}

export function createTank({ tankId, ownerId, displayName, isPublic = true }) {
  if (!tankId) {
    throw new Error("tankId is required");
  }

  if (tankStore.has(tankId)) {
    throw new Error("Tank already exists");
  }

  const metadata = createTankMetadata({ tankId, ownerId, displayName, isPublic });
  tankStore.set(tankId, {
    metadata,
    savedState: null,
  });

  return metadata;
}

export function ensureTank({ tankId, ownerId, displayName, isPublic = true }) {
  const existing = tankStore.get(tankId);
  if (existing) {
    return existing.metadata;
  }

  return createTank({ tankId, ownerId, displayName, isPublic });
}

export function listPublicTanks() {
  return Array.from(tankStore.values())
    .map((tank) => tank.metadata)
    .filter((tank) => tank.isPublic)
    .sort((a, b) => b.currentViewers - a.currentViewers);
}

export function getTank(tankId) {
  return tankStore.get(tankId) || null;
}

export function getTankMetadata(tankId) {
  return getTank(tankId)?.metadata || null;
}

export function setTankState(tankId, stateSnapshot) {
  const tank = getTank(tankId);
  if (!tank) return;
  tank.savedState = stateSnapshot;
}

export function getTankState(tankId) {
  return getTank(tankId)?.savedState || null;
}

export function incrementViewers(tankId) {
  const metadata = getTankMetadata(tankId);
  if (!metadata) return;
  metadata.currentViewers += 1;
}

export function decrementViewers(tankId) {
  const metadata = getTankMetadata(tankId);
  if (!metadata) return;
  metadata.currentViewers = Math.max(0, metadata.currentViewers - 1);
}
