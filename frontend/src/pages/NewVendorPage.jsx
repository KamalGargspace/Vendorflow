import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Building2,
  UserCheck,
  Landmark,
  FileUp,
  Play,
  Save,
  Sparkles,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { createVendor, processVendorOnboarding } from '../api/vendors.api.js';
import { uploadVendorDocument } from '../api/documents.api.js';
import { DOCUMENT_TYPE_LABELS } from '../lib/utils.js';
import { DEMO_SCENARIOS } from '../features/vendors/demoScenarios.js';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Label } from '../components/ui/Label.jsx';
import { Select } from '../components/ui/Select.jsx';

const vendorFormSchema = z.object({
  companyName: z.string().trim().min(2, 'Company name must be at least 2 characters'),
  country: z.string().trim().min(2, 'Country is required'),
  registrationNumber: z.string().trim().optional().default(''),
  taxId: z.string().trim().optional().default(''),
  contactName: z.string().trim().optional().default(''),
  contactEmail: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: 'Please enter a valid contact email',
    })
    .optional()
    .default(''),
  bankAccountName: z.string().trim().optional().default(''),
  bankAccountNumber: z.string().trim().optional().default(''),
  bankName: z.string().trim().optional().default(''),
  requiredDocuments: z
    .array(z.string())
    .min(1, 'Select at least one required supporting document'),
});

const SUPPORTED_COUNTRIES = [
  { code: 'US', label: 'United States (US)' },
  { code: 'IN', label: 'India (IN)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
  { code: 'DE', label: 'Germany (DE)' },
  { code: 'FR', label: 'France (FR)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'SG', label: 'Singapore (SG)' },
  { code: 'AU', label: 'Australia (AU)' },
];

const DOC_CHECKLIST = [
  'tax_certificate',
  'business_registration',
  'bank_verification',
  'compliance_certificate',
];

export function NewVendorPage() {
  const navigate = useNavigate();
  const [stagedFiles, setStagedFiles] = useState([]);
  const [selectedDocType, setSelectedDocType] = useState('tax_certificate');
  const [submitError, setSubmitError] = useState('');
  const [submitStep, setSubmitStep] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(vendorFormSchema),
    defaultValues: {
      companyName: '',
      country: 'US',
      registrationNumber: '',
      taxId: '',
      contactName: '',
      contactEmail: '',
      bankAccountName: '',
      bankAccountNumber: '',
      bankName: '',
      requiredDocuments: ['tax_certificate', 'business_registration', 'bank_verification'],
    },
  });

  const requiredDocuments = watch('requiredDocuments') || [];

  function toggleRequiredDoc(docType) {
    const exists = requiredDocuments.includes(docType);
    const next = exists
      ? requiredDocuments.filter((item) => item !== docType)
      : [...requiredDocuments, docType];
    setValue('requiredDocuments', next, { shouldValidate: true });
  }

  function handleFileStage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStagedFiles((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, file, documentType: selectedDocType },
    ]);
    e.target.value = '';
  }

  function removeStagedFile(id) {
    setStagedFiles((prev) => prev.filter((item) => item.id !== id));
  }

  function loadScenario(scenario) {
    reset(scenario.values);
    setSubmitError('');
  }

  async function onSubmit(values, { runWorkflow }) {
    setSubmitError('');
    setIsSubmitting(true);
    try {
      setSubmitStep('Saving vendor record...');
      const vendor = await createVendor(values);

      if (stagedFiles.length > 0) {
        for (let i = 0; i < stagedFiles.length; i += 1) {
          const item = stagedFiles[i];
          setSubmitStep(`Uploading document ${i + 1} of ${stagedFiles.length}...`);
          await uploadVendorDocument({
            vendorId: vendor.id,
            file: item.file,
            documentType: item.documentType,
          });
        }
      }

      if (runWorkflow) {
        setSubmitStep('Executing validation & Gemini AI onboarding workflow...');
        const result = await processVendorOnboarding(vendor.id);
        navigate(`/workflow-runs/${result.workflowRun.id}`);
      } else {
        navigate(`/vendors/${vendor.id}`);
      }
    } catch (err) {
      setSubmitError(err.message || 'Failed to submit vendor onboarding');
    } finally {
      setIsSubmitting(false);
      setSubmitStep('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          New Vendor Onboarding
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Submit vendor company details, banking information, and supporting documents for automated
          verification.
        </p>
      </div>

      {/* Live Demo Scenario Bar */}
      <Card className="border-blue-200/80 bg-gradient-to-r from-blue-50/70 to-indigo-50/40 dark:border-blue-500/20 dark:from-blue-500/10 dark:to-indigo-500/5">
        <CardContent className="py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>Quick Demo Presets:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {DEMO_SCENARIOS.map((scenario) => (
                <Button
                  key={scenario.id}
                  variant="outline"
                  size="sm"
                  onClick={() => loadScenario(scenario)}
                  title={scenario.description}
                >
                  {scenario.label.split(' (')[0]}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {submitError ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      ) : null}

      <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
        {/* Section 1: Company & Tax */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              1. Company & Tax Identification
            </CardTitle>
            <CardDescription>Legal entity identity and country tax registration</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="companyName">Legal Company Name *</Label>
              <Input
                id="companyName"
                placeholder="e.g., Meridian Precision Manufacturing Inc"
                {...register('companyName')}
              />
              {errors.companyName ? (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {errors.companyName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="country">Country *</Label>
              <Select id="country" {...register('country')}>
                {SUPPORTED_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </Select>
              {errors.country ? (
                <p className="text-xs text-red-600 dark:text-red-400">{errors.country.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="registrationNumber">Company Registration Number</Label>
              <Input
                id="registrationNumber"
                placeholder="e.g., REG-DE-882910"
                {...register('registrationNumber')}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="taxId">Tax ID (EIN / GSTIN / VAT / UTR)</Label>
              <Input id="taxId" placeholder="e.g., 84-2938471" {...register('taxId')} />
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Primary Contact */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              2. Primary Contact
            </CardTitle>
            <CardDescription>Vendor representative for compliance follow-ups</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contactName">Contact Full Name</Label>
              <Input id="contactName" placeholder="e.g., Claire Bennett" {...register('contactName')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactEmail">Contact Email</Label>
              <Input
                id="contactEmail"
                type="email"
                placeholder="e.g., claire@company.com"
                {...register('contactEmail')}
              />
              {errors.contactEmail ? (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {errors.contactEmail.message}
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        {/* Section 3: Banking Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              3. Banking & Settlement Details
            </CardTitle>
            <CardDescription>
              Used to verify beneficiary ownership against legal company name
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="bankAccountName">Bank Account Holder Name</Label>
              <Input
                id="bankAccountName"
                placeholder="Should match legal company name"
                {...register('bankAccountName')}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bankName">Bank Name</Label>
              <Input
                id="bankName"
                placeholder="e.g., JPMorgan Chase Commercial"
                {...register('bankName')}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bankAccountNumber">Bank Account Number</Label>
              <Input
                id="bankAccountNumber"
                placeholder="Stored securely; masked in AI prompts"
                {...register('bankAccountNumber')}
              />
            </div>
          </CardContent>
        </Card>

        {/* Section 4: Required Docs & Uploads */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              4. Required Documents & File Uploads
            </CardTitle>
            <CardDescription>
              Attach PDF, PNG, or JPEG supporting files (stored privately in Cloudinary / dev storage)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <Label className="mb-2 block">Required Document Checklist *</Label>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {DOC_CHECKLIST.map((docType) => (
                  <label
                    key={docType}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:bg-slate-800/60"
                  >
                    <input
                      type="checkbox"
                      checked={requiredDocuments.includes(docType)}
                      onChange={() => toggleRequiredDoc(docType)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900"
                    />
                    <span className="text-slate-700 dark:text-slate-200">
                      {DOCUMENT_TYPE_LABELS[docType]}
                    </span>
                  </label>
                ))}
              </div>
              {errors.requiredDocuments ? (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                  {errors.requiredDocuments.message}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-950/50">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="docTypeSelect">Document Category</Label>
                  <Select
                    id="docTypeSelect"
                    value={selectedDocType}
                    onChange={(e) => setSelectedDocType(e.target.value)}
                  >
                    {Object.entries(DOCUMENT_TYPE_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="docFileInput">Select File (PDF, PNG, JPEG)</Label>
                  <Input
                    id="docFileInput"
                    type="file"
                    accept="application/pdf,image/png,image/jpeg"
                    onChange={handleFileStage}
                  />
                </div>
              </div>

              {stagedFiles.length > 0 ? (
                <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                  {stagedFiles.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {item.file.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {DOCUMENT_TYPE_LABELS[item.documentType]} •{' '}
                          {(item.file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15"
                        onClick={() => removeStagedFile(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse items-stretch justify-end gap-3 sm:flex-row sm:items-center">
          {submitStep ? (
            <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
              {submitStep}
            </span>
          ) : null}
          <Button
            variant="outline"
            disabled={isSubmitting}
            onClick={handleSubmit((vals) => onSubmit(vals, { runWorkflow: false }))}
          >
            <Save className="h-4 w-4" />
            Save Draft
          </Button>
          <Button
            disabled={isSubmitting}
            onClick={handleSubmit((vals) => onSubmit(vals, { runWorkflow: true }))}
          >
            <Play className="h-4 w-4" />
            {isSubmitting ? 'Processing...' : 'Submit & Run Onboarding Workflow'}
          </Button>
        </div>
      </form>
    </div>
  );
}
