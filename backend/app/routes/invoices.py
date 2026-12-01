
from datetime import date
from decimal import Decimal

from flask import Blueprint, jsonify

from app.models import Invoice


invoices_bp = Blueprint(
    "invoices",
    __name__,
    url_prefix="/api/invoices"
)


@invoices_bp.route("", methods=["GET"])
def get_invoices():

    try:
        all_invoices = (
            Invoice.query
            .order_by(Invoice.created_at.desc())
            .all()
        )

        invoice_list = []

        for invoice in all_invoices:

            total = Decimal(str(invoice.total or 0))

            paid_amount = sum(
                (
                    Decimal(str(payment.amount or 0))
                    for payment in invoice.payments
                ),
                Decimal("0.00")
            )

            if invoice.status == "draft":
                status = "draft"

            elif total > 0 and paid_amount >= total:
                status = "paid"

            elif paid_amount > 0:
                status = "partially_paid"

            elif invoice.due_date < date.today():
                status = "overdue"

            else:
                status = "unpaid"

            invoice_list.append({
                "id": invoice.id,
                "invoice_number": invoice.invoice_number,
                "client": {
                    "name": invoice.client.name
                },
                "issue_date": invoice.issue_date.isoformat(),
                "due_date": invoice.due_date.isoformat(),
                "subtotal": str(invoice.subtotal),
                "vat_rate": str(invoice.vat_rate),
                "vat_amount": str(invoice.vat_amount),
                "total": str(total),
                "paid_amount": str(paid_amount),
                "status": status
            })

        return jsonify({
            "status": "success",
            "invoices": invoice_list
        }), 200

    except Exception:
        return jsonify({
            "status": "error",
            "message": "Unable to retrieve invoices."
        }), 500
