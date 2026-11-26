# JavaScript Multiple Inheritance

Pure JavaScript implementations of **prototype-based** and **class-based** multiple inheritance built on `Object.create()` delegation without using the built-in `new` operator, with depth-first method lookup and cycle prevention.

## Architecture

### 1. Prototype-Based Delegation (`src/prototype-inheritance.js`)
Exposes `myObject` with:
- `myObject.create(prototypeList)`: creates an object delegating to `myObject` and inheriting from an ordered list of prototypes (`Array`, `null`, or `undefined`).
- `obj.addPrototype(prototype)`: dynamically appends a prototype while rejecting cycles.
- `obj.call(funcName, parameters)`: performs depth-first, left-to-right method lookup starting from the receiver and invokes the matched function with `this` bound to the receiver.

### 2. Class-Based Delegation (`src/class-inheritance.js`)
Exposes `createClass(className, superClassList)` with:
- `classObj.new()`: instantiates an object linked to the class without using JavaScript's built-in `new` operator.
- `classObj.addSuperClass(superClass)`: dynamically appends a superclass while preventing circular inheritance.
- `instance.call(funcName, parameters)`: searches own instance methods first, then the instance's class and superclass hierarchy depth-first, left-to-right, binding `this` to the instance.

## Key Implementation Details
- **Encapsulated metadata:** internal prototype lists and class links are stored via non-enumerable, non-writable `Symbol` properties (`Object.defineProperty`), keeping `Object.keys()` clean.
- **Cycle prevention:** a DFS reachability check runs before adding any prototype or superclass link, rejecting self-cycles and multi-hop cycles without mutating the graph.
- **Diamond handling:** lookup tracks visited nodes to avoid redundant traversals and guarantee termination on diamond hierarchies.
- **Defensive validation:** input lists are copied internally, own-property checks use `Object.prototype.hasOwnProperty.call`, and built-in `Object.prototype` methods are never falsely resolved.

## Running the Tests

Requires Node.js:

```bash
node tests/run.js
```
