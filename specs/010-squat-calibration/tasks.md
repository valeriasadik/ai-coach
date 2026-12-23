# 010 — tasks

Spec: `spec.md`. Plan: `plan.md`. One task at a time, one commit per task, and
`npm run check` green before each.

**For the January MVP** (product spec 4.6): A, B, T12, T14 and T15. T11, T13 and the rest
follow while people are using it.

Done before starting: the seven truth files are in `data/private/clips/` (judged by
Claude, waiting for Valeria's confirmation).

## A. Clips as test data
- [x] **T01** Move landmarks → `FrameSample` into `domain/frame-sample.ts`, with tests. No change in results
- [x] **T02** Clip and truth file schemas; dev-only endpoint and "Save clip data" button (acceptance 1)
- [x] **T03** Save the seven clips from the app
- [x] **T04** `compare`, the clip test and `knownMistakes`; skipped when there are no clips (acceptance 2)
- [x] **T05** `npm run calibrate` report. Today's mistakes were already written in T04, 20 in five of the seven clips

## B. Only the set counts
- [ ] **T06** One leg per clip, for measuring and drawing (acceptance 10)
- **T07** Withdrawn: the review already reads both modes at the same rate (spec B8)
- [ ] **T08** `findSetWindow`, tested on synthetic walking and on the clips
- [ ] **T09** `reviewSet`, set-up checks and scale read only the window (acceptance 4)
- [ ] **T10** A rep starts when the hip really goes down; steady check per rep (acceptance 3)

## C. Checks that see the fault
- [ ] **T11** Feet check and `requires` (acceptance 6)
- [ ] **T12** "Borderline" result: rules, count, fix, screens and `compare`
- [ ] **T13** Trunk and shin balance replaces the old trunk check; choose its borderline width (acceptance 5)

## D. Depth and the count
- [ ] **T14** Depth from the thigh angle, with its borderline range; review the 160° full stand (acceptance 12)
- [ ] **T15** Lowering and speed leave the count, the score and the fix; new fix order (acceptance 7)

## Proof
- [ ] **T16** "Best" and "Faster" agree: same reps, same fix, and live speed within 10% (acceptance 11)
- [ ] **T17** Valeria films: two new clips, one good and one bad, judged before grading; one clip with the 100 cm stick
- [ ] **T18** Final test on the new clips and the 100 cm check; results written in the spec (acceptance 8, 9)
