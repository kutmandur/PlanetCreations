"use strict";
const crypto = require("node:crypto");
const {Timestamp} = require("firebase-admin/firestore");
const {getLocationId, estimateShardBytes, MAX_SHARD_BYTES} = require("./scalableMapIndex");
const contributorIds = data => [...new Set((Array.isArray(data?.contributorIds) ? data.contributorIds : [])
    .filter(id => typeof id === "string" && id.length > 0))].sort();

// One-time migration: modify only an existing public entry. Transactional source
// re-read prevents a stale contributor snapshot from reviving moderated content.
async function backfillContributorEntry(db, creationId) {
    return db.runTransaction(async tx => {
        const creation = await tx.get(db.doc(`creations/${creationId}`));
        if (!creation.exists) return "missing";
        const data = creation.data(), game = data.game;
        if (data.moderationWithheld === true || typeof game !== "string" || !game || game.includes("/")) return "excluded";
        const stateRef = db.doc(`searchIndexState/${game}`);
        const location = await tx.get(db.doc(`searchIndexLocations/${getLocationId(game, creationId)}`));
        if (!location.exists) return "unindexed";
        const shardRef = db.doc(`searchIndexShards/${location.data().shardId}`);
        const [state, shard] = await Promise.all([tx.get(stateRef), tx.get(shardRef)]);
        const existing = shard.data()?.e?.[creationId];
        if (!state.exists || !existing || existing.hidden === true) return "unindexed";
        const co = contributorIds(data);
        if (JSON.stringify(existing.co || []) === JSON.stringify(co) && Array.isArray(existing.co)) return "unchanged";
        const next = {...shard.data(), e: {...shard.data().e, [creationId]: {...existing, co}}, r: crypto.randomUUID(), u: Timestamp.now()};
        next.b = estimateShardBytes(next);
        if (next.b > MAX_SHARD_BYTES) throw new Error("Contributor migration exceeds shard limit; split required");
        const revisions = {...(state.data().revisions || {}), [shardRef.id]: next.r};
        tx.set(shardRef, next);
        tx.set(stateRef, {revisions: Buffer.byteLength(JSON.stringify(revisions)) < 200 * 1024 ? revisions : null, updatedAt: Timestamp.now()}, {merge: true});
        return "updated";
    });
}
module.exports = {contributorIds, backfillContributorEntry};
