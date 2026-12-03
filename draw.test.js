import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { drawGroups, shuffle } from "./draw.js";

function makePeople(total, leaderIds = []) {
    return Array.from({ length: total }, (_, index) => ({
        id: index + 1,
        name: `Person ${index + 1}`,
        isLeader: leaderIds.includes(index + 1)
    }));
}

function allMemberIds(groups) {
    return groups.flatMap((group) => group.members.map((person) => person.id));
}

describe("shuffle", () => {
    test("returns a new array with the same elements", () => {
        const original = [1, 2, 3, 4, 5];
        const result = shuffle(original);

        assert.notStrictEqual(result, original);
        assert.deepEqual([...result].sort((a, b) => a - b), [1, 2, 3, 4, 5]);
        assert.deepEqual(original, [1, 2, 3, 4, 5]);
    });
});

describe("drawGroups - validation", () => {
    test("rejects an invalid number of groups", () => {
        for (const value of [0, -1, 1.5, NaN]) {
            const result = drawGroups(makePeople(4), value, null, "none");
            assert.ok(result.error, `expected an error for ${value}`);
        }
    });

    test("rejects an invalid maximum of members", () => {
        for (const value of [0, -2, 1.5]) {
            const result = drawGroups(makePeople(4), 2, value, "none");
            assert.ok(result.error, `expected an error for ${value}`);
        }
    });

    test("rejects more groups than people", () => {
        const result = drawGroups(makePeople(2), 3, null, "none");
        assert.ok(result.error);
    });

    test("rejects when people do not fit within the member limit", () => {
        const result = drawGroups(makePeople(6), 2, 2, "none");
        assert.ok(result.error);
    });

    test("rejects manual mode with the wrong number of leaders", () => {
        const tooFew = drawGroups(makePeople(6, [1]), 2, null, "manual");
        const tooMany = drawGroups(makePeople(6, [1, 2, 3]), 2, null, "manual");

        assert.ok(tooFew.error);
        assert.ok(tooMany.error);
    });
});

describe("drawGroups - distribution", () => {
    test("places every person in exactly one group", () => {
        const people = makePeople(10);
        const { groups } = drawGroups(people, 3, null, "none");

        const ids = allMemberIds(groups).sort((a, b) => a - b);
        assert.deepEqual(ids, people.map((person) => person.id));
    });

    test("creates the requested number of groups", () => {
        const { groups } = drawGroups(makePeople(9), 3, null, "none");
        assert.equal(groups.length, 3);
    });

    test("keeps groups balanced (size difference of at most 1)", () => {
        const cases = [[6, 2], [7, 2], [10, 3], [11, 4], [5, 5]];

        for (const [total, groupsCount] of cases) {
            for (const mode of ["none", "random"]) {
                const { groups } = drawGroups(makePeople(total), groupsCount, null, mode);
                const sizes = groups.map((group) => group.members.length);

                assert.ok(
                    Math.max(...sizes) - Math.min(...sizes) <= 1,
                    `unbalanced groups for ${total} people, ${groupsCount} groups, mode ${mode}: ${sizes}`
                );
            }
        }
    });

    test("respects the maximum of members per group", () => {
        const { groups } = drawGroups(makePeople(7), 2, 4, "none");
        assert.ok(groups.every((group) => group.members.length <= 4));
    });

    test("accepts an exact fit for the member limit", () => {
        const { groups, error } = drawGroups(makePeople(8), 2, 4, "none");

        assert.equal(error, undefined);
        assert.deepEqual(groups.map((group) => group.members.length), [4, 4]);
    });

    test("does not modify the original list of people", () => {
        const people = makePeople(6, [1, 2]);
        const snapshot = structuredClone(people);

        drawGroups(people, 2, null, "manual");

        assert.deepEqual(people, snapshot);
    });

    test("produces different results across draws", () => {
        const people = makePeople(8);
        const outcomes = new Set();

        for (let i = 0; i < 30; i++) {
            const { groups } = drawGroups(people, 2, null, "none");
            outcomes.add(JSON.stringify(groups.map((group) => group.members.map((person) => person.id))));
        }

        assert.ok(outcomes.size > 1);
    });
});

describe("drawGroups - leader modes", () => {
    test("none: groups have no leader", () => {
        const { groups } = drawGroups(makePeople(6), 2, null, "none");
        assert.ok(groups.every((group) => group.leader === null));
    });

    test("manual: uses the marked people, one per group", () => {
        const { groups } = drawGroups(makePeople(6, [2, 5]), 2, null, "manual");

        const leaderIds = groups.map((group) => group.leader.id).sort((a, b) => a - b);
        assert.deepEqual(leaderIds, [2, 5]);

        for (const group of groups) {
            assert.equal(group.members[0].id, group.leader.id);
            assert.equal(group.members.filter((person) => person.isLeader).length, 1);
        }
    });

    test("random: every group gets a different leader that belongs to it", () => {
        const { groups } = drawGroups(makePeople(9), 3, null, "random");

        for (const group of groups) {
            assert.ok(group.leader);
            assert.ok(group.members.some((person) => person.id === group.leader.id));
        }

        const leaderIds = new Set(groups.map((group) => group.leader.id));
        assert.equal(leaderIds.size, 3);
    });
});