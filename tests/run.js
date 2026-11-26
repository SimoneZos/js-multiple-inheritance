"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

function runSuite(sourceFile, testFile) {
    const context = vm.createContext({ console });
    const sourcePath = path.join(__dirname, "..", sourceFile);
    const testPath = path.join(__dirname, "..", testFile);

    const sourceCode = fs.readFileSync(sourcePath, "utf8");
    const testCode = fs.readFileSync(testPath, "utf8");

    vm.runInContext(sourceCode, context, { filename: sourceFile });
    vm.runInContext(testCode, context, { filename: testFile });
}

runSuite("src/prototype-inheritance.js", "tests/prototype-inheritance.test.js");
runSuite("src/class-inheritance.js", "tests/class-inheritance.test.js");
