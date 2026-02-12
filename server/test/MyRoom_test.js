import assert from "assert";
import { boot } from "@colyseus/testing";

import appConfig from "../src/app.config.js";

describe("testing your Colyseus app", () => {
  let colyseus;

  before(async () => colyseus = await boot(appConfig));
  after(async () => colyseus.shutdown());

  beforeEach(async () => await colyseus.cleanup());

  it("connecting into a fish room", async () => {
    const room = await colyseus.createRoom("fish_room", { tankId: "test-tank", ownerId: "owner-1" });
    const client1 = await colyseus.connectTo(room);

    assert.strictEqual(client1.sessionId, room.clients[0].sessionId);

    await room.waitForNextPatch();

    const state = client1.state.toJSON();
    assert.ok(state.fishes);
    assert.ok(state.peicesOfFood);
  });
});
