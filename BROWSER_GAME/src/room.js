"use strict";

import {Floor_Planks} from "./entities/floor_planks.js";
import {Floor_Edge} from "./entities/floor_edge.js";
import {FuseBox} from "./entities/fuse_box.js";
import {Key} from "./entities/key.js";
import {Entrance} from "./entities/entrance.js";
import {Exit} from "./entities/exit.js";
import { STATUS_OF_TILE,EMPTY_TILE_STATUSES,FLOOR_TILE_STATUSES, OBJECT_TILE_STATUSES } from "./types_and_constants/room_data_types.js";


export class Room {
    constructor(player, entrance={x:7, z:0}) {
        const size = 23;
        this.size = size;
        this.objectGrid = Array.from({length:size},() =>
            Array(size).fill(STATUS_OF_TILE.unused)
        );
        this.player = player;
        this.player.objectGrid = this.objectGrid;

        //ROOM OBJECTS
        this.player = player;
        this.player.hasKey = false;
        this.player.objectGrid = this.objectGrid;

        this.fuseBoxes = [];
        this.entrance = {x: entrance.x, z: entrance.z};
        this.exit = null;
        this.floorEdges = [];
        //END ROOM OBJECTS
        
        //FLOOR AND WALLS
        this.floor = Array.from({length:size},() => Array(size).fill(0));
        for (let x = 0; x < size; x++) {
            for (let z = 0; z < size; z++) {
                this.floor[x][z] = new Floor_Planks(x,z);
            }
        }
        //END FLOOR AND WALLS

        this.generateRoom();
        this.generateFloorEdges();

        this.printObjectGridInfo();
    }

    nextRoom() {
        // Use this room's exit as the next room's entrance.
        const entrance = {
            x: this.exit.x,
            z: this.exit.z
        };

        this.player.collisionTracker = {
            colliding: false,
            count: 0,
            lastCollision: null
        };

        // The constructor resets the key, fuse boxes, and enemies.
        // It also places the player at the new entrance.
        return new Room(this.player, entrance);
    }
    //PROCEDURAL GENERATION
    generateRoom(){            
        this.generateEntrance();
        this.generateExit();
        this.generateFuseBoxes();
        this.generateKey();

        this.generatePath();
        this.generateLoop();
        this.generateFalseBranches();
        this.fillHoles();
        this.connectIsolatedPlanks();

        // console.table(this.objectGrid);    
    }
    generateEntrance() {
        const x = this.entrance.x;
        const z = this.entrance.z;
        const last = this.size - 1;

        let frontX = x;
        let frontZ = z;

        if (z === 0) {
            this.entranceWall = 0;
            frontZ = 1;
        }
        else if (z === last) {
            this.entranceWall = 1;
            frontZ = last - 1
        }
        else if (x === 0) {
            this.entranceWall = 2;
            frontX = 1;
        }
        else if (x === last) {
            this.entranceWall = 3;
            frontX = last - 1;
        }

        this.player.position = vec3(x, 0, z);

        // Cancel any unfinished movement from the previous room.
        this.player.moveRemaining = 0;
        this.player.moveDirection = vec3(0, 0, 0);

        this.objectGrid[x][z] = STATUS_OF_TILE.entrance;
        this.objectGrid[frontX][frontZ] = STATUS_OF_TILE.pathway;

        const wallNames = ["back", "front", "left", "right"];

        this.entranceDoor = new Entrance(x,z,wallNames[this.entranceWall]);
    }
    generateExit() {
        const walls = [0, 1, 2, 3];
        walls.splice(walls.indexOf(this.entranceWall), 1);

        this.exitWall = walls[
            Math.floor(Math.random() * walls.length)
        ];

        const start = Math.ceil(this.size / 3);
        const end = Math.floor(2 * this.size / 3) - 1;
        const along = start + Math.floor(Math.random() * (end - start + 1));

        const last = this.size - 1;
        let x, z, frontX, frontZ;

        switch (this.exitWall) {
            case 0:
                x = along;
                z = 0;
                frontX = x;
                frontZ = 1;
                break;
            case 1:
                x = along;
                z = last;
                frontX = x;
                frontZ = last - 1;
                break;
            case 2:
                x = 0;
                z = along;
                frontX = 1;
                frontZ = z;
                break;
            case 3:
                x = last;
                z = along;
                frontX = last - 1;
                frontZ = z;
                break;
        }

        this.exit = {x: x, z: z};

        this.objectGrid[x][z] = STATUS_OF_TILE.exit;
        this.objectGrid[frontX][frontZ] = STATUS_OF_TILE.pathway;

        const wallNames = ["back", "front", "left", "right"];

        this.exitDoor = new Exit(x,z,wallNames[this.exitWall]);
    }
    generateFuseBoxes() {
        this.fuseBoxes = [];

        const last = this.size - 1;
        const start = Math.ceil(this.size / 3);
        const end = Math.floor(2 * this.size / 3) - 1;

        // Wall numbers: 0 = back, 1 = front, 2 = left, 3 = right
        const walls = [0, 1, 2, 3].filter(wall =>
            wall !== this.entranceWall &&
            wall !== this.exitWall
        );

        for (const wall of walls) {
            const along = start + Math.floor(
                Math.random() * (end - start + 1)
            );

            let x, z, frontX, frontZ;

            switch (wall) {
                case 0: // Back
                    x = along;
                    z = 0;
                    frontX = x;
                    frontZ = 1;
                    break;

                case 1: // Front
                    x = along;
                    z = last;
                    frontX = x;
                    frontZ = last - 1;
                    break;

                case 2: // Left
                    x = 0;
                    z = along;
                    frontX = 1;
                    frontZ = z;
                    break;

                case 3: // Right
                    x = last;
                    z = along;
                    frontX = last - 1;
                    frontZ = z;
                    break;
            }

            const wallNames = ["back", "front", "left", "right"];
            this.fuseBoxes.push(new FuseBox(x, z, wallNames[wall]));

            this.objectGrid[x][z] = STATUS_OF_TILE.fuseBox;
            this.objectGrid[frontX][frontZ] = STATUS_OF_TILE.pathway;
        }
    }
    generateKey() {
        const available = [];
        const minDistance = 14;

        for (let x = 1; x < this.size - 1; x++) {
            for (let z = 1; z < this.size - 1; z++) {
                const type = this.objectGrid[x][z];

                const distance =
                    Math.abs(x - this.entrance.x) +
                    Math.abs(z - this.entrance.z);

                if (EMPTY_TILE_STATUSES.has(type) &&
                    distance >= minDistance) {
                    available.push({x: x, z: z});
                }
            }
        }

        if (available.length === 0) {
            this.key = null;
            this.keyEntity = null;
            return;
        }

        const index = Math.floor(Math.random() * available.length);
        this.key = available[index];
        this.keyEntity = new Key(this.key.x, this.key.z);

        this.objectGrid[this.key.x][this.key.z] = STATUS_OF_TILE.key;
    }
    generatePath() {
        const last = this.size - 1;

        const randomInt = (min, max) =>
            min + Math.floor(Math.random() * (max - min + 1));

        // Keep waypoints toward the outer part of each quadrant.
        const lowMin = 2;
        const lowMax = Math.floor((this.size - 1) / 3);
        const highMin = last - lowMax;
        const highMax = last - lowMin;

        const waypoints = [
            {x: randomInt(lowMin, lowMax),
            z: randomInt(lowMin, lowMax)},

            {x: randomInt(highMin, highMax),
            z: randomInt(lowMin, lowMax)},

            {x: randomInt(highMin, highMax),
            z: randomInt(highMin, highMax)},

            {x: randomInt(lowMin, lowMax),
            z: randomInt(highMin, highMax)}
        ];

        // Randomly choose the direction around the room.
        if (Math.random() < 0.5) {
            waypoints.reverse();
        }

        // Randomly choose which quadrant starts the route.
        const first = randomInt(0, waypoints.length - 1);
        const ordered = waypoints.slice(first).concat(
            waypoints.slice(0, first)
        );

        const mainPath = [];

        // Connect two interior points using short runs and turns.
        const connect = (start, end, recordMainPath = false) => {
            let x = start.x;
            let z = start.z;
            let moveX = Math.random() < 0.5;

            const markTile = () => {
                const type = this.objectGrid[x][z];

                // Preserve important object markers.
                if (!OBJECT_TILE_STATUSES.has(type)) {
                    this.objectGrid[x][z] = STATUS_OF_TILE.pathway;
                }

                if (recordMainPath) {
                    mainPath.push({x: x, z: z});
                }
            };

            markTile();

            while (x !== end.x || z !== end.z) {
                // If one axis is finished, use the other.
                if (x === end.x) {
                    moveX = false;
                }
                else if (z === end.z) {
                    moveX = true;
                }

                const remaining = moveX
                    ? Math.abs(end.x - x)
                    : Math.abs(end.z - z);

                const steps = Math.min(randomInt(1, 3), remaining);

                for (let i = 0; i < steps; i++) {
                    if (moveX) {
                        x += Math.sign(end.x - x);
                    }
                    else {
                        z += Math.sign(end.z - z);
                    }

                    markTile();
                }

                // Try the other axis for the next run.
                moveX = !moveX;
            }
        };

        // Build one main route through all four quadrants.
        // Leave the last-to-first connection out.
        for (let i = 0; i < ordered.length - 1; i++) {
            connect(ordered[i], ordered[i + 1], true);
        }

        // Connect each important object to the main route.
        for (let x = 0; x < this.size; x++) {
            for (let z = 0; z < this.size; z++) {
                const type = this.objectGrid[x][z];

                if (!OBJECT_TILE_STATUSES.has(type)) {
                    continue;
                }

                // Use the interior tile in front of the object.
                const start = {x: x, z: z};

                if (z === 0) {
                    start.z = 1;
                }
                else if (z === last) {
                    start.z = last - 1;
                }
                else if (x === 0) {
                    start.x = 1;
                }
                else if (x === last) {
                    start.x = last - 1;
                }

                // Find the closest main-route tile.
                let nearest = mainPath[0];
                let bestDistance = Infinity;

                for (const tile of mainPath) {
                    const distance =
                        Math.abs(tile.x - start.x) +
                        Math.abs(tile.z - start.z);

                    if (distance < bestDistance) {
                        bestDistance = distance;
                        nearest = tile;
                    }
                }

                connect(start, nearest);
            }
        }
    }
    generateLoop() {
        const directions = [
            {x: 1, z: 0},
            {x: -1, z: 0},
            {x: 0, z: 1},
            {x: 0, z: -1}
        ];

        const inside = (x, z) =>
            x >= 1 && x < this.size - 1 &&
            z >= 1 && z < this.size - 1;

        const isPath = (x, z) => {
            const type = this.objectGrid[x][z];
            return type === STATUS_OF_TILE.pathway ||
                type === STATUS_OF_TILE.key;
        };

        const isUnused = (x, z) => {
            const type = this.objectGrid[x][z];
            return EMPTY_TILE_STATUSES.has(type);
        };

        const makeGrid = () =>
            Array.from({length: this.size}, () =>
                Array(this.size).fill(-1)
            );

        const minSeparation = Math.max(3, Math.floor(this.size / 3));
        const minSaving = Math.max(4, Math.floor(this.size / 3));

        let bestConnection = null;
        let bestSaving = -1;

        for (let x = 1; x < this.size - 1; x++) {
            for (let z = 1; z < this.size - 1; z++) {
                if (!isPath(x, z)) continue;

                const start = {x, z};

                // Measure walking distances along existing paths.
                const walking = makeGrid();
                const queue = [start];
                walking[x][z] = 0;

                for (let head = 0; head < queue.length; head++) {
                    const current = queue[head];

                    for (const direction of directions) {
                        const nx = current.x + direction.x;
                        const nz = current.z + direction.z;

                        if (!inside(nx, nz)) continue;
                        if (!isPath(nx, nz)) continue;
                        if (walking[nx][nz] !== -1) continue;

                        walking[nx][nz] =
                            walking[current.x][current.z] + 1;

                        queue.push({x: nx, z: nz});
                    }
                }

                // Search for a new connection through unused tiles.
                const distance = makeGrid();
                const parent = Array.from({length: this.size}, () =>
                    Array(this.size).fill(null)
                );

                const search = [start];
                distance[x][z] = 0;

                for (let head = 0; head < search.length; head++) {
                    const current = search[head];

                    // Shuffle directions to vary the route's bends.
                    const choices = directions.slice();

                    for (let i = choices.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1));
                        [choices[i], choices[j]] = [choices[j], choices[i]];
                    }

                    for (const direction of choices) {
                        const nx = current.x + direction.x;
                        const nz = current.z + direction.z;

                        if (!inside(nx, nz)) continue;
                        if (distance[nx][nz] !== -1) continue;
                        if (!isUnused(nx, nz) && !isPath(nx, nz)) continue;

                        distance[nx][nz] =
                            distance[current.x][current.z] + 1;

                        parent[nx][nz] = current;

                        if (isUnused(nx, nz)) {
                            search.push({x: nx, z: nz});
                            continue;
                        }

                        // Reached another existing path.
                        // Do not search through it.
                        const separation =
                            Math.abs(nx - x) + Math.abs(nz - z);

                        if (separation < minSeparation) continue;
                        if (walking[nx][nz] === -1) continue;

                        const saving =
                            walking[nx][nz] - distance[nx][nz];

                        if (saving < minSaving || saving <= bestSaving) {
                            continue;
                        }

                        // Reconstruct the proposed connection.
                        const route = [];
                        let tile = {x: nx, z: nz};

                        while (tile !== null) {
                            route.push(tile);
                            tile = parent[tile.x][tile.z];
                        }

                        // Require movement on both axes: no straight line.
                        let usesX = false;
                        let usesZ = false;

                        for (let i = 1; i < route.length; i++) {
                            if (route[i].x !== route[i - 1].x) usesX = true;
                            if (route[i].z !== route[i - 1].z) usesZ = true;
                        }

                        if (!usesX || !usesZ) continue;

                        bestSaving = saving;
                        bestConnection = route;
                    }
                }
            }
        }

        if (bestConnection === null) {
            return false;
        }

        // Draw only the new connecting path.
        for (const tile of bestConnection) {
            if (isUnused(tile.x, tile.z)) {
                this.objectGrid[tile.x][tile.z] = STATUS_OF_TILE.pathway;
            }
        }

        return true;
    }
    generateFalseBranches(count=3) {
        const directions = [
            {x: 1, z: 0},
            {x: -1, z: 0},
            {x: 0, z: 1},
            {x: 0, z: -1}
        ];

        const inside = (x, z) =>
            x >= 1 && x < this.size - 1 &&
            z >= 1 && z < this.size - 1;

        const isFloor = (x, z) => {
            const type = this.objectGrid[x][z];
            return FLOOR_TILE_STATUSES.has(type);
        };

        // Require at least 18 unused tiles in the surrounding 5x5 area.
        const minOpenSpace = 18;

        const openSpace = Array.from({length: this.size}, () =>
            Array(this.size).fill(0)
        );

        // Measure gaps before adding branches.
        for (let x = 1; x < this.size - 1; x++) {
            for (let z = 1; z < this.size - 1; z++) {
                for (let dx = -2; dx <= 2; dx++) {
                    for (let dz = -2; dz <= 2; dz++) {
                        const nx = x + dx;
                        const nz = z + dz;

                        if (!inside(nx, nz)) continue;

                        const type = this.objectGrid[nx][nz];

                        if (EMPTY_TILE_STATUSES.has(type)) {
                            openSpace[x][z]++;
                        }
                    }
                }
            }
        }

        // Branches start from existing paths.
        const starts = [];

        for (let x = 1; x < this.size - 1; x++) {
            for (let z = 1; z < this.size - 1; z++) {
                if (this.objectGrid[x][z] === STATUS_OF_TILE.pathway) {
                    starts.push({x, z});
                }
            }
        }

        if (starts.length === 0) return 0;

        let created = 0;

        for (let attempt = 0; attempt < 100 && created < count; attempt++) {
            let current = starts[
                Math.floor(Math.random() * starts.length)
            ];

            const targetLength = 4 + Math.floor(Math.random() * 4);
            const branch = [];

            for (let step = 0; step < targetLength; step++) {
                const choices = [];

                for (const direction of directions) {
                    const x = current.x + direction.x;
                    const z = current.z + direction.z;

                    if (!inside(x, z)) continue;

                    const type = this.objectGrid[x][z];

                    if (!EMPTY_TILE_STATUSES.has(type)) continue;
                    if (openSpace[x][z] < minOpenSpace) continue;

                    // Only the previous tile may touch the new tile.
                    let floorNeighbors = 0;

                    for (const neighbor of directions) {
                        if (isFloor(x + neighbor.x, z + neighbor.z)) {
                            floorNeighbors++;
                        }
                    }

                    if (floorNeighbors === 1) {
                        choices.push({x, z, original: type});
                    }
                }

                if (choices.length === 0) break;

                const next = choices[
                    Math.floor(Math.random() * choices.length)
                ];

                this.objectGrid[next.x][next.z] = STATUS_OF_TILE.pathway;
                branch.push(next);
                current = next;
            }

            if (branch.length >= 4) {
                created++;
            }
            else {
                // Undo branches shorter than 4 tiles.
                for (const tile of branch) {
                    this.objectGrid[tile.x][tile.z] = tile.original;
                }
            }
        }

        return created;
    }
    fillHoles(percentFilled=0.7) {
        for (let x = 0; x < this.size; x++) {
            for (let z = 0; z < this.size; z++) {
                const type = this.objectGrid[x][z];

                if (!EMPTY_TILE_STATUSES.has(type)) continue;

                if (Math.random() <  percentFilled) {
                    this.objectGrid[x][z] = STATUS_OF_TILE.pathway;
                }
                else {
                    this.objectGrid[x][z] = STATUS_OF_TILE.hole;
                }
            }
        }
    }
    connectIsolatedPlanks() {
        const directions = [
            {x: 1, z: 0},
            {x: -1, z: 0},
            {x: 0, z: 1},
            {x: 0, z: -1}
        ];

        const inside = (x, z) =>
            x >= 0 && x < this.size &&
            z >= 0 && z < this.size;

        const isFloor = (x, z) => {
            const type = this.objectGrid[x][z];
            return FLOOR_TILE_STATUSES.has(type);
        };

        const makeVisited = () =>
            Array.from({length: this.size}, () =>
                Array(this.size).fill(false)
            );

        // Collect all floor tiles connected to a starting tile.
        const collectGroup = (start, visited) => {
            const group = [start];
            visited[start.x][start.z] = true;

            for (let head = 0; head < group.length; head++) {
                const current = group[head];

                for (const direction of directions) {
                    const x = current.x + direction.x;
                    const z = current.z + direction.z;

                    if (!inside(x, z)) continue;
                    if (visited[x][z] || !isFloor(x, z)) continue;

                    visited[x][z] = true;
                    group.push({x, z});
                }
            }

            return group;
        };

        // Find the largest existing floor group.
        const visited = makeVisited();
        let mainGroup = [];

        for (let x = 0; x < this.size; x++) {
            for (let z = 0; z < this.size; z++) {
                if (visited[x][z] || !isFloor(x, z)) continue;

                const group = collectGroup({x, z}, visited);

                if (group.length > mainGroup.length) {
                    mainGroup = group;
                }
            }
        }

        if (mainGroup.length === 0) return;

        const root = mainGroup[0];

        while (true) {
            const searched = makeVisited();
            const parent = Array.from({length: this.size}, () =>
                Array(this.size).fill(null)
            );

            // Search outward from every tile in the main group.
            const queue = mainGroup.slice();

            for (const tile of mainGroup) {
                searched[tile.x][tile.z] = true;
            }

            let target = null;

            for (let head = 0; head < queue.length && target === null; head++) {
                const current = queue[head];

                for (const direction of directions) {
                    const x = current.x + direction.x;
                    const z = current.z + direction.z;

                    if (!inside(x, z) || searched[x][z]) continue;

                    const type = this.objectGrid[x][z];

                    // Cross holes, but leave other tile types untouched.
                    if (!isFloor(x, z) && !EMPTY_TILE_STATUSES.has(type)) {
                        continue;
                    }

                    searched[x][z] = true;
                    parent[x][z] = current;

                    if (isFloor(x, z)) {
                        target = {x, z};
                        break;
                    }

                    queue.push({x, z});
                }
            }

            // No disconnected floor remains reachable through holes.
            if (target === null) break;

            // Follow the connection back to the main group.
            let tile = target;

            while (tile !== null) {
                if (!isFloor(tile.x, tile.z)) {
                    this.objectGrid[tile.x][tile.z] = STATUS_OF_TILE.pathway;
                }

                tile = parent[tile.x][tile.z];
            }

            // Include the newly connected island in the main group.
            mainGroup = collectGroup(root, makeVisited());
        }
    }

    //helper functions
    isOpen(x,z){
        return this.objectGrid[x][z] === STATUS_OF_TILE.pathway;
    }
    generateFloorEdges() {
        this.floorEdgesDirty = true;
        this.floorEdges = [];

        const last = this.size - 1;

        const directions = [
            {dx: 1, dz: 0},
            {dx: -1, dz: 0},
            {dx: 0, dz: 1},
            {dx: 0, dz: -1}
        ];

        for (let x = 0; x < this.size; x++) {
            for (let z = 0; z < this.size; z++) {
                const type = this.objectGrid[x][z];

                // Missing boundary tiles get wood coming FROM the wall.
                if (EMPTY_TILE_STATUSES.has(type)) {
                    if (x === 0) {
                        this.floorEdges.push(
                            new Floor_Edge(-1, z, 1, 0)
                        );
                    }

                    if (x === last) {
                        this.floorEdges.push(
                            new Floor_Edge(this.size, z, -1, 0)
                        );
                    }

                    if (z === 0) {
                        this.floorEdges.push(
                            new Floor_Edge(x, -1, 0, 1)
                        );
                    }

                    if (z === last) {
                        this.floorEdges.push(
                            new Floor_Edge(x, this.size, 0, -1)
                        );
                    }

                    continue;
                }

                if (!FLOOR_TILE_STATUSES.has(type)) {
                    continue;
                }

                // Existing floor gets broken edges beside interior holes.
                for (const direction of directions) {
                    const nx = x + direction.dx;
                    const nz = z + direction.dz;

                    // Do not extend floor tiles toward the outside walls.
                    if (nx < 0 || nx >= this.size ||
                        nz < 0 || nz >= this.size) {
                        continue;
                    }

                    if (EMPTY_TILE_STATUSES.has(this.objectGrid[nx][nz])) {
                        this.floorEdges.push(
                            new Floor_Edge(
                                x,
                                z,
                                direction.dx,
                                direction.dz
                            )
                        );
                    }
                }
            }
        }
    }

    //rendering functions
    render(renderer) {
        // Upload once, or rebuild if the room's edges changed.
        if (this.floorEdgesDirty) {
            if (this.floorEdgeMesh) {
                renderer.gl.deleteBuffer(this.floorEdgeMesh.buffer);
            }

            this.floorEdgeMesh = renderer.createFloorEdgeMesh(
                this.floorEdges
            );

            this.floorEdgesDirty = false;
        }
        this.renderFloorPlanks(renderer);

        
        if (this.player.hasKey) {
            this.keyEntity.renderOnWaist(
                renderer,
                this.player.buildModelMatrix()
            );
        } else {
            this.keyEntity.render(renderer);
        }
    

        if (this.floorEdgeMesh) {
            renderer.drawFloorEdgeMesh(this.floorEdgeMesh);
        }

        this.renderWalls(renderer);
        this.renderOutsideWalls(renderer);
        this.drawBaseboards(renderer);
        for (const fuseBox of this.fuseBoxes) {
            fuseBox.render(renderer);
        }
        this.entranceDoor.render(renderer);
        this.exitDoor.render(renderer);
    }
    renderFloorPlanks(renderer) {
        const hasFloor = (x, z) => {
            if (x < 0 || x >= this.size ||
                z < 0 || z >= this.size) {
                return false;
            }

            const type = this.objectGrid[x][z];
            return FLOOR_TILE_STATUSES.has(type);
        };

        for (let x = 0; x < this.size; x++) {
            for (let z = 0; z < this.size; z++) {
                if (!hasFloor(x, z)) continue;
                this.floor[x][z].render(renderer);
            }
        }
    }
    renderWalls(renderer) {
        const top = 20;
        const bottom = -4;
        const height = top - bottom;
        const centerY = (top + bottom) / 2;
        const center = (this.size - 1) / 2;
        const gap = 0;
        const min = -0.5 - gap;
        const max = this.size - 0.5 + gap;
        const wallLength = this.size + 2 * gap;
        const textureSize = 4;
        const color = vec4(1, 1, 1, 1);

        // width and depth refer to the square before rotation.
        const drawWall = (x, z, rotation, width, depth) => {
            let wallMatrix = translate(x, centerY, z);
            wallMatrix = mult(wallMatrix, rotation);
            wallMatrix = mult(wallMatrix, scale(width, 1, depth));

            renderer.drawSquare(
                wallMatrix,
                color,
                true,
                8,
                0.01,
                false,
                vec4(1, 1, 1, 1),
                renderer.textures.wall,
                vec2(width / textureSize, depth / textureSize)
            );
        };

        drawWall(center, min, rotateX(90), wallLength, height);
        drawWall(center, max, rotateX(-90), wallLength, height);
        drawWall(min, center, rotateZ(-90), height, wallLength);
        drawWall(max, center, rotateZ(90), height, wallLength);
    }
    renderOutsideWalls(renderer) {
        const gl = renderer.gl;

        const top = 0;
        const bottom = -6;
        const height = top - bottom;
        const centerY = (top + bottom) / 2;

        // Small offset keeps the exterior from overlapping
        // the interior walls and floor edges.
        const outwardOffset = 0;
        const center = (this.size - 1) / 2;
        const min = -0.5 - outwardOffset;
        const max = this.size - 0.5 + outwardOffset;
        const wallLength = max - min;
        const textureSize = 4;

        gl.disable(gl.CULL_FACE);

        const drawWall = (x, z, angle) => {
            let modelMatrix = translate(x, centerY, z);

            modelMatrix = mult(modelMatrix, rotateY(angle));
            modelMatrix = mult(modelMatrix, rotateX(90));

            modelMatrix = mult(
                modelMatrix,
                scale(wallLength, 1, height)
            );

            renderer.drawSquare(
                modelMatrix,
                vec4(1, 1, 1, 1),
                true,
                8,
                0,
                false,
                vec4(1, 1, 1, 1),
                renderer.textures.bricks,
                vec2(
                    wallLength / textureSize,
                    height / textureSize
                )
            );
        };

        //drawWall(center, min, 0);
        drawWall(center, max, 180);
        //drawWall(min, center, 90);
        drawWall(max, center, -90);

        gl.enable(gl.CULL_FACE);
    }
    drawBaseboards(renderer) {
        const min = -0.5;
        const max = this.size - 0.5;

        const frontHeight = 0.2;
        const bevelHeight = 0.1;
        const depth = 0.02;

        const pillarWidth = 0.02;
        const pillarHeight = 20; // Same height as the walls.

        const textureSize = 1;
        const color = vec4(1, 1, 1, 1);
        const texture = renderer.textures.trim;

        // Draw a stretched square.
        const drawRectangle = (parent, position, rotation, width, height) => {
            let modelMatrix = mult(
                parent,
                translate(position[0], position[1], position[2])
            );

            modelMatrix = mult(modelMatrix, rotation);
            modelMatrix = mult(modelMatrix, scale(width, 1, height));

            renderer.drawSquare(
                modelMatrix,
                color,
                true,
                24,
                0.12,
                false,
                color,
                texture,
                vec2(width / textureSize, height / textureSize)
            );
        };

        // Draw a right triangle to fill a beveled end.
        const drawTriangle = (parent, position, rotation, width, height) => {
            let modelMatrix = mult(
                parent,
                translate(position[0], position[1], position[2])
            );

            modelMatrix = mult(modelMatrix, rotation);
            modelMatrix = mult(modelMatrix, scale(width, 1, height));

            renderer.drawRightTriangle(
                modelMatrix,
                color,
                true,
                24,
                0.12,
                texture,
                vec2(width / textureSize, height / textureSize)
            );
        };

        // Both baseboards start at the edge of the corner pillar.
        const start = min + pillarWidth;
        const length = max - start;
        const center = (start + max) / 2;

        const bevelLength = Math.hypot(depth, bevelHeight);
        const bevelAngle = Math.atan2(bevelHeight, depth) * 180 / Math.PI;

        const drawBaseboard = (position, angle) => {
            const parent = mult(
                translate(position[0], position[1], position[2]),
                rotateY(angle)
            );

            // Front facing into the room.
            drawRectangle(
                parent,
                vec3(0, frontHeight / 2, depth),
                rotateX(90),
                length,
                frontHeight
            );

            // Beveled top, rising toward the wall.
            drawRectangle(
                parent,
                vec3(0, frontHeight + bevelHeight / 2, depth / 2),
                rotateX(bevelAngle),
                length,
                bevelLength
            );

            // Bottom, visible through missing floorboards.
            drawRectangle(
                parent,
                vec3(0, 0, depth / 2),
                rotateX(180),
                length,
                depth
            );

            // Rectangular portion of each end.
            drawRectangle(
                parent,
                vec3(length / 2, frontHeight / 2, depth / 2),
                rotateZ(-90),
                frontHeight,
                depth
            );

            drawRectangle(
                parent,
                vec3(-length / 2, frontHeight / 2, depth / 2),
                rotateZ(90),
                frontHeight,
                depth
            );

            // Triangular portion of each end.
            drawTriangle(
                parent,
                vec3(length / 2, frontHeight + bevelHeight / 2, depth / 2),
                mult(rotateZ(90), rotateX(180)),
                bevelHeight,
                depth
            );

            drawTriangle(
                parent,
                vec3(-length / 2, frontHeight + bevelHeight / 2, depth / 2),
                mult(rotateY(-90), rotateX(90)),
                depth,
                bevelHeight
            );

            // No face against the wall.
        };

        // Baseboards on only the -Z and -X walls.
        drawBaseboard(vec3(center, 0, min), 0);
        drawBaseboard(vec3(min, 0, center), 90);

        // Corner pillar: only the two room-facing sides, top, and bottom.
        const pillarCenter = min + pillarWidth / 2;
        const parent = mat4();

        drawRectangle(
            parent,
            vec3(pillarCenter, pillarHeight / 2, min + pillarWidth),
            mult(rotateX(90), rotateY(90)),
            pillarHeight,
            pillarWidth
        );

        drawRectangle(
            parent,
            vec3(min + pillarWidth, pillarHeight / 2, pillarCenter),
            rotateZ(-90),
            pillarHeight,
            pillarWidth
        );
    }

    // Reason: For both debugging, and for getting info when doing the presentation
    printObjectGridInfo() {
        // Print out the generic table display each cells value
        console.table(this.objectGrid);

        // Print out the important item's locations
        console.log(`Entrance: (x: ${this.entrance.x}, y: ${this.entrance.z})`);
        console.log(`Key: (x: ${this.key.x}, y: ${this.key.z})`);
        console.log(`Exit: (x: ${this.exit.x}, y: ${this.exit.z})`)
    }
}