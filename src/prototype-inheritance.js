/**
 * Part 1: Prototype-Based Multiple Inheritance with Circular Inheritance Prevention
 *
 * Implements `myObject`, providing:
 *   - create(prototypeList): creates an object inheriting from `prototypeList`
 *     (null, undefined, or an array of prototype objects) while delegating to
 *     `myObject` so `create`, `call`, and `addPrototype` remain reachable.
 *   - addPrototype(prototype): appends a prototype object while preventing
 *     circular inheritance.
 *   - call(funcName, parameters): performs a depth-first, left-to-right method
 *     lookup starting from the receiver and invokes the matched function with
 *     `this` bound to the receiver.
 */
var myObject = (function () {
    "use strict";

    /** Private symbol storing each created object's internal prototype list. */
    const PROTOTYPES = Symbol("prototypes");

    const hasOwnProperty = Object.prototype.hasOwnProperty;

    function hasOwn(obj, key) {
        return hasOwnProperty.call(obj, key);
    }

    function isValidPrototype(value) {
        return (
            value !== null &&
            (typeof value === "object" || typeof value === "function") &&
            !Array.isArray(value)
        );
    }

    function getPrototypes(obj) {
        return hasOwn(obj, PROTOTYPES) ? obj[PROTOTYPES] : [];
    }

    /**
     * Checks whether `target` is reachable from `start` through prototype
     * links (including the case `start === target`).
     * Adding an edge `target -> start` would create a cycle if and only if
     * `target` is already reachable from `start`.
     */
    function isReachable(start, target) {
        const visited = [];

        function dfs(current) {
            if (current === target) {
                return true;
            }
            if (visited.includes(current)) {
                return false;
            }
            visited.push(current);

            const prototypes = getPrototypes(current);
            for (let i = 0; i < prototypes.length; i++) {
                if (dfs(prototypes[i])) {
                    return true;
                }
            }
            return false;
        }

        return dfs(start);
    }

    /**
     * Searches for an own function property named `funcName` starting at
     * `receiver`, then depth-first and left-to-right through its prototypes.
     * Returns the first matching function, or null if the search is exhausted.
     */
    function findFunction(receiver, funcName) {
        const visited = [];

        function dfs(current) {
            if (visited.includes(current)) {
                return null;
            }
            visited.push(current);

            if (hasOwn(current, funcName) && typeof current[funcName] === "function") {
                return current[funcName];
            }

            const prototypes = getPrototypes(current);
            for (let i = 0; i < prototypes.length; i++) {
                const found = dfs(prototypes[i]);
                if (found !== null) {
                    return found;
                }
            }
            return null;
        }

        return dfs(receiver);
    }

    /**
     * Validates and appends `prototype` to `target`'s prototype list,
     * rejecting any addition that would introduce circular inheritance.
     */
    function appendPrototype(target, prototype) {
        if (!isValidPrototype(prototype)) {
            throw TypeError("Prototype must be a non-null, non-array object.");
        }
        if (isReachable(prototype, target)) {
            throw Error("Circular inheritance detected: cannot add prototype.");
        }

        const prototypes = target[PROTOTYPES];
        if (!prototypes.includes(prototype)) {
            prototypes.push(prototype);
        }
    }

    const rootObject = {
        /**
         * Creates an object supporting multiple inheritance from `prototypeList`.
         * The returned object delegates to `myObject`, making `create`, `call`,
         * and `addPrototype` reachable from all created objects.
         */
        create: function (prototypeList) {
            if (
                prototypeList !== null &&
                prototypeList !== undefined &&
                !Array.isArray(prototypeList)
            ) {
                throw TypeError("prototypeList must be an array, null, or undefined.");
            }

            const obj = Object.create(rootObject);
            Object.defineProperty(obj, PROTOTYPES, {
                value: [],
                enumerable: false,
                writable: false,
                configurable: false
            });

            if (Array.isArray(prototypeList)) {
                for (let i = 0; i < prototypeList.length; i++) {
                    appendPrototype(obj, prototypeList[i]);
                }
            }

            return obj;
        },

        /**
         * Dynamically appends a prototype to this object.
         * Throws an Error if doing so would create circular inheritance.
         */
        addPrototype: function (prototype) {
            if (!hasOwn(this, PROTOTYPES)) {
                throw TypeError(
                    "addPrototype() can only be called on objects created by myObject.create()."
                );
            }
            appendPrototype(this, prototype);
        },

        /**
         * Looks up `funcName` in this object and its prototype hierarchy
         * (depth-first, left-to-right) and invokes it with `this` bound to
         * the receiver and `parameters` as arguments.
         */
        call: function (funcName, parameters) {
            if (typeof funcName !== "string" || funcName.length === 0) {
                throw TypeError("Function name must be a non-empty string.");
            }
            if (
                parameters !== undefined &&
                parameters !== null &&
                !Array.isArray(parameters)
            ) {
                throw TypeError("Parameters must be an array or null/undefined.");
            }

            const fn = findFunction(this, funcName);
            if (fn === null) {
                throw Error(
                    'Function "' + funcName + '" was not found in object or its prototypes.'
                );
            }

            return fn.apply(
                this,
                parameters === null || parameters === undefined ? [] : parameters
            );
        }
    };

    return rootObject;
}());
