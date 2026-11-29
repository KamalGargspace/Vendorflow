import { loadEnv } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/User.js';
import { Vendor } from '../models/Vendor.js';
import { Document } from '../models/Document.js';
import { executeVendorOnboardingWorkflow } from '../services/workflow.service.js';

async function seedDemoData() {
  const env = loadEnv();
  await connectDatabase(env.MONGODB_URI);

  const targetEmail = process.argv[2];
  let user = targetEmail ? await User.findOne({ email: targetEmail.toLowerCase() }) : await User.findOne();

  if (!user) {
    console.log('No user found in MongoDB yet. Sign in via Google in the UI first, or pass your Google email: npm run seed -- you@example.com');
    await disconnectDatabase();
    return;
  }

  console.log(`Seeding 4 VendorFlow demo scenarios for user: ${user.email}`);

  // 1. Normal complete vendor
  const normalVendor = await Vendor.create({
    userId: user._id,
    companyName: 'Meridian Precision Manufacturing Inc',
    country: 'US',
    registrationNumber: 'REG-DE-882910',
    taxId: '84-2938471',
    contactName: 'Claire Bennett',
    contactEmail: 'claire.bennett@meridianprecision.com',
    bankAccountName: 'Meridian Precision Manufacturing Inc',
    bankAccountNumber: '449012388901',
    bankName: 'JPMorgan Chase Commercial',
    requiredDocuments: ['tax_certificate', 'business_registration', 'bank_verification'],
  });

  for (const docType of ['tax_certificate', 'business_registration', 'bank_verification']) {
    await Document.create({
      userId: user._id,
      vendorId: normalVendor._id,
      originalName: `meridian_${docType}.pdf`,
      mimeType: 'application/pdf',
      fileSize: 24576,
      storageProvider: 'local',
      storageKey: `demo/${normalVendor._id}/${docType}.pdf`,
      documentType: docType,
    });
  }
  await executeVendorOnboardingWorkflow({ userId: user._id, vendorId: normalVendor._id });

  // 2. Missing document vendor
  const missingDocVendor = await Vendor.create({
    userId: user._id,
    companyName: 'Vanguard Cloud Infrastructure LLC',
    country: 'US',
    registrationNumber: 'REG-CA-441022',
    taxId: '91-4820193',
    contactName: 'David Morales',
    contactEmail: 'dmorales@vanguardcloud.io',
    bankAccountName: 'Vanguard Cloud Infrastructure LLC',
    bankAccountNumber: '772019482210',
    bankName: 'Silicon Valley Bank',
    requiredDocuments: ['tax_certificate', 'business_registration', 'bank_verification'],
  });
  await Document.create({
    userId: user._id,
    vendorId: missingDocVendor._id,
    originalName: 'vanguard_tax_w9.pdf',
    mimeType: 'application/pdf',
    fileSize: 18432,
    storageProvider: 'local',
    storageKey: `demo/${missingDocVendor._id}/tax_certificate.pdf`,
    documentType: 'tax_certificate',
  });
  await executeVendorOnboardingWorkflow({ userId: user._id, vendorId: missingDocVendor._id });

  // 3. Company / Bank name mismatch vendor
  const mismatchVendor = await Vendor.create({
    userId: user._id,
    companyName: 'Aether Supply Chain Solutions Ltd',
    country: 'GB',
    registrationNumber: 'UK-09482711',
    taxId: 'GB123456789',
    contactName: 'Oliver Grant',
    contactEmail: 'oliver@aethersupply.co.uk',
    bankAccountName: 'Kensington Trading Holdings PLC',
    bankAccountNumber: '883019283746',
    bankName: 'Barclays Corporate',
    requiredDocuments: ['tax_certificate', 'business_registration'],
  });
  for (const docType of ['tax_certificate', 'business_registration']) {
    await Document.create({
      userId: user._id,
      vendorId: mismatchVendor._id,
      originalName: `aether_${docType}.pdf`,
      mimeType: 'application/pdf',
      fileSize: 15360,
      storageProvider: 'local',
      storageKey: `demo/${mismatchVendor._id}/${docType}.pdf`,
      documentType: docType,
    });
  }
  await executeVendorOnboardingWorkflow({ userId: user._id, vendorId: mismatchVendor._id });

  // 4. Duplicate vendor (matches Meridian Precision Manufacturing Inc)
  const duplicateVendor = await Vendor.create({
    userId: user._id,
    companyName: 'Meridian Precision Manufacturing Inc',
    country: 'US',
    registrationNumber: 'REG-DE-882910',
    taxId: '84-2938471',
    contactName: 'Claire Bennett',
    contactEmail: 'billing@meridianprecision.com',
    bankAccountName: 'Meridian Precision Manufacturing Inc',
    bankAccountNumber: '449012388901',
    bankName: 'JPMorgan Chase Commercial',
    requiredDocuments: ['tax_certificate'],
  });
  await Document.create({
    userId: user._id,
    vendorId: duplicateVendor._id,
    originalName: 'meridian_duplicate_w9.pdf',
    mimeType: 'application/pdf',
    fileSize: 12000,
    storageProvider: 'local',
    storageKey: `demo/${duplicateVendor._id}/tax.pdf`,
    documentType: 'tax_certificate',
  });
  await executeVendorOnboardingWorkflow({ userId: user._id, vendorId: duplicateVendor._id });

  console.log('Successfully seeded 4 VendorFlow demo scenarios.');
  await disconnectDatabase();
}

seedDemoData().catch(async (err) => {
  console.error('Demo seed failed:', err.message);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
