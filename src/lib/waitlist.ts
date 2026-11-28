import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import * as XLSX from 'xlsx';
import { db, handleFirestoreError, OperationType } from './firebase';

export type WaitlistUserType =
  | 'Buyer'
  | 'Seller/Vendor'
  | 'Both Buyer and Seller'
  | 'Logistics';

export const WAITLIST_USER_TYPES: WaitlistUserType[] = [
  'Buyer',
  'Seller/Vendor',
  'Both Buyer and Seller',
  'Logistics',
];

export interface CountryDialCode {
  code: string;
  country: string;
  short: string;
  placeholder: string;
}

export const COUNTRY_DIAL_CODES: CountryDialCode[] = [
  { code: '+234', country: 'Nigeria', short: 'NG', placeholder: '801 234 5678' },
  { code: '+233', country: 'Ghana', short: 'GH', placeholder: '24 123 4567' },
  { code: '+254', country: 'Kenya', short: 'KE', placeholder: '712 345 678' },
  { code: '+27', country: 'South Africa', short: 'ZA', placeholder: '82 123 4567' },
  { code: '+44', country: 'United Kingdom', short: 'UK', placeholder: '7911 123456' },
  { code: '+1', country: 'United States / Canada', short: 'US', placeholder: '202 555 0143' },
];

export const NIGERIAN_INSTITUTIONS: string[] = [
  'University of Lagos (UNILAG)',
  'Obafemi Awolowo University (OAU)',
  'University of Ibadan (UI)',
  'University of Nigeria, Nsukka (UNN)',
  'Ahmadu Bello University (ABU)',
  'University of Benin (UNIBEN)',
  'Covenant University',
  'Babcock University',
  'Lagos State University (LASU)',
  'Federal University of Technology, Akure (FUTA)',
  'University of Ilorin (UNILORIN)',
  'University of Port Harcourt (UNIPORT)',
  'Nnamdi Azikiwe University (UNIZIK)',
  'Federal University of Agriculture, Abeokuta (FUNAAB)',
  'Olabisi Onabanjo University (OOU)',
  'Yaba College of Technology (YABATECH)',
  'Afe Babalola University (ABUAD)',
  'Landmark University',
  'Bowen University',
  'Pan-Atlantic University',
];

export interface WaitlistEntry {
  id: string;
  fullName: string;
  schoolName: string;
  whatsappNumber: string;
  userType: WaitlistUserType;
  suggestedFeatures: string;
  phoneHash: string;
  createdAt: Date | null;
}

export interface WaitlistSubmissionInput {
  fullName: string;
  schoolName: string;
  dialCode: string;
  phoneInput: string;
  userType: WaitlistUserType | '';
  suggestedFeatures: string;
}

export class DuplicateRegistrationError extends Error {
  constructor(message = 'This WhatsApp number is already registered on the Shopiversity waitlist.') {
    super(message);
    this.name = 'DuplicateRegistrationError';
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Normalizes a WhatsApp number given the selected dial code and raw input.
 * Handles Nigeria's +234 default intelligently (e.g. 0803... -> +234803..., +2340803... -> +234803...).
 */
export function normalizeWhatsappNumber(dialCode: string, rawPhone: string): string {
  const cleanedRaw = rawPhone.replace(/[\s\-().]/g, '').trim();
  const cleanDial = dialCode.trim().startsWith('+') ? dialCode.trim() : `+${dialCode.trim()}`;

  if (!cleanedRaw) {
    return '';
  }

  // If user pasted a full international number starting with +
  if (cleanedRaw.startsWith('+')) {
    const digitsOnly = cleanedRaw.slice(1).replace(/\D/g, '');
    if (digitsOnly.startsWith('2340') && digitsOnly.length === 14) {
      return `+234${digitsOnly.slice(4)}`;
    }
    return `+${digitsOnly}`;
  }

  const digits = cleanedRaw.replace(/\D/g, '');
  if (!digits) {
    return '';
  }

  // If user pasted 2348012345678 into the Nigeria field
  if (cleanDial === '+234') {
    if (digits.startsWith('2340') && digits.length === 14) {
      return `+234${digits.slice(4)}`;
    }
    if (digits.startsWith('234') && digits.length === 13) {
      return `+${digits}`;
    }
    if (digits.startsWith('0') && digits.length === 11) {
      return `+234${digits.slice(1)}`;
    }
    return `+234${digits}`;
  }

  const dialDigits = cleanDial.slice(1);
  if (digits.startsWith(dialDigits) && digits.length >= dialDigits.length + 7) {
    return `+${digits}`;
  }

  const strippedLeadingZero = digits.startsWith('0') ? digits.slice(1) : digits;
  return `${cleanDial}${strippedLeadingZero}`;
}

export function validateWhatsappNumber(normalizedNumber: string, dialCode: string): string | null {
  if (!normalizedNumber) {
    return 'Please enter your WhatsApp phone number.';
  }

  if (normalizedNumber.startsWith('+234') || dialCode === '+234') {
    if (!/^\+234[789]\d{9}$/.test(normalizedNumber)) {
      return 'Enter a valid Nigerian WhatsApp number (e.g. 0801 234 5678 or 801 234 5678).';
    }
    return null;
  }

  if (!/^\+[1-9][0-9]{7,14}$/.test(normalizedNumber)) {
    return 'Enter a valid WhatsApp phone number with country code.';
  }

  return null;
}

export async function hashPhoneNumber(normalizedPhone: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(normalizedPhone);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function submitWaitlistRegistration(
  input: WaitlistSubmissionInput
): Promise<{ whatsappNumber: string }> {
  const fullName = input.fullName.trim();
  const schoolName = input.schoolName.trim();
  const suggestedFeatures = input.suggestedFeatures.trim();
  const normalizedPhone = normalizeWhatsappNumber(input.dialCode, input.phoneInput);

  if (fullName.length < 2 || fullName.length > 100) {
    throw new ValidationError('Please enter your full name (2 to 100 characters).');
  }

  if (schoolName.length < 2 || schoolName.length > 150) {
    throw new ValidationError('Please enter your school or institution name (2 to 150 characters).');
  }

  const phoneError = validateWhatsappNumber(normalizedPhone, input.dialCode);
  if (phoneError) {
    throw new ValidationError(phoneError);
  }

  if (!input.userType || !WAITLIST_USER_TYPES.includes(input.userType)) {
    throw new ValidationError('Please select how you intend to use Shopiversity.');
  }

  if (suggestedFeatures.length > 2000) {
    throw new ValidationError('Feature suggestions must be 2,000 characters or fewer.');
  }

  const phoneHash = await hashPhoneNumber(normalizedPhone);
  const lockRef = doc(db, 'waitlist_phones', phoneHash);

  try {
    const existingLock = await getDoc(lockRef);
    if (existingLock.exists()) {
      throw new DuplicateRegistrationError();
    }
  } catch (err) {
    if (err instanceof DuplicateRegistrationError) {
      throw err;
    }
    handleFirestoreError(err, OperationType.GET, `waitlist_phones/${phoneHash}`);
  }

  const regRef = doc(db, 'waitlist_registrations', phoneHash);
  const batch = writeBatch(db);

  batch.set(regRef, {
    fullName,
    schoolName,
    whatsappNumber: normalizedPhone,
    userType: input.userType,
    suggestedFeatures,
    phoneHash,
    createdAt: serverTimestamp(),
  });

  batch.set(lockRef, {
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    const message = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
    // If a concurrent submission created the lock doc first, update rule denies overwrite
    if (message.includes('permission') || message.includes('already exists')) {
      const recheck = await getDoc(lockRef).catch(() => null);
      if (recheck?.exists()) {
        throw new DuplicateRegistrationError();
      }
    }
    handleFirestoreError(err, OperationType.WRITE, `waitlist_registrations/${phoneHash}`);
  }

  return { whatsappNumber: normalizedPhone };
}

export function subscribeWaitlistRegistrations(
  onData: (entries: WaitlistEntry[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'waitlist_registrations'), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: WaitlistEntry[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const createdAtRaw = data.createdAt;
        let createdAt: Date | null = null;
        if (createdAtRaw instanceof Timestamp) {
          createdAt = createdAtRaw.toDate();
        }
        return {
          id: docSnap.id,
          fullName: typeof data.fullName === 'string' ? data.fullName : '',
          schoolName: typeof data.schoolName === 'string' ? data.schoolName : '',
          whatsappNumber: typeof data.whatsappNumber === 'string' ? data.whatsappNumber : '',
          userType: WAITLIST_USER_TYPES.includes(data.userType)
            ? (data.userType as WaitlistUserType)
            : 'Buyer',
          suggestedFeatures: typeof data.suggestedFeatures === 'string' ? data.suggestedFeatures : '',
          phoneHash: typeof data.phoneHash === 'string' ? data.phoneHash : docSnap.id,
          createdAt,
        };
      });
      onData(entries);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'waitlist_registrations');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function deleteWaitlistRegistration(registrationId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'waitlist_registrations', registrationId));
  batch.delete(doc(db, 'waitlist_phones', registrationId));

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `waitlist_registrations/${registrationId}`);
  }
}

export function formatDateTime(date: Date | null): string {
  if (!date) return 'Pending';
  return new Intl.DateTimeFormat('en-NG', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatExportRows(entries: WaitlistEntry[]) {
  return entries.map((entry, idx) => ({
    '#': idx + 1,
    'Full Name': entry.fullName,
    'School / Institution': entry.schoolName,
    'WhatsApp Number': entry.whatsappNumber,
    'User Type': entry.userType,
    'Suggested Features': entry.suggestedFeatures || '—',
    'Registered At': entry.createdAt ? entry.createdAt.toISOString() : '',
  }));
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportWaitlistCsv(entries: WaitlistEntry[]): void {
  const rows = formatExportRows(entries);
  const headers = [
    '#',
    'Full Name',
    'School / Institution',
    'WhatsApp Number',
    'User Type',
    'Suggested Features',
    'Registered At',
  ];

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h as keyof typeof row])).join(',')),
  ];

  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `shopiversity-waitlist-${dateStamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportWaitlistExcel(entries: WaitlistEntry[]): void {
  const rows = formatExportRows(entries);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 32 },
    { wch: 18 },
    { wch: 22 },
    { wch: 44 },
    { wch: 24 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Waitlist');
  const dateStamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `shopiversity-waitlist-${dateStamp}.xlsx`);
}
