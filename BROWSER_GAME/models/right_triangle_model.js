"use strict";

export const right_triangle_vertices = [];

const depth = 4;

const a = vec3(-0.5, 0, 0.5);
const b = vec3(0.5, 0, 0.5);
const c = vec3(-0.5, 0, -0.5);

divideTriangle(a, b, c, depth);

export const right_triangle_texCoords = right_triangle_vertices.map(vertex =>
    vec2(vertex[0] + 0.5, 0.5 - vertex[2])
);

function divideTriangle(a, b, c, depth) {
    if (depth === 0) {
        right_triangle_vertices.push(a, b, c);
        return;
    }

    const ab = midpoint(a, b);
    const bc = midpoint(b, c);
    const ca = midpoint(c, a);

    divideTriangle(a, ab, ca, depth - 1);
    divideTriangle(ab, b, bc, depth - 1);
    divideTriangle(ca, bc, c, depth - 1);
    divideTriangle(ab, bc, ca, depth - 1);
}

function midpoint(a, b) {
    return vec3(
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        (a[2] + b[2]) / 2
    );
}