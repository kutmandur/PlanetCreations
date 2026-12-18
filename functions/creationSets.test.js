"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {saveCreationSet, pruneCreationSets} = require("./creationSets");

function fixture() {
    const documents = new Map([
        ["meta/blacklist", {words: ["prohibited"]}],
        ["profiles/owner", {username: "Creator"}],
        ["creations/park", {userId: "owner", game: "planet-coaster-2", moderationWithheld: false}],
        ["creations/zoo", {userId: "owner", game: "planet-zoo"}],
        ["creations/other", {userId: "guest", game: "planet-zoo"}],
        ["creations/hidden", {userId: "owner", game: "planet-zoo", moderationWithheld: true}],
    ]);
    const reads = [];
    const writes = [];
    const db = {
        doc(path) {
            const get = () => ({
                exists: documents.has(path),
                id: path.split("/").at(-1),
                data: () => structuredClone(documents.get(path)),
            });
            return {path, get};
        },
        runTransaction: fn => fn({
            get: ref => ref.get(),
            getAll(...args) {
                assert.deepEqual(args.pop(), {fieldMask: ["userId", "game", "moderationWithheld"]});
                reads.push(args.map(ref => ref.path));
                return args.map(ref => ref.get());
            },
            update(ref, patch) {
                writes.push(ref.path);
                documents.set(ref.path, {...documents.get(ref.path), ...structuredClone(patch)});
            },
        }),
    };
    const save = input => saveCreationSet(db, "owner", input);
    return {db, documents, reads, writes, save};
}

const create = {action: "create", name: "  Parks  ", creationIds: ["park"]};

test("set writes are scoped to the authenticated profile and verify only new members", async () => {
    const {documents, reads, writes, save} = fixture();
    const {creationSets: [set]} = await save({...create, userId: "guest", game: "wrong-game"});
    assert.ok(set.id);
    assert.deepEqual(set, {
        id: set.id, name: "Parks", revision: 1,
        members: [{id: "park", game: "planet-coaster-2"}],
    });
    documents.get("creations/park").moderationWithheld = true;
    const update = {action: "update", setId: set.id, name: "My collection", revision: 1, creationIds: ["zoo", "park"]};
    const {creationSets: [edited]} = await save(update);
    assert.equal(edited.name, "My collection");
    assert.equal(edited.revision, 2);
    assert.deepEqual(edited.members, [{id: "zoo", game: "planet-zoo"}, ...set.members]);
    await save({...update, revision: 2, creationIds: ["park", "zoo"]});
    assert.deepEqual(reads, [["creations/park"], ["creations/zoo"]]);
    assert.deepEqual(writes, Array(3).fill("profiles/owner"));
    assert.equal(documents.get("profiles/owner").username, "Creator");
});

test("set covers trim HTTP(S) URLs, survive omitted updates and clear on empty input", async () => {
    const {save, documents} = fixture();
    const coverUrl = "https://images.example.org/park.jpg?size=full";
    const {creationSets: [set]} = await save({...create, coverUrl: "  " + coverUrl + "  "});
    assert.equal(set.coverUrl, coverUrl);
    const edit = {...create, action: "update", setId: set.id};
    const kept = await save({...edit, revision: 1});
    assert.equal(kept.creationSets[0].coverUrl, coverUrl);
    const replacement = "http://images.example.org/other.png";
    const replaced = await save({...edit, revision: 2, coverUrl: replacement});
    assert.equal(replaced.creationSets[0].coverUrl, replacement);
    const cleared = await save({...edit, revision: 3, coverUrl: ""});
    assert.equal(Object.hasOwn(cleared.creationSets[0], "coverUrl"), false);
    assert.deepEqual(documents.get("profiles/owner").creationSets, cleared.creationSets);
});

test("cover URLs require a hostname, no credentials and at most 2048 UTF-16 units", async () => {
    const {save, reads, writes} = fixture();
    const boundary = "https://images.example.org/".padEnd(2046, "a") + "\uD83C\uDFA2";
    for (const coverUrl of [
        null, 42, "/relative.jpg", "//images.example.org/park.jpg", "https://", "http:park",
        "https:///park", "https://bad host/image", "ftp://images.example.org/park", "data:image/png;base64,AA==",
        "https://username@example.org/", "http://:password@example.org/", boundary + "b",
    ]) {
        await assert.rejects(save({...create, coverUrl}), {code: "invalid-argument"});
    }
    assert.deepEqual(reads, []);
    const {creationSets: [set]} = await save({...create, coverUrl: boundary});
    assert.equal(set.coverUrl, boundary);
    await assert.rejects(save({...create, action: "update", setId: set.id, revision: 1, coverUrl: "javascript:x"}),
        {code: "invalid-argument"});
    assert.equal(writes.length, 1);
});

test("a member cover keeps the selected order and can be replaced, cleared or deselected", async () => {
    const {save} = fixture();
    const input = {...create, creationIds: ["park", "zoo"]};
    const {creationSets: [set]} = await save({...input, coverCreationId: "zoo"});
    assert.deepEqual(set.members.map(member => member.id), ["park", "zoo"]);
    assert.equal(set.coverCreationId, "zoo");
    const edit = {...input, action: "update", setId: set.id};
    const kept = await save({...edit, revision: 1});
    assert.equal(kept.creationSets[0].coverCreationId, "zoo");
    const url = await save({...edit, revision: 2, coverUrl: "https://example.org/park.jpg"});
    assert.equal(url.creationSets[0].coverUrl, "https://example.org/park.jpg");
    assert.equal(Object.hasOwn(url.creationSets[0], "coverCreationId"), false);
    const switched = await save({...edit, revision: 3, coverCreationId: "park"});
    assert.equal(Object.hasOwn(switched.creationSets[0], "coverUrl"), false);
    assert.equal(switched.creationSets[0].coverCreationId, "park");
    const cleared = await save({...edit, revision: 4, coverCreationId: ""});
    assert.equal(Object.hasOwn(cleared.creationSets[0], "coverCreationId"), false);
    await save({...edit, revision: 5, coverCreationId: "park", coverUrl: ""});
    const deselected = await save({...edit, revision: 6, creationIds: ["zoo"]});
    assert.equal(Object.hasOwn(deselected.creationSets[0], "coverCreationId"), false);
});

test("a member cover must belong to the set and cannot be combined with a URL", async () => {
    const {save, writes} = fixture();
    for (const patch of [
        {coverCreationId: "zoo"}, {coverCreationId: null}, {coverCreationId: ["park"]},
        {coverCreationId: "park", coverUrl: "https://example.org/image.jpg"},
    ]) {
        await assert.rejects(save({...create, ...patch}), {code: "invalid-argument"});
    }
    assert.deepEqual(writes, []);
});

test("empty sets, removal of members and deletion leave creations intact", async () => {
    const {save, documents} = fixture();
    const {creationSets: [first]} = await save(create);
    const {creationSets: [, second]} = await save({...create, creationIds: []});
    assert.notEqual(first.id, second.id);
    assert.deepEqual(second.members, []);
    const result = await save({action: "update", setId: first.id, revision: 1, name: "New", creationIds: []});
    assert.deepEqual(result.creationSets[0].members, []);
    const after = await save({action: "delete", setId: first.id, revision: 2});
    assert.deepEqual(after.creationSets, [second]);
    assert.ok(documents.has("creations/park"));
});

test("stale edits and deletes, unknown sets and absent profiles are rejected", async () => {
    const {save, writes, documents} = fixture();
    const {creationSets: [set]} = await save(create);
    for (const action of ["update", "delete"]) {
        const request = {...create, action, setId: set.id};
        await assert.rejects(save(request), {code: "invalid-argument"});
        await assert.rejects(save({...request, revision: 0.5}), {code: "invalid-argument"});
        await assert.rejects(save({...request, revision: 2}), {code: "aborted"});
        await assert.rejects(save({...request, setId: "missing", revision: 1}), {code: "not-found"});
    }
    documents.delete("profiles/owner");
    await assert.rejects(save(create), {code: "not-found"});
    assert.equal(writes.length, 1);
});

test("only owned available creations can be added, even in mixed requests", async () => {
    const {save, writes} = fixture();
    for (const id of ["missing", "other", "hidden"]) {
        await assert.rejects(save({...create, creationIds: ["park", id]}), {code: "permission-denied"});
    }
    assert.deepEqual(writes, []);
});

test("validates input, content policy, UTF-16 name length and member count before reads", async () => {
    const {save, reads, documents} = fixture();
    const name = "a".repeat(78) + "\uD83C\uDFA2";
    const creationIds = Array.from({length: 500}, (_, i) => "member-" + i);
    for (const patch of [
        {action: "unknown"}, {setId: "client-chosen"}, {revision: 1},
        {name: " "}, {name: 1}, {name: "A PROHIBITED name"}, {name: name + "b"},
        {creationIds: undefined}, {creationIds: ["park", "park"]}, {creationIds: ["bad/path"]},
        {creationIds: [...creationIds, "extra"]},
    ]) {
        await assert.rejects(save({...create, ...patch}), {code: "invalid-argument"});
    }
    assert.deepEqual(reads, []);
    for (const id of creationIds) documents.set("creations/" + id, documents.get("creations/park"));
    const {creationSets: [set]} = await save({...create, creationIds, name});
    assert.equal(set.name, name);
    assert.equal(set.members.length, 500);
});

test("limits total metadata across all sets", async () => {
    const {save, documents, writes} = fixture();
    const creationIds = Array.from({length: 500}, (_, i) => "m".repeat(124) + i);
    for (const id of creationIds) documents.set("creations/" + id, documents.get("creations/park"));
    const request = {...create, creationIds};
    await save(request);
    await assert.rejects(save(request), {code: "resource-exhausted"});
    assert.equal(writes.length, 1);
});

test("deletion prunes all affected sets once, keeping empty sets and untouched revisions", async () => {
    const {db, save, documents, writes} = fixture();
    await save({...create, coverCreationId: "park"});
    await save({...create, creationIds: ["zoo", "park"], coverCreationId: "zoo"});
    await save({...create, creationIds: ["zoo"]});
    await pruneCreationSets(db, "owner", "park");
    await pruneCreationSets(db, "owner", "park");
    await pruneCreationSets(db, "missing", "park");
    const sets = documents.get("profiles/owner").creationSets;
    assert.deepEqual(sets.map(set => set.revision), [2, 2, 1]);
    assert.equal(Object.hasOwn(sets[0], "coverCreationId"), false);
    assert.equal(sets[1].coverCreationId, "zoo");
    assert.deepEqual(sets.map(set => set.members.map(member => member.id)), [[], ["zoo"], ["zoo"]]);
    assert.equal(writes.length, 4);
    assert.ok(!documents.has("profiles/missing"));
});
