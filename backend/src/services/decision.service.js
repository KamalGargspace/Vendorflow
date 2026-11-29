/**
 * Deterministic onboarding decision engine.
 * Gemini may supply risk indicators, findings, and explanations,
 * but deterministic backend rules strictly govern approval/pending/rejection.
 */
export function evaluateOnboardingDecision({ vendor, validationResults, aiResult }) {
  const { requiredFields, taxId, documents, bankNameMatch, duplicateCheck } = validationResults;

  const missingItems = [
    ...requiredFields.missingFields.map((f) => `Missing field: ${f}`),
    ...documents.missingDocuments.map((d) => `Missing required document: ${d.replace(/_/g, ' ')}`),
  ];

  const hardFailures = [];
  if (!requiredFields.passed) hardFailures.push('missing_or_invalid_fields');
  if (!taxId.passed) hardFailures.push('tax_id_check_failed');
  if (!documents.passed) hardFailures.push('missing_required_documents');
  if (!bankNameMatch.passed) hardFailures.push('bank_account_name_mismatch');
  if (duplicateCheck.isDuplicate) hardFailures.push('duplicate_vendor_detected');

  const isCriticalRejection =
    taxId.isDummyOrBlacklisted ||
    (!taxId.passed && !bankNameMatch.passed && !documents.passed) ||
    (duplicateCheck.isDuplicate && !bankNameMatch.passed);

  let status = 'pending';
  let rejectionReason = '';

  if (isCriticalRejection) {
    status = 'rejected';
    if (taxId.isDummyOrBlacklisted) {
      rejectionReason =
        'Critical compliance failure: Tax ID matches a dummy or blacklisted placeholder pattern.';
    } else if (duplicateCheck.isDuplicate && !bankNameMatch.passed) {
      rejectionReason =
        'Critical compliance failure: Duplicate vendor submission combined with bank account name mismatch.';
    } else {
      rejectionReason =
        'Critical compliance failure: Multiple core verification checks failed (invalid tax ID, bank account mismatch, and missing documents).';
    }
  } else if (hardFailures.length === 0) {
    status = 'approved';
  } else {
    status = 'pending';
  }

  let riskLevel = 'low';
  if (status === 'rejected' || duplicateCheck.isDuplicate || !bankNameMatch.passed) {
    riskLevel = 'high';
  } else if (hardFailures.length > 0 || aiResult?.analysis?.riskLevel === 'high') {
    riskLevel = 'medium';
  } else if (aiResult?.analysis?.riskLevel === 'medium') {
    riskLevel = 'medium';
  }

  const decisionReasons = [];
  if (requiredFields.passed) decisionReasons.push('All required profile and banking fields verified.');
  else decisionReasons.push(requiredFields.summary);

  decisionReasons.push(taxId.message);
  decisionReasons.push(documents.summary);
  decisionReasons.push(bankNameMatch.message);
  decisionReasons.push(duplicateCheck.summary);

  if (aiResult?.available && aiResult.analysis) {
    decisionReasons.push(`AI Review (${aiResult.model}): ${aiResult.analysis.explanation}`);
  } else if (aiResult?.errorMessage) {
    decisionReasons.push(`AI Review Notice: ${aiResult.errorMessage}`);
  }

  const decisionExplanation = [
    `Final Onboarding Decision: ${status.toUpperCase()} (Risk Level: ${riskLevel.toUpperCase()}).`,
    ...decisionReasons,
  ].join(' ');

  let followUpMessage = '';
  if (status !== 'approved') {
    const actionItems = [...missingItems];
    if (!taxId.passed) actionItems.push(`Verify Tax ID (${taxId.expectedFormat})`);
    if (!bankNameMatch.passed && vendor.bankAccountName) {
      actionItems.push(
        `Provide documentation explaining mismatch between Company Name ("${vendor.companyName}") and Bank Account Name ("${vendor.bankAccountName}")`,
      );
    }
    if (duplicateCheck.isDuplicate) {
      actionItems.push('Confirm whether this submission supersedes an existing vendor record');
    }

    if (aiResult?.available && aiResult.analysis?.followUpMessage) {
      followUpMessage = aiResult.analysis.followUpMessage;
    } else if (actionItems.length > 0) {
      const recipient = vendor.contactName || vendor.companyName;
      followUpMessage = [
        `Hello ${recipient},`,
        '',
        `Thank you for submitting onboarding details for ${vendor.companyName}. Before we can complete vendor verification, please address the following item(s):`,
        ...actionItems.map((item) => `- ${item}`),
        '',
        'Please reply with the updated details or upload the requested documents so procurement operations can complete your review.',
      ].join('\n');
    }
  }

  return {
    status,
    riskLevel,
    rejectionReason,
    decisionExplanation,
    followUpMessage,
    hardFailures,
  };
}
