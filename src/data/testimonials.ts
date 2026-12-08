/**
 * Real customer testimonials only, added with the customer's permission.
 * The homepage section stays hidden while this list is empty.
 * Phase 6 moves these into the admin dashboard.
 */
export interface Testimonial {
  quote: string;
  name: string;
  context?: string;
}

export const testimonials: Testimonial[] = [];
