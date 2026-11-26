// Comprehensive verification suite for part_two.js (loaded BEFORE this file)

(function () {
    let passed = 0;
    let failed = 0;

    function assertEqual(actual, expected, description) {
        if (actual === expected) {
            passed++;
        } else {
            failed++;
            console.log(
                "FAIL [part_two]: " + description +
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
                "FAIL [part_two]: " + description +
                " | threw=" + threw +
                " err=" + (err ? err.toString() : "none")
            );
        }
    }

    // -------------------------------------------------------------------------
    // 1. Exact assignment examples (Pages 5 and 6)
    // -------------------------------------------------------------------------
    (function testAssignmentExample1() {
        var class0 = createClass("Class0", null);
        class0.func = function (arg) { return "func0: " + arg; };
        var class1 = createClass("Class1", [class0]);
        var class2 = createClass("Class2", []);
        class2.func = function (arg) { return "func2: " + arg; };
        var class3 = createClass("Class3", [class1, class2]);
        var obj3 = class3.new();
        var result = obj3.call("func", ["hello"]);
        assertEqual(result, "func0: hello", "PDF Example 1 (depth-first over breadth-first)");
    }());

    // PDF Example 2 (Page 5) — also tests sloppy-mode undeclared globals after part_two.js!
    class0 = createClass("Class0", null);
    class0.func = function (arg) { return "func0: " + arg; };
    class1 = createClass("Class1", [class0]);
    class2 = createClass("Class2", []);
    class3 = createClass("Class3", [class2, class1]);
    obj3 = class3.new();
    result = obj3.call("func", ["hello"]);
    assertEqual(result, "func0: hello", "PDF Example 2 (searches second superclass branch)");

    // PDF Example 3 (Page 5)
    class0 = createClass("Class0", null);
    class0.func = function (arg) { return "func0: " + arg; };
    var obj0 = class0.new();
    result = obj0.call("func", ["hello"]);
    assertEqual(result, "func0: hello", "PDF Example 3 (method in object's own class)");

    // PDF Circular Inheritance Example (Page 6)
    (function testAssignmentCircularExample() {
        var c0 = createClass("Class 0", null);
        var c1 = createClass("Class 1", [c0]);
        assertThrows(function () {
            c0.addSuperClass(c1);
        }, "Circular", "PDF Page 6 circular superclass example throws error");
    }());

    // -------------------------------------------------------------------------
    // 2. Dynamic methods on instances (Pages 3-4) & dynamic class updates
    // -------------------------------------------------------------------------
    (function testDynamicMethods() {
        var Animal = createClass("Animal", null);
        Animal.speak = function () { return "generic"; };

        var Dog = createClass("Dog", [Animal]);
        Dog.speak = function () { return "woof"; };

        var d1 = Dog.new();
        var d2 = Dog.new();

        assertEqual(d1.call("speak", []), "woof", "class overrides superclass");

        // Add method directly to d1 without involving class definition
        d1.speak = function () { return "custom bark"; };
        d1.trick = function (t) { return "performs " + t; };

        assertEqual(d1.call("speak", []), "custom bark", "instance own method shadows class method");
        assertEqual(d1.call("trick", ["roll"]), "performs roll", "instance-only method found");
        assertEqual(d2.call("speak", []), "woof", "sibling instance unaffected");
        assertThrows(function () {
            d2.call("trick", ["roll"]);
        }, "not found", "sibling instance does not see d1's own method");

        // Add method to superclass AFTER instantiation
        Animal.breathe = function () { return "inhale"; };
        assertEqual(d2.call("breathe", []), "inhale", "late superclass method visible on existing instance");

        // Add superclass dynamically AFTER instantiation
        var Runner = createClass("Runner", null);
        Runner.run = function (speed) { return "running at " + speed; };
        Dog.addSuperClass(Runner);
        assertEqual(d2.call("run", [30]), "running at 30", "dynamically added superclass visible on existing instance");
    }());

    // -------------------------------------------------------------------------
    // 3. `this` binding (delegation / polymorphism)
    // -------------------------------------------------------------------------
    (function testThisBinding() {
        var Shape = createClass("Shape", null);
        Shape.describe = function () {
            return this.label + ": area=" + this.call("area", []);
        };
        Shape.area = function () { return 0; };

        var Rect = createClass("Rect", [Shape]);
        Rect.setSize = function (w, h) {
            this.w = w;
            this.h = h;
        };
        Rect.area = function () { return this.w * this.h; };

        var r = Rect.new();
        r.label = "box";
        r.call("setSize", [4, 5]);
        assertEqual(r.call("describe", []), "box: area=20", "this bound to instance across superclass/subclass calls");
    }());

    // -------------------------------------------------------------------------
    // 4. Deep DFS precedence & diamond inheritance
    // -------------------------------------------------------------------------
    (function testComplexDFSAndDiamond() {
        var Root = createClass("Root", null);
        Root.which = function () { return "Root"; };

        var L1 = createClass("L1", [Root]);
        var L2 = createClass("L2", [L1]);

        var R1 = createClass("R1", [Root]);
        R1.which = function () { return "R1"; };
        R1.rightOnly = function () { return "from R1"; };
        var R2 = createClass("R2", [R1]);

        var Leaf = createClass("Leaf", [L2, R2]);
        var inst = Leaf.new();
        assertEqual(inst.call("which", []), "Root", "DFS visits L2 -> L1 -> Root before R2 -> R1");
        assertEqual(inst.call("rightOnly", []), "from R1", "DFS backtracks to R2 -> R1");

        // Diamond via addSuperClass must succeed
        var Leaf2 = createClass("Leaf2", [L2]);
        Leaf2.addSuperClass(R2);
        var inst2 = Leaf2.new();
        assertEqual(inst2.call("rightOnly", []), "from R1", "diamond via addSuperClass works");

        // Exhausted search on diamond terminates cleanly
        assertThrows(function () {
            inst.call("missingMethod", []);
        }, "not found", "missing method on diamond throws error");
    }());

    // -------------------------------------------------------------------------
    // 5. Parameters, falsy/undefined returns, special names
    // -------------------------------------------------------------------------
    (function testParametersAndSpecialNames() {
        var C = createClass("C", null);
        C.sum = function (a, b, c) { return a + b + c; };
        C.retZero = function () { return 0; };
        C.retFalse = function () { return false; };
        C.retUndef = function () { return undefined; };
        C.toString = function () { return "C.toString"; };
        C.notAFunc = "hello";

        var obj = C.new();
        assertEqual(obj.call("sum", [10, 20, 30]), 60, "multiple parameters");
        assertEqual(obj.call("retZero", null), 0, "null params & 0 return");
        assertEqual(obj.call("retFalse"), false, "omitted params & false return");
        assertEqual(obj.call("retUndef", []), undefined, "undefined return does not throw");
        assertEqual(obj.call("toString", []), "C.toString", "overrides Object.prototype.toString");
        assertThrows(function () { obj.call("notAFunc", []); }, "not found", "non-function class property skipped");
        assertThrows(function () { obj.call("sum", {}); }, "Parameters", "plain object rejected as parameters");

        var Plain = createClass("Plain", null);
        var p = Plain.new();
        assertThrows(function () { p.call("toString", []); }, "not found", "Object.prototype.toString not falsely matched");
        assertThrows(function () { p.call("new", []); }, "not found", "classPrototype.new not falsely matched as instance method");
        assertThrows(function () { p.call("addSuperClass", []); }, "not found", "classPrototype.addSuperClass not falsely matched");
    }());

    // -------------------------------------------------------------------------
    // 6. Exhaustive circular inheritance prevention & validation
    // -------------------------------------------------------------------------
    (function testCircularPreventionExhaustive() {
        var A = createClass("A", null);
        assertThrows(function () { A.addSuperClass(A); }, "Circular", "self-inheritance rejected");

        var B = createClass("B", [A]);
        var C = createClass("C", [B]);
        var D = createClass("D", [C]);
        assertThrows(function () { A.addSuperClass(D); }, "Circular", "4-node cycle rejected");
        assertThrows(function () { B.addSuperClass(D); }, "Circular", "mid-chain cycle rejected");

        // Dynamic multi-branch cycle
        var X = createClass("X", null);
        var Y = createClass("Y", null);
        var Z = createClass("Z", [X, Y]);
        var W = createClass("W", [Z]);
        assertThrows(function () { Y.addSuperClass(W); }, "Circular", "multi-branch cycle rejected");

        // Graph remains clean after rejected cycle
        var instA = A.new();
        assertThrows(function () {
            instA.call("missing", []);
        }, "not found", "lookup terminates cleanly after rejected cycle");

        // External mutation of passed superClassList cannot inject a cycle
        var list = [A];
        var E = createClass("E", list);
        list.push(E);
        assertThrows(function () {
            E.new().call("missing", []);
        }, "not found", "defensive copy prevents external mutation cycle");

        // Duplicate non-circular superclass is idempotent
        var F = createClass("F", [A]);
        A.ping = function () { return "pong"; };
        F.addSuperClass(A);
        assertEqual(F.new().call("ping", []), "pong", "duplicate non-circular superclass does not throw");

        // Invalid arguments rejected
        assertThrows(function () { createClass(123, null); }, "className", "non-string className rejected");
        assertThrows(function () { createClass("Bad", "notArray"); }, "superClassList", "invalid superClassList rejected");
        assertThrows(function () { A.addSuperClass(null); }, "Superclass", "null superclass rejected");
        assertThrows(function () { A.addSuperClass(A.new()); }, "Superclass", "instance passed as superclass rejected");
        assertThrows(function () { A.addSuperClass({}); }, "Superclass", "plain object passed as superclass rejected");
    }());

    console.log("PART TWO SUMMARY: " + passed + " passed, " + failed + " failed.");
    if (failed > 0) {
        throw Error("Part two tests failed: " + failed);
    }
}());
