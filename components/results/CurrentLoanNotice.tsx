"use client";

import { useTranslations } from "next-intl";
import type { CurrencyCode, CurrentLoanStatus } from "@/lib/finance";
import { formatMoney } from "@/lib/format/format";

// Differences below one peso are display rounding, not a different balance
const BALANCE_TOLERANCE = 1;

interface CurrentLoanNoticeProps {
  status: CurrentLoanStatus;
  currentPeriod: number;
  lastPeriod: number;
  currency: CurrencyCode;
}

// REQ-014: explains where the starting balance comes from
export function CurrentLoanNotice({
  status,
  currentPeriod,
  lastPeriod,
  currency,
}: CurrentLoanNoticeProps) {
  const t = useTranslations("results.currentLoan");
  const money = (amount: CurrentLoanStatus["startBalance"]) => formatMoney(amount, currency);
  const differs = status.startBalance
    .minus(status.theoreticalBalance)
    .abs()
    .greaterThanOrEqualTo(BALANCE_TOLERANCE);

  return (
    <div className="flex flex-col gap-2 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-950">
      <p>{t("range", { first: currentPeriod + 1, last: lastPeriod })}</p>
      {status.balanceIsEstimated && (
        <p>{t("estimated", { period: currentPeriod, balance: money(status.startBalance) })}</p>
      )}
      {!status.balanceIsEstimated && differs && (
        <p>
          {t("differs", {
            balance: money(status.startBalance),
            period: currentPeriod,
            theoretical: money(status.theoreticalBalance),
          })}
        </p>
      )}
    </div>
  );
}
