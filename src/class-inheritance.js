/**
 * Part 2: Class-Based Multiple Inheritance with Circular Inheritance Prevention
 *
 * Implements `createClass(className, superClassList)`, providing:
 *   - Class objects with `new()` to create instances and `addSuperClass(superClass)`
 *     to dynamically add a superclass while preventing circular inheritance.
 *   - Instance objects with `call(funcName, parameters)`, which looks up `funcName`
 *     first on the instance itself, then on its class, and then depth-first and
 *     left-to-right through the superclass hierarchy, invoking the matched function
 *     with `this` bound to the instance.
 */
var createClass = (function () {
    "use strict";

    /** Private symbols storing internal class and instance metadata. */
    const CLASS_NAME = Symbol("className");
    const SUPER_CLASSES = Symbol("superClasses");
    const INSTANCE_CLASS = Symbol("instanceClass");

    const hasOwnProperty = Object.prototype.hasOwnProperty;

    function hasOwn(obj, key) {
        return hasOwnProperty.call(obj, key);
    }

    function isClassObject(value) {
        return (
            value !== null &&
            typeof value === "object" &&
            hasOwn(value, SUPER_CLASSES)
        );
    }

    /**
     * Checks whether `targetClass` is reachable from `startClass` through
     * superclass links (including the case `startClass === targetClass`).
     * Adding an edge `targetClass -> startClass` would create a cycle if and
     * only if `targetClass` is already reachable from `startClass`.
     */
    function isReachable(startClass, targetClass) {
        const visited = [];

        function dfs(current) {
            if (current === targetClass) {
                return true;
            }
            if (visited.includes(current)) {
                return false;
            }
            visited.push(current);

            const superClasses = current[SUPER_CLASSES];
            for (let i = 0; i < superClasses.length; i++) {
                if (dfs(superClasses[i])) {
                    return true;
                }
            }
            return false;
        }

        return dfs(startClass);
    }

    /**
     * Searches for an own function property named `funcName` starting at
     * `startClass`, then depth-first and left-to-right through its superclasses.
     * Returns the first matching function, or null if the search is exhausted.
     */
    function findFunctionInClassHierarchy(startClass, funcName) {
        const visited = [];

        function dfs(currentClass) {
            if (visited.includes(currentClass)) {
                return null;
            }
            visited.push(currentClass);

            if (hasOwn(currentClass, funcName) && typeof currentClass[funcName] === "function") {
                return currentClass[funcName];
            }

            const superClasses = currentClass[SUPER_CLASSES];
            for (let i = 0; i < superClasses.length; i++) {
                const found = dfs(superClasses[i]);
                if (found !== null) {
                    return found;
                }
            }
            return null;
        }

        return dfs(startClass);
    }

    /**
     * Looks up `funcName` first on the instance itself (allowing dynamically
     * added instance methods), then in the instance's class hierarchy.
     */
    function findFunction(instance, funcName) {
        if (hasOwn(instance, funcName) && typeof instance[funcName] === "function") {
            return instance[funcName];
        }
        return findFunctionInClassHierarchy(instance[INSTANCE_CLASS], funcName);
    }

    /**
     * Validates and appends `superClass` to `classObj`'s superclass list,
     * rejecting any addition that would introduce circular inheritance.
     */
    function appendSuperClass(classObj, superClass) {
        if (!isClassObject(superClass)) {
            throw TypeError("Superclass must be a class object created by createClass().");
        }
        if (isReachable(superClass, classObj)) {
            throw Error(
                'Circular inheritance detected: adding "' +
                superClass[CLASS_NAME] +
                '" as a superclass of "' +
                classObj[CLASS_NAME] +
                '" would create a cycle.'
            );
        }

        const superClasses = classObj[SUPER_CLASSES];
        if (!superClasses.includes(superClass)) {
            superClasses.push(superClass);
        }
    }

    /** Shared prototype for all class instances. */
    const instancePrototype = {
        /**
         * Looks up `funcName` on the instance, then its class and superclasses
         * (depth-first, left-to-right), and invokes it with `this` bound to
         * the instance and `parameters` as arguments.
         */
        call: function (funcName, parameters) {
            if (!hasOwn(this, INSTANCE_CLASS)) {
                throw TypeError("call() can only be called on class instances.");
            }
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
                    'Function "' +
                    funcName +
                    '" was not found in instance or class hierarchy of "' +
                    this[INSTANCE_CLASS][CLASS_NAME] +
                    '".'
                );
            }

            return fn.apply(
                this,
                parameters === null || parameters === undefined ? [] : parameters
            );
        }
    };

    /** Shared prototype for all class objects. */
    const classPrototype = {
        /**
         * Creates and returns an instance object of this class.
         */
        new: function () {
            if (!isClassObject(this)) {
                throw TypeError("new() can only be called on a class object.");
            }

            const instance = Object.create(instancePrototype);
            Object.defineProperty(instance, INSTANCE_CLASS, {
                value: this,
                enumerable: false,
                writable: false,
                configurable: false
            });

            return instance;
        },

        /**
         * Dynamically appends a superclass to this class.
         * Throws an Error if doing so would create circular inheritance.
         */
        addSuperClass: function (superClass) {
            if (!isClassObject(this)) {
                throw TypeError("addSuperClass() can only be called on a class object.");
            }
            appendSuperClass(this, superClass);
        }
    };

    /**
     * Creates a class object named `className` that inherits from
     * `superClassList` (null, undefined, or an array of class objects).
     */
    function createClass(className, superClassList) {
        if (typeof className !== "string") {
            throw TypeError("className must be a string.");
        }
        if (
            superClassList !== null &&
            superClassList !== undefined &&
            !Array.isArray(superClassList)
        ) {
            throw TypeError("superClassList must be an array, null, or undefined.");
        }

        const classObj = Object.create(classPrototype);
        classObj.className = className;

        Object.defineProperty(classObj, CLASS_NAME, {
            value: className,
            enumerable: false,
            writable: false,
            configurable: false
        });
        Object.defineProperty(classObj, SUPER_CLASSES, {
            value: [],
            enumerable: false,
            writable: false,
            configurable: false
        });

        if (Array.isArray(superClassList)) {
            for (let i = 0; i < superClassList.length; i++) {
                appendSuperClass(classObj, superClassList[i]);
            }
        }

        return classObj;
    }

    return createClass;
}());
