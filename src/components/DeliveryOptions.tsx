import { Check, Zap, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type DeliveryOption,
  getDeliveryOptions,
  formatDeliveryFee,
  FREE_DELIVERY_THRESHOLD,
} from "@/lib/deliveryRules";

// Re-export for backwards compatibility
export type DeliveryCompany = {
  id: string;
  name: string;
  slug: string;
  description: string;
  is_same_day: boolean;
  service_area: string[];
  estimated_days: number;
  base_fee_mwk: number;
};

interface DeliveryOptionsProps {
  selectedOption: DeliveryOption | null;
  onSelect: (option: DeliveryOption) => void;
  location: string;
  subtotal: number;
}

export const DeliveryOptions = ({ selectedOption, onSelect, location, subtotal }: DeliveryOptionsProps) => {
  const options = getDeliveryOptions(location, subtotal);
  const isFreeOrder = subtotal >= FREE_DELIVERY_THRESHOLD;

  return (
    <div className="space-y-3">
      {isFreeOrder && (
        <p className="text-xs text-green-700 font-medium bg-green-50 border border-green-100 rounded-lg px-3 py-2">
          Free standard delivery on orders over K50,000.
        </p>
      )}

      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">Delivery option</p>

      <div className="grid gap-2.5">
        {options.map((option) => {
          const isSelected = selectedOption?.id === option.id;
          const isFree = option.fee === 0;
          const isFast = option.id === "same_day" || option.id === "express";

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option)}
              className={cn(
                "relative w-full rounded-xl border text-left transition-colors px-3.5 py-3 pr-10",
                isSelected
                  ? "border-gray-900 bg-gray-50"
                  : "border-gray-200 bg-white hover:border-gray-400"
              )}
            >
              {isSelected && (
                <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-gray-900">
                  <Check className="h-3 w-3 text-white" />
                </span>
              )}

              <div className="flex items-center gap-3">
                <div className={cn(
                  "h-9 w-9 rounded-lg flex items-center justify-center shrink-0",
                  isSelected ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"
                )}>
                  {isFast ? <Zap className="h-4 w-4" /> : <Truck className="h-4 w-4" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-semibold text-sm text-gray-900 leading-tight">{option.label}</p>
                    <span className={cn("font-semibold text-sm shrink-0", isFree ? "text-green-700" : "text-gray-900")}>
                      {formatDeliveryFee(option.fee)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-gray-500 leading-snug">{option.estimatedDays}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default DeliveryOptions;
