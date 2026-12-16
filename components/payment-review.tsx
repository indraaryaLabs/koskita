import { ChevronDown } from "lucide-react";
import { formatRupiah } from "@/lib/constants";

export function PaymentReview({ id, title, detail, amount, children }: {
  id: string;
  title: string;
  detail: string;
  amount: number;
  children: React.ReactNode;
}) {
  return (
    <article id={`bukti-${id}`}>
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
