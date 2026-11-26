// Comprehensive verification suite for part_one.js (loaded BEFORE this file)

(function () {
    let passed = 0;
    let failed = 0;

    function assertEqual(actual, expected, description) {
        if (actual === expected) {
            passed++;
        } else {
            failed++;
            console.log(
                "FAIL [part_one]: " + description +
                " | expected=" + JSON.stringify(expected) +
                " actual=" + JSON.stringify(actual)
            );
        }
    }

    function assertThrows(fn, expectedSubstring, description) {
        let threw = false;
        let err = null;
        try {
            fn();
        } catch (e) {
            threw = true;
            err = e;
        }
        if (threw && err instanceof Error && (!expectedSubstring || err.message.indexOf(expectedSubstring) !== -1)) {
            passed++;
        } else {
            failed++;
            console.log(
                "FAIL [part_one]: " + description +
                " | threw=" + threw +
                " err=" + (err ? err.toString() : "none")
            );
        }
    }

    // -------------------------------------------------------------------------
    // 1. Exact assignment examples (Pages 2, 3, 6)
    // -------------------------------------------------------------------------
    (function testAssignmentExample1() {
        var obj0 = myObject.create(null);
        obj0.func = function (arg) { return "func0: " + arg; };

        var obj1 = myObject.create([obj0]);
        var obj2 = myObject.create([]);
        obj2.func = function (arg) { return "func2: " + arg; };

        var obj3 = myObject.create([obj1, obj2]);
        var result = obj3.call("func", ["hello"]);
        assertEqual(result, "func0: hello", "PDF Example 1 (depth-first over breadth-first)");
    }());

    // PDF Example 2 (Page 3) — also tests sloppy-mode undeclared globals after part_one.js!
    obj0 = myObject.create(null);
    obj0.func = function (arg) { return "func0: " + arg; };
    obj1 = myObject.create([obj0]);
    obj2 = myObject.create([]);
    obj3 = myObject.create([obj2, obj1]);
    result = obj3.call("func", ["hello"]);
    assertEqual(result, "func0: hello", "PDF Example 2 (searches second branch after empty first branch)");

    // PDF Example 3 (Page 3)
    obj0 = myObject.create(null);
    obj0.func = function (arg) { return "func0: " + arg; };
    result = obj0.call("func", ["hello"]);
    assertEqual(result, "func0: hello", "PDF Example 3 (method defined on receiver itself)");

    // PDF Circular Inheritance Example (Page 6)
    (function testAssignmentCircularExample() {
        var c0 = myObject.create(null);
        var c1 = myObject.create([c0]);
        assertThrows(function () {
            c0.addPrototype(c1);
        }, "Circular", "PDF Page 6 circular prototype example throws error");
    }());

    // -------------------------------------------------------------------------
    // 2. Reachability of create(), call(), addPrototype() on all created objects
    // -------------------------------------------------------------------------
    (function testReachability() {
        var a = myObject.create(null);
        assertEqual(typeof a.create, "function", "create() reachable on object created by myObject.create");
        assertEqual(typeof a.call, "function", "call() reachable on object created by myObject.create");
        assertEqual(typeof a.addPrototype, "function", "addPrototype() reachable on object created by myObject.create");
        assertEqual(a.create, myObject.create, "create() shared via prototype delegation");
        assertEqual(a.call, myObject.call, "call() shared via prototype delegation");

        a.secret = function () { return "secret"; };
        var b = a.create([]);
        assertEqual(typeof b.create, "function", "create() reachable on object created by child.create");
        assertThrows(function () {
            b.call("secret", []);
        }, "not found", "a.create([]) does not leak a's own methods into b");

        var c = a.create([a]);
        assertEqual(c.call("secret", []), "secret", "a.create([a]) inherits from a");
    }());

    // -------------------------------------------------------------------------
    // 3. Delegation (`this` binding) and open recursion
    // -------------------------------------------------------------------------
    (function testDelegation() {
        var base = myObject.create(null);
        base.x = 10;
        base.getX = function () { return this.x; };
        base.compute = function (n) { return this.call("helper", [n]) + this.x; };
        base.helper = function (n) { return n * 2; };

        var child = myObject.create([base]);
        child.x = 100;
        child.helper = function (n) { return n * 3; };

        assertEqual(base.call("getX", []), 10, "base this.x");
        assertEqual(child.call("getX", []), 100, "delegation binds this to receiver");
        assertEqual(child.call("compute", [5]), 115, "open recursion via this.call resolves on receiver");
    }());

    // -------------------------------------------------------------------------
    // 4. Deep DFS precedence & diamond inheritance
    // -------------------------------------------------------------------------
    (function testComplexDFSAndDiamond() {
        var root = myObject.create(null);
        root.tag = function () { return "root"; };

        var left1 = myObject.create([root]);
        var left2 = myObject.create([left1]);

        var right1 = myObject.create([root]);
        right1.tag = function () { return "right1"; };
        right1.onlyRight = function () { return "onlyRight"; };
        var right2 = myObject.create([right1]);

        var leaf = myObject.create([left2, right2]);
        assertEqual(leaf.call("tag", []), "root", "DFS visits left2 -> left1 -> root before right2 -> right1");
        assertEqual(leaf.call("onlyRight", []), "onlyRight", "DFS backtracks from root to right2 -> right1");

        // Diamond via addPrototype must NOT throw
        var leaf2 = myObject.create([left2]);
        leaf2.addPrototype(right2);
        assertEqual(leaf2.call("onlyRight", []), "onlyRight", "diamond added via addPrototype succeeds");

        // Missing function on diamond terminates cleanly without revisiting exponentially
        assertThrows(function () {
            leaf.call("doesNotExist", []);
        }, "not found", "exhausted DFS on diamond throws error");
    }());

    // -------------------------------------------------------------------------
    // 5. Parameters, falsy return values, undefined return, error propagation
    // -------------------------------------------------------------------------
    (function testParametersAndReturnValues() {
        var o = myObject.create(null);
        o.sum = function (a, b, c) { return a + b + c; };
        o.countArgs = function () { return arguments.length; };
        o.retZero = function () { return 0; };
        o.retFalse = function () { return false; };
        o.retEmpty = function () { return ""; };
        o.retNull = function () { return null; };
        o.retUndef = function () { return undefined; };
        o.boom = function () { throw Error("user error"); };
        o.nonFunc = 42;

        var c = myObject.create([o]);
        c.nonFunc = "shadow non-function";

        assertEqual(c.call("sum", [1, 2, 3]), 6, "multiple parameters passed");
        assertEqual(c.call("countArgs", []), 0, "empty parameter list");
        assertEqual(c.call("countArgs", null), 0, "null parameter list");
        assertEqual(c.call("countArgs"), 0, "omitted parameter list");
        assertEqual(c.call("countArgs", [undefined, 1]), 2, "preserves undefined args");
        assertEqual(c.call("retZero", []), 0, "falsy return 0");
        assertEqual(c.call("retFalse", []), false, "falsy return false");
        assertEqual(c.call("retEmpty", []), "", "falsy return empty string");
        assertEqual(c.call("retNull", []), null, "falsy return null");
        assertEqual(c.call("retUndef", []), undefined, "return undefined does not throw");
        assertThrows(function () { c.call("boom", []); }, "user error", "user exception propagates");
        assertThrows(function () { c.call("nonFunc", []); }, "not found", "non-function property not invoked");
        assertThrows(function () { c.call("countArgs", {}); }, "Parameters", "plain object rejected as parameters");
    }());

    // -------------------------------------------------------------------------
    // 6. Special property names & plain/null-prototype objects
    // -------------------------------------------------------------------------
    (function testSpecialPropertiesAndPlainPrototypes() {
        var base = myObject.create(null);
        base.toString = function () { return "customToString"; };
        base.hasOwnProperty = function () { return "customHasOwn"; };

        var sub = myObject.create([base]);
        assertEqual(sub.call("toString", []), "customToString", "overrides Object.prototype.toString");
        assertEqual(sub.call("hasOwnProperty", []), "customHasOwn", "overrides Object.prototype.hasOwnProperty");

        var empty = myObject.create(null);
        assertThrows(function () {
            empty.call("toString", []);
        }, "not found", "Object.prototype.toString is not falsely treated as own method");

        var nullProto = Object.create(null);
        nullProto.greet = function (who) { return "hi " + who; };
        var wrap = myObject.create([nullProto]);
        assertEqual(wrap.call("greet", ["world"]), "hi world", "Object.create(null) works as prototype");
    }());

    // -------------------------------------------------------------------------
    // 7. Exhaustive circular inheritance prevention & state integrity
    // -------------------------------------------------------------------------
    (function testCircularPreventionExhaustive() {
        // Self-cycle
        var a = myObject.create(null);
        assertThrows(function () { a.addPrototype(a); }, "Circular", "self-cycle rejected");

        // 3-node cycle
        var n0 = myObject.create(null);
        var n1 = myObject.create([n0]);
        var n2 = myObject.create([n1]);
        assertThrows(function () { n0.addPrototype(n2); }, "Circular", "3-node cycle rejected");

        // 5-node cycle built dynamically via addPrototype
        var d0 = myObject.create(null);
        var d1 = myObject.create(null);
        var d2 = myObject.create(null);
        var d3 = myObject.create(null);
        var d4 = myObject.create(null);
        d1.addPrototype(d0);
        d2.addPrototype(d1);
        d3.addPrototype(d2);
        d4.addPrototype(d3);
        assertThrows(function () { d0.addPrototype(d4); }, "Circular", "5-node dynamic cycle rejected");
        assertThrows(function () { d1.addPrototype(d4); }, "Circular", "mid-chain cycle rejected");

        // Multi-branch cycle
        var m0 = myObject.create(null);
        var m1 = myObject.create(null);
        var m2 = myObject.create([m0, m1]);
        var m3 = myObject.create([m2]);
        assertThrows(function () { m1.addPrototype(m3); }, "Circular", "multi-branch cycle rejected");

        // Graph remains clean & uncorrupted after rejected cycle
        assertThrows(function () {
            n0.call("nonexistent", []);
        }, "not found", "lookup terminates cleanly after rejected cycle");

        // External mutation of passed prototypeList does not create cycle or leak
        var list = [n0];
        var isolated = myObject.create(list);
        list.push(isolated);
        assertThrows(function () {
            isolated.call("nonexistent", []);
        }, "not found", "defensive copy prevents external array mutation cycle");

        // Duplicate non-circular addPrototype is allowed (idempotent, no false error)
        var dup0 = myObject.create(null);
        dup0.ping = function () { return "pong"; };
        var dup1 = myObject.create([dup0]);
        dup1.addPrototype(dup0);
        assertEqual(dup1.call("ping", []), "pong", "duplicate non-circular prototype does not throw");

        // Invalid inputs
        assertThrows(function () { myObject.create(123); }, "prototypeList", "invalid prototypeList rejected");
        assertThrows(function () { a.addPrototype(null); }, "Prototype", "null prototype rejected");
        assertThrows(function () { a.addPrototype([n0]); }, "Prototype", "array passed to addPrototype rejected");
        assertThrows(function () { myObject.addPrototype(n0); }, "myObject.create", "addPrototype on myObject rejected");
    }());

    // -------------------------------------------------------------------------
    // 8. Clean property enumeration (no leaked internal properties)
    // -------------------------------------------------------------------------
    (function testCleanEnumeration() {
        var o = myObject.create(null);
        o.alpha = 1;
        assertEqual(Object.keys(o).join(","), "alpha", "internal prototype metadata not enumerable");
    }());

    console.log("PART ONE SUMMARY: " + passed + " passed, " + failed + " failed.");
    if (failed > 0) {
        throw Error("Part one tests failed: " + failed);
    }
}());
