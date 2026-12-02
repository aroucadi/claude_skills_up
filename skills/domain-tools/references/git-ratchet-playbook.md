# Git Ratchet Autonomous Loop Playbook

This reference specifies the operational architecture for autonomous research and development loops based on the Karpathy autoresearch pattern.

---

## 1. Architectural Invariant: Mutable vs. Immutable Paths

The fundamental failure mode in autonomous coding loops is **eval-gaming** or **reward-hacking**: when the agent is allowed to modify the evaluator, benchmark, or unit tests to claim artificial success.

```
+-------------------------------------------------------------+
|                      Git Ratchet Loop                       |
|                                                             |
|  [train.py] <--- Agent Mutable Paths                        |
|                                                             |
|  [prepare.py, eval_harness.py] <--- Strictly IMMUTABLE     |
|                                     (Protected by Exit 2)   |
+-------------------------------------------------------------+
```

### Path Classification:
- **`mutablePaths`:** Files the agent is invited to optimize (e.g., `train.py`, `model.py`, feature code).
- **`immutablePaths`:** Benchmark datasets, evaluators, verification harnesses (e.g., `prepare.py`, `eval_harness.py`, `golden-regression-set.json`).

---

## 2. Ratchet Configuration Schema (`ratchet-config.json`)

```json
{
  "mutablePaths": ["train.py"],
  "immutablePaths": ["prepare.py", "eval_harness.py"],
  "metricName": "val_bpb",
  "direction": "minimize",
  "timeBudgetSeconds": 300,
  "onImprovement": "git commit -am 'ratchet: improved val_bpb'",
  "onRegression": "git checkout -f HEAD",
  "onTimeoutOrCrash": "git checkout -f HEAD"
}
```

---

## 3. The 4-Step Ratchet State Machine

1. **Step 1 — Hypothesis & Edit:** Agent modifies code strictly within `mutablePaths`.
2. **Step 2 — Deterministic Run:** Harness runs the immutable evaluation script under a fixed time budget.
3. **Step 3 — Metric Comparison:**
   - If `metric < best_metric` (for minimize): Execute `onImprovement` command (`git commit`). Record new baseline.
   - If `metric >= best_metric`: Execute `onRegression` command (`git checkout -f HEAD`). Revert dirty state.
   - If script crashes or times out: Execute `onTimeoutOrCrash` command (`git checkout -f HEAD`).
4. **Step 4 — State Ledger Update:** Write outcome to `claude-progress.txt` and continue next turn.
