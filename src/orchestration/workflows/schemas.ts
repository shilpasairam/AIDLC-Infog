/**
 * Zod schemas for workflow data validation
 * 
 * These schemas ensure data integrity throughout the AC refinement workflow
 * and provide clear error messages when malformed data is encountered.
 */

import { z } from 'zod';

/**
 * Schema for a single Acceptance Criterion (simplified format)
 * Used in normalized output for publishing
 */
export const AcceptanceCriterionSchema = z.object({
  index: z.number()
    .int('Index must be an integer')
    .positive('Index must be positive')
    .optional(),
  criteria: z.string()
    .min(10, 'Acceptance criteria must be at least 10 characters')
    .refine(
      (val) => val.includes('Given') && val.includes('When') && val.includes('Then'),
      'Acceptance criteria must follow Given-When-Then format'
    ),
  verified: z.boolean()
    .optional()
    .default(false),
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
 * Schema for publish input (simplified - only accepts extracted format)
 */
export const PublishInputSchema = ExtractedAcceptanceCriteriaSchema;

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

