from datetime import date, timedelta
from decimal import Decimal
import unittest

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models
from app.database import Base
from app.schemas import TransactionCreate
from app.transactions import (
    create_transaction,
    delete_transaction,
    get_dashboard_summary,
    get_transaction_analytics,
    list_transactions,
    read_transaction,
    update_transaction,
)


class TransactionWorkflowTests(unittest.TestCase):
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
            username="first-user",
            email="first@example.com",
            hashed_password="not-used",
        )
        self.other_user = models.User(
            username="other-user",
            email="other@example.com",
            hashed_password="not-used",
        )
        self.db.add_all([self.user, self.other_user])
        self.db.commit()
        self.db.refresh(self.user)
        self.db.refresh(self.other_user)
        self.user_id = self.user.id

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def transaction_data(self, amount, transaction_type, category, transaction_date, description=None):
        return TransactionCreate(
            amount=amount,
            type=transaction_type,
            category=category,
            date=transaction_date,
            description=description,
        )

    def test_crud_persists_and_scopes_transactions_and_analytics(self):
        today = date.today()
        previous_month = today.replace(day=1) - timedelta(days=1)
        income = create_transaction(
            self.transaction_data("1000.00", "income", "Salary", today, "Pay"),
            self.db,
            self.user,
        )
        housing = create_transaction(
            self.transaction_data("120.00", "expense", "Housing", today),
            self.db,
            self.user,
        )
        food = create_transaction(
            self.transaction_data("80.00", "expense", "Food", today),
            self.db,
            self.user,
        )
        create_transaction(
            self.transaction_data("500.00", "income", "Salary", previous_month),
            self.db,
            self.user,
        )
        other_user_transaction = create_transaction(
            self.transaction_data("90000.00", "income", "Salary", today),
            self.db,
            self.other_user,
        )
        income_id = income.id
        housing_id = housing.id
        food_id = food.id
        other_user_transaction_id = other_user_transaction.id

        self.assertEqual(len(list_transactions(self.db, self.user)), 4)
        self.assertEqual(len(list_transactions(self.db, self.other_user)), 1)
        with self.assertRaises(HTTPException) as exc_info:
            read_transaction(other_user_transaction_id, self.db, self.user)
        self.assertEqual(exc_info.exception.status_code, 404)

        updated_food = update_transaction(
            food_id,
            self.transaction_data("40.00", "income", "Refund", today, "Returned item"),
            self.db,
            self.user,
        )
        self.assertEqual(updated_food.description, "Returned item")
        delete_transaction(housing_id, self.db, self.user)

        self.db.close()
        self.db = self.session_factory()
        refreshed_user = self.db.get(models.User, self.user_id)
        refreshed_transactions = list_transactions(self.db, refreshed_user)
        self.assertEqual(len(refreshed_transactions), 3)
        self.assertNotIn(
            housing_id,
            [transaction.id for transaction in refreshed_transactions],
        )
        self.assertIn(
            income_id,
            [transaction.id for transaction in refreshed_transactions],
        )
        self.assertEqual(
            read_transaction(food_id, self.db, refreshed_user).amount,
            Decimal("40.00"),
        )

        summary = get_dashboard_summary(self.db, refreshed_user)
        self.assertEqual(summary.total_balance, Decimal("1540.00"))
        self.assertEqual(summary.monthly_income, Decimal("1040.00"))
        self.assertEqual(summary.monthly_expenses, Decimal("0.00"))
        self.assertEqual(summary.savings, Decimal("1040.00"))

        analytics = get_transaction_analytics(6, self.db, refreshed_user)
        self.assertEqual(len(analytics.months), 6)
        self.assertEqual(analytics.months[-1].income, Decimal("1040.00"))
        self.assertEqual(analytics.months[-1].expenses, Decimal("0.00"))
        self.assertEqual(analytics.categories, [])

    def test_summary_and_category_analytics_use_only_current_users_records(self):
        today = date.today()
        create_transaction(
            self.transaction_data("250.00", "expense", "Housing", today),
            self.db,
            self.user,
        )
        create_transaction(
            self.transaction_data("150.00", "expense", "Food", today),
            self.db,
            self.user,
        )
        create_transaction(
            self.transaction_data("10000.00", "expense", "Travel", today),
            self.db,
            self.other_user,
        )

        summary = get_dashboard_summary(self.db, self.user)
        analytics = get_transaction_analytics(6, self.db, self.user)

        self.assertEqual(summary.total_balance, Decimal("-400.00"))
        self.assertEqual(summary.monthly_expenses, Decimal("400.00"))
        self.assertEqual(
            [(item.category, item.amount, item.percent) for item in analytics.categories],
            [
                ("Housing", Decimal("250.00"), Decimal("62.5")),
                ("Food", Decimal("150.00"), Decimal("37.5")),
            ],
        )

    def test_transaction_input_validation(self):
        with self.assertRaises(ValueError):
            self.transaction_data("-1.00", "expense", "Food", date.today())
        with self.assertRaises(ValueError):
            self.transaction_data("1.00", "transfer", "Food", date.today())
        with self.assertRaises(ValueError):
            self.transaction_data("1.00", "expense", "   ", date.today())


if __name__ == "__main__":
    unittest.main()
