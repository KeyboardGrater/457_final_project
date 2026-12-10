"use strict";

export const cone_vertices = [];
export const cone_normals = [];
export const cone_texCoords = [];

const segments = 64;
const bottomRadius = 0.5;
const topRadius = 0.3;
const height = 1;

// Outward normals tilt upward because the cone narrows at the top.
const slope = (bottomRadius - topRadius) / height;
const normalLength = Math.sqrt(1 + slope * slope);

for (let i = 0; i < segments; i++) {
    const u0 = i / segments;
    const u1 = (i + 1) / segments;

    const angle0 = u0 * 2 * Math.PI;
    const angle1 = i == segments - 1 ? 0 : u1 * 2 * Math.PI;

    const a = conePoint(angle0, bottomRadius, -height / 2);
    const b = conePoint(angle0, topRadius, height / 2);
    const c = conePoint(angle1, topRadius, height / 2);
    const d = conePoint(angle1, bottomRadius, -height / 2);

    const normal0 = sideNormal(angle0);
    const normal1 = sideNormal(angle1);

    // Curved side: bottom is V = 0, top is V = 1.
    addTriangle(
        a, b, c,
        normal0, normal0, normal1,
        vec2(u0, 0), vec2(u0, 1), vec2(u1, 1)
    );

    addTriangle(
        a, c, d,
        normal0, normal1, normal1,
        vec2(u0, 0), vec2(u1, 1), vec2(u1, 0)
    );
}

// Flat top and bottom, with circular texture mapping.
for (let i = 0; i < segments; i++) {
    const angle0 = (i / segments) * 2 * Math.PI;
    const angle1 = i == segments - 1
        ? 0
        : ((i + 1) / segments) * 2 * Math.PI;

    const top0 = conePoint(angle0, topRadius, height / 2);
    const top1 = conePoint(angle1, topRadius, height / 2);
    const bottom0 = conePoint(angle0, bottomRadius, -height / 2);
    const bottom1 = conePoint(angle1, bottomRadius, -height / 2);

    const up = vec3(0, 1, 0);
    const down = vec3(0, -1, 0);

    addTriangle(
        vec3(0, height / 2, 0), top1, top0,
        up, up, up,
        vec2(0.5, 0.5),
        capUV(top1, topRadius),
        capUV(top0, topRadius)
    );

    addTriangle(
        vec3(0, -height / 2, 0), bottom0, bottom1,
        down, down, down,
        vec2(0.5, 0.5),
        capUV(bottom0, bottomRadius),
        capUV(bottom1, bottomRadius)
    );
}

function conePoint(angle, radius, y) {
    return vec3(
        radius * Math.cos(angle),
        y,
        radius * Math.sin(angle)
    );
}

function sideNormal(angle) {
    return vec3(
        Math.cos(angle) / normalLength,
        slope / normalLength,
        Math.sin(angle) / normalLength
    );
}

function capUV(point, radius) {
    return vec2(
        0.5 + point[0] / (2 * radius),
        0.5 + point[2] / (2 * radius)
    );
}

function addTriangle(a, b, c, normalA, normalB, normalC, uvA, uvB, uvC) {
    cone_vertices.push(a, b, c);
    cone_normals.push(normalA, normalB, normalC);
    cone_texCoords.push(uvA, uvB, uvC);
}