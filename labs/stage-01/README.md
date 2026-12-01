# STAGE 01 LAB: Deterministic XML Prompt Contracts & Token-Order Causality

## 1. Feel the Failure First
```bash
node labs/stage-01/attempt-prev-stage.mjs
```

## 2. Test the 3 Deliberately Broken Fixtures (Must All FAIL)
```bash
node labs/stage-01/verify.mjs --contract labs/stage-01/fixtures/broken-no-xml-tags.txt
node labs/stage-01/verify.mjs --contract labs/stage-01/fixtures/broken-verdict-before-reasoning.xml
node labs/stage-01/verify.mjs --contract labs/stage-01/fixtures/broken-vague-adjectives-no-invariants.xml
```

## 3. Run Verifier on Valid Contract (Must PASS)
```bash
node labs/stage-01/verify.mjs
```
