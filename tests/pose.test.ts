import { describe, expect, it } from "vitest";

import { cartesian3, matrix4, pose, quaternion } from "../src";
import type { ICartesian3, IPosed } from "../src";

const Z = { x: 0, y: 0, z: 1 };
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/**
 * A graph node as another package writes it, with no import from this one: an
 * optional position behind a setter that notifies, and a parent behind a
 * getter. This is the shape of a `@cyanmycelium/graph-core` node.
 */
class ForeignNode {
    public readonly changes: string[] = [];
    private _position: ICartesian3 | undefined;
    private _parent: ForeignNode | undefined;

    public constructor(position?: ICartesian3, parent?: ForeignNode) {
        this._position = position;
        this._parent = parent;
    }

    public get position(): ICartesian3 | undefined {
        return this._position;
    }

    public set position(value: ICartesian3 | undefined) {
        if (value !== this._position) {
            this._position = value;
            this.changes.push("position");
        }
    }

    public get parent(): ForeignNode | undefined {
        return this._parent;
    }
}

describe("pose", () => {
    it("reads an item without pose as the identity", () => {
        expect(Array.from(pose.localMatrix({}))).toEqual(IDENTITY);
        expect(Array.from(pose.worldMatrix({}))).toEqual(IDENTITY);
        expect(pose.worldPosition({})).toEqual({ x: 0, y: 0, z: 0 });
    });

    it("reads an item that only has a position as a translation", () => {
        const item = { position: { x: 1, y: 2, z: 3 } };

        expect(matrix4.translation(pose.localMatrix(item))).toEqual({ x: 1, y: 2, z: 3 });
        expect(pose.worldPosition(item)).toEqual({ x: 1, y: 2, z: 3 });
    });

    it("chains parents: world = parentWorld * local", () => {
        const base: IPosed = { position: { x: 10, y: 0, z: 0 }, orientation: quaternion.fromAxisAngleRadians(Z, Math.PI / 2) };
        const arm: IPosed = { position: { x: 1, y: 0, z: 0 }, scale: { x: 2, y: 2, z: 2 }, parent: base };
        const tip: IPosed = { position: { x: 0, y: 1, z: 0 }, parent: arm };

        // arm: (1, 0, 0) turned a quarter around Z is (0, 1, 0), moved to (10, 1, 0).
        expect(cartesian3.equals(pose.worldPosition(arm), { x: 10, y: 1, z: 0 }, 1e-14)).toBe(true);
        // tip: (0, 1, 0) doubled is (0, 2, 0), turned is (-2, 0, 0), moved to (8, 1, 0).
        expect(cartesian3.equals(pose.worldPosition(tip), { x: 8, y: 1, z: 0 }, 1e-14)).toBe(true);

        const expected = matrix4.multiply(pose.localMatrix(base), matrix4.multiply(pose.localMatrix(arm), pose.localMatrix(tip)));
        expect(matrix4.equals(pose.worldMatrix(tip), expected, 1e-14)).toBe(true);
    });

    it("reads the hierarchy at each call, with no cache", () => {
        const base: IPosed = { position: { x: 1, y: 0, z: 0 } };
        const child: IPosed = { position: { x: 0, y: 1, z: 0 }, parent: base };

        expect(pose.worldPosition(child)).toEqual({ x: 1, y: 1, z: 0 });
        base.position!.x = 5; // in place, no notification needed
        expect(pose.worldPosition(child)).toEqual({ x: 5, y: 1, z: 0 });
        child.parent = undefined;
        expect(pose.worldPosition(child)).toEqual({ x: 0, y: 1, z: 0 });
    });

    it("writes the world position into the position of the item if asked", () => {
        const base: IPosed = { position: { x: 1, y: 0, z: 0 } };
        const position = { x: 0, y: 1, z: 0 };

        expect(pose.worldPosition({ position, parent: base }, position)).toBe(position);
        expect(position).toEqual({ x: 1, y: 1, z: 0 });
    });

    it("moves an item to a world position through its parents", () => {
        const base: IPosed = {
            position: { x: 10, y: 0, z: 0 },
            orientation: quaternion.fromAxisAngleRadians(Z, Math.PI / 2),
            scale: { x: 2, y: 2, z: 2 },
        };
        const child: IPosed = { parent: base };

        expect(pose.setWorldPosition(child, { x: 10, y: 4, z: 6 })).toBe(true);
        expect(cartesian3.equals(child.position!, { x: 2, y: 0, z: 3 }, 1e-14)).toBe(true);
        expect(cartesian3.equals(pose.worldPosition(child), { x: 10, y: 4, z: 6 }, 1e-14)).toBe(true);

        const root: IPosed = {};
        const wanted = { x: 1, y: 2, z: 3 };
        expect(pose.setWorldPosition(root, wanted)).toBe(true);
        expect(root.position).toEqual(wanted);
        expect(root.position).not.toBe(wanted);
    });

    it("leaves the item untouched when its parent frame is singular", () => {
        const flat: IPosed = { scale: { x: 1, y: 0, z: 1 } };
        const position = { x: 7, y: 7, z: 7 };
        const child: IPosed = { position, parent: flat };

        expect(pose.setWorldPosition(child, { x: 1, y: 2, z: 3 })).toBe(false);
        expect(child.position).toBe(position);
    });

    it("translates in the parent frame, from the origin when there is no position", () => {
        const item: IPosed = {};

        expect(pose.translate(item, { x: 1, y: 2, z: 3 })).toEqual({ x: 1, y: 2, z: 3 });
        expect(pose.translate(item, { x: 1, y: 0, z: -3 })).toEqual({ x: 2, y: 2, z: 0 });
        expect(item.position).toEqual({ x: 2, y: 2, z: 0 });
    });

    it("measures the world distance between two items", () => {
        const base: IPosed = { position: { x: 0, y: 0, z: 10 } };
        const a: IPosed = { position: { x: 3, y: 0, z: 0 }, parent: base };
        const b: IPosed = { position: { x: 0, y: 4, z: 10 } };

        expect(pose.worldDistance(a, b)).toBe(5);
        expect(pose.worldDistance(a, a)).toBe(0);
    });

    it("refuses a cyclic hierarchy", () => {
        const a: IPosed = { position: { x: 1, y: 0, z: 0 } };
        const b: IPosed = { position: { x: 0, y: 1, z: 0 }, parent: a };
        a.parent = b;

        expect(() => pose.worldMatrix(a)).toThrow(RangeError);
    });

    it("manipulates a foreign graph node by its structure alone", () => {
        const root = new ForeignNode({ x: 10, y: 0, z: 0 });
        const node = new ForeignNode(undefined, root);

        expect(pose.worldPosition(node)).toEqual({ x: 10, y: 0, z: 0 });

        pose.translate(node, { x: 0, y: 2, z: 0 });
        expect(node.position).toEqual({ x: 0, y: 2, z: 0 });
        expect(pose.worldPosition(node)).toEqual({ x: 10, y: 2, z: 0 });

        expect(pose.setWorldPosition(node, { x: 0, y: 0, z: 0 })).toBe(true);
        expect(node.position).toEqual({ x: -10, y: 0, z: 0 });

        // Each move assigned a new object, so the setter of the node saw it.
        expect(node.changes).toEqual(["position", "position"]);
        expect(root.changes).toEqual([]);
    });
});
