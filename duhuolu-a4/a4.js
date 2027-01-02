// src/a1/world.ts
var TILE_SIZE = 32;
var CHUNK_SIZE = 32;
var WORLD_TILES_X = 128;
var WORLD_TILES_Y = 96;
var WORLD_WIDTH = WORLD_TILES_X * TILE_SIZE;
var WORLD_HEIGHT = WORLD_TILES_Y * TILE_SIZE;
var PLAYER_RADIUS = 10;
var TILE = { VOID: 0, GROUND: 1, ROAD: 2, WATER: 3, WALL: 4 };
var tileCenter = (tx, ty) => ({ x: tx * TILE_SIZE + TILE_SIZE / 2, y: ty * TILE_SIZE + TILE_SIZE / 2 });
var rect = (x, y, width, height) => ({ x, y, width, height });
var location = (id2, kind, label2, tx, ty, tw, th, mx, my) => ({
  id: id2,
  kind,
  label: label2,
  tileBounds: rect(tx, ty, tw, th),
  bounds: rect(tx * TILE_SIZE, ty * TILE_SIZE, tw * TILE_SIZE, th * TILE_SIZE),
  marker: tileCenter(mx, my)
});
var locations = [
  location("LOC.VS.CITY", "city", "VS 城區", 8, 38, 26, 28, 20, 50),
  location("LOC.VS.ROAD", "road", "VS 古道", 34, 43, 50, 15, 56, 50),
  location("LOC.VS.FERRY", "ferry", "VS 渡口", 84, 40, 18, 19, 88, 50),
  location("LOC.VS.TEMPLE", "temple", "VS 山寺", 102, 35, 19, 25, 112, 50)
];
var waypoints = [
  { id: "WP.VS.CITY.01", locationId: "LOC.VS.CITY", label: "VS 驛站 A", ...tileCenter(20, 50), radius: 48, accessible: true },
  { id: "WP.VS.FERRY.01", locationId: "LOC.VS.FERRY", label: "VS 驛站 B", ...tileCenter(88, 50), radius: 48, accessible: true }
];
var questPins = [{ id: "PIN.VS.ROUTE.01", locationId: "LOC.VS.FERRY", label: "VS 渡口路線標記", ...tileCenter(98, 50), kind: "fixture" }];
var chunkId = (cx, cy) => "CHK.VS." + String(cx).padStart(2, "0") + "." + String(cy).padStart(2, "0");
var chunks = Array.from({ length: 12 }, (_, i) => {
  const cx = i % 4, cy = Math.floor(i / 4);
  const neighbors = [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]].filter(([x, y]) => x >= 0 && x < 4 && y >= 0 && y < 3).map(([x, y]) => chunkId(x, y));
  return { id: chunkId(cx, cy), cx, cy, bounds: rect(cx * CHUNK_SIZE * TILE_SIZE, cy * CHUNK_SIZE * TILE_SIZE, CHUNK_SIZE * TILE_SIZE, CHUNK_SIZE * TILE_SIZE), neighbors };
});
function freeze(v) {
  if (v && typeof v === "object") {
    for (const item3 of Object.values(v)) freeze(item3);
    Object.freeze(v);
  }
  return v;
}
var world = freeze({
  edition: "A1_VS_GROUND_ONLY",
  width: WORLD_WIDTH,
  height: WORLD_HEIGHT,
  tileSize: TILE_SIZE,
  chunkSize: CHUNK_SIZE,
  tilesX: WORLD_TILES_X,
  tilesY: WORLD_TILES_Y,
  spawn: tileCenter(20, 50),
  locations,
  waypoints,
  questPins,
  chunks,
  primaryRoute: [[20, 50], [33, 50], [56, 50], [75, 50], [88, 50], [95, 50], [102, 50], [112, 50]].map(([x, y]) => tileCenter(x, y))
});
var inside = (tx, ty, x0, y0, x1, y1) => tx >= x0 && tx <= x1 && ty >= y0 && ty <= y1;
function tileUnchecked(tx, ty) {
  if (inside(tx, ty, 8, 38, 33, 65)) {
    if ((tx === 8 || ty === 38 || ty === 65 || tx === 33) && !(tx === 33 && ty >= 47 && ty <= 53)) return TILE.WALL;
    if (inside(tx, ty, 14, 44, 16, 46) || inside(tx, ty, 22, 55, 24, 59)) return TILE.WALL;
    return ty >= 48 && ty <= 52 || tx >= 19 && tx <= 21 ? TILE.ROAD : TILE.GROUND;
  }
  if (inside(tx, ty, 34, 43, 83, 57)) {
    if (inside(tx, ty, 45, 44, 48, 46) || inside(tx, ty, 68, 54, 70, 56)) return TILE.WALL;
    return ty >= 49 && ty <= 51 ? TILE.ROAD : TILE.GROUND;
  }
  if (tx >= 91 && tx <= 95 && ty >= 10 && ty <= 85) {
    return ty >= 48 && ty <= 52 ? TILE.ROAD : TILE.WATER;
  }
  if (inside(tx, ty, 84, 40, 101, 58)) return ty >= 48 && ty <= 52 ? TILE.ROAD : TILE.GROUND;
  if (inside(tx, ty, 102, 35, 120, 59)) {
    if ((tx === 102 || tx === 120 || ty === 35 || ty === 59) && !(tx === 102 && ty >= 47 && ty <= 53)) return TILE.WALL;
    if (inside(tx, ty, 108, 40, 110, 44) || inside(tx, ty, 114, 54, 116, 56)) return TILE.WALL;
    return ty >= 48 && ty <= 52 ? TILE.ROAD : TILE.GROUND;
  }
  return TILE.VOID;
}
var map = new Uint8Array(WORLD_TILES_X * WORLD_TILES_Y);
for (let ty = 0; ty < WORLD_TILES_Y; ty++) for (let tx = 0; tx < WORLD_TILES_X; tx++) map[ty * WORLD_TILES_X + tx] = tileUnchecked(tx, ty);
function tileAt(tx, ty) {
  if (!Number.isInteger(tx) || !Number.isInteger(ty) || tx < 0 || ty < 0 || tx >= WORLD_TILES_X || ty >= WORLD_TILES_Y) return TILE.VOID;
  return map[ty * WORLD_TILES_X + tx];
}
var isWalkable = (tx, ty) => tileAt(tx, ty) === TILE.GROUND || tileAt(tx, ty) === TILE.ROAD;
function worldToTile(x, y) {
  return { tx: Math.floor(x / TILE_SIZE), ty: Math.floor(y / TILE_SIZE) };
}
var tileIndex = (tx, ty) => ty * WORLD_TILES_X + tx;
function indexToTile(index) {
  return { tx: index % WORLD_TILES_X, ty: Math.floor(index / WORLD_TILES_X) };
}
function pointInBounds(x, y, b) {
  return x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height;
}
function locationAt(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return world.locations.find((l) => pointInBounds(x, y, l.bounds)) ?? null;
}
function chunkAt(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x >= world.width || y >= world.height) return null;
  const cx = Math.floor(x / (CHUNK_SIZE * TILE_SIZE)), cy = Math.floor(y / (CHUNK_SIZE * TILE_SIZE));
  return world.chunks.find((c) => c.cx === cx && c.cy === cy) ?? null;
}
function chunksAround(x, y, radius = 1) {
  const c = chunkAt(x, y);
  if (!c || !Number.isInteger(radius) || radius < 0 || radius > 4) return [];
  return world.chunks.filter((q) => Math.abs(q.cx - c.cx) <= radius && Math.abs(q.cy - c.cy) <= radius).map((q) => q.id);
}
function waypointAt(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return world.waypoints.find((w) => (x - w.x) ** 2 + (y - w.y) ** 2 <= w.radius * w.radius) ?? null;
}
function canStand(x, y, radius = PLAYER_RADIUS) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(radius) || radius <= 0 || x - radius < 0 || y - radius < 0 || x + radius > WORLD_WIDTH || y + radius > WORLD_HEIGHT) return false;
  const min = worldToTile(x - radius, y - radius), max = worldToTile(x + radius, y + radius);
  for (let ty = min.ty; ty <= max.ty; ty++) for (let tx = min.tx; tx <= max.tx; tx++) {
    if (isWalkable(tx, ty)) continue;
    const nx = Math.max(tx * TILE_SIZE, Math.min(x, (tx + 1) * TILE_SIZE)), ny = Math.max(ty * TILE_SIZE, Math.min(y, (ty + 1) * TILE_SIZE));
    if ((x - nx) ** 2 + (y - ny) ** 2 < radius * radius - 1e-9) return false;
  }
  return true;
}
function reachableGround(start) {
  const seen = /* @__PURE__ */ new Set();
  if (!isWalkable(start.tx, start.ty)) return seen;
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i], id2 = tileIndex(cur.tx, cur.ty);
    if (seen.has(id2)) continue;
    seen.add(id2);
    const neighbors = [[cur.tx - 1, cur.ty], [cur.tx + 1, cur.ty], [cur.tx, cur.ty - 1], [cur.tx, cur.ty + 1]];
    for (const [tx, ty] of neighbors) {
      if (isWalkable(tx, ty) && !seen.has(tileIndex(tx, ty))) queue.push({ tx, ty });
    }
  }
  return seen;
}

// src/a1/core.ts
var A1_STATE_VERSION = 1;
var A1_CONTENT_VERSION = "VS.A1.1";
var FIXED_HZ = 60;
var WALK_SPEED = 144;
var sortNumber = (a, b) => a - b;
var orderIds = (set, defs3) => defs3.filter((d2) => set.has(d2.id)).map((d2) => d2.id);
var exactArray = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
var reachable = reachableGround(worldToTile(world.spawn.x, world.spawn.y));
var stateKeys = ["schemaVersion", "contentVersion", "tick", "x", "y", "safeX", "safeY", "visitedTiles", "discoveredLocationIds", "discoveredWaypointIds", "activatedWaypointIds"];
function discoveredByVisited(visited) {
  const locations3 = /* @__PURE__ */ new Set(), waypoints2 = /* @__PURE__ */ new Set();
  for (const index of visited) {
    const { tx, ty } = indexToTile(index), center = tileCenter(tx, ty), loc = locationAt(center.x, center.y), wp = waypointAt(center.x, center.y);
    if (loc) locations3.add(loc.id);
    if (wp) waypoints2.add(wp.id);
  }
  return { locations: locations3, waypoints: waypoints2 };
}
var A1SnapshotError = class extends Error {
  constructor(message) {
    super("A1 snapshot: " + message);
    this.name = "A1SnapshotError";
  }
};
var fail = (m) => {
  throw new A1SnapshotError(m);
};
var plain = (v) => !!v && typeof v === "object" && !Array.isArray(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
function strictIds(v, defs3, name) {
  if (!Array.isArray(v) || v.some((s) => typeof s !== "string") || !v.every((_, i) => Object.prototype.hasOwnProperty.call(v, i)) || new Set(v).size !== v.length) fail("invalid " + name);
  const allowed2 = defs3.map((d2) => d2.id), out = v;
  if (out.length > allowed2.length || out.some((s) => !allowed2.includes(s))) fail("unknown " + name);
  if (!exactArray(out, allowed2.filter((s) => out.includes(s)))) fail("noncanonical " + name);
  return [...out];
}
function validateSnapshot(input) {
  if (!plain(input)) fail("plain record required");
  const r = input;
  const keys3 = Object.keys(r);
  if (keys3.length !== stateKeys.length || stateKeys.some((k) => !Object.prototype.hasOwnProperty.call(r, k)) || keys3.some((k) => !stateKeys.includes(k))) fail("unknown or missing fields");
  if (r.schemaVersion !== A1_STATE_VERSION || r.contentVersion !== A1_CONTENT_VERSION) fail("unsupported version/content");
  if (typeof r.tick !== "number" || !Number.isSafeInteger(r.tick) || r.tick < 0 || r.tick >= Number.MAX_SAFE_INTEGER) fail("invalid tick");
  const num = (v, label2) => {
    if (typeof v !== "number" || !Number.isFinite(v)) fail("invalid " + label2);
    return v;
  };
  const tick = r.tick, x = num(r.x, "x"), y = num(r.y, "y"), safeX = num(r.safeX, "safeX"), safeY = num(r.safeY, "safeY");
  if (x !== safeX || y !== safeY || !canStand(x, y)) fail("invalid safe ground coordinates");
  const rows = r.visitedTiles;
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > WORLD_TILES_X * WORLD_TILES_Y) fail("invalid visited tiles");
  const visited = /* @__PURE__ */ new Set();
  let last = -1;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (typeof row !== "number" || !Number.isSafeInteger(row) || row <= last || row >= WORLD_TILES_X * WORLD_TILES_Y || !reachable.has(row)) fail("invalid, duplicate, unsorted or blocked visited tile");
    visited.add(row);
    last = row;
  }
  const startTile = worldToTile(world.spawn.x, world.spawn.y), posTile = worldToTile(x, y);
  const startIndex = tileIndex(startTile.tx, startTile.ty), posIndex = tileIndex(posTile.tx, posTile.ty);
  if (!visited.has(startIndex) || !visited.has(posIndex)) fail("spawn/current tile missing from visited history");
  const reached = /* @__PURE__ */ new Set(), queue = [startIndex];
  for (let i = 0; i < queue.length; i++) {
    const id2 = queue[i];
    if (reached.has(id2)) continue;
    reached.add(id2);
    const { tx, ty } = indexToTile(id2);
    for (const [nx, ny] of [[tx - 1, ty], [tx + 1, ty], [tx, ty - 1], [tx, ty + 1]]) {
      if (isWalkable(nx, ny)) {
        const n = tileIndex(nx, ny);
        if (visited.has(n) && !reached.has(n)) queue.push(n);
      }
    }
  }
  if (reached.size !== visited.size) fail("disconnected visited history");
  const derived = discoveredByVisited(visited);
  const discoveredLocationIds = strictIds(r.discoveredLocationIds, world.locations, "location IDs");
  const discoveredWaypointIds = strictIds(r.discoveredWaypointIds, world.waypoints, "waypoint IDs");
  const activatedWaypointIds = strictIds(r.activatedWaypointIds, world.waypoints, "activated IDs");
  if (!exactArray(discoveredLocationIds, orderIds(derived.locations, world.locations)) || !exactArray(discoveredWaypointIds, orderIds(derived.waypoints, world.waypoints))) fail("discovery does not match walked tiles");
  if (activatedWaypointIds.some((id2) => {
    const w = world.waypoints.find((row) => row.id === id2);
    if (!w?.accessible || !derived.waypoints.has(id2)) return true;
    const anchor = worldToTile(w.x, w.y);
    return !visited.has(tileIndex(anchor.tx, anchor.ty));
  })) fail("station activated before safe discovery");
  if (visited.size > tick * 2 + 1) fail("visited history exceeds fixed-step bound");
  return { schemaVersion: A1_STATE_VERSION, contentVersion: A1_CONTENT_VERSION, tick, x, y, safeX, safeY, visitedTiles: [...visited], discoveredLocationIds, discoveredWaypointIds, activatedWaypointIds };
}
var A1Core = class _A1Core {
  #x = world.spawn.x;
  #y = world.spawn.y;
  #tick = 0;
  #dx = 0;
  #dy = 0;
  #visited = /* @__PURE__ */ new Set();
  #locations = /* @__PURE__ */ new Set();
  #discovered = /* @__PURE__ */ new Set();
  #activated = /* @__PURE__ */ new Set();
  constructor(saved) {
    if (saved === void 0) this.#visit();
    else this.hydrate(saved);
  }
  static fromSnapshot(input) {
    return new _A1Core(input);
  }
  get position() {
    return { x: this.#x, y: this.#y };
  }
  get currentTick() {
    return this.#tick;
  }
  #visit() {
    const { tx, ty } = worldToTile(this.#x, this.#y), index = tileIndex(tx, ty);
    if (this.#visited.has(index)) return;
    this.#visited.add(index);
    const center = tileCenter(tx, ty), loc = locationAt(center.x, center.y), wp = waypointAt(center.x, center.y);
    if (loc) this.#locations.add(loc.id);
    if (wp) this.#discovered.add(wp.id);
  }
  /** Input is held until changed; invalid input resets to no movement. */
  setMovement(dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) {
      this.#dx = 0;
      this.#dy = 0;
      return;
    }
    const d2 = Math.hypot(dx, dy);
    if (d2 === 0) {
      this.#dx = 0;
      this.#dy = 0;
      return;
    }
    const scale = Math.max(1, d2);
    this.#dx = dx / scale;
    this.#dy = dy / scale;
  }
  /** Advance exactly one simulation tick; caller owns wall clock/catch-up budget. */
  step(count = 1) {
    if (!Number.isInteger(count) || count < 0 || count > 600) throw new RangeError("A1 step count must be integer 0..600");
    for (let i = 0; i < count; i++) {
      if (this.#tick >= Number.MAX_SAFE_INTEGER - 1) throw new RangeError("A1 tick exhausted");
      this.#tick++;
      const nx = this.#x + this.#dx * WALK_SPEED / FIXED_HZ, ny = this.#y + this.#dy * WALK_SPEED / FIXED_HZ;
      if (canStand(nx, this.#y)) {
        this.#x = nx;
        this.#visit();
      }
      if (canStand(this.#x, ny)) {
        this.#y = ny;
        this.#visit();
      }
    }
  }
  isVisited(tx, ty) {
    return Number.isInteger(tx) && Number.isInteger(ty) && tx >= 0 && tx < WORLD_TILES_X && ty >= 0 && ty < WORLD_TILES_Y && this.#visited.has(tileIndex(tx, ty));
  }
  currentWaypoint() {
    return waypointAt(this.#x, this.#y);
  }
  interact(waypointId) {
    const near = this.currentWaypoint(), wp = waypointId === void 0 ? near : world.waypoints.find((w) => w.id === waypointId);
    if (!wp) return { ok: false, code: waypointId === void 0 ? "not-near" : "unknown-waypoint" };
    if (near?.id !== wp.id) return { ok: false, code: "not-near" };
    if (!wp.accessible) return { ok: false, code: "not-accessible" };
    if (!this.#discovered.has(wp.id)) return { ok: false, code: "not-discovered" };
    const anchor = worldToTile(wp.x, wp.y);
    if (!this.isVisited(anchor.tx, anchor.ty)) return { ok: false, code: "not-discovered" };
    if (this.#activated.has(wp.id)) return { ok: true, code: "already-active", waypointId: wp.id };
    this.#activated.add(wp.id);
    return { ok: true, code: "activated", waypointId: wp.id };
  }
  travel(waypointId) {
    const dest = world.waypoints.find((w) => w.id === waypointId);
    if (!dest) return { ok: false, code: "unknown-waypoint" };
    const source = this.currentWaypoint();
    if (!source) return { ok: false, code: "not-near" };
    if (!source.accessible || !dest.accessible) return { ok: false, code: "not-accessible" };
    if (!this.#activated.has(source.id)) return { ok: false, code: "source-not-active" };
    if (!this.#activated.has(dest.id) || !this.#discovered.has(dest.id)) return { ok: false, code: "destination-not-active" };
    if (source.id === dest.id) return { ok: false, code: "same-waypoint" };
    const anchor = worldToTile(dest.x, dest.y);
    if (!canStand(dest.x, dest.y) || !this.isVisited(anchor.tx, anchor.ty)) return { ok: false, code: "unsafe-destination" };
    this.#x = dest.x;
    this.#y = dest.y;
    this.#dx = 0;
    this.#dy = 0;
    return { ok: true, code: "travelled", waypointId: dest.id, sourceId: source.id };
  }
  snapshot() {
    return {
      schemaVersion: A1_STATE_VERSION,
      contentVersion: A1_CONTENT_VERSION,
      tick: this.#tick,
      x: this.#x,
      y: this.#y,
      safeX: this.#x,
      safeY: this.#y,
      visitedTiles: [...this.#visited].sort(sortNumber),
      discoveredLocationIds: orderIds(this.#locations, world.locations),
      discoveredWaypointIds: orderIds(this.#discovered, world.waypoints),
      activatedWaypointIds: orderIds(this.#activated, world.waypoints)
    };
  }
  hydrate(input) {
    const s = validateSnapshot(input);
    this.#x = s.x;
    this.#y = s.y;
    this.#tick = s.tick;
    this.#visited = new Set(s.visitedTiles);
    this.#locations = new Set(s.discoveredLocationIds);
    this.#discovered = new Set(s.discoveredWaypointIds);
    this.#activated = new Set(s.activatedWaypointIds);
    this.#dx = 0;
    this.#dy = 0;
  }
};

// src/a2/world.ts
var GROUND_SURFACE = "SURF.VS.GROUND.01";
var RAISED_SURFACE = "SURF.VS.RAISED.01";
var JUMP_TICKS = 36;
var JUMP_APEX = 28;
var JUMP_ACCESS_RADIUS = 14;
var MAX_HEIGHT = 160;
var A2_MELEE_ENEMY_ID = "ENM.VS.MELEE.01";
var ground = { id: GROUND_SURFACE, z: 0, rank: 0, bounds: { x: 0, y: 0, width: world.width, height: world.height }, label: "VS 地面" };
var raised = { id: RAISED_SURFACE, z: 96, rank: 1, bounds: { x: 23 * TILE_SIZE, y: 41 * TILE_SIZE, width: 8 * TILE_SIZE, height: 6 * TILE_SIZE }, label: "VS 高處平台" };
var upLeft = { from: tileCenter(23, 47), to: tileCenter(23, 46) };
var upRight = { from: tileCenter(30, 47), to: tileCenter(30, 46) };
var links = [
  { id: "LINK.VS.RAISE.01", fromSurfaceId: GROUND_SURFACE, toSurfaceId: RAISED_SURFACE, ...upLeft },
  { id: "LINK.VS.LOWER.01", fromSurfaceId: RAISED_SURFACE, toSurfaceId: GROUND_SURFACE, from: upLeft.to, to: upLeft.from },
  { id: "LINK.VS.RAISE.02", fromSurfaceId: GROUND_SURFACE, toSurfaceId: RAISED_SURFACE, ...upRight },
  { id: "LINK.VS.LOWER.02", fromSurfaceId: RAISED_SURFACE, toSurfaceId: GROUND_SURFACE, from: upRight.to, to: upRight.from }
];
function freeze2(v) {
  if (v && typeof v === "object") {
    for (const item3 of Object.values(v)) freeze2(item3);
    Object.freeze(v);
  }
  return v;
}
var a2World = freeze2({
  edition: "A2_VS_HEIGHT_MELEE_ONLY",
  surfaces: [ground, raised],
  links,
  enemy: { id: A2_MELEE_ENEMY_ID, surfaceId: GROUND_SURFACE, ...tileCenter(27, 44) }
});
function surface(id2) {
  return a2World.surfaces.find((s) => s.id === id2) ?? null;
}
function heightAt(id2) {
  return surface(id2)?.z ?? null;
}
function canStandOn(id2, x, y, radius = PLAYER_RADIUS) {
  const s = surface(id2);
  if (!s || !canStand(x, y, radius)) return false;
  const b = s.bounds;
  return x - radius >= b.x && x + radius <= b.x + b.width && y - radius >= b.y && y + radius <= b.y + b.height;
}
function findJumpLink(surfaceId, x, y, requested) {
  return a2World.links.find((l) => l.fromSurfaceId === surfaceId && (!requested || l.id === requested) && Math.hypot(l.from.x - x, l.from.y - y) <= JUMP_ACCESS_RADIUS && worldToTile(x, y).tx === worldToTile(l.from.x, l.from.y).tx && worldToTile(x, y).ty === worldToTile(l.from.x, l.from.y).ty) ?? null;
}
function jumpPose(from, to, elapsed, total = JUMP_TICKS) {
  const t = Math.max(0, Math.min(1, elapsed / total)), z = from.z + (to.z - from.z) * t + 4 * JUMP_APEX * t * (1 - t);
  const verticalVelocity = elapsed >= total ? 0 : (to.z - from.z + 4 * JUMP_APEX * (1 - 2 * t)) * 60 / total;
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z, verticalVelocity };
}
function sweepJump(from, link) {
  const official = a2World.links.find((l) => l.id === link.id);
  if (!official || official.fromSurfaceId !== link.fromSurfaceId || official.toSurfaceId !== link.toSurfaceId || official.from.x !== link.from.x || official.from.y !== link.from.y || official.to.x !== link.to.x || official.to.y !== link.to.y || from.surfaceId !== link.fromSurfaceId || !findJumpLink(from.surfaceId, from.x, from.y, link.id) || !canStandOn(from.surfaceId, from.x, from.y) || from.z !== heightAt(from.surfaceId) || !canStandOn(link.toSurfaceId, link.to.x, link.to.y)) return false;
  const to = { ...link.to, z: heightAt(link.toSurfaceId) }, d2 = Math.hypot(to.x - from.x, to.y - from.y);
  const count = Math.max(JUMP_TICKS, Math.ceil(d2 / 1.5));
  for (let i = 0; i <= count; i++) {
    const p = jumpPose(from, to, i, count);
    if (p.z < 0 || p.z > MAX_HEIGHT || !canStand(p.x, p.y)) return false;
  }
  return true;
}
function walkSegmentClear(a, b, surfaceId, radius = 2) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (!canStandOn(surfaceId, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, radius)) return false;
  }
  return true;
}

// src/a3/world.ts
var A3_ENEMY_IDS = ["ENM.VS.MELEE.01", "ENM.VS.GUARD.01", "ENM.VS.RANGED.01"];
var defs = [
  { id: A3_ENEMY_IDS[0], kind: "melee", surfaceId: GROUND_SURFACE, z: 0, ...tileCenter(27, 44) },
  { id: A3_ENEMY_IDS[1], kind: "guard", surfaceId: GROUND_SURFACE, z: 0, ...tileCenter(56, 44) },
  { id: A3_ENEMY_IDS[2], kind: "ranged", surfaceId: GROUND_SURFACE, z: 0, ...tileCenter(76, 44) }
];
var a3World = Object.freeze({ edition: "A3_VS_COMBAT_OBJECTS_ONLY", surfaces: a2World.surfaces, links: a2World.links, enemies: Object.freeze(defs.map((d2) => Object.freeze(d2))) });

// src/a4/world.ts
var WATER_LOW = "WATER.LOW";
var WATER_RISE = "WATER.RISE";
var TEA_LOCATION_ID = "LOC.VS.TEA";
var SHOAL_LOCATION_ID = "LOC.VS.SHOAL";
var FERRY_LOCATION_ID = "LOC.VS.FERRY";
var HEIGHT_LOCATION_ID = "LOC.VS.HEIGHT";
var TEA_JAR_ID = "OBJ.VS.TEA.001";
var TEA_JAR_LEGACY_A3_ID = "OBJ.VS.ROAD.002";
var TEA_OWNER_ID = "NPC.VS.03";
var freeze3 = (v) => {
  if (v && typeof v === "object" && !Object.isFrozen(v)) {
    for (const x of Object.values(v)) freeze3(x);
    Object.freeze(v);
  }
  return v;
};
var rect2 = (x, y, width, height) => ({ x, y, width, height });
var TEA_TILE_BOUNDS = freeze3(rect2(42, 53, 4, 4));
var SHOAL_TILE_BOUNDS = freeze3(rect2(91, 51, 5, 2));
var TEA_BOUNDS = freeze3(rect2(1344, 1696, 128, 128));
var SHOAL_BOUNDS = freeze3(rect2(2912, 1632, 160, 64));
var HEIGHT_BOUNDS = a2World.surfaces.find((s) => s.id === RAISED_SURFACE).bounds;
var locations2 = [
  ...world.locations,
  { id: TEA_LOCATION_ID, kind: "tea", label: "VS 茶棚", bounds: TEA_BOUNDS, tileBounds: TEA_TILE_BOUNDS, marker: tileCenter(44, 54) },
  { id: SHOAL_LOCATION_ID, kind: "shoal", label: "VS 灘地", bounds: SHOAL_BOUNDS, tileBounds: SHOAL_TILE_BOUNDS, marker: tileCenter(93, 52) },
  { id: HEIGHT_LOCATION_ID, kind: "height", label: "VS 高處", bounds: HEIGHT_BOUNDS, tileBounds: rect2(23, 41, 8, 6), marker: tileCenter(27, 44), surfaceId: RAISED_SURFACE }
];
var encounterAnchors = [tileCenter(38, 56), tileCenter(106, 41), tileCenter(117, 41)];
var encounterEnemies = a3World.enemies.map((e, i) => ({ ...e, ...encounterAnchors[i] }));
var a4World = freeze3({
  ...world,
  edition: "A4_VS_STORY_WATER",
  locations: locations2,
  surfaces: a2World.surfaces,
  links: a2World.links,
  enemies: encounterEnemies,
  waterOverlay: { locationId: SHOAL_LOCATION_ID, phaseClosed: WATER_RISE, bounds: SHOAL_BOUNDS, tileBounds: SHOAL_TILE_BOUNDS, safeRegionId: FERRY_LOCATION_ID, safeWaypointId: "WP.VS.FERRY.01" },
  objectIdAdapter: { [TEA_JAR_LEGACY_A3_ID]: TEA_JAR_ID }
});
var tea = locations2.find((x) => x.id === TEA_LOCATION_ID);
var shoal = locations2.find((x) => x.id === SHOAL_LOCATION_ID);
var high = locations2.find((x) => x.id === HEIGHT_LOCATION_ID);
var ferry = world.locations.find((x) => x.id === FERRY_LOCATION_ID);
var ferryAnchor = world.waypoints.find((x) => x.id === "WP.VS.FERRY.01");
function a4LocationAt(x, y, z = 0, surfaceId) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  if (z === heightAt(RAISED_SURFACE) && (surfaceId === void 0 || surfaceId === RAISED_SURFACE) && pointInBounds(x, y, high.bounds)) return high;
  if (z === 0 && (surfaceId === void 0 || surfaceId === GROUND_SURFACE)) {
    if (pointInBounds(x, y, tea.bounds)) return tea;
    if (pointInBounds(x, y, shoal.bounds)) return shoal;
  }
  return locationAt(x, y);
}
function a4DiscoveredLocationIds(ground2, heightVisited = false) {
  const ids = new Set(ground2.discoveredLocationIds);
  for (const idx of ground2.visitedTiles) {
    const t = indexToTile(idx), p = tileCenter(t.tx, t.ty);
    if (pointInBounds(p.x, p.y, TEA_BOUNDS)) ids.add(TEA_LOCATION_ID);
    if (pointInBounds(p.x, p.y, SHOAL_BOUNDS)) ids.add(SHOAL_LOCATION_ID);
  }
  if (heightVisited) ids.add(HEIGHT_LOCATION_ID);
  return locations2.filter((l) => ids.has(l.id)).map((l) => l.id);
}
function validWaterPhase(v) {
  return v === WATER_LOW || v === WATER_RISE;
}
function waterBlocked(phase, x, y, surfaceId = GROUND_SURFACE, radius = PLAYER_RADIUS) {
  if (phase !== WATER_RISE || surfaceId !== GROUND_SURFACE) return false;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(radius) || radius < 0) return true;
  const b = SHOAL_BOUNDS, px = Math.max(b.x, Math.min(b.x + b.width, x)), py = Math.max(b.y, Math.min(b.y + b.height, y));
  return Math.hypot(x - px, y - py) <= radius;
}
function waterSegmentBlocked(phase, a, b, surfaceId = GROUND_SURFACE, radius = 2) {
  if (phase !== WATER_RISE || surfaceId !== GROUND_SURFACE) return false;
  if (![a.x, a.y, b.x, b.y, radius].every(Number.isFinite) || radius < 0) return true;
  const sb = SHOAL_BOUNDS;
  let lo = 0, hi = 1;
  for (const [origin, delta, min, max] of [[a.x, b.x - a.x, sb.x - radius, sb.x + sb.width + radius], [a.y, b.y - a.y, sb.y - radius, sb.y + sb.height + radius]]) {
    if (Math.abs(delta) < 1e-12) {
      if (origin < min || origin > max) return false;
      continue;
    }
    const u = (min - origin) / delta, v = (max - origin) / delta;
    lo = Math.max(lo, Math.min(u, v));
    hi = Math.min(hi, Math.max(u, v));
    if (lo > hi) return false;
  }
  return true;
}
function findFerrySafePoint(ground2, canOccupy = () => true) {
  const seen = new Set(ground2.visitedTiles);
  const anchorTile = worldToTile(ferryAnchor.x, ferryAnchor.y);
  const safe = (p) => pointInBounds(p.x, p.y, ferry.bounds) && canStand(p.x, p.y) && !waterBlocked(WATER_RISE, p.x, p.y, GROUND_SURFACE) && canOccupy(p);
  if (seen.has(tileIndex(anchorTile.tx, anchorTile.ty)) && safe(ferryAnchor)) return { x: ferryAnchor.x, y: ferryAnchor.y };
  const options = ground2.visitedTiles.map((index) => {
    const t = indexToTile(index);
    return { index, p: tileCenter(t.tx, t.ty) };
  }).filter((x) => safe(x.p));
  options.sort((a, b) => Math.hypot(a.p.x - ferryAnchor.x, a.p.y - ferryAnchor.y) - Math.hypot(b.p.x - ferryAnchor.x, b.p.y - ferryAnchor.y) || a.index - b.index);
  return options[0]?.p ?? null;
}
function waterTransition(current, next, confirmed, actor, ground2, safeState, canOccupy = () => true) {
  if (!validWaterPhase(next)) return { ok: false, code: "invalid-water", water: current };
  if (next === current) return { ok: true, code: "water-unchanged", water: current, relocated: false, from: { x: actor.x, y: actor.y }, to: { x: actor.x, y: actor.y } };
  if (current === WATER_RISE) return { ok: false, code: "cannot-lower", water: current };
  if (confirmed !== true) return { ok: false, code: "unconfirmed", water: current };
  if (!safeState || actor.surfaceId !== GROUND_SURFACE || actor.z !== 0 || !canStand(actor.x, actor.y) || !canOccupy(actor)) return { ok: false, code: "unsafe-state", water: current };
  const from = { x: actor.x, y: actor.y };
  if (!waterBlocked(next, actor.x, actor.y, actor.surfaceId)) return { ok: true, code: "water-raised", water: next, relocated: false, from, to: { ...from } };
  const to = findFerrySafePoint(ground2, canOccupy);
  if (!to) return { ok: false, code: "no-safe-ferry", water: current };
  return { ok: true, code: "water-raised", water: next, relocated: true, from, to };
}

// src/a4/objects.ts
var INVENTORY_CAPACITY = 4;
var PICKUP_RANGE = 40;
var A3_OBJECT_SCHEMA = 1;
var freeze4 = (v) => {
  if (v && typeof v === "object") {
    for (const x of Object.values(v)) freeze4(x);
    Object.freeze(v);
  }
  return v;
};
var d = (id2, kind, label2, x, y, width, height, ownerRef, itemId) => {
  const n = kind.toUpperCase();
  return { id: id2, typeId: "OBJTYPE.VS." + n, kind, label: label2, x, y, width, height, surfaceId: GROUND_SURFACE, z: 0, maxHp: 48, blocks: true, ownerRef, itemId, frames: { intact: "ART.VS." + n + ".INTACT", damaged: "ART.VS." + n + ".DAMAGED", destroyed: "ART.VS." + n + ".DESTROYED" } };
};
var OBJECT_DEFS = freeze4([
  d("OBJ.VS.ROAD.001", "crate", "VS 木箱", 1296, 1744, 30, 30, null, "ITEM.VS.SUPPLY.01"),
  d(TEA_JAR_ID, "jar", "VS 酒缸（有主）", 1424, 1744, 30, 30, TEA_OWNER_ID, "ITEM.VS.RELIC.01"),
  d("OBJ.VS.ROAD.003", "fence", "VS 竹籬", 1552, 1744, 18, 96, null, "ITEM.VS.SUPPLY.01"),
  d("OBJ.VS.ROAD.004", "door", "VS 門窗", 1680, 1744, 28, 44, null, "ITEM.VS.RELIC.01")
]);
var ITEM_DEFS = freeze4([
  { id: "ITEM.VS.SUPPLY.01", label: "VS 補給樣品", use: "restorative-preview", price: 8, rarity: "common", origin: "VS.A3.FIXTURE", equipmentSlot: null },
  { id: "ITEM.VS.RELIC.01", label: "VS 裝備樣品", use: "equipment-preview", price: 15, rarity: "uncommon", origin: "VS.A3.FIXTURE", equipmentSlot: "weapon" }
]);
var ENEMY_LOOT_SOURCES = freeze4({
  "ENM.VS.MELEE.01": "ITEM.VS.SUPPLY.01",
  "ENM.VS.GUARD.01": "ITEM.VS.RELIC.01",
  "ENM.VS.RANGED.01": "ITEM.VS.SUPPLY.01"
});
var copy = (x) => JSON.parse(JSON.stringify(x));
var isRecord = (x) => typeof x === "object" && x !== null && !Array.isArray(x) && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
var exactKeys = (x, k) => isRecord(x) && Object.keys(x).length === k.length && k.every((n) => Object.prototype.hasOwnProperty.call(x, n));
var safeAttack = (n) => typeof n === "number" && Number.isSafeInteger(n) && n > 0;
var safeInt = (n, lo, hi) => typeof n === "number" && Number.isSafeInteger(n) && n >= lo && n <= hi;
var finite = (n) => typeof n === "number" && Number.isFinite(n);
function fail2(what) {
  throw new Error("A3 object snapshot: " + what);
}
var knownEnemy = (id2) => Object.prototype.hasOwnProperty.call(ENEMY_LOOT_SOURCES, id2);
var defs2 = new Map(OBJECT_DEFS.map((x) => [x.id, x]));
var dropId = (sourceId) => "LOOT.VS." + sourceId.replace(".VS.", ".");
var stage = (hp, max) => hp === 0 ? "destroyed" : hp === max ? "intact" : "damaged";
var initialRow = (def) => ({ id: def.id, hp: def.maxHp, state: "intact", frame: def.frames.intact, destroyed: false, onceLoot: false, hits: [] });
var makeDrop = (sourceId, itemId, x, y, ownerRef, attackId) => ({ id: dropId(sourceId), sourceId, itemId, x, y, surfaceId: GROUND_SURFACE, z: 0, ownerRef, attackId, roll: 0, claimed: false });
var owned = (def, attackId) => ({ id: "EVT.VS.OWNED." + def.id.split(".").at(-1), actionId: "ACT.VS.DAMAGE.01", objectId: def.id, ownerRef: def.ownerRef, attackId, dropId: dropId(def.id) });
var item = (d2) => ({ dropId: d2.id, itemId: d2.itemId, sourceId: d2.sourceId, ownerRef: d2.ownerRef });
function objectContains(def, x, y, radius) {
  const minX = def.x - def.width / 2, maxX = def.x + def.width / 2, minY = def.y - def.height / 2, maxY = def.y + def.height / 2;
  const px = Math.max(minX, Math.min(maxX, x)), py = Math.max(minY, Math.min(maxY, y));
  return Math.hypot(x - px, y - py) <= radius;
}
function segmentIntersects(def, a, b, radius) {
  const minX = def.x - def.width / 2 - radius, maxX = def.x + def.width / 2 + radius;
  const minY = def.y - def.height / 2 - radius, maxY = def.y + def.height / 2 + radius;
  const dx = b.x - a.x, dy = b.y - a.y;
  let lo = 0, hi = 1;
  for (const [origin, delta, min, max] of [[a.x, dx, minX, maxX], [a.y, dy, minY, maxY]]) {
    if (Math.abs(delta) < 1e-12) {
      if (origin < min || origin > max) return false;
      continue;
    }
    const u = (min - origin) / delta, v = (max - origin) / delta;
    lo = Math.max(lo, Math.min(u, v));
    hi = Math.min(hi, Math.max(u, v));
    if (lo > hi) return false;
  }
  return true;
}
var A3Objects = class _A3Objects {
  objectRows = OBJECT_DEFS.map(initialRow);
  drops = [];
  inventory = [];
  ownedEvents = [];
  snapshot() {
    return copy({ schemaVersion: A3_OBJECT_SCHEMA, objects: this.objectRows, drops: this.drops, inventory: this.inventory, ownedEvents: this.ownedEvents });
  }
  static fromSnapshot(raw) {
    const state = validateObjectsSnapshot(raw);
    const o = new _A3Objects();
    o.objectRows = copy(state.objects);
    o.drops = copy(state.drops);
    o.inventory = copy(state.inventory);
    o.ownedEvents = copy(state.ownedEvents);
    return o;
  }
  blocks(x, y, surfaceId, radius = PLAYER_RADIUS) {
    if (surfaceId !== GROUND_SURFACE) return false;
    if (!finite(x) || !finite(y) || !finite(radius) || radius < 0) return true;
    return this.objectRows.some((r) => !r.destroyed && defs2.get(r.id).blocks && objectContains(defs2.get(r.id), x, y, radius));
  }
  segmentBlocked(a, b, surfaceId, radius = 2, ignoreId) {
    if (surfaceId !== GROUND_SURFACE) return false;
    if (!finite(a.x) || !finite(a.y) || !finite(b.x) || !finite(b.y) || !finite(radius) || radius < 0) return true;
    return this.objectRows.some((r) => !r.destroyed && r.id !== ignoreId && defs2.get(r.id).blocks && segmentIntersects(defs2.get(r.id), a, b, radius));
  }
  damage(id2, attackId, amount, source = "player") {
    const r = this.objectRows.find((x) => x.id === id2);
    if (!r) return { ok: false, code: "unknown-object" };
    if (!safeAttack(attackId) || !safeInt(amount, 1, 1e3) || source !== "player") return { ok: false, code: "invalid-damage" };
    if (r.hits.some((h) => h.attackId === attackId)) return { ok: false, code: "duplicate-hit" };
    if (r.destroyed) return { ok: false, code: "already-destroyed" };
    const def = defs2.get(id2), damage = Math.min(r.hp, amount), hp = r.hp - damage, state = stage(hp, def.maxHp);
    const next = { id: id2, hp, state, frame: def.frames[state], destroyed: hp === 0, onceLoot: hp === 0, hits: [...r.hits, { attackId, damage }] };
    const drop = next.destroyed ? makeDrop(id2, def.itemId, def.x, def.y, def.ownerRef, attackId) : null;
    const event = next.destroyed && def.ownerRef ? owned(def, attackId) : null;
    if (drop && this.drops.some((x) => x.id === drop.id)) throw new Error("A3 object invariant: duplicate drop");
    this.objectRows = this.objectRows.map((x) => x.id === id2 ? next : x);
    if (drop) this.drops = [...this.drops, drop];
    if (event) this.ownedEvents = [...this.ownedEvents, event];
    return { ok: true, code: next.destroyed ? "destroyed" : "damaged", object: copy(next), drop: copy(drop), ownedEvent: copy(event) };
  }
  enemyDefeated(id2, x, y, surfaceId, attackId) {
    if (!knownEnemy(id2)) return { ok: false, code: "unknown-enemy" };
    if (!safeAttack(attackId)) return { ok: false, code: "invalid-attack" };
    if (surfaceId !== GROUND_SURFACE || !canStandOn(surfaceId, x, y, 1) || this.blocks(x, y, surfaceId, 1)) return { ok: false, code: "invalid-position" };
    if (this.drops.some((d2) => d2.sourceId === id2)) return { ok: false, code: "already-dropped" };
    const drop = makeDrop(id2, ENEMY_LOOT_SOURCES[id2], x, y, null, attackId);
    this.drops = [...this.drops, drop];
    return { ok: true, code: "created", drop: copy(drop) };
  }
  nearestLoot(actor) {
    if (actor.surfaceId !== GROUND_SURFACE || actor.z !== 0 || !finite(actor.x) || !finite(actor.y)) return null;
    const ds = this.drops.filter((d2) => !d2.claimed && Math.hypot(actor.x - d2.x, actor.y - d2.y) <= PICKUP_RANGE && !this.segmentBlocked(actor, d2, actor.surfaceId, 2) && walkSegmentClear(actor, d2, actor.surfaceId, 2)).sort((a, b) => Math.hypot(actor.x - a.x, actor.y - a.y) - Math.hypot(actor.x - b.x, actor.y - b.y) || a.id.localeCompare(b.id));
    return ds[0] ? copy(ds[0]) : null;
  }
  pickup(id2, actor) {
    const d2 = this.drops.find((x) => x.id === id2);
    if (!d2) return { ok: false, code: "unknown-drop" };
    if (d2.claimed) return { ok: false, code: "already-claimed" };
    if (actor.surfaceId !== GROUND_SURFACE || actor.z !== 0) return { ok: false, code: "wrong-height" };
    if (!finite(actor.x) || !finite(actor.y) || Math.hypot(actor.x - d2.x, actor.y - d2.y) > PICKUP_RANGE) return { ok: false, code: "out-of-range" };
    if (!canStandOn(actor.surfaceId, actor.x, actor.y, 1) || this.blocks(actor.x, actor.y, actor.surfaceId, 1) || this.segmentBlocked(actor, d2, actor.surfaceId, 2) || !walkSegmentClear(actor, d2, actor.surfaceId, 2)) return { ok: false, code: "blocked" };
    if (this.inventory.length >= INVENTORY_CAPACITY) return { ok: false, code: "bag-full" };
    const next = { ...d2, claimed: true }, entry = item(next);
    this.drops = this.drops.map((x) => x.id === id2 ? next : x);
    this.inventory = [...this.inventory, entry];
    return { ok: true, code: "picked-up", drop: copy(next), item: copy(entry) };
  }
};
function validateObjectsSnapshot(raw) {
  if (!exactKeys(raw, ["schemaVersion", "objects", "drops", "inventory", "ownedEvents"]) || raw.schemaVersion !== A3_OBJECT_SCHEMA) fail2("schema");
  const x = raw;
  if (!Array.isArray(x.objects) || x.objects.length !== OBJECT_DEFS.length) fail2("object count");
  const rows = [];
  for (let i = 0; i < OBJECT_DEFS.length; i++) {
    const r = x.objects[i], def = OBJECT_DEFS[i];
    if (!exactKeys(r, ["id", "hp", "state", "frame", "destroyed", "onceLoot", "hits"]) || r.id !== def.id || !safeInt(r.hp, 0, def.maxHp) || !Array.isArray(r.hits) || r.hits.length > def.maxHp) fail2("invalid object " + def.id);
    const hits = [], ids = /* @__PURE__ */ new Set();
    let total = 0;
    for (const h of r.hits) {
      if (!exactKeys(h, ["attackId", "damage"]) || !safeAttack(h.attackId) || ids.has(h.attackId) || !safeInt(h.damage, 1, def.maxHp - total)) fail2("invalid hit history " + def.id);
      ids.add(h.attackId);
      total += h.damage;
      hits.push({ attackId: h.attackId, damage: h.damage });
    }
    const hp = def.maxHp - total, wantStage = stage(hp, def.maxHp), dead = hp === 0;
    if (r.hp !== hp || r.state !== wantStage || r.frame !== def.frames[wantStage] || r.destroyed !== dead || r.onceLoot !== dead) fail2("derived object state " + def.id);
    rows.push({ id: def.id, hp, state: wantStage, frame: def.frames[wantStage], destroyed: dead, onceLoot: dead, hits });
  }
  if (!Array.isArray(x.drops) || x.drops.length > OBJECT_DEFS.length + Object.keys(ENEMY_LOOT_SOURCES).length) fail2("drop count");
  const drops = [], seenDrop = /* @__PURE__ */ new Set(), seenSource = /* @__PURE__ */ new Set();
  for (const d2 of x.drops) {
    if (!exactKeys(d2, ["id", "sourceId", "itemId", "x", "y", "surfaceId", "z", "ownerRef", "attackId", "roll", "claimed"]) || typeof d2.sourceId !== "string" || typeof d2.id !== "string" || d2.id !== dropId(d2.sourceId) || seenDrop.has(d2.id) || seenSource.has(d2.sourceId) || d2.surfaceId !== GROUND_SURFACE || d2.z !== 0 || d2.roll !== 0 || typeof d2.claimed !== "boolean" || !safeAttack(d2.attackId) || !finite(d2.x) || !finite(d2.y)) fail2("invalid drop");
    const dx = d2.x, dy = d2.y;
    const def = defs2.get(d2.sourceId), row = rows.find((r) => r.id === d2.sourceId);
    if (def) {
      if (!row?.destroyed || d2.itemId !== def.itemId || d2.ownerRef !== def.ownerRef || d2.attackId !== row.hits.at(-1)?.attackId || d2.x !== def.x || d2.y !== def.y) fail2("object drop provenance");
    } else if (!knownEnemy(d2.sourceId) || d2.itemId !== ENEMY_LOOT_SOURCES[d2.sourceId] || d2.ownerRef !== null || !canStandOn(GROUND_SURFACE, d2.x, d2.y, 1) || rows.some((r) => !r.destroyed && objectContains(defs2.get(r.id), dx, dy, 1))) fail2("enemy drop provenance");
    seenDrop.add(d2.id);
    seenSource.add(d2.sourceId);
    drops.push(d2);
  }
  for (const r of rows) if (r.destroyed !== seenSource.has(r.id)) fail2("missing or premature object drop");
  if (!Array.isArray(x.inventory) || x.inventory.length > INVENTORY_CAPACITY) fail2("bag capacity");
  const inventory = [], claimed = /* @__PURE__ */ new Set();
  for (const i of x.inventory) {
    if (!exactKeys(i, ["dropId", "itemId", "sourceId", "ownerRef"]) || typeof i.dropId !== "string" || claimed.has(i.dropId)) fail2("duplicate or invalid bag row");
    const d2 = drops.find((d3) => d3.id === i.dropId);
    if (!d2?.claimed || i.itemId !== d2.itemId || i.sourceId !== d2.sourceId || i.ownerRef !== d2.ownerRef) fail2("bag provenance");
    claimed.add(i.dropId);
    inventory.push(item(d2));
  }
  for (const d2 of drops) if (d2.claimed !== claimed.has(d2.id)) fail2("claimed flag mismatch");
  if (!Array.isArray(x.ownedEvents) || x.ownedEvents.length > OBJECT_DEFS.length) fail2("owned events");
  const expected = rows.flatMap((r) => {
    const d2 = defs2.get(r.id);
    return r.destroyed && d2.ownerRef ? [owned(d2, r.hits.at(-1).attackId)] : [];
  });
  const owns = [], eventIds = /* @__PURE__ */ new Set();
  for (const e of x.ownedEvents) {
    if (!exactKeys(e, ["id", "actionId", "objectId", "ownerRef", "attackId", "dropId"]) || typeof e.id !== "string" || eventIds.has(e.id)) fail2("invalid owned event");
    const want = expected.find((x2) => x2.id === e.id);
    if (!want || Object.keys(want).some((k) => want[k] !== e[k])) fail2("owned event provenance");
    eventIds.add(e.id);
    owns.push(want);
  }
  if (owns.length !== expected.length) fail2("missing owned event");
  return copy({ schemaVersion: A3_OBJECT_SCHEMA, objects: rows, drops, inventory, ownedEvents: owns });
}

// src/a4/core.ts
var A4_CONTENT_VERSION = "VS.A4.1";
var PLAYER_ID = "PLAYER.VS.01";
var MELEE_STAGES = Object.freeze([
  Object.freeze({ windup: 12, active: 6, recovery: 18, cost: 12, damage: 24, range: 58, halfAngleCos: 0.5, bufferStart: 22, bufferEnd: 33 }),
  Object.freeze({ windup: 10, active: 5, recovery: 16, cost: 14, damage: 26, range: 64, halfAngleCos: 0.45, bufferStart: 19, bufferEnd: 28 }),
  Object.freeze({ windup: 14, active: 7, recovery: 22, cost: 18, damage: 32, range: 68, halfAngleCos: 0.4, bufferStart: 0, bufferEnd: 0 })
]);
var RANGED_PROFILE = Object.freeze({ windup: 16, active: 1, recovery: 22, cost: 16, damage: 18, range: 320, halfAngleCos: 1, bufferStart: 0, bufferEnd: 0, projectileSpeed: 300 });
var ENEMY_PROFILES = Object.freeze({
  melee: Object.freeze({ hp: 60, aggro: 128, leash: 320, speed: 84, windup: 28, active: 6, recovery: 36, stagger: 10, range: 52, halfAngleCos: 0.5, damage: 14 }),
  guard: Object.freeze({ hp: 92, aggro: 128, leash: 320, speed: 76, windup: 40, active: 6, recovery: 46, stagger: 10, range: 60, halfAngleCos: 0.45, damage: 26, guardTicks: 22, guardScale: 0.3 }),
  ranged: Object.freeze({ hp: 56, aggro: 176, leash: 320, speed: 78, windup: 30, active: 1, recovery: 34, stagger: 10, range: 320, halfAngleCos: 1, damage: 12, projectileSpeed: 270, shortRange: 58, shortWindup: 18, shortActive: 5, shortRecovery: 26, shortDamage: 12 })
});
var PROFILE = Object.freeze({
  scope: "A4_TECHNICAL_SAMPLE_NOT_FINAL_BALANCE",
  actorHp: 100,
  actorStamina: 100,
  staminaRegen: 0.25,
  attack: MELEE_STAGES[0],
  meleeStages: MELEE_STAGES,
  ranged: RANGED_PROFILE,
  dodge: Object.freeze({ ticks: 18, invulnerableStart: 3, invulnerableEnd: 12, cost: 20, speed: 2 }),
  guard: Object.freeze({ perfectTicks: 8, drain: 0.35, perfectCost: 12, blockCost: 15, blockScale: 0.5, faceCos: 0.5, counterTicks: 36, counterMultiplier: 1.5 }),
  stagger: 10,
  enemy: ENEMY_PROFILES.melee,
  enemies: ENEMY_PROFILES,
  projectileRadius: 3,
  projectileMax: 12
});
var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
var unit = (x, y, fallback = { x: 1, y: 0 }) => {
  const n = Math.hypot(x, y);
  return n > 1e-8 ? { x: x / n, y: y / n } : fallback;
};
var actorNew = (p) => ({ ...p, z: 0, surfaceId: GROUND_SURFACE, verticalVelocity: 0, mode: "free", timer: 0, hp: PROFILE.actorHp, maxHp: PROFILE.actorHp, stamina: PROFILE.actorStamina, maxStamina: PROFILE.actorStamina, faceX: 1, faceY: 0, attackId: 0, weapon: "melee", attackStage: 0, chainQueued: false, counterRemaining: 0, guardHeld: false, counterAttack: false });
var enemyNew = (d2) => ({ ...d2, mode: "idle", timer: 0, hp: ENEMY_PROFILES[d2.kind].hp, maxHp: ENEMY_PROFILES[d2.kind].hp, faceX: -1, faceY: 0, attackId: 0, attackKind: null, telegraph: null, hitResolved: false });
var copy2 = (v) => JSON.parse(JSON.stringify(v));
var surfaceOk = (s) => s === GROUND_SURFACE || s === RAISED_SURFACE;
var defFor = (e) => a4World.enemies.find((d2) => d2.id === e.id);
function playerAttackProfile(a) {
  return a.weapon === "ranged" ? RANGED_PROFILE : MELEE_STAGES[Math.max(0, Math.min(2, a.attackStage - 1))];
}
function enemyAttackProfile(e) {
  const p = ENEMY_PROFILES[e.kind];
  if (e.kind === "ranged" && e.attackKind === "short") {
    const q = ENEMY_PROFILES.ranged;
    return { windup: q.shortWindup, active: q.shortActive, recovery: q.shortRecovery, damage: q.shortDamage, range: q.shortRange, halfAngleCos: 0.5 };
  }
  return p;
}
function cone(origin, face, target, range, cos) {
  const d2 = dist(origin, target);
  return d2 <= range && (d2 < 1e-8 || ((target.x - origin.x) * face.x + (target.y - origin.y) * face.y) / d2 >= cos);
}
function sameHeightHit(attacker, target, face, range, cos, objects, ignoreId, water = WATER_LOW) {
  return attacker.surfaceId === target.surfaceId && attacker.z === target.z && cone(attacker, face, target, range, cos) && walkSegmentClear(attacker, target, attacker.surfaceId) && !(objects?.segmentBlocked(attacker, target, attacker.surfaceId, 2, ignoreId) ?? false) && !waterSegmentBlocked(water, attacker, target, attacker.surfaceId, 2);
}
function projectWalk(s, points, last) {
  const visited = new Set(s.visitedTiles), locations3 = new Set(s.discoveredLocationIds), wps = new Set(s.discoveredWaypointIds);
  for (const p of points) {
    const t = worldToTile(p.x, p.y);
    visited.add(tileIndex(t.tx, t.ty));
    const c = tileCenter(t.tx, t.ty);
    const loc = locationAt(c.x, c.y), wp = waypointAt(c.x, c.y);
    if (loc) locations3.add(loc.id);
    if (wp) wps.add(wp.id);
  }
  return validateSnapshot({
    ...s,
    x: last.x,
    y: last.y,
    safeX: last.x,
    safeY: last.y,
    visitedTiles: [...visited].sort((a, b) => a - b),
    discoveredLocationIds: world.locations.filter((l) => locations3.has(l.id)).map((l) => l.id),
    discoveredWaypointIds: world.waypoints.filter((w) => wps.has(w.id)).map((w) => w.id)
  });
}
function moveSwept(p, dx, dy, surfaceId, objects, water = WATER_LOW, maxSubstep = 2.4) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / maxSubstep)), occupied = [];
  let x = p.x, y = p.y;
  const good = (x2, y2) => canStandOn(surfaceId, x2, y2) && !objects.blocks(x2, y2, surfaceId) && !waterBlocked(water, x2, y2, surfaceId);
  for (let i = 0; i < n; i++) {
    const nx = x + dx / n, ny = y + dy / n;
    if (good(nx, y)) {
      x = nx;
      occupied.push({ x, y });
    }
    if (good(x, ny)) {
      y = ny;
      occupied.push({ x, y });
    }
  }
  return { point: { x, y }, occupied };
}
function objectContains2(def, x, y, radius) {
  const px = Math.max(def.x - def.width / 2, Math.min(def.x + def.width / 2, x)), py = Math.max(def.y - def.height / 2, Math.min(def.y + def.height / 2, y));
  return Math.hypot(x - px, y - py) <= radius;
}
var isAggro = (a, e, fromSpawn = false) => {
  const p = ENEMY_PROFILES[e.kind], d2 = defFor(e);
  const awareness = e.hp < e.maxHp ? p.leash : p.aggro;
  return e.hp > 0 && a.mode !== "airborne" && a.surfaceId === GROUND_SURFACE && dist(fromSpawn ? d2 : e, a) <= awareness && dist(a, d2) <= p.leash && dist(e, d2) <= p.leash;
};
var A4Core = class _A4Core {
  #ground;
  #actor;
  #enemies = a4World.enemies.map(enemyNew);
  #projectiles = [];
  #objects = new A3Objects();
  #water = WATER_LOW;
  #heightVisited = false;
  #checkpoint;
  #sequence = 0;
  #queue = null;
  #events = [];
  #jump = null;
  #dx = 0;
  #dy = 0;
  #playerHits = /* @__PURE__ */ new Set();
  #crossRejected = /* @__PURE__ */ new Set();
  #shotFired = false;
  #dodgeDir = { x: 1, y: 0 };
  #attackFace = { x: 1, y: 0 };
  #guardPerfectUsed = false;
  #bufferNotice = false;
  #landingGuard;
  constructor(options = {}) {
    this.#ground = new A1Core();
    this.#actor = actorNew(this.#ground.position);
    this.#checkpoint = { ...this.#ground.position, surfaceId: GROUND_SURFACE };
    this.#landingGuard = options.landingGuard;
  }
  static fromSnapshot(input, options = {}) {
    const s = validateA4Snapshot(input), c = new _A4Core(options);
    c.#ground = A1Core.fromSnapshot(s.ground);
    c.#actor = copy2(s.actor);
    c.#enemies = copy2(s.enemies);
    c.#objects = A3Objects.fromSnapshot(s.objects);
    c.#water = s.water;
    c.#heightVisited = s.heightVisited;
    c.#checkpoint = { ...s.checkpoint };
    c.#sequence = s.sequence;
    return c;
  }
  get position() {
    return { x: this.#actor.x, y: this.#actor.y };
  }
  get currentTick() {
    return this.#ground.currentTick;
  }
  get surfaceId() {
    return this.#actor.surfaceId;
  }
  get height() {
    return this.#actor.z;
  }
  get water() {
    return this.#water;
  }
  get waterPhase() {
    return this.#water;
  }
  get heightVisited() {
    return this.#heightVisited;
  }
  currentLocation() {
    return this.#actor.mode === "airborne" ? null : a4LocationAt(this.#actor.x, this.#actor.y, this.#actor.z, this.#actor.surfaceId);
  }
  discoveredLocationIds() {
    return a4DiscoveredLocationIds(this.#ground.snapshot(), this.#heightVisited);
  }
  objectDestroyed(id2) {
    return this.#objects.snapshot().objects.some((o) => o.id === id2 && o.destroyed);
  }
  ownedDamageEvents() {
    return this.#objects.snapshot().ownedEvents;
  }
  /** World physical effect is atomic; story layer must mirror only a successful
   * explicit confirmation. No phase rewind or new fog/activation is allowed. */
  #waterSafety(p) {
    const a = { ...this.#actor, x: p.x, y: p.y, z: 0, surfaceId: GROUND_SURFACE };
    return canStandOn(GROUND_SURFACE, p.x, p.y) && !this.#objects.blocks(p.x, p.y, GROUND_SURFACE) && this.#enemies.every((e) => e.hp === 0 || !isAggro(a, e) && !isAggro(a, e, true));
  }
  waterPreview(next = WATER_RISE) {
    return waterTransition(this.#water, next, true, this.#actor, this.#ground.snapshot(), this.canSave(), (p) => this.#waterSafety(p));
  }
  setWater(next, confirmed) {
    const ground2 = this.#ground.snapshot();
    const plan = waterTransition(this.#water, next, confirmed, this.#actor, ground2, this.canSave(), (p) => this.#waterSafety(p));
    if (!plan.ok || plan.code === "water-unchanged") return plan;
    const relocated = plan.relocated ? validateSnapshot({ ...ground2, x: plan.to.x, y: plan.to.y, safeX: plan.to.x, safeY: plan.to.y }) : ground2;
    if (plan.relocated) {
      this.#ground.hydrate(relocated);
      this.#sync();
      this.#dx = this.#dy = 0;
    }
    this.#water = plan.water;
    this.#checkpoint = { x: this.#actor.x, y: this.#actor.y, surfaceId: this.#actor.surfaceId };
    this.#emit("water-raised", "player", { targetId: WATER_RISE });
    if (plan.relocated) this.#emit("water-safe-move", "player", { target: "player", targetId: "LOC.VS.FERRY" });
    return plan;
  }
  groundSnapshot() {
    return this.#ground.snapshot();
  }
  isVisited(tx, ty) {
    return this.#ground.isVisited(tx, ty);
  }
  currentWaypoint() {
    return this.#actor.surfaceId === GROUND_SURFACE && this.#actor.mode !== "airborne" ? this.#ground.currentWaypoint() : null;
  }
  setMovement(dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) {
      this.#dx = this.#dy = 0;
      return;
    }
    const n = Math.max(1, Math.hypot(dx, dy));
    this.#dx = dx / n;
    this.#dy = dy / n;
  }
  #safeEncounter() {
    return this.#projectiles.length === 0 && this.#enemies.every((e) => e.mode === "defeated" || e.mode === "idle" && !isAggro(this.#actor, e) && !isAggro(this.#actor, e, true));
  }
  canSave() {
    return !this.#queue && !this.#jump && this.#actor.mode === "free" && !this.#actor.guardHeld && this.#actor.counterRemaining === 0 && this.#safeEncounter();
  }
  saveSnapshot() {
    if (!this.canSave()) throw Error("A4 unsafe checkpoint: finish active action/encounter");
    const s = this.snapshot();
    s.events = [];
    return validateA4Snapshot(s);
  }
  snapshot() {
    return { schemaVersion: 1, contentVersion: A4_CONTENT_VERSION, tick: this.currentTick, water: this.#water, heightVisited: this.#heightVisited, ground: this.#ground.snapshot(), actor: copy2(this.#actor), jump: copy2(this.#jump), enemies: copy2(this.#enemies), projectiles: copy2(this.#projectiles), objects: this.#objects.snapshot(), checkpoint: { ...this.#checkpoint }, sequence: this.#sequence, queued: copy2(this.#queue), events: copy2(this.#events) };
  }
  #emit(type, source, extra = {}) {
    this.#events.push({ type, source, tick: this.currentTick, sourceId: source === "player" ? PLAYER_ID : extra.sourceId, ...extra });
  }
  #available() {
    if (this.#actor.mode === "defeated") return { ok: false, code: "defeated" };
    if (this.#queue || this.#actor.mode !== "free" || this.#actor.guardHeld) return { ok: false, code: "busy" };
    return null;
  }
  #allowedPose(id2, x, y, radius = PLAYER_RADIUS) {
    return canStandOn(id2, x, y, radius) && !this.#objects.blocks(x, y, id2, radius) && !waterBlocked(this.#water, x, y, id2, radius);
  }
  #jumpClear(l) {
    const a = this.#actor;
    if (!sweepJump(a, l) || !this.#allowedPose(l.toSurfaceId, l.to.x, l.to.y)) return false;
    const count = Math.max(JUMP_TICKS, Math.ceil(dist(a, l.to) / 1.5)), to = { ...l.to, z: heightAt(l.toSurfaceId) };
    for (let i = 0; i <= count; i++) {
      const p = jumpPose(a, to, i, count);
      if (this.#objects.blocks(p.x, p.y, GROUND_SURFACE) || waterBlocked(this.#water, p.x, p.y, GROUND_SURFACE)) return false;
    }
    return true;
  }
  jump(linkId) {
    const bad = this.#available();
    if (bad) return bad;
    const a = this.#actor, l = findJumpLink(a.surfaceId, a.x, a.y, linkId);
    if (!l) return { ok: false, code: "no-link" };
    if (Math.hypot(this.#dx, this.#dy) > 0.2) {
      const v = unit(l.to.x - l.from.x, l.to.y - l.from.y);
      if (this.#dx * v.x + this.#dy * v.y < -0.2) return { ok: false, code: "no-link" };
    }
    if (!this.#jumpClear(l)) return { ok: false, code: "unsafe-jump" };
    this.#queue = { kind: "jump", linkId: l.id };
    return { ok: true, code: "queued" };
  }
  attack() {
    const a = this.#actor;
    if (a.mode === "attack.recovery" && a.weapon === "melee" && a.attackStage < 3) {
      const p = playerAttackProfile(a);
      if (a.chainQueued || a.timer < p.bufferStart || a.timer > p.bufferEnd) return { ok: false, code: "chain-window" };
      if (a.stamina < MELEE_STAGES[a.attackStage].cost) return { ok: false, code: "insufficient-stamina" };
      a.chainQueued = true;
      this.#bufferNotice = true;
      return { ok: true, code: "chain-buffered" };
    }
    const counter = a.weapon === "melee" && a.counterRemaining > 0 && (a.mode === "guard" || a.mode === "free") && !this.#queue;
    if (!counter) {
      const bad = this.#available();
      if (bad) return bad;
    }
    if (a.stamina < playerAttackProfile({ ...a, attackStage: 1 }).cost) return { ok: false, code: "insufficient-stamina" };
    if (counter) a.guardHeld = false;
    this.#queue = { kind: "attack", counter };
    return { ok: true, code: "queued" };
  }
  dodge() {
    const bad = this.#available();
    if (bad) return bad;
    if (this.#actor.stamina < PROFILE.dodge.cost) return { ok: false, code: "insufficient-stamina" };
    this.#queue = { kind: "dodge" };
    return { ok: true, code: "queued" };
  }
  guard(held) {
    const a = this.#actor;
    if (!held) {
      a.guardHeld = false;
      return { ok: true, code: "guard-released" };
    }
    if (a.mode === "defeated") return { ok: false, code: "defeated" };
    if (this.#queue || !(a.mode === "free" || a.mode === "guard")) return { ok: false, code: "busy" };
    if (a.stamina < PROFILE.guard.perfectCost) return { ok: false, code: "insufficient-stamina" };
    a.guardHeld = true;
    return { ok: true, code: "guard-held" };
  }
  setGuard(held) {
    return this.guard(held);
  }
  setWeapon(weapon) {
    if (weapon !== "melee" && weapon !== "ranged") return { ok: false, code: "unknown-weapon" };
    const bad = this.#available();
    if (bad) return bad;
    this.#actor.weapon = weapon;
    if (weapon === "ranged") this.#actor.counterRemaining = 0;
    return { ok: true, code: "weapon-switched" };
  }
  switchWeapon() {
    return this.setWeapon(this.#actor.weapon === "melee" ? "ranged" : "melee");
  }
  #toFree() {
    const a = this.#actor;
    a.mode = "free";
    a.timer = 0;
    a.attackId = 0;
    a.verticalVelocity = 0;
    a.attackStage = 0;
    a.chainQueued = false;
    a.counterAttack = false;
    this.#playerHits.clear();
    this.#crossRejected.clear();
    this.#shotFired = false;
  }
  #commitProjection(points, last) {
    const clean = projectWalk(this.#ground.snapshot(), points, last);
    this.#ground.hydrate(clean);
    this.#actor.x = last.x;
    this.#actor.y = last.y;
  }
  #sync() {
    const p = this.#ground.position;
    this.#actor.x = p.x;
    this.#actor.y = p.y;
  }
  #neutralTick() {
    this.#ground.setMovement(0, 0);
    this.#ground.step();
  }
  #startAttack(stage3, counter) {
    const a = this.#actor, p = playerAttackProfile({ ...a, attackStage: stage3 }), f = unit(this.#dx, this.#dy, { x: a.faceX, y: a.faceY });
    if (a.stamina + 1e-9 < p.cost) {
      this.#toFree();
      return;
    }
    a.stamina -= p.cost;
    a.mode = "attack.windup";
    a.timer = 0;
    a.attackId = ++this.#sequence;
    a.faceX = f.x;
    a.faceY = f.y;
    a.attackStage = stage3;
    a.chainQueued = false;
    a.counterAttack = counter;
    if (counter) a.counterRemaining = 0;
    this.#attackFace = f;
    this.#playerHits.clear();
    this.#crossRejected.clear();
    this.#shotFired = false;
    this.#emit("attack-start", "player", { attackId: a.attackId, stage: stage3, kind: a.weapon === "ranged" ? "ranged" : "melee" });
    if (stage3 > 1) this.#emit("chain-start", "player", { attackId: a.attackId, stage: stage3 });
    if (counter) this.#emit("counter-start", "player", { attackId: a.attackId, stage: stage3 });
  }
  #begin() {
    const q = this.#queue;
    this.#queue = null;
    const a = this.#actor;
    if (q?.kind === "attack" && q.counter && a.mode === "guard") {
      this.#toFree();
      a.guardHeld = false;
    }
    if (!q) {
      if (a.mode === "free" && a.guardHeld) {
        a.mode = "guard";
        a.timer = 0;
        this.#guardPerfectUsed = false;
        this.#emit("guard-start", "player");
      }
      return;
    }
    if (a.mode !== "free") return;
    const face = unit(this.#dx, this.#dy, { x: a.faceX, y: a.faceY });
    if (q.kind === "jump") {
      const l = findJumpLink(a.surfaceId, a.x, a.y, q.linkId);
      if (!l || !this.#jumpClear(l)) return;
      this.#jump = { linkId: l.id, from: { x: a.x, y: a.y, z: a.z, surfaceId: a.surfaceId }, to: { ...l.to, z: heightAt(l.toSurfaceId), surfaceId: l.toSurfaceId }, elapsed: 0, total: JUMP_TICKS };
      a.mode = "airborne";
      a.timer = 0;
      this.#emit("jump-start", "player");
      return;
    }
    if (q.kind === "attack") {
      this.#startAttack(1, q.counter && a.counterRemaining > 0);
      return;
    }
    if (q.kind === "dodge" && a.stamina >= PROFILE.dodge.cost) {
      a.stamina -= PROFILE.dodge.cost;
      a.mode = "dodge";
      a.timer = 0;
      a.faceX = face.x;
      a.faceY = face.y;
      this.#dodgeDir = face;
      this.#emit("dodge-start", "player");
    }
  }
  #walk(scale) {
    const a = this.#actor, step = WALK_SPEED / FIXED_HZ, dx = this.#dx * scale, dy = this.#dy * scale, x = a.x + dx * step;
    const allowedX = this.#allowedPose(a.surfaceId, x, a.y) ? dx : 0;
    const y = a.y + dy * step, allowedY = this.#allowedPose(a.surfaceId, a.x + allowedX * step, y) ? dy : 0;
    this.#ground.setMovement(allowedX, allowedY);
    this.#ground.step();
    this.#sync();
  }
  #airborne() {
    this.#neutralTick();
    const j = this.#jump, a = this.#actor;
    j.elapsed++;
    a.timer = j.elapsed;
    const p = jumpPose(j.from, j.to, j.elapsed, j.total);
    if (!canStand(p.x, p.y) || p.z < 0 || p.z > MAX_HEIGHT || this.#objects.blocks(p.x, p.y, GROUND_SURFACE) || waterBlocked(this.#water, p.x, p.y, GROUND_SURFACE)) {
      this.#land(false);
      return;
    }
    a.x = p.x;
    a.y = p.y;
    a.z = p.z;
    a.verticalVelocity = p.verticalVelocity;
    if (j.elapsed >= j.total) {
      let allowed2 = this.#allowedPose(j.to.surfaceId, j.to.x, j.to.y);
      try {
        allowed2 = allowed2 && (this.#landingGuard?.(j.to, j.to.surfaceId) ?? true);
      } catch {
        allowed2 = false;
      }
      this.#land(allowed2);
    }
  }
  #land(ok) {
    const j = this.#jump, a = this.#actor;
    let dest = ok ? j.to : j.from;
    if (ok) {
      try {
        this.#commitProjection([dest], dest);
      } catch {
        ok = false;
        dest = j.from;
      }
    }
    if (!ok) this.#sync();
    a.x = dest.x;
    a.y = dest.y;
    a.z = dest.z;
    a.surfaceId = dest.surfaceId;
    a.verticalVelocity = 0;
    if (ok && dest.surfaceId === RAISED_SURFACE) this.#heightVisited = true;
    this.#jump = null;
    this.#toFree();
    this.#emit(ok ? "jump-land" : "jump-fallback", "player");
  }
  #damageObject(def, id2, amount) {
    const r = this.#objects.damage(def.id, id2, amount, "player");
    if (!r.ok) return false;
    this.#emit(r.code === "destroyed" ? "object-destroyed" : "object-damaged", "player", { target: "object", targetId: def.id, attackId: id2, amount: r.object.hits.at(-1).damage });
    if (r.drop) this.#emit("loot-created", "player", { target: "loot", targetId: r.drop.id, attackId: id2 });
    return true;
  }
  #enemyIdle(e) {
    e.mode = "idle";
    e.timer = 0;
    e.attackId = 0;
    e.attackKind = null;
    e.telegraph = null;
    e.hitResolved = false;
  }
  #enemyStagger(e) {
    if (e.mode === "stagger") return;
    e.mode = "stagger";
    e.timer = 0;
    e.attackId = 0;
    e.attackKind = null;
    e.telegraph = null;
    e.hitResolved = false;
  }
  #hitEnemy(e, raw, origin, id2, counter = false) {
    if (e.hp <= 0) return;
    let damage = raw;
    if (e.kind === "guard" && e.mode === "guard" && !counter && cone(e, { x: e.faceX, y: e.faceY }, origin, 500, 0.45)) {
      damage = Math.max(1, Math.floor(raw * ENEMY_PROFILES.guard.guardScale));
      this.#emit("enemy-guard", "enemy", { sourceId: e.id, target: "player", targetId: PLAYER_ID, attackId: id2, amount: damage });
    }
    const amount = Math.min(e.hp, damage);
    if (amount === e.hp) {
      const loot = this.#objects.enemyDefeated(e.id, e.x, e.y, e.surfaceId, id2);
      if (!loot.ok && loot.code !== "already-dropped") throw Error("A4 enemy death loot transaction refused: " + loot.code);
      if (loot.ok) this.#emit("loot-created", "player", { target: "loot", targetId: loot.drop.id, attackId: id2 });
    }
    e.hp -= amount;
    this.#emit("hit", "player", { target: "enemy", targetId: e.id, amount, attackId: id2 });
    if (counter) this.#emit("counter-hit", "player", { target: "enemy", targetId: e.id, amount, attackId: id2 });
    if (e.hp === 0) {
      e.mode = "defeated";
      e.timer = 0;
      e.attackId = 0;
      e.attackKind = null;
      e.telegraph = null;
      e.hitResolved = false;
      this.#emit("defeated", "enemy", { sourceId: e.id });
    } else if (e.mode === "guard" && !counter) {
    } else if (e.mode !== "active") this.#enemyStagger(e);
  }
  #hitPlayer(amount, origin, id2, enemy) {
    const a = this.#actor;
    if (a.hp <= 0 || a.mode === "airborne") return;
    if (a.mode === "dodge" && a.timer >= PROFILE.dodge.invulnerableStart && a.timer <= PROFILE.dodge.invulnerableEnd) {
      this.#emit("dodge-evade", "player", { target: "enemy", targetId: enemy.id, attackId: id2 });
      return;
    }
    const g = PROFILE.guard;
    if (a.mode === "guard" && a.guardHeld && cone(a, { x: a.faceX, y: a.faceY }, origin, 600, g.faceCos)) {
      if (a.timer <= g.perfectTicks && !this.#guardPerfectUsed && a.stamina >= g.perfectCost) {
        this.#guardPerfectUsed = true;
        a.stamina -= g.perfectCost;
        a.counterRemaining = g.counterTicks;
        this.#emit("guard-perfect", "player", { target: "enemy", targetId: enemy.id, attackId: id2 });
        if (enemy.kind === "guard" && enemy.attackKind === "heavy" && enemy.hp > 0) this.#enemyStagger(enemy);
        return;
      }
      if (a.stamina >= g.blockCost) {
        a.stamina -= g.blockCost;
        const damage2 = Math.min(a.hp, Math.ceil(amount * g.blockScale));
        a.hp -= damage2;
        this.#emit("guard-block", "player", { target: "enemy", targetId: enemy.id, attackId: id2, amount: damage2 });
        this.#emit("hit", "enemy", { sourceId: enemy.id, target: "player", targetId: PLAYER_ID, attackId: id2, amount: damage2 });
        if (a.hp === 0) this.#defeatPlayer(enemy);
        return;
      }
      a.stamina = 0;
      this.#emit("guard-break", "player", { target: "enemy", targetId: enemy.id, attackId: id2 });
    }
    const damage = Math.min(a.hp, amount);
    a.hp -= damage;
    this.#emit("hit", "enemy", { sourceId: enemy.id, target: "player", targetId: PLAYER_ID, amount: damage, attackId: id2 });
    if (a.hp === 0) {
      this.#defeatPlayer(enemy);
      return;
    }
    this.#interrupt();
    a.mode = "stagger";
    a.timer = 0;
    this.#emit("stagger", "player");
  }
  #interrupt() {
    const a = this.#actor;
    a.attackId = 0;
    a.attackStage = 0;
    a.chainQueued = false;
    a.counterRemaining = 0;
    a.counterAttack = false;
    a.guardHeld = false;
    this.#queue = null;
    this.#bufferNotice = false;
    this.#playerHits.clear();
    this.#crossRejected.clear();
    this.#shotFired = false;
  }
  #defeatPlayer(_enemy) {
    const a = this.#actor;
    this.#interrupt();
    a.mode = "defeated";
    a.timer = 0;
    this.#emit("defeated", "player");
    for (const e of this.#enemies) if (e.hp > 0) this.#enemyIdle(e);
    this.#projectiles = [];
  }
  #fire(owner, sourceId, id2, origin, face, range, speed, damage) {
    if (this.#projectiles.length >= PROFILE.projectileMax) {
      this.#emit("projectile-blocked", owner, { sourceId, attackId: id2 });
      return;
    }
    const shot = {
      id: "PROJ.VS." + id2,
      attackId: id2,
      sourceId,
      owner,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      surfaceId: origin.surfaceId,
      vx: face.x * speed / FIXED_HZ,
      vy: face.y * speed / FIXED_HZ,
      remainingTicks: Math.floor(range / (speed / FIXED_HZ)),
      radius: PROFILE.projectileRadius,
      damage
    };
    this.#projectiles.push(shot);
    this.#emit("projectile-fired", owner, { sourceId, attackId: id2, kind: "ranged" });
  }
  #playerAttack() {
    const a = this.#actor;
    a.timer++;
    const p = playerAttackProfile(a), t = a.timer, prior = a.mode;
    if (t <= p.windup) a.mode = "attack.windup";
    else if (t <= p.windup + p.active) {
      a.mode = "attack.active";
      if (prior !== "attack.active") this.#emit("player-active", "player", { attackId: a.attackId, stage: a.attackStage, kind: a.weapon === "ranged" ? "ranged" : "melee" });
      if (a.weapon === "ranged") {
        if (!this.#shotFired) {
          this.#shotFired = true;
          this.#fire("player", PLAYER_ID, a.attackId, a, this.#attackFace, RANGED_PROFILE.range, RANGED_PROFILE.projectileSpeed, p.damage);
        }
      } else {
        const damage = a.counterAttack ? Math.floor(p.damage * PROFILE.guard.counterMultiplier) : p.damage;
        const enemies = [], objects = [];
        for (const e of this.#enemies) {
          if (e.hp <= 0 || this.#playerHits.has(e.id)) continue;
          if (a.surfaceId !== e.surfaceId && cone(a, this.#attackFace, e, p.range, p.halfAngleCos) && !this.#crossRejected.has(e.id)) {
            this.#crossRejected.add(e.id);
            this.#emit("cross-height-rejected", "player", { target: "enemy", targetId: e.id, attackId: a.attackId });
          }
          if (sameHeightHit(a, e, this.#attackFace, p.range, p.halfAngleCos, this.#objects, void 0, this.#water)) enemies.push(e);
        }
        const rows = this.#objects.snapshot().objects;
        for (const o of OBJECT_DEFS) if (!this.#playerHits.has(o.id) && !rows.find((r) => r.id === o.id)?.destroyed && sameHeightHit(a, o, this.#attackFace, p.range, p.halfAngleCos, this.#objects, o.id, this.#water)) objects.push(o);
        for (const e of enemies) {
          this.#playerHits.add(e.id);
          this.#hitEnemy(e, damage, a, a.attackId, a.counterAttack);
        }
        for (const o of objects) {
          this.#playerHits.add(o.id);
          this.#damageObject(o, a.attackId, damage);
        }
      }
    } else if (t <= p.windup + p.active + p.recovery) a.mode = "attack.recovery";
    else if (a.chainQueued && a.weapon === "melee" && a.attackStage < 3) this.#startAttack(a.attackStage + 1, false);
    else this.#toFree();
  }
  #enemyWindup(e, kind) {
    const a = this.#actor, face = unit(a.x - e.x, a.y - e.y, { x: e.faceX, y: e.faceY });
    e.attackKind = kind;
    const p = enemyAttackProfile(e);
    e.mode = "windup";
    e.timer = 0;
    e.attackId = ++this.#sequence;
    e.faceX = face.x;
    e.faceY = face.y;
    e.telegraph = { kind, origin: { x: e.x, y: e.y }, faceX: face.x, faceY: face.y, range: p.range, halfAngleCos: p.halfAngleCos };
    e.hitResolved = false;
    this.#emit("enemy-windup", "enemy", { sourceId: e.id, attackId: e.attackId, kind });
  }
  #enemyLoop(e) {
    const a = this.#actor, p = ENEMY_PROFILES[e.kind], d2 = defFor(e);
    if (e.mode === "defeated") return;
    if (a.mode === "defeated") {
      this.#enemyIdle(e);
      return;
    }
    if (e.mode === "stagger") {
      if (++e.timer >= p.stagger) this.#enemyIdle(e);
      return;
    }
    if (e.mode === "guard") {
      if (!isAggro(a, e)) {
        this.#enemyIdle(e);
        return;
      }
      const f = unit(a.x - e.x, a.y - e.y, { x: e.faceX, y: e.faceY });
      e.faceX = f.x;
      e.faceY = f.y;
      if (++e.timer >= ENEMY_PROFILES.guard.guardTicks) this.#enemyWindup(e, "heavy");
      return;
    }
    if (e.mode === "windup" || e.mode === "active" || e.mode === "recovery") {
      const t = ++e.timer, q = enemyAttackProfile(e), prior = e.mode, kind = e.attackKind;
      if (t <= q.windup) e.mode = "windup";
      else if (t <= q.windup + q.active) {
        e.mode = "active";
        if (prior !== "active") this.#emit("enemy-active", "enemy", { sourceId: e.id, attackId: e.attackId, kind });
        const tele = e.telegraph;
        if (!e.hitResolved) {
          if (kind === "ranged") {
            e.hitResolved = true;
            this.#fire("enemy", e.id, e.attackId, { ...tele.origin, surfaceId: e.surfaceId, z: 0 }, { x: tele.faceX, y: tele.faceY }, q.range, ENEMY_PROFILES.ranged.projectileSpeed, q.damage);
          } else if (a.mode !== "airborne" && sameHeightHit({ ...tele.origin, surfaceId: e.surfaceId, z: 0 }, a, { x: tele.faceX, y: tele.faceY }, q.range, q.halfAngleCos, this.#objects, void 0, this.#water)) {
            e.hitResolved = true;
            this.#hitPlayer(q.damage, tele.origin, e.attackId, e);
          }
        }
      } else if (t <= q.windup + q.active + q.recovery) {
        e.mode = "recovery";
        e.telegraph = null;
      } else this.#enemyIdle(e);
      return;
    }
    if (!isAggro(a, e)) {
      this.#enemyIdle(e);
      return;
    }
    const face = unit(a.x - e.x, a.y - e.y, { x: e.faceX, y: e.faceY });
    e.faceX = face.x;
    e.faceY = face.y;
    const line2 = walkSegmentClear(e, a, e.surfaceId) && !this.#objects.segmentBlocked(e, a, e.surfaceId, 2) && !waterSegmentBlocked(this.#water, e, a, e.surfaceId, 2);
    if (e.kind === "ranged" && line2) {
      this.#enemyWindup(e, dist(e, a) <= ENEMY_PROFILES.ranged.shortRange ? "short" : "ranged");
      return;
    }
    if (e.kind !== "ranged" && sameHeightHit(e, a, face, p.range, p.halfAngleCos, this.#objects, void 0, this.#water)) {
      if (e.kind === "guard") {
        e.mode = "guard";
        e.timer = 0;
        this.#emit("enemy-guard", "enemy", { sourceId: e.id });
        return;
      }
      this.#enemyWindup(e, "melee");
      return;
    }
    e.mode = "chase";
    e.timer = 0;
    const next = moveSwept(e, face.x * p.speed / FIXED_HZ, face.y * p.speed / FIXED_HZ, GROUND_SURFACE, this.#objects, this.#water).point;
    if (dist(next, d2) <= p.leash) {
      e.x = next.x;
      e.y = next.y;
    }
  }
  #updateProjectiles() {
    const keep = [];
    for (const shot of this.#projectiles) {
      if (this.#actor.mode === "defeated") break;
      if (shot.remainingTicks <= 0) continue;
      const substeps = Math.max(1, Math.ceil(Math.hypot(shot.vx, shot.vy) / 2.4));
      let resolved = false;
      for (let i = 0; i < substeps; i++) {
        const x = shot.x + shot.vx / substeps, y = shot.y + shot.vy / substeps, point = { x, y }, prior = { x: shot.x, y: shot.y };
        if (!canStandOn(shot.surfaceId, x, y, shot.radius) || waterBlocked(this.#water, x, y, shot.surfaceId, shot.radius) || waterSegmentBlocked(this.#water, prior, point, shot.surfaceId, shot.radius)) {
          this.#emit("projectile-blocked", shot.owner, { sourceId: shot.sourceId, attackId: shot.attackId });
          resolved = true;
          break;
        }
        const rows = this.#objects.snapshot().objects;
        const blocker = OBJECT_DEFS.find((o) => o.surfaceId === shot.surfaceId && !rows.find((r) => r.id === o.id)?.destroyed && objectContains2(o, x, y, shot.radius));
        if (blocker) {
          if (shot.owner === "player") {
            this.#damageObject(blocker, shot.attackId, shot.damage);
            this.#emit("projectile-hit", "player", { target: "object", targetId: blocker.id, attackId: shot.attackId, amount: shot.damage });
          } else this.#emit("projectile-blocked", "enemy", { sourceId: shot.sourceId, attackId: shot.attackId, target: "object", targetId: blocker.id });
          resolved = true;
          break;
        }
        if (this.#objects.segmentBlocked(prior, point, shot.surfaceId, shot.radius)) {
          this.#emit("projectile-blocked", shot.owner, { sourceId: shot.sourceId, attackId: shot.attackId });
          resolved = true;
          break;
        }
        shot.x = x;
        shot.y = y;
        if (shot.owner === "player") {
          const target = this.#enemies.find((e) => e.hp > 0 && e.surfaceId === shot.surfaceId && e.z === shot.z && dist(e, point) <= PLAYER_RADIUS + shot.radius);
          if (target) {
            this.#hitEnemy(target, shot.damage, prior, shot.attackId);
            this.#emit("projectile-hit", "player", { target: "enemy", targetId: target.id, attackId: shot.attackId });
            resolved = true;
            break;
          }
        } else {
          const a = this.#actor, enemy = this.#enemies.find((e) => e.id === shot.sourceId);
          if (enemy && a.hp > 0 && a.mode !== "airborne" && a.surfaceId === shot.surfaceId && a.z === shot.z && dist(a, point) <= PLAYER_RADIUS + shot.radius) {
            this.#hitPlayer(shot.damage, prior, shot.attackId, enemy);
            this.#emit("projectile-hit", "enemy", { sourceId: enemy.id, target: "player", targetId: PLAYER_ID, attackId: shot.attackId });
            resolved = true;
            break;
          }
        }
      }
      shot.remainingTicks--;
      if (!resolved && shot.remainingTicks > 0) keep.push(shot);
    }
    this.#projectiles = this.#actor.mode === "defeated" ? [] : keep;
  }
  #step() {
    this.#events = [];
    if (this.#bufferNotice) {
      this.#bufferNotice = false;
      this.#emit("chain-buffered", "player", { attackId: this.#actor.attackId, stage: this.#actor.attackStage + 1 });
    }
    const oldTick = this.currentTick, a = this.#actor;
    this.#begin();
    if (a.counterRemaining > 0) a.counterRemaining--;
    if (a.mode === "airborne") this.#airborne();
    else if (a.mode === "dodge") {
      this.#neutralTick();
      a.timer++;
      const n = PROFILE.dodge.speed * WALK_SPEED / FIXED_HZ, m = moveSwept(a, this.#dodgeDir.x * n, this.#dodgeDir.y * n, a.surfaceId, this.#objects, this.#water);
      this.#commitProjection(m.occupied, m.point);
      if (a.timer >= PROFILE.dodge.ticks) this.#toFree();
    } else if (a.mode.startsWith("attack.")) {
      const t = a.timer + 1, p = playerAttackProfile(a), scale = t <= p.windup ? 0.45 : t <= p.windup + p.active ? 0.25 : 0.5;
      this.#walk(scale);
      this.#playerAttack();
    } else if (a.mode === "guard") {
      if (!a.guardHeld) {
        this.#toFree();
        this.#walk(1);
      } else {
        a.timer++;
        a.stamina = Math.max(0, a.stamina - PROFILE.guard.drain);
        const f = unit(this.#dx, this.#dy, { x: a.faceX, y: a.faceY });
        a.faceX = f.x;
        a.faceY = f.y;
        this.#walk(0.3);
        if (a.stamina <= 0) {
          this.#interrupt();
          a.mode = "stagger";
          a.timer = 0;
          this.#emit("guard-break", "player");
        }
      }
    } else if (a.mode === "stagger") {
      this.#neutralTick();
      if (++a.timer >= PROFILE.stagger) this.#toFree();
    } else if (a.mode === "defeated") this.#neutralTick();
    else {
      const f = unit(this.#dx, this.#dy, { x: a.faceX, y: a.faceY });
      a.faceX = f.x;
      a.faceY = f.y;
      this.#walk(1);
      a.stamina = Math.min(a.maxStamina, a.stamina + PROFILE.staminaRegen);
    }
    if (this.currentTick !== oldTick + 1) throw Error("A4 lost fixed tick");
    for (const e of this.#events) if (e.tick === oldTick) e.tick = this.currentTick;
    for (const e of this.#enemies) this.#enemyLoop(e);
    this.#updateProjectiles();
    if (this.canSave() && this.#allowedPose(a.surfaceId, a.x, a.y)) this.#checkpoint = { x: a.x, y: a.y, surfaceId: a.surfaceId };
  }
  step(count = 1) {
    if (!Number.isInteger(count) || count < 0 || count > 600) throw RangeError("A3 step count must be 0..600");
    for (let i = 0; i < count; i++) this.#step();
  }
  interact(id2) {
    if (!this.canSave()) return { ok: false, code: "busy" };
    if (this.#actor.surfaceId !== GROUND_SURFACE) return { ok: false, code: "not-grounded" };
    return this.#ground.interact(id2);
  }
  travel(id2) {
    if (!this.canSave()) return { ok: false, code: "busy" };
    if (this.#actor.surfaceId !== GROUND_SURFACE) return { ok: false, code: "not-grounded" };
    const dest = world.waypoints.find((w) => w.id === id2);
    if (dest && !this.#allowedPose(GROUND_SURFACE, dest.x, dest.y)) return { ok: false, code: "unsafe-destination" };
    const r = this.#ground.travel(id2);
    if (r.ok) {
      this.#sync();
      this.#dx = this.#dy = 0;
      this.#checkpoint = { ...this.position, surfaceId: GROUND_SURFACE };
    }
    return r;
  }
  pickup(id2) {
    if (this.#queue || this.#actor.mode !== "free" || this.#actor.guardHeld) return { ok: false, code: "busy" };
    const nearest = id2 === void 0 ? this.#objects.nearestLoot(this.#actor) : null;
    if (id2 === void 0 && !nearest) return { ok: false, code: "no-loot" };
    const requested = id2 ?? nearest.id;
    const target = this.#objects.snapshot().drops.find((d2) => d2.id === requested);
    if (target && !target.claimed && waterSegmentBlocked(this.#water, this.#actor, target, this.#actor.surfaceId, 2)) return { ok: false, code: "blocked" };
    const r = this.#objects.pickup(requested, this.#actor);
    if (r.ok) {
      this.#emit("loot-picked", "player", { target: "loot", targetId: r.drop.id });
    } else if (r.code === "bag-full") this.#emit("bag-full", "player", { target: "loot", targetId: id2 ?? nearest.id });
    return r;
  }
  resetCheckpoint() {
    if (this.#actor.mode !== "defeated") return false;
    const s = this.#ground.snapshot(), weapon = this.#actor.weapon;
    let p = this.#checkpoint;
    if (!this.#allowedPose(p.surfaceId, p.x, p.y)) {
      if (p.surfaceId !== GROUND_SURFACE) return false;
      const q = findFerrySafePoint(s, (q2) => this.#waterSafety(q2));
      if (!q) return false;
      p = { ...q, surfaceId: GROUND_SURFACE };
    }
    this.#checkpoint = p;
    this.#ground.hydrate(validateSnapshot({ ...s, x: p.x, y: p.y, safeX: p.x, safeY: p.y }));
    this.#actor = actorNew(p);
    this.#actor.weapon = weapon;
    this.#actor.surfaceId = p.surfaceId;
    this.#actor.z = heightAt(p.surfaceId);
    this.#enemies = this.#enemies.map((e) => e.hp === 0 ? e : enemyNew(defFor(e)));
    this.#projectiles = [];
    this.#queue = null;
    this.#jump = null;
    this.#dx = this.#dy = 0;
    this.#interrupt();
    this.#events = [];
    this.#emit("checkpoint-reset", "player");
    return true;
  }
};
var record = (v, keys3, label2) => {
  if (!v || typeof v !== "object" || Array.isArray(v) || Object.keys(v).sort().join("|") !== [...keys3].sort().join("|")) throw Error("A4 invalid " + label2);
  return v;
};
var finite2 = (n) => typeof n === "number" && Number.isFinite(n);
var safeInt2 = (n, lo, hi) => finite2(n) && n >= lo && n <= hi && Number.isSafeInteger(n);
var faceValid = (x, y) => finite2(x) && finite2(y) && Math.abs(Math.hypot(x, y) - 1) < 1e-7;
function validateA4Snapshot(input) {
  const r = record(input, ["schemaVersion", "contentVersion", "tick", "water", "heightVisited", "ground", "actor", "jump", "enemies", "projectiles", "objects", "checkpoint", "sequence", "queued", "events"], "record");
  if (r.schemaVersion !== 1 || r.contentVersion !== A4_CONTENT_VERSION || !validWaterPhase(r.water) || typeof r.heightVisited !== "boolean" || r.jump !== null || r.queued !== null || !Array.isArray(r.events) || r.events.length !== 0 || !Array.isArray(r.projectiles) || r.projectiles.length !== 0 || !safeInt2(r.sequence, 0, 1e9)) throw Error("A4 unsafe version or active state");
  const water = r.water, heightVisited = r.heightVisited;
  const ground2 = validateSnapshot(r.ground);
  if (r.tick !== ground2.tick) throw Error("A4 tick mismatch");
  const objects = validateObjectsSnapshot(r.objects), arena = A3Objects.fromSnapshot(objects);
  const a = record(r.actor, ["x", "y", "z", "surfaceId", "verticalVelocity", "mode", "timer", "hp", "maxHp", "stamina", "maxStamina", "faceX", "faceY", "attackId", "weapon", "attackStage", "chainQueued", "counterRemaining", "guardHeld", "counterAttack"], "actor");
  if (!finite2(a.x) || !finite2(a.y) || a.x !== ground2.x || a.y !== ground2.y || !surfaceOk(a.surfaceId) || a.z !== heightAt(a.surfaceId) || !canStandOn(a.surfaceId, a.x, a.y) || arena.blocks(a.x, a.y, a.surfaceId) || waterBlocked(water, a.x, a.y, a.surfaceId) || a.mode !== "free" || a.timer !== 0 || a.attackId !== 0 || a.verticalVelocity !== 0 || a.maxHp !== PROFILE.actorHp || !safeInt2(a.hp, 1, PROFILE.actorHp) || a.maxStamina !== PROFILE.actorStamina || !finite2(a.stamina) || a.stamina < 0 || a.stamina > PROFILE.actorStamina || !faceValid(a.faceX, a.faceY) || !(a.weapon === "melee" || a.weapon === "ranged") || a.attackStage !== 0 || a.chainQueued !== false || a.counterRemaining !== 0 || a.guardHeld !== false || a.counterAttack !== false) throw Error("A4 invalid settled actor");
  if (a.surfaceId === RAISED_SURFACE && !heightVisited) throw Error("A4 raised location not visited");
  if (heightVisited && !a4World.links.some((l) => l.toSurfaceId === RAISED_SURFACE && ground2.visitedTiles.includes(tileIndex(worldToTile(l.to.x, l.to.y).tx, worldToTile(l.to.x, l.to.y).ty)))) throw Error("A4 impossible height discovery");
  if (!Array.isArray(r.enemies) || r.enemies.length !== a4World.enemies.length) throw Error("A4 invalid enemy count");
  for (let i = 0; i < a4World.enemies.length; i++) {
    const d2 = a4World.enemies[i], p = ENEMY_PROFILES[d2.kind], e = record(r.enemies[i], ["id", "kind", "x", "y", "z", "surfaceId", "mode", "timer", "hp", "maxHp", "faceX", "faceY", "attackId", "attackKind", "telegraph", "hitResolved"], "enemy");
    if (e.id !== d2.id || e.kind !== d2.kind || e.surfaceId !== GROUND_SURFACE || e.z !== 0 || !finite2(e.x) || !finite2(e.y) || !canStand(e.x, e.y) || arena.blocks(e.x, e.y, GROUND_SURFACE) || waterBlocked(water, e.x, e.y, GROUND_SURFACE) || dist({ x: e.x, y: e.y }, d2) > p.leash + 1e-7 || !(e.mode === "idle" || e.mode === "defeated") || e.timer !== 0 || e.attackId !== 0 || e.attackKind !== null || e.telegraph !== null || e.hitResolved !== false || e.maxHp !== p.hp || !safeInt2(e.hp, 0, p.hp) || e.mode === "defeated" !== (e.hp === 0) || !faceValid(e.faceX, e.faceY)) throw Error("A4 invalid settled enemy");
    const loot = objects.drops.filter((x) => x.sourceId === d2.id);
    if (e.hp === 0 ? loot.length !== 1 || loot[0].x !== e.x || loot[0].y !== e.y : loot.length !== 0) throw Error("A4 enemy death/loot mismatch");
    const ea = e, aa = a;
    if (e.hp !== 0 && (isAggro(aa, ea) || isAggro(aa, ea, true))) throw Error("A4 unsafe idle encounter");
  }
  if (objects.objects.some((o) => o.hits.some((h) => h.attackId > Number(r.sequence))) || objects.drops.some((d2) => d2.attackId > Number(r.sequence)) || objects.ownedEvents.some((e) => e.attackId > Number(r.sequence))) throw Error("A4 future loot/attack reference");
  const c = record(r.checkpoint, ["x", "y", "surfaceId"], "checkpoint");
  if (!finite2(c.x) || !finite2(c.y) || !surfaceOk(c.surfaceId) || !canStandOn(c.surfaceId, c.x, c.y) || arena.blocks(c.x, c.y, c.surfaceId) || waterBlocked(water, c.x, c.y, c.surfaceId) || c.x !== a.x || c.y !== a.y || c.surfaceId !== a.surfaceId) throw Error("A4 invalid checkpoint");
  const ct = worldToTile(c.x, c.y);
  if (!ground2.visitedTiles.includes(tileIndex(ct.tx, ct.ty))) throw Error("A4 checkpoint not visited");
  return copy2({ ...r, ground: ground2, objects });
}

// src/a1/chunks.ts
var ChunkCoordinator = class {
  constructor(known, load, destroy) {
    this.known = known;
    this.load = load;
    this.destroy = destroy;
  }
  desired = /* @__PURE__ */ new Set();
  pins = /* @__PURE__ */ new Set();
  active = /* @__PURE__ */ new Map();
  pending = /* @__PURE__ */ new Map();
  failures = /* @__PURE__ */ new Map();
  serial = 0;
  _created = 0;
  _destroyed = 0;
  _peak = 0;
  _discarded = 0;
  _duplicates = 0;
  wanted() {
    return /* @__PURE__ */ new Set([...this.desired, ...this.pins]);
  }
  dispose(v) {
    this.destroy(v);
    this._destroyed++;
  }
  request(id2, retry = false) {
    if (!this.known.has(id2)) throw Error("unknown chunk " + id2);
    if (this.active.has(id2) || this.pending.has(id2)) return;
    if (this.failures.has(id2) && !retry) return;
    this.failures.delete(id2);
    const token = ++this.serial;
    this.pending.set(id2, token);
    const success = (v) => {
      if (this.pending.get(id2) !== token || !this.wanted().has(id2)) {
        this._discarded++;
        this.dispose(v);
        return;
      }
      this.pending.delete(id2);
      if (this.active.has(id2)) {
        this._duplicates++;
        this.dispose(v);
        return;
      }
      this.active.set(id2, v);
      this._created++;
      this._peak = Math.max(this._peak, this.active.size);
      this.prune();
    };
    const fail3 = (e) => {
      if (this.pending.get(id2) === token) {
        this.pending.delete(id2);
        if (this.wanted().has(id2)) this.failures.set(id2, String(e));
      }
    };
    try {
      const v = this.load(id2);
      if (v && typeof v.then === "function") void v.then(success, fail3);
      else success(v);
    } catch (e) {
      fail3(e);
    }
  }
  prune() {
    const want = this.wanted();
    if ([...want].some((id2) => !this.active.has(id2))) return;
    for (const [id2, v] of this.active) if (!want.has(id2)) {
      this.active.delete(id2);
      this.dispose(v);
    }
  }
  apply(retry = /* @__PURE__ */ new Set()) {
    const want = this.wanted();
    for (const id2 of this.pending.keys()) if (!want.has(id2)) this.pending.delete(id2);
    for (const id2 of this.failures.keys()) if (!want.has(id2)) this.failures.delete(id2);
    for (const id2 of want) this.request(id2, retry.has(id2));
    this.prune();
  }
  reconcile(ids) {
    if (ids.some((id2) => !this.known.has(id2))) throw Error("unknown desired chunk");
    this.desired = new Set(ids);
    this.apply();
  }
  // Required destination geometry must actually be ready before travel commits.
  // A repeat click while pending cannot duplicate a loader or teleport.
  prepare(ids) {
    if (ids.some((id2) => !this.known.has(id2))) throw Error("unknown destination chunk");
    this.pins = new Set(ids);
    this.apply(new Set(ids));
    return ids.every((id2) => this.active.has(id2));
  }
  clearPins() {
    this.pins.clear();
    this.apply();
  }
  has(id2) {
    return this.active.has(id2);
  }
  get(id2) {
    return this.active.get(id2);
  }
  values() {
    return [...this.active.values()];
  }
  summary() {
    return { active: [...this.active.keys()].sort(), pending: [...this.pending.keys()].sort(), failed: [...this.failures.keys()].sort(), created: this._created, destroyed: this._destroyed, discarded: this._discarded, peak: this._peak, duplicates: this._duplicates, allCount: this.known.size };
  }
};

// src/a1/map-view.ts
var MapCamera = class {
  constructor(worldW, worldH, width, height) {
    this.worldW = worldW;
    this.worldH = worldH;
    if (![worldW, worldH, width, height].every((n) => Number.isFinite(n) && n > 0)) throw Error("invalid map dimensions");
    this._width = width;
    this._height = height;
    this._cx = worldW / 2;
    this._cy = worldH / 2;
  }
  _width;
  _height;
  _cx;
  _cy;
  _zoom = 1;
  get scale() {
    return Math.min((this._width - 8) / this.worldW, (this._height - 8) / this.worldH) * this._zoom;
  }
  resize(w, h) {
    if (w < 16 || h < 16 || !Number.isFinite(w) || !Number.isFinite(h)) return;
    this._width = w;
    this._height = h;
    this.clamp();
  }
  clamp() {
    const w = this._width / this.scale / 2, h = this._height / this.scale / 2;
    this._cx = w >= this.worldW / 2 ? this.worldW / 2 : Math.max(w - 24, Math.min(this.worldW - w + 24, this._cx));
    this._cy = h >= this.worldH / 2 ? this.worldH / 2 : Math.max(h - 24, Math.min(this.worldH - h + 24, this._cy));
  }
  worldToScreen(x, y) {
    return { x: (x - this._cx) * this.scale + this._width / 2, y: (y - this._cy) * this.scale + this._height / 2 };
  }
  screenToWorld(x, y) {
    return { x: (x - this._width / 2) / this.scale + this._cx, y: (y - this._height / 2) / this.scale + this._cy };
  }
  panBy(dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    this._cx -= dx / this.scale;
    this._cy -= dy / this.scale;
    this.clamp();
  }
  zoomAt(factor, sx, sy) {
    if (!Number.isFinite(factor) || factor <= 0 || !Number.isFinite(sx) || !Number.isFinite(sy)) return;
    const p = this.screenToWorld(sx, sy);
    this._zoom = Math.max(1, Math.min(5, this._zoom * factor));
    this._cx = p.x - (sx - this._width / 2) / this.scale;
    this._cy = p.y - (sy - this._height / 2) / this.scale;
    this.clamp();
  }
  centerAt(x, y, zoomToPlayer = true) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (zoomToPlayer) this._zoom = Math.max(2, this._zoom);
    this._cx = x;
    this._cy = y;
    this.clamp();
  }
  summary() {
    return { zoom: this._zoom, panX: this._cx, panY: this._cy, scale: this.scale, width: this._width, height: this._height };
  }
};
var MapGestures = class {
  constructor(camera, change) {
    this.camera = camera;
    this.change = change;
  }
  active = /* @__PURE__ */ new Map();
  down(id2, x, y) {
    if (!Number.isSafeInteger(id2) || this.active.has(id2) || this.active.size >= 2 || !Number.isFinite(x) || !Number.isFinite(y)) return;
    this.active.set(id2, { x, y });
  }
  move(id2, x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const old = this.active.get(id2);
    if (!old) return;
    if (this.active.size === 1) {
      this.active.set(id2, { x, y });
      this.camera.panBy(x - old.x, y - old.y);
      this.change();
      return;
    }
    const other = [...this.active].find(([k]) => k !== id2)?.[1];
    if (!other) return;
    const beforeDist = Math.hypot(old.x - other.x, old.y - other.y), afterDist = Math.hypot(x - other.x, y - other.y);
    const oldMid = { x: (old.x + other.x) / 2, y: (old.y + other.y) / 2 }, mid = { x: (x + other.x) / 2, y: (y + other.y) / 2 };
    this.active.set(id2, { x, y });
    if (beforeDist > 4 && afterDist > 4) this.camera.zoomAt(afterDist / beforeDist, oldMid.x, oldMid.y);
    this.camera.panBy(mid.x - oldMid.x, mid.y - oldMid.y);
    this.change();
  }
  up(id2) {
    this.active.delete(id2);
  }
  clear() {
    this.active.clear();
  }
  count() {
    return this.active.size;
  }
};

// src/core/save.ts
var DB_NAME = "duhuolu-remake-vs-v1";
var STORE_NAME = "snapshots";
var SCHEMA_VERSION = 1;

// src/a4/content.ts
var APPROVED_JSON_BYTES = 73687;
var APPROVED_JSON_SHA256 = "e19c39d827782629b426c3f8981e5fc933ef6036ce23e9f0ff9454341c7a8c8d";
var CONTENT_UNAVAILABLE = "A4 exact approved JSON not authenticated; do not use MD as content";
var trusted = /* @__PURE__ */ new WeakSet();
var dirs = ["up", "down", "none"];
var allowedOps = ["setFlag", "activate", "giveItem", "takeItem", "unlock", "encounter", "gain", "register", "questDone", "reputation", "ledger", "deriveTitle", "oweFavor", "retry", "defer", "confirmWater", "setWater", "safeMove", "autosave"];
var variables = /* @__PURE__ */ new Set(["playerName", "titleName", "titleCall"]);
function err(p, m) {
  throw Error("A4 content " + p + ": " + m);
}
var own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function rec(v, p, required, optional = []) {
  if (!v || typeof v !== "object" || Array.isArray(v) || Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null) err(p, "plain record required");
  const r = v, allowed2 = [...required, ...optional];
  if (required.some((k) => !own(r, k)) || Object.keys(r).some((k) => !allowed2.includes(k))) err(p, "unknown or missing field");
  return r;
}
function arr(v, p, max = 1e4) {
  if (!Array.isArray(v) || v.length > max) err(p, "array required");
  for (let i = 0; i < v.length; i++) if (!own(v, String(i))) err(p, "sparse array");
  return v;
}
function txt(v, p, max = 2e4, min = 1) {
  if (typeof v !== "string" || v.length < min || v.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)) err(p, "invalid text");
  return v;
}
function id(v, p) {
  const s = txt(v, p, 180);
  if (!/^[A-Z][A-Z0-9]*(?:\.[A-Z0-9_]+)+$/.test(s)) err(p, "invalid stable ID " + s);
  return s;
}
function bool(v, p) {
  if (typeof v !== "boolean") err(p, "boolean required");
  return v;
}
function one(v, p, allowed2) {
  if (typeof v !== "string" || !allowed2.includes(v)) err(p, "unknown value");
  return v;
}
function unique(v, p) {
  if (new Set(v).size !== v.length) err(p, "duplicate");
}
function listIds(v, p) {
  const a = arr(v, p).map((x, i) => id(x, p + "[" + i + "]"));
  unique(a, p);
  return a;
}
function checkVariables(text, p) {
  for (const match of text.matchAll(/\{([^{}]+)\}/g)) if (!variables.has(match[1])) err(p, "unknown variable " + match[1]);
  if (/[{}]/.test(text.replace(/\{[^{}]+\}/g, ""))) err(p, "unbalanced variable");
}
function acyclic(ids, next, path) {
  const done2 = /* @__PURE__ */ new Set();
  for (const start of ids) {
    if (done2.has(start)) continue;
    const active = /* @__PURE__ */ new Set([start]), stack = [{ id: start, out: next(start), i: 0 }];
    while (stack.length) {
      const row = stack.at(-1);
      if (row.i === row.out.length) {
        active.delete(row.id);
        done2.add(row.id);
        stack.pop();
        continue;
      }
      const to = row.out[row.i++];
      if (active.has(to)) err(path, "cycle " + to);
      if (!done2.has(to)) {
        active.add(to);
        stack.push({ id: to, out: next(to), i: 0 });
      }
    }
  }
}
function reach(start, next) {
  const seen = /* @__PURE__ */ new Set(), queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const k = queue[i];
    if (seen.has(k)) continue;
    seen.add(k);
    queue.push(...next(k));
  }
  return seen;
}
function freeze5(v) {
  if (v && typeof v === "object") {
    for (const x of Object.values(v)) freeze5(x);
    Object.freeze(v);
  }
  return v;
}
var KEYS = ["sourceKind", "sourceSha256", "sourceBytes", "heroes", "locations", "waypoints", "npcs", "enemies", "encounters", "objects", "items", "evidence", "registers", "actions", "reputations", "favors", "titles", "water", "quests", "nodes", "passby", "variables", "ledgerRules"];
function normalize(input, approved) {
  const r = rec(input, "root", KEYS, approved ? ["presentation"] : []);
  const sourceKind = one(r.sourceKind, "sourceKind", ["QA_FIXTURE", "APPROVED_JSON"]);
  if (sourceKind === "APPROVED_JSON" && !approved) err("source", "verified bytes required, no synthesized official content");
  if (sourceKind === "QA_FIXTURE" && (r.sourceSha256 !== null || r.sourceBytes !== 0)) err("source", "QA fixture must not claim source hash");
  if (sourceKind === "APPROVED_JSON" && (r.sourceSha256 !== APPROVED_JSON_SHA256 || r.sourceBytes !== APPROVED_JSON_BYTES)) err("source", "source checksum/length mismatch");
  if (sourceKind === "QA_FIXTURE" && approved) err("source", "approved adapter must return approved content");
  const vars = arr(r.variables, "variables").map((v, i) => one(v, "variables[" + i + "]", [...variables]));
  unique(vars, "variables");
  const globalIds = /* @__PURE__ */ new Set();
  const registerId = (v, p) => {
    const k = id(v, p);
    if (globalIds.has(k)) err(p, "duplicate global ID " + k);
    globalIds.add(k);
    return k;
  };
  const table = (name, required, optional, fn) => arr(r[name], name).map((x, i) => {
    const p = name + "[" + i + "]", row = rec(x, p, ["id", ...required], optional), k = registerId(row.id, p + ".id");
    return fn(row, p, k);
  });
  const refs = (name) => table(name, [], ["label"], (x, p, k) => ({ id: k, ...x.label === void 0 ? {} : { label: txt(x.label, p + ".label") } }));
  const heroes = table("heroes", ["name"], ["label", "backgrounds", "custom"], (x, p, k) => {
    const name = txt(x.name, p + ".name");
    checkVariables(name, p + ".name");
    const backgrounds = x.backgrounds === void 0 ? void 0 : arr(x.backgrounds, p + ".backgrounds").map((v, i) => txt(v, p + ".backgrounds[" + i + "]", 180));
    if (backgrounds) unique(backgrounds, p + ".backgrounds");
    return { id: k, name, ...x.label === void 0 ? {} : { label: txt(x.label, p + ".label") }, ...backgrounds === void 0 ? {} : { backgrounds }, ...x.custom === void 0 ? {} : { custom: bool(x.custom, p + ".custom") } };
  });
  if (heroes.length !== 3 || heroes.filter((h) => h.custom === true).length !== 1) err("heroes", "exactly three entries and one custom hero required");
  const heroIds = heroes.map((h) => h.id), hero = (v, p) => one(v, p, ["ALL", ...heroIds]);
  const locations3 = refs("locations"), waypoints2 = refs("waypoints"), npcs = refs("npcs"), enemies = refs("enemies"), encounters = refs("encounters"), objects = refs("objects"), items = refs("items"), evidence = refs("evidence"), actions = refs("actions"), reputations = refs("reputations"), favors = refs("favors"), water = refs("water");
  if (water.length !== 2 || !["WATER.LOW", "WATER.RISE"].every((k) => water.some((w) => w.id === k))) err("water", "two exact water phases only");
  const idsOf = (table2) => new Set(table2.map((x) => x.id));
  const by = { locations: idsOf(locations3), waypoints: idsOf(waypoints2), npcs: idsOf(npcs), enemies: idsOf(enemies), encounters: idsOf(encounters), objects: idsOf(objects), items: idsOf(items), evidence: idsOf(evidence), actions: idsOf(actions), reputations: idsOf(reputations), favors: idsOf(favors), water: idsOf(water) };
  const ref = (k, p, allowed2) => {
    const s = id(k, p);
    if (!allowed2.has(s)) err(p, "dangling reference " + s);
    return s;
  };
  const refList = (v, p, allowed2) => listIds(v, p).map((k, i) => ref(k, p + "[" + i + "]", allowed2));
  const registers = table("registers", ["requiredEvidenceIds", "answers", "entry", "wrongText"], ["label", "answerOptions"], (x, p, k) => {
    const requiredEvidenceIds = refList(x.requiredEvidenceIds, p + ".requiredEvidenceIds", by.evidence);
    if (requiredEvidenceIds.length !== 3) err(p, "three evidence references required");
    if (!x.answers || typeof x.answers !== "object" || Array.isArray(x.answers)) err(p + ".answers", "record required");
    const answers = {}, keys3 = Object.keys(x.answers);
    if (keys3.length !== 3) err(p + ".answers", "three answer fields required");
    for (const key of keys3) {
      if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(key)) err(p + ".answers", "invalid answer key");
      answers[key] = txt(x.answers[key], p + ".answers." + key, 180);
    }
    let answerOptions;
    if (x.answerOptions !== void 0) {
      const v = rec(x.answerOptions, p + ".answerOptions", keys3);
      answerOptions = {};
      for (const key of keys3) {
        const choices = arr(v[key], p + "." + key, 100).map((c, i) => txt(c, p + "." + key + "[" + i + "]", 180));
        unique(choices, p + "." + key);
        if (!choices.includes(answers[key])) err(p + "." + key, "correct answer unavailable");
        answerOptions[key] = choices;
      }
    }
    return { id: k, requiredEvidenceIds, answers, entry: txt(x.entry, p + ".entry"), wrongText: txt(x.wrongText, p + ".wrongText"), ...x.label === void 0 ? {} : { label: txt(x.label, p + ".label") }, ...answerOptions ? { answerOptions } : {} };
  });
  const registerIds = idsOf(registers);
  const titles = table("titles", ["name", "call", "conditions"], ["label"], (x, p, k) => {
    const conditions = arr(x.conditions, p + ".conditions").map((row, i) => {
      const q = p + ".conditions[" + i + "]";
      if (!row || typeof row !== "object") err(q, "condition required");
      const kind = one(row.kind, q + ".kind", ["objectDamage", "compensated", "action", "allActivated"]);
      if (kind === "allActivated") {
        const y2 = rec(row, q, ["kind", "refs", "expected"]);
        const refs2 = refList(y2.refs, q + ".refs", by.waypoints);
        if (!refs2.length) err(q, "empty activation set");
        return { kind, refs: refs2, expected: bool(y2.expected, q + ".expected") };
      }
      const y = rec(row, q, ["kind", "ref", "expected"]);
      return { kind, ref: ref(y.ref, q + ".ref", kind === "action" ? by.actions : by.objects), expected: bool(y.expected, q + ".expected") };
    });
    if (!conditions.length) err(p, "empty title condition");
    return { id: k, name: txt(x.name, p + ".name"), call: txt(x.call, p + ".call"), conditions, ...x.label === void 0 ? {} : { label: txt(x.label, p + ".label") } };
  });
  const quests = table("quests", ["startNode", "prerequisiteIds", "hero", "optional"], ["label"], (x, p, k) => ({ id: k, startNode: id(x.startNode, p + ".startNode"), prerequisiteIds: listIds(x.prerequisiteIds, p + ".prerequisiteIds"), hero: hero(x.hero, p + ".hero"), optional: bool(x.optional, p + ".optional"), ...x.label === void 0 ? {} : { label: txt(x.label, p + ".label") } }));
  const questIds = idsOf(quests);
  const wait = (input2, p) => {
    const x = rec(input2, p, ["kind"], ["ref"]), kind = one(x.kind, p + ".kind", ["nameEntered", "activate", "win", "arrive", "solve", "hold"]);
    if (kind === "nameEntered") {
      if (x.ref !== void 0) err(p, "name wait has no reference");
      return { kind };
    }
    if (kind === "hold") {
      const value = txt(x.ref, p + ".ref", 180);
      if (value !== "rinse") err(p, "unknown hold action");
      return { kind, ref: value };
    }
    const allowed2 = kind === "activate" ? by.waypoints : kind === "win" ? by.encounters : kind === "solve" ? registerIds : /* @__PURE__ */ new Set([...by.locations, ...by.waypoints]);
    return { kind, ref: ref(x.ref, p + ".ref", allowed2) };
  };
  const lines = (input2, p) => arr(input2, p).map((v, i) => {
    const q = p + "[" + i + "]", x = rec(v, q, ["id", "text", "hero"], ["speaker", "kind", "waitFor"]), k = registerId(x.id, q + ".id"), text = txt(x.text, q + ".text");
    checkVariables(text, q + ".text");
    return { id: k, text, hero: hero(x.hero, q + ".hero"), ...x.speaker === void 0 ? {} : { speaker: txt(x.speaker, q + ".speaker") }, ...x.kind === void 0 ? {} : { kind: txt(x.kind, q + ".kind", 180) }, ...x.waitFor === void 0 ? {} : { waitFor: wait(x.waitFor, q + ".waitFor") } };
  });
  const effect = (input2, p) => {
    const x = rec(input2, p, ["op"], ["ref", "value", "target"]), op = one(x.op, p + ".op", allowedOps);
    const value = x.value;
    if (value !== void 0 && !(value === null || typeof value === "string" || typeof value === "boolean" || typeof value === "number" && Number.isFinite(value))) err(p + ".value", "scalar only");
    let key, target;
    const noRef = ["deriveTitle", "retry", "defer", "autosave"].includes(op);
    if (noRef) {
      if (x.ref !== void 0 || x.target !== void 0 || value !== void 0) err(p, "unexpected effect arguments");
      return { op };
    }
    if (op === "setFlag") {
      key = txt(x.ref, p + ".ref", 180);
      if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(key) || value === void 0) err(p, "invalid flag");
    } else {
      let allowed2;
      switch (op) {
        case "activate":
          allowed2 = by.waypoints;
          break;
        case "giveItem":
        case "takeItem":
        case "unlock":
          allowed2 = by.items;
          break;
        case "encounter":
          allowed2 = by.encounters;
          break;
        case "gain":
          allowed2 = /* @__PURE__ */ new Set([...by.evidence, ...by.favors]);
          break;
        case "register":
          allowed2 = registerIds;
          break;
        case "questDone":
          allowed2 = questIds;
          break;
        case "reputation":
          allowed2 = by.reputations;
          break;
        case "ledger":
          allowed2 = by.actions;
          break;
        case "oweFavor":
          allowed2 = by.favors;
          break;
        case "confirmWater":
        case "setWater":
          allowed2 = by.water;
          break;
        case "safeMove":
          allowed2 = by.locations;
          break;
        default:
          return err(p, "unsupported effect");
      }
      key = ref(x.ref, p + ".ref", allowed2);
    }
    if (op === "safeMove") target = ref(x.target, p + ".target", by.locations);
    else if (x.target !== void 0) err(p, "unexpected target");
    if (op === "reputation") one(value, p + ".value", dirs);
    else if (op !== "setFlag" && value !== void 0) err(p, "unexpected value");
    return { op, ...key !== void 0 ? { ref: key } : {}, ...value === void 0 ? {} : { value }, ...target ? { target } : {} };
  };
  const effects = (input2, p) => arr(input2, p).map((v, i) => effect(v, p + "[" + i + "]"));
  const parseNodes = (name) => table(name, ["questId", "title", "locationId", "hero", "lines", "choices", "effects", "nextIds", "join"], ["passbyPrerequisiteIds", "entryLocationIds", "objective", "prompt", "evidenceIds"], (x, p, k) => {
    const choices = arr(x.choices, p + ".choices").map((v, i) => {
      const q = p + ".choices[" + i + "]", c = rec(v, q, ["id", "label", "lines", "effects", "optional"]), id2 = registerId(c.id, q + ".id"), label2 = txt(c.label, q + ".label");
      checkVariables(label2, q + ".label");
      return { id: id2, label: label2, lines: lines(c.lines, q + ".lines"), effects: effects(c.effects, q + ".effects"), optional: bool(c.optional, q + ".optional") };
    });
    if (choices.length && !choices.some((c) => !c.optional && !c.effects.some((e) => e.op === "retry" || e.op === "defer"))) err(p, "choice group has no forward exit");
    if (name === "passby" && x.questId !== null) err(p, "passby cannot become quest node");
    const questId = x.questId === null ? null : ref(x.questId, p + ".questId", questIds);
    if (name === "nodes" && !questId) err(p, "main node needs quest reference");
    const nextIds = listIds(x.nextIds, p + ".nextIds");
    if (name === "passby" && (nextIds.length || choices.length)) err(p, "passby must be independent scene");
    return {
      id: k,
      questId,
      title: txt(x.title, p + ".title"),
      locationId: ref(x.locationId, p + ".locationId", by.locations),
      hero: hero(x.hero, p + ".hero"),
      lines: lines(x.lines, p + ".lines"),
      choices,
      effects: effects(x.effects, p + ".effects"),
      nextIds,
      join: one(x.join, p + ".join", ["all", "any"]),
      ...x.passbyPrerequisiteIds === void 0 ? {} : { passbyPrerequisiteIds: refList(x.passbyPrerequisiteIds, p + ".passbyPrerequisiteIds", questIds) },
      ...x.entryLocationIds === void 0 ? {} : { entryLocationIds: refList(x.entryLocationIds, p + ".entryLocationIds", by.locations) },
      ...x.objective === void 0 ? {} : { objective: txt(x.objective, p + ".objective", 2e4, 0) },
      ...x.prompt === void 0 ? {} : { prompt: x.prompt === null ? null : txt(x.prompt, p + ".prompt") },
      ...x.evidenceIds === void 0 ? {} : { evidenceIds: refList(x.evidenceIds, p + ".evidenceIds", by.evidence) }
    };
  });
  const nodes = parseNodes("nodes"), passby = parseNodes("passby"), nodeIds = idsOf(nodes), nodeMap = new Map(nodes.map((n) => [n.id, n])), questMap = new Map(quests.map((q) => [q.id, q]));
  for (const q of quests) {
    refList(q.prerequisiteIds, q.id + ".prerequisiteIds", questIds);
    ref(q.startNode, q.id + ".startNode", nodeIds);
    if (nodeMap.get(q.startNode).questId !== q.id) err(q.id, "wrong quest start");
  }
  for (const n of nodes) {
    for (const next of n.nextIds) {
      ref(next, n.id + ".nextIds", nodeIds);
      if (nodeMap.get(next).questId !== n.questId) err(n.id, "cross-quest successor");
    }
  }
  for (const q of quests) for (const h of heroIds.filter((h2) => q.hero === "ALL" || q.hero === h2)) for (const k of q.prerequisiteIds) {
    const p = questMap.get(k);
    if (p.hero !== "ALL" && p.hero !== h) err(q.id, "hero prerequisite inaccessible " + h);
  }
  acyclic(quests.map((q) => q.id), (k) => questMap.get(k).prerequisiteIds, "quests");
  acyclic(nodes.map((n) => n.id), (k) => nodeMap.get(k).nextIds, "nodes");
  for (const q of quests) {
    const seen = reach(q.startNode, (k) => nodeMap.get(k).nextIds);
    const rows = nodes.filter((n) => n.questId === q.id);
    if (rows.some((n) => !seen.has(n.id))) err(q.id, "unreachable node");
    if (!rows.some((n) => n.nextIds.length === 0 && n.effects.some((e) => e.op === "questDone" && e.ref === q.id))) err(q.id, "no terminal quest completion");
    for (const h of heroIds.filter((h2) => q.hero === "ALL" || q.hero === h2)) {
      const permitted = rows.filter((n) => n.hero === "ALL" || n.hero === h), allowedIds = new Set(permitted.map((n) => n.id));
      if (!allowedIds.has(q.startNode)) err(q.id, "hero start inaccessible " + h);
      const visible = reach(q.startNode, (k) => nodeMap.get(k).nextIds.filter((id2) => allowedIds.has(id2)));
      if (permitted.some((n) => !visible.has(n.id)) || !permitted.some((n) => n.nextIds.length === 0 && n.effects.some((e) => e.op === "questDone" && e.ref === q.id))) err(q.id, "hero path unreachable " + h);
    }
    for (const n of rows) {
      if (n.effects.some((e) => e.op === "questDone" && (e.ref !== q.id || n.nextIds.length))) err(n.id, "misplaced quest completion");
      if (n.join === "all" && rows.filter((p) => p.nextIds.includes(n.id)).length < 2) err(n.id, "join all needs predecessor branches");
    }
  }
  for (const n of [...nodes, ...passby]) {
    if (n.effects.some((x) => x.op === "setWater" || x.op === "confirmWater")) err(n.id, "water change must be an explicit choice");
    for (const c of n.choices) {
      const set = c.effects.filter((x) => x.op === "setWater"), confirm = c.effects.filter((x) => x.op === "confirmWater");
      if (set.length || confirm.length) {
        if (set.length !== 1 || confirm.length !== 1 || set[0].ref !== "WATER.RISE" || confirm[0].ref !== "WATER.RISE" || c.optional || c.effects.some((x) => x.op === "retry" || x.op === "defer")) err(n.id, "water change requires exact explicit confirmation");
      }
    }
  }
  const ledgerRules = arr(r.ledgerRules, "ledgerRules").map((v, i) => {
    const p = "ledgerRules[" + i + "]", x = rec(v, p, ["objectId", "ownerRef", "locationId", "damageActionId", "repairActionId", "damageDirections", "repairDirections"]);
    const directions = (v2, where) => {
      const row = rec(v2, where, [], [...by.reputations]), out2 = {};
      for (const [key, val] of Object.entries(row)) out2[key] = one(val, where + "." + key, ["up", "down", "none"]);
      return out2;
    };
    return { objectId: ref(x.objectId, p + ".objectId", by.objects), ownerRef: ref(x.ownerRef, p + ".ownerRef", by.npcs), locationId: ref(x.locationId, p + ".locationId", by.locations), damageActionId: ref(x.damageActionId, p + ".damageActionId", by.actions), repairActionId: ref(x.repairActionId, p + ".repairActionId", by.actions), damageDirections: directions(x.damageDirections, p + ".damageDirections"), repairDirections: directions(x.repairDirections, p + ".repairDirections") };
  });
  unique(ledgerRules.map((r2) => r2.objectId), "ledgerRules");
  const out = { sourceKind, sourceSha256: r.sourceSha256, sourceBytes: Number(r.sourceBytes), heroes, locations: locations3, waypoints: waypoints2, npcs, enemies, encounters, objects, items, evidence, registers, actions, reputations, favors, titles, water, quests, nodes, passby, variables: vars, ledgerRules, ...approved && r.presentation ? { presentation: r.presentation } : {} };
  freeze5(out);
  trusted.add(out);
  return out;
}
function isValidatedContent(input) {
  return !!input && typeof input === "object" && trusted.has(input);
}
function assertValidatedContent(input) {
  if (!isValidatedContent(input)) throw Error(CONTENT_UNAVAILABLE);
}
async function parseApprovedContent(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength !== APPROVED_JSON_BYTES) throw Error(CONTENT_UNAVAILABLE + ": incorrect bytes");
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(bytes)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hash !== APPROVED_JSON_SHA256) throw Error(CONTENT_UNAVAILABLE + ": checksum mismatch");
  const raw = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  return normalize(adaptApproved(raw), true);
}
function adaptApproved(source) {
  const raw = rec(source, "raw", ["schemaVersion", "contentVersion", "revision", "status", "locale", "card", "tokens", "rules", "places", "heroes", "customOrigins", "npcs", "enemies", "items", "evidence", "names", "quests", "nodes", "passby", "fallback", "water", "reputation", "actions", "objects", "encounters", "titles", "favors", "ui"]);
  if (raw.schemaVersion !== 1 || raw.contentVersion !== "VS.CONTENT.1" || raw.revision !== 1 || raw.status !== "CANDIDATE" || raw.locale !== "zh-Hant-TW" || raw.card !== "171") err("raw", "unexpected version");
  if (!raw.tokens || typeof raw.tokens !== "object" || !eqArray(Object.keys(raw.tokens).sort(), [...variables].map((v) => "{" + v + "}").sort())) err("raw.tokens", "unknown tokens");
  const ids = /* @__PURE__ */ new Set(), rawReferences = /* @__PURE__ */ new Set();
  const walk = (v, p) => {
    if (Array.isArray(v)) {
      v.forEach((o, i) => walk(o, p + "[" + i + "]"));
      return;
    }
    if (v && typeof v === "object") {
      const r = v;
      if (own(r, "id")) {
        const k = id(r.id, p + ".id");
        if (ids.has(k)) err(p, "duplicate raw ID " + k);
        ids.add(k);
      }
      for (const [k, x] of Object.entries(r)) {
        if (k.endsWith("Id") || k === "ref" || k === "to" || k === "ownerRef") {
          if (typeof x === "string" && /^[A-Z][A-Z0-9]*(?:\.[A-Z0-9_]+)+$/.test(x)) rawReferences.add(x);
        }
        if (k.endsWith("Ids") && Array.isArray(x)) for (const i of x) rawReferences.add(id(i, p + "." + k));
        walk(x, p + "." + k);
      }
    } else if (typeof v === "string") {
      txt(v, p, 2e4, 0);
      checkVariables(v, p);
    }
  };
  walk(source, "raw");
  if (ids.size !== 346) err("raw", "expected 346 stable declarations");
  for (const k of rawReferences) if (!ids.has(k) && !["OBJTYPE.VS.JAR", "WATER.LOW", "WATER.RISE"].includes(k)) err("raw", "unresolved reference " + k);
  const rows = (k) => arr(raw[k], "raw." + k);
  const places = rows("places"), heroes = rows("heroes"), origins = rows("customOrigins"), npcs = rows("npcs"), enemies = rows("enemies"), items = rows("items"), ev = rows("evidence"), names = rows("names"), quests = rows("quests"), nodes = rows("nodes"), passby = rows("passby"), actions = rows("actions"), objects = rows("objects"), encounters = rows("encounters"), titleRows = rows("titles"), favors = rows("favors");
  if (nodes.length !== 28 || passby.length !== 2 || quests.length !== 5 || names.length !== 1 || titleRows.length !== 4 || objects.length !== 1) err("raw", "unexpected narrative cardinalities");
  const ref = (x) => ({ id: x.id, label: x.displayName ?? x.title ?? x.name ?? x.id });
  const actorIds = /* @__PURE__ */ new Set(["HERO", ...heroes.map((x) => x.id), ...npcs.map((x) => x.id), ...enemies.map((x) => x.id)]);
  const beat = (b) => {
    rec(b, "raw.beat", ["id", "type", "hero", "text"], ["speaker", "waitFor"]);
    if (b.speaker !== void 0 && !actorIds.has(b.speaker)) err("raw.beat", "unknown speaker");
    let waitFor;
    if (b.waitFor !== void 0) {
      const [kind, key, ...rest] = txt(b.waitFor, "raw.beat.waitFor").split(" ");
      if (rest.length) err("raw.beat", "unknown wait syntax");
      waitFor = { kind, ...key === void 0 ? {} : { ref: key } };
    }
    return { id: b.id, text: b.text, hero: b.hero, kind: b.type, ...b.speaker === void 0 ? {} : { speaker: b.speaker }, ...waitFor === void 0 ? {} : { waitFor } };
  };
  const effect = (e) => {
    rec(e, "raw.effect", ["op"], ["key", "value", "ref", "direction", "to"]);
    return { op: e.op, ...e.key !== void 0 ? { ref: e.key } : e.ref !== void 0 ? { ref: e.ref } : {}, ...e.value !== void 0 ? { value: e.value } : e.direction !== void 0 ? { value: e.direction } : {}, ...e.to !== void 0 ? { target: e.to } : {} };
  };
  const mapNode = (n) => {
    const choices = n.choices.map((c) => {
      rec(c, "raw.choice", ["id", "label", "beats", "effects"], ["optional", "retry"]);
      if (c.retry === true && !c.effects.some((e) => e.op === "retry" || e.op === "defer")) err("raw.choice", "retry without retry effect");
      return { id: c.id, label: c.label, lines: c.beats.map(beat), effects: c.effects.map(effect), optional: c.optional === true };
    });
    return {
      id: n.id,
      questId: n.questId,
      title: n.title,
      locationId: n.locationId,
      hero: n.heroes,
      lines: n.beats.map(beat),
      choices,
      effects: n.effects.map(effect),
      nextIds: n.nextIds,
      join: n.join,
      objective: n.goal,
      prompt: n.prompt,
      ...["NODE.VS.001.RECEIPT", "NODE.VS.001.LOOKOUT"].includes(n.id) ? { entryLocationIds: ["LOC.VS.FERRY"] } : {},
      evidenceIds: n.evidenceIds
    };
  };
  const mappedPassby = passby.map((n) => ({ id: n.id, questId: null, title: n.id, locationId: n.locationId, hero: n.hero, lines: n.beats.map(beat), choices: [], effects: [], nextIds: [], join: "any", passbyPrerequisiteIds: quests.find((q) => q.id === "QST.VS.004").prerequisiteIds }));
  const sourceName = names[0];
  const given = "阿穩";
  if (sourceName.displayName !== "石" + given || !ev.find((e) => e.id === "EVID.VS.KNIFE.01").displayName.includes(given)) err("raw.names", "name evidence mismatch");
  const jar = objects[0], damage = actions.find((a) => a.id === "ACT.VS.DAMAGE.01"), repair = actions.find((a) => a.id === "ACT.VS.REPAIR.01");
  if (jar.id !== "OBJ.VS.TEA.001" || damage.xia !== "-" || damage.official !== "0" || repair.xia !== "+" || repair.official !== "0") err("raw.actions", "owner ledger mismatch");
  const obj = (expected) => ({ kind: "objectDamage", ref: jar.id, expected });
  const compensated = (expected) => ({ kind: "compensated", ref: jar.id, expected });
  const permit = (expected) => ({ kind: "action", ref: "ACT.VS.PERMIT.01", expected });
  const titleMap = { "TITLE.VS.02": [obj(true), compensated(false)], "TITLE.VS.03": [obj(true), compensated(true)], "TITLE.VS.04": [obj(false), permit(true)], "TITLE.VS.01": [obj(false), permit(false), { kind: "allActivated", refs: ["WP.VS.CITY.01", "WP.VS.FERRY.01"], expected: true }] };
  if (!eqArray(titleRows.map((t) => t.id), Object.keys(titleMap)) || titleRows.some((t, i) => t.priority !== i + 1 || t.playerSelectable !== false)) err("raw.titles", "unexpected priority");
  const normalized = {
    sourceKind: "APPROVED_JSON",
    sourceSha256: APPROVED_JSON_SHA256,
    sourceBytes: APPROVED_JSON_BYTES,
    heroes: heroes.map((h) => ({ id: h.id, name: h.displayName, custom: h.id === "HERO.CUSTOM", ...h.id === "HERO.CUSTOM" ? { backgrounds: origins.map((o) => o.id) } : {} })),
    locations: places.filter((p) => p.id.startsWith("LOC.")).map(ref),
    waypoints: places.filter((p) => p.id.startsWith("WP.")).map(ref),
    npcs: npcs.map(ref),
    enemies: enemies.map(ref),
    encounters: encounters.map(ref),
    objects: objects.map(ref),
    items: items.map(ref),
    evidence: ev.map(ref),
    registers: [{ ...ref(sourceName), requiredEvidenceIds: sourceName.evidenceIds, entry: sourceName.entry, wrongText: sourceName.wrongGuess, answers: { surname: sourceName.displayName.slice(0, -given.length), name: given, occupation: sourceName.trade } }],
    actions: actions.map(ref),
    reputations: rows("reputation").map(ref),
    favors: favors.map(ref),
    titles: titleRows.map((t) => ({ id: t.id, name: t.displayName, call: t.call, conditions: titleMap[t.id] })),
    water: [{ id: "WATER.LOW", label: "平水" }, { id: "WATER.RISE", label: "漲水" }],
    quests: quests.map((q) => ({ ...ref(q), startNode: q.startNode, prerequisiteIds: q.prerequisiteIds, hero: q.heroes, optional: q.cord.includes("支線") })),
    nodes: nodes.map(mapNode),
    passby: mappedPassby,
    variables: [...variables],
    ledgerRules: [{ objectId: jar.id, ownerRef: jar.ownerRef, locationId: jar.locationId, damageActionId: damage.id, repairActionId: repair.id, damageDirections: { "REP.XIA": "down", "REP.OFFICIAL": "none" }, repairDirections: { "REP.XIA": "up", "REP.OFFICIAL": "none" } }]
  };
  normalized.presentation = { heroProfiles: heroes, originProfiles: origins, waterBarks: rows("water"), objectBarks: objects.map((o) => ({ objectId: o.id, barks: o.barks.map((b) => ({ id: b.id, when: b.when, beats: b.beats.map(beat) })) })), ui: rows("ui"), placeDescriptors: places, npcProfiles: npcs, enemyProfiles: enemies, itemProfiles: items, evidenceProfiles: ev, actionProfiles: actions, fallback: raw.fallback, rawIdCount: ids.size };
  return normalized;
}
function eqArray(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

// src/a4/story.ts
var clone = (v) => JSON.parse(JSON.stringify(v));
var own2 = (v, k) => Object.prototype.hasOwnProperty.call(v, k);
var canon = (v) => {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
  const r = v;
  return "{" + Object.keys(r).sort().map((k) => JSON.stringify(k) + ":" + canon(r[k])).join(",") + "}";
};
var eq = (a, b) => canon(a) === canon(b);
var add = (a, k) => {
  if (!a.includes(k)) a.push(k);
};
var result = (code) => ({ ok: true, code });
var reject = (code, message) => ({ ok: false, code, ...message === void 0 ? {} : { message } });
function record2(v, required, optional = []) {
  if (!v || typeof v !== "object" || Array.isArray(v) || Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null) throw Error("A4 invalid story record");
  const r = v, keys3 = [...required, ...optional];
  if (required.some((k) => !own2(r, k)) || Object.keys(r).some((k) => !keys3.includes(k))) throw Error("A4 unexpected story field");
  return r;
}
var str = (v) => typeof v === "string" && v.length > 0 && v.length <= 180 && !/[\u0000-\u001f\u007f]/.test(v);
var stable = (v) => str(v) && /^[A-Z][A-Z0-9]*(?:\.[A-Z0-9_]+)+$/.test(v);
function list(v, allowed2, path) {
  if (!Array.isArray(v) || v.length > 1e4 || v.some((x) => !str(x) || !allowed2.has(x)) || new Set(v).size !== v.length) throw Error("A4 invalid context " + path);
  for (let i = 0; i < v.length; i++) if (!own2(v, String(i))) throw Error("A4 sparse context " + path);
  return [...v].sort();
}
function ownerEvents(v, bundle2) {
  if (!Array.isArray(v) || v.length > 1e4) throw Error("A4 invalid owned context");
  const out = [], ids = /* @__PURE__ */ new Set(), objects = /* @__PURE__ */ new Set();
  for (const row of v) {
    const r = record2(row, ["id", "actionId", "objectId", "ownerRef", "attackId", "dropId"]);
    if (!stable(r.id) || !stable(r.actionId) || !stable(r.objectId) || !stable(r.ownerRef) || !stable(r.dropId) || typeof r.attackId !== "number" || !Number.isSafeInteger(r.attackId) || r.attackId < 1) throw Error("A4 invalid owned event");
    const rule = bundle2.ledgerRules.find((q) => q.objectId === r.objectId && q.ownerRef === r.ownerRef && q.damageActionId === r.actionId);
    if (!rule || ids.has(r.id) || objects.has(r.objectId)) throw Error("A4 unapproved/duplicate owned event");
    ids.add(r.id);
    objects.add(r.objectId);
    out.push(r);
  }
  return clone(out.sort((a, b) => a.id.localeCompare(b.id)));
}
function context(bundle2, v) {
  const r = record2(v, ["safe", "activatedWaypoints", "wonEncounters", "arrivedLocations", "ownedDamageEvents", "water"], ["locationId", "locationIds", "travelledTo", "arrivedWaypoints", "rinseComplete", "currentWaypointId", "travelCounts"]);
  const locIds = new Set(bundle2.locations.map((x) => x.id)), wpIds = new Set(bundle2.waypoints.map((x) => x.id)), encIds = new Set(bundle2.encounters.map((x) => x.id));
  let locationId = r.locationId;
  if (locationId === void 0) {
    const a = list(r.locationIds ?? [], locIds, "current location aliases");
    if (a.length > 1) throw Error("A4 current location must be explicit");
    locationId = a[0] ?? null;
  } else if (r.locationIds !== void 0) list(r.locationIds, locIds, "location aliases");
  if (locationId !== null && (!str(locationId) || !locIds.has(locationId))) throw Error("A4 unknown current location");
  if (typeof r.safe !== "boolean" || !(r.water === "WATER.LOW" || r.water === "WATER.RISE") || r.rinseComplete !== void 0 && typeof r.rinseComplete !== "boolean") throw Error("A4 invalid context flags");
  const travelledTo = list(r.travelledTo ?? r.arrivedWaypoints ?? [], wpIds, "actual travel receipts");
  if (r.travelledTo !== void 0 && r.arrivedWaypoints !== void 0 && !eq(travelledTo, list(r.arrivedWaypoints, wpIds, "actual travel receipt alias"))) throw Error("A4 inconsistent travel receipts");
  const currentWaypointId = r.currentWaypointId ?? null;
  if (currentWaypointId !== null && (!str(currentWaypointId) || !wpIds.has(currentWaypointId))) throw Error("A4 invalid current waypoint");
  const rawCounts = r.travelCounts;
  if (bundle2.sourceKind === "APPROVED_JSON" && (rawCounts === void 0 || r.currentWaypointId === void 0)) throw Error("A4 actual travel counts and current waypoint are required");
  const travelCounts = {};
  if (rawCounts !== void 0) {
    const row = record2(rawCounts, [], [...wpIds]);
    for (const k of [...wpIds].sort()) {
      const v2 = row[k] ?? 0;
      if (typeof v2 !== "number" || !Number.isSafeInteger(v2) || v2 < 0 || travelledTo.includes(k) !== v2 > 0) throw Error("A4 invalid travel count");
      travelCounts[k] = v2;
    }
  } else for (const k of [...wpIds].sort()) travelCounts[k] = travelledTo.includes(k) ? 1 : 0;
  return { locationId, currentWaypointId, travelCounts, safe: r.safe, activatedWaypoints: list(r.activatedWaypoints, wpIds, "activated waypoints"), wonEncounters: list(r.wonEncounters, encIds, "encounter victories"), arrivedLocations: list(r.arrivedLocations, locIds, "arrived locations"), travelledTo, ownedDamageEvents: ownerEvents(r.ownedDamageEvents, bundle2), water: r.water, rinseComplete: r.rinseComplete === true };
}
function blank(bundle2) {
  return { schemaVersion: 1, sourceKind: bundle2.sourceKind, sourceSha256: bundle2.sourceSha256, sourceBytes: bundle2.sourceBytes, hero: null, playerName: null, current: null, completedNodes: [], questsDone: [], flags: {}, storyItems: [], evidence: [], solvedRegisters: [], registry: [], ledger: [], reputationEvents: [], favors: [], titleId: null, compensatedObjects: [], worldFacts: { activatedWaypoints: [], wonEncounters: [], arrivedLocations: [], travelledTo: [], travelCounts: {}, ownedDamageEvents: [] }, water: "WATER.LOW", journal: [] };
}
function allowed(hero, rule) {
  return rule === "ALL" || hero === rule;
}
function derive(bundle2, s) {
  const matched = bundle2.titles.find((t) => t.conditions.every((c) => {
    let yes;
    if (c.kind === "allActivated") yes = c.refs.every((r) => s.worldFacts.activatedWaypoints.includes(r));
    else if (c.kind === "objectDamage") yes = s.worldFacts.ownedDamageEvents.some((e) => e.objectId === c.ref);
    else if (c.kind === "compensated") yes = s.compensatedObjects.includes(c.ref);
    else yes = s.ledger.some((l) => l.actionId === c.ref);
    return yes === c.expected;
  }));
  s.titleId = matched?.id ?? null;
}
function rep(s, id2, sourceId, accountId, direction) {
  if (s.reputationEvents.some((e) => e.id === id2)) throw Error("A4 duplicate reputation event");
  s.reputationEvents.push({ id: id2, sourceId, accountId, direction });
}
function ledger(s, row) {
  if (s.ledger.some((e) => e.id === row.id)) throw Error("A4 duplicate ledger event");
  s.ledger.push(row);
}
function syncFacts(bundle2, s, c) {
  for (const key of ["activatedWaypoints", "wonEncounters", "arrivedLocations", "travelledTo"]) {
    if (s.worldFacts[key].some((k) => !c[key].includes(k))) throw Error("A4 world evidence regressed: " + key);
    for (const k of c[key]) add(s.worldFacts[key], k);
    s.worldFacts[key].sort();
  }
  for (const [k, v] of Object.entries(c.travelCounts)) {
    if (v < (s.worldFacts.travelCounts[k] ?? 0)) throw Error("A4 travel count regressed");
    s.worldFacts.travelCounts[k] = v;
  }
  for (const old of s.worldFacts.ownedDamageEvents) if (!c.ownedDamageEvents.some((e) => eq(e, old))) throw Error("A4 owned evidence regressed");
  for (const e of c.ownedDamageEvents) {
    if (s.worldFacts.ownedDamageEvents.some((x) => x.id === e.id)) continue;
    if (s.worldFacts.ownedDamageEvents.some((x) => x.objectId === e.objectId)) throw Error("A4 duplicate owned destruction");
    const rule = bundle2.ledgerRules.find((x) => x.objectId === e.objectId && x.ownerRef === e.ownerRef && x.damageActionId === e.actionId);
    s.worldFacts.ownedDamageEvents.push(clone(e));
    ledger(s, { id: e.id, sourceId: e.id, actionId: e.actionId, directions: { ...rule.damageDirections }, objectId: e.objectId, ownerRef: e.ownerRef, attackId: e.attackId, dropId: e.dropId });
    for (const [account, direction] of Object.entries(rule.damageDirections)) rep(s, e.id + "." + account, e.id, account, direction);
  }
  s.worldFacts.ownedDamageEvents.sort((a, b) => a.id.localeCompare(b.id));
  derive(bundle2, s);
}
function heroOptions(bundle2, id2, value = {}) {
  const h = bundle2.heroes.find((x) => x.id === id2);
  if (!h) throw Error("A4 unknown hero");
  const opts = record2(value, [], ["playerName", "background", "age"]);
  if (!h.custom) {
    if (Object.keys(opts).length) throw Error("A4 preset hero cannot override identity");
    return { id: id2, playerName: h.name, background: null, age: null };
  }
  if (typeof opts.playerName !== "string" || opts.playerName.trim().length === 0 || opts.playerName !== opts.playerName.trim() || Array.from(opts.playerName).length > 24 || /[\u0000-\u001f\u007f<>{}]/.test(opts.playerName)) throw Error("A4 invalid custom name");
  if (h.backgrounds?.length && (!str(opts.background) || !h.backgrounds.includes(opts.background))) throw Error("A4 custom background not in approved options");
  if (!h.backgrounds?.length && opts.background !== void 0) throw Error("A4 background unavailable");
  if (typeof opts.age !== "number" || !Number.isSafeInteger(opts.age) || opts.age < 18) throw Error("A4 adult custom age required");
  return { id: id2, playerName: opts.playerName, background: typeof opts.background === "string" ? opts.background : null, age: opts.age };
}
function graphReady(bundle2, s) {
  if (!s.hero) return [];
  const hero = s.hero.id, completed = new Set(s.completedNodes), done2 = new Set(s.questsDone);
  const ready = bundle2.nodes.filter((n) => {
    if (completed.has(n.id) || !n.questId || done2.has(n.questId) || !allowed(hero, n.hero)) return false;
    const q = bundle2.quests.find((q2) => q2.id === n.questId);
    if (!allowed(hero, q.hero) || !q.prerequisiteIds.every((k) => done2.has(k))) return false;
    if (q.startNode === n.id) return true;
    const prior = bundle2.nodes.filter((p) => p.questId === n.questId && p.nextIds.includes(n.id) && allowed(hero, p.hero));
    return prior.length > 0 && (n.join === "all" ? prior.every((p) => completed.has(p.id)) : prior.some((p) => completed.has(p.id)));
  });
  return [...ready, ...bundle2.passby.filter((n) => !completed.has(n.id) && allowed(hero, n.hero) && (n.passbyPrerequisiteIds ?? []).every((k) => done2.has(k)))];
}
function node(bundle2, s) {
  return [...bundle2.nodes, ...bundle2.passby].find((n) => n.id === s.current?.nodeId);
}
function branch(bundle2, s) {
  return node(bundle2, s).choices.find((c) => c.id === s.current?.branchId) ?? null;
}
function visibleLines(bundle2, s) {
  const n = node(bundle2, s), b = branch(bundle2, s);
  return (b ? b.lines : n.lines).filter((l) => allowed(s.hero.id, l.hero));
}
function phaseAfterLines(bundle2, s) {
  const cur = s.current;
  if (cur.lineIndex < visibleLines(bundle2, s).length) {
    cur.phase = "line";
    return;
  }
  cur.phase = cur.branchId ? "finish" : node(bundle2, s).choices.length ? "choice" : "finish";
}
function substitute(bundle2, s, value) {
  const title = bundle2.titles.find((t) => t.id === s.titleId);
  const vals = { playerName: s.playerName, titleName: title?.name ?? null, titleCall: title?.call ?? null };
  return value.replace(/\{(playerName|titleName|titleCall)\}/g, (m, k) => vals[k] ?? m);
}
function item2(s, id2) {
  let i = s.storyItems.find((x) => x.id === id2);
  if (!i) {
    i = { id: id2, held: false, unlocked: false };
    s.storyItems.push(i);
  }
  return i;
}
function hasWaterEffect(e) {
  return e.some((x) => x.op === "setWater" && x.ref === "WATER.RISE");
}
function waitingAllowed(bundle2, s, w, c) {
  if (w.kind === "nameEntered") return s.hero?.playerName !== void 0 && s.hero.playerName.length > 0;
  const ref = w.ref;
  if (w.kind === "activate") return c.activatedWaypoints.includes(ref);
  if (w.kind === "win") return c.wonEncounters.includes(ref);
  if (w.kind === "arrive") return bundle2.waypoints.some((x) => x.id === ref) ? c.currentWaypointId === ref && (c.travelCounts[ref] ?? 0) > (s.current?.travelBaseline[ref] ?? 0) : c.locationId === ref && c.arrivedLocations.includes(ref);
  if (w.kind === "solve") return s.solvedRegisters.includes(ref);
  if (w.kind === "hold") return c.rinseComplete;
  return false;
}
function applyEffects(bundle2, s, rows, sourceId, c) {
  if (hasWaterEffect(rows) && c.water !== "WATER.RISE") return { ok: false, code: "world-action-required", worldAction: { kind: "setWater", ref: "WATER.RISE" } };
  let currentLedger = null, autosave = false;
  for (let k = 0; k < rows.length; k++) {
    const e = rows[k], r = e.ref, id2 = sourceId + ".E" + k;
    switch (e.op) {
      case "setFlag":
        s.flags[r] = e.value;
        if (bundle2.sourceKind === "APPROVED_JSON" && r === "relic") {
          const relic = item2(s, "ITEM.VS.RELIC.01");
          if (!relic.held) return reject("item-required");
          if (e.value === "returned") relic.held = false;
          if (e.value === "erased") s.flags.relicRecognizable = false;
        }
        break;
      case "activate":
        if (!c.activatedWaypoints.includes(r)) return reject("world-evidence-required");
        break;
      case "encounter":
        if (!c.wonEncounters.includes(r)) return reject("world-evidence-required");
        break;
      case "giveItem":
        item2(s, r).held = true;
        break;
      case "takeItem":
        if (!item2(s, r).held) return reject("item-required");
        item2(s, r).held = false;
        break;
      case "unlock":
        item2(s, r).unlocked = true;
        break;
      case "gain":
        if (bundle2.evidence.some((x) => x.id === r)) add(s.evidence, r);
        else if (!s.favors.some((x) => x.id === r)) s.favors.push({ id: r, direction: "earned" });
        break;
      case "register":
        if (!s.solvedRegisters.includes(r)) return reject("register-unsolved");
        add(s.registry, r);
        break;
      case "questDone":
        add(s.questsDone, r);
        break;
      case "ledger":
        currentLedger = { id: id2, sourceId, actionId: r, directions: {} };
        ledger(s, currentLedger);
        break;
      case "reputation": {
        const direction = e.value;
        rep(s, id2, sourceId, r, direction);
        if (currentLedger) currentLedger.directions[r] = direction;
        break;
      }
      case "oweFavor":
        if (!s.favors.some((x) => x.id === r)) s.favors.push({ id: r, direction: "owed" });
        break;
      case "confirmWater":
        if (c.water !== "WATER.RISE") return { ok: false, code: "world-action-required", worldAction: { kind: "setWater", ref: "WATER.RISE" } };
        break;
      case "setWater":
        if (r !== "WATER.RISE" || c.water !== "WATER.RISE") return reject("world-evidence-required");
        s.water = "WATER.RISE";
        break;
      case "safeMove":
        if (c.water === "WATER.RISE" && c.locationId === r) return reject("unsafe-water-position");
        break;
      case "autosave":
        autosave = true;
        break;
      case "retry":
      case "defer":
      case "deriveTitle":
        break;
    }
  }
  derive(bundle2, s);
  return { ok: true, code: "effects-committed", ...autosave ? { autosaveRequested: true } : {} };
}
function finish(bundle2, s, c) {
  const cur = s.current, n = node(bundle2, s), b = branch(bundle2, s);
  if (b) {
    const r2 = applyEffects(bundle2, s, b.effects, b.id, c);
    if (!r2.ok) return r2;
    const staying = b.optional || b.effects.some((e) => e.op === "retry" || e.op === "defer");
    if (staying) {
      if (b.optional) add(cur.optionalTakenIds, b.id);
      cur.branchId = null;
      cur.lineIndex = n.lines.filter((l) => allowed(s.hero.id, l.hero)).length;
      cur.phase = "choice";
      return { ok: true, code: b.optional ? "optional-return" : "retry-return", ...r2.autosaveRequested ? { autosaveRequested: true } : {} };
    }
    const q = applyEffects(bundle2, s, n.effects, n.id, c);
    if (!q.ok) return q;
    add(s.completedNodes, n.id);
    s.current = null;
    return { ok: true, code: "node-complete", ...r2.autosaveRequested || q.autosaveRequested ? { autosaveRequested: true } : {} };
  }
  const r = applyEffects(bundle2, s, n.effects, n.id, c);
  if (!r.ok) return r;
  add(s.completedNodes, n.id);
  s.current = null;
  return { ok: true, code: "node-complete", ...r.autosaveRequested ? { autosaveRequested: true } : {} };
}
function effectsAboutToFinish(bundle2, s) {
  if (!s.current) return [];
  const cur = s.current, n = node(bundle2, s), b = branch(bundle2, s);
  if (cur.phase === "choice") return [];
  if (cur.phase === "line" && cur.lineIndex + 1 < visibleLines(bundle2, s).length) return [];
  if (b) return [...b.effects, ...b.optional || b.effects.some((e) => e.op === "retry" || e.op === "defer") ? [] : n.effects];
  if (n.choices.length) return [];
  return n.effects;
}
var StoryEngine = class _StoryEngine {
  #bundle;
  #state;
  constructor(bundle2) {
    assertValidatedContent(bundle2);
    this.#bundle = bundle2;
    this.#state = blank(bundle2);
  }
  snapshot() {
    return clone(this.#state);
  }
  get water() {
    return this.#state.water;
  }
  canSave() {
    return this.#state.hero !== null && this.#state.current === null;
  }
  static fromSnapshot(bundle2, input) {
    assertValidatedContent(bundle2);
    const r = record2(input, Object.keys(blank(bundle2)));
    if (!Array.isArray(r.journal) || r.journal.length > 2e4) throw Error("A4 invalid replay journal");
    const out = new _StoryEngine(bundle2);
    for (const raw of r.journal) {
      const j = record2(raw, ["op"], ["value", "context"]);
      let res;
      switch (j.op) {
        case "selectHero": {
          const v = record2(j.value, ["id", "options"]);
          if (!str(v.id)) throw Error("A4 invalid hero replay");
          res = out.selectHero(v.id, v.options);
          break;
        }
        case "begin":
          if (!str(j.value)) throw Error("A4 invalid begin replay");
          res = out.begin(j.value, j.context);
          break;
        case "next":
          res = out.next(j.context);
          break;
        case "choose":
          if (!str(j.value)) throw Error("A4 invalid choice replay");
          res = out.choose(j.value, j.context);
          break;
        case "solveRegister":
          res = out.submitRegister(j.value, j.context);
          break;
        case "syncWorld":
          res = out.syncWorld(j.context);
          break;
        case "compensate":
          if (!str(j.value)) throw Error("A4 invalid repair replay");
          res = out.compensate(j.value, j.context);
          break;
        default:
          throw Error("A4 unknown replay operation");
      }
      if (!res.ok) throw Error("A4 story replay rejected: " + res.code);
    }
    if (!eq(out.snapshot(), input)) throw Error("A4 story state does not match accepted replay");
    return out;
  }
  static restore(bundle2, input) {
    return _StoryEngine.fromSnapshot(bundle2, input);
  }
  #transaction(op, value, raw, fn, allowRise = false, skipNoChange = false) {
    let ctx2;
    try {
      ctx2 = context(this.#bundle, raw);
    } catch (e) {
      return reject("invalid-world-context", String(e));
    }
    if (this.#state.water !== ctx2.water && !(allowRise && this.#state.water === "WATER.LOW" && ctx2.water === "WATER.RISE")) return reject("water-mismatch");
    const prior = this.#state, draft = clone(prior);
    let r;
    try {
      syncFacts(this.#bundle, draft, ctx2);
      r = fn(draft, ctx2);
    } catch (e) {
      return reject("invalid-world-evidence", String(e));
    }
    if (!r.ok) return r;
    if (draft.water !== ctx2.water) return reject("water-mismatch");
    if (skipNoChange && eq(draft, prior)) return result("unchanged");
    const j = { op, ...value === void 0 ? {} : { value: clone(value) }, context: clone(ctx2) };
    draft.journal.push(j);
    this.#state = draft;
    return r;
  }
  selectHero(heroId, options = {}) {
    if (this.#state.hero) return reject("hero-already-selected");
    try {
      const hero = heroOptions(this.#bundle, heroId, options);
      this.#state.hero = hero;
      this.#state.playerName = hero.playerName;
      this.#state.journal.push({ op: "selectHero", value: { id: heroId, options: clone(options) } });
      return result("hero-selected");
    } catch (e) {
      return reject("invalid-hero", String(e));
    }
  }
  availableNodes(_ctx) {
    return graphReady(this.#bundle, this.#state).map(clone);
  }
  begin(nodeId, ctx2) {
    if (!this.#state.hero) return reject("hero-required");
    if (this.#state.current) return reject("dialogue-active");
    const def = graphReady(this.#bundle, this.#state).find((n) => n.id === nodeId);
    if (!def) return reject("node-unavailable");
    return this.#transaction("begin", nodeId, ctx2, (s, c) => {
      if (!c.safe) return reject("unsafe-world");
      if (!(def.entryLocationIds ?? [def.locationId]).includes(c.locationId ?? "")) return reject("wrong-location");
      s.current = { nodeId, phase: "line", lineIndex: 0, branchId: null, optionalTakenIds: [], travelBaseline: { ...c.travelCounts } };
      phaseAfterLines(this.#bundle, s);
      return result("node-begun");
    });
  }
  enterNode(nodeId, ctx2) {
    return this.begin(nodeId, ctx2);
  }
  next(ctx2) {
    if (!this.#state.current) return reject("no-dialogue");
    if (this.#state.current.phase === "choice") return reject("choice-required");
    const permitRise = hasWaterEffect(effectsAboutToFinish(this.#bundle, this.#state));
    return this.#transaction("next", void 0, ctx2, (s, c) => {
      if (!c.safe) return reject("unsafe-world");
      const cur = s.current;
      if (cur.phase === "line") {
        const l = visibleLines(this.#bundle, s)[cur.lineIndex];
        if (l.waitFor && !waitingAllowed(this.#bundle, s, l.waitFor, c)) return reject("wait-pending");
        cur.lineIndex++;
        phaseAfterLines(this.#bundle, s);
        if (cur.phase !== "finish") return result("line-advanced");
      }
      return finish(this.#bundle, s, c);
    }, permitRise);
  }
  advance(ctx2) {
    return this.next(ctx2);
  }
  choose(choiceId, ctx2) {
    if (!this.#state.current || this.#state.current.phase !== "choice") return reject("choice-unavailable");
    const n = node(this.#bundle, this.#state), b = n.choices.find((c) => c.id === choiceId);
    if (!b || this.#state.current.optionalTakenIds.includes(choiceId)) return reject("choice-unavailable");
    const hasLines = b.lines.some((l) => allowed(this.#state.hero.id, l.hero));
    const permitRise = !hasLines && hasWaterEffect([...b.effects, ...n.effects]);
    return this.#transaction("choose", choiceId, ctx2, (s, c) => {
      if (!c.safe) return reject("unsafe-world");
      s.current.branchId = choiceId;
      s.current.lineIndex = 0;
      phaseAfterLines(this.#bundle, s);
      if (s.current.phase === "finish") return finish(this.#bundle, s, c);
      return result("choice-begun");
    }, permitRise);
  }
  choice(choiceId, ctx2) {
    return this.choose(choiceId, ctx2);
  }
  submitRegister(answer, ctx2) {
    const w = this.#state.current?.phase === "line" ? visibleLines(this.#bundle, this.#state)[this.#state.current.lineIndex]?.waitFor : null;
    if (w?.kind !== "solve" || !w.ref) return reject("register-unavailable");
    const reg = this.#bundle.registers.find((r) => r.id === w.ref);
    if (!reg.requiredEvidenceIds.every((k) => this.#state.evidence.includes(k))) return reject("missing-evidence");
    if (this.#state.solvedRegisters.includes(reg.id)) return reject("already-solved");
    let a;
    try {
      a = record2(answer, Object.keys(reg.answers));
    } catch {
      return reject("wrong-answer", reg.wrongText);
    }
    if (!Object.entries(reg.answers).every(([k, v]) => a[k] === v)) return reject("wrong-answer", reg.wrongText);
    return this.#transaction("solveRegister", answer, ctx2, (s, c) => {
      if (!c.safe) return reject("unsafe-world");
      add(s.solvedRegisters, reg.id);
      add(s.registry, reg.id);
      return result("register-solved");
    });
  }
  solveRegister(answer, ctx2) {
    return this.submitRegister(answer, ctx2);
  }
  syncWorld(ctx2) {
    return this.#transaction("syncWorld", void 0, ctx2, () => result("world-synced"), false, true);
  }
  compensate(objectId, ctx2) {
    if (this.#state.current) return reject("dialogue-active");
    return this.#transaction("compensate", objectId, ctx2, (s, c) => {
      const rule = this.#bundle.ledgerRules.find((x) => x.objectId === objectId), event = s.worldFacts.ownedDamageEvents.find((e) => e.objectId === objectId);
      if (!rule || !event) return reject("not-damaged");
      if (!c.safe || c.locationId !== rule.locationId) return reject("wrong-location");
      if (s.compensatedObjects.includes(objectId)) return reject("already-compensated");
      s.compensatedObjects.push(objectId);
      const id2 = "REPAIR." + event.id;
      ledger(s, { id: id2, sourceId: event.id, actionId: rule.repairActionId, directions: { ...rule.repairDirections }, objectId, ownerRef: event.ownerRef, attackId: event.attackId, dropId: event.dropId });
      for (const [account, direction] of Object.entries(rule.repairDirections)) rep(s, id2 + "." + account, id2, account, direction);
      derive(this.#bundle, s);
      return result("compensated");
    });
  }
  view() {
    const s = this.#state, b = this.#bundle, title = b.titles.find((t) => t.id === s.titleId), available = graphReady(b, s).map((n) => n.id);
    let active = null;
    if (s.current) {
      const n = node(b, s), cur = s.current, raw = cur.phase === "line" ? visibleLines(b, s)[cur.lineIndex] ?? null : null;
      const line2 = raw ? { ...clone(raw), text: substitute(b, s, raw.text), ...raw.speaker === void 0 ? {} : { speaker: substitute(b, s, raw.speaker) } } : null;
      const choices = cur.phase === "choice" ? n.choices.filter((c) => !cur.optionalTakenIds.includes(c.id)).map((c) => ({ id: c.id, label: substitute(b, s, c.label) })) : [];
      const waiting = line2?.waitFor ?? null;
      active = { nodeId: n.id, title: n.title, locationId: n.locationId, ...n.objective === void 0 ? {} : { objective: n.objective }, ...n.prompt === void 0 ? {} : { prompt: n.prompt }, phase: cur.phase, line: line2, waiting, wait: waiting, choices, branchId: cur.branchId, finished: cur.phase === "finish" };
    }
    return clone({ hero: s.hero, playerName: s.playerName, water: s.water, availableNodeIds: available, available, current: active, active, title: title ? { id: title.id, name: title.name, call: title.call } : null, evidence: s.evidence, registry: s.registry, ledger: s.ledger, reputationEvents: s.reputationEvents, storyItems: s.storyItems, favors: s.favors, questsDone: s.questsDone });
  }
};
function validateStoryAgainstWorld(state, ctx2) {
  const w = state.worldFacts;
  if (state.water !== ctx2.water) throw Error("A4 saved story/physical water mismatch");
  for (const key of ["activatedWaypoints", "wonEncounters", "arrivedLocations"]) if (w[key].some((k) => !ctx2[key].includes(k))) throw Error("A4 saved story/world " + key + " mismatch");
  if (w.travelledTo.some((k) => !(ctx2.travelledTo ?? ctx2.arrivedWaypoints ?? []).includes(k))) throw Error("A4 saved story/travel receipt mismatch");
  if (Object.entries(w.travelCounts).some(([k, v]) => v > (ctx2.travelCounts?.[k] ?? 0))) throw Error("A4 saved story/travel counts mismatch");
  if (w.ownedDamageEvents.some((e) => !ctx2.ownedDamageEvents.some((c) => eq(c, e)))) throw Error("A4 saved story/owned effect mismatch");
  if (ctx2.ownedDamageEvents.some((e) => !w.ownedDamageEvents.some((c) => eq(c, e)))) throw Error("A4 physical owned event not synchronized");
  return true;
}

// src/a4/world-context.ts
var TRAVEL_DESTINATIONS = ["WP.VS.CITY.01", "WP.VS.FERRY.01"];
var emptyHistory = () => ({ travelledTo: [], travelCounts: Object.fromEntries(TRAVEL_DESTINATIONS.map((id2) => [id2, 0])) });
function recordTravel(h, id2) {
  if (!TRAVEL_DESTINATIONS.includes(id2)) throw Error("unknown travel destination");
  const count = h.travelCounts[id2];
  if (!Number.isSafeInteger(count) || count >= 1e6) throw Error("travel history overflow");
  return { travelledTo: [.../* @__PURE__ */ new Set([...h.travelledTo, id2])].sort(), travelCounts: { ...h.travelCounts, [id2]: count + 1 } };
}
function validateWorldHistory(s, input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw Error("invalid world history");
  const h = input;
  if (Object.keys(h).sort().join("|") !== "travelCounts|travelledTo" || !Array.isArray(h.travelledTo) || h.travelledTo.some((v) => !TRAVEL_DESTINATIONS.includes(v)) || JSON.stringify(h.travelledTo) !== JSON.stringify([...new Set(h.travelledTo)].sort())) throw Error("world history shape");
  if (!h.travelCounts || typeof h.travelCounts !== "object" || Array.isArray(h.travelCounts) || Object.keys(h.travelCounts).sort().join("|") !== [...TRAVEL_DESTINATIONS].sort().join("|") || TRAVEL_DESTINATIONS.some((id2) => !Number.isSafeInteger(h.travelCounts[id2]) || h.travelCounts[id2] < 0 || h.travelCounts[id2] > 1e6 || h.travelledTo.includes(id2) !== h.travelCounts[id2] > 0)) throw Error("travel counts invalid");
  if (h.travelledTo.length && TRAVEL_DESTINATIONS.some((v) => !s.ground.activatedWaypointIds.includes(v))) throw Error("travel receipt without both lit stations");
  return structuredClone(h);
}
function storyContext(s, h, safe, rinseComplete2 = false) {
  const dead = (id2) => s.enemies.find((e) => e.id === id2)?.hp === 0;
  const wonEncounters = [];
  if (dead("ENM.VS.MELEE.01")) wonEncounters.push("ENC.VS.ROAD.01");
  if (dead("ENM.VS.GUARD.01") && dead("ENM.VS.RANGED.01")) wonEncounters.push("ENC.VS.TEMPLE.01");
  const loc = a4LocationAt(s.actor.x, s.actor.y, s.actor.z, s.actor.surfaceId);
  const wp = s.actor.z === 0 && s.actor.surfaceId === GROUND_SURFACE && s.actor.mode !== "airborne" ? a4World.waypoints.find((w) => Math.hypot(s.actor.x - w.x, s.actor.y - w.y) <= w.radius) : null;
  return { locationId: loc?.id ?? null, currentWaypointId: wp?.id ?? null, travelCounts: { ...h.travelCounts }, safe, activatedWaypoints: [...s.ground.activatedWaypointIds].sort(), wonEncounters, arrivedLocations: a4DiscoveredLocationIds(s.ground, s.heightVisited), travelledTo: [...h.travelledTo], ownedDamageEvents: s.objects.ownedEvents, water: s.water, rinseComplete: rinseComplete2 };
}

// src/a4/save.ts
var A4_SLOT = "vertical-a4";
var A4_CONTENT = "VS.A4.1";
var A4_BUILD = "A4-v01";
var A4_ENGINE = "3.90.0";
var APPROVED_CONTENT_SHA = "e19c39d827782629b426c3f8981e5fc933ef6036ce23e9f0ff9454341c7a8c8d";
var keys = (o, expected) => Object.keys(o).sort().join("|") === expected.sort().join("|");
var int = (v, min = 0, max = 1e9) => Number.isSafeInteger(v) && Number(v) >= min && Number(v) <= max;
var canon2 = (v) => {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canon2).join(",") + "]";
  const o = v;
  return "{" + Object.keys(o).sort().map((k) => JSON.stringify(k) + ":" + canon2(o[k])).join(",") + "}";
};
async function digest(v) {
  const arr2 = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canon2(v))));
  return [...arr2].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function validateJoint(bundle2, raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || !keys(raw, ["world", "story", "history"])) throw Error("invalid A4 joint state");
  if (bundle2.sourceKind !== "APPROVED_JSON" || bundle2.sourceSha256 !== APPROVED_CONTENT_SHA) throw Error("A4 approved source required");
  const s = raw, core2 = A4Core.fromSnapshot(s.world), world2 = core2.saveSnapshot(), history2 = validateWorldHistory(world2, s.history);
  const story2 = StoryEngine.fromSnapshot(bundle2, s.story);
  if (!story2.canSave() || story2.snapshot().water !== world2.water) throw Error("A4 joint unsafe or water mismatch");
  const ctx2 = storyContext(world2, history2, core2.canSave());
  validateStoryAgainstWorld(story2.snapshot(), ctx2);
  story2.syncWorld(ctx2);
  const clean = { world: world2, story: story2.snapshot(), history: history2 };
  if (canon2(clean) !== canon2(raw)) throw Error("A4 joint snapshot changes on validation");
  return structuredClone(clean);
}
async function validateA4Envelope(bundle2, raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw Error("invalid A4 record");
  const q = raw;
  if (!keys(q, ["namespace", "schemaVersion", "contentVersion", "contentSHA", "build", "slot", "engineVersion", "revision", "seed", "seq", "lastSavedAt", "state", "hash"]) || q.namespace !== DB_NAME || q.schemaVersion !== SCHEMA_VERSION || q.contentVersion !== A4_CONTENT || q.contentSHA !== APPROVED_CONTENT_SHA || q.build !== A4_BUILD || q.slot !== A4_SLOT || q.engineVersion !== A4_ENGINE || !int(q.revision, 1) || q.seed !== 14403 || !int(q.seq) || typeof q.lastSavedAt !== "string" || !Number.isFinite(Date.parse(q.lastSavedAt)) || new Date(q.lastSavedAt).toISOString() !== q.lastSavedAt || typeof q.hash !== "string" || !/^([a-f0-9]{64})$/.test(q.hash)) throw Error("A4 version/metadata invalid");
  const clean = validateJoint(bundle2, q.state);
  if (clean.world.tick !== q.seq || canon2(clean) !== canon2(q.state)) throw Error("A4 state inconsistent");
  const { hash, ...body } = q;
  if (await digest(body) !== hash) throw Error("A4 hash mismatch");
  return structuredClone(q);
}
async function makeA4Envelope(bundle2, revision2, state, now = (/* @__PURE__ */ new Date()).toISOString()) {
  const clean = validateJoint(bundle2, state);
  const b = { namespace: DB_NAME, schemaVersion: SCHEMA_VERSION, contentVersion: A4_CONTENT, contentSHA: APPROVED_CONTENT_SHA, build: A4_BUILD, slot: A4_SLOT, engineVersion: A4_ENGINE, revision: revision2, seed: 14403, seq: clean.world.tick, lastSavedAt: now, state: clean };
  return validateA4Envelope(bundle2, { ...b, hash: await digest(b) });
}
var req = (r) => new Promise((resolve, reject2) => {
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject2(r.error ?? Error("request failed"));
});
var done = (tx) => new Promise((resolve, reject2) => {
  tx.oncomplete = () => resolve();
  tx.onabort = () => reject2(tx.error ?? Error("transaction aborted"));
  tx.onerror = () => {
  };
});
var A4Store = class _A4Store {
  constructor(db, bundle2) {
    this.db = db;
    this.bundle = bundle2;
  }
  static async open(bundle2, factory = globalThis.indexedDB) {
    if (bundle2.sourceKind !== "APPROVED_JSON" || bundle2.sourceSha256 !== APPROVED_CONTENT_SHA) throw Error("A4 approved source required");
    const r = factory.open(DB_NAME, SCHEMA_VERSION);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(STORE_NAME)) r.result.createObjectStore(STORE_NAME);
    };
    const db = await new Promise((yes, no) => {
      let ended = false;
      r.onsuccess = () => {
        if (ended) {
          r.result.close();
          return;
        }
        ended = true;
        yes(r.result);
      };
      r.onerror = () => {
        ended = true;
        no(r.error ?? Error("open failed"));
      };
      r.onblocked = () => {
        ended = true;
        no(Error("database blocked"));
      };
    });
    db.onversionchange = () => db.close();
    return new _A4Store(db, bundle2);
  }
  close() {
    this.db.close();
  }
  async read() {
    const tx = this.db.transaction(STORE_NAME, "readonly"), finished = done(tx);
    let raw;
    try {
      raw = await req(tx.objectStore(STORE_NAME).get(A4_SLOT));
      await finished;
    } catch (e) {
      await finished.catch(() => {
      });
      throw e;
    }
    if (raw === void 0) return null;
    if (!raw || typeof raw !== "object" || !keys(raw, ["current", "previous"])) throw Error("invalid A4 pair");
    const p = raw, current = await validateA4Envelope(this.bundle, p.current), previous = p.previous === null ? null : await validateA4Envelope(this.bundle, p.previous);
    if (previous ? previous.revision !== current.revision - 1 : current.revision !== 1) throw Error("invalid revision pair");
    return { current, previous };
  }
  async commit(expected, state, options = {}) {
    if (options.writer === false) throw Error("read-only");
    if (!int(expected)) throw Error("invalid revision");
    const prior = await this.read();
    if ((prior?.current.revision ?? 0) !== expected) throw Error("stale revision");
    const current = await makeA4Envelope(this.bundle, expected + 1, state, options.now), candidate = { current, previous: prior?.current ?? null };
    const tx = this.db.transaction(STORE_NAME, "readwrite"), finished = done(tx), s = tx.objectStore(STORE_NAME);
    try {
      const existing = await req(s.get(A4_SLOT));
      if ((existing?.current?.revision ?? 0) !== expected || (existing?.current?.hash ?? null) !== (prior?.current.hash ?? null)) throw Error("stale revision");
      await req(s.put(candidate, A4_SLOT));
      if (options.abortForTest) throw Error("injected abort");
      await finished;
      return structuredClone(candidate);
    } catch (e) {
      try {
        tx.abort();
      } catch {
      }
      await finished.catch(() => {
      });
      throw e;
    }
  }
};

// src/core/probe.ts
var STEP = 1e3 / 60;
var FixedClock = class {
  acc = 0;
  paused = false;
  droppedMs = 0;
  setPaused(value) {
    this.paused = value;
    this.acc = 0;
  }
  advance(deltaMs, tick) {
    if (this.paused || !Number.isFinite(deltaMs) || deltaMs < 0) return 0;
    const cap = 4 * STEP;
    const input = Math.min(deltaMs, cap);
    this.droppedMs += deltaMs - input;
    this.acc += input;
    let n = 0;
    while (this.acc + 1e-7 >= STEP && n < 4) {
      tick();
      n++;
      this.acc -= STEP;
    }
    if (this.acc >= STEP) {
      this.droppedMs += this.acc;
      this.acc = 0;
    }
    return n;
  }
};
function depthRank(footY, surfaceRank) {
  if (!Number.isFinite(footY) || !Number.isInteger(surfaceRank)) throw Error("invalid depth");
  return surfaceRank * 1e4 + footY;
}

// src/core/metrics.ts
var Samples = class {
  values = [];
  last = 0;
  reset() {
    this.values = [];
    this.last = 0;
  }
  frame(now, eligible) {
    if (!eligible) {
      this.last = 0;
      return;
    }
    if (this.last && now >= this.last && this.values.length < 65536) this.values.push(now - this.last);
    this.last = now;
  }
  summary() {
    const n = this.values.length, v = [...this.values].sort((a, b) => a - b), p = (q) => n ? Number(v[Math.min(n - 1, Math.max(0, Math.ceil(n * q) - 1))].toFixed(3)) : null;
    return { frames: n, p50: p(0.5), p95: p(0.95), p99: p(0.99), over33: this.values.filter((x) => x > 33.3).length, over1000: this.values.filter((x) => x > 1e3).length, max: n ? Number(v[n - 1].toFixed(3)) : null, totalMs: Number(this.values.reduce((a, b) => a + b, 0).toFixed(3)) };
  }
};

// src/a4/app.ts
var root = window;
var Phaser = root.Phaser;
if (!Phaser || Phaser.VERSION !== A4_ENGINE) throw Error("Phaser engine mismatch A2");
var $ = (id2) => {
  const e = document.getElementById(id2);
  if (!e) throw Error("missing " + id2);
  return e;
};
var button = (id2) => $(id2);
var stage2 = $("stage");
var mapCanvas = $("map-canvas");
var ctx = mapCanvas.getContext("2d");
var clock = new FixedClock();
var samples = new Samples();
var landingGuard = (p) => geometryHas(p.x, p.y);
var bundle = null;
var story = null;
var history = emptyHistory();
var storyOpen = false;
var heroOpen = true;
var storyOverview = false;
var rinseComplete = false;
var seenOwnedKey = "";
var core = new A4Core({ landingGuard });
var scene = null;
var game = null;
var player = null;
var sceneReady = false;
var mapOpen = false;
var inventoryOpen = false;
var hidden = document.hidden;
var loaded = false;
var writer = false;
var saveBusy = false;
var revision = 0;
var store = null;
var releaseLock = null;
var storageStatus = "準備存檔";
var status = "準備 A4";
var travelBusy = false;
var savedSignature = "";
var signature = (j) => {
  const w = j?.world ?? core.snapshot();
  return JSON.stringify([w.actor, w.enemies, w.objects, w.ground.visitedTiles, w.ground.activatedWaypointIds, w.water, j?.story ?? story?.snapshot(), j?.history ?? history]);
};
var lastResult = null;
var mark = (s) => {
  status = s;
  $("status").textContent = s;
};
var markStorage = (s) => {
  storageStatus = s;
  mark(s);
  reflectSave();
};
function reflectSave() {
  button("save").disabled = !loaded || !writer || saveBusy || !store || !core.canSave() || !story?.canSave() || heroOpen;
}
var keys2 = /* @__PURE__ */ new Set();
var joyId = null;
var joyX = 0;
var joyY = 0;
var lastDX = 0;
var lastDY = 0;
var guardPointer = null;
function clearInput() {
  keys2.clear();
  if (guardPointer !== null) guardPointer = null;
  core.guard(false);
  button("guard").setAttribute("aria-pressed", "false");
  joyId = null;
  joyX = joyY = lastDX = lastDY = 0;
  core.setMovement(0, 0);
  $("joy-stick").style.transform = "translate(0,0)";
}
function paused() {
  return mapOpen || inventoryOpen || storyOpen || heroOpen || importOpen || hidden;
}
function pauseSync() {
  clearInput();
  clock.setPaused(paused());
  samples.reset();
}
var movementKey = (key) => ["arrowleft", "arrowright", "arrowup", "arrowdown", "a", "d", "w", "s"].includes(key);
function vector() {
  if (paused() || !sceneReady) return { dx: 0, dy: 0 };
  let dx = (keys2.has("arrowright") || keys2.has("d") ? 1 : 0) - (keys2.has("arrowleft") || keys2.has("a") ? 1 : 0);
  let dy = (keys2.has("arrowdown") || keys2.has("s") ? 1 : 0) - (keys2.has("arrowup") || keys2.has("w") ? 1 : 0);
  if (joyId !== null) {
    dx = joyX;
    dy = joyY;
  }
  const k = Math.max(1, Math.hypot(dx, dy));
  return { dx: dx / k, dy: dy / k };
}
var joystick = $("joystick");
function computeJoy(e) {
  const b = joystick.getBoundingClientRect(), r = b.width * 0.35, dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), n = Math.max(r, Math.hypot(dx, dy));
  joyX = dx / n;
  joyY = dy / n;
  if (Math.hypot(dx, dy) < 6) joyX = joyY = 0;
  $("joy-stick").style.transform = "translate(" + Math.round(joyX * r) + "px," + Math.round(joyY * r) + "px)";
}
joystick.addEventListener("pointerdown", (e) => {
  if (paused() || joyId !== null) return;
  e.preventDefault();
  joyId = e.pointerId;
  try {
    joystick.setPointerCapture(e.pointerId);
  } catch {
  }
  computeJoy(e);
}, { passive: false });
joystick.addEventListener("pointermove", (e) => {
  if (joyId === e.pointerId) {
    e.preventDefault();
    computeJoy(e);
  }
}, { passive: false });
var releaseJoy = (e) => {
  if (joyId !== e.pointerId) return;
  joyId = null;
  joyX = joyY = 0;
  $("joy-stick").style.transform = "translate(0,0)";
};
joystick.addEventListener("pointerup", releaseJoy);
joystick.addEventListener("pointercancel", releaseJoy);
joystick.addEventListener("lostpointercapture", releaseJoy);
window.addEventListener("pointerup", releaseJoy);
window.addEventListener("pointercancel", releaseJoy);
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (heroOpen || importOpen) return;
  if (storyOpen) {
    if (k === "escape" || k === "n") {
      e.preventDefault();
      closeStory();
    }
    return;
  }
  if (inventoryOpen) {
    if (k === "escape" || k === "i") {
      e.preventDefault();
      closeInventory();
    }
    return;
  }
  if (mapOpen) {
    if (k === "escape" || k === "m") {
      e.preventDefault();
      closeMap();
    }
    return;
  }
  if (e.target instanceof HTMLButtonElement || hidden) return;
  if (movementKey(k)) {
    e.preventDefault();
    keys2.add(k);
    return;
  }
  if (k === "g") {
    e.preventDefault();
    if (!e.repeat) {
      unlockAudio();
      setGuard(true);
    }
    return;
  }
  if (!e.repeat && k === "i") {
    e.preventDefault();
    openInventory();
    return;
  }
  if (!e.repeat && k === "m") {
    e.preventDefault();
    openMap();
  }
  if (!e.repeat && k === "n") {
    e.preventDefault();
    openStory();
    return;
  }
  if (!e.repeat && k === "e") {
    e.preventDefault();
    interact();
  }
  if (!e.repeat && [" ", "j", "k", "r", "l", "f"].includes(k)) {
    e.preventDefault();
    action(k === " " ? "jump" : k === "j" ? "attack" : k === "k" ? "dodge" : k === "r" ? "recover" : k === "l" ? "weapon" : "pickup");
  }
});
window.addEventListener("keyup", (e) => {
  keys2.delete(e.key.toLowerCase());
  if (e.key.toLowerCase() === "g") setGuard(false);
});
window.addEventListener("blur", () => clearInput());
document.addEventListener("visibilitychange", () => {
  hidden = document.hidden;
  pauseSync();
  if (mapOpen) gestures.clear();
});
window.addEventListener("pagehide", () => {
  clearInput();
  releaseLock?.();
  releaseLock = null;
  store?.close();
  store = null;
  writer = false;
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) void openStorage(false);
});
async function acquire() {
  if (!navigator.locks) {
    writer = true;
    return;
  }
  await new Promise((resolve) => {
    let got = false;
    void navigator.locks.request(DB_NAME + ":" + A4_SLOT + ":writer", { mode: "exclusive", ifAvailable: true }, async (lock) => {
      got = true;
      if (!lock) {
        writer = false;
        resolve();
        return;
      }
      writer = true;
      resolve();
      await new Promise((done2) => {
        releaseLock = done2;
      });
      releaseLock = null;
    }).catch(() => {
      writer = false;
      if (!got) resolve();
    });
  });
}
async function openStorage(initial = true) {
  loaded = false;
  reflectSave();
  writer = false;
  try {
    if (!bundle) throw Error("content unavailable");
    const s = await A4Store.open(bundle);
    store = s;
    const pair = await s.read();
    if (initial) {
      if (pair) {
        core = A4Core.fromSnapshot(pair.current.state.world, { landingGuard });
        story = StoryEngine.fromSnapshot(bundle, pair.current.state.story);
        history = pair.current.state.history;
        heroOpen = false;
        revision = pair.current.revision;
        savedSignature = signature(pair.current.state);
      } else {
        revision = 0;
        savedSignature = "";
      }
    } else if ((pair?.current.revision ?? 0) !== revision) {
      loaded = true;
      markStorage("本頁限定：另一分頁已更改，請重整；未覆寫任何存檔。");
      return;
    }
    await acquire();
    loaded = true;
    button("hero-import").disabled = !writer;
    markStorage(writer ? revision ? "已讀取 A4 進度・版本 " + revision : "可存檔・A4 空白測試槽" : "本頁限定・另一分頁為寫入者（唯讀存檔）");
  } catch (e) {
    loaded = true;
    writer = false;
    markStorage("本頁未儲存・A4 讀取或驗證失敗；拒絕覆寫舊資料：" + String(e));
  }
  reflectSave();
}
async function save() {
  if (!writer || !store || saveBusy || !core.canSave() || !story?.canSave()) {
    mark("動作未落定或戰鬥中，先回安全姿態；舊存檔保留。");
    return;
  }
  saveBusy = true;
  reflectSave();
  try {
    if (!syncStory()) throw Error("故事與世界不一致，拒絕保存");
    const joint = { world: core.saveSnapshot(), story: story.snapshot(), history: structuredClone(history) };
    const pair = await store.commit(revision, joint, { writer });
    revision = pair.current.revision;
    savedSignature = signature(pair.current.state);
    markStorage("已儲存・A4 版本 " + revision);
  } catch (e) {
    markStorage("本頁未儲存・保存失敗，原版本保留：" + String(e));
  } finally {
    saveBusy = false;
    reflectSave();
    if (!mapOpen && !inventoryOpen && !storyOpen && !heroOpen) game?.canvas.focus({ preventScroll: true });
  }
}
async function exportState() {
  try {
    if (!store) throw Error("存檔不可用");
    const p = await store.read();
    if (!p) throw Error("先存一次 A4 進度");
    const url = URL.createObjectURL(new Blob([JSON.stringify(p.current, null, 2) + "\n"], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "duhuolu-a4-probe.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  } catch (e) {
    mark("匯出失敗：" + String(e));
  }
}
button("save").onclick = () => void save();
button("export-state").onclick = () => void exportState();
var props = [
  { id: "ART.VS.COVER.01", x: 880, y: 1616, frame: "canopy", cover: true },
  ...world.locations.map((l) => ({ id: "ART." + l.id, x: l.marker.x, y: l.marker.y - 120, frame: l.kind })),
  ...world.waypoints.map((w) => ({ id: "ART." + w.id, x: w.x, y: w.y, frame: "station-off", station: w.id }))
];
var cache = null;
var lastDesired = "";
var chunkDef = (id2) => world.chunks.find((x) => x.id === id2);
function loadChunk(id2) {
  if (!scene) throw Error("scene unavailable");
  const d2 = chunkDef(id2);
  if (!d2) throw Error("invalid chunk");
  let map2 = null;
  const sprites = [];
  try {
    const data = Array.from({ length: world.chunkSize }, (_, y) => Array.from({ length: world.chunkSize }, (_2, x) => tileAt(d2.cx * world.chunkSize + x, d2.cy * world.chunkSize + y)));
    map2 = scene.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
    const t = map2.addTilesetImage("terrain", "terrain", TILE_SIZE, TILE_SIZE);
    map2.createLayer(0, t, d2.bounds.x, d2.bounds.y).setDepth(-1e3);
    for (const p of props) if (chunkAt(p.x, p.y)?.id === id2) {
      const s = scene.add.image(p.x, p.y, "atlas", p.frame).setOrigin(0.5, 1).setDepth(depthRank(p.y, 0));
      sprites.push({ def: p, sprite: s });
    }
    return { map: map2, props: sprites };
  } catch (e) {
    for (const v of sprites) v.sprite.destroy();
    map2?.destroy();
    throw e;
  }
}
function destroyChunk(c) {
  for (const v of c.props) v.sprite.destroy();
  c.map.destroy();
}
function desiredAt(x, y, actualCamera = true) {
  const set = new Set(chunksAround(x, y, 1));
  const cam = scene?.cameras.main;
  if (cam) {
    const vx = actualCamera ? cam.scrollX : x - cam.width / 2, vy = actualCamera ? cam.scrollY : y - cam.height / 2, w = cam.width, h = cam.height, m = 128;
    for (const d2 of world.chunks) {
      const b = d2.bounds;
      if (b.x + b.width > vx - m && b.x < vx + w + m && b.y + b.height > vy - m && b.y < vy + h + m) set.add(d2.id);
    }
  }
  return [...set].sort();
}
function syncChunks(force = false) {
  if (!cache) return;
  const p = core.position, ids = desiredAt(p.x, p.y), k = ids.join("|");
  if (force || k !== lastDesired) {
    lastDesired = k;
    cache.reconcile(ids);
  }
}
function geometryHas(x, y) {
  const c = chunkAt(x, y);
  return !!c && cache?.has(c.id) === true;
}
function showSnapshot(s, instant = false) {
  if (!player || !scene || !cache) return;
  const a = core.snapshot().actor;
  player.setPosition(a.x, a.y - a.z).setDepth(depthRank(a.y, a.z > 0 ? 1 : 0) + 0.01);
  if (cameraAnchor) cameraAnchor.setPosition(a.x, a.y - a.z * 0.5);
  drawA3();
  if (instant) {
    scene.cameras.main.centerOn(a.x, a.y - a.z * 0.5);
    syncChunks(true);
  } else syncChunks();
  const active = new Set(s.activatedWaypointIds);
  for (const c of cache.values()) for (const p of c.props) {
    if (p.def.station) p.sprite.setFrame(active.has(p.def.station) ? "station-on" : "station-off");
    if (p.def.cover) {
      const overlap = Math.abs(s.x - p.def.x) < 50 && s.y < p.def.y && s.y >= p.def.y - 70;
      p.sprite.setAlpha(overlap ? 0.55 : 1);
    }
  }
}
function visibleMap(s) {
  const seen = a4DiscoveredLocationIds(s, core.snapshot().heightVisited);
  const locations3 = a4World.locations.filter((l) => seen.includes(l.id)), waypoints2 = world.waypoints.filter((w) => s.discoveredWaypointIds.includes(w.id)), pins = storyPins(seen);
  return { locations: locations3, waypoints: waypoints2, pins };
}
var mapCamera = new MapCamera(world.width, world.height, 640, 480);
var gestures = new MapGestures(mapCamera, () => drawMap());
function mapCoords(e) {
  const b = mapCanvas.getBoundingClientRect();
  return { x: (e.clientX - b.left) * mapCanvas.width / b.width, y: (e.clientY - b.top) * mapCanvas.height / b.height };
}
mapCanvas.addEventListener("pointerdown", (e) => {
  if (!mapOpen) return;
  e.preventDefault();
  const p = mapCoords(e);
  gestures.down(e.pointerId, p.x, p.y);
  try {
    mapCanvas.setPointerCapture(e.pointerId);
  } catch {
  }
}, { passive: false });
mapCanvas.addEventListener("pointermove", (e) => {
  if (!mapOpen) return;
  const p = mapCoords(e);
  gestures.move(e.pointerId, p.x, p.y);
});
for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) mapCanvas.addEventListener(k, (e) => gestures.up(e.pointerId));
mapCanvas.addEventListener("wheel", (e) => {
  if (!mapOpen) return;
  e.preventDefault();
  const p = mapCoords(e);
  mapCamera.zoomAt(e.deltaY > 0 ? 1 / 1.18 : 1.18, p.x, p.y);
  drawMap();
}, { passive: false });
function resizeMap() {
  if (!mapOpen) return;
  const w = Math.round(mapCanvas.clientWidth), h = Math.round(mapCanvas.clientHeight);
  if (w < 16 || h < 16) return;
  if (mapCanvas.width !== w || mapCanvas.height !== h) {
    mapCanvas.width = w;
    mapCanvas.height = h;
    mapCamera.resize(w, h);
  }
  drawMap();
}
new ResizeObserver(() => resizeMap()).observe($("map-surface"));
function dot(x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#413522";
  ctx.stroke();
}
function label(text, x, y) {
  ctx.font = "bold 12px system-ui,sans-serif";
  const w = Math.ceil(ctx.measureText(text).width) + 8;
  ctx.fillStyle = "#e9dbb8e9";
  ctx.fillRect(x + 5, y - 16, w, 17);
  ctx.fillStyle = "#33291d";
  ctx.fillText(text, x + 9, y - 4);
}
function drawMap() {
  if (!mapOpen || mapCanvas.width < 16 || mapCanvas.height < 16) return;
  const s = core.groundSnapshot(), { scale } = mapCamera.summary(), a = mapCamera.worldToScreen(0, 0), b = mapCamera.worldToScreen(world.width, world.height);
  ctx.clearRect(0, 0, mapCanvas.width, mapCanvas.height);
  ctx.fillStyle = "#dfcfa8";
  ctx.fillRect(0, 0, mapCanvas.width, mapCanvas.height);
  ctx.fillStyle = "#685c46";
  ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  ctx.strokeStyle = "#423827";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
  const color = ["#524d3a", "#9ea17a", "#ead19c", "#6899a0", "#8d8167"];
  for (const idx of s.visitedTiles) {
    const { tx, ty } = indexToTile(idx), p2 = mapCamera.worldToScreen(tx * TILE_SIZE, ty * TILE_SIZE);
    ctx.fillStyle = core.snapshot().water === "WATER.RISE" && tileInShoal(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16) ? color[3] : color[tileAt(tx, ty)];
    ctx.fillRect(p2.x, p2.y, TILE_SIZE * scale, TILE_SIZE * scale);
  }
  const v = visibleMap(s);
  for (const l of v.locations) {
    const p2 = mapCamera.worldToScreen(l.marker.x, l.marker.y);
    label(display(l.id, l.label), p2.x, p2.y - 8);
  }
  for (const w of v.waypoints) {
    const p2 = mapCamera.worldToScreen(w.x, w.y);
    dot(p2.x, p2.y, 5, s.activatedWaypointIds.includes(w.id) ? "#efbb4c" : "#dfd8b6");
  }
  for (const pin of v.pins) {
    const p2 = mapCamera.worldToScreen(pin.x, pin.y);
    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y - 9);
    ctx.lineTo(p2.x + 7, p2.y);
    ctx.lineTo(p2.x, p2.y + 8);
    ctx.lineTo(p2.x - 7, p2.y);
    ctx.closePath();
    ctx.fillStyle = "#925746";
    ctx.fill();
  }
  const actor = core.snapshot().actor;
  const p = mapCamera.worldToScreen(actor.x, actor.y);
  dot(p.x, p.y, 5, "#33b1b2");
  ctx.strokeStyle = "#33291d";
  ctx.strokeRect(1, 1, mapCanvas.width - 2, mapCanvas.height - 2);
}
var reasonText = {
  "activated": "驛站已點亮",
  "already-active": "這座驛站已點亮",
  "travelled": "已抵達目標驛站",
  "not-near": "需走到驛站附近",
  "unknown-waypoint": "尚未發現此驛站",
  "not-accessible": "此驛站目前不可達",
  "not-discovered": "需實際走到驛站錨點",
  "source-not-active": "出發驛站尚未點亮",
  "destination-not-active": "目的地驛站尚未點亮",
  "same-waypoint": "已在此驛站",
  "unsafe-destination": "目的地落點不安全",
  "busy": "戰鬥或動作未落定",
  "not-grounded": "需先回地面",
  "geometry-pending": "目的地幾何尚未就緒，保留原位置，請重試"
};
function resolveAction(kind, r, from) {
  lastResult = { kind, ok: r.ok, reason: r.code, from, to: core.position };
  const msg = reasonText[r.code] ?? r.code;
  mark(msg);
  if (mapOpen) $("map-info").textContent = msg;
}
function travelReason(s, id2) {
  if (!core.canSave() || core.snapshot().actor.z !== 0) return "需在地面安全姿態";
  const dest = world.waypoints.find((w) => w.id === id2);
  if (!dest || !s.discoveredWaypointIds.includes(id2)) return "尚未發現";
  if (!dest.accessible) return "目的地不可達";
  if (!s.activatedWaypointIds.includes(id2)) return "尚未點亮";
  const source = core.currentWaypoint();
  if (!source || !s.activatedWaypointIds.includes(source.id)) return "須在已點亮驛站出發";
  if (source.id === id2) return "你目前所在驛站";
  return "";
}
function refreshMapList() {
  const s = core.groundSnapshot(), v = visibleMap(s), locEl = $("map-locations"), pinEl = $("map-pins"), stations = $("map-stations");
  locEl.replaceChildren();
  pinEl.replaceChildren();
  stations.replaceChildren();
  for (const l of v.locations) {
    const li = document.createElement("li");
    li.dataset.location = l.id;
    li.textContent = display(l.id, l.label);
    locEl.append(li);
  }
  for (const w of v.waypoints) {
    const b = document.createElement("button"), why = travelReason(s, w.id);
    b.dataset.waypoint = w.id;
    b.disabled = !!why || travelBusy;
    b.title = why || "兩端已亮、可安全傳送";
    b.setAttribute("aria-disabled", String(b.disabled));
    const a = document.createElement("strong");
    a.textContent = display(w.id, w.label) + (s.activatedWaypointIds.includes(w.id) ? " ◆ 燈亮著" : " ○ 燈還沒點");
    const sub = document.createElement("small");
    sub.textContent = why || "選擇傳送";
    b.append(a, sub);
    b.onclick = () => travel(w.id);
    stations.append(b);
  }
  if (v.waypoints.length < world.waypoints.length) {
    const el = document.createElement("p");
    el.textContent = "尚未發現：" + (world.waypoints.length - v.waypoints.length) + " 座驛站";
    stations.append(el);
  }
  for (const p of v.pins) {
    const li = document.createElement("li");
    li.dataset.pin = p.id;
    li.textContent = p.label;
    pinEl.append(li);
  }
  if (!v.pins.length) {
    const li = document.createElement("li");
    li.textContent = "尚無已揭露標記";
    pinEl.append(li);
  }
  $("map-info").textContent = "已走過 " + s.visitedTiles.length + " 格；只在兩端已點亮且站在出發驛站內傳送。";
}
function openMap() {
  if (!sceneReady || mapOpen || inventoryOpen || storyOpen || heroOpen) return;
  mapOpen = true;
  $("map-modal").hidden = false;
  pauseSync();
  gestures.clear();
  refreshMapList();
  resizeMap();
  mapCanvas.focus({ preventScroll: true });
}
function closeMap() {
  if (!mapOpen) return;
  mapOpen = false;
  $("map-modal").hidden = true;
  gestures.clear();
  cache?.clearPins();
  pauseSync();
  game?.canvas.focus({ preventScroll: true });
  syncChunks(true);
}
button("map-open").onclick = openMap;
button("map-close").onclick = closeMap;
button("map-plus").onclick = () => {
  mapCamera.zoomAt(1.3, mapCanvas.width / 2, mapCanvas.height / 2);
  drawMap();
};
button("map-minus").onclick = () => {
  mapCamera.zoomAt(1 / 1.3, mapCanvas.width / 2, mapCanvas.height / 2);
  drawMap();
};
button("map-self").onclick = () => {
  const p = core.position;
  mapCamera.centerAt(p.x, p.y);
  drawMap();
};
function interact() {
  if (!sceneReady || paused()) return;
  const from = core.position, r = core.interact();
  if (r.ok) {
    syncStory();
    updateStoryHud();
  }
  resolveAction("interact", r, from);
  showSnapshot(core.groundSnapshot());
}
button("interact").onclick = () => {
  interact();
  game?.canvas.focus({ preventScroll: true });
};
function travel(id2) {
  if (!mapOpen || travelBusy || !cache) return;
  const from = core.position, why = travelReason(core.groundSnapshot(), id2);
  if (why) {
    resolveAction("travel", { ok: false, code: "not-near" }, from);
    return;
  }
  const dest = world.waypoints.find((w) => w.id === id2);
  if (!dest) return;
  travelBusy = true;
  const required = desiredAt(dest.x, dest.y, false);
  let r;
  try {
    const pre = A4Core.fromSnapshot(core.saveSnapshot()).travel(id2);
    r = !pre.ok ? pre : cache.prepare(required) ? core.travel(id2) : { ok: false, code: "geometry-pending" };
  } catch {
    r = { ok: false, code: "not-accessible" };
  }
  travelBusy = false;
  if (r.ok) {
    history = recordTravel(history, id2);
    syncStory();
    updateStoryHud();
    showSnapshot(core.groundSnapshot(), true);
    lastDesired = "";
    syncChunks(true);
    cache.clearPins();
  } else if (r.code !== "geometry-pending") cache.clearPins();
  refreshMapList();
  drawMap();
  resolveAction("travel", r, from);
}
function updateHud(s) {
  const p = core.currentWaypoint(), loc = a4LocationAt(s.x, s.y, core.snapshot().actor.z, core.snapshot().actor.surfaceId);
  if (writer && revision > 0 && savedSignature && signature() !== savedSignature && /^(已儲存|已讀取)/.test(storageStatus)) {
    const previous = storageStatus;
    storageStatus = "尚有未儲存移動・上次 A4 版本 " + revision;
    if (status === previous) mark(storageStatus);
  }
  $("location").textContent = loc ? display(loc.id, loc.label) : "地面區域";
  $("nearby").textContent = p ? s.activatedWaypointIds.includes(p.id) ? "◆ " + display(p.id, p.label) + " 燈亮著・可開圖傳送" : "○ " + display(p.id, p.label) + "・走到錨點，按 E 點亮" : "沿地面道路探索";
}
function renderDepth(s) {
  const c = scene?.cameras.main, occluders = cache?.values().flatMap((v) => v.props.filter((p) => p.def.cover).map((p) => ({ id: p.def.id, x: p.def.x, y: p.def.y, depth: p.sprite.depth, alpha: p.sprite.alpha }))) ?? [];
  const pixelChecks = [];
  if (c && player && core.snapshot().actor.z === 0) {
    const a = core.snapshot().actor, px = a.x, py = a.y - a.z - 24, x = Math.round(px - c.scrollX), y = Math.round(py - c.scrollY);
    const cover = occluders.find((o) => Math.abs(px - o.x) < 28 && py > o.y - 92 && py < o.y - 3);
    const top = cover && cover.depth > player.depth, expected = top ? [235, 188, 80].map((v, i) => Math.round(v * (1 - cover.alpha) + [50, 210, 160][i] * cover.alpha)) : [235, 188, 80];
    if (!(px >= 23 * 32 && px <= 31 * 32 && py >= 41 * 32 - 96 && py <= 47 * 32) && x > 3 && x < c.width - 3 && y > 3 && y < c.height - 3) pixelChecks.push({ x, y, expected, description: top ? "高於玩家排序的屋簷混色" : "玩家在前景或無遮擋" });
  }
  return { playerDepth: player?.depth ?? 0, occluders, pixelChecks };
}
var cameraAnchor = null;
var a3Back = null;
var a3Front = null;
var a3Fx = null;
var a3Drops = null;
var lastAction = null;
var lowFx = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var eventHistory = [];
var seenTick = -1;
var seenEvents = /* @__PURE__ */ new Set();
var enemyGfx = /* @__PURE__ */ new Map();
var objectGfx = /* @__PURE__ */ new Map();
var objectDrawKey = /* @__PURE__ */ new Map();
var soundEnabled = true;
var audioCtx = null;
var audioPlayed = 0;
var audioStatus = "等待操作";
var audioActive = 0;
function unlockAudio() {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      const C = window.AudioContext ?? window.webkitAudioContext;
      if (!C) {
        audioStatus = "瀏覽器不支援";
        return;
      }
      audioCtx = new C();
    }
    if (audioCtx.state === "suspended") void audioCtx.resume().catch(() => {
      audioStatus = "需互動解鎖";
    });
    audioStatus = audioCtx.state;
  } catch {
    audioStatus = "音效不可用";
  }
}
function cue(type) {
  if (!soundEnabled || !audioCtx || audioCtx.state !== "running" || audioActive >= 4) return;
  const tones = { "enemy-windup": [430, 0.045, "triangle"], "player-active": [180, 0.05, "square"], hit: [100, 0.08, "triangle"], "guard-perfect": [590, 0.09, "triangle"], "guard-block": [260, 0.065, "triangle"], "guard-break": [90, 0.09, "square"], "object-damaged": [130, 0.05, "triangle"], "object-destroyed": [85, 0.085, "square"], "loot-picked": [620, 0.07, "triangle"], "projectile-fired": [240, 0.035, "triangle"], "dodge-evade": [480, 0.04, "triangle"] };
  const t = tones[type];
  if (!t) return;
  try {
    const c = audioCtx, osc = c.createOscillator(), gain = c.createGain(), now = c.currentTime;
    osc.type = t[2];
    osc.frequency.setValueAtTime(t[0], now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(35, t[0] * 0.7), now + t[1]);
    gain.gain.setValueAtTime(1e-4, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 6e-3);
    gain.gain.exponentialRampToValueAtTime(1e-4, now + t[1]);
    osc.connect(gain);
    gain.connect(c.destination);
    audioActive++;
    audioPlayed++;
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
      audioActive = Math.max(0, audioActive - 1);
    };
    osc.start(now);
    osc.stop(now + t[1] + 5e-3);
  } catch {
    audioStatus = "音效不可用";
  }
}
button("sound").onclick = () => {
  soundEnabled = !soundEnabled;
  button("sound").setAttribute("aria-pressed", String(soundEnabled));
  button("sound").textContent = "音效：" + (soundEnabled ? "開" : "關");
  if (soundEnabled) unlockAudio();
  else if (audioCtx?.state === "running") void audioCtx.suspend();
  game?.canvas.focus({ preventScroll: true });
};
var sparks = [];
function setGuard(held) {
  if (held && (!sceneReady || paused())) return;
  if (held) unlockAudio();
  const r = core.guard(held);
  button("guard").setAttribute("aria-pressed", String(held && r.ok));
  if (held) {
    lastAction = { kind: "guard", ok: r.ok, code: r.code };
    if (!r.ok) mark("未格擋・" + r.code);
  }
}
var guardBtn = button("guard");
guardBtn.addEventListener("pointerdown", (e) => {
  if (guardPointer !== null || paused()) return;
  e.preventDefault();
  guardPointer = e.pointerId;
  try {
    guardBtn.setPointerCapture(e.pointerId);
  } catch {
  }
  setGuard(true);
}, { passive: false });
var releaseGuard = (e) => {
  if (e.pointerId !== guardPointer) return;
  guardPointer = null;
  setGuard(false);
  game?.canvas.focus({ preventScroll: true });
};
guardBtn.addEventListener("pointerup", releaseGuard);
guardBtn.addEventListener("pointercancel", releaseGuard);
guardBtn.addEventListener("lostpointercapture", releaseGuard);
window.addEventListener("pointerup", releaseGuard);
window.addEventListener("pointercancel", releaseGuard);
function refreshInventory() {
  const s = core.snapshot().objects;
  button("inventory-open").textContent = "背包 " + s.inventory.length + "/" + INVENTORY_CAPACITY;
  $("inventory-count").textContent = s.inventory.length + "/" + INVENTORY_CAPACITY + " 格・持有物保留來源與所有權";
  const list2 = $("inventory-list");
  list2.replaceChildren();
  for (const it of s.inventory) {
    const def = ITEM_DEFS.find((d2) => d2.id === it.itemId);
    const li = document.createElement("li"), title = document.createElement("strong"), detail = document.createElement("small");
    title.textContent = def?.label ?? it.itemId;
    detail.textContent = (def?.use === "restorative-preview" ? "補給用途" : "裝備用途") + "・" + (def?.rarity ?? "") + "・VS價 " + (def?.price ?? 0) + "・來源 " + it.sourceId + (it.ownerRef ? "・有主 " + it.ownerRef : "");
    li.append(title, detail);
    list2.append(li);
  }
  if (!s.inventory.length) {
    const li = document.createElement("li");
    li.textContent = "尚無物品";
    list2.append(li);
  }
}
function openInventory() {
  if (paused() || !sceneReady) return;
  inventoryOpen = true;
  $("inventory-modal").hidden = false;
  pauseSync();
  refreshInventory();
  button("inventory-close").focus({ preventScroll: true });
}
function closeInventory() {
  if (!inventoryOpen) return;
  inventoryOpen = false;
  $("inventory-modal").hidden = true;
  pauseSync();
  game?.canvas.focus({ preventScroll: true });
}
button("inventory-open").onclick = openInventory;
button("inventory-close").onclick = closeInventory;
function recordEvents(s) {
  if (s.tick !== seenTick) {
    seenTick = s.tick;
    seenEvents.clear();
  }
  for (const e of s.events) {
    const k = JSON.stringify(e);
    if (seenEvents.has(k)) continue;
    seenEvents.add(k);
    eventHistory.push(e);
    if (eventHistory.length > 300) eventHistory.shift();
    feedback(e, s);
  }
}
function feedback(e, s) {
  const type = String(e.type);
  cue(type);
  let color = 16767390, point;
  if (type === "hit" || type === "counter-hit" || type === "guard-perfect" || type === "guard-block" || type === "guard-break" || type === "object-damaged" || type === "object-destroyed") {
    const id2 = String(e.targetId ?? "");
    const enemy = s.enemies.find((x) => x.id === id2);
    const ob = OBJECT_DEFS.find((x) => x.id === id2);
    point = type.startsWith("guard") ? s.actor : enemy ?? ob ?? s.actor;
    color = type.startsWith("guard") ? 10213864 : type.startsWith("object") ? 15381618 : 16767130;
  }
  const enemyProfile = bundle?.presentation?.enemyProfiles.find((v) => v.id === e.sourceId);
  if (point && !lowFx) {
    if (sparks.length >= 24) sparks.shift();
    sparks.push({ ...point, start: s.tick, color });
  }
  if (type === "hit") mark(e.source === "player" ? "打中了" : enemyProfile ? enemyProfile.displayName + "：" + enemyProfile.barks.hit + "｜受擊・體力下降" : "受擊・體力下降");
  else if (type === "enemy-windup" && enemyProfile) mark(enemyProfile.displayName + "：" + enemyProfile.barks.windup);
  else if (type === "defeated" && e.source === "enemy" && enemyProfile) mark(enemyProfile.displayName + "：" + enemyProfile.barks.lose);
  else if (type === "dodge-evade") mark("讓開了");
  else if (type === "jump-land") mark("安全落地");
  else if (type === "jump-fallback") mark("那裡站不住，退回來了");
  else if (type === "cross-height-rejected") mark("跨高度命中拒絕・未受傷");
  else if (type === "defeated" && e.source === "player") mark("倒下了。按 R，從最近的燈醒來");
  else if (type === "guard-perfect") mark("聽潮成功・可反擊");
  else if (type === "guard-block") mark("格擋減傷");
  else if (type === "guard-break") mark("耐力不足・格擋崩解");
  else if (type === "chain-start") mark("連招銜接");
  else if (type === "object-damaged") mark("物件受損");
  else if (type === "object-destroyed") mark("物件破壞・掉落生成一次");
  else if (type === "loot-picked") mark("已拾取樣板物品");
}
var actionMessage = { jump: "輕功起跳", attack: "出招", dodge: "閃避", recover: "回安全點", weapon: "切換遠近武器（樣板）", pickup: "拾取物品（樣板）", "bag-full": "背包已滿，掉落留在原地", "out-of-range": "靠近地面掉落再拾取", "unknown-drop": "附近沒有可拾取掉落", "no-loot": "附近沒有可拾取掉落", "wrong-height": "高低層不同，無法拾取", "blocked": "拾取路線有阻擋", queued: "動作開始（樣板）", "not-defeated": "倒下時才可回安全點", "no-link": "沒有合法跳點；沿方向靠近青色落點圈", "busy": "動作尚未落定", "invalid-landing": "落點無支撐，返回安全點", "cross-height": "高低層不同，不能命中" };
function action(k) {
  if (!sceneReady || paused()) return;
  unlockAudio();
  const { dx, dy } = vector();
  core.setMovement(dx, dy);
  if (k === "dodge") {
    const a = core.snapshot().actor, n = Math.hypot(dx, dy), fx = n > 1e-8 ? dx / n : a.faceX, fy = n > 1e-8 ? dy / n : a.faceY, max = PROFILE.dodge.ticks * PROFILE.dodge.speed * WALK_SPEED / 60;
    for (let d2 = 0; d2 <= max + 4; d2 += 4) if (!geometryHas(a.x + fx * Math.min(d2, max), a.y + fy * Math.min(d2, max))) {
      lastAction = { kind: k, ok: false, code: "geometry-pending" };
      mark("閃避路徑區塊未就緒，保留原位置");
      return;
    }
  }
  const r = k === "jump" ? core.jump() : k === "attack" ? core.attack() : k === "dodge" ? core.dodge() : k === "weapon" ? core.switchWeapon() : k === "pickup" ? core.pickup() : core.resetCheckpoint() ? { ok: true, code: "recover" } : { ok: false, code: "not-defeated" };
  lastAction = { kind: k, ok: r.ok, code: r.code };
  recordEvents(core.snapshot());
  mark(r.ok ? k === "pickup" ? "已拾取樣板物品" : actionMessage[k] ?? r.code : "未執行・" + (actionMessage[r.code] ?? r.code));
}
for (const k of ["jump", "attack", "dodge", "recover", "weapon", "pickup"]) {
  const btn = button(k);
  let tapAt = -1e9;
  btn.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" || e.pointerType === "pen") {
      e.preventDefault();
      tapAt = performance.now();
      action(k);
    }
  }, { passive: false });
  btn.onclick = (e) => {
    if (performance.now() - tapAt < 500 && e.detail > 0) return;
    action(k);
    game?.canvas.focus({ preventScroll: true });
  };
}
button("low-fx").setAttribute("aria-pressed", String(lowFx));
button("low-fx").onclick = () => {
  lowFx = !lowFx;
  button("low-fx").setAttribute("aria-pressed", String(lowFx));
  button("low-fx").textContent = lowFx ? "減少特效：開" : "減少特效";
  game?.canvas.focus({ preventScroll: true });
};
window.addEventListener("pointerup", (e) => {
  if (mapOpen) gestures.up(e.pointerId);
});
window.addEventListener("pointercancel", (e) => {
  if (mapOpen) gestures.up(e.pointerId);
});
function line(g, x, y, x2, y2) {
  g.beginPath().moveTo(x, y).lineTo(x2, y2).strokePath();
}
function drawObject(g, d2, r) {
  const x = d2.x, y = d2.y, w = d2.width, h = d2.height, c = r.state === "intact" ? 10188873 : r.state === "damaged" ? 8740926 : 6705983;
  g.clear().setDepth(depthRank(y + h / 2, 0));
  if (r.destroyed) {
    g.fillStyle(c, 0.9).fillRect(x - w / 2, y - 4, w * 0.4, 6).fillRect(x + 3, y + 2, w * 0.35, 5);
    g.lineStyle(2, 13679755, 0.8);
    line(g, x - 12, y + 5, x - 3, y - 3);
    return;
  }
  g.fillStyle(1585192, 0.5).fillCircle(x, y, Math.max(10, w / 2));
  g.lineStyle(2, 15780237, 1);
  if (d2.kind === "crate") {
    g.fillStyle(c, 1).fillRect(x - w / 2, y - h / 2, w, h).strokeRect(x - w / 2, y - h / 2, w, h);
    line(g, x - w / 2, y - h / 2, x + w / 2, y + h / 2);
    if (r.state === "intact") line(g, x + w / 2, y - h / 2, x - w / 2, y + h / 2);
    else {
      g.fillStyle(3421224, 1).fillRect(x + 2, y - 15, 11, 14);
      line(g, x, y - 12, x + 10, y - 3);
    }
  } else if (d2.kind === "jar") {
    g.fillStyle(c, 1).fillCircle(x, y, 14).fillRect(x - 7, y - 19, 14, 7).strokeCircle(x, y, 14);
    if (r.state === "damaged") {
      g.lineStyle(3, 2499358, 1);
      line(g, x - 5, y - 12, x + 1, y + 1);
      line(g, x + 1, y + 1, x - 3, y + 12);
    }
  } else if (d2.kind === "fence") {
    g.fillStyle(c, 1).fillRect(x - 4, y - h / 2, 8, r.state === "damaged" ? h * 0.62 : h);
    for (const off of [-7, 7]) {
      g.fillStyle(c, 1).fillRect(x + off - 2, y - h / 2, 4, r.state === "damaged" && off > 0 ? h * 0.45 : h);
    }
    line(g, x - 8, y - h / 2, x + 8, y - h / 2);
    line(g, x - 8, y + h / 2 - 5, x + 8, y + h / 2 - 5);
  } else {
    g.fillStyle(c, 1).fillRect(x - w / 2, y - h / 2, w, h).strokeRect(x - w / 2, y - h / 2, w, h);
    g.strokeRect(x - w / 2 + 5, y - h / 2 + 5, w - 10, h - 10);
    if (r.state === "damaged") {
      g.fillStyle(2698019, 1).fillRect(x + 1, y - 10, 10, 20);
      line(g, x - 4, y - h / 2, x + 10, y + 8);
    }
  }
  if (d2.ownerRef) {
    g.fillStyle(15980146, 1).fillCircle(x, y - h / 2 - 10, 4);
  }
  g.fillStyle(1780514, 1).fillRect(x - 13, y - h / 2 - 17, 26, 4);
  g.fillStyle(14139770, 1).fillRect(x - 13, y - h / 2 - 17, 26 * r.hp / d2.maxHp, 4);
}
function cone2(g, x, y, faceX, faceY, range, halfCos, fill, outline, alpha) {
  const angle = Math.atan2(faceY, faceX), half = Math.acos(halfCos);
  g.fillStyle(fill, alpha).lineStyle(3, outline, 1).beginPath().moveTo(x, y).arc(x, y, range, angle - half, angle + half, false).closePath().fillPath().strokePath();
}
function drawA3() {
  if (!a3Back || !a3Front || !a3Fx || !a3Drops) return;
  const s = core.snapshot(), a = s.actor;
  const b = a3Back.clear(), f = a3Front.clear(), g = a3Fx.clear(), drops = a3Drops.clear();
  drawWaterOverlay(b, g, s.water);
  const x = 23 * 32, y = 41 * 32, w = 8 * 32, h = 6 * 32, z = 96;
  b.fillStyle(2438701, 0.35).fillRect(x, y, w, h);
  f.fillStyle(7822398, 0.72).fillRect(x, y + h - z, w, z);
  f.fillStyle(9209696, 0.65).fillRect(x, y - z, w, h).lineStyle(3, 15389596, 1).strokeRect(x, y - z, w, h);
  b.fillStyle(1451552, 0.7).fillCircle(a.x, a.y, 10);
  if (a.z > 0) g.lineStyle(2, 7070414, 0.8).strokeCircle(a.x, a.y, 10);
  for (const l of a4World.links) {
    g.lineStyle(2, 7198663, 0.9).strokeCircle(l.from.x, l.from.y - (l.fromSurfaceId === "SURF.VS.RAISED.01" ? 96 : 0), 11);
    if (l.fromSurfaceId === a.surfaceId && Math.hypot(a.x - l.from.x, a.y - l.from.y) < 80) g.lineStyle(3, 14282667, 1).strokeCircle(l.to.x, l.to.y - (l.toSurfaceId === "SURF.VS.RAISED.01" ? 96 : 0), 13);
  }
  for (const row of s.objects.objects) {
    const d2 = OBJECT_DEFS.find((x2) => x2.id === row.id), gg = objectGfx.get(row.id);
    if (d2 && gg) {
      const key = row.frame + ":" + row.hp;
      if (objectDrawKey.get(row.id) !== key) {
        drawObject(gg, d2, row);
        objectDrawKey.set(row.id, key);
      }
    }
  }
  for (const drop of s.objects.drops) {
    if (drop.claimed) continue;
    const yy = drop.y - drop.z;
    drops.fillStyle(1320221, 0.7).fillCircle(drop.x, drop.y, 8);
    const item3 = ITEM_DEFS.find((i) => i.id === drop.itemId);
    drops.fillStyle(item3?.use === "equipment-preview" ? 10338536 : 15322736, 1).lineStyle(2, 15655340, 1).beginPath().moveTo(drop.x, yy - 17).lineTo(drop.x + 8, yy - 9).lineTo(drop.x, yy - 1).lineTo(drop.x - 8, yy - 9).closePath().fillPath().strokePath();
    if (drop.ownerRef) g.lineStyle(2, 15980146, 1).strokeCircle(drop.x, yy - 9, 13);
  }
  for (const e of s.enemies) {
    const eg = enemyGfx.get(e.id);
    if (!eg) continue;
    eg.clear().setDepth(depthRank(e.y, 0) + 0.02);
    if (e.hp <= 0) continue;
    b.fillStyle(1386525, 0.7).fillCircle(e.x, e.y, 11);
    const yy = e.y - e.z - 18, base = e.kind === "guard" ? 7558805 : e.kind === "ranged" ? 4684703 : 9845558, color = e.mode === "windup" ? 15048800 : e.mode === "active" ? 15759449 : base;
    eg.fillStyle(color, 1).lineStyle(2, 16767137, 1);
    if (e.kind === "guard") {
      eg.fillRect(e.x - 15, yy - 15, 30, 30).strokeRect(e.x - 15, yy - 15, 30, 30);
      eg.lineStyle(3, 14343402, 1);
      line(eg, e.x - 8, yy, e.x + 8, yy);
    } else if (e.kind === "ranged") {
      eg.beginPath().moveTo(e.x, yy - 17).lineTo(e.x + 16, yy + 12).lineTo(e.x - 16, yy + 12).closePath().fillPath().strokePath();
    } else eg.fillCircle(e.x, yy, 15).strokeCircle(e.x, yy, 15);
    eg.fillStyle(2170654, 1).fillRect(e.x - 16, e.y - e.z - 40, 32, 5);
    eg.fillStyle(16163959, 1).fillRect(e.x - 16, e.y - e.z - 40, 32 * e.hp / e.maxHp, 5);
    if (e.telegraph) {
      const t = e.telegraph;
      if (t.kind === "ranged") {
        g.lineStyle(4, 16758129, 1);
        line(g, t.origin.x, t.origin.y, t.origin.x + t.faceX * t.range, t.origin.y + t.faceY * t.range);
      } else cone2(g, t.origin.x, t.origin.y, t.faceX, t.faceY, t.range, t.halfAngleCos, 15748151, 16758129, lowFx ? 0.12 : 0.25);
    }
    if (e.mode === "guard") {
      const ang = Math.atan2(e.faceY, e.faceX);
      eg.lineStyle(3, 16180397, 1).beginPath().arc(e.x, yy, 20, ang - Math.acos(0.45), ang + Math.acos(0.45), false).strokePath();
    }
  }
  for (const pr of s.projectiles) {
    const yy = pr.y - pr.z;
    g.fillStyle(pr.owner === "player" ? 14478005 : 16758129, 1).fillCircle(pr.x, yy, Math.max(3, pr.radius));
    g.lineStyle(2, pr.owner === "player" ? 15332299 : 13981507, 1);
    line(g, pr.x, yy, pr.x - pr.vx * 3, yy - pr.vy * 3);
  }
  if (a.mode === "attack.active") {
    const p = playerAttackProfile(a);
    if (a.weapon === "melee") cone2(g, a.x, a.y - a.z, a.faceX, a.faceY, p.range, p.halfAngleCos, 16313009, 16313009, lowFx ? 0.08 : 0.2);
  }
  if (a.mode === "attack.windup" && a.weapon === "ranged") {
    const p = playerAttackProfile(a), len = Math.min(120, p.range);
    g.lineStyle(2, 14478005, 0.9);
    line(g, a.x, a.y - a.z, a.x + a.faceX * len, a.y - a.z + a.faceY * len);
    g.strokeCircle(a.x + a.faceX * len, a.y - a.z + a.faceY * len, 5);
  }
  if (a.mode === "guard") {
    const ang = Math.atan2(a.faceY, a.faceX), half = Math.acos(PROFILE.guard.faceCos);
    g.lineStyle(3, 12048639, 1).beginPath().arc(a.x, a.y - a.z - 18, 23, ang - half, ang + half, false).strokePath();
  }
  if (a.mode === "dodge") g.lineStyle(2, 10282728, 1).strokeCircle(a.x, a.y - a.z, 17);
  if (a.mode === "stagger") g.lineStyle(2, 16742229, 1).strokeCircle(a.x, a.y - a.z, 19);
  while (sparks.length && s.tick - sparks[0].start > 12) sparks.shift();
  if (!lowFx) for (const q of sparks) {
    const age = s.tick - q.start, rr = 7 + age * 1.4;
    g.lineStyle(2, q.color, Math.max(0.1, 1 - age / 13));
    for (let i = 0; i < 5; i++) {
      const t = i * Math.PI * 2 / 5;
      line(g, q.x + Math.cos(t) * rr, q.y - q.z - 16 + Math.sin(t) * rr, q.x + Math.cos(t) * (rr + 7), q.y - q.z - 16 + Math.sin(t) * (rr + 7));
    }
  }
}
function updateCombat() {
  const s = core.snapshot(), a = s.actor, e = [...s.enemies].filter((v) => v.hp > 0).sort((m, n) => Math.hypot(m.x - a.x, m.y - a.y) - Math.hypot(n.x - a.x, n.y - a.y))[0];
  const mode = { free: "可動作", "attack.windup": "起手", "attack.active": "判定中", "attack.recovery": "收招", dodge: "閃避", stagger: "受擊", airborne: "升空", defeated: "倒下", idle: "待機", chase: "接近", windup: "預警", active: "判定中", recovery: "收招", guard: "格擋" };
  const names = { melee: display("ENM.VS.MELEE.01", "近戰型"), guard: display("ENM.VS.GUARD.01", "守衛型"), ranged: display("ENM.VS.RANGED.01", "遠程型") };
  const text = (a.z > 0 ? "高度 " + Math.round(a.z) : "地面") + "・" + (mode[a.mode] ?? a.mode) + "｜體力 " + a.hp + "/" + a.maxHp + "｜耐力 " + Math.floor(a.stamina) + "｜" + (a.weapon === "melee" ? "近戰" : "遠程") + (a.attackStage ? "・第" + a.attackStage + "拍" : "") + (e && Math.hypot(e.x - a.x, e.y - a.y) < 300 ? "；" + names[e.kind] + " " + (mode[e.mode] ?? e.mode) : "");
  if ($("combat-hud").textContent !== text) $("combat-hud").textContent = text;
  const wb = button("weapon");
  if (wb.dataset.weapon !== a.weapon) {
    wb.dataset.weapon = a.weapon;
    wb.innerHTML = (a.weapon === "melee" ? "近戰" : "遠程") + "<br>L";
  }
  button("recover").hidden = a.mode !== "defeated";
  button("guard").setAttribute("aria-pressed", String(a.guardHeld));
  const bag = "背包 " + s.objects.inventory.length + "/" + INVENTORY_CAPACITY;
  if (button("inventory-open").textContent !== bag) button("inventory-open").textContent = bag;
  reflectSave();
}
function initGame() {
  const config = {
    type: Phaser.AUTO,
    parent: "stage",
    width: Math.max(1, stage2.clientWidth),
    height: Math.max(1, stage2.clientHeight),
    backgroundColor: "#2c3f31",
    pixelArt: true,
    roundPixels: true,
    render: { antialias: false, pixelArt: true, preserveDrawingBuffer: true },
    scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
    audio: { noAudio: true },
    scene: {
      preload() {
        this.load.image("terrain", "assets/terrain.png");
        this.load.atlas("atlas", "assets/atlas.png", "assets/atlas.json");
      },
      create() {
        scene = this;
        game = this.game;
        this.game.canvas.tabIndex = 0;
        this.game.canvas.setAttribute("aria-label", "A4 輕功與戰鬥世界鍵鼠控制區");
        this.game.canvas.addEventListener("pointerdown", () => this.game.canvas.focus({ preventScroll: true }), { passive: true });
        const s = core.groundSnapshot();
        player = this.add.image(s.x, s.y, "atlas", "player").setOrigin(0.5, 1).setDepth(depthRank(s.y, 0) + 0.01);
        cameraAnchor = this.add.image(s.x, s.y, "atlas", "player").setAlpha(0);
        this.cameras.main.setBounds(0, 0, world.width, world.height).centerOn(s.x, s.y).startFollow(cameraAnchor, true, 0.18, 0.18);
        a3Back = this.add.graphics().setDepth(-900);
        a3Drops = this.add.graphics().setDepth(8500);
        a3Front = this.add.graphics().setDepth(1e4);
        a3Fx = this.add.graphics().setDepth(3e4);
        for (const e of a4World.enemies) enemyGfx.set(e.id, this.add.graphics());
        for (const d2 of OBJECT_DEFS) objectGfx.set(d2.id, this.add.graphics());
        drawA3();
        cache = new ChunkCoordinator(new Set(world.chunks.map((c) => c.id)), loadChunk, destroyChunk);
        syncChunks(true);
        showSnapshot(s);
        updateHud(s);
        updateCombat();
        updateStoryHud();
        sceneReady = true;
        button("story-open").disabled = heroOpen;
        pauseSync();
        this.game.canvas.focus({ preventScroll: true });
      },
      update(_time, delta) {
        syncChunks();
        const { dx, dy } = vector();
        lastDX = dx;
        lastDY = dy;
        clock.advance(delta, () => {
          const p = core.position, nextX = p.x + dx * WALK_SPEED / 60, nextY = p.y + dy * WALK_SPEED / 60;
          if ((dx || dy) && (!geometryHas(p.x, p.y) || !geometryHas(nextX, p.y) || !geometryHas(p.x, nextY) || !geometryHas(nextX, nextY))) {
            core.setMovement(0, 0);
            mark("區塊幾何未就緒，停在安全地面");
          } else core.setMovement(dx, dy);
          core.step();
          recordEvents(core.snapshot());
          syncStoryOnOwned();
        });
        const s = core.groundSnapshot();
        showSnapshot(s);
        updateHud(s);
        updateCombat();
      }
    }
  };
  game = new Phaser.Game(config);
}
var onFrame = (n) => {
  samples.frame(n, sceneReady && !hidden);
  requestAnimationFrame(onFrame);
};
requestAnimationFrame(onFrame);
root.a4Probe = Object.freeze({
  summary: () => {
    const s = core.groundSnapshot(), v = visibleMap(s), c = scene?.cameras.main, loc = a4LocationAt(s.x, s.y, core.snapshot().actor.z, core.snapshot().actor.surfaceId), m = cache?.summary();
    return {
      version: Phaser.VERSION,
      ready: sceneReady && loaded,
      renderer: game?.renderer.gl ? "WebGL" : game?.renderer.type === Phaser.CANVAS ? "Canvas" : "unknown",
      state: s,
      a4: core.snapshot(),
      a3: core.snapshot(),
      story: story?.snapshot(),
      storyView: story?.view(),
      storyOpen,
      heroOpen,
      contentSHA: bundle ? APPROVED_CONTENT_SHA : null,
      worldHistory: structuredClone(history),
      lastAction,
      eventHistory: [...eventHistory],
      lowFx,
      audio: { enabled: soundEnabled, status: audioCtx?.state ?? audioStatus, played: audioPlayed, active: audioActive },
      inventoryOpen,
      location: loc ? { id: loc.id, label: display(loc.id, loc.label) } : null,
      chunks: { ...m ?? { active: [], pending: [], failed: [], created: 0, destroyed: 0, peak: 0, duplicates: 0, allCount: world.chunks.length }, objects: scene?.children.list.length ?? 0 },
      camera: c ? { scrollX: c.scrollX, scrollY: c.scrollY, width: c.width, height: c.height, playerDepth: player?.depth } : null,
      map: { open: mapOpen, ...mapCamera.summary(), visibleLocationIds: v.locations.map((l) => l.id), visibleWaypointIds: v.waypoints.map((w) => w.id), visiblePins: v.pins.map((p) => p.id), gestureCount: gestures.count() },
      storage: { loaded, revision, writer, status: storageStatus, slot: A4_SLOT },
      input: { keyCount: keys2.size, joystickPointer: joyId, dx: lastDX, dy: lastDY },
      lastResult,
      depth: renderDepth(s),
      metrics: samples.summary(),
      clockDroppedMs: clock.droppedMs,
      paused: paused(),
      status
    };
  },
  resetMetrics: () => samples.reset()
});
void startA4();
function display(id2, fallback = id2) {
  if (!bundle) return fallback;
  for (const table of [bundle.heroes, bundle.locations, bundle.waypoints, bundle.npcs, bundle.enemies, bundle.encounters, bundle.objects, bundle.items, bundle.evidence, bundle.registers, bundle.actions, bundle.reputations, bundle.favors, bundle.titles, bundle.water, bundle.quests]) {
    const row = table.find((v) => v.id === id2);
    if (row) return ("name" in row && typeof row.name === "string" ? row.name : row.label) || fallback;
  }
  return fallback;
}
function currentStoryContext() {
  return storyContext(core.snapshot(), history, core.canSave(), rinseComplete);
}
function syncStory() {
  if (!story) return true;
  const r = story.syncWorld(currentStoryContext());
  if (!r.ok) {
    mark("內容與世界事件不一致・" + r.code);
    return false;
  }
  return true;
}
function syncStoryOnOwned() {
  if (!story) return;
  const key = JSON.stringify(core.snapshot().objects.ownedEvents);
  if (key !== seenOwnedKey) {
    seenOwnedKey = key;
    syncStory();
    updateStoryHud();
  }
}
function tileInShoal(x, y) {
  return x >= SHOAL_BOUNDS.x && x < SHOAL_BOUNDS.x + SHOAL_BOUNDS.width && y >= SHOAL_BOUNDS.y && y < SHOAL_BOUNDS.y + SHOAL_BOUNDS.height;
}
function drawWaterOverlay(back, front, water) {
  const { x, y, width, height } = SHOAL_BOUNDS;
  back.fillStyle(water === "WATER.RISE" ? 4027022 : 13286272, water === "WATER.RISE" ? 0.94 : 0.6).fillRect(x, y, width, height);
  if (water === "WATER.RISE") {
    front.lineStyle(2, 8769512, 0.85).strokeRect(x, y, width, height);
    for (let t = 12; t < height; t += 18) line(front, x + 6, y + t, x + width - 6, y + t);
  } else back.lineStyle(2, 15194778, 0.85).strokeRect(x, y, width, height);
  const tea2 = TEA_BOUNDS;
  back.lineStyle(2, 15190657, 0.8).strokeRect(tea2.x, tea2.y, tea2.width, tea2.height);
}
function availableIds() {
  return story?.availableNodes(currentStoryContext()).map((n) => n.id) ?? [];
}
function storyPins(seen) {
  if (!bundle || !story) return [];
  const ids = /* @__PURE__ */ new Set([...availableIds(), ...story.view().current ? [story.view().current.nodeId] : []]);
  return [...bundle.nodes, ...bundle.passby].filter((n) => ids.has(n.id)).map((n) => {
    const active = story.view().current, waiting = active?.nodeId === n.id ? active.waiting : null;
    const target = waiting?.kind === "arrive" ? waiting.ref : waiting?.kind === "activate" ? waiting.ref : null;
    const w = target ? world.waypoints.find((w2) => w2.id === target) : null;
    const locId = w?.locationId ?? target ?? (active?.nodeId === n.id ? n.locationId : n.entryLocationIds?.[0] ?? n.locationId);
    const l = a4World.locations.find((v) => v.id === locId);
    return l && seen.includes(l.id) ? { id: n.id, locationId: l.id, label: n.title, x: w?.x ?? l.marker.x, y: w?.y ?? l.marker.y } : null;
  }).filter((v) => v !== null);
}
function mkButton(text, fn, id2) {
  const b = document.createElement("button");
  b.textContent = text;
  b.onclick = fn;
  if (id2) b.dataset.id = id2;
  return b;
}
function setStoryMessage(s) {
  $("story-message").textContent = s;
}
function storyResult(r) {
  setStoryMessage(r.ok ? "" : r.code ?? "未完成・保留原進度");
  return r.ok;
}
function heroSelection() {
  if (!story || !bundle) return;
  $("hero-note").textContent = "卡171／174 內容定案，原件指紋已核對；以下為核心期技術灰盒。選擇角色，不更改戰鬥樣板數值。";
  const list2 = $("hero-list");
  list2.replaceChildren();
  $("hero-form").replaceChildren();
  $("hero-form").hidden = true;
  for (const h of bundle.heroes) {
    const b = mkButton(h.custom ? "自訂主角" : h.name, () => h.custom ? customHero(h.id) : selectHero(h.id), h.id);
    b.dataset.hero = h.id;
    const profile = bundle.presentation?.heroProfiles.find((v) => v.id === h.id);
    if (profile) {
      const desc = document.createElement("small");
      desc.textContent = profile.intro + "｜" + profile.motto;
      b.append(desc);
    }
    list2.append(b);
  }
}
function customHero(id2) {
  if (!bundle || !story) return;
  const h = bundle.heroes.find((x) => x.id === id2);
  if (!h?.custom) return;
  const wrap = $("hero-form");
  wrap.hidden = false;
  wrap.replaceChildren();
  const nl = document.createElement("label"), name = document.createElement("input");
  nl.textContent = "請寫下你的名字";
  name.id = "hero-name";
  name.maxLength = 24;
  name.autocomplete = "off";
  nl.append(name);
  wrap.append(nl);
  const bl = document.createElement("label"), origin = document.createElement("select");
  bl.textContent = "誰把你養大（只供候選反應，能力另裁）";
  origin.id = "hero-origin";
  const blank2 = document.createElement("option");
  blank2.value = "";
  blank2.textContent = "選擇候選背景";
  origin.append(blank2);
  for (const v of h.backgrounds ?? []) {
    const opt = document.createElement("option");
    opt.value = v;
    const profile = bundle.presentation?.originProfiles.find((x) => x.id === v);
    opt.textContent = profile ? profile.name + "・" + profile.note : v;
    origin.append(opt);
  }
  bl.append(origin);
  wrap.append(bl);
  const ageLabel = document.createElement("label"), age = document.createElement("input");
  ageLabel.textContent = "角色年齡（十八歲以上）";
  age.type = "number";
  age.id = "hero-age";
  age.min = "18";
  age.step = "1";
  ageLabel.append(age);
  wrap.append(ageLabel);
  wrap.append(mkButton("登名", () => selectHero(id2, { playerName: name.value, background: origin.value, age: Number(age.value) }), "hero-confirm"));
  name.focus();
}
function selectHero(id2, options) {
  if (!story || !bundle || !heroOpen) return;
  const result2 = story.selectHero(id2, options);
  if (!result2.ok) {
    $("hero-message").textContent = result2.code ?? "角色資料未通過";
    return;
  }
  heroOpen = false;
  $("hero-modal").hidden = true;
  button("story-open").disabled = false;
  syncStory();
  updateStoryHud();
  pauseSync();
  game?.canvas.focus({ preventScroll: true });
  if (writer && store && core.canSave()) void save();
  openStory();
}
function openStory() {
  if (!story || heroOpen || mapOpen || inventoryOpen || !sceneReady) return;
  syncStory();
  storyOpen = true;
  storyOverview = !story.view().current;
  $("story-modal").hidden = false;
  pauseSync();
  refreshStory();
  button("story-close").focus({ preventScroll: true });
}
function closeStory() {
  if (!storyOpen) return;
  cancelRinse();
  storyOpen = false;
  $("story-modal").hidden = true;
  pauseSync();
  game?.canvas.focus({ preventScroll: true });
}
button("story-open").onclick = openStory;
button("story-close").onclick = closeStory;
button("story-wait-close").onclick = closeStory;
button("story-resume").onclick = () => {
  storyOverview = false;
  refreshStory();
};
button("story-overview-button").onclick = () => {
  storyOverview = true;
  refreshStory();
};
function beginStory(id2) {
  if (!story || saveBusy) return;
  syncStory();
  if (storyResult(story.begin(id2, currentStoryContext()))) {
    rinseComplete = false;
    storyOverview = false;
    refreshStory();
  }
}
function finishStoryMutation() {
  if (!story) return;
  rinseComplete = false;
  refreshStory();
  updateStoryHud();
  reflectSave();
  if (story.canSave() && core.canSave() && writer && store && !saveBusy) void save();
}
function nextStory() {
  if (!story) return;
  const before = story.snapshot(), r = story.next(currentStoryContext());
  if (!r.ok && r.code === "world-action-required" && "worldAction" in r) {
    const req2 = r.worldAction;
    if (req2?.kind !== "setWater" || req2.ref !== "WATER.RISE") {
      setStoryMessage("未支援的地圖事件；原進度保留。");
      return;
    }
    const preview = core.waterPreview(req2.ref);
    if (!preview.ok) {
      setStoryMessage("水位切換未完成・" + preview.code);
      return;
    }
    if (preview.relocated && (!cache || !cache.prepare(desiredAt(preview.to.x, preview.to.y, false)))) {
      setStoryMessage("安全落點區塊尚未準備，請重試。");
      return;
    }
    const original = core.saveSnapshot(), waterResult = core.setWater(req2.ref, true);
    if (!waterResult.ok) {
      setStoryMessage("水位切換未完成・" + waterResult.code);
      cache?.clearPins();
      return;
    }
    let completed = false;
    try {
      const retry = story.next(currentStoryContext());
      completed = retry.ok;
      if (!completed) setStoryMessage(retry.code ?? "故事切換未完成");
    } catch (e) {
      setStoryMessage(String(e));
    }
    if (!completed) {
      core = A4Core.fromSnapshot(original, { landingGuard });
      story = StoryEngine.fromSnapshot(bundle, before);
      cache?.clearPins();
      return;
    }
    cache?.clearPins();
    showSnapshot(core.groundSnapshot(), true);
    setStoryMessage(waterResult.relocated ? "漲水・已移到蘆渡安全地面" : "漲水・白鷺灘封閉，老纖道仍可走");
    finishStoryMutation();
    return;
  }
  if (storyResult(r)) finishStoryMutation();
  else refreshStory(false);
}
function choiceStory(id2) {
  if (!story) return;
  if (storyResult(story.choice(id2, currentStoryContext()))) finishStoryMutation();
}
button("story-next").onclick = nextStory;
function makeRegisterForm(ref) {
  if (!story || !bundle) return;
  const def = bundle.registers.find((v) => v.id === ref);
  if (!def) return;
  const form = $("story-form");
  form.hidden = false;
  const fields = {};
  const zh = { surname: "姓", familyName: "姓", givenName: "名", name: "名", occupation: "做什麼的", role: "做什麼的", job: "做什麼的" };
  for (const key of Object.keys(def.answers)) {
    const lab = document.createElement("label");
    lab.textContent = zh[key] ?? key;
    let input;
    if (def.answerOptions?.[key]) {
      const sel = document.createElement("select");
      const blank2 = document.createElement("option");
      blank2.value = "";
      blank2.textContent = "請選擇";
      sel.append(blank2);
      for (const v of def.answerOptions[key]) {
        const opt = document.createElement("option");
        opt.value = v;
        opt.textContent = v;
        sel.append(opt);
      }
      input = sel;
    } else {
      const box = document.createElement("input");
      box.maxLength = 80;
      box.autocomplete = "off";
      input = box;
    }
    input.dataset.answerKey = key;
    fields[key] = input;
    lab.append(input);
    form.append(lab);
  }
  form.append(mkButton("寫進名冊", () => {
    const answers = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.value]));
    const r = story.submitRegister(answers, currentStoryContext());
    if (storyResult(r)) nextStory();
    else setStoryMessage(r.code === "wrong-answer" ? def.wrongText : r.code ?? def.wrongText);
  }, "register-answer"));
}
var rinseHandle = null;
var rinsePointer = null;
function cancelRinse() {
  if (rinseHandle !== null) {
    clearTimeout(rinseHandle);
    rinseHandle = null;
  }
  rinsePointer = null;
  button("rinse").textContent = "按住沖洗（遊戲操作）";
}
var rinseButton = button("rinse");
function beginRinse(pointer) {
  if (!storyOpen || rinseHandle !== null || rinseComplete) return;
  rinsePointer = pointer;
  rinseButton.textContent = "持續按住…";
  rinseHandle = setTimeout(() => {
    rinseHandle = null;
    rinsePointer = null;
    if (!document.hidden && storyOpen) {
      rinseComplete = true;
      rinseButton.textContent = "完成操作";
      nextStory();
    }
  }, 1e3);
}
rinseButton.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  try {
    rinseButton.setPointerCapture(e.pointerId);
  } catch {
  }
  beginRinse(e.pointerId);
});
for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) rinseButton.addEventListener(ev, (e) => {
  if (e.pointerId === rinsePointer) cancelRinse();
});
rinseButton.addEventListener("keydown", (e) => {
  if ([" ", "Enter"].includes(e.key)) {
    e.preventDefault();
    if (!e.repeat) beginRinse(-1);
  }
});
rinseButton.addEventListener("keyup", (e) => {
  if ([" ", "Enter"].includes(e.key) && rinsePointer === -1) cancelRinse();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) cancelRinse();
});
window.addEventListener("blur", cancelRinse);
function refreshStory(clear = true) {
  if (!story || !bundle) return;
  const v = story.view(), active = v.current, context2 = currentStoryContext();
  if (clear) setStoryMessage("");
  if (!active) storyOverview = true;
  $("story-title").textContent = storyOverview ? "任務・名冊・兩本帳" : active.title;
  $("story-note").textContent = (v.playerName || "未登名") + "｜" + display(v.water, v.water) + "｜卡171／174 內容定案・技術灰盒";
  $("story-overview").hidden = !storyOverview;
  $("story-dialogue").hidden = storyOverview;
  button("story-overview-button").hidden = storyOverview;
  button("story-resume").hidden = !(storyOverview && !!active);
  button("story-next").hidden = true;
  button("story-wait-close").hidden = true;
  button("rinse").hidden = true;
  $("story-form").hidden = true;
  $("story-form").replaceChildren();
  $("story-choices").replaceChildren();
  $("story-wait-label").textContent = "";
  $("story-prompt").hidden = true;
  $("story-prompt").textContent = "";
  if (storyOverview) {
    const list2 = $("story-nodes");
    list2.replaceChildren();
    if (active) {
      const b = mkButton("繼續：" + active.title, () => {
        storyOverview = false;
        refreshStory();
      }, active.nodeId);
      b.dataset.resume = "true";
      list2.append(b);
    } else for (const id2 of availableIds()) {
      const n = [...bundle.nodes, ...bundle.passby].find((x) => x.id === id2);
      if (!n) continue;
      const b = mkButton(n.title, () => beginStory(id2), id2);
      b.dataset.node = id2;
      const loc = document.createElement("small");
      loc.textContent = (n.entryLocationIds?.length ? "先到 " + n.entryLocationIds.map((v2) => display(v2)).join("／") + " → " : "") + display(n.locationId) + (n.objective ? "｜" + n.objective : "");
      b.append(loc);
      const editable = n;
      b.disabled = !context2.safe || !(editable.entryLocationIds ?? [n.locationId]).includes(context2.locationId ?? "");
      b.title = b.disabled ? "請到可開始的地點並待安全" : "可開始";
      list2.append(b);
    }
    if (!list2.children.length) {
      const p = document.createElement("p");
      p.textContent = "尚無可開始的任務，或所有本輪節點已讀完。";
      list2.append(p);
    }
    $("story-rep").textContent = "名號：" + (v.title?.name ?? "尚未傳開") + "\n俠名與官聲皆依事件方向記帳，不設正式數值。";
    const dir = { up: "上", down: "下", none: "不動" };
    const lines = ["名冊", ...v.registry.length ? v.registry.map((id2) => bundle.registers.find((r) => r.id === id2)?.entry ?? display(id2)) : ["尚未記名"], "", "俠名／官聲", ...v.ledger.length ? v.ledger.map((e) => display(e.actionId) + "｜" + Object.entries(e.directions).map(([k, d2]) => display(k) + "：" + (dir[d2] ?? d2)).join("；")) : ["尚無記帳"], "", ...story.snapshot().reputationEvents.filter((e) => !v.ledger.some((l) => l.id === e.sourceId || l.sourceId === e.sourceId)).map((e) => display(e.accountId) + "：" + (dir[e.direction] ?? e.direction) + "｜" + display(e.sourceId)), "", "證據", ...v.evidence.map((id2) => {
      const profile = bundle.presentation?.evidenceProfiles.find((e) => e.id === id2);
      return display(id2) + (profile ? "： " + profile.desc : "");
    }), "", "任務物品", ...v.storyItems.filter((v2) => v2.held && !(v2.id === "ITEM.VS.RELIC.01" && story.snapshot().flags.relic === "returned")).map((i) => i.id === "ITEM.VS.RELIC.01" && !v.registry.includes("NAME.VS.001") ? "無名短刀" : display(i.id)), "", "人情簿", ...v.favors.map((f) => (f.direction === "earned" ? "所得：" : "所欠：") + display(f.id)), "", "完成任務", ...v.questsDone.map((id2) => display(id2))];
    $("story-ledger").textContent = lines.join("\n");
    const nearby = $("story-nearby");
    nearby.replaceChildren();
    for (const npc of bundle.presentation?.npcProfiles.filter((n) => n.locationId === context2.locationId) ?? []) {
      const p = document.createElement("p"), water = bundle.presentation?.waterBarks.find((w) => w.npcId === npc.id);
      p.textContent = npc.displayName + "｜" + npc.role + (water ? "： " + water[v.water] : "");
      nearby.append(p);
    }
    if (context2.locationId === "LOC.VS.TEA") {
      const hint = document.createElement("p");
      hint.textContent = "茶棚回氣血及加蛋的麵的回復量未裁；本輪不改HP或編造正式數值。";
      nearby.append(hint);
      if (core.snapshot().objects.ownedEvents.some((e) => e.objectId === "OBJ.VS.TEA.001")) {
        const damaged = story.snapshot().compensatedObjects.includes("OBJ.VS.TEA.001");
        const object = bundle.presentation?.objectBarks.find((x) => x.objectId === "OBJ.VS.TEA.001");
        const entries = object?.barks.filter((b) => b.when === (damaged ? "賠了以後" : "打破時") || !damaged && b.when === "不賠，再經過時") ?? [];
        for (const item3 of entries) for (const beat of item3.beats) {
          const x = document.createElement("p");
          x.textContent = (beat.speaker === "HERO" ? v.playerName : display(beat.speaker ?? "", beat.speaker ?? "")) + "：" + beat.text;
          nearby.append(x);
        }
      }
    }
    const jar = core.snapshot().objects.ownedEvents.some((e) => e.objectId === "OBJ.VS.TEA.001");
    button("story-compensate").hidden = !jar || story.snapshot().compensatedObjects.includes("OBJ.VS.TEA.001") || context2.locationId !== "LOC.VS.TEA" || !context2.safe;
    return;
  }
  if (!active) return;
  const line2 = active.line;
  if (active.prompt) {
    $("story-prompt").hidden = false;
    $("story-prompt").textContent = active.prompt;
  }
  $("story-speaker").textContent = line2?.speaker === "HERO" ? v.playerName ?? "主角" : line2?.speaker ? display(line2.speaker, line2.speaker) : "";
  $("story-line").textContent = line2?.text ?? "";
  if (line2) $("story-line").dataset.lineId = line2.id;
  else delete $("story-line").dataset.lineId;
  const wait = active.waiting;
  if (wait) {
    $("story-wait-label").textContent = "等待遊戲行動：" + (wait.ref ? display(wait.ref) : wait.kind);
    if (wait.kind === "solve" && wait.ref) makeRegisterForm(wait.ref);
    else if (wait.kind === "hold") {
      button("rinse").hidden = false;
      button("rinse").textContent = "按住沖洗（遊戲操作）";
    } else {
      button("story-wait-close").hidden = false;
      button("story-next").hidden = false;
      button("story-next").textContent = "已完成・繼續";
    }
  } else if (active.choices.length) {
    for (const c of active.choices) {
      const b = mkButton(c.label, () => choiceStory(c.id), c.id);
      b.dataset.choice = c.id;
      $("story-choices").append(b);
    }
  } else {
    button("story-next").hidden = false;
    button("story-next").textContent = active.phase === "finish" ? "完成本段" : "下一句";
  }
}
button("story-compensate").textContent = "賠缸（只記樣板事件，金額另裁）";
button("story-compensate").onclick = () => {
  if (!story) return;
  const r = story.compensate("OBJ.VS.TEA.001", currentStoryContext());
  if (storyResult(r)) finishStoryMutation();
};
var lastStoryHud = "";
function updateStoryHud() {
  if (!story) {
    $("story-hud").textContent = "";
    return;
  }
  const v = story.view(), s = (v.playerName || "") + "｜" + display(v.water, v.water) + (v.current ? "｜" + v.current.title : "") + (v.title ? "｜" + v.title.call : "");
  if (s !== lastStoryHud) {
    lastStoryHud = s;
    $("story-hud").textContent = s;
  }
}
async function startA4() {
  try {
    const response = await fetch("content/approved-v01.json", { cache: "no-store", credentials: "same-origin" });
    if (!response.ok) throw Error("核准原檔尚未提供，HTTP " + response.status);
    const bytes = new Uint8Array(await response.arrayBuffer());
    bundle = await parseApprovedContent(bytes);
    if (bundle.sourceKind !== "APPROVED_JSON" || bundle.sourceSha256 !== APPROVED_CONTENT_SHA) throw Error("核准來源未驗證");
    story = new StoryEngine(bundle);
    await openStorage(true);
    heroOpen = !story.view().hero;
    button("story-open").disabled = heroOpen;
    $("hero-modal").hidden = !heroOpen;
    if (heroOpen) heroSelection();
    initGame();
  } catch (e) {
    bundle = null;
    story = null;
    $("hero-note").textContent = "內容尚未就緒・停止進入（不以摘要代替核准原檔）。";
    $("hero-message").textContent = String(e);
    $("hero-list").replaceChildren();
    $("hero-modal").hidden = false;
    button("save").disabled = true;
    button("story-open").disabled = true;
    mark("內容原件未驗證，沒有開啟存檔或遊戲。");
  }
}
var pendingImport = null;
var importOpen = false;
function chooseImport() {
  if (!bundle || !story || !writer || !store || saveBusy || !core.canSave() || !heroOpen && !story.canSave()) return;
  const inp = $("import-file");
  inp.value = "";
  inp.click();
}
button("hero-import").onclick = chooseImport;
button("story-import").onclick = chooseImport;
$("import-file").addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  if (!f || !bundle) return;
  pendingImport = null;
  importOpen = true;
  $("import-modal").hidden = false;
  $("import-detail").textContent = "預檢中，未寫入。";
  $("import-message").textContent = "";
  button("import-confirm").disabled = true;
  pauseSync();
  try {
    if (!writer || !store || saveBusy || f.size > 2e6) throw Error("檔案過大或本頁沒有寫入權");
    const incoming = await validateA4Envelope(bundle, JSON.parse(await f.text()));
    pendingImport = incoming;
    const p = incoming.state.world, summary = StoryEngine.fromSnapshot(bundle, incoming.state.story).view();
    $("import-detail").textContent = ["候選來源：" + f.name, "同一核准內容指紋：" + incoming.contentSHA, "目前本槽版本：" + revision + "；匯入來源版本：" + incoming.revision, "匯入存檔時間：" + incoming.lastSavedAt, "角色：" + (summary.playerName ?? "") + "｜水位：" + display(p.water, p.water), "已探索：" + p.ground.visitedTiles.length + "格，物件已破壞：" + p.objects.objects.filter((x) => x.destroyed).length + "，背包：" + p.objects.inventory.length + "格", "確定後寫入新修訂並保留目前成功版；A0–A3和原版完全不讀不動。"].join("\n");
    button("import-confirm").disabled = false;
  } catch (e2) {
    $("import-detail").textContent = "拒絕匯入：版本、內容、結構或指紋不合。";
    $("import-message").textContent = String(e2);
  }
});
function closeImport() {
  if (saveBusy) return;
  pendingImport = null;
  importOpen = false;
  $("import-modal").hidden = true;
  pauseSync();
}
button("import-cancel").onclick = closeImport;
button("import-confirm").onclick = async () => {
  if (!pendingImport || !bundle || !story || !writer || !store || saveBusy || !core.canSave() || !heroOpen && !story.canSave()) return;
  saveBusy = true;
  button("import-confirm").disabled = true;
  button("import-cancel").disabled = true;
  reflectSave();
  try {
    const next = await store.commit(revision, pendingImport.state, { writer });
    core = A4Core.fromSnapshot(next.current.state.world, { landingGuard });
    story = StoryEngine.fromSnapshot(bundle, next.current.state.story);
    history = next.current.state.history;
    revision = next.current.revision;
    savedSignature = signature(next.current.state);
    heroOpen = false;
    $("hero-modal").hidden = true;
    button("story-open").disabled = false;
    storyOpen = false;
    $("story-modal").hidden = true;
    storyOverview = false;
    rinseComplete = false;
    seenOwnedKey = "";
    syncStory();
    updateStoryHud();
    showSnapshot(core.groundSnapshot(), true);
    markStorage("已儲存・A4 匯入版本 " + revision);
    saveBusy = false;
    closeImport();
  } catch (e) {
    $("import-message").textContent = "匯入失敗，原成功版保留：" + String(e);
    markStorage("本頁未儲存・匯入失敗。");
  } finally {
    saveBusy = false;
    button("import-cancel").disabled = false;
    reflectSave();
  }
};
