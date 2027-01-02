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
var location = (id, kind, label2, tx, ty, tw, th, mx, my) => ({
  id,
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
    for (const item of Object.values(v)) freeze(item);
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
    const cur = queue[i], id = tileIndex(cur.tx, cur.ty);
    if (seen.has(id)) continue;
    seen.add(id);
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
var orderIds = (set, defs) => defs.filter((d) => set.has(d.id)).map((d) => d.id);
var exactArray = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
var reachable = reachableGround(worldToTile(world.spawn.x, world.spawn.y));
var stateKeys = ["schemaVersion", "contentVersion", "tick", "x", "y", "safeX", "safeY", "visitedTiles", "discoveredLocationIds", "discoveredWaypointIds", "activatedWaypointIds"];
function discoveredByVisited(visited) {
  const locations2 = /* @__PURE__ */ new Set(), waypoints2 = /* @__PURE__ */ new Set();
  for (const index of visited) {
    const { tx, ty } = indexToTile(index), center = tileCenter(tx, ty), loc = locationAt(center.x, center.y), wp = waypointAt(center.x, center.y);
    if (loc) locations2.add(loc.id);
    if (wp) waypoints2.add(wp.id);
  }
  return { locations: locations2, waypoints: waypoints2 };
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
function strictIds(v, defs, name) {
  if (!Array.isArray(v) || v.some((s) => typeof s !== "string") || !v.every((_, i) => Object.prototype.hasOwnProperty.call(v, i)) || new Set(v).size !== v.length) fail("invalid " + name);
  const allowed = defs.map((d) => d.id), out = v;
  if (out.length > allowed.length || out.some((s) => !allowed.includes(s))) fail("unknown " + name);
  if (!exactArray(out, allowed.filter((s) => out.includes(s)))) fail("noncanonical " + name);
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
    const id = queue[i];
    if (reached.has(id)) continue;
    reached.add(id);
    const { tx, ty } = indexToTile(id);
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
  if (activatedWaypointIds.some((id) => {
    const w = world.waypoints.find((row) => row.id === id);
    if (!w?.accessible || !derived.waypoints.has(id)) return true;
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
    const d = Math.hypot(dx, dy);
    if (d === 0) {
      this.#dx = 0;
      this.#dy = 0;
      return;
    }
    const scale = Math.max(1, d);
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
    for (const item of Object.values(v)) freeze2(item);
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
function surface(id) {
  return a2World.surfaces.find((s) => s.id === id) ?? null;
}
function heightAt(id) {
  return surface(id)?.z ?? null;
}
function canStandOn(id, x, y, radius = PLAYER_RADIUS) {
  const s = surface(id);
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
  const to = { ...link.to, z: heightAt(link.toSurfaceId) }, d = Math.hypot(to.x - from.x, to.y - from.y);
  const count = Math.max(JUMP_TICKS, Math.ceil(d / 1.5));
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

// src/a2/core.ts
var A2_CONTENT_VERSION = "VS.A2.1";
var PROFILE = Object.freeze({
  scope: "A2_TECHNICAL_SAMPLE_NOT_FINAL_BALANCE",
  actorHp: 100,
  actorStamina: 100,
  staminaRegen: 0.25,
  attack: Object.freeze({ windup: 12, active: 6, recovery: 18, cost: 12, damage: 24, range: 58, halfAngleCos: 0.5 }),
  dodge: Object.freeze({ ticks: 18, invulnerableStart: 3, invulnerableEnd: 12, cost: 20, speed: 2 }),
  stagger: 10,
  enemy: Object.freeze({ hp: 60, aggro: 128, leash: 320, speed: 84, windup: 28, active: 6, recovery: 36, stagger: 10, range: 52, halfAngleCos: 0.5, damage: 14 })
});
var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
var unit = (x, y, fallback = { x: 1, y: 0 }) => {
  const n = Math.hypot(x, y);
  return n > 1e-8 ? { x: x / n, y: y / n } : fallback;
};
var actorNew = (p) => ({ ...p, z: 0, surfaceId: GROUND_SURFACE, verticalVelocity: 0, mode: "free", timer: 0, hp: PROFILE.actorHp, maxHp: PROFILE.actorHp, stamina: PROFILE.actorStamina, maxStamina: PROFILE.actorStamina, faceX: 1, faceY: 0, attackId: 0 });
var enemyNew = () => ({ id: A2_MELEE_ENEMY_ID, x: a2World.enemy.x, y: a2World.enemy.y, z: 0, surfaceId: GROUND_SURFACE, mode: "idle", timer: 0, hp: PROFILE.enemy.hp, maxHp: PROFILE.enemy.hp, faceX: -1, faceY: 0, attackId: 0, telegraph: null });
var snapCopy = (v) => JSON.parse(JSON.stringify(v));
var surfaceOk = (s) => s === GROUND_SURFACE || s === RAISED_SURFACE;
function cone(origin, face, target, range, cos) {
  const d = dist(origin, target);
  return d <= range && (d < 1e-8 || ((target.x - origin.x) * face.x + (target.y - origin.y) * face.y) / d >= cos);
}
function sameHeightHit(attacker, target, face, range, cos) {
  return attacker.surfaceId === target.surfaceId && attacker.z === target.z && cone(attacker, face, target, range, cos) && walkSegmentClear(attacker, target, attacker.surfaceId);
}
function projectWalk(s, points, last) {
  const visited = new Set(s.visitedTiles), locations2 = new Set(s.discoveredLocationIds), wps = new Set(s.discoveredWaypointIds);
  for (const p of points) {
    const t = worldToTile(p.x, p.y);
    visited.add(tileIndex(t.tx, t.ty));
    const c = tileCenter(t.tx, t.ty);
    const loc = locationAt(c.x, c.y), wp = waypointAt(c.x, c.y);
    if (loc) locations2.add(loc.id);
    if (wp) wps.add(wp.id);
  }
  return validateSnapshot({
    ...s,
    x: last.x,
    y: last.y,
    safeX: last.x,
    safeY: last.y,
    visitedTiles: [...visited].sort((a, b) => a - b),
    discoveredLocationIds: world.locations.filter((l) => locations2.has(l.id)).map((l) => l.id),
    discoveredWaypointIds: world.waypoints.filter((w) => wps.has(w.id)).map((w) => w.id)
  });
}
function moveSwept(p, dx, dy, surfaceId, maxSubstep = 2.4) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / maxSubstep)), occupied = [];
  let x = p.x, y = p.y;
  for (let i = 0; i < n; i++) {
    const nx = x + dx / n, ny = y + dy / n;
    if (canStandOn(surfaceId, nx, y)) {
      x = nx;
      occupied.push({ x, y });
    }
    if (canStandOn(surfaceId, x, ny)) {
      y = ny;
      occupied.push({ x, y });
    }
  }
  return { point: { x, y }, occupied };
}
var A2Core = class _A2Core {
  #ground;
  #actor;
  #enemy = enemyNew();
  #checkpoint;
  #sequence = 0;
  #queue = null;
  #events = [];
  #jump = null;
  #dx = 0;
  #dy = 0;
  #playerHit = false;
  #playerRejected = false;
  #enemyHit = false;
  #dodgeDir = { x: 1, y: 0 };
  #attackFace = { x: 1, y: 0 };
  #landingGuard;
  constructor(options = {}) {
    this.#ground = new A1Core();
    this.#actor = actorNew(this.#ground.position);
    this.#checkpoint = { ...this.#ground.position, surfaceId: GROUND_SURFACE };
    this.#landingGuard = options.landingGuard;
  }
  static fromSnapshot(input, options = {}) {
    const clean = validateA2Snapshot(input), c = new _A2Core(options);
    c.#ground = A1Core.fromSnapshot(clean.ground);
    c.#actor = snapCopy(clean.actor);
    c.#enemy = snapCopy(clean.enemy);
    c.#checkpoint = { ...clean.checkpoint };
    c.#sequence = clean.sequence;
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
    const a = this.#actor, e = this.#enemy, p = PROFILE.enemy;
    return e.mode === "defeated" || e.mode === "idle" && !(a.surfaceId === GROUND_SURFACE && dist(e, a) <= p.aggro && dist(a, a2World.enemy) <= p.leash && dist(e, a2World.enemy) <= p.leash);
  }
  canSave() {
    return !this.#queue && !this.#jump && this.#actor.mode === "free" && this.#safeEncounter();
  }
  saveSnapshot() {
    if (!this.canSave()) throw Error("A2 unsafe checkpoint: finish active action/encounter");
    const s = this.snapshot();
    s.events = [];
    return validateA2Snapshot(s);
  }
  snapshot() {
    return { schemaVersion: 1, contentVersion: A2_CONTENT_VERSION, tick: this.currentTick, ground: this.#ground.snapshot(), actor: snapCopy(this.#actor), jump: snapCopy(this.#jump), enemy: snapCopy(this.#enemy), checkpoint: { ...this.#checkpoint }, sequence: this.#sequence, queued: snapCopy(this.#queue), events: snapCopy(this.#events) };
  }
  #emit(type, source, extra = {}) {
    this.#events.push({ type, source, tick: this.currentTick, ...extra });
  }
  #available() {
    if (this.#actor.mode === "defeated") return { ok: false, code: "defeated" };
    if (this.#queue || this.#actor.mode !== "free") return { ok: false, code: "busy" };
    return null;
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
    if (!sweepJump(a, l)) return { ok: false, code: "unsafe-jump" };
    this.#queue = { kind: "jump", linkId: l.id };
    return { ok: true, code: "queued" };
  }
  attack() {
    const bad = this.#available();
    if (bad) return bad;
    if (this.#actor.stamina < PROFILE.attack.cost) return { ok: false, code: "insufficient-stamina" };
    this.#queue = { kind: "attack" };
    return { ok: true, code: "queued" };
  }
  dodge() {
    const bad = this.#available();
    if (bad) return bad;
    if (this.#actor.stamina < PROFILE.dodge.cost) return { ok: false, code: "insufficient-stamina" };
    this.#queue = { kind: "dodge" };
    return { ok: true, code: "queued" };
  }
  #toFree() {
    const a = this.#actor;
    a.mode = "free";
    a.timer = 0;
    a.attackId = 0;
    a.verticalVelocity = 0;
    this.#playerHit = false;
    this.#playerRejected = false;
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
  #begin() {
    const q = this.#queue;
    this.#queue = null;
    if (!q || this.#actor.mode !== "free") return;
    const a = this.#actor, face = unit(this.#dx, this.#dy, { x: a.faceX, y: a.faceY });
    if (q.kind === "jump") {
      const l = findJumpLink(a.surfaceId, a.x, a.y, q.linkId);
      if (!l || !sweepJump(a, l)) return;
      this.#jump = { linkId: l.id, from: { x: a.x, y: a.y, z: a.z, surfaceId: a.surfaceId }, to: { ...l.to, z: heightAt(l.toSurfaceId), surfaceId: l.toSurfaceId }, elapsed: 0, total: JUMP_TICKS };
      a.mode = "airborne";
      a.timer = 0;
      this.#emit("jump-start", "player");
      return;
    }
    if (q.kind === "attack" && a.stamina >= PROFILE.attack.cost) {
      a.stamina -= PROFILE.attack.cost;
      a.mode = "attack.windup";
      a.timer = 0;
      a.attackId = ++this.#sequence;
      a.faceX = face.x;
      a.faceY = face.y;
      this.#attackFace = face;
      this.#playerHit = false;
      this.#playerRejected = false;
      this.#emit("attack-start", "player", { attackId: a.attackId });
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
    const a = this.#actor, step = WALK_SPEED / FIXED_HZ, dx = this.#dx * scale, dy = this.#dy * scale;
    if (a.surfaceId === GROUND_SURFACE) {
      this.#ground.setMovement(dx, dy);
      this.#ground.step();
      this.#sync();
      return;
    }
    const x = a.x + dx * step, allowedX = canStandOn(a.surfaceId, x, a.y) ? dx : 0;
    const y = a.y + dy * step, allowedY = canStandOn(a.surfaceId, a.x + allowedX * step, y) ? dy : 0;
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
    if (!canStand(p.x, p.y) || p.z < 0 || p.z > 160) {
      this.#land(false);
      return;
    }
    a.x = p.x;
    a.y = p.y;
    a.z = p.z;
    a.verticalVelocity = p.verticalVelocity;
    if (j.elapsed >= j.total) {
      let allowed = canStandOn(j.to.surfaceId, j.to.x, j.to.y);
      try {
        allowed = allowed && (this.#landingGuard?.(j.to, j.to.surfaceId) ?? true);
      } catch {
        allowed = false;
      }
      this.#land(allowed);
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
    this.#jump = null;
    this.#toFree();
    this.#emit(ok ? "jump-land" : "jump-fallback", "player");
  }
  #playerAttack() {
    const a = this.#actor;
    a.timer++;
    const t = a.timer, p = PROFILE.attack;
    const prior = a.mode;
    if (t <= p.windup) a.mode = "attack.windup";
    else if (t <= p.windup + p.active) {
      a.mode = "attack.active";
      if (prior !== "attack.active") this.#emit("player-active", "player", { attackId: a.attackId });
      if (!this.#playerRejected && this.#enemy.hp > 0 && a.surfaceId !== this.#enemy.surfaceId && cone(a, this.#attackFace, this.#enemy, p.range, p.halfAngleCos)) {
        this.#playerRejected = true;
        this.#emit("cross-height-rejected", "player", { target: "enemy", attackId: a.attackId });
      }
      if (!this.#playerHit && this.#enemy.hp > 0 && sameHeightHit(a, this.#enemy, this.#attackFace, p.range, p.halfAngleCos)) {
        this.#playerHit = true;
        const e = this.#enemy, amount = Math.min(e.hp, p.damage);
        e.hp -= amount;
        this.#emit("hit", "player", { target: "enemy", amount, attackId: a.attackId });
        if (e.hp === 0) {
          e.mode = "defeated";
          e.timer = 0;
          e.attackId = 0;
          e.telegraph = null;
          this.#emit("defeated", "enemy");
        } else if (e.mode !== "active") {
          e.mode = "stagger";
          e.timer = 0;
          e.attackId = 0;
          e.telegraph = null;
          this.#emit("stagger", "enemy");
        }
      }
    } else if (t <= p.windup + p.active + p.recovery) a.mode = "attack.recovery";
    else this.#toFree();
  }
  #enemyWindup() {
    const e = this.#enemy, a = this.#actor, p = PROFILE.enemy, face = unit(a.x - e.x, a.y - e.y, { x: e.faceX, y: e.faceY });
    e.mode = "windup";
    e.timer = 0;
    e.attackId = ++this.#sequence;
    e.faceX = face.x;
    e.faceY = face.y;
    e.telegraph = { origin: { x: e.x, y: e.y }, faceX: face.x, faceY: face.y, range: p.range, halfAngleCos: p.halfAngleCos };
    this.#enemyHit = false;
    this.#emit("enemy-windup", "enemy", { attackId: e.attackId });
  }
  #enemyIdle() {
    const e = this.#enemy;
    e.mode = "idle";
    e.timer = 0;
    e.attackId = 0;
    e.telegraph = null;
  }
  #enemyLoop() {
    const e = this.#enemy, a = this.#actor, p = PROFILE.enemy;
    if (e.mode === "defeated") return;
    if (a.mode === "defeated") {
      this.#enemyIdle();
      return;
    }
    if (e.mode === "stagger") {
      if (++e.timer >= p.stagger) this.#enemyIdle();
      return;
    }
    if (e.mode === "windup" || e.mode === "active" || e.mode === "recovery") {
      const t = ++e.timer, prior = e.mode;
      if (t <= p.windup) e.mode = "windup";
      else if (t <= p.windup + p.active) {
        e.mode = "active";
        if (prior !== "active") this.#emit("enemy-active", "enemy", { attackId: e.attackId });
        const tele = e.telegraph;
        if (!this.#enemyHit && a.mode !== "airborne" && sameHeightHit({ ...tele.origin, surfaceId: e.surfaceId, z: 0 }, a, { x: tele.faceX, y: tele.faceY }, tele.range, tele.halfAngleCos)) {
          this.#enemyHit = true;
          if (a.mode === "dodge" && a.timer >= PROFILE.dodge.invulnerableStart && a.timer <= PROFILE.dodge.invulnerableEnd) this.#emit("dodge-evade", "player", { target: "enemy", attackId: e.attackId });
          else {
            const amount = Math.min(a.hp, p.damage);
            a.hp -= amount;
            this.#emit("hit", "enemy", { target: "player", amount, attackId: e.attackId });
            a.mode = a.hp === 0 ? "defeated" : "stagger";
            a.timer = 0;
            a.attackId = 0;
            this.#queue = null;
            this.#playerHit = false;
            if (a.hp === 0) {
              this.#emit("defeated", "player");
              this.#enemyIdle();
            } else this.#emit("stagger", "player");
          }
        }
      } else if (t <= p.windup + p.active + p.recovery) {
        e.mode = "recovery";
        e.telegraph = null;
      } else this.#enemyIdle();
      return;
    }
    const aggro = a.mode !== "airborne" && a.surfaceId === GROUND_SURFACE && dist(e, a) <= p.aggro && dist(a, a2World.enemy) <= p.leash && dist(e, a2World.enemy) <= p.leash;
    if (!aggro) {
      this.#enemyIdle();
      return;
    }
    const face = unit(a.x - e.x, a.y - e.y, { x: e.faceX, y: e.faceY });
    e.faceX = face.x;
    e.faceY = face.y;
    if (sameHeightHit(e, a, face, p.range, p.halfAngleCos)) {
      this.#enemyWindup();
      return;
    }
    e.mode = "chase";
    e.timer = 0;
    const next = moveSwept(e, face.x * p.speed / FIXED_HZ, face.y * p.speed / FIXED_HZ, GROUND_SURFACE).point;
    if (dist(next, a2World.enemy) <= p.leash) {
      e.x = next.x;
      e.y = next.y;
    }
  }
  #step() {
    this.#events = [];
    const oldTick = this.currentTick;
    this.#begin();
    const a = this.#actor;
    if (a.mode === "airborne") this.#airborne();
    else if (a.mode === "dodge") {
      this.#neutralTick();
      a.timer++;
      const s = PROFILE.dodge.speed * WALK_SPEED / FIXED_HZ, m = moveSwept(a, this.#dodgeDir.x * s, this.#dodgeDir.y * s, a.surfaceId);
      this.#commitProjection(m.occupied, m.point);
      if (a.timer >= PROFILE.dodge.ticks) this.#toFree();
    } else if (a.mode.startsWith("attack.")) {
      const next = a.timer + 1, p = PROFILE.attack, scale = next <= p.windup ? 0.45 : next <= p.windup + p.active ? 0.25 : 0.5;
      this.#walk(scale);
      this.#playerAttack();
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
    if (this.currentTick !== oldTick + 1) throw Error("A2 lost fixed tick");
    for (const e of this.#events) if (e.tick === oldTick) e.tick = this.currentTick;
    this.#enemyLoop();
    if (this.canSave() && canStandOn(a.surfaceId, a.x, a.y)) this.#checkpoint = { x: a.x, y: a.y, surfaceId: a.surfaceId };
  }
  step(count = 1) {
    if (!Number.isInteger(count) || count < 0 || count > 600) throw RangeError("A2 step count must be 0..600");
    for (let i = 0; i < count; i++) this.#step();
  }
  interact(id) {
    if (this.#queue || this.#actor.mode !== "free" || !this.#safeEncounter()) return { ok: false, code: "busy" };
    if (this.#actor.surfaceId !== GROUND_SURFACE) return { ok: false, code: "not-grounded" };
    return this.#ground.interact(id);
  }
  travel(id) {
    if (this.#queue || this.#actor.mode !== "free" || !this.#safeEncounter()) return { ok: false, code: "busy" };
    if (this.#actor.surfaceId !== GROUND_SURFACE) return { ok: false, code: "not-grounded" };
    const r = this.#ground.travel(id);
    if (r.ok) {
      this.#sync();
      this.#dx = this.#dy = 0;
      this.#checkpoint = { ...this.position, surfaceId: GROUND_SURFACE };
    }
    return r;
  }
  resetCheckpoint() {
    if (this.#actor.mode !== "defeated") return false;
    const s = this.#ground.snapshot(), p = this.#checkpoint;
    this.#ground.hydrate(validateSnapshot({ ...s, x: p.x, y: p.y, safeX: p.x, safeY: p.y }));
    this.#actor = actorNew(p);
    this.#actor.surfaceId = p.surfaceId;
    this.#actor.z = heightAt(p.surfaceId);
    this.#enemy = enemyNew();
    this.#queue = null;
    this.#jump = null;
    this.#dx = this.#dy = 0;
    this.#playerHit = this.#playerRejected = this.#enemyHit = false;
    this.#events = [];
    this.#emit("checkpoint-reset", "player");
    return true;
  }
};
var record = (v, keys3, label2) => {
  if (!v || typeof v !== "object" || Array.isArray(v) || Object.keys(v).sort().join("|") !== [...keys3].sort().join("|")) throw Error("A2 invalid " + label2);
  return v;
};
var finite = (n) => typeof n === "number" && Number.isFinite(n);
var safeInt = (n, lo, hi) => finite(n) && n >= lo && n <= hi && Number.isSafeInteger(n);
var faceValid = (x, y) => finite(x) && finite(y) && Math.abs(Math.hypot(x, y) - 1) < 1e-7;
function validateA2Snapshot(input) {
  const r = record(input, ["schemaVersion", "contentVersion", "tick", "ground", "actor", "jump", "enemy", "checkpoint", "sequence", "queued", "events"], "record");
  if (r.schemaVersion !== 1 || r.contentVersion !== A2_CONTENT_VERSION || r.jump !== null || r.queued !== null || !Array.isArray(r.events) || r.events.length !== 0 || !safeInt(r.sequence, 0, 1e9)) throw Error("A2 unsafe version or active state");
  const ground2 = validateSnapshot(r.ground);
  if (r.tick !== ground2.tick) throw Error("A2 tick mismatch");
  const a = record(r.actor, ["x", "y", "z", "surfaceId", "verticalVelocity", "mode", "timer", "hp", "maxHp", "stamina", "maxStamina", "faceX", "faceY", "attackId"], "actor");
  if (!finite(a.x) || !finite(a.y) || a.x !== ground2.x || a.y !== ground2.y || !surfaceOk(a.surfaceId) || a.z !== heightAt(a.surfaceId) || !canStandOn(a.surfaceId, a.x, a.y) || a.mode !== "free" || a.timer !== 0 || a.attackId !== 0 || a.verticalVelocity !== 0 || a.maxHp !== PROFILE.actorHp || !safeInt(a.hp, 1, PROFILE.actorHp) || a.maxStamina !== PROFILE.actorStamina || !finite(a.stamina) || a.stamina < 0 || a.stamina > PROFILE.actorStamina || !faceValid(a.faceX, a.faceY)) throw Error("A2 invalid settled actor");
  const e = record(r.enemy, ["id", "x", "y", "z", "surfaceId", "mode", "timer", "hp", "maxHp", "faceX", "faceY", "attackId", "telegraph"], "enemy");
  if (e.id !== A2_MELEE_ENEMY_ID || e.surfaceId !== GROUND_SURFACE || e.z !== 0 || !finite(e.x) || !finite(e.y) || !canStand(e.x, e.y) || dist({ x: e.x, y: e.y }, a2World.enemy) > PROFILE.enemy.leash + 1e-7 || !["idle", "defeated"].includes(String(e.mode)) || e.timer !== 0 || e.attackId !== 0 || e.telegraph !== null || e.maxHp !== PROFILE.enemy.hp || !safeInt(e.hp, 0, PROFILE.enemy.hp) || e.mode === "defeated" !== (e.hp === 0) || !faceValid(e.faceX, e.faceY)) throw Error("A2 invalid settled enemy");
  if (e.mode === "idle" && a.surfaceId === GROUND_SURFACE && dist({ x: e.x, y: e.y }, { x: a.x, y: a.y }) <= PROFILE.enemy.aggro && dist({ x: a.x, y: a.y }, a2World.enemy) <= PROFILE.enemy.leash) throw Error("A2 unsafe idle encounter");
  const c = record(r.checkpoint, ["x", "y", "surfaceId"], "checkpoint");
  if (!finite(c.x) || !finite(c.y) || !surfaceOk(c.surfaceId) || !canStandOn(c.surfaceId, c.x, c.y) || c.x !== a.x || c.y !== a.y || c.surfaceId !== a.surfaceId) throw Error("A2 invalid checkpoint");
  const ct = worldToTile(c.x, c.y);
  if (!ground2.visitedTiles.includes(tileIndex(ct.tx, ct.ty))) throw Error("A2 checkpoint not visited");
  return snapCopy({ ...r, ground: ground2 });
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
  request(id, retry = false) {
    if (!this.known.has(id)) throw Error("unknown chunk " + id);
    if (this.active.has(id) || this.pending.has(id)) return;
    if (this.failures.has(id) && !retry) return;
    this.failures.delete(id);
    const token = ++this.serial;
    this.pending.set(id, token);
    const success = (v) => {
      if (this.pending.get(id) !== token || !this.wanted().has(id)) {
        this._discarded++;
        this.dispose(v);
        return;
      }
      this.pending.delete(id);
      if (this.active.has(id)) {
        this._duplicates++;
        this.dispose(v);
        return;
      }
      this.active.set(id, v);
      this._created++;
      this._peak = Math.max(this._peak, this.active.size);
      this.prune();
    };
    const fail2 = (e) => {
      if (this.pending.get(id) === token) {
        this.pending.delete(id);
        if (this.wanted().has(id)) this.failures.set(id, String(e));
      }
    };
    try {
      const v = this.load(id);
      if (v && typeof v.then === "function") void v.then(success, fail2);
      else success(v);
    } catch (e) {
      fail2(e);
    }
  }
  prune() {
    const want = this.wanted();
    if ([...want].some((id) => !this.active.has(id))) return;
    for (const [id, v] of this.active) if (!want.has(id)) {
      this.active.delete(id);
      this.dispose(v);
    }
  }
  apply(retry = /* @__PURE__ */ new Set()) {
    const want = this.wanted();
    for (const id of this.pending.keys()) if (!want.has(id)) this.pending.delete(id);
    for (const id of this.failures.keys()) if (!want.has(id)) this.failures.delete(id);
    for (const id of want) this.request(id, retry.has(id));
    this.prune();
  }
  reconcile(ids) {
    if (ids.some((id) => !this.known.has(id))) throw Error("unknown desired chunk");
    this.desired = new Set(ids);
    this.apply();
  }
  // Required destination geometry must actually be ready before travel commits.
  // A repeat click while pending cannot duplicate a loader or teleport.
  prepare(ids) {
    if (ids.some((id) => !this.known.has(id))) throw Error("unknown destination chunk");
    this.pins = new Set(ids);
    this.apply(new Set(ids));
    return ids.every((id) => this.active.has(id));
  }
  clearPins() {
    this.pins.clear();
    this.apply();
  }
  has(id) {
    return this.active.has(id);
  }
  get(id) {
    return this.active.get(id);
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
  down(id, x, y) {
    if (!Number.isSafeInteger(id) || this.active.has(id) || this.active.size >= 2 || !Number.isFinite(x) || !Number.isFinite(y)) return;
    this.active.set(id, { x, y });
  }
  move(id, x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const old = this.active.get(id);
    if (!old) return;
    if (this.active.size === 1) {
      this.active.set(id, { x, y });
      this.camera.panBy(x - old.x, y - old.y);
      this.change();
      return;
    }
    const other = [...this.active].find(([k]) => k !== id)?.[1];
    if (!other) return;
    const beforeDist = Math.hypot(old.x - other.x, old.y - other.y), afterDist = Math.hypot(x - other.x, y - other.y);
    const oldMid = { x: (old.x + other.x) / 2, y: (old.y + other.y) / 2 }, mid = { x: (x + other.x) / 2, y: (y + other.y) / 2 };
    this.active.set(id, { x, y });
    if (beforeDist > 4 && afterDist > 4) this.camera.zoomAt(afterDist / beforeDist, oldMid.x, oldMid.y);
    this.camera.panBy(mid.x - oldMid.x, mid.y - oldMid.y);
    this.change();
  }
  up(id) {
    this.active.delete(id);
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

// src/a2/save.ts
var A2_SLOT = "vertical-a2";
var A2_CONTENT = "VS.A2.1";
var A2_BUILD = "A2-v01";
var A2_ENGINE = "3.90.0";
var keys = (o, expected) => Object.keys(o).sort().join("|") === expected.sort().join("|");
var int = (v, min = 0, max = 1e9) => Number.isSafeInteger(v) && Number(v) >= min && Number(v) <= max;
var canon = (v) => {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
  const o = v;
  return "{" + Object.keys(o).sort().map((k) => JSON.stringify(k) + ":" + canon(o[k])).join(",") + "}";
};
async function digest(v) {
  const arr = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canon(v))));
  return [...arr].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function validateA2Envelope(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw Error("invalid A2 record");
  const q = raw;
  if (!keys(q, ["namespace", "schemaVersion", "contentVersion", "build", "slot", "engineVersion", "revision", "seed", "seq", "lastSavedAt", "state", "hash"]) || q.namespace !== DB_NAME || q.schemaVersion !== SCHEMA_VERSION || q.contentVersion !== A2_CONTENT || q.build !== A2_BUILD || q.slot !== A2_SLOT || q.engineVersion !== A2_ENGINE || !int(q.revision, 1) || q.seed !== 14402 || !int(q.seq) || typeof q.lastSavedAt !== "string" || !Number.isFinite(Date.parse(q.lastSavedAt)) || new Date(q.lastSavedAt).toISOString() !== q.lastSavedAt || typeof q.hash !== "string" || !/^([a-f0-9]{64})$/.test(q.hash)) throw Error("A2 version/metadata invalid");
  const clean = A2Core.fromSnapshot(q.state).saveSnapshot();
  if (clean.tick !== q.seq || canon(clean) !== canon(q.state)) throw Error("A2 state inconsistent");
  const { hash, ...body } = q;
  if (await digest(body) !== hash) throw Error("A2 hash mismatch");
  return structuredClone(q);
}
async function makeA2Envelope(revision2, state, now = (/* @__PURE__ */ new Date()).toISOString()) {
  const clean = A2Core.fromSnapshot(state).saveSnapshot();
  const b = { namespace: DB_NAME, schemaVersion: SCHEMA_VERSION, contentVersion: A2_CONTENT, build: A2_BUILD, slot: A2_SLOT, engineVersion: A2_ENGINE, revision: revision2, seed: 14402, seq: clean.tick, lastSavedAt: now, state: clean };
  return validateA2Envelope({ ...b, hash: await digest(b) });
}
var req = (r) => new Promise((resolve, reject) => {
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error ?? Error("request failed"));
});
var done = (tx) => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onabort = () => reject(tx.error ?? Error("transaction aborted"));
  tx.onerror = () => {
  };
});
var A2Store = class _A2Store {
  constructor(db) {
    this.db = db;
  }
  static async open(factory = globalThis.indexedDB) {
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
    return new _A2Store(db);
  }
  close() {
    this.db.close();
  }
  async read() {
    const tx = this.db.transaction(STORE_NAME, "readonly"), finished = done(tx);
    let raw;
    try {
      raw = await req(tx.objectStore(STORE_NAME).get(A2_SLOT));
      await finished;
    } catch (e) {
      await finished.catch(() => {
      });
      throw e;
    }
    if (raw === void 0) return null;
    if (!raw || typeof raw !== "object" || !keys(raw, ["current", "previous"])) throw Error("invalid A2 pair");
    const p = raw, current = await validateA2Envelope(p.current), previous = p.previous === null ? null : await validateA2Envelope(p.previous);
    if (previous ? previous.revision !== current.revision - 1 : current.revision !== 1) throw Error("invalid revision pair");
    return { current, previous };
  }
  async commit(expected, state, options = {}) {
    if (options.writer === false) throw Error("read-only");
    if (!int(expected)) throw Error("invalid revision");
    const prior = await this.read();
    if ((prior?.current.revision ?? 0) !== expected) throw Error("stale revision");
    const current = await makeA2Envelope(expected + 1, state, options.now), candidate = { current, previous: prior?.current ?? null };
    const tx = this.db.transaction(STORE_NAME, "readwrite"), finished = done(tx), s = tx.objectStore(STORE_NAME);
    try {
      const existing = await req(s.get(A2_SLOT));
      if ((existing?.current?.revision ?? 0) !== expected || (existing?.current?.hash ?? null) !== (prior?.current.hash ?? null)) throw Error("stale revision");
      await req(s.put(candidate, A2_SLOT));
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

// src/a2/app.ts
var root = window;
var Phaser = root.Phaser;
if (!Phaser || Phaser.VERSION !== A2_ENGINE) throw Error("Phaser engine mismatch A2");
var $ = (id) => {
  const e = document.getElementById(id);
  if (!e) throw Error("missing " + id);
  return e;
};
var button = (id) => $(id);
var stage = $("stage");
var mapCanvas = $("map-canvas");
var ctx = mapCanvas.getContext("2d");
var clock = new FixedClock();
var samples = new Samples();
var landingGuard = (p) => geometryHas(p.x, p.y);
var core = new A2Core({ landingGuard });
var scene = null;
var game = null;
var player = null;
var sceneReady = false;
var mapOpen = false;
var hidden = document.hidden;
var loaded = false;
var writer = false;
var saveBusy = false;
var revision = 0;
var store = null;
var releaseLock = null;
var storageStatus = "準備存檔";
var status = "準備 A2";
var travelBusy = false;
var savedSignature = "";
var signature = (s) => JSON.stringify([s.actor, s.enemy, s.ground.visitedTiles.length, s.ground.activatedWaypointIds]);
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
  button("save").disabled = !loaded || !writer || saveBusy || !store || !core.canSave();
}
var keys2 = /* @__PURE__ */ new Set();
var joyId = null;
var joyX = 0;
var joyY = 0;
var lastDX = 0;
var lastDY = 0;
function clearInput() {
  keys2.clear();
  joyId = null;
  joyX = joyY = lastDX = lastDY = 0;
  core.setMovement(0, 0);
  $("joy-stick").style.transform = "translate(0,0)";
}
function paused() {
  return mapOpen || hidden;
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
  if (!e.repeat && k === "m") {
    e.preventDefault();
    openMap();
  }
  if (!e.repeat && k === "e") {
    e.preventDefault();
    interact();
  }
  if (!e.repeat && [" ", "j", "k", "r"].includes(k)) {
    e.preventDefault();
    action(k === " " ? "jump" : k === "j" ? "attack" : k === "k" ? "dodge" : "recover");
  }
});
window.addEventListener("keyup", (e) => keys2.delete(e.key.toLowerCase()));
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
    void navigator.locks.request(DB_NAME + ":" + A2_SLOT + ":writer", { mode: "exclusive", ifAvailable: true }, async (lock) => {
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
    const s = await A2Store.open();
    store = s;
    const pair = await s.read();
    if (initial) {
      if (pair) {
        core = A2Core.fromSnapshot(pair.current.state, { landingGuard });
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
    markStorage(writer ? revision ? "已讀取 A2 進度・版本 " + revision : "可存檔・A2 空白測試槽" : "本頁限定・另一分頁為寫入者（唯讀存檔）");
  } catch (e) {
    loaded = true;
    writer = false;
    markStorage("本頁未儲存・A2 讀取或驗證失敗；拒絕覆寫舊資料：" + String(e));
  }
  reflectSave();
}
async function save() {
  if (!writer || !store || saveBusy || !core.canSave()) {
    mark("動作未落定或戰鬥中，先回安全姿態；舊存檔保留。");
    return;
  }
  saveBusy = true;
  reflectSave();
  try {
    const pair = await store.commit(revision, core.saveSnapshot(), { writer });
    revision = pair.current.revision;
    savedSignature = signature(pair.current.state);
    markStorage("已儲存・A2 版本 " + revision);
  } catch (e) {
    markStorage("本頁未儲存・保存失敗，原版本保留：" + String(e));
  } finally {
    saveBusy = false;
    reflectSave();
    if (!mapOpen) game?.canvas.focus({ preventScroll: true });
  }
}
async function exportState() {
  try {
    if (!store) throw Error("存檔不可用");
    const p = await store.read();
    if (!p) throw Error("先存一次 A2 進度");
    const url = URL.createObjectURL(new Blob([JSON.stringify(p.current, null, 2) + "\n"], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "duhuolu-a2-probe.json";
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
var chunkDef = (id) => world.chunks.find((x) => x.id === id);
function loadChunk(id) {
  if (!scene) throw Error("scene unavailable");
  const d = chunkDef(id);
  if (!d) throw Error("invalid chunk");
  let map2 = null;
  const sprites = [];
  try {
    const data = Array.from({ length: world.chunkSize }, (_, y) => Array.from({ length: world.chunkSize }, (_2, x) => tileAt(d.cx * world.chunkSize + x, d.cy * world.chunkSize + y)));
    map2 = scene.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
    const t = map2.addTilesetImage("terrain", "terrain", TILE_SIZE, TILE_SIZE);
    map2.createLayer(0, t, d.bounds.x, d.bounds.y).setDepth(-1e3);
    for (const p of props) if (chunkAt(p.x, p.y)?.id === id) {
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
    for (const d of world.chunks) {
      const b = d.bounds;
      if (b.x + b.width > vx - m && b.x < vx + w + m && b.y + b.height > vy - m && b.y < vy + h + m) set.add(d.id);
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
  drawA2();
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
  const locations2 = world.locations.filter((l) => s.discoveredLocationIds.includes(l.id)), waypoints2 = world.waypoints.filter((w) => s.discoveredWaypointIds.includes(w.id)), pins = world.questPins.filter((p) => s.discoveredLocationIds.includes(p.locationId));
  return { locations: locations2, waypoints: waypoints2, pins };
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
    ctx.fillStyle = color[tileAt(tx, ty)];
    ctx.fillRect(p2.x, p2.y, TILE_SIZE * scale, TILE_SIZE * scale);
  }
  const v = visibleMap(s);
  for (const l of v.locations) {
    const p2 = mapCamera.worldToScreen(l.marker.x, l.marker.y);
    label(l.label, p2.x, p2.y - 8);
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
function travelReason(s, id) {
  if (!core.canSave() || core.snapshot().actor.z !== 0) return "需在地面安全姿態";
  const dest = world.waypoints.find((w) => w.id === id);
  if (!dest || !s.discoveredWaypointIds.includes(id)) return "尚未發現";
  if (!dest.accessible) return "目的地不可達";
  if (!s.activatedWaypointIds.includes(id)) return "尚未點亮";
  const source = core.currentWaypoint();
  if (!source || !s.activatedWaypointIds.includes(source.id)) return "須在已點亮驛站出發";
  if (source.id === id) return "你目前所在驛站";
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
    li.textContent = l.label + "（VS 佔位）";
    locEl.append(li);
  }
  for (const w of v.waypoints) {
    const b = document.createElement("button"), why = travelReason(s, w.id);
    b.dataset.waypoint = w.id;
    b.disabled = !!why || travelBusy;
    b.title = why || "兩端已亮、可安全傳送";
    b.setAttribute("aria-disabled", String(b.disabled));
    const a = document.createElement("strong");
    a.textContent = w.label + (s.activatedWaypointIds.includes(w.id) ? " ◆ 已點亮" : " ○ 未點亮");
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
    li.textContent = p.label + "（測試標記，非正式任務）";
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
  if (!sceneReady || mapOpen) return;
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
  resolveAction("interact", r, from);
  showSnapshot(core.groundSnapshot());
}
button("interact").onclick = () => {
  interact();
  game?.canvas.focus({ preventScroll: true });
};
function travel(id) {
  if (!mapOpen || travelBusy || !cache) return;
  const from = core.position, why = travelReason(core.groundSnapshot(), id);
  if (why) {
    resolveAction("travel", { ok: false, code: "not-near" }, from);
    return;
  }
  const dest = world.waypoints.find((w) => w.id === id);
  if (!dest) return;
  travelBusy = true;
  const required = desiredAt(dest.x, dest.y, false);
  let r;
  try {
    const pre = A2Core.fromSnapshot(core.saveSnapshot()).travel(id);
    r = !pre.ok ? pre : cache.prepare(required) ? core.travel(id) : { ok: false, code: "geometry-pending" };
  } catch {
    r = { ok: false, code: "not-accessible" };
  }
  travelBusy = false;
  if (r.ok) {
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
  const p = core.currentWaypoint(), loc = locationAt(s.x, s.y);
  if (writer && revision > 0 && savedSignature && signature(core.snapshot()) !== savedSignature && /^(已儲存|已讀取)/.test(storageStatus)) {
    const previous = storageStatus;
    storageStatus = "尚有未儲存移動・上次 A2 版本 " + revision;
    if (status === previous) mark(storageStatus);
  }
  $("location").textContent = loc ? loc.label + "（VS 佔位）" : "VS 地面區域（佔位）";
  $("nearby").textContent = p ? s.activatedWaypointIds.includes(p.id) ? "◆ " + p.label + " 已點亮・可開圖傳送" : "○ " + p.label + "・走到錨點，按 E 點亮" : "沿地面道路探索（VS 樣板）";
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
var a2Back = null;
var a2Front = null;
var a2Fx = null;
var a2Enemy = null;
var lastAction = null;
var lowFx = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var eventHistory = [];
var actionMessage = { jump: "輕功起跳", attack: "近戰出招", dodge: "閃避", recover: "回安全點", queued: "動作開始（樣板）", "not-defeated": "倒下時才可回安全點", "no-link": "沒有合法跳點；沿方向靠近青色落點圈", "busy": "動作尚未落定", "invalid-landing": "落點無支撐，返回安全點", "cross-height": "高低層不同，不能命中" };
function action(k) {
  if (!sceneReady || paused()) return;
  const { dx, dy } = vector();
  core.setMovement(dx, dy);
  if (k === "dodge") {
    const a = core.snapshot().actor, n = Math.hypot(dx, dy), fx = n > 1e-8 ? dx / n : a.faceX, fy = n > 1e-8 ? dy / n : a.faceY, max = PROFILE.dodge.ticks * PROFILE.dodge.speed * WALK_SPEED / 60;
    for (let d = 0; d <= max + 4; d += 4) if (!geometryHas(a.x + fx * Math.min(d, max), a.y + fy * Math.min(d, max))) {
      lastAction = { kind: k, ok: false, code: "geometry-pending" };
      mark("閃避路徑區塊未就緒，保留原位置");
      return;
    }
  }
  const r = k === "jump" ? core.jump() : k === "attack" ? core.attack() : k === "dodge" ? core.dodge() : core.resetCheckpoint() ? { ok: true, code: "recover" } : { ok: false, code: "not-defeated" };
  lastAction = { kind: k, ok: r.ok, code: r.code };
  mark(r.ok ? actionMessage[k] ?? r.code : "未執行・" + (actionMessage[r.code] ?? r.code));
}
for (const k of ["jump", "attack", "dodge", "recover"]) {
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
function drawA2() {
  if (!a2Back || !a2Front || !a2Fx || !a2Enemy) return;
  const s = core.snapshot(), a = s.actor, e = s.enemy;
  const b = a2Back.clear(), f = a2Front.clear(), g = a2Fx.clear(), eg = a2Enemy.clear().setDepth(depthRank(e.y, 0) + 0.02);
  const x = 23 * 32, y = 41 * 32, w = 8 * 32, h = 6 * 32, z = 96;
  b.fillStyle(2438701, 0.35).fillRect(x, y, w, h);
  f.fillStyle(7822398, 0.72).fillRect(x, y + h - z, w, z);
  f.fillStyle(9209696, 0.65).fillRect(x, y - z, w, h).lineStyle(3, 15389596, 1).strokeRect(x, y - z, w, h);
  b.fillStyle(1451552, 0.7).fillCircle(a.x, a.y, 10);
  if (a.z > 0) g.lineStyle(2, 7070414, 0.8).strokeCircle(a.x, a.y, 10);
  for (const l of a2World.links) {
    const p = l.from;
    const q = l.to;
    g.lineStyle(2, 7198663, 0.9).strokeCircle(p.x, p.y - (l.fromSurfaceId === "SURF.VS.RAISED.01" ? 96 : 0), 11);
    if (l.fromSurfaceId === a.surfaceId && Math.hypot(a.x - p.x, a.y - p.y) < 80) g.lineStyle(3, 14282667, 1).strokeCircle(q.x, q.y - (l.toSurfaceId === a.surfaceId ? a.z : l.toSurfaceId === "SURF.VS.RAISED.01" ? 96 : 0), 13);
  }
  if (e.hp > 0) {
    b.fillStyle(1386525, 0.7).fillCircle(e.x, e.y, 11);
    eg.fillStyle(e.mode === "windup" ? 15048800 : e.mode === "active" ? 15759449 : 9845558, 1).fillCircle(e.x, e.y - e.z - 18, 15);
    eg.lineStyle(2, 16767137, 1).strokeCircle(e.x, e.y - e.z - 18, 15);
    eg.fillStyle(2170654, 1).fillRect(e.x - 16, e.y - e.z - 40, 32, 5);
    eg.fillStyle(16163959, 1).fillRect(e.x - 16, e.y - e.z - 40, 32 * e.hp / e.maxHp, 5);
    if (e.telegraph) {
      const t = e.telegraph, angle = Math.atan2(t.faceY, t.faceX), half = Math.acos(t.halfAngleCos), o = t.origin;
      g.fillStyle(15748151, lowFx ? 0.12 : 0.25).lineStyle(3, 16758129, 1).beginPath().moveTo(o.x, o.y).arc(o.x, o.y, t.range, angle - half, angle + half, false).closePath().fillPath().strokePath();
    }
  }
  if (a.mode === "attack.active") {
    const p = PROFILE.attack, angle = Math.atan2(a.faceY, a.faceX), half = Math.acos(p.halfAngleCos), y2 = a.y - a.z;
    g.fillStyle(16313009, lowFx ? 0.08 : 0.2).lineStyle(3, 16313009, 1).beginPath().moveTo(a.x, y2).arc(a.x, y2, p.range, angle - half, angle + half, false).closePath().fillPath().strokePath();
  }
  if (a.mode === "dodge") g.lineStyle(2, 10282728, 1).strokeCircle(a.x, a.y - a.z, 17);
  if (a.mode === "stagger") g.lineStyle(2, 16742229, 1).strokeCircle(a.x, a.y - a.z, 19);
}
function updateCombat() {
  const s = core.snapshot(), a = s.actor, e = s.enemy;
  const mode = { free: "可動作", "attack.windup": "起手", "attack.active": "判定中", "attack.recovery": "收招", dodge: "閃避", stagger: "受擊", airborne: "升空", defeated: "倒下", idle: "待機", chase: "接近", windup: "預警起手", active: "判定中", recovery: "收招" };
  $("combat-hud").textContent = (a.z > 0 ? "高度 " + Math.round(a.z) : "地面") + "・" + (mode[a.mode] ?? a.mode) + "｜體力 " + a.hp + "/" + a.maxHp + "｜耐力 " + Math.floor(a.stamina) + "；敵型一 " + (e.hp <= 0 ? "已倒下（不掉寶）" : mode[e.mode] ?? e.mode);
  reflectSave();
}
function initGame() {
  const config = {
    type: Phaser.AUTO,
    parent: "stage",
    width: Math.max(1, stage.clientWidth),
    height: Math.max(1, stage.clientHeight),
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
        this.game.canvas.setAttribute("aria-label", "A2 輕功與戰鬥世界鍵鼠控制區");
        this.game.canvas.addEventListener("pointerdown", () => this.game.canvas.focus({ preventScroll: true }), { passive: true });
        const s = core.groundSnapshot();
        player = this.add.image(s.x, s.y, "atlas", "player").setOrigin(0.5, 1).setDepth(depthRank(s.y, 0) + 0.01);
        cameraAnchor = this.add.image(s.x, s.y, "atlas", "player").setAlpha(0);
        this.cameras.main.setBounds(0, 0, world.width, world.height).centerOn(s.x, s.y).startFollow(cameraAnchor, true, 0.18, 0.18);
        a2Back = this.add.graphics().setDepth(-900);
        a2Enemy = this.add.graphics().setDepth(9e3);
        a2Front = this.add.graphics().setDepth(1e4);
        a2Fx = this.add.graphics().setDepth(3e4);
        drawA2();
        cache = new ChunkCoordinator(new Set(world.chunks.map((c) => c.id)), loadChunk, destroyChunk);
        syncChunks(true);
        showSnapshot(s);
        updateHud(s);
        updateCombat();
        sceneReady = true;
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
          const a = core.snapshot();
          if (a.events.length) {
            for (const e of a.events) {
              eventHistory.push({ ...e, tick: a.tick });
              if (eventHistory.length > 200) eventHistory.shift();
              if (e.type === "hit") mark(e.source === "player" ? "命中敵型一（樣板）" : "受擊・體力下降");
              else if (e.type === "dodge-evade") mark("閃避成功");
              else if (e.type === "jump-land") mark("安全落地");
              else if (e.type === "jump-fallback") mark("落點不安全・已回上一支撐點");
              else if (String(e.type) === "cross-height-rejected") mark("跨高度命中拒絕・敵未受傷");
              else if (e.type === "defeated" && e.source === "player") mark("倒下・按退路 R 回上個安全點");
            }
          }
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
root.a2Probe = Object.freeze({
  summary: () => {
    const s = core.groundSnapshot(), v = visibleMap(s), c = scene?.cameras.main, loc = locationAt(s.x, s.y), m = cache?.summary();
    return {
      version: Phaser.VERSION,
      ready: sceneReady && loaded,
      renderer: game?.renderer.gl ? "WebGL" : game?.renderer.type === Phaser.CANVAS ? "Canvas" : "unknown",
      state: s,
      a2: core.snapshot(),
      lastAction,
      eventHistory: [...eventHistory],
      lowFx,
      location: loc ? { id: loc.id, label: loc.label } : null,
      chunks: { ...m ?? { active: [], pending: [], failed: [], created: 0, destroyed: 0, peak: 0, duplicates: 0, allCount: world.chunks.length }, objects: scene?.children.list.length ?? 0 },
      camera: c ? { scrollX: c.scrollX, scrollY: c.scrollY, width: c.width, height: c.height, playerDepth: player?.depth } : null,
      map: { open: mapOpen, ...mapCamera.summary(), visibleLocationIds: v.locations.map((l) => l.id), visibleWaypointIds: v.waypoints.map((w) => w.id), visiblePins: v.pins.map((p) => p.id), gestureCount: gestures.count() },
      storage: { loaded, revision, writer, status: storageStatus, slot: A2_SLOT },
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
void openStorage(true).then(initGame);
