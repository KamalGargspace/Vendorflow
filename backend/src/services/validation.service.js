const COUNTRY_TAX_PATTERNS = {
  US: {
    label: 'US EIN (XX-XXXXXXX)',
    regex: /^\d{2}-?\d{7}$/,
  },
  IN: {
    label: 'India GSTIN (15 chars) or PAN (10 chars)',
    regex: /^([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]|[A-Z]{5}[0-9]{4}[A-Z])$/,
  },
  GB: {
    label: 'UK VAT or 10-digit UTR',
    regex: /^(GB(\d{9}|\d{12}|GD\d{3}|HA\d{3})|\d{10})$/,
  },
  UK: {
    label: 'UK VAT or 10-digit UTR',
    regex: /^(GB(\d{9}|\d{12}|GD\d{3}|HA\d{3})|\d{10})$/,
  },
  DE: {
    label: 'Germany VAT (DEXXXXXXXXX) or Steuernummer',
    regex: /^(DE\d{9}|\d{10,13})$/,
  },
  FR: {
    label: 'France VAT or 9-digit SIREN',
    regex: /^(FR[A-HJ-NP-Z0-9]{2}\d{9}|\d{9})$/,
  },
  CA: {
    label: 'Canada Business Number (9 digits or 15-char program account)',
    regex: /^(\d{9}|\d{9}(RC|RP|RT|RM)\d{4})$/,
  },
  SG: {
    label: 'Singapore UEN',
    regex: /^(\d{8,9}[A-Z]|[TSR]\d{2}[A-Z]{2}\d{4}[A-Z])$/,
  },
  AU: {
    label: 'Australia ABN (11 digits) or ACN (9 digits)',
    regex: /^(\d{11}|\d{9})$/,
  },
};

const BLACKLISTED_DUMMY_IDS = new Set([
  '000000000',
  '00-0000000',
  '111111111',
  '123456789',
  '999999999',
  'INVALID',
  'FAKE',
  'TEST',
  'NA',
  'N/A',
  'NONE',
]);

const LEGAL_SUFFIXES = new Set([
  'inc',
  'incorporated',
  'llc',
  'ltd',
  'limited',
  'corp',
  'corporation',
  'co',
  'company',
  'pvt',
  'private',
  'plc',
  'llp',
  'gmbh',
  'sa',
  'pty',
  'technologies',
  'technology',
  'solutions',
  'services',
]);

const REQUIRED_VENDOR_FIELDS = [
  { key: 'companyName', label: 'Company Name' },
  { key: 'country', label: 'Country' },
  { key: 'registrationNumber', label: 'Registration Number' },
  { key: 'taxId', label: 'Tax ID' },
  { key: 'contactName', label: 'Primary Contact Name' },
  { key: 'contactEmail', label: 'Primary Contact Email' },
  { key: 'bankAccountName', label: 'Bank Account Name' },
  { key: 'bankAccountNumber', label: 'Bank Account Number' },
  { key: 'bankName', label: 'Bank Name' },
];

export function normalizeCompanyText(input) {
  if (!input) return '';
  return String(input)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token && !LEGAL_SUFFIXES.has(token))
    .join(' ')
    .trim();
}

export function validateRequiredFields(vendor) {
  const missingFields = [];
  const invalidFields = [];

  for (const field of REQUIRED_VENDOR_FIELDS) {
    const val = vendor[field.key];
    if (!val || String(val).trim() === '') {
      missingFields.push(field.label);
    }
  }

  if (vendor.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(vendor.contactEmail).trim())) {
    invalidFields.push('Primary Contact Email format is invalid');
  }

  const passed = missingFields.length === 0 && invalidFields.length === 0;
  return {
    passed,
    missingFields,
    invalidFields,
    summary: passed
      ? 'All required vendor profile, contact, and banking fields are present'
      : `Missing or invalid fields: ${[...missingFields, ...invalidFields].join(', ')}`,
  };
}

export function validateTaxIdFormat(country, taxId) {
  const cleanTaxId = String(taxId || '').trim().toUpperCase();
  const cleanCountry = String(country || '').trim().toUpperCase();

  if (!cleanTaxId) {
    return {
      passed: false,
      status: 'missing',
      isDummyOrBlacklisted: false,
      supportedCountry: Boolean(COUNTRY_TAX_PATTERNS[cleanCountry]),
      expectedFormat: COUNTRY_TAX_PATTERNS[cleanCountry]?.label || 'Alphanumeric Tax ID (5-25 chars)',
      message: 'Tax ID was not provided',
    };
  }

  if (BLACKLISTED_DUMMY_IDS.has(cleanTaxId)) {
    return {
      passed: false,
      status: 'blacklisted_dummy',
      isDummyOrBlacklisted: true,
      supportedCountry: Boolean(COUNTRY_TAX_PATTERNS[cleanCountry]),
      expectedFormat: COUNTRY_TAX_PATTERNS[cleanCountry]?.label || 'Valid government Tax ID',
      message: 'Tax ID matches an invalid placeholder or blacklisted pattern',
    };
  }

  const rule = COUNTRY_TAX_PATTERNS[cleanCountry];
  if (rule) {
    const passed = rule.regex.test(cleanTaxId);
    return {
      passed,
      status: passed ? 'valid' : 'invalid_format',
      isDummyOrBlacklisted: false,
      supportedCountry: true,
      expectedFormat: rule.label,
      message: passed
        ? `Tax ID matches ${rule.label}`
        : `Tax ID does not match expected format for ${cleanCountry} (${rule.label})`,
    };
  }

  const genericPassed = /^[A-Z0-9-/]{5,25}$/.test(cleanTaxId);
  return {
    passed: genericPassed,
    status: genericPassed ? 'valid_generic' : 'invalid_format',
    isDummyOrBlacklisted: false,
    supportedCountry: false,
    expectedFormat: 'Generic alphanumeric Tax ID (5-25 chars)',
    message: genericPassed
      ? `Country ${cleanCountry} uses generic Tax ID format verification`
      : `Tax ID does not meet minimum alphanumeric format for ${cleanCountry}`,
  };
}

export function validateRequiredDocuments(vendor, documents) {
  const required = Array.isArray(vendor.requiredDocuments) && vendor.requiredDocuments.length > 0
    ? vendor.requiredDocuments
    : ['tax_certificate', 'business_registration', 'bank_verification'];

  const uploadedTypes = new Set(documents.map((doc) => doc.documentType));
  const missingDocuments = required.filter((docType) => !uploadedTypes.has(docType));
  const passed = missingDocuments.length === 0;

  return {
    passed,
    requiredDocuments: required,
    uploadedDocumentTypes: Array.from(uploadedTypes),
    missingDocuments,
    totalUploaded: documents.length,
    summary: passed
      ? `All ${required.length} required documents are uploaded`
      : `Missing required documents: ${missingDocuments.join(', ')}`,
  };
}

export function validateBankNameMatch(companyName, bankAccountName) {
  const cleanCompany = String(companyName || '').trim();
  const cleanBank = String(bankAccountName || '').trim();

  if (!cleanBank) {
    return {
      passed: false,
      status: 'missing',
      similarity: 0,
      normalizedCompany: normalizeCompanyText(cleanCompany),
      normalizedBankAccount: '',
      message: 'Bank account name is missing',
    };
  }

  const normCompany = normalizeCompanyText(cleanCompany);
  const normBank = normalizeCompanyText(cleanBank);

  if (!normCompany || !normBank) {
    return {
      passed: false,
      status: 'mismatch',
      similarity: 0,
      normalizedCompany: normCompany,
      normalizedBankAccount: normBank,
      message: 'Unable to verify name match due to insufficient alphanumeric characters',
    };
  }

  if (normCompany === normBank) {
    return {
      passed: true,
      status: 'matched',
      similarity: 1,
      normalizedCompany: normCompany,
      normalizedBankAccount: normBank,
      message: 'Company name and bank account name match after legal suffix normalization',
    };
  }

  const companyTokens = new Set(normCompany.split(' '));
  const bankTokens = new Set(normBank.split(' '));
  const intersection = [...companyTokens].filter((t) => bankTokens.has(t));
  const union = new Set([...companyTokens, ...bankTokens]);
  const jaccard = union.size > 0 ? intersection.length / union.size : 0;

  const passed = jaccard >= 0.85;
  return {
    passed,
    status: passed ? 'matched' : 'mismatch',
    similarity: Number(jaccard.toFixed(2)),
    normalizedCompany: normCompany,
    normalizedBankAccount: normBank,
    message: passed
      ? 'Company name and bank account name closely match'
      : `Bank account name ("${cleanBank}") does not match company name ("${cleanCompany}")`,
  };
}

export async function detectDuplicateVendor(VendorModel, userId, vendor) {
  const orConditions = [];

  if (vendor.taxId && String(vendor.taxId).trim() !== '') {
    orConditions.push({ taxId: String(vendor.taxId).trim() });
  }
  if (vendor.registrationNumber && String(vendor.registrationNumber).trim() !== '') {
    orConditions.push({ registrationNumber: String(vendor.registrationNumber).trim() });
  }

  const candidates = await VendorModel.find({
    userId,
    _id: { $ne: vendor._id },
    ...(orConditions.length > 0 ? { $or: orConditions } : { country: vendor.country }),
  })
    .select('_id companyName country taxId registrationNumber status')
    .lean();

  const normTargetCompany = normalizeCompanyText(vendor.companyName);
  const cleanTaxId = String(vendor.taxId || '').trim().toUpperCase();
  const cleanReg = String(vendor.registrationNumber || '').trim().toUpperCase();

  const matches = [];
  for (const cand of candidates) {
    const reasons = [];
    if (cleanTaxId && String(cand.taxId || '').trim().toUpperCase() === cleanTaxId) {
      reasons.push('Matching Tax ID');
    }
    if (cleanReg && String(cand.registrationNumber || '').trim().toUpperCase() === cleanReg) {
      reasons.push('Matching Registration Number');
    }
    if (
      normTargetCompany &&
      normalizeCompanyText(cand.companyName) === normTargetCompany &&
      cand.country === vendor.country
    ) {
      reasons.push('Matching Company Name & Country');
    }

    if (reasons.length > 0) {
      matches.push({
        vendorId: cand._id.toString(),
        companyName: cand.companyName,
        status: cand.status,
        reasons,
      });
    }
  }

  const isDuplicate = matches.length > 0;
  return {
    isDuplicate,
    passed: !isDuplicate,
    matches,
    summary: isDuplicate
      ? `Detected ${matches.length} potential duplicate vendor submission(s) in your workspace`
      : 'No duplicate vendor submissions found',
  };
}
