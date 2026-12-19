import { useEffect, useState } from "react";
import { ApiError, getMyOrders, type MyOrder, type Producer } from "../api";
import { aed, areaName, categoryName, longDate } from "./labels";
import { Barcode } from "./art";
import Stamp, { stampDate } from "./Stamp";

// The receipt that opens over the passport when a stamp is tapped: which shop the stamp is from, and the bill for
// what this passport bought there (receipt number, amount, date, the items), with a torn edge and a barcode.

const STATUS: Record<MyOrder["status"], [string, string]> = {
  pending: ["Waiting for the shop", ""],
  confirmed: ["Confirmed", "tag--ok"],
  fulfilled: ["Collected", "tag--ok"],
  cancelled: ["Cancelled", "tag--lock"],
};

type Props = { producer: Producer; onClose: () => void; onVisit: (id: string) => void };

export default function StampDetails({ producer: p, onClose, onVisit }: Props) {
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    getMyOrders(p.id).then((o) => { if (live) setOrders(o); }).catch((e: ApiError) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [p.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const kept = (orders ?? []).filter((o) => o.status !== "cancelled");
  const spent = kept.reduce((sum, o) => sum + parseFloat(o.total_aed), 0);
  const last = kept[0] ?? orders?.[0];
  const when = (iso: string) => `${stampDate(iso)} · ${new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit" })}`;

  return (
    <div className="box-wrap" role="dialog" aria-modal="true" aria-labelledby="sd-name">
      <button type="button" className="sheet-scrim" onClick={onClose} aria-label="Close" />
      <div className="rc">
        <button type="button" className="box-x" onClick={onClose} aria-label="Close">×</button>
        <div className="rc-top">
          <div className="sd-stamp"><Stamp producer={p} /></div>
          <h2 id="sd-name" className="rc-name">{p.name_en}</h2>
          <p className="rc-sub">{categoryName(p.category)} · {areaName(p.area)}{p.stamped_at ? ` · stamped ${stampDate(p.stamped_at)}` : ""}</p>
        </div>
        <div className="rc-tear" aria-hidden="true" />

        <div className="rc-body">
          {error ? <p className="sheet-error">{error}</p>
            : !orders ? <p className="rc-empty">Finding your receipt…</p>
            : !last ? <p className="rc-empty">No receipt yet. Their products are in the shop.</p>
            : (
              <>
                <div className="rc-row">
                  <span><small>Receipt no.</small><b>{last.reference}</b></span>
                  <span className="rc-r"><small>Amount</small><b>{aed(kept.length ? spent : last.total_aed)}</b></span>
                </div>
                <div className="rc-row">
                  <span><small>Date &amp; time</small><b>{when(last.created_at)}</b></span>
                  <span className="rc-r"><small>Status</small><b>{STATUS[last.status][0]}</b></span>
                </div>
                {orders.map((o) => (
                  <ul key={o.id} className="rc-items">
                    {o.items.map((it) => (
                      <li key={it.product_id}><span>{it.qty} × {it.name}</span><b>{aed(parseFloat(it.unit_price) * it.qty)}</b></li>
                    ))}
                    {orders.length > 1 && <li className="rc-items-foot"><span>{o.reference} · {longDate(o.created_at)}</span><b>{aed(o.total_aed)}</b></li>}
                  </ul>
                ))}
              </>
            )}
        </div>
        <div className="rc-perf" aria-hidden="true" />

        <div className="rc-foot">
          <Barcode value={last?.reference ?? p.id} className="rc-bars" />
          <button type="button" className="rc-visit" onClick={() => onVisit(p.id)}>Visit the shop</button>
        </div>
      </div>
    </div>
  );
}
