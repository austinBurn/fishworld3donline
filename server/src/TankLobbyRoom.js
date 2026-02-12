import { Room } from "@colyseus/core";
import colyseus from "colyseus";
import { createTank, ensureTank, listPublicTanks, getTankMetadata } from "./tankRegistry.js";

const { matchMaker } = colyseus;
const randomId = () => Math.random().toString(36).slice(2, 10);

export class TankLobbyRoom extends Room {
  onCreate() {
    this.onMessage("create_tank", async (client, payload = {}) => {
      try {
        const tankId = payload.tankId || randomId();
        const ownerId = payload.ownerId || client.sessionId;
        const displayName = payload.displayName || `Tank ${tankId}`;
        const isPublic = payload.isPublic !== false;

        const metadata = createTank({ tankId, ownerId, displayName, isPublic });

        client.send("tank_created", { success: true, tank: metadata });
      } catch (error) {
        client.send("tank_created", { success: false, error: error.message });
      }
    });

    this.onMessage("list_public_tanks", (client) => {
      client.send("public_tanks", { tanks: listPublicTanks() });
    });

    this.onMessage("join_tank", async (client, payload = {}) => {
      try {
        const tankId = payload.tankId;
        if (!tankId) {
          throw new Error("tankId is required");
        }

        const existing = getTankMetadata(tankId);
        if (!existing) {
          throw new Error("Tank not found");
        }

        ensureTank(existing);

        const seat = await matchMaker.joinOrCreate("fish_room", {
          tankId: existing.tankId,
          ownerId: existing.ownerId,
          displayName: existing.displayName,
          isPublic: existing.isPublic,
        });

        client.send("tank_joined", { success: true, reservation: seat, tank: existing });
      } catch (error) {
        client.send("tank_joined", { success: false, error: error.message });
      }
    });
  }
}
