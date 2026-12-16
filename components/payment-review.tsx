import { ChevronDown } from "lucide-react";
import { formatRupiah } from "@/lib/constants";

export function PaymentReview({ title, detail, amount, children }: {
  title: string;
  detail: string;
  amount: number;
  children: React.ReactNode;
}) {
  return (
    <article>
      <details className="proof-entry">
        <summary>
          <div><strong>{title}</strong><p>{detail}</p></div>
          <strong className="money">{formatRupiah(amount)}</strong>
          <ChevronDown size={17} aria-hidden />
        </summary>
        <div className="proof-content">{children}</div>
      </details>
    </article>
  );
}
