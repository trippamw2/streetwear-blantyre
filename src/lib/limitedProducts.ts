/**
 * Limited / drop eligibility for SB products.
 *
 * A product can join a limited-only collection when it is flagged
 * `limited_drop`, or when it was released inside the rolling release window
 * (upcoming releases also count so a drop can be curated before launch).
 */

export const LIMITED_RELEASE_WINDOW_DAYS = 30;

export type LimitedProductLike = {
  limited_drop?: boolean | null;
  release_date?: string | null;
};

export type LimitedEligibility = {
  eligible: boolean;
  /** Human label used in the admin picker. */
  label: "Limited drop" | "New release" | "Upcoming" | "Regular";
};

const startOfDay = (value: Date) =>
  new Date(value.getFullYear(), value.getMonth(), value.getDate());

export function getLimitedEligibility(
  product: LimitedProductLike,
  now: Date = new Date(),
): LimitedEligibility {
  if (product.limited_drop) {
    return { eligible: true, label: "Limited drop" };
  }

  if (product.release_date) {
    const released = new Date(product.release_date);
    if (!Number.isNaN(released.getTime())) {
      const today = startOfDay(now);
      const releaseDay = startOfDay(released);
      if (releaseDay > today) {
        return { eligible: true, label: "Upcoming" };
      }
      const daysSince =
        (today.getTime() - releaseDay.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSince <= LIMITED_RELEASE_WINDOW_DAYS) {
        return { eligible: true, label: "New release" };
      }
    }
  }

  return { eligible: false, label: "Regular" };
}

export const isLimitedOrDropProduct = (
  product: LimitedProductLike,
  now: Date = new Date(),
) => getLimitedEligibility(product, now).eligible;
