from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db

router = APIRouter()


@router.get("", response_model=list[schemas.TransactionResponse])
def list_transactions(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return (
        db.query(models.Transaction)
        .filter(models.Transaction.user_id == current_user.id)
        .order_by(models.Transaction.date.desc(), models.Transaction.id.desc())
        .all()
    )


@router.post(
    "",
    response_model=schemas.TransactionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_transaction(
    transaction_data: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    transaction = models.Transaction(
        **transaction_data.model_dump(),
        user_id=current_user.id,
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction


@router.get("/summary", response_model=schemas.DashboardSummary)
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    transactions = (
        db.query(models.Transaction.amount, models.Transaction.type)
        .filter(models.Transaction.user_id == current_user.id)
        .all()
    )

    total_balance = sum(
        (
            amount if transaction_type == "income" else -amount
            for amount, transaction_type in transactions
        ),
        Decimal("0.00"),
    )

    today = date.today()
    month_start = today.replace(day=1)
    if month_start.month == 12:
        next_month = month_start.replace(year=month_start.year + 1, month=1)
    else:
        next_month = month_start.replace(month=month_start.month + 1)

    month_transactions = (
        db.query(models.Transaction.amount, models.Transaction.type)
        .filter(
            models.Transaction.user_id == current_user.id,
            models.Transaction.date >= month_start,
            models.Transaction.date < next_month,
        )
        .all()
    )
    monthly_income = sum(
        (
            amount
            for amount, transaction_type in month_transactions
            if transaction_type == "income"
        ),
        Decimal("0.00"),
    )
    monthly_expenses = sum(
        (
            amount
            for amount, transaction_type in month_transactions
            if transaction_type == "expense"
        ),
        Decimal("0.00"),
    )

    return schemas.DashboardSummary(
        total_balance=total_balance,
        monthly_income=monthly_income,
        monthly_expenses=monthly_expenses,
        savings=monthly_income - monthly_expenses,
    )


@router.get("/analytics", response_model=schemas.TransactionAnalytics)
def get_transaction_analytics(
    months: int = Query(default=6, ge=1, le=24),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    today = date.today()
    current_month = today.replace(day=1)
    first_month_index = current_month.year * 12 + current_month.month - months
    start_month = date(
        first_month_index // 12,
        first_month_index % 12 + 1,
        1,
    )
    if current_month.month == 12:
        next_month = current_month.replace(year=current_month.year + 1, month=1)
    else:
        next_month = current_month.replace(month=current_month.month + 1)

    rows = (
        db.query(
            models.Transaction.amount,
            models.Transaction.type,
            models.Transaction.category,
            models.Transaction.date,
        )
        .filter(
            models.Transaction.user_id == current_user.id,
            models.Transaction.date >= start_month,
            models.Transaction.date < next_month,
        )
        .all()
    )

    month_totals = {}
    category_totals = {}
    for offset in range(months):
        index = first_month_index + offset
        month_totals[index] = {
            "income": Decimal("0.00"),
            "expenses": Decimal("0.00"),
        }

    for amount, transaction_type, category, transaction_date in rows:
        month_index = transaction_date.year * 12 + transaction_date.month - 1
        if transaction_type == "income":
            month_totals[month_index]["income"] += amount
        else:
            month_totals[month_index]["expenses"] += amount
            if transaction_date >= current_month:
                category_totals[category] = (
                    category_totals.get(category, Decimal("0.00")) + amount
                )

    includes_multiple_years = (
        start_month.year != current_month.year
    )
    month_data = []
    for month_index, totals in month_totals.items():
        year, month = divmod(month_index, 12)
        month_label = date(year, month + 1, 1).strftime(
            "%b '%y" if includes_multiple_years else "%b"
        )
        month_data.append(
            schemas.MonthAnalytics(
                month=month_label,
                income=totals["income"],
                expenses=totals["expenses"],
            )
        )

    spending_total = sum(category_totals.values(), Decimal("0.00"))
    categories = [
        schemas.CategoryAnalytics(
            category=category,
            amount=amount,
            percent=(amount * Decimal("100") / spending_total).quantize(
                Decimal("0.1")
            ),
        )
        for category, amount in sorted(
            category_totals.items(),
            key=lambda item: item[1],
            reverse=True,
        )
    ] if spending_total else []

    return schemas.TransactionAnalytics(months=month_data, categories=categories)


def get_user_transaction(
    transaction_id: int,
    db: Session,
    current_user: models.User,
) -> models.Transaction:
    transaction = (
        db.query(models.Transaction)
        .filter(
            models.Transaction.id == transaction_id,
            models.Transaction.user_id == current_user.id,
        )
        .first()
    )
    if transaction is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transaction not found",
        )
    return transaction


@router.get("/{transaction_id}", response_model=schemas.TransactionResponse)
def read_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return get_user_transaction(transaction_id, db, current_user)


@router.put("/{transaction_id}", response_model=schemas.TransactionResponse)
def update_transaction(
    transaction_id: int,
    transaction_data: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    transaction = get_user_transaction(transaction_id, db, current_user)
    for field, value in transaction_data.model_dump().items():
        setattr(transaction, field, value)
    db.commit()
    db.refresh(transaction)
    return transaction


@router.delete(
    "/{transaction_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    transaction = get_user_transaction(transaction_id, db, current_user)
    db.delete(transaction)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
