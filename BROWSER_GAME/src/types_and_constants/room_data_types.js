export const STATUS_OF_TILE = Object.freeze({
    entrance: "entrance",
    exit: "exit",
    fuseBox: "fuse box",
    key: "key",
    pathway: "pathway",
    hole: "hole",
    furniture: "furniture",
    unused: "unused",
});

export const EMPTY_TILE_STATUSES = new Set([
    STATUS_OF_TILE.unused,
    STATUS_OF_TILE.hole
]);

export const FLOOR_TILE_STATUSES = new Set([
    STATUS_OF_TILE.pathway,
    STATUS_OF_TILE.entrance,
    STATUS_OF_TILE.exit,
    STATUS_OF_TILE.fuseBox,
    STATUS_OF_TILE.key
]);

export const OBJECT_TILE_STATUSES = new Set([
    STATUS_OF_TILE.entrance,
    STATUS_OF_TILE.exit,
    STATUS_OF_TILE.fuseBox,
    STATUS_OF_TILE.key
]);


