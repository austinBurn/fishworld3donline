export class TankMetadata {
  constructor({ tankId, ownerId, displayName, isPublic = true, currentViewers = 0 }) {
    this.tankId = tankId;
    this.ownerId = ownerId;
    this.displayName = displayName;
    this.isPublic = isPublic;
    this.currentViewers = currentViewers;
  }
}

export default TankMetadata;
