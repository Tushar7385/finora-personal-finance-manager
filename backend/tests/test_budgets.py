from datetime import date, timedelta
from decimal import Decimal
import unittest

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models
from app.budgets import (
    create_budget,
    delete_budget,
    list_budgets,
    update_budget,
)
from app.database import Base
from app.schemas import BudgetData, TransactionCreate
from app.transactions import create_transaction


class BudgetWorkflowTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(self.engine)
        self.session_factory = sessionmaker(bind=self.engine)
        self.db = self.session_factory()
        self.user = models.User(
            username="budget-user",
            email="budget@example.com",
            hashed_password="not-used",
        )
        self.other_user = models.User(
            username="other-budget-user",
            email="other-budget@example.com",
            hashed_password="not-used",
        )
        self.db.add_all([self.user, self.other_user])
        self.db.commit()
        self.db.refresh(self.user)
        self.db.refresh(self.other_user)
        self.month = date.today().replace(day=1)

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def add_transaction(self, user, amount, kind, category, transaction_date):
        return create_transaction(
            TransactionCreate(
                amount=amount,
                type=kind,
                category=category,
                date=transaction_date,
            ),
            self.db,
            user,
        )

    def budget_data(self, category="Food", amount="100.00", month=None):
        return BudgetData(
            category=category,
            amount=amount,
            month=month or self.month.strftime("%Y-%m"),
        )

    def test_budget_crud_tracks_only_matching_month_and_users_expenses(self):
        today = date.today()
        previous_month = self.month - timedelta(days=1)
        self.add_transaction(self.user, "120.00", "expense", "Food", today)
        self.add_transaction(self.user, "55.00", "expense", "FOOD", today)
        self.add_transaction(self.user, "40.00", "income", "Food", today)
        self.add_transaction(self.user, "90.00", "expense", "Food", previous_month)
        self.add_transaction(self.other_user, "900.00", "expense", "Food", today)

        created = create_budget(self.budget_data(), self.db, self.user)
        self.assertEqual(created.spent_amount, Decimal("175.00"))
        self.assertEqual(created.remaining_amount, Decimal("-75.00"))
        self.assertEqual(created.percent_used, Decimal("175.0"))

        with self.assertRaises(HTTPException) as duplicate:
            create_budget(self.budget_data(category="fOoD"), self.db, self.user)
        self.assertEqual(duplicate.exception.status_code, 409)

        self.assertEqual(len(list_budgets(self.month.strftime("%Y-%m"), self.db, self.user)), 1)
        self.assertEqual(list_budgets(self.month.strftime("%Y-%m"), self.db, self.other_user), [])

        updated = update_budget(
            created.id,
            self.budget_data(category="Food", amount="200.00"),
            self.db,
            self.user,
        )
        self.assertEqual(updated.spent_amount, Decimal("175.00"))
        self.assertEqual(updated.remaining_amount, Decimal("25.00"))
        self.assertEqual(updated.percent_used, Decimal("87.5"))

        with self.assertRaises(HTTPException) as not_owner:
            update_budget(created.id, self.budget_data(), self.db, self.other_user)
        self.assertEqual(not_owner.exception.status_code, 404)

        delete_budget(created.id, self.db, self.user)
        self.assertEqual(list_budgets(self.month.strftime("%Y-%m"), self.db, self.user), [])

    def test_empty_month_has_no_budgets_and_validation_rejects_invalid_values(self):
        self.assertEqual(list_budgets(self.month.strftime("%Y-%m"), self.db, self.user), [])
        with self.assertRaises(ValueError):
            self.budget_data(month="2026-13")
        with self.assertRaises(ValueError):
            self.budget_data(amount="0.00")
        with self.assertRaises(ValueError):
            self.budget_data(category="  ")


if __name__ == "__main__":
    unittest.main()
