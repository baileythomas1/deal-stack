import { formatCurrency, formatDate } from "@/lib/format";
import type { AmortizationPayment } from "@/lib/calc";
import { addMonths } from "./mortgage-dates";

export function AmortizationTable({ schedule, startDate }: { schedule: AmortizationPayment[]; startDate: Date }) {
  return (
    <div className="max-h-[500px] overflow-y-auto rounded-md border border-navy-200">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-navy-50 text-xs text-navy-500">
          <tr>
            <th className="px-3 py-2 text-left">#</th>
            <th className="px-3 py-2 text-left">Date</th>
            <th className="px-3 py-2 text-right">Payment</th>
            <th className="px-3 py-2 text-right">Principal</th>
            <th className="px-3 py-2 text-right">Interest</th>
            <th className="px-3 py-2 text-right">Balance</th>
          </tr>
        </thead>
        <tbody>
          {schedule.map((p) => (
            <tr key={p.paymentNumber} className="border-t border-navy-200">
              <td className="px-3 py-1.5 text-navy-500">{p.paymentNumber}</td>
              <td className="px-3 py-1.5 text-navy-700">{formatDate(addMonths(startDate, p.paymentNumber))}</td>
              <td className="font-tabular px-3 py-1.5 text-right text-navy-950">{formatCurrency(p.payment)}</td>
              <td className="font-tabular px-3 py-1.5 text-right text-navy-700">{formatCurrency(p.principal)}</td>
              <td className="font-tabular px-3 py-1.5 text-right text-navy-700">{formatCurrency(p.interest)}</td>
              <td className="font-tabular px-3 py-1.5 text-right text-navy-950">{formatCurrency(p.balance)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
