import calendar
from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db

router = APIRouter()


def month_start(value: str | None) -> date:
    selected_month = value or date.today().strftime("%Y-%m")
    try:
        year, month = (int(part) for part in selected_month.split("-"))
        if year < 1900 or year > 9998:
            raise ValueError("Month is outside the supported range")
        return date(year, month, 1)
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Month must be a valid YYYY-MM value",
        )


def get_user_budget(
    budget_id: int,
    db: Session,
    current_user: models.User,
) -> models.Budget:
    budget = (
        db.query(models.Budget)
        .filter(
            models.Budget.id == budget_id,
            models.Budget.user_id == current_user.id,
        )
        .first()
    )
    if budget is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Budget not found",
        )
    return budget


def budget_response(budget: models.Budget, spent: Decimal) -> schemas.BudgetResponse:
    remaining = budget.amount - spent
    percent_used = (spent * Decimal("100") / budget.amount).quantize(
        Decimal("0.1"),
        rounding=ROUND_HALF_UP,
    )
    return schemas.BudgetResponse(
        id=budget.id,
        category=budget.category,
        amount=budget.amount,
        month=budget.month.strftime("%Y-%m"),
        spent_amount=spent,
        remaining_amount=remaining,
        percent_used=percent_used,
    )


def spending_by_category(
    db: Session,
    current_user: models.User,
    start_month: date,
) -> dict[str, Decimal]:
    month_end = start_month.replace(
        day=calendar.monthrange(start_month.year, start_month.month)[1]
    )

    rows = (
        db.query(
            func.lower(func.trim(models.Transaction.category)),
            func.sum(models.Transaction.amount),
        )
        .filter(
            models.Transaction.user_id == current_user.id,
            models.Transaction.type == "expense",
            models.Transaction.date >= start_month,
            models.Transaction.date <= month_end,
        )
        .group_by(func.lower(func.trim(models.Transaction.category)))
        .all()
    )
    return {category: amount for category, amount in rows}


@router.get("", response_model=list[schemas.BudgetResponse])
def list_budgets(
    month: str | None = Query(
        default=None,
        min_length=7,
        max_length=7,
        pattern=r"^\d{4}-(0[1-9]|1[0-2])$",
    ),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    selected_month = month_start(month)
    budgets = (
        db.query(models.Budget)
        .filter(
            models.Budget.user_id == current_user.id,
            models.Budget.month == selected_month,
        )
        .order_by(func.lower(models.Budget.category))
        .all()
    )
    spending = spending_by_category(db, current_user, selected_month)
    return [
        budget_response(
            budget,
            spending.get(budget.category.strip().lower(), Decimal("0.00")),
        )
        for budget in budgets
    ]


@router.post(
    "",
    response_model=schemas.BudgetResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_budget(
    budget_data: schemas.BudgetData,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    selected_month = month_start(budget_data.month)
    budget = models.Budget(
        category=budget_data.category,
        amount=budget_data.amount,
        month=selected_month,
        user_id=current_user.id,
    )
    db.add(budget)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A budget for this category and month already exists",
        ) from error
    db.refresh(budget)
    spending = spending_by_category(db, current_user, selected_month)
    return budget_response(
        budget,
        spending.get(budget.category.strip().lower(), Decimal("0.00")),
    )


@router.put("/{budget_id}", response_model=schemas.BudgetResponse)
def update_budget(
    budget_id: int,
    budget_data: schemas.BudgetData,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    budget = get_user_budget(budget_id, db, current_user)
    budget.category = budget_data.category
    budget.amount = budget_data.amount
    budget.month = month_start(budget_data.month)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A budget for this category and month already exists",
        ) from error
    db.refresh(budget)
    spending = spending_by_category(db, current_user, budget.month)
    return budget_response(
        budget,
        spending.get(budget.category.strip().lower(), Decimal("0.00")),
    )


@router.delete(
    "/{budget_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def delete_budget(
    budget_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    budget = get_user_budget(budget_id, db, current_user)
    db.delete(budget)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
