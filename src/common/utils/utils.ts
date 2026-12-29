import {Color} from '../Color';
import {OneOrArray} from './types';

export const playerColorClass = (color: Color, type: 'shadow' | 'bg' | 'bg_transparent'): string => {
  const prefix = {
    shadow: 'player-shadow-color-',
    bg_transparent: 'player-translucent-bg-color-',
    bg: 'player-bg-color-',
  }[type];

  return `${prefix}${color}`;
};

/**
 * Creates a range from 0 to n.
 *
 * @param {number} n maximum value in the range.
 * @return {Array<number>} an Array of numbers from 0 to n-1, inclusive.
 */
export const range = (n: number): Array<number> => Array.from(Array(n).keys());

/**
 * Returns a new array consisting of elements only in both a and b.
 *
 * This preserves the order of the first array.
 *
 * @param {ReadonlyArray<T>} a: the first array
 * @param {ReadonlyArray<T>} b: the second array
 * @return {Array<T>} the intersection of both arrays
 */
export function intersection<T>(a: ReadonlyArray<T>, b: ReadonlyArray<NoInfer<T>>): Array<T> {
  return a.filter((e) => b.includes(e));
}

/**
 * Returns true if a includes an element of b.
 *
 * @param {Array<T>} a: the first array
 * @param {Array<T>} b: the second array
 * @return {Boolean} true if a includes an element of b.
 */
export function hasIntersection<T>(a: ReadonlyArray<T>, b: ReadonlyArray<NoInfer<T>>): boolean {
  return a.some((e) => b.includes(e));
}

/**
 * Returns elements in a that are not in b.
 *
 * Friendly to duplicates in an array.
 *
 * @param {Array} a the first array
 * @param {Array} b the second array
 */
export function oneWayDifference<T>(a: ReadonlyArray<T>, b: ReadonlyArray<T>): ReadonlyArray<T> {
  // Not optimized for large arrays.
  const remainder = [...a];
  for (const elem of b) {
    inplaceRemove(remainder, elem);
  }
  return remainder;
}

/**
 * Returns elements in neither A nor B.
 */
export function twoWayDifference<T>(a: ReadonlyArray<T>, b: ReadonlyArray<T>): ReadonlyArray<T> {
  return a
    .filter((x) => !b.includes(x))
    .concat(b.filter((x) => !a.includes(x)));
}

// https://stackoverflow.com/questions/47914536/use-partial-in-nested-property-with-typescript
// Recursive partials are useful for nested partial objects.
export type RecursivePartial<T> = {
  [P in keyof T]?: RecursivePartial<T[P]>;
};

// https://stackoverflow.com/questions/49285864/is-there-a-valueof-similar-to-keyof-in-typescript
// Useful for replacing enums with a dictionary of values.
export type ValueOf<T> = T[keyof T];

/**
 * Remove the `element` from `array`.
 *
 * Returns true if the element was removed from the array, false otherwise.
 */
export function inplaceRemove<T>(array: Array<T>, element: NoInfer<T>): boolean {
  return inplaceRemoveIf(array, (e) => e === element) !== undefined;
}

/**
 * Remove the first element that satisfies the predicate from the array
 *.
 * Returns the removed element, or undefined if no element was removed.
 */
export function inplaceRemoveIf<T>(array: Array<T>, predicate: (e: T) => boolean): T | undefined {
  const idx = array.findIndex(predicate);
  if (idx === -1) {
    return undefined;
  }
  const element = array[idx];
  array.splice(idx, 1);
  return element;
}

export function sum(array: ReadonlyArray<number>): number {
  return array.reduce((a, b) => a + b, 0);
}

/**
 * Creates an array of elements split into two groups,
 * the first of which contains elements predicate returns truthy for,
 * the second of which contains elements predicate returns falsey for.
 * The predicate is invoked with one argument: (value).
 *
 * @param {Array<T>} source The collection to iterate over.
 * @param {Function} predicate The function invoked per iteration.
 * @returns {Array<Array<T>>} Returns the array of grouped elements. Passing group come first.
 */
export function partition<T>(source: ReadonlyArray<T>, predicate: (t: T) => boolean): Array<Array<T>> {
  return source.reduce((result: [Array<T>, Array<T>], element: T) => {
    result[predicate(element) ? 0 : 1].push(element);
    return result;
  }, [[], []]);
}

/**
 * Zip two arrays of equal length.
 *
 * Unexpected behavior if the arrays have different length.
 */
export function zip<S, T>(first: ReadonlyArray<S>, second: ReadonlyArray<T>): Array<[S, T]> {
  return first.map((e, i) => [e, second[i]]);
}

/**
 * Returns `elem` if it is an array. If it is not an array, returns `[elem]`
 */
export function asArray<T>(elem: OneOrArray<T>): Array<T> {
  return Array.isArray(elem) ? elem : [elem];
}

export function definedOrThrow<T>(obj: T | undefined): T {
  if (obj === undefined) {
    throw new Error('object is undefined');
  }
  return obj;
}

export function deNull<T>(array: ReadonlyArray<T | undefined>): Array<T> {
  const output: Array<T> = [];
  for (const elem of array) {
    if (elem !== undefined) {
      output.push(elem);
    }
  }
  return output;
}

/**
 * Return a partial of |record| omitting entries whose value is 0.
 */
export function partialize<T extends string | number | symbol>(record: Record<T, number>): Partial<Record<T, number>> {
  const partial: Partial<Record<T, number>> = {};
  for (const e in record) {
    if (record[e] !== 0) {
      partial[e] = record[e];
    }
  }
  return partial;
}

/**
 * Makes a copy of array, but then empties it.
 * Useful for moving contents.
 */
export function copyAndClear<T>(array: Array<T>): Array<T> {
  const copy = [...array];
  array.length = 0;
  return copy;
}

/**
 * Returns the name of any named item. Ideal for iterating with the Array.map and other iterative functions.
 */
export function toName<T>(item: {name: T}): T {
  return item.name;
}

/**
 * Returns the ID of any IDed item. Ideal for iterating with the Array.map and other iterative functions.
 */
export function toID<T>(item: {id: T}): T {
  return item.id;
}

/**
 * Return the names of an enum. For example, given
 *
 * enum Day {
 *   M = 'Monday',
 *   T = 'Tuesday',
 * }
 *
 * this returns ['M', 'T'].
 */
export function getEnumKeys<T extends Record<string, unknown>>(enumObject: T): Array<string> {
  return Object.keys(enumObject) as Array<string>;
}

/**
 * Return the values of an enum. For example, given
 *
 * enum Day {
 *   M = 'Monday',
 *   T = 'Tuesday',
 * }
 *
 * this returns ['Monday', 'Tuesday'], and is of type Array<Day>.
 */
export function getEnumStringValues<T extends Record<string, string>>(enumObject: T): Array<T[keyof T]> {
  return Object.values(enumObject) as Array<T[keyof T]>;
}

/**
 * Return the entries of an enum. For example, given
 *
 * enum Day {
 *   M = 'Monday',
 *   T = 'Tuesday',
 * }
 *
 * this returns [['M', 'Monday'], ['T', 'Tuesday']], and is of type Array<[string, Day]>.
 */
export function getEnumStringEntries<T extends Record<string, string>>(enumObject: T): Array<[string, T[keyof T]]> {
  return Object.entries(enumObject) as Array<[string, T[keyof T]]>;
}

/**
 * Returns the keys of `obj`, typed as the keys its type declares.
 *
 * At runtime `obj` may hold more keys than its type declares, and those are returned too.
 */
export function objectKeys<T extends object>(obj: T): Array<keyof T> {
  return Object.keys(obj) as Array<keyof T>;
}

type ConstructorOf<T, A extends unknown[]> = new (...args: A) => T;

/**
 * Confirms `obj` is defined and of type `klass`, otherwise it throws an Error.
 *
 * Accepts `undefined` as class and fails when obj is not undefined.
 */
export function cast<T, A extends unknown[]>(obj: unknown, klass: ConstructorOf<T, A>): T;
export function cast<T>(obj: unknown, klass: undefined): undefined;
export function cast<T, A extends unknown[]>(obj: unknown, klass: ConstructorOf<T, A> | undefined): T | undefined {
  if (klass === undefined) {
    if (obj !== undefined) {
      const constructorName = isObject(obj) ? obj.constructor?.name : undefined;
      throw new Error(`Expected undefined, got type ${constructorName ?? typeof obj}`);
    }
    return undefined;
  }
  if (!(obj instanceof klass)) {
    throw new Error(`Not an instance of ${klass.name}: ${obj?.constructor?.name}`);
  }
  return obj;
}

/**
 * Fails to compile when `x` is reachable, which makes a switch over a union
 * exhaustive: adding a member to the union breaks the build at every switch
 * that doesn't handle it.
 */
export function assertNever(x: never): never {
  throw new Error('unexpected value: ' + x);
}

export function isObject(o: unknown): o is object {
  return typeof o === 'object' && o !== null;
}
