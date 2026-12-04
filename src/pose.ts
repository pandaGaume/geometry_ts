import { compose, create, invert, multiply, transformPoint } from "./matrix4";
import type { ICartesian3, IPose, IPosed, Matrix4 } from "./types";

/**
 * Largest number of ancestors walked before a hierarchy is declared cyclic.
 */
export const MAXIMUM_HIERARCHY_DEPTH = 4096;

// Working buffers. Each is written and read inside one synchronous call, and
// no function here calls back into user code while holding one, so sharing
// them is safe and keeps the hot paths allocation-free.
const scratchLocal = create();
const scratchWorld = create();
const scratchInverse = create();

/**
 * Computes the local transform of an item: `T(position) * R(orientation) *
 * S(scale)`, in the frame of its parent.
 *
 * @param item - Item to read. Missing members take their neutral value, so an
 * item that only carries a position gives a pure translation.
 * @param target - Optional mutable output matrix, used to avoid an allocation.
 * @returns The target populated with the local transform.
 */
export function localMatrix(item: IPose, target?: Matrix4): Matrix4 {
    return compose(item.position ?? undefined, item.orientation ?? undefined, item.scale ?? undefined, target);
}

/**
 * Computes the world transform of an item by walking its `parent` chain:
 * `world = parentWorld * local`, and the world transform of an item without
 * parent is its local transform.
 *
 * Nothing is cached. The hierarchy is read at the time of the call, so the
 * result always reflects the current positions and parents.
 *
 * @param item - Item to read.
 * @param target - Optional mutable output matrix, used to avoid an allocation.
 * @returns The target populated with the world transform.
 * @throws RangeError when the parent chain is longer than
 * {@link MAXIMUM_HIERARCHY_DEPTH}, which means it loops.
 */
export function worldMatrix(item: IPosed, target?: Matrix4): Matrix4 {
    const output = localMatrix(item, target);
    let depth = 0;
    for (let ancestor = item.parent; ancestor; ancestor = ancestor.parent) {
        if (++depth > MAXIMUM_HIERARCHY_DEPTH) {
            throw new RangeError(`The parent chain exceeds ${MAXIMUM_HIERARCHY_DEPTH} items: it is cyclic.`);
        }
        multiply(localMatrix(ancestor, scratchLocal), output, output);
    }
    return output;
}

/**
 * Computes the position of an item in the world frame.
 *
 * @param item - Item to read.
 * @param target - Optional mutable output object, used to avoid an allocation.
 * It may be the position of the item.
 * @returns The target populated with the world position.
 * @throws RangeError when the parent chain is cyclic.
 */
export function worldPosition(item: IPosed, target?: ICartesian3): ICartesian3 {
    const world = worldMatrix(item, scratchWorld);
    const output = target ?? { x: 0, y: 0, z: 0 };
    output.x = world[12]!;
    output.y = world[13]!;
    output.z = world[14]!;
    return output;
}

/**
 * Moves an item to a position given in the world frame, by assigning the
 * local position that gives it.
 *
 * The item receives a new position object, it is not mutated in place: a
 * property setter on the item, such as the one of a graph node, sees the
 * change and can notify its observers.
 *
 * @param item - Item to move.
 * @param world - Wanted position in the world frame.
 * @returns `false` when the world transform of the parent is singular, for
 * example with a zero scale, in which case the item is left untouched.
 * @throws RangeError when the parent chain is cyclic.
 */
export function setWorldPosition(item: IPosed, world: ICartesian3): boolean {
    const parent = item.parent;
    if (!parent) {
        item.position = { x: world.x, y: world.y, z: world.z };
        return true;
    }
    const inverse = invert(worldMatrix(parent, scratchWorld), scratchInverse);
    if (!inverse) {
        return false;
    }
    item.position = transformPoint(inverse, world);
    return true;
}

/**
 * Moves an item by an offset expressed in the frame of its parent.
 *
 * The item receives a new position object, for the reason given in
 * {@link setWorldPosition}.
 *
 * @param item - Item to move. A missing position is the origin.
 * @param offset - Displacement in the parent frame.
 * @returns The new position of the item.
 */
export function translate(item: IPose, offset: ICartesian3): ICartesian3 {
    const from = item.position;
    const position = { x: (from?.x ?? 0) + offset.x, y: (from?.y ?? 0) + offset.y, z: (from?.z ?? 0) + offset.z };
    item.position = position;
    return position;
}

/**
 * Computes the distance between two items in the world frame.
 *
 * @param a - First item.
 * @param b - Second item.
 * @returns The Euclidean distance between their world positions.
 * @throws RangeError when a parent chain is cyclic.
 */
export function worldDistance(a: IPosed, b: IPosed): number {
    const world = worldMatrix(a, scratchWorld);
    const ax = world[12]!;
    const ay = world[13]!;
    const az = world[14]!;
    worldMatrix(b, scratchWorld);
    return Math.hypot(ax - world[12]!, ay - world[13]!, az - world[14]!);
}
