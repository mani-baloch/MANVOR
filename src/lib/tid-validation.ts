export function validateTransactionId(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = raw.trim().replace(/\s+/g, "").toUpperCase();

  if (normalized.length < 8 || normalized.length > 26) {
    return {
      valid: false,
      normalized,
      error:
        "Transaction ID (TID) must be 8–26 characters from your JazzCash/Easypaisa SMS or receipt.",
    };
  }

  if (!/^[A-Z0-9-]+$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: "Transaction ID may only contain letters, numbers, and dashes.",
    };
  }

  const digitCount = (normalized.match(/\d/g) || []).length;
  if (digitCount < 6) {
    return {
      valid: false,
      normalized,
      error: "Please enter a valid TID containing at least 6 digits.",
    };
  }

  // Reject single repeated digit/character like 11111111 or 000000000
  const uniqueChars = new Set(normalized.replace(/-/g, "").split(""));
  if (uniqueChars.size <= 2) {
    return {
      valid: false,
      normalized,
      error: "Invalid Transaction ID. Please copy the real TID from your payment receipt.",
    };
  }

  const blockedPatterns = [
    "12345678",
    "123456789",
    "01234567",
    "87654321",
    "98765432",
    "TEST",
    "FAKE",
    "DEMO",
    "NULL",
    "NONE",
    "ASDF",
    "QWERTY",
  ];
  if (blockedPatterns.some((p) => normalized.includes(p))) {
    return {
      valid: false,
      normalized,
      error: "Please enter your genuine JazzCash / Easypaisa Transaction ID.",
    };
  }

  return { valid: true, normalized };
}
