/**
 * Zod schemas for workflow data validation
 * 
 * These schemas ensure data integrity throughout the AC refinement workflow
 * and provide clear error messages when malformed data is encountered.
 */

import { z } from 'zod';

/**
 * Normalize date format from Jira format (+0000) to ISO 8601 (Z)
 * Handles both formats for backward compatibility
 */
function normalizeDateFormat(date: string): string {
  // Convert +0000 to Z for ISO 8601 compliance
  return date.replace(/\+0000$/, 'Z');
}

/**
 * Custom datetime validator that accepts both +0000 and Z formats
 */
const flexibleDatetime = z.string().transform((val, ctx) => {
  const normalized = normalizeDateFormat(val);
  const parsed = z.string().datetime().safeParse(normalized);

  if (!parsed.success) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Date must be in ISO 8601 format (e.g., 2025-12-01T17:49:20.340Z or 2025-12-01T17:49:20.340+0000)',
    });
    return z.NEVER;
  }

  return normalized;
});

/**
 * Schema for a single Acceptance Criterion
 * Used in step 2 (extract) output
 */
export const AcceptanceCriterionSchema = z.object({
  criteria: z.string()
    .min(10, 'Acceptance criteria must be at least 10 characters')
    .refine(
      (val) => val.includes('Given') && val.includes('When') && val.includes('Then'),
      'Acceptance criteria must follow Given-When-Then format'
    ),
  source: z.string()
    .url('Source must be a valid URL')
    .refine(
      (val) => /https:\/\/abrigo\.atlassian\.net\/browse\/[A-Z]+-\d+/.test(val),
      'Source must be a valid Jira ticket URL'
    ),
  createdDate: flexibleDatetime.optional(),
  updatedDate: flexibleDatetime.optional(),
  verified: z.boolean()
    .optional()
    .default(false),
  author: z.string()
    .email('Author must be a valid email address')
    .optional(),
});

export type AcceptanceCriterion = z.infer<typeof AcceptanceCriterionSchema>;

/**
 * Schema for the output of step 2 (extract acceptance criteria)
 */
export const ExtractedAcceptanceCriteriaSchema = z.object({
  acceptanceCriteria: z.array(AcceptanceCriterionSchema)
    .min(1, 'Must have at least one acceptance criterion'),
});

export type ExtractedAcceptanceCriteria = z.infer<typeof ExtractedAcceptanceCriteriaSchema>;

/**
 * Schema for a merged acceptance criterion
 * Used in step 3 (merge) output
 */
export const MergedCriterionSchema = z.object({
  index: z.number()
    .int('Index must be an integer')
    .positive('Index must be positive'),
  criteria: z.string()
    .min(10, 'Acceptance criteria must be at least 10 characters'),
  source: z.string()
    .url('Source must be a valid URL'),
  createdDate: flexibleDatetime,
  updatedDate: flexibleDatetime,
  verified: z.boolean(),
  author: z.string()
    .min(1, 'Author must not be empty'),
  status: z.enum(['existing', 'new', 'updated']),
});

export type MergedCriterion = z.infer<typeof MergedCriterionSchema>;

/**
 * Schema for the output of step 3 (merge acceptance criteria)
 */
export const MergedAcceptanceCriteriaSchema = z.object({
  jiraId: z.string()
    .regex(/^[A-Z]+-\d+$/, 'Jira ID must be in format PROJECT-123'),
  totalCriteria: z.number()
    .int()
    .nonnegative(),
  verifiedCount: z.number()
    .int()
    .nonnegative(),
  existingCount: z.number()
    .int()
    .nonnegative(),
  newCount: z.number()
    .int()
    .nonnegative(),
  updatedCount: z.number()
    .int()
    .nonnegative(),
  mergedCriteria: z.array(MergedCriterionSchema)
    .min(1, 'Must have at least one merged criterion'),
});

export type MergedAcceptanceCriteria = z.infer<typeof MergedAcceptanceCriteriaSchema>;

/**
 * Schema for publish input (accepts either extracted or merged format)
 */
export const PublishInputSchema = z.union([
  ExtractedAcceptanceCriteriaSchema,
  MergedAcceptanceCriteriaSchema,
]);

export type PublishInput = z.infer<typeof PublishInputSchema>;

/**
 * Helper function to validate and parse JSON with context
 * 
 * @param data - The data to validate
 * @param schema - The Zod schema to validate against
 * @param context - Context string for error messages (e.g., "[BAMC-8902] [Step 2: Extract]")
 * @returns Parsed and validated data
 * @throws Error with context if validation fails
 */
export function validateWithContext<T>(
  data: unknown,
  schema: z.ZodSchema<T>,
  context: string
): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err: z.ZodIssue) =>
        `  - ${err.path.join('.')}: ${err.message}`
      ).join('\n');
      throw new Error(
        `${context} Schema validation failed:\n${errorMessages}`
      );
    }
    throw new Error(`${context} Validation error: ${error}`);
  }
}

/**
 * Helper function to safely parse JSON with context
 * 
 * @param data - The data to validate (can be partial/unknown)
 * @param schema - The Zod schema to validate against
 * @param context - Context string for error messages
 * @returns Validation result with success flag and data/error
 */
export function safeValidateWithContext<T>(
  data: unknown,
  schema: z.ZodSchema<T>,
  context: string
): { success: true; data: T } | { success: false; error: string } {
  try {
    const validated = validateWithContext(data, schema, context);
    return { success: true, data: validated };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

