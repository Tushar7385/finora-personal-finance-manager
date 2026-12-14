
from fastapi import FastAPI

from app.database import engine, Base
from app import models, auth, budgets, transactions

# Create database tables
Base.metadata.create_all(bind=engine)

# Initialize FastAPI
app = FastAPI(
    title="Personal Finance Manager",
    description="An application to manage personal finances.",
    version="1.0.0"
)

# Add authentication routes
app.include_router(
    auth.router,
    prefix="/auth",
    tags=["Authentication"]
)
app.include_router(
    transactions.router,
    prefix="/transactions",
    tags=["Transactions"]
)
app.include_router(
    budgets.router,
    prefix="/budgets",
    tags=["Budgets"]
)


@app.get("/")
def home():
    return {
        "message": "Personal Finance Manager API is running!"
    }
