# VendorFlow Onboarding Workflow & Decision Rules

This document describes the operational onboarding pipeline executed synchronously on the backend (`backend/src/services/workflow.service.js`) and how deterministic business rules interact with the Gemini AI compliance review.

---

## 1. Workflow Stages (13 Persisted Stages)

Every run is stored in MongoDB (`WorkflowRun`) with stage-level `status`, `startedAt`, `completedAt`, `resultSummary`, and `details`, so progress and outcomes remain visible across page refreshes.

1. **Receive vendor submission**: Loads the owned vendor record and attached document metadata.
2. **Validate required fields**: Verifies presence of Company Name, Country, Registration Number, Tax ID, Primary Contact Name, Primary Contact Email (with syntax check), Bank Account Name, Bank Account Number, and Bank Name.
3. **Validate country-specific tax ID format**: Checks Tax ID against country rules (`US` EIN, `IN` GSTIN/PAN, `GB`/`UK` VAT or UTR, `DE` VAT/Steuernummer, `FR` VAT/SIREN, `CA` Business Number, `SG` UEN, `AU` ABN/ACN) or generic alphanumeric verification for other countries, plus blacklisted dummy patterns (`000000000`, `INVALID`, `FAKE`, etc.).
4. **Check required documents**: Verifies that every category listed in `vendor.requiredDocuments` has at least one uploaded document.
5. **Verify company and bank account name match**: Strips punctuation and common corporate legal suffixes (`Inc`, `LLC`, `Ltd`, `Pvt`, `Limited`, `PLC`, `Corp`, etc.) and compares tokens (threshold `>= 0.85` Jaccard similarity).
6. **Check for duplicate vendor submissions**: Searches the authenticated user's existing vendors (`_id != currentVendor`) for matching Tax ID, matching Registration Number, or matching normalized Company Name + Country.
7. **Run Gemini AI compliance review**: Sends a redacted summary (never sending bank account numbers or full Tax IDs) to the configured Gemini model (`GEMINI_MODEL`) using `@google/genai`, enforcing JSON schema output validated by Zod.
8. **Apply deterministic business rules**: Evaluates final status (`approved`, `pending`, `rejected`) and `riskLevel` (`low`, `medium`, `high`) using backend logic only.
9. **Persist vendor record and AI analysis**: Saves validation outcomes, AI analysis, status, risk level, explanation, and follow-up message on the `Vendor` document.
10. **Persist workflow run and stage results**: Saves stage execution history in `WorkflowRun`.
11. **Generate clear decision explanation**: Produces a human-readable summary citing every deterministic check and AI notice.
12. **Generate vendor follow-up message**: Drafts an actionable outreach message when items are missing or flagged (`skipped` when approved).
13. **Publish final onboarding result**: Marks the workflow run `completed` and appends `WORKFLOW_COMPLETED` to `AuditLog`.

---

## 2. Deterministic Decision Rules (`decision.service.js`)

Gemini provides advisory risk indicators, findings, and explanations, **but deterministic backend rules strictly govern the final decision**:

| Condition | Final Status | Risk Level |
| :--- | :--- | :--- |
| All required fields, tax ID format, required documents, bank name match, and duplicate checks pass | **`approved`** | `low` (or `medium` if AI raises concerns) |
| Missing required fields | **`pending`** | `medium` |
| Missing required document(s) | **`pending`** | `medium` |
| Invalid Tax ID format (non-blacklisted) | **`pending`** | `medium` |
| Company name vs. bank account name mismatch | **`pending`** | `high` |
| Duplicate vendor submission detected | **`pending`** (blocked from auto-approval) | `high` |
| Blacklisted/dummy Tax ID (`000000000`, `FAKE`, etc.), OR duplicate + bank mismatch, OR simultaneous Tax ID + bank mismatch + missing documents | **`rejected`** | `high` |

### AI Failure & Guardrail Guarantees
- **No override**: Gemini cannot approve a vendor that failed deterministic checks, and cannot reject a vendor solely on AI opinion when all deterministic checks passed.
- **No fabricated AI output**: If `GEMINI_API_KEY` is missing, or if the configured Gemini model and all fallback models fail/time out, hit rate limits, or return invalid JSON, Stage 7 is marked `unavailable` or `failed` with an explicit explanation, and the deterministic workflow still completes.
- **Prompt redaction & untrusted data hardening**: Bank account numbers and full Tax IDs are masked/omitted from Gemini prompts, and uploaded document filenames are explicitly marked as untrusted data.
