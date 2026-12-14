from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    email: str
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    email: str
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    email: str

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str


class TransactionCreate(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    type: Literal["income", "expense"]
    category: str = Field(min_length=1, max_length=50)
    date: date
    description: str | None = Field(default=None, max_length=255)

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Category cannot be blank")
        return value

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        return value or None


class TransactionResponse(BaseModel):
    id: int
    amount: Decimal
    type: Literal["income", "expense"]
    category: str
    date: date
    description: str | None

    model_config = ConfigDict(from_attributes=True)


class DashboardSummary(BaseModel):
    total_balance: Decimal
    monthly_income: Decimal
    monthly_expenses: Decimal
    savings: Decimal


class MonthAnalytics(BaseModel):
    month: str
    income: Decimal
    expenses: Decimal


class CategoryAnalytics(BaseModel):
    category: str
    amount: Decimal
    percent: Decimal


class TransactionAnalytics(BaseModel):
    months: list[MonthAnalytics]
    categories: list[CategoryAnalytics]


class BudgetData(BaseModel):
    category: str = Field(min_length=1, max_length=50)
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    month: str = Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Category cannot be blank")
        return value

    @field_validator("month")
    @classmethod
    def validate_month(cls, value: str) -> str:
        try:
            datetime.strptime(value, "%Y-%m")
        except ValueError as error:
            raise ValueError("Month must be a valid YYYY-MM value") from error
        return value


class BudgetResponse(BaseModel):
    id: int
    category: str
    amount: Decimal
    month: str
    spent_amount: Decimal
    remaining_amount: Decimal
    percent_used: Decimal

    model_config = ConfigDict(from_attributes=True)