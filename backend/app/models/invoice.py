
from datetime import date, datetime, timezone

from app.extensions import db


class Invoice(db.Model):
    __tablename__ = "invoices"

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    client_id = db.Column(
        db.Integer,
        db.ForeignKey("clients.id"),
        nullable=False
    )

    invoice_number = db.Column(
        db.String(50),
        nullable=False
    )

    issue_date = db.Column(
        db.Date,
        nullable=False,
        default=date.today
    )

    due_date = db.Column(
        db.Date,
        nullable=False
    )

    subtotal = db.Column(
        db.Numeric(12, 2),
        nullable=False,
        default=0
    )

    vat_rate = db.Column(
        db.Numeric(5, 2),
        nullable=False,
        default=0
    )

    vat_amount = db.Column(
        db.Numeric(12, 2),
        nullable=False,
        default=0
    )

    total = db.Column(
        db.Numeric(12, 2),
        nullable=False,
        default=0
    )

    status = db.Column(
        db.String(30),
        nullable=False,
        default="draft"
    )

    notes = db.Column(
        db.Text,
        nullable=True
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    user = db.relationship(
        "User",
        back_populates="invoices"
    )

    client = db.relationship(
        "Client",
        back_populates="invoices"
    )

    items = db.relationship(
        "InvoiceItem",
        back_populates="invoice",
        cascade="all, delete-orphan"
    )

    payments = db.relationship(
        "Payment",
        back_populates="invoice",
        cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<Invoice {self.invoice_number}>"
