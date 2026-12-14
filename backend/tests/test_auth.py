from datetime import datetime, timedelta, timezone
import unittest

import jwt
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

from app.auth import get_current_user
from app.models import User
from app.security import SECRET_KEY, create_access_token


class FakeQuery:
    def __init__(self, user):
        self.user = user

    def filter(self, *args):
        return self

    def first(self):
        return self.user


class FakeSession:
    def __init__(self, user):
        self.user = user

    def query(self, *args):
        return FakeQuery(self.user)


def bearer_credentials(token):
    return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)


class GetCurrentUserTests(unittest.TestCase):
    def test_get_current_user_accepts_valid_token(self):
        user = User(
            id=7,
            username="test",
            email="test@example.com",
            hashed_password="hash",
        )
        token = create_access_token({"sub": str(user.id)})

        current_user = get_current_user(
            bearer_credentials(token),
            FakeSession(user),
        )

        self.assertEqual(current_user.id, user.id)

    def test_get_current_user_rejects_invalid_tokens(self):
        expired_token = jwt.encode(
            {
                "sub": "7",
                "exp": datetime.now(timezone.utc) - timedelta(seconds=1),
            },
            SECRET_KEY,
            algorithm="HS256",
        )
        bad_signature_token = jwt.encode(
            {
                "sub": "7",
                "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
            },
            "wrong-secret",
            algorithm="HS256",
        )

        for token in (expired_token, bad_signature_token):
            with self.subTest(token=token):
                with self.assertRaises(HTTPException) as exc_info:
                    get_current_user(bearer_credentials(token), FakeSession(None))

                self.assertEqual(exc_info.exception.status_code, 401)
                self.assertEqual(
                    exc_info.exception.headers,
                    {"WWW-Authenticate": "Bearer"},
                )

    def test_get_current_user_rejects_missing_credentials(self):
        with self.assertRaises(HTTPException) as exc_info:
            get_current_user(None, FakeSession(None))

        self.assertEqual(exc_info.exception.status_code, 401)

    def test_get_current_user_rejects_unknown_user(self):
        token = create_access_token({"sub": "999"})

        with self.assertRaises(HTTPException) as exc_info:
            get_current_user(bearer_credentials(token), FakeSession(None))

        self.assertEqual(exc_info.exception.status_code, 401)
