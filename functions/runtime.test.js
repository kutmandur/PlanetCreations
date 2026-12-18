"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

const exportedFunctions = require("./index");

test("exports every function as a second-generation endpoint", () => {
  const endpoints = Object.entries(exportedFunctions);

  for (const required of ['saveCreationSet', 'voteOnCreation', 'setEventVote', 'recordCreationView', 'queueDiscordLink', 'queueDiscordCreation', 'cleanupAccountBallots']) assert.ok(exportedFunctions[required], required);
  for (const [name, fn] of endpoints) {
    assert.equal(
      fn.__endpoint?.platform,
      "gcfv2",
      `${name} must remain a second-generation function`,
    );
  }
});

test("requires login before changing creation sets", async () => {
  await assert.rejects(
    exportedFunctions.saveCreationSet.run({data: {action: "create", name: "Parks", creationIds: []}}),
    {code: "unauthenticated"},
  );
});

test("requires login before serving public creation ride-analysis chunks", async () => {
  await assert.rejects(
    exportedFunctions.getCreationRideAnalysisChunk.run({
      data: {creationId: "public-creation", offset: 0},
    }),
    (error) => error.code === "unauthenticated",
  );
});

test("keeps the established execution identity during migration", () => {
  for (const [name, fn] of Object.entries(exportedFunctions)) {
    assert.equal(
      fn.__endpoint.serviceAccountEmail,
      "planetcreationsdotnet@appspot.gserviceaccount.com",
      `${name} must use the audited service account`,
    );
  }
});

test("limits archive processing concurrency and scale", () => {
  const archiveFunctions = [
    "createCollaboration",
    "deleteCollaboration",
    "finalizeBackupUpload",
    "finalizeCollaborationVersion",
    "publishCollaboration",
    "refreshCreationGameMetadata",
  ];

  for (const name of archiveFunctions) {
    const endpoint = exportedFunctions[name].__endpoint;
    const processesLargePackage = ['createCollaboration', 'finalizeBackupUpload', 'finalizeCollaborationVersion', 'refreshCreationGameMetadata'].includes(name);
    assert.equal(endpoint.availableMemoryMb, processesLargePackage ? 2048 : 1024);
    assert.equal(endpoint.cpu, 1);
    assert.equal(endpoint.concurrency, processesLargePackage ? 1 : 2);
    assert.equal(endpoint.maxInstances, 5);
    assert.equal(endpoint.minInstances, 0);
  }
});

test("keeps background triggers on gen-1 CPU behavior initially", () => {
  const endpoint = exportedFunctions.syncCreationToSearchIndex.__endpoint;

  assert.equal(endpoint.cpu, "gcf_gen1");
  assert.equal(endpoint.concurrency, 1);
  assert.equal(endpoint.maxInstances, 10);
  assert.equal(endpoint.minInstances, 0);
});

test("keeps request functions inside the regional Cloud Run CPU quota", () => {
  const endpoint = exportedFunctions.getBackupDownloadUrl.__endpoint;

  assert.equal(endpoint.cpu, "gcf_gen1");
  assert.equal(endpoint.concurrency, 1);
  assert.equal(endpoint.maxInstances, 10);
  assert.equal(endpoint.minInstances, 0);
});

test("prevents scheduled maintenance jobs from overlapping", () => {
  for (const name of [
    "cleanupUnverifiedUsers",
    "maintainSecurityState",
    "sweepLiveStreams",
    "pollCommunityYoutubeIndexes",
  ]) {
    const endpoint = exportedFunctions[name].__endpoint;
    assert.equal(endpoint.maxInstances, 1);
    assert.equal(endpoint.minInstances, 0);
  }
});
