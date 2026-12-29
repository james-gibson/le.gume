---
title: Pearl — recompute a 42i position from one reading
description: One request, two anchors, and the rotation between them; the invariant is 42√2, and the tool says whether the reading is uniform.
order: 4
updated: 2026-12-29
slots: anchor, probe, charges
presumes: go-1.23, isotope-repo, stdin-json, no-network, no-write
tags: isotope, 42i, trust, rotation
seeds: isotopes, 42i
---

# Pearl — recompute a 42i position from one reading

Pearl is a round pickling onion: one small thing, nested inside other dishes. The `42i` primitive
is the same shape — one position, one reading, used by the rungs, the consensus quorum, and the
[coordinate page](/docs/42i) that asks whether it can carry a proof.

The point of the isotope is not the arithmetic. It is that **a reading you cannot re-run is a
claim**, and this one takes a single JSON request and a Go toolchain.

## What it proves

A position in `42i` space is reproducible from inputs a reader can see. Two anchors (`42` and `42i`)
are projected in one run; the rotation between them is the invariant `42 − 42i`, not a fitted
constant. The tool reports `uniform` and `matches_invariant` beside the numbers, so a record without
its command is visibly incomplete.

It does not prove anything about the Riemann hypothesis. The coordinate is the part that runs;
the 42i ledger target is proved by importing a separate source-built upstream witness claim through
the checked bridge, and the ledger records that provenance. [The coordinate page](/docs/42i) keeps
the two apart.

## The parts

| Part | What it is | What it decides |
| --- | --- | --- |
| `cmd/rotation` | one Go command, stdin JSON to stdout JSON | the reading and both anchors |
| `plane` | the projection: one complex value per plane | what a position is |
| `charges` | the `±1` labels for the planes | which planes exist |
| `probe` | the node string the reading is taken at | where in the tree it lands |
| `42` and `42i` | the two anchors, fixed per run and never mixed | nominal against hypothesis |
| the rotation | `displacement_real`, `displacement_imag`, `magnitude`, `angle_deg` | the invariant |

The anchors are the model's own: `plane/doc.go` says exactly one anchor is fixed per run and never
mixed inside a sort.

## Run it

```sh
git clone https://github.com/james-gibson/isotope
cd isotope
go run ./cmd/rotation <<'JSON'
{"requests":[{"id":"probe","charges":[1,-1],"probe":"root"}]}
JSON
```

The response is one frame per anchor plus the rotation between them:

```text
"42":  key_real -97.50097322084102   key_imag 57.917449879852114   magnitude 113.40577930421507
"42i": key_real -25.365925882627074  key_imag -73.82588363070445  magnitude 78.06209893243485

rotation: displacement 42 − 42i, magnitude 59.396969619669996, angle −45°,
          uniform true, matches_invariant true
```

The exact request is in
[`examples/pearl/rotation.json`](https://github.com/james-gibson/le.gume/blob/main/examples/pearl/rotation.json).
The guard parses every JSON file in `examples/`, so the request cannot rot into a broken example.

The interesting number is not `113.4057` or `78.0621` — those depend on the probe. It is
`59.39697`, because `|42 − 42i| = 42√2` for any probe that resolves. A reading that changes it has
moved the anchors, not the subject.

## The slots

| Slot | Question | Example |
| --- | --- | --- |
| `anchor` | Which anchor is the reference for the claim: proven consensus or working hypothesis? | `42` |
| `probe` | Which node string should the reading be taken at? | `root` |
| `charges` | Which `±1` plane labels does the reading use? | `1,-1` |

A shortcut can bind some of them. `…?anchor=42&probe=root` means "read at the real anchor and the
root node; ask me for the charges".

Binding `anchor` does not change the tool's output — the tool always computes both frames. It
records which of the two you are treating as the claim, which is the decision the tool cannot make
for you.

## Agent prompt

```text
You are implementing le.gume isotope pearl (recompute a 42i position from one reading).

Bound slots: probe=root
Ask for any slot that is not bound above, one question at a time:
  anchor  — is the reference 42 (proven consensus) or 42i (working hypothesis)?
  charges — which ±1 plane labels does the reading use?
Then:
1. Clone https://github.com/james-gibson/isotope and run `go run ./cmd/rotation` with one
   request carrying the charges and probe.
2. Report both frames and the rotation. Keep displacement, magnitude, angle, uniform and
   matches_invariant together; a magnitude without its command is not a reading.
3. Check `uniform` and `matches_invariant`. If either is false, stop and report the input,
   not an interpretation.
4. Do not infer a theorem from the output. If the claim is about the Riemann hypothesis,
   hand it to /docs/42i and report the ledger's recorded provenance: the target is proved there
   via the imported source-built witness bridge, not by this coordinate.
Report: the request used, the two frames, the invariant, and which anchor you treated as nominal.
```

## What it costs

- **A Go toolchain and a checkout.** The reading is not a service; it is a command you run. That is
  the point, and it is also one more runtime to keep.
- **A weight table that is not calibrated.** The distance is the model's output, not a fitted
  measurement. `MATH.md` says deriving from those integers does not converge; the reading is
  reproducible, not validated.
- **The `±1` degeneracy.** Under `z_j → exp(i·q_j·θ)·z_j`, `+1` and `−1` planes have equal magnitude
  and opposite sense. A per-plane rate derived from the magnitude is necessarily the same on both;
  the only per-plane difference the model supplies is the phase. That is a real limit on what this
  reading can distinguish.
- **An invariant that does not vary.** `[1,-1]`, `[1,1]`, `[1,-1,1]` and `[1,-1,1,-1]` all return
  `42, −42, uniform, matches_invariant`. The invariant is the point; it is also why the reading
  cannot be evidence for a particular charge set.
- **Quarantine, not a verdict.** The frame carries `quarantined`; a `true` means the projection set
  something aside, not that the caller is untrusted.

## Take this, not that

**Take:** the two-anchor reading; `uniform` and `matches_invariant` beside the numbers; the exact
request in the report; the clone-and-run command.

**Leave:** a stored reading with no command; a single anchor presented as the invariant; any claim
that a `59.39697` magnitude is evidence in a domain it cannot see; a per-plane rate derived from the
rotation.

## What would break it

- **Mixing anchors inside one sort.** `plane` refuses it by design; a wrapper that averages the two
  frames has broken the model.
- **A probe that does not resolve.** The result carries an `error` instead of frames. That is the
  tool telling you the input was wrong, not the model telling you the answer.
- **Charges beyond `±1`.** Admissibility is vacuous at `±1` — every pair is admissible — and
  becomes a real gate beyond it. A reading that treats `±1` admissibility as a filter has read a
  vacuous condition as a finding.
- **Treating the invariant as a proof.** The rotation confirms the anchors; it says nothing about
  the Riemann hypothesis, the critical line, or any zero.
- **A different projection.** The anchor names and the charge semantics belong to the model, not to
  the request. A reading from another version of the projection is a different reading, even if the
  numbers look the same.
