"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {usernameHandlers} = require("./usernameAuth");

const request = {app: {appId: "test"}, rawRequest: {ip: "127.0.0.1"}};
const input = {username: " Test ", password: "synthetic"};
function fixture({record, disabled, mfa, locked, verified = "u", limit = async () => {}} = {}) {
    const user = {uid: "u", email: "test@example.test", disabled, multiFactor: {enrolledFactors: mfa ? [{}] : []}};
    const db = {
        collection: () => ({doc: key => ({get: async () => ({exists: !!record, data: () => key === "test" && record})})}),
        doc: () => ({get: async () => ({exists: !!locked})}),
    };
    const auth = {
        getUser: async () => user, getUserByEmail: async () => user,
        createCustomToken: async uid => "ticket-" + uid,
    };
    return usernameHandlers({db, auth, limit, verify: async () => verified});
}
test("new and legacy lookup expose only availability and the authenticated ticket", async () => {
    for (const record of [{uid: "u"}, {email: "test@example.test"}]) {
        const service = fixture({record});
        assert.deepEqual(await service.checkUsernameAvailability(input, request), {available: false});
        assert.deepEqual(await service.signInWithUsername(input, request), {token: "ticket-u"});
    }
});
test("unknown, disabled, multi-factor, mismatched and deleting accounts fail closed", async () => {
    for (const state of [{record: null}, {disabled: true}, {mfa: true}, {verified: "other"}, {locked: true}]) {
        const service = fixture({record: {uid: "u"}, ...state});
        await assert.rejects(service.signInWithUsername(input, request), {code: "permission-denied", message: "Incorrect username or password."});
    }
});
test("limit counters omit credentials and run before the lookup", async () => {
    const subjects = [];
    const limit = async ({subject}) => subjects.push(subject);
    await fixture({record: {uid: "u"}, limit}).signInWithUsername(input, request);
    assert.deepEqual(subjects, ["127.0.0.1", "test"]);
});
test("App Check is required outside the emulator", async () => {
    if (process.env.FUNCTIONS_EMULATOR === "true") return;
    await assert.rejects(fixture().checkUsernameAvailability(input, {rawRequest: {}}), {code: "unauthenticated"});
});
