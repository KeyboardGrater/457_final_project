"use strict";

import { STATUS_OF_TILE } from "./types_and_constants/room_data_types.js";

export function handleInteractions(player, room, input) {
    if (!input.interactPressed) return;

    // Consume the press so it only triggers once.
    input.interactPressed = false;

    const playerX = player.position[0];
    const playerZ = player.position[2];

    // Only interact when fully on a tile.
    if (!Number.isInteger(playerX) || !Number.isInteger(playerZ)) return;

    // Interact with the exit.
    const exitDistance =
        Math.abs(playerX - room.exit.x) +
        Math.abs(playerZ - room.exit.z);

    if (exitDistance === 0) {
        const bothFusesActive =
            room.fuseBoxes.length === 2 &&
            room.fuseBoxes.every(fuseBox => fuseBox.active);

        if (player.hasKey && bothFusesActive) {
            return "nextRoom";
        }

        // The exit is still locked.
        return;
    }

    // Turn on a nearby fuse box.
    for (const fuseBox of room.fuseBoxes) {
        if (fuseBox.active) continue;

        const distance =
            Math.abs(playerX - fuseBox.position[0]) +
            Math.abs(playerZ - fuseBox.position[2]);

        if (distance === 0) {
            fuseBox.turnOn();
            return;
        }
    }

    const key = room.keyEntity;

    // Only pick up the key if it has not been collected.
    if (!key || player.hasKey) return;

    // Allow pickup on the key's tile or one tile away.
    const distance =
        Math.abs(playerX - key.position[0]) +
        Math.abs(playerZ - key.position[2]);

    if (distance !== 0) return;

    room.objectGrid[key.position[0]][key.position[2]] = STATUS_OF_TILE.pathway;
    player.hasKey = true;
}