# Phase 3 Manual QA Checklist

Use this checklist before starting phase 4 work.

## Upload and Parsing

- Upload `fixtures/input/simple-contract.txt` and confirm parsing succeeds.
- Upload `fixtures/input/regulation-sample.md` and confirm parsing succeeds.
- Upload a text-based PDF and confirm the app shows parsed clauses, references, graph, and monster view.
- Upload a scanned or image-only PDF and confirm the app rejects it with a clear text-based-PDF-only message.
- Re-select the same file twice in a row and confirm the second selection still triggers parsing.

## Clause Structure

- In `structure`, confirm articles, paragraphs, and items appear in the expected hierarchy.
- Select several clauses and confirm the detail panel updates each time.
- Confirm parent and child links in the detail panel navigate to the expected clause.

## Reference Extraction

- On `simple-contract.txt`, verify references like `第2条` and `第3条第1項` appear as outgoing references on the expected source clauses.
- On `fixtures/input/spec-with-dangling-refs.md`, confirm unresolved references such as `第99条` and `第4項` are marked unresolved.
- Confirm incoming references appear on the referenced clause detail panel.

## Graph View

- Open `graph` and confirm nodes render for all clauses.
- Confirm resolved references render as directed connections between clauses.
- Confirm unresolved references render as dashed red unresolved stubs rather than disappearing.
- Click several graph nodes and confirm selection stays in sync with the detail panel.

## Monster View v0

- Open `monster` and confirm the anatomy changes between documents with different structure/reference density.
- Confirm dangling references visibly increase the red scar marks.
- Click items in `Anatomy Drivers` and confirm the detail panel focuses the corresponding clause.
- Confirm the anatomy legend matches what is visually changing in the monster.

## Regression Checks

- Confirm there is no attempt to process OCR or network-backed PDF analysis.
- Confirm the app still works for `.txt` and `.md` documents after PDF support changes.
- Confirm no new phase-4 behaviors were added, especially simulations or issue-detection workflows.
