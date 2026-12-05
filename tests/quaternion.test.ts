import { describe, expect, it } from "vitest";

import { cartesian3, quaternion } from "../src";

const X = { x: 1, y: 0, z: 0 };
const Y = { x: 0, y: 1, z: 0 };
const Z = { x: 0, y: 0, z: 1 };
const QUARTER = Math.PI / 2;

describe("quaternion", () => {
    it("defaults to the identity rotation", () => {
        expect(quaternion.create()).toEqual({ x: 0, y: 0, z: 0, w: 1 });
        expect(quaternion.identity({ x: 9, y: 9, z: 9, w: 9 })).toEqual({ x: 0, y: 0, z: 0, w: 1 });
        expect(quaternion.rotate(quaternion.create(), { x: 1, y: 2, z: 3 })).toEqual({ x: 1, y: 2, z: 3 });
    });

    it("rotates right-handed around an axis", () => {
        const aroundZ = quaternion.fromAxisAngleRadians(Z, QUARTER);
        const aroundX = quaternion.fromAxisAngleRadians(X, QUARTER);

        expect(cartesian3.equals(quaternion.rotate(aroundZ, X), Y, 1e-15)).toBe(true);
        expect(cartesian3.equals(quaternion.rotate(aroundX, Y), Z, 1e-15)).toBe(true);
    });

    it("accepts an axis that is not a unit vector, and a zero axis", () => {
        const long = quaternion.fromAxisAngleRadians({ x: 0, y: 0, z: 25 }, QUARTER);

        expect(quaternion.equals(long, quaternion.fromAxisAngleRadians(Z, QUARTER), 1e-15)).toBe(true);
        expect(quaternion.fromAxisAngleRadians({ x: 0, y: 0, z: 0 }, 1)).toEqual({ x: 0, y: 0, z: 0, w: 1 });
    });

    it("composes with the rotation on the right applied first", () => {
        const aroundZ = quaternion.fromAxisAngleRadians(Z, QUARTER);
        const aroundX = quaternion.fromAxisAngleRadians(X, QUARTER);
        const v = { x: 1, y: 2, z: 3 };

        const composed = quaternion.rotate(quaternion.multiply(aroundZ, aroundX), v);
        const sequential = quaternion.rotate(aroundZ, quaternion.rotate(aroundX, v));

        expect(cartesian3.equals(composed, sequential, 1e-14)).toBe(true);
    });

    it("accepts an operand as the target of a product", () => {
        const a = quaternion.fromAxisAngleRadians(Z, 0.3);
        const b = quaternion.fromAxisAngleRadians(X, 0.7);
        const expected = quaternion.multiply(a, b);

        quaternion.multiply(a, b, a);
        expect(quaternion.equals(a, expected, 0)).toBe(true);
    });

    it("builds yaw, pitch and roll as qz * qy * qx", () => {
        const yaw = 0.4;
        const pitch = -0.2;
        const roll = 1.1;
        const expected = quaternion.multiply(
            quaternion.fromAxisAngleRadians(Z, yaw),
            quaternion.multiply(quaternion.fromAxisAngleRadians(Y, pitch), quaternion.fromAxisAngleRadians(X, roll)),
        );

        expect(quaternion.equals(quaternion.fromYawPitchRollRadians(yaw, pitch, roll), expected, 1e-15)).toBe(true);
    });

    it("inverts a rotation with the conjugate", () => {
        const q = quaternion.fromYawPitchRollRadians(0.4, -0.2, 1.1);
        const v = { x: 1, y: 2, z: 3 };
        const back = quaternion.rotate(quaternion.conjugate(q), quaternion.rotate(q, v));

        expect(cartesian3.equals(back, v, 1e-14)).toBe(true);
    });

    it("normalizes, and turns a zero quaternion into the identity", () => {
        const q = quaternion.normalize({ x: 0, y: 0, z: 3, w: 4 });

        expect(q).toEqual({ x: 0, y: 0, z: 0.6, w: 0.8 });
        expect(quaternion.normalize({ x: 0, y: 0, z: 0, w: 0 })).toEqual({ x: 0, y: 0, z: 0, w: 1 });
        // Each component is divided by the length: multiplying by its inverse would differ in the last bit here.
        const length = Math.hypot(3, 6, 7, 11);
        const expected = { x: 3 / length, y: 6 / length, z: 7 / length, w: 11 / length };
        const operand = { x: 3, y: 6, z: 7, w: 11 };
        expect(quaternion.normalize({ x: 3, y: 6, z: 7, w: 11 })).toEqual(expected);
        expect(quaternion.normalize(operand, operand)).toEqual(expected);
    });

    it("interpolates along the shortest arc at constant speed", () => {
        const from = quaternion.create();
        const to = quaternion.fromAxisAngleRadians(Z, QUARTER);
        const opposite = { x: -to.x, y: -to.y, z: -to.z, w: -to.w };
        const half = quaternion.fromAxisAngleRadians(Z, QUARTER / 2);

        expect(quaternion.equals(quaternion.slerp(from, to, 0.5), half, 1e-15)).toBe(true);
        expect(quaternion.equals(quaternion.slerp(from, opposite, 0.5), half, 1e-15)).toBe(true);
        expect(quaternion.equals(quaternion.slerp(from, to, 0), from, 1e-15)).toBe(true);
        expect(quaternion.equals(quaternion.slerp(from, to, 1), to, 1e-15)).toBe(true);
        expect(quaternion.equals(quaternion.slerp(to, to, 0.3), to, 1e-15)).toBe(true);
    });

    it("recognizes plain quaternions", () => {
        expect(quaternion.isQuaternion({ x: 0, y: 0, z: 0, w: 1 })).toBe(true);
        expect(quaternion.isQuaternion({ x: 0, y: 0, z: 0 })).toBe(false);
        expect(quaternion.isQuaternion(undefined)).toBe(false);
        expect(quaternion.copy({ x: 1, y: 2, z: 3, w: 4 })).toEqual({ x: 1, y: 2, z: 3, w: 4 });
        expect(quaternion.dot({ x: 1, y: 2, z: 3, w: 4 }, { x: 4, y: 3, z: 2, w: 1 })).toBe(20);
    });
});
