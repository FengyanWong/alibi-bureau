'use strict';

// Run with: node verify.cjs
const assert = require('node:assert/strict');
const engine = require('./dist/engine.js');

function independentCheck(c) {
  // Use room -> person assignments (the game solver represents the reverse).
  // A fixture with a accidentally embedded answer cannot influence this enumeration.
  const rooms = c.rooms.map(room => room.id);
  const people = c.suspects.map(person => person.id);
  const records = c.clues.flatMap(clue => clue.facts);
  assert.equal(new Set(rooms).size, 5);
  assert.equal(new Set(people).size, 5);
  const culprits = new Set();
  let worlds = 0;
  function satisfies(occupants, fact) {
    if (fact.type === 'occupant') return fact.people.includes(occupants[fact.room]);
    if (fact.type === 'pair') {
      return fact.rooms.every(room => fact.people.includes(occupants[room]));
    }
    const listed = fact.rooms.some(room => occupants[room] === fact.person);
    if (fact.type === 'in') return listed;
    if (fact.type === 'out') return !listed;
    throw new Error('Unexpected record type: ' + fact.type);
  }
  function place(roomIndex, assigned, remaining) {
    if (roomIndex === rooms.length) {
      if (records.every(fact => satisfies(assigned, fact))) {
        worlds++;
        culprits.add(assigned[c.crimeRoom]);
      }
      return;
    }
    for (const person of remaining) {
      assigned[rooms[roomIndex]] = person;
      place(roomIndex + 1, assigned, remaining.filter(other => other !== person));
    }
  }
  place(0, {}, people);
  return {candidates: people.filter(person => culprits.has(person)), worldCount: worlds};
}

const forensicPatterns = new Set();
const culpritTotals = {};
const proofSizes = {};
const settings = new Set();
for (let i = 2; i <= 1001; i++) {
  const c = engine.getCase(i);
  assert.deepEqual(c, engine.getCase(String(i).padStart(6, '0')), 'Seed failed to replay: ' + i);
  settings.add(c.location);
  const scene = c.rooms.find(room => room.id === c.crimeRoom).name;
  const roomNames = Object.fromEntries(c.rooms.map(room => [room.id, room.name]));
  const canonicalFacts = c.clues.flatMap(clue => clue.facts.map(fact => [
    fact.type, fact.person || '', [...(fact.people || [])].sort(), roomNames[fact.room] || '',
    (fact.rooms || []).map(id => roomNames[id]).sort()
  ])).map(JSON.stringify).sort();
  const fingerprint = JSON.stringify([scene, canonicalFacts]);
  assert(!forensicPatterns.has(fingerprint), 'Duplicate forensic puzzle: ' + i);
  forensicPatterns.add(fingerprint);
  const full = engine.solve(c);
  assert.deepEqual(full, independentCheck(c), 'Independent solver mismatch: ' + i);
  assert.equal(full.candidates.length, 1, 'Non-unique culprit: ' + i);
  assert(full.worldCount > 0);
  const culprit = full.candidates[0];
  culpritTotals[culprit] = (culpritTotals[culprit] || 0) + 1;
  const explanation = engine.explain(c);
  assert.equal(explanation.culprit, culprit);
  assert.equal(explanation.steps.length, explanation.clueIds.length);
  const proofLength = explanation.clueIds.length;
  assert(proofLength >= 3, 'Single- or two-record shortcut: ' + i);
  proofSizes[proofLength] = (proofSizes[proofLength] || 0) + 1;
  assert(engine.checkAccusation(c, culprit, explanation.clueIds).correct);
  assert.equal(engine.checkAccusation(c, culprit, []).reason, 'incomplete');
  for (const id of explanation.clueIds) {
    const incomplete = explanation.clueIds.filter(other => other !== id);
    assert.equal(engine.checkAccusation(c, culprit, incomplete).reason, 'incomplete');
  }
  for (const suspect of c.suspects.filter(s => s.id !== culprit)) {
    assert.equal(engine.checkAccusation(c, suspect.id, c.clues.map(r => r.id)).reason, 'wrong-suspect');
  }
  // A partial citation must give identical feedback for every still-possible
  // suspect, including innocents, and reject only people excluded by that citation.
  for (const cited of [[], ...c.clues.map(record => [record.id])]) {
    const possible = engine.solve(c, cited).candidates;
    assert(possible.length > 1);
    for (const {id} of c.suspects) {
      const finding = engine.checkAccusation(c, id, cited);
      assert.equal(finding.correct, false);
      assert.equal(finding.reason, possible.includes(id) ? 'incomplete' : 'wrong-suspect');
    }
  }
  assert.equal(engine.solve(c, []).worldCount, 120);
  for (const record of c.clues) for (const fact of record.facts) {
    assert(engine.factText(c, fact).length > 10);
  }
}

const authored = engine.getCase('001');
assert.equal(authored.title, 'The Last Broadcast');
assert.deepEqual(engine.getCase('1'), authored);
assert.deepEqual(engine.getCase('the-last-broadcast'), authored);
assert.deepEqual(engine.solve(authored), independentCheck(authored));
const storyProof = engine.explain(authored);
assert.equal(storyProof.culprit, 'iris');
assert.equal(storyProof.clueIds.length, 4);
for (const ids of [['E1', 'E2', 'E4', 'E3'], ['E1', 'E2', 'E4', 'E5']]) {
  assert(engine.checkAccusation(authored, 'iris', ids).correct);
}
assert.equal(engine.checkAccusation(authored, null, []).reason, 'no-suspect');
assert.deepEqual(engine.getCase('Milky Way 📡'), engine.getCase('Milky Way 📡'));
assert.equal(engine.getCase('Milky Way 📡').seed, 'Milky Way 📡');
assert.equal(engine.solve(engine.getCase('Milky Way 📡')).candidates.length, 1);
console.log(JSON.stringify({verifiedGeneratedCases: forensicPatterns.size, settings: settings.size,
  culpritTotals, minimumProofSizes: proofSizes, authoredCase: authored.title, authoredProofLength: storyProof.clueIds.length}, null, 2));
